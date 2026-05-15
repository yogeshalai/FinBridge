import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ReportsPanel } from "@/components/reports/reports-panel";

export const metadata = { title: "Reports · FinBridge" };

export default async function ReportsPage() {
  const { profile } = await requireAuth();
  const supabase = await createSupabaseServerClient();

  const { data: reports } = await supabase
    .from("reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  // Companies the user can publish to
  let companies: { id: string; name: string }[] = [];
  if (profile.firm_id) {
    const { data } = await supabase
      .from("companies")
      .select("id,name")
      .eq("firm_id", profile.firm_id)
      .order("name");
    companies = data ?? [];
  } else if (profile.company_id) {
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
    />
  );
}
