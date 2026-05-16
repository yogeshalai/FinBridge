"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  Bot,
  Brain,
  ChevronRight,
  Eye,
  ShieldAlert,
  Sparkles,
  Wand2,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { InsightChip } from "./tx-utils";

const TONE: Record<
  InsightChip["tone"],
  { bg: string; text: string; ring: string; dot: string }
> = {
  primary: {
    bg: "bg-primary/10",
    text: "text-primary",
    ring: "ring-primary/30",
    dot: "bg-primary",
  },
  destructive: {
    bg: "bg-rose-500/10",
    text: "text-rose-500",
    ring: "ring-rose-500/30",
    dot: "bg-rose-500",
  },
  warning: {
    bg: "bg-amber-500/10",
    text: "text-amber-500",
    ring: "ring-amber-500/30",
    dot: "bg-amber-500",
  },
  success: {
    bg: "bg-emerald-500/10",
    text: "text-emerald-500",
    ring: "ring-emerald-500/30",
    dot: "bg-emerald-500",
  },
  info: {
    bg: "bg-cyan-500/10",
    text: "text-cyan-500",
    ring: "ring-cyan-500/30",
    dot: "bg-cyan-500",
  },
};

export function TxBanner({
  insights,
  onOpenAssistant,
  onReviewRisks,
  onViewInsights,
}: {
  insights: InsightChip[];
  onOpenAssistant: () => void;
  onReviewRisks: () => void;
  onViewInsights: () => void;
}) {
  const [index, setIndex] = useState(0);
  const headline = insights[index];

  useEffect(() => {
    if (insights.length === 0) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % insights.length);
    }, 5400);
    return () => clearInterval(id);
  }, [insights.length]);

  return (
    <motion.section
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-primary/10 via-fuchsia-500/5 to-cyan-500/10 p-5 md:p-6"
    >
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-primary/40 via-fuchsia-500/30 to-cyan-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-gradient-to-br from-cyan-500/30 to-emerald-500/20 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.04] grid-bg" />

      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 text-white shadow-lg shadow-primary/30">
              <Brain className="h-5 w-5" />
            </span>
            <h2 className="text-xl font-bold tracking-tight md:text-2xl">
              Transactions
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
              <Sparkles className="h-3 w-3" /> AI-Native
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Live
            </span>
          </div>

          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Your AI co-pilot continuously scans every invoice for duplicates,
            anomalies and vendor risk — and surfaces what deserves your
            attention right now.
          </p>

          <div className="mt-4 flex min-h-[58px] items-stretch">
            <AnimatePresence mode="wait">
              {headline && (
                <motion.button
                  key={headline.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35 }}
                  onClick={onReviewRisks}
                  className={cn(
                    "group flex w-full items-center gap-3 rounded-xl border bg-background/70 px-4 py-3 text-left shadow-sm backdrop-blur-xl transition-all hover:bg-background/90 hover:shadow-md",
                    "ring-1",
                    TONE[headline.tone].ring,
                  )}
                >
                  <span
                    className={cn(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                      TONE[headline.tone].bg,
                      TONE[headline.tone].text,
                    )}
                  >
                    <Zap className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold">
                        {headline.title}
                      </p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
                        <Bot className="h-2.5 w-2.5" />
                        {headline.confidence}% conf
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {headline.detail}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold",
                      TONE[headline.tone].text,
                    )}
                  >
                    {headline.action}
                    <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {insights.slice(0, 5).map((c, i) => (
              <motion.button
                key={c.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.05, duration: 0.25 }}
                onClick={() => setIndex(insights.findIndex((x) => x.id === c.id))}
                className={cn(
                  "group inline-flex items-center gap-1.5 rounded-full border bg-background/60 px-2.5 py-1 text-[11px] font-medium transition-all hover:scale-105 hover:bg-background/90",
                  c.id === headline?.id && "ring-1 ring-primary/40",
                )}
              >
                <span
                  className={cn("h-1.5 w-1.5 rounded-full", TONE[c.tone].dot)}
                />
                <span className="truncate">{c.title}</span>
              </motion.button>
            ))}
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-col gap-2 lg:w-auto lg:items-end">
          <div className="flex gap-2">
            <Button
              variant="gradient"
              size="sm"
              onClick={onOpenAssistant}
              className="gap-1.5"
            >
              <Wand2 className="h-3.5 w-3.5" />
              Open AI Assistant
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onReviewRisks}
              className="gap-1.5"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-rose-500" />
              Review Risks
            </Button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onViewInsights}
            className="gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <Eye className="h-3.5 w-3.5" />
            View all insights
          </Button>
          <div className="hidden flex-col items-end gap-1 text-[10px] text-muted-foreground lg:flex">
            <div className="inline-flex items-center gap-1">
              <BadgeCheck className="h-3 w-3 text-emerald-500" />
              SOC 2-grade audit trail
            </div>
            <div className="inline-flex items-center gap-1">
              <Activity className="h-3 w-3 text-cyan-500" />
              Real-time anomaly engine
            </div>
            <div className="inline-flex items-center gap-1">
              <AlertTriangle className="h-3 w-3 text-amber-500" />
              {insights.length} insights surfaced this week
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
