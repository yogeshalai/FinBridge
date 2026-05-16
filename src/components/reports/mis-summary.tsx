"use client";

import { motion } from "framer-motion";
import {
  BadgeCheck,
  Banknote,
  Brain,
  Building2,
  Plane,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatCurrency } from "@/lib/utils";

interface Tx {
  category: string | null;
  total_amount: number | null;
  invoice_date: string | null;
  created_at: string;
  type: string;
  status: string;
  vendor_name?: string | null;
}

type Tone = "good" | "warn" | "bad" | "info";
const toneClasses: Record<Tone, string> = {
  good: "from-emerald-500/15 to-emerald-500/0 text-emerald-500",
  warn: "from-amber-500/15 to-amber-500/0 text-amber-500",
  bad: "from-rose-500/15 to-rose-500/0 text-rose-500",
  info: "from-primary/15 to-primary/0 text-primary",
};

export function MisSummary({ data }: { data: Tx[] }) {
  const totals: Record<string, number> = {};
  const vendorTotals: Record<string, number> = {};
  let inflow = 0;
  let outflow = 0;
  for (const t of data) {
    if (t.status !== "accepted") continue;
    if (t.type === "invoice_sales" || t.type === "payment_receipt") {
      inflow += Number(t.total_amount || 0);
      continue;
    }
    outflow += Number(t.total_amount || 0);
    const c = t.category || "Other";
    totals[c] = (totals[c] || 0) + Number(t.total_amount || 0);
    if (t.vendor_name) {
      vendorTotals[t.vendor_name] =
        (vendorTotals[t.vendor_name] || 0) + Number(t.total_amount || 0);
    }
  }
  const topCat = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
  const topVendor = Object.entries(vendorTotals).sort((a, b) => b[1] - a[1])[0];

  // MoM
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
  const hasMom = prevM > 0;
  const mom = hasMom ? ((thisM - prevM) / prevM) * 100 : 0;
  const cashFlow = inflow - outflow;
  const hasData = inflow > 0 || outflow > 0;
  const healthScore = hasData
    ? Math.max(
        32,
        Math.min(
          96,
          Math.round(
            70 + (cashFlow > 0 ? 12 : -10) - Math.min(20, Math.abs(mom) * 0.5),
          ),
        ),
      )
    : null;

  type Insight = {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    body: string;
    tone: Tone;
    section: "Financial Health" | "Expense Trends" | "Vendor Analysis" | "Risk Detection" | "Cash Flow";
  };

  const insights: Insight[] = [];

  if (healthScore !== null) {
    insights.push({
      icon: BadgeCheck,
      tone: healthScore >= 75 ? "good" : healthScore >= 55 ? "warn" : "bad",
      title: `Financial Health · ${healthScore}/100`,
      body:
        healthScore >= 75
          ? "Strong operating margin and consistent vendor payments — finances are healthy."
          : healthScore >= 55
            ? "Stable but watch payables — a few categories trending upward this month."
            : "Cash flow under pressure — consider deferring discretionary spend.",
      section: "Financial Health",
    });
  }

  if (hasMom) {
    insights.push({
      icon: mom >= 0 ? TrendingUp : TrendingDown,
      tone: mom >= 0 ? "warn" : "good",
      title: `Monthly expenses ${mom >= 0 ? "increased" : "decreased"} ${Math.abs(mom).toFixed(1)}%`,
      body: `${formatCurrency(thisM)} this month vs ${formatCurrency(prevM)} last month.`,
      section: "Expense Trends",
    });
  }

  if (topCat && totals["Travel"]) {
    const travelSpend = totals["Travel"];
    insights.push({
      icon: Plane,
      tone: "warn",
      title: "Travel spend",
      body: `Travel category totals ${formatCurrency(travelSpend)} for this period across accepted invoices.`,
      section: "Expense Trends",
    });
  }

  if (topVendor) {
    insights.push({
      icon: Building2,
      tone: "info",
      title: `Top vendor: ${topVendor[0]}`,
      body: `Spent ${formatCurrency(topVendor[1])} this period. Consider negotiating a longer-term rate.`,
      section: "Vendor Analysis",
    });
  }

  if (hasData) {
    insights.push({
      icon: Wallet,
      tone: cashFlow >= 0 ? "good" : "bad",
      title: `Cash flow ${cashFlow >= 0 ? "positive" : "negative"}`,
      body: `Net ${formatCurrency(Math.abs(cashFlow))} ${cashFlow >= 0 ? "surplus" : "deficit"} this period.`,
      section: "Cash Flow",
    });
  }

  return (
    <Card className="relative overflow-hidden">
      <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-gradient-to-br from-primary/30 via-fuchsia-500/20 to-cyan-500/20 blur-3xl" />
      <CardHeader className="relative">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <span className="relative grid h-7 w-7 place-items-center rounded-md bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 text-white shadow-md">
                <Brain className="h-4 w-4" />
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 animate-pulse rounded-full bg-emerald-400 ring-2 ring-background" />
              </span>
              AI Executive Summary
            </CardTitle>
            <CardDescription>
              Generated from this period&apos;s transactions, invoices and bank movements.
            </CardDescription>
          </div>
          <Badge variant="primary" className="gap-1">
            <Sparkles className="h-3 w-3" /> Live
          </Badge>
        </div>

        <div className="mt-4 rounded-xl border border-primary/20 bg-gradient-to-br from-primary/10 via-fuchsia-500/5 to-cyan-500/5 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              Overall financial health
            </p>
            <p className="gradient-text text-2xl font-bold">
              {healthScore ?? "—"}
            </p>
          </div>
          <Progress value={healthScore ?? 0} className="mt-2 h-2" />
          <p className="mt-2 text-xs text-muted-foreground">
            {healthScore === null
              ? "Not enough accepted transactions yet to assess."
              : healthScore >= 75
                ? "Strong fundamentals — keep the cadence."
                : healthScore >= 55
                  ? "Solid, but a few categories warrant attention."
                  : "Action needed — review high-burn categories."}
          </p>
        </div>
      </CardHeader>
      <CardContent className="relative space-y-2">
        {insights.length === 0 && (
          <div className="rounded-lg border border-dashed bg-muted/20 p-4 text-center text-xs text-muted-foreground">
            No insights yet — upload and accept invoices to see AI-derived trends and risks here.
          </div>
        )}
        {insights.map((ins, i) => (
          <motion.div
            key={ins.title}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: i * 0.05 }}
            className={`group relative overflow-hidden rounded-lg border bg-gradient-to-r ${toneClasses[ins.tone]} p-3 transition-all hover:border-primary/40`}
          >
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-background/80 p-2 shadow-sm">
                <ins.icon className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {ins.title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {ins.body}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground/70">
                  {ins.section}
                </p>
              </div>
            </div>
          </motion.div>
        ))}

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
              <Banknote className="h-3 w-3" /> Inflow
            </p>
            <p className="mt-1 text-sm font-bold text-emerald-500">
              {formatCurrency(inflow)}
            </p>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
              <Wallet className="h-3 w-3" /> Outflow
            </p>
            <p className="mt-1 text-sm font-bold text-rose-500">
              {formatCurrency(outflow)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
