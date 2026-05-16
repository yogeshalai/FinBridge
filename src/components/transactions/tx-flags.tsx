"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ScanLine,
  Shield,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { FLAG_META, type EnrichedTx, type RiskFlagKind } from "./tx-utils";

const ICONS = {
  check: CheckCircle2,
  alert: AlertTriangle,
  scan: ScanLine,
  copy: Copy,
  shield: Shield,
  spark: Sparkles,
  trend: TrendingUp,
};

const TONE_CLASS: Record<
  "success" | "warning" | "destructive" | "info" | "primary",
  string
> = {
  success:
    "bg-success/10 text-success border-success/30 hover:bg-success/20",
  warning:
    "bg-warning/10 text-warning border-warning/30 hover:bg-warning/20",
  destructive:
    "bg-destructive/10 text-destructive border-destructive/30 hover:bg-destructive/20",
  info: "bg-cyan-500/10 text-cyan-500 border-cyan-500/30 hover:bg-cyan-500/20",
  primary:
    "bg-primary/10 text-primary border-primary/30 hover:bg-primary/20",
};

export function RiskFlag({
  kind,
  confidence,
  compact = false,
}: {
  kind: RiskFlagKind;
  confidence?: number;
  compact?: boolean;
}) {
  const meta = FLAG_META[kind];
  const Icon = ICONS[meta.icon];
  return (
    <TooltipProvider delayDuration={120}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide transition-all",
              TONE_CLASS[meta.tone],
            )}
          >
            <Icon className="h-3 w-3" />
            {compact ? meta.short : meta.label}
            {confidence !== undefined && (
              <span className="ml-1 rounded-sm bg-background/60 px-1 py-px text-[9px] font-medium tabular-nums">
                {confidence}%
              </span>
            )}
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-[240px] text-xs leading-snug">
          <p className="font-semibold">{meta.label}</p>
          <p className="mt-0.5 text-muted-foreground">{meta.description}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/** Renders the most important 1–2 flags for a row, with overflow chip. */
export function RowFlags({ tx }: { tx: EnrichedTx }) {
  if (tx.flags.length === 0) return null;
  // Priority: fraud > duplicate > vendor_risk > low_confidence > high_value > needs_review > ai_verified
  const PRIORITY: RiskFlagKind[] = [
    "fraud",
    "duplicate",
    "vendor_risk",
    "low_confidence",
    "high_value",
    "needs_review",
    "ai_verified",
  ];
  const sorted = [...tx.flags].sort(
    (a, b) => PRIORITY.indexOf(a) - PRIORITY.indexOf(b),
  );
  const primary = sorted.slice(0, 2);
  const rest = sorted.slice(2);

  return (
    <div className="flex flex-wrap items-center gap-1">
      {primary.map((f) => (
        <RiskFlag
          key={f}
          kind={f}
          compact
          confidence={f === "ai_verified" || f === "low_confidence" ? tx.ai_confidence : undefined}
        />
      ))}
      {rest.length > 0 && (
        <TooltipProvider delayDuration={120}>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center rounded-full border border-border/60 bg-muted/40 px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                +{rest.length}
              </span>
            </TooltipTrigger>
            <TooltipContent side="top" className="space-y-1 p-2">
              {rest.map((f) => (
                <div key={f} className="flex items-center gap-1.5 text-[11px]">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" />
                  {FLAG_META[f].label}
                </div>
              ))}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </div>
  );
}

const STATUS_TINTS: Record<string, { dot: string; label: string }> = {
  uploaded: { dot: "bg-zinc-400", label: "Uploaded" },
  ai_processed: { dot: "bg-cyan-500", label: "AI Processed" },
  under_review: { dot: "bg-amber-500", label: "Under Review" },
  accepted: { dot: "bg-emerald-500", label: "Accepted" },
  rejected: { dot: "bg-rose-500", label: "Rejected" },
};

export function StatusPill({ status }: { status: string }) {
  const t = STATUS_TINTS[status] ?? STATUS_TINTS.uploaded;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/70 px-2 py-0.5 text-[11px] font-medium">
      <span className={cn("h-1.5 w-1.5 rounded-full", t.dot)} />
      {t.label}
    </span>
  );
}

export function ConfidenceMeter({ value }: { value: number }) {
  const tone =
    value >= 85
      ? "from-emerald-500 to-teal-500"
      : value >= 72
        ? "from-cyan-500 to-primary"
        : "from-amber-500 to-rose-500";
  return (
    <div className="flex items-center gap-2">
      <div className="relative h-1.5 w-14 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "absolute inset-y-0 left-0 bg-gradient-to-r",
            tone,
          )}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-[10px] font-semibold tabular-nums text-muted-foreground">
        {value}%
      </span>
    </div>
  );
}
