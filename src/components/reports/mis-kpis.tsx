"use client";

import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect, useState } from "react";
import {
  Building2,
  FileBarChart2,
  IndianRupee,
  ScanLine,
  Sparkles,
  TimerReset,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

function AnimatedNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
}) {
  const motionVal = useMotionValue(0);
  const display = useTransform(motionVal, (n) => {
    return `${prefix}${n.toLocaleString("en-IN", {
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals,
    })}${suffix}`;
  });
  useEffect(() => {
    const controls = animate(motionVal, value, { duration: 1.1, ease: "easeOut" });
    return controls.stop;
  }, [value, motionVal]);
  return <motion.span>{display}</motion.span>;
}

function MoneyAnimated({ value }: { value: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const controls = animate(0, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (latest) => setV(latest),
    });
    return controls.stop;
  }, [value]);
  return <>{formatCurrency(Math.round(v))}</>;
}

export type MisKpi = {
  label: string;
  value: number;
  display?: "number" | "currency";
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  badge?: string;
};

export function MisKpis({
  totalReports,
  pendingReports,
  companiesServed,
  monthlySpend,
  thisMonthReports,
  aiInsights,
}: {
  totalReports: number;
  pendingReports: number;
  companiesServed: number;
  monthlySpend: number;
  thisMonthReports: number;
  aiInsights: number;
}) {
  const kpis: MisKpi[] = [
    {
      label: "Reports Published",
      value: totalReports,
      icon: FileBarChart2,
      accent: "from-primary to-cyan-500",
    },
    {
      label: "Pending Reviews",
      value: pendingReports,
      icon: TimerReset,
      accent: "from-amber-500 to-orange-500",
      badge: pendingReports > 0 ? "Action needed" : "All clear",
    },
    {
      label: "Companies Served",
      value: companiesServed,
      icon: Building2,
      accent: "from-emerald-500 to-teal-500",
    },
    {
      label: "Monthly Expenses",
      value: monthlySpend,
      display: "currency",
      icon: IndianRupee,
      accent: "from-fuchsia-500 to-pink-500",
    },
    {
      label: "Reports This Month",
      value: thisMonthReports,
      icon: ScanLine,
      accent: "from-indigo-500 to-violet-500",
    },
    {
      label: "AI Insights Generated",
      value: aiInsights,
      icon: Sparkles,
      accent: "from-cyan-400 to-blue-600",
      badge: "AI",
    },
  ];

  return (
    <div className="grid gap-4 grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {kpis.map((c, i) => (
        <motion.div
          key={c.label}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: i * 0.06 }}
        >
          <Card className="group relative h-full overflow-hidden p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
            <div
              className={`absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br ${c.accent} opacity-25 blur-2xl transition-opacity group-hover:opacity-40`}
            />
            <div className="relative flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {c.label}
              </p>
              <div
                className={`rounded-md bg-gradient-to-br ${c.accent} p-1.5 text-white shadow-sm`}
              >
                <c.icon className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="relative mt-3 text-2xl font-bold tracking-tight">
              {c.display === "currency" ? (
                <MoneyAnimated value={c.value} />
              ) : (
                <AnimatedNumber value={c.value} />
              )}
            </div>
            {c.badge && (
              <div className="relative mt-2">
                <Badge variant="primary" className="text-[9px]">
                  {c.badge}
                </Badge>
              </div>
            )}
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
