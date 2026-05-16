import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

/**
 * DELETE /api/transactions/[id]
 *
 * Removes an in-flight transaction (and its underlying document + storage
 * file). Allowed only while the transaction is still pending review —
 * once an accountant has accepted/rejected it, the audit trail stays put.
 */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await requireAuth();
  const { id } = await params;

  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();

  // 1. Look up the tx — RLS scopes this to what the user can see.
  const { data: tx, error } = await supabase
    .from("transactions")
    .select("id, document_id, status, uploaded_by, company_id")
    .eq("id", id)
    .single();
  if (error || !tx) {
    return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
  }

  // 2. Permission gate.
  const isOwner = tx.uploaded_by === ctx.profile.id;
  const isReviewer =
    ctx.profile.role === "platform_admin" ||
    ctx.profile.role === "firm_admin" ||
    ctx.profile.role === "accountant";
  if (!isOwner && !isReviewer) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // 3. Don't allow deletion of an audited (accepted/rejected) transaction.
  if (tx.status === "accepted" || tx.status === "rejected") {
    return NextResponse.json(
      {
        error:
          "Can't delete a transaction that's already been " +
          tx.status +
          ". Ask an admin to reverse it instead.",
      },
      { status: 409 },
    );
  }

  // 4. Best-effort cleanup of the underlying file + document row.
  //    We use the admin client because tenant tables have no DELETE
  //    RLS policy — permission was already enforced above in code.
  if (tx.document_id) {
    const { data: doc } = await admin
      .from("documents")
      .select("storage_bucket, storage_path")
      .eq("id", tx.document_id)
      .single();
    if (doc) {
      await admin.storage
        .from(doc.storage_bucket)
        .remove([doc.storage_path])
        .catch(() => {});
    }
    // NOTE: deleting the document row cascades to transactions via FK,
    // but we still issue the explicit transaction delete below for the
    // case where document_id was null (e.g. rows seeded without a file).
    const { error: docDelErr } = await admin
      .from("documents")
      .delete()
      .eq("id", tx.document_id);
    if (docDelErr) {
      console.error("[DELETE /api/transactions] document delete:", docDelErr);
    }
  }

  // 5. Audit (best-effort) + delete the transaction explicitly.
  const auditRes = await admin.from("audit_logs").insert({
    actor_id: ctx.profile.id,
    company_id: tx.company_id,
    firm_id: ctx.profile.firm_id,
    action: "delete",
    entity_type: "transaction",
    entity_id: tx.id,
    message: "Transaction discarded before review",
  });
  if (auditRes.error) {
    console.warn(
      "[DELETE /api/transactions] audit insert failed:",
      auditRes.error.message,
    );
  }

  const { error: delErr, count } = await admin
    .from("transactions")
    .delete({ count: "exact" })
    .eq("id", id);
  if (delErr) {
    console.error("[DELETE /api/transactions] tx delete:", delErr);
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, deleted: count ?? 0 });
}
