"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowDownAZ,
  ArrowUpAZ,
  Brain,
  Building2,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";
import {
  cn,
  formatCurrency,
  formatDate,
  initials,
} from "@/lib/utils";
import { ConfidenceMeter, RowFlags, StatusPill } from "./tx-flags";
import { generateSparkline, buildSparkPath, type EnrichedTx } from "./tx-utils";

type SortKey = "date" | "amount" | "vendor" | "confidence" | "risk";
type SortDir = "asc" | "desc";

const SOURCE_ICON: Record<EnrichedTx["upload_source"], React.ElementType> = {
  email: Mail,
  manual: User,
  drive: Sparkles,
  api: Brain,
  whatsapp: MessageCircle,
};

export function TxTable({
  rows,
  selected,
  setSelected,
  onOpen,
  onDelete,
  showUploaderColumn,
  highlightIds,
  hideDeleteForRole,
  currentUserId,
}: {
  rows: EnrichedTx[];
  selected: Set<string>;
  setSelected: (s: Set<string>) => void;
  onOpen: (id: string) => void;
  onDelete: (row: EnrichedTx) => void;
  showUploaderColumn: boolean;
  highlightIds: Set<string>;
  hideDeleteForRole: boolean;
  currentUserId: string;
}) {
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({
    key: "date",
    dir: "desc",
  });
  const [expanded, setExpanded] = useState<string | null>(null);

  const sorted = useMemo(() => {
    const out = [...rows];
    out.sort((a, b) => {
      let cmp = 0;
      switch (sort.key) {
        case "vendor":
          cmp = (a.vendor_name ?? "").localeCompare(b.vendor_name ?? "");
          break;
        case "amount":
          cmp = Number(a.total_amount ?? 0) - Number(b.total_amount ?? 0);
          break;
        case "confidence":
          cmp = a.ai_confidence - b.ai_confidence;
          break;
        case "risk":
          cmp = a.fraud_score - b.fraud_score;
          break;
        case "date":
        default:
          cmp =
            new Date(a.created_at).getTime() -
            new Date(b.created_at).getTime();
      }
      return sort.dir === "asc" ? cmp : -cmp;
    });
    return out;
  }, [rows, sort]);

  function toggleSort(k: SortKey) {
    setSort((s) =>
      s.key === k
        ? { key: k, dir: s.dir === "asc" ? "desc" : "asc" }
        : { key: k, dir: k === "date" || k === "amount" ? "desc" : "asc" },
    );
  }

  const allSelected =
    sorted.length > 0 && sorted.every((r) => selected.has(r.id));

  function toggleAll() {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(sorted.map((r) => r.id)));
    }
  }

  function toggleRow(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  }

  if (rows.length === 0) {
    return (
      <Card className="p-10 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted">
          <Sparkles className="h-5 w-5 text-muted-foreground" />
        </div>
        <p className="mt-3 text-sm font-semibold">No transactions match</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Try clearing a filter or broadening the date range.
        </p>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 border-b border-border/70 bg-card/95 backdrop-blur">
            <tr className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="w-9 px-2 py-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="h-3.5 w-3.5 cursor-pointer accent-primary"
                  aria-label="Select all"
                />
              </th>
              <SortableHead
                onClick={() => toggleSort("vendor")}
                active={sort.key === "vendor"}
                dir={sort.dir}
              >
                Vendor / Source
              </SortableHead>
              <th className="px-3 py-3 text-left">Invoice</th>
              <SortableHead
                onClick={() => toggleSort("date")}
                active={sort.key === "date"}
                dir={sort.dir}
              >
                Date
              </SortableHead>
              <SortableHead
                onClick={() => toggleSort("amount")}
                active={sort.key === "amount"}
                dir={sort.dir}
                align="right"
              >
                Amount
              </SortableHead>
              <th className="px-3 py-3 text-left">Category</th>
              <th className="px-3 py-3 text-left">AI Flags</th>
              <SortableHead
                onClick={() => toggleSort("confidence")}
                active={sort.key === "confidence"}
                dir={sort.dir}
              >
                Confidence
              </SortableHead>
              <th className="px-3 py-3 text-left">Status</th>
              {showUploaderColumn && (
                <th className="px-3 py-3 text-left">Uploaded by</th>
              )}
              <th className="px-2 py-3 text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <AnimatePresence initial={false}>
            {sorted.map((t) => {
              const SourceIcon = SOURCE_ICON[t.upload_source];
              const isSelected = selected.has(t.id);
              const isHighlighted = highlightIds.has(t.id);
              const isExpanded = expanded === t.id;
              const colSpan = showUploaderColumn ? 11 : 10;
              return (
                <tbody key={t.id}>
                    <motion.tr
                      layout
                      initial={{ opacity: 0, y: 4 }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        backgroundColor: isHighlighted
                          ? "hsl(var(--primary) / 0.07)"
                          : "transparent",
                      }}
                      exit={{ opacity: 0, x: 40 }}
                      transition={{ duration: 0.2 }}
                      className={cn(
                        "group relative cursor-pointer border-b border-border/40 transition-colors hover:bg-muted/40",
                        isSelected && "bg-primary/[0.04]",
                        isHighlighted && "ring-1 ring-inset ring-primary/30",
                      )}
                      onClick={() => onOpen(t.id)}
                    >
                      {isHighlighted && (
                        <motion.span
                          layoutId={`hl-${t.id}`}
                          className="pointer-events-none absolute left-0 top-0 h-full w-0.5 bg-gradient-to-b from-primary via-fuchsia-500 to-cyan-500"
                        />
                      )}
                      <td
                        className="px-2 py-2.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRow(t.id)}
                          className="h-3.5 w-3.5 cursor-pointer accent-primary"
                          aria-label={`Select ${t.vendor_name ?? "transaction"}`}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpanded(isExpanded ? null : t.id);
                            }}
                            className="grid h-5 w-5 shrink-0 place-items-center rounded text-muted-foreground transition-transform hover:bg-muted hover:text-foreground"
                            aria-label="Expand row"
                          >
                            <ChevronRight
                              className={cn(
                                "h-3 w-3 transition-transform",
                                isExpanded && "rotate-90",
                              )}
                            />
                          </button>
                          <Avatar className="h-7 w-7">
                            <AvatarFallback className="bg-gradient-to-br from-primary/15 to-fuchsia-500/15 text-[10px] font-semibold text-primary">
                              {initials(t.vendor_name ?? "??")}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {t.vendor_name ?? "—"}
                            </p>
                            <p className="inline-flex items-center gap-1 text-[10px] capitalize text-muted-foreground">
                              <SourceIcon className="h-2.5 w-2.5" />
                              {t.upload_source}
                              <span className="text-border">·</span>
                              {t.type.replace(/_/g, " ")}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-muted-foreground">
                        {t.invoice_number ?? "—"}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground">
                        {formatDate(t.invoice_date)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <p className="font-semibold tabular-nums">
                          {formatCurrency(t.total_amount)}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        {t.category ? (
                          <span className="inline-flex items-center rounded-full border border-border/70 bg-muted/40 px-2 py-0.5 text-[11px] font-medium">
                            {t.category}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <RowFlags tx={t} />
                      </td>
                      <td className="px-3 py-2.5">
                        <ConfidenceMeter value={t.ai_confidence} />
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusPill status={t.status} />
                      </td>
                      {showUploaderColumn && (
                        <td className="px-3 py-2.5">
                          {t.uploader_name ? (
                            <TooltipProvider delayDuration={150}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Avatar className="h-6 w-6">
                                    <AvatarFallback className="bg-muted text-[10px]">
                                      {initials(t.uploader_name)}
                                    </AvatarFallback>
                                  </Avatar>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {t.uploader_name}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
                          )}
                        </td>
                      )}
                      <td
                        className="px-2 py-2.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <RowMenu
                          tx={t}
                          onOpen={() => onOpen(t.id)}
                          onDelete={() => onDelete(t)}
                          hideDelete={hideDeleteForRole}
                          isOwner={t.uploaded_by === currentUserId}
                        />
                      </td>
                    </motion.tr>
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.tr
                          key={`${t.id}-x`}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="border-b border-border/40 bg-muted/20"
                        >
                          <td colSpan={colSpan} className="p-0">
                            <ExpandedRow tx={t} onOpen={() => onOpen(t.id)} />
                          </td>
                        </motion.tr>
                    )}
                  </AnimatePresence>
                </tbody>
              );
            })}
          </AnimatePresence>
        </table>
      </div>
    </Card>
  );
}

