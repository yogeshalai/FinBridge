import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { KPIRow } from "@/components/dashboard/kpi-row";
import { CashflowChart } from "@/components/dashboard/cashflow-chart";
import { CategoryDonut } from "@/components/dashboard/category-donut";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { AIInsights } from "@/components/dashboard/ai-insights";
import { PendingApprovalCard } from "@/components/dashboard/pending-approval-card";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";

export const metadata = { title: "Dashboard · FinBridge" };

export default async function DashboardPage() {
  const { profile } = await requireAuth();
  const supabase = await createSupabaseServerClient();

  const [{ data: txs }, { data: notif }, { data: audit }] = await Promise.all([
    supabase
      .from("transactions")
      .select("id,status,total_amount,category,invoice_date,vendor_name,created_at,type")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("notifications")
      .select("*")
      .eq("recipient_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const transactions = txs ?? [];
  const pending = transactions.filter(
    (t) => t.status === "uploaded" || t.status === "ai_processed" || t.status === "under_review",
  );
  const accepted = transactions.filter((t) => t.status === "accepted");
  const monthlySpend = transactions
    .filter((t) => t.status === "accepted" && t.type !== "invoice_sales")
    .reduce((sum, t) => sum + Number(t.total_amount ?? 0), 0);
  const approvalRate = transactions.length
    ? Math.round((accepted.length / transactions.length) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            Welcome back, {profile.full_name?.split(" ")[0] ?? "there"}.
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Your financial control center
          </h1>
        </div>
      </header>

      <KPIRow
        total={transactions.length}
        pending={pending.length}
        spend={monthlySpend}
        approvalRate={approvalRate}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Cash flow</CardTitle>
            <CardDescription>
              Inflow vs outflow across uploaded transactions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CashflowChart data={transactions} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Top categories</CardTitle>
            <CardDescription>Spend distribution this period</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryDonut data={transactions} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <AIInsights data={transactions} />
        <PendingApprovalCard transactions={pending.slice(0, 6)} />
      </div>

      <RecentActivity audit={audit ?? []} />
    </div>
  );
}
