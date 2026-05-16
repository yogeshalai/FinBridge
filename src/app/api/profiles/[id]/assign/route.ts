import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { AppRole } from "@/lib/types";

export const runtime = "nodejs";

const ALLOWED_ROLES: AppRole[] = [
  "firm_admin",
  "accountant",
  "company_admin",
  "uploader",
];

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await requireAuth();
  const { id } = await params;

  if (ctx.profile.role !== "platform_admin" && ctx.profile.role !== "firm_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: { firm_id?: string | null; company_id?: string | null; role?: AppRole };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  // Service-role read: RLS hides unassigned profiles from non-platform admins,
  // so look up via admin client. Authorization is enforced by the role gate
  // above and the firm-admin scope check below.
  const { data: target, error: targetErr } = await admin
    .from("profiles")
    .select("id, firm_id, company_id, role")
    .eq("id", id)
    .single();
  if (targetErr || !target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const nextFirm = body.firm_id === undefined ? target.firm_id : body.firm_id;
  const nextCompany =
    body.company_id === undefined ? target.company_id : body.company_id;
  const nextRole = (body.role ?? target.role) as AppRole;

  if (!ALLOWED_ROLES.includes(nextRole) && nextRole !== "platform_admin") {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }
  if (nextRole === "platform_admin" && ctx.profile.role !== "platform_admin") {
    return NextResponse.json(
      { error: "Only platform admins can grant platform admin" },
      { status: 403 },
    );
  }

  // Validate firm_id exists if provided
  if (nextFirm) {
    const { data: firm } = await admin
      .from("firms")
      .select("id")
      .eq("id", nextFirm)
      .maybeSingle();
    if (!firm) {
      return NextResponse.json({ error: "Firm not found" }, { status: 400 });
    }
  }

  // Validate company_id exists and (if firm set) belongs to that firm
  if (nextCompany) {
    const { data: company } = await admin
      .from("companies")
      .select("id, firm_id")
      .eq("id", nextCompany)
      .maybeSingle();
    if (!company) {
      return NextResponse.json({ error: "Company not found" }, { status: 400 });
    }
    if (nextFirm && company.firm_id !== nextFirm) {
      return NextResponse.json(
        { error: "Company does not belong to the selected firm" },
        { status: 400 },
      );
    }
    if (!nextFirm) {
      // If a company is set, auto-derive firm from it
      body.firm_id = company.firm_id;
    }
  }

  // Firm-admin scope check: can only touch users in their firm (or unassigned),
  // and can only assign to their own firm + companies in their firm.
  if (ctx.profile.role === "firm_admin") {
    const myFirm = ctx.profile.firm_id;
    if (!myFirm) {
      return NextResponse.json(
        { error: "Your account is not linked to a firm" },
        { status: 403 },
      );
    }
    if (target.firm_id && target.firm_id !== myFirm) {
      return NextResponse.json(
        { error: "User belongs to a different firm" },
        { status: 403 },
      );
    }
    if (nextFirm && nextFirm !== myFirm) {
      return NextResponse.json(
        { error: "Firm admins can only assign to their own firm" },
        { status: 403 },
      );
    }
  }

  const finalFirm =
    body.firm_id !== undefined ? body.firm_id : nextFirm;

  const { error: updateErr } = await admin
    .from("profiles")
    .update({
      firm_id: finalFirm,
      company_id: nextCompany,
      role: nextRole,
    })
    .eq("id", id);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
