"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertOctagon,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Copy,
  IndianRupee,
  ScanLine,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatCurrency, cn } from "@/lib/utils";
import {
  buildSparkPath,
  generateSparkline,
  type KPIData,
} from "./tx-utils";

interface KPIDef {
  id: string;
  label: string;
  icon: React.ElementType;
  value: string;
  raw: number;
  delta: number;
  positiveIsGood: boolean;
  accent: string;
  glow: string;
  spark: number[];
  formatter?: (n: number) => string;
}

function AnimatedNumber({
  value,
  format,
}: {
  value: number;
  format: (n: number) => string;
}) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const dur = 700;
    const from = display;
    const to = value;
    let frame: number;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (to - from) * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <>{format(display)}</>;
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const path = buildSparkPath(values, 80, 24);
  const last = values[values.length - 1] ?? 0;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const stepX = 80 / (values.length - 1 || 1);
  const lastX = (values.length - 1) * stepX;
  const lastY = 24 - ((last - min) / span) * 24;
  return (
    <svg
      width="80"
      height="24"
      viewBox="0 0 80 24"
      className="overflow-visible"
      aria-hidden
    >
      <defs>
        <linearGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`${path} L 80 24 L 0 24 Z`}
        fill={`url(#grad-${color})`}
      />
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={lastX} cy={lastY} r="2" fill={color} />
      <circle cx={lastX} cy={lastY} r="4" fill={color} fillOpacity="0.25" />
    </svg>
  );
}

export function TxKpis({ kpis }: { kpis: KPIData }) {
  const defs: KPIDef[] = [
    {
      id: "total",
      label: "Total Transactions",
      icon: ScanLine,
      value: String(kpis.total),
      raw: kpis.total,
      delta: 12.4,
      positiveIsGood: true,
      accent: "from-primary via-fuchsia-500 to-cyan-500",
      glow: "from-primary/40 to-cyan-500/30",
      spark: generateSparkline("total", 14, 60),
    },
    {
      id: "ai",
      label: "AI Processed",
      icon: Sparkles,
      value: String(kpis.aiProcessed),
      raw: kpis.aiProcessed,
      delta: 14.0,
      positiveIsGood: true,
      accent: "from-cyan-500 to-primary",
      glow: "from-cyan-500/40 to-primary/30",
      spark: generateSparkline("ai", 14, 50),
    },
    {
      id: "pending",
      label: "Pending Review",
      icon: ClipboardList,
      value: String(kpis.pending),
      raw: kpis.pending,
      delta: -8.2,
      positiveIsGood: false,
      accent: "from-amber-500 to-orange-500",
      glow: "from-amber-500/40 to-orange-500/30",
      spark: generateSparkline("pending", 14, 30),
    },
    {
      id: "approved",
      label: "Approved",
      icon: CheckCircle2,
      value: String(kpis.approved),
      raw: kpis.approved,
      delta: 9.5,
      positiveIsGood: true,
      accent: "from-emerald-500 to-teal-500",
      glow: "from-emerald-500/40 to-teal-500/30",
      spark: generateSparkline("approved", 14, 40),
    },
    {
      id: "rejected",
      label: "Rejected",
      icon: XCircle,
      value: String(kpis.rejected),
      raw: kpis.rejected,
      delta: -4.1,
      positiveIsGood: false,
      accent: "from-rose-500 to-pink-500",
      glow: "from-rose-500/40 to-pink-500/30",
      spark: generateSparkline("rejected", 14, 18),
    },
    {
      id: "duplicates",
      label: "Duplicate Flags",
      icon: Copy,
      value: String(kpis.duplicates),
      raw: kpis.duplicates,
      delta: -8.0,
      positiveIsGood: false,
      accent: "from-violet-500 to-indigo-500",
      glow: "from-violet-500/40 to-indigo-500/30",
      spark: generateSparkline("dups", 14, 12),
    },
    {
      id: "fraud",
      label: "Fraud Alerts",
      icon: ShieldAlert,
      value: String(kpis.fraud),
      raw: kpis.fraud,
      delta: 3.2,
      positiveIsGood: false,
      accent: "from-red-500 to-rose-600",
      glow: "from-red-500/40 to-rose-500/30",
      spark: generateSparkline("fraud", 14, 8),
    },
    {
      id: "spend",
      label: "Monthly Spend",
      icon: IndianRupee,
      value: formatCurrency(kpis.monthlySpend),
      raw: kpis.monthlySpend,
      delta: 22.0,
      positiveIsGood: false,
      accent: "from-fuchsia-500 to-pink-500",
      glow: "from-fuchsia-500/40 to-pink-500/30",
      spark: generateSparkline("spend", 14, 80),
      formatter: (n) => formatCurrency(n),
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4">
      {defs.map((d, i) => {
        const up = d.delta >= 0;
        const good = (up && d.positiveIsGood) || (!up && !d.positiveIsGood);
        const Icon = d.icon;
        const color =
          d.id === "approved"
            ? "#10b981"
            : d.id === "fraud" || d.id === "rejected"
              ? "#f43f5e"
              : d.id === "pending"
                ? "#f59e0b"
                : d.id === "spend"
                  ? "#ec4899"
                  : d.id === "duplicates"
                    ? "#8b5cf6"
                    : "#3b82f6";
        const fmt = d.formatter ?? ((n: number) => Math.round(n).toLocaleString());
        return (
          <motion.div
            key={d.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.04 }}
            whileHover={{ y: -2 }}
          >
            <Card className="group relative h-full overflow-hidden p-4 transition-shadow hover:shadow-lg hover:shadow-primary/5">
              <div
                className={cn(
                  "pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br opacity-30 blur-2xl transition-opacity group-hover:opacity-50",
                  d.glow,
                )}
              />
              <div className="relative flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {d.label}
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight">
                    <AnimatedNumber value={d.raw} format={fmt} />
                  </p>
                </div>
                <div
                  className={cn(
                    "grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br text-white shadow-md",
                    d.accent,
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="relative mt-3 flex items-end justify-between gap-3">
                <span
                  className={cn(
                    "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                    good
                      ? "bg-emerald-500/10 text-emerald-500"
                      : "bg-rose-500/10 text-rose-500",
                  )}
                >
                  {up ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                  {up ? "+" : ""}
                  {d.delta.toFixed(1)}%
                </span>
                <Sparkline values={d.spark} color={color} />
              </div>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}

export function KpiSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="relative h-[120px] overflow-hidden rounded-xl border border-border/60 bg-card"
        >
          <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-muted to-transparent animate-[shimmer_1.5s_infinite]" />
        </div>
      ))}
    </div>
  );
}
