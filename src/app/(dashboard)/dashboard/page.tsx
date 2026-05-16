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

  let workspaceName: string | null = null;
  if (profile.company_id) {
    const { data: company } = await supabase
      .from("companies")
      .select("name")
      .eq("id", profile.company_id)
      .single();
    workspaceName = company?.name ?? null;
  } else if (profile.firm_id) {
    const { data: firm } = await supabase
      .from("firms")
      .select("name")
      .eq("id", profile.firm_id)
      .single();
    workspaceName = firm?.name ?? null;
  }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();

  const [{ data: txs }, { data: prevTxs }, { data: notif }, { data: audit }] =
    await Promise.all([
      supabase
        .from("transactions")
        .select("id,status,total_amount,category,invoice_date,vendor_name,created_at,type")
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("transactions")
        .select("id,status,total_amount,type,created_at")
        .gte("created_at", prevMonthStart)
        .lt("created_at", monthStart),
      supabase
        .from("notifications")
        .select("*")
        .eq("recipient_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(5),
      (() => {
        // Audit feed scoped by role. RLS allows any user with a matching
        // firm_id to read firm-wide audits, which leaks other companies'
        // activity to company-scoped users. Filter on the app side too.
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

  // Prior-period comparison (previous calendar month)
  const prev = prevTxs ?? [];
  const prevAccepted = prev.filter((t) => t.status === "accepted");
  const prevSpend = prev
    .filter((t) => t.status === "accepted" && t.type !== "invoice_sales")
    .reduce((sum, t) => sum + Number(t.total_amount ?? 0), 0);
  const prevApprovalRate = prev.length
    ? Math.round((prevAccepted.length / prev.length) * 100)
    : 0;

  const pctChange = (curr: number, base: number): number | null => {
    if (!base) return null;
    return ((curr - base) / base) * 100;
  };
  const pointChange = (curr: number, base: number): number | null => {
    if (!prev.length) return null;
    return curr - base;
  };

  const totalDelta = pctChange(transactions.length, prev.length);
  const spendDelta = pctChange(monthlySpend, prevSpend);
  const approvalDelta = pointChange(approvalRate, prevApprovalRate);

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            Welcome back, {profile.full_name?.split(" ")[0] ?? "there"}.
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {workspaceName ?? "Your financial control center"}
          </h1>
          {workspaceName && (
            <p className="mt-1 text-xs text-muted-foreground">
              {profile.company_id ? "Company workspace" : "Firm workspace"}
            </p>
          )}
        </div>
      </header>

      <KPIRow
        total={transactions.length}
        pending={pending.length}
        spend={monthlySpend}
        approvalRate={approvalRate}
        totalDelta={totalDelta}
        spendDelta={spendDelta}
        approvalDelta={approvalDelta}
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
