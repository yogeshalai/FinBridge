"use client";

import { Sparkles, TrendingDown, TrendingUp, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

interface Tx {
  category: string | null;
  total_amount: number | null;
  invoice_date: string | null;
  created_at: string;
  type: string;
  status: string;
}

export function AIInsights({ data }: { data: Tx[] }) {
  // Top expense category
  const totals: Record<string, number> = {};
  for (const t of data) {
    if (t.status !== "accepted") continue;
    if (t.type === "invoice_sales" || t.type === "payment_receipt") continue;
    const c = t.category || "Other";
    totals[c] = (totals[c] || 0) + Number(t.total_amount || 0);
  }
  const top = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];

  // Month over month
  const now = new Date();
  const ym = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
  const thisKey = ym(now);
  const prevKey = ym(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  let thisM = 0;
  let prevM = 0;
  for (const t of data) {
    if (t.status !== "accepted") continue;
    if (t.type === "invoice_sales" || t.type === "payment_receipt") continue;
    const d = new Date(t.invoice_date ?? t.created_at);
    const k = ym(d);
    if (k === thisKey) thisM += Number(t.total_amount || 0);
    else if (k === prevKey) prevM += Number(t.total_amount || 0);
  }
  const mom = prevM > 0 ? ((thisM - prevM) / prevM) * 100 : 0;

  // Largest single outflow
  const largest = [...data]
    .filter(
      (t) =>
        t.status === "accepted" &&
        t.type !== "invoice_sales" &&
        t.type !== "payment_receipt",
    )
    .sort((a, b) => Number(b.total_amount || 0) - Number(a.total_amount || 0))[0];

  const insights = [
    top && {
      icon: TrendingUp,
      tone: "text-primary",
      title: "Top expense head",
      body: `${top[0]} is the biggest spend at ${formatCurrency(top[1])}.`,
    },
    {
      icon: mom >= 0 ? TrendingUp : TrendingDown,
      tone: mom >= 0 ? "text-warning" : "text-success",
      title: `Month-over-month`,
      body:
        prevM > 0
          ? `Spend ${mom >= 0 ? "rose" : "dropped"} ${Math.abs(mom).toFixed(1)}% vs last month (${formatCurrency(thisM)} vs ${formatCurrency(prevM)}).`
          : "Not enough history yet for MoM comparison.",
    },
    largest && {
      icon: AlertTriangle,
      tone: "text-fuchsia-500",
      title: "Largest single bill",
      body: `${largest.category ?? "Uncategorised"} · ${formatCurrency(Number(largest.total_amount))}.`,
    },
  ].filter(Boolean) as { icon: any; tone: string; title: string; body: string }[];

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" /> AI insights
        </CardTitle>
        <CardDescription>
          Derived from your transactions — refreshed in realtime.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-3">
        {insights.map((i, idx) => (
          <div
            key={idx}
            className="rounded-xl border bg-gradient-to-br from-background to-muted/30 p-4"
          >
            <i.icon className={`h-4 w-4 ${i.tone}`} />
            <p className="mt-2 text-sm font-semibold">{i.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">{i.body}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