function SortableHead({
  children,
  onClick,
  active,
  dir,
  align = "left",
}: {
  children: React.ReactNode;
  onClick: () => void;
  active: boolean;
  dir: SortDir;
  align?: "left" | "right";
}) {
  return (
    <th
      onClick={onClick}
      className={cn(
        "select-none cursor-pointer px-3 py-3 text-left transition-colors hover:text-foreground",
        align === "right" && "text-right",
      )}
    >
      <span
        className={cn(
          "inline-flex items-center gap-1",
          align === "right" && "justify-end",
        )}
      >
        {children}
        {active &&
          (dir === "asc" ? (
            <ArrowUpAZ className="h-3 w-3 text-primary" />
          ) : (
            <ArrowDownAZ className="h-3 w-3 text-primary" />
          ))}
      </span>
    </th>
  );
}

function RowMenu({
  tx,
  onOpen,
  onDelete,
  hideDelete,
  isOwner,
}: {
  tx: EnrichedTx;
  onOpen: () => void;
  onDelete: () => void;
  hideDelete: boolean;
  isOwner: boolean;
}) {
  const canDelete =
    !hideDelete &&
    (tx.status === "uploaded" ||
      tx.status === "ai_processed" ||
      tx.status === "under_review") &&
    isOwner;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 opacity-60 transition-opacity hover:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreHorizontal className="h-3.5 w-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 text-xs">
        <DropdownMenuLabel>Actions</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onOpen}>
          <Eye className="h-3.5 w-3.5" />
          Open drawer
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/review/${tx.id}`}>
            <Sparkles className="h-3.5 w-3.5" />
            Full review
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            navigator.clipboard.writeText(tx.invoice_number ?? "");
            toast.success("Invoice number copied");
          }}
        >
          <Copy className="h-3.5 w-3.5" />
          Copy invoice #
        </DropdownMenuItem>
        {canDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={onDelete}
              className="text-destructive focus:bg-destructive/10 focus:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ExpandedRow({
  tx,
  onOpen,
}: {
  tx: EnrichedTx;
  onOpen: () => void;
}) {
  const spark = generateSparkline(`${tx.vendor_name}-row-spark`, 14, 50);
  const path = buildSparkPath(spark, 160, 38);
  return (
    <div className="grid gap-4 px-6 py-4 md:grid-cols-[1.4fr_1fr_1fr]">
      <div className="rounded-lg border border-border/60 bg-card/60 p-3">
        <div className="flex items-center gap-2">
          <Brain className="h-3.5 w-3.5 text-primary" />
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            AI reasoning
          </p>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-foreground/90">
          {tx.reasoning}
        </p>
      </div>
      <div className="rounded-lg border border-border/60 bg-card/60 p-3">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Vendor 6m trend
          </p>
          <Building2 className="h-3.5 w-3.5 text-cyan-500" />
        </div>
        <svg
          width="160"
          height="38"
          viewBox="0 0 160 38"
          className="mt-2 overflow-visible"
        >
          <defs>
            <linearGradient id={`row-spark-${tx.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d={`${path} L 160 38 L 0 38 Z`}
            fill={`url(#row-spark-${tx.id})`}
          />
          <path d={path} fill="none" stroke="#3b82f6" strokeWidth="1.75" />
        </svg>
        <p className="mt-1 text-[10px] text-muted-foreground">
          {tx.vendor_name ?? "—"} · running 22% above median
        </p>
      </div>
      <div className="flex flex-col justify-between rounded-lg border border-border/60 bg-card/60 p-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Risk decomposition
          </p>
          <div className="mt-2 space-y-1.5 text-[11px]">
            <Bar label="Anomaly" value={tx.anomaly_score} tone="amber" />
            <Bar label="Duplicate" value={tx.duplicate_score} tone="violet" />
            <Bar label="Fraud" value={tx.fraud_score} tone="rose" />
          </div>
        </div>
        <div className="mt-2 flex justify-end">
          <Button size="sm" variant="gradient" onClick={onOpen} className="h-7 gap-1 text-[11px]">
            Open drawer
            <ChevronDown className="h-3 w-3 -rotate-90" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function Bar({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "amber" | "violet" | "rose";
}) {
  const colors: Record<typeof tone, string> = {
    amber: "from-amber-500 to-orange-500",
    violet: "from-violet-500 to-indigo-500",
    rose: "from-rose-500 to-red-500",
  };
  return (
    <div>
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">{value}</span>
      </div>
      <div className="relative mt-0.5 h-1 overflow-hidden rounded-full bg-muted">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className={cn("absolute inset-y-0 left-0 bg-gradient-to-r", colors[tone])}
        />
      </div>
    </div>
  );
}

/**
 * Scrolling table skeleton — useful for ssr/streaming fallbacks.
 */
export function TxTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <Card className="overflow-hidden">
      <div className="divide-y divide-border/40">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3">
            <div className="h-3.5 w-3.5 rounded bg-muted" />
            <div className="h-7 w-7 rounded-full bg-muted" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 w-1/3 rounded bg-muted" />
              <div className="h-2 w-1/4 rounded bg-muted/70" />
            </div>
            <div className="h-3 w-16 rounded bg-muted" />
            <div className="h-3 w-20 rounded bg-muted" />
            <div className="h-5 w-16 rounded-full bg-muted" />
          </div>
        ))}
      </div>
    </Card>
  );
}

