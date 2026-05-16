import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ReportsPanel } from "@/components/reports/reports-panel";

export const metadata = { title: "Reports · FinBridge" };

export default async function ReportsPage() {
  const { profile } = await requireAuth();
  const supabase = await createSupabaseServerClient();

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const monthStartIso = monthStart.toISOString();
  const monthEndIso = monthEnd.toISOString();
  const monthStartDate = monthStartIso.slice(0, 10);
  const monthEndDate = monthEndIso.slice(0, 10);

  const [{ data: reports }, { data: txs }, { data: monthlyTxs }, { data: audit }] =
    await Promise.all([
      supabase
        .from("reports")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("transactions")
        .select(
          "id,status,total_amount,category,invoice_date,vendor_name,created_at,type",
        )
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("transactions")
        .select(
          "id,status,total_amount,type,invoice_date,created_at,ai_confidence",
        )
        .or(
          `and(invoice_date.gte.${monthStartDate},invoice_date.lt.${monthEndDate}),and(invoice_date.is.null,created_at.gte.${monthStartIso},created_at.lt.${monthEndIso})`,
        ),
      (() => {
        // Audit feed scoped by role — defense-in-depth against the RLS
        // policy that allows any user with a matching firm_id to read
        // firm-wide audits.
        let q = supabase
          .from("audit_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(10);
        if (profile.role === "platform_admin") {
          // no scope filter
        } else if (
          profile.role === "firm_admin" ||
          profile.role === "accountant"
        ) {
          if (!profile.firm_id) return Promise.resolve({ data: [] as any });
          q = q.eq("firm_id", profile.firm_id);
        } else {
          if (!profile.company_id) return Promise.resolve({ data: [] as any });
          q = q.eq("company_id", profile.company_id);
        }
        return q;
      })(),
    ]);

  // Companies the user can publish to / filter against — scoped by role.
  // company_admin / uploader: only their own company (even though firm_id may
  // also be set on the profile). firm_admin / accountant: every company in
  // their firm. platform_admin: all companies.
  let companies: { id: string; name: string }[] = [];
  if (profile.role === "platform_admin") {
    const { data } = await supabase
      .from("companies")
      .select("id,name")
      .order("name");
    companies = data ?? [];
  } else if (
    (profile.role === "firm_admin" || profile.role === "accountant") &&
    profile.firm_id
  ) {
    const { data } = await supabase
      .from("companies")
      .select("id,name")
      .eq("firm_id", profile.firm_id)
      .order("name");
    companies = data ?? [];
  } else if (
    (profile.role === "company_admin" || profile.role === "uploader") &&
    profile.company_id
  ) {
    const { data } = await supabase
      .from("companies")
      .select("id,name")
      .eq("id", profile.company_id);
    companies = data ?? [];
  }

  return (
    <ReportsPanel
      role={profile.role}
      reports={reports ?? []}
      companies={companies}
      transactions={txs ?? []}
      monthlyTransactions={monthlyTxs ?? []}
      audit={audit ?? []}
    />
  );
}
