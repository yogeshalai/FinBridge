import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { FirmsPanel } from "@/components/firms/firms-panel";

export const metadata = { title: "Firms · FinBridge" };

export default async function FirmsPage() {
  await requireAuth(["platform_admin"]);
  const supabase = await createSupabaseServerClient();
  const { data: firms } = await supabase
    .from("firms")
    .select("*, companies(id)")
    .order("created_at", { ascending: false });
  return <FirmsPanel firms={(firms as any[]) ?? []} />;
}
