"use client";

import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, ClipboardCheck, IndianRupee, ScanLine, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

type DeltaKind = "pct" | "points" | "label";

interface CardDef {
  label: string;
  value: string;
  icon: React.ElementType;
  accent: string;
  delta: string | null;
  deltaKind: DeltaKind;
  up: boolean;
}

function fmtPct(n: number): string {
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(1)}%`;
}

function fmtPoints(n: number): string {
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(1)} pts`;
}

export function KPIRow({
  total,
  pending,
  spend,
  approvalRate,
  totalDelta,
  spendDelta,
  approvalDelta,
}: {
  total: number;
  pending: number;
  spend: number;
  approvalRate: number;
  totalDelta?: number | null;
  spendDelta?: number | null;
  approvalDelta?: number | null;
}) {
  const cards: CardDef[] = [
    {
      label: "Total transactions",
      value: total.toLocaleString(),
      icon: ScanLine,
      accent: "from-primary to-cyan-500",
      delta: totalDelta == null ? null : fmtPct(totalDelta),
      deltaKind: "pct",
      up: (totalDelta ?? 0) >= 0,
    },
    {
      label: "Pending review",
      value: pending.toLocaleString(),
      icon: ClipboardCheck,
      accent: "from-amber-500 to-orange-500",
      delta: pending > 0 ? `${pending} open` : "All clear",
      deltaKind: "label",
      up: pending === 0,
    },
    {
      label: "Spend (accepted)",
      value: formatCurrency(spend),
      icon: IndianRupee,
      accent: "from-fuchsia-500 to-pink-500",
      delta: spendDelta == null ? null : fmtPct(spendDelta),
      deltaKind: "pct",
      up: (spendDelta ?? 0) <= 0, // lower spend = good (green); higher = warning
    },
    {
      label: "Approval rate",
      value: `${approvalRate}%`,
      icon: TrendingUp,
      accent: "from-emerald-500 to-teal-500",
      delta: approvalDelta == null ? null : fmtPoints(approvalDelta),
      deltaKind: "points",
      up: (approvalDelta ?? 0) >= 0,
    },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((c, i) => (
        <motion.div
          key={c.label}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: i * 0.05 }}
        >
          <Card className="relative overflow-hidden p-5">
            <div className={`absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br ${c.accent} opacity-20 blur-2xl`} />
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                {c.label}
              </p>
              <c.icon className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight">{c.value}</p>
            {c.delta ? (
              <p className={`mt-2 inline-flex items-center gap-1 text-xs font-medium ${c.up ? "text-success" : "text-warning"}`}>
                {c.up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {c.delta}
                {c.deltaKind !== "label" && (
                  <span className="ml-1 text-[10px] text-muted-foreground">vs last month</span>
                )}
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">No prior data</p>
            )}
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
