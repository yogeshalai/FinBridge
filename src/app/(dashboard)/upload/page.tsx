import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { UploadCenter } from "@/components/upload/upload-center";

export const metadata = { title: "Upload Invoice · FinBridge" };

export default async function UploadPage() {
  const { profile } = await requireAuth();
  const supabase = await createSupabaseServerClient();

  // figure out a default companyId
  let companyId = profile.company_id;
  let companies: { id: string; name: string }[] = [];
  if (!companyId && profile.firm_id) {
    const { data } = await supabase
      .from("companies")
      .select("id,name")
      .eq("firm_id", profile.firm_id)
      .order("name");
    companies = data ?? [];
    companyId = companies[0]?.id ?? null;
  } else if (companyId) {
    const { data } = await supabase
      .from("companies")
      .select("id,name")
      .eq("id", companyId);
    companies = data ?? [];
  }

  const { data: recent } = await supabase
    .from("transactions")
    .select("id,vendor_name,total_amount,status,created_at,ai_confidence,category,type")
    .order("created_at", { ascending: false })
    .limit(10);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Upload Invoice</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Drop in invoices, salary registers, bank statements or receipts.
          Claude Vision will extract them in seconds.
        </p>
      </header>

      <UploadCenter
        defaultCompanyId={companyId ?? ""}
        companies={companies}
        recent={recent ?? []}
      />
    </div>
  );
}
