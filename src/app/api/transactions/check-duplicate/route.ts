import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const Body = z.object({
  companyId: z.string().uuid(),
  invoiceNumber: z.string().min(1),
  vendorName: z.string().optional().nullable(),
  excludeId: z.string().uuid().optional(),
});

export async function POST(req: Request) {
  await requireAuth();
  const json = await req.json().catch(() => null);
  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const { companyId, invoiceNumber, vendorName, excludeId } = parsed.data;
  const admin = createSupabaseAdminClient();

  let query = admin
    .from("transactions")
    .select(
      "id, vendor_name, invoice_number, invoice_date, total_amount, currency, status, created_at",
    )
    .eq("company_id", companyId)
    .eq("invoice_number", invoiceNumber.trim())
    .limit(5);
  if (excludeId) query = query.neq("id", excludeId);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const vendor = (vendorName ?? "").trim().toLowerCase();
  const duplicate = (data ?? []).find((c) => {
    if (!vendor) return true;
    return (c.vendor_name ?? "").trim().toLowerCase() === vendor;
  });

  return NextResponse.json({ duplicate: duplicate ?? null });
}
