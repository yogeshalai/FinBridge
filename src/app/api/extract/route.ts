import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { extractInvoice, ExtractionError } from "@/lib/ai/extract-invoice";
import type { DocumentType } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({
  documentId: z.string().uuid().optional(),
  /** raw bytes (base64), if no doc yet */
  base64: z.string().optional(),
  mediaType: z
    .enum(["image/png", "image/jpeg", "image/webp", "image/gif", "application/pdf"])
    .optional(),
  type: z
    .enum([
      "invoice_purchase",
      "invoice_sales",
      "payment_receipt",
      "salary_register",
      "bank_statement",
      "ledger",
      "other",
    ])
    .default("invoice_purchase"),
  companyId: z.string().uuid().optional(),
});

export async function POST(req: Request) {
  const ctx = await requireAuth();
  const json = await req.json();
  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { documentId, type } = parsed.data;
  let { base64, mediaType, companyId } = parsed.data;

  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();

  // If we got documentId, download it from Storage with the service role.
  let docRow: any = null;
  if (documentId) {
    const { data } = await supabase
      .from("documents")
      .select("*")
      .eq("id", documentId)
      .single();
    if (!data) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }
    docRow = data;
    companyId = data.company_id;
    mediaType = (data.mime_type as any) ?? mediaType ?? "image/png";

    const { data: file, error } = await admin.storage
      .from(data.storage_bucket)
      .download(data.storage_path);
    if (error || !file) {
      return NextResponse.json(
        { error: "Could not fetch file: " + error?.message },
        { status: 500 },
      );
    }
    const buf = Buffer.from(await file.arrayBuffer());
    base64 = buf.toString("base64");
  }

  if (!base64 || !mediaType) {
    return NextResponse.json(
      { error: "Either documentId, or {base64, mediaType} is required" },
      { status: 400 },
    );
  }
  if (!companyId) {
    companyId = ctx.profile.company_id ?? undefined;
  }
  if (!companyId) {
    return NextResponse.json(
      { error: "companyId required (user has no company linked)" },
      { status: 400 },
    );
  }

  // Run Claude Vision (wrapped — surface model/API failures to the client)
  let extraction;
  try {
    extraction = await extractInvoice({
      base64,
      mediaType,
      filename: docRow?.file_name,
    });
  } catch (err: any) {
    console.error("[/api/extract] extractInvoice failed:", err);
    if (err instanceof ExtractionError) {
      return NextResponse.json(
        { error: err.message, detail: err.detail },
        { status: err.status >= 400 && err.status < 600 ? err.status : 500 },
      );
    }
    return NextResponse.json(
      { error: err?.message ?? "Claude extraction failed" },
      { status: 500 },
    );
  }

  // Duplicate guard — block before insert if another transaction in the same
  // company already uses this invoice number (mirrors the DB trigger's logic
  // of company_id + invoice_number + vendor_name, case-insensitive on vendor).
  if (
    (type === "invoice_purchase" || type === "invoice_sales") &&
    extraction.invoice_number
  ) {
    const invNo = extraction.invoice_number.trim();
    const { data: candidates } = await admin
      .from("transactions")
      .select(
        "id, vendor_name, invoice_number, invoice_date, total_amount, currency, status, created_at",
      )
      .eq("company_id", companyId)
      .eq("invoice_number", invNo)
      .limit(5);

    const vendor = (extraction.vendor_name ?? "").trim().toLowerCase();
    const dup = (candidates ?? []).find((c) => {
      if (!vendor) return true;
      return (c.vendor_name ?? "").trim().toLowerCase() === vendor;
    });

    if (dup) {
      // Best-effort cleanup of the just-uploaded file + document row so the
      // user can retry with a different document without clutter.
      if (documentId && docRow) {
        await admin.storage
          .from(docRow.storage_bucket)
          .remove([docRow.storage_path])
          .catch(() => {});
        await admin.from("documents").delete().eq("id", documentId);
      }
      return NextResponse.json(
        {
          error: "Duplicate invoice",
          detail: `Invoice ${invNo} from ${extraction.vendor_name ?? "this vendor"} already exists.`,
          duplicate: dup,
          extraction: {
            vendor_name: extraction.vendor_name ?? null,
            invoice_number: extraction.invoice_number ?? null,
            invoice_date: extraction.invoice_date ?? null,
            total_amount: extraction.total_amount ?? null,
            currency: extraction.currency ?? "INR",
          },
        },
        { status: 409 },
      );
    }
  }

  // Persist a transaction in ai_processed state
  const insertPayload = {
    company_id: companyId,
    document_id: documentId ?? null,
    uploaded_by: ctx.profile.id,
    type: type as DocumentType,
    status: "ai_processed",
    vendor_name: extraction.vendor_name ?? null,
    vendor_gstin: extraction.vendor_gstin ?? null,
    customer_name: extraction.customer_name ?? null,
    invoice_number: extraction.invoice_number ?? null,
    invoice_date: extraction.invoice_date ?? null,
    due_date: extraction.due_date ?? null,
    subtotal: extraction.subtotal ?? null,
    tax_amount: extraction.tax_amount ?? null,
    total_amount: extraction.total_amount ?? null,
    currency: extraction.currency ?? "INR",
    category: extraction.category ?? null,
    ai_confidence: extraction.confidence ?? null,
    ai_raw: extraction,
    line_items: extraction.line_items ?? null,
  };

  const { data: tx, error: txErr } = await supabase
    .from("transactions")
    .insert(insertPayload)
    .select("*")
    .single();
  if (txErr) {
    return NextResponse.json({ error: txErr.message }, { status: 500 });
  }

  // Audit + notification (best effort)
  await supabase.from("audit_logs").insert({
    actor_id: ctx.profile.id,
    company_id: companyId,
    firm_id: ctx.profile.firm_id,
    action: "ai_extract",
    entity_type: "transaction",
    entity_id: tx.id,
    message: `AI extracted (${Math.round((extraction.confidence || 0) * 100)}% confidence)`,
  });

  // Notify firm reviewers (best-effort: notify all accountants in the firm)
  if (ctx.profile.firm_id) {
    const { data: reviewers } = await admin
      .from("profiles")
      .select("id")
      .eq("firm_id", ctx.profile.firm_id)
      .in("role", ["accountant", "firm_admin"]);
    if (reviewers?.length) {
      await admin.from("notifications").insert(
        reviewers.map((r) => ({
          recipient_id: r.id,
          title: "New transaction needs review",
          body: `${extraction.vendor_name ?? "Untitled"} · ${extraction.total_amount ?? "—"}`,
          link: `/review/${tx.id}`,
          type: "info",
        })),
      );
    }
  }

  return NextResponse.json({ transaction: tx, extraction });
}
