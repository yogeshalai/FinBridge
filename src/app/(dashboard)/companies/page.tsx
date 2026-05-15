import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CompaniesPanel } from "@/components/companies/companies-panel";

export const metadata = { title: "Companies · FinBridge" };

export default async function CompaniesPage() {
  const { profile } = await requireAuth(["firm_admin", "platform_admin"]);
  const supabase = await createSupabaseServerClient();

  const companiesQuery = supabase
    .from("companies")
    .select("*, payment_heads(id,name,code,is_income)")
    .order("created_at", { ascending: false });
  if (profile.firm_id) companiesQuery.eq("firm_id", profile.firm_id);
  const { data: companies } = await companiesQuery;

  return (
    <CompaniesPanel
      companies={(companies as any[]) ?? []}
      firmId={profile.firm_id ?? ""}
    />
  );
}