/**
 * Activity ticker — small pulsing live feed of fake transaction events that
 * scroll past every few seconds. Adds enterprise "live system" feel.
 */
export function TxLiveFeed({ rows }: { rows: EnrichedTx[] }) {
  const messages = useMemo(() => buildLiveMessages(rows), [rows]);
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (messages.length === 0) return;
    const id = setInterval(() => {
      setIdx((i) => (i + 1) % messages.length);
    }, 3800);
    return () => clearInterval(id);
  }, [messages.length]);
  if (messages.length === 0) return null;
  const m = messages[idx];

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/70 px-3 py-1 backdrop-blur">
      <span className="relative grid h-2 w-2 place-items-center">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-500">
        Live
      </span>
      <AnimatePresence mode="wait">
        <motion.span
          key={idx}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25 }}
          className="max-w-[280px] truncate text-[11px] text-muted-foreground"
        >
          {m}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

function buildLiveMessages(rows: EnrichedTx[]): string[] {
  if (rows.length === 0) return [];
  const sample = rows.slice(0, Math.min(10, rows.length));
  return [
    `AI extracted ${sample[0]?.vendor_name ?? "vendor"} invoice`,
    `Priya Sharma is reviewing ${sample[1]?.invoice_number ?? "INV-2026"}`,
    `Duplicate flagged: ${sample[2]?.vendor_name ?? "vendor"}`,
    `${sample[3]?.vendor_name ?? "Vendor"} approved & posted to ledger`,
    `Fraud signal detected on ${sample[4]?.vendor_name ?? "vendor"}`,
    `AI categorised ${sample[5]?.vendor_name ?? "invoice"} as ${sample[5]?.category ?? "Other"}`,
    `Accountant pinged for review on ${sample[6]?.invoice_number ?? "INV"}`,
    `OCR rerun completed on ${sample[7]?.vendor_name ?? "invoice"}`,
  ];
}
