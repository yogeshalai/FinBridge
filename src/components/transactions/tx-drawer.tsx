"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Bot,
  Brain,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Eye,
  FileText,
  Hash,
  Lightbulb,
  Mail,
  MessageCircle,
  Sparkles,
  TrendingDown,
  TrendingUp,
  User,
  X,
  ZoomIn,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  cn,
  formatCurrency,
  formatDate,
  formatDateTime,
  initials,
} from "@/lib/utils";
import { RowFlags, ConfidenceMeter, StatusPill } from "./tx-flags";
import { buildSparkPath, generateSparkline, type EnrichedTx } from "./tx-utils";

const SOURCE_META: Record<
  EnrichedTx["upload_source"],
  { label: string; icon: React.ElementType; tone: string }
> = {
  email: { label: "Email forwarded", icon: Mail, tone: "text-cyan-500" },
  manual: { label: "Manual upload", icon: User, tone: "text-primary" },
  drive: { label: "Drive sync", icon: FileText, tone: "text-emerald-500" },
  api: { label: "API integration", icon: Sparkles, tone: "text-fuchsia-500" },
  whatsapp: { label: "WhatsApp bot", icon: MessageCircle, tone: "text-emerald-500" },
};

function StepDot({
  state,
  label,
  time,
  who,
  isLast,
}: {
  state: "done" | "current" | "upcoming";
  label: string;
  time?: string;
  who?: string;
  isLast?: boolean;
}) {
  return (
    <div className="relative flex items-start gap-3">
      <div className="flex flex-col items-center">
        <span
          className={cn(
            "grid h-7 w-7 place-items-center rounded-full border-2 transition-all",
            state === "done"
              ? "border-emerald-500 bg-emerald-500/15 text-emerald-500"
              : state === "current"
                ? "border-primary bg-primary/15 text-primary"
                : "border-border bg-muted text-muted-foreground",
          )}
        >
          {state === "done" ? (
            <Check className="h-3.5 w-3.5" />
          ) : state === "current" ? (
            <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
          ) : (
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-50" />
          )}
        </span>
        {!isLast && (
          <span
            className={cn(
              "mt-1 h-8 w-0.5",
              state === "done" ? "bg-emerald-500/40" : "bg-border",
            )}
          />
        )}
      </div>
      <div className="pb-5">
        <p
          className={cn(
            "text-xs font-semibold",
            state === "upcoming" && "text-muted-foreground",
          )}
        >
          {label}
        </p>
        {(time || who) && (
          <p className="mt-0.5 text-[10px] text-muted-foreground">
            {who && <span className="font-medium text-foreground/80">{who}</span>}
            {who && time && " · "}
            {time}
          </p>
        )}
      </div>
    </div>
  );
}

function MiniSpark({ values, color }: { values: number[]; color: string }) {
  const path = buildSparkPath(values, 140, 36);
  return (
    <svg width="140" height="36" viewBox="0 0 140 36" className="overflow-visible">
      <defs>
        <linearGradient id={`mini-${color.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`${path} L 140 36 L 0 36 Z`}
        fill={`url(#mini-${color.replace("#", "")})`}
      />
      <path d={path} fill="none" stroke={color} strokeWidth="1.75" />
    </svg>
  );
}

export function TxDrawer({
  tx,
  open,
  onClose,
  onApprove,
  onReject,
  onNext,
  onPrev,
}: {
  tx: EnrichedTx | null;
  open: boolean;
  onClose: () => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
  onNext?: () => void;
  onPrev?: () => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [comment, setComment] = useState("");

  const status = tx?.status ?? "uploaded";

  const workflow = useMemo(() => {
    const order = ["uploaded", "ai_processed", "under_review", "accepted"] as const;
    const idx = order.indexOf(status as (typeof order)[number]);
    const rejected = status === "rejected";
    return order.map((stage, i) => ({
      stage,
      state:
        rejected && i >= 2
          ? "upcoming"
          : i < idx
            ? "done"
            : i === idx
              ? "current"
              : "upcoming",
    }));
  }, [status]);

  if (!tx) return null;

  const Source = SOURCE_META[tx.upload_source];

  const trend = generateSparkline(`${tx.vendor_name}-trend`, 12, 60);
  const vendorMonths = Array.from({ length: 6 }).map((_, i) => ({
    name: ["Dec", "Jan", "Feb", "Mar", "Apr", "May"][i],
    spend: Math.round(20 + trend[i] * 1.2),
  }));

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 280 }}
            className="fixed bottom-0 right-0 top-0 z-50 flex w-full flex-col overflow-hidden border-l border-border/60 bg-background shadow-2xl md:w-[640px] lg:w-[760px]"
          >
            <div className="relative shrink-0 border-b border-border/60 bg-gradient-to-br from-primary/10 via-fuchsia-500/5 to-cyan-500/10 p-5">
              <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gradient-to-br from-primary/30 via-fuchsia-500/20 to-cyan-500/20 blur-3xl" />
              <div className="relative">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={tx.status} />
                      <RowFlags tx={tx} />
                    </div>
                    <h2 className="mt-2 truncate text-2xl font-bold tracking-tight">
                      {tx.vendor_name ?? "Unknown vendor"}
                    </h2>
                    <p className="mt-1 inline-flex items-center gap-2 text-xs text-muted-foreground">
                      <Hash className="h-3 w-3" />
                      {tx.invoice_number ?? "—"}
                      <span className="text-border">·</span>
                      <Calendar className="h-3 w-3" />
                      {formatDate(tx.invoice_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {onPrev && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={onPrev}
                        className="h-7 w-7 rotate-180"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {onNext && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={onNext}
                        className="h-7 w-7"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={onClose}
                      className="h-7 w-7"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-lg border border-border/50 bg-background/70 p-3 backdrop-blur">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Total amount
                    </p>
                    <p className="mt-1 text-xl font-bold">
                      {formatCurrency(tx.total_amount)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border/50 bg-background/70 p-3 backdrop-blur">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      AI confidence
                    </p>
                    <div className="mt-2">
                      <ConfidenceMeter value={tx.ai_confidence} />
                    </div>
                  </div>
                  <div className="rounded-lg border border-border/50 bg-background/70 p-3 backdrop-blur">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Risk score
                    </p>
                    <p
                      className={cn(
                        "mt-1 text-xl font-bold",
                        tx.fraud_score > 80
                          ? "text-rose-500"
                          : tx.fraud_score > 55
                            ? "text-amber-500"
                            : "text-emerald-500",
                      )}
                    >
                      {tx.fraud_score}
                      <span className="ml-1 text-xs font-medium text-muted-foreground">
                        / 100
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1">
              <Tabs defaultValue="overview" className="flex h-full flex-col">
                <div className="border-b border-border/60 px-4 pt-2">
                  <TabsList className="h-9 w-full justify-start gap-1 bg-transparent p-0">
                    <TabsTrigger value="overview" className="h-8 text-xs">
                      Overview
                    </TabsTrigger>
                    <TabsTrigger value="preview" className="h-8 text-xs">
                      Invoice
                    </TabsTrigger>
                    <TabsTrigger value="ai" className="h-8 text-xs">
                      AI Extraction
                    </TabsTrigger>
                    <TabsTrigger value="workflow" className="h-8 text-xs">
                      Workflow
                    </TabsTrigger>
                    <TabsTrigger value="insights" className="h-8 text-xs">
                      Insights
                    </TabsTrigger>
                    <TabsTrigger value="audit" className="h-8 text-xs">
                      Audit
                    </TabsTrigger>
                  </TabsList>
                </div>

                <ScrollArea className="flex-1">
                  <div className="p-5">
                    <TabsContent value="overview" className="mt-0 space-y-4">
                      <Section title="Transaction details">
                        <DataRow
                          icon={Building2}
                          label="Vendor"
                          value={tx.vendor_name ?? "—"}
                        />
                        <DataRow
                          icon={Hash}
                          label="Invoice #"
                          value={tx.invoice_number ?? "—"}
                          mono
                        />
                        <DataRow
                          icon={Calendar}
                          label="Invoice date"
                          value={formatDate(tx.invoice_date)}
                        />
                        <DataRow
                          icon={FileText}
                          label="Type"
                          value={tx.type.replace(/_/g, " ")}
                          capitalize
                        />
                        <DataRow
                          icon={Sparkles}
                          label="Category"
                          value={tx.category ?? "Uncategorized"}
                          pill
                        />
                      </Section>

                      <Section title="Source & uploader">
                        <div className="rounded-lg border border-border/60 bg-card/40 p-3">
                          <div className="flex items-center gap-3">
                            <span
                              className={cn(
                                "grid h-8 w-8 place-items-center rounded-md bg-muted/40",
                                Source.tone,
                              )}
                            >
                              <Source.icon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold">{Source.label}</p>
                              <p className="text-[10px] text-muted-foreground">
                                Captured at {formatDateTime(tx.created_at)}
                              </p>
                            </div>
                          </div>
                          {tx.uploader_name && (
                            <div className="mt-3 flex items-center gap-2 border-t border-border/40 pt-3">
                              <Avatar className="h-7 w-7">
                                <AvatarFallback className="bg-primary/10 text-[11px] text-primary">
                                  {initials(tx.uploader_name)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="text-xs font-medium">
                                  {tx.uploader_name}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  Uploader
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </Section>

                      <Section title="Quick actions">
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="gap-2"
                          >
                            <Link href={`/review/${tx.id}`}>
                              <Eye className="h-3.5 w-3.5" />
                              Open full review
                            </Link>
                          </Button>
                          <Button variant="outline" size="sm" className="gap-2">
                            <Download className="h-3.5 w-3.5" />
                            Download invoice
                          </Button>
                        </div>
                      </Section>
                    </TabsContent>

                    <TabsContent value="preview" className="mt-0">
                      <div className="relative overflow-hidden rounded-xl border border-border/60 bg-muted/20">
                        <div className="flex items-center justify-between border-b border-border/60 bg-background/80 px-3 py-2 backdrop-blur">
                          <p className="text-xs font-semibold">
                            Invoice preview
                          </p>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => setZoom((z) => Math.max(0.6, z - 0.1))}
                            >
                              <span className="text-xs">-</span>
                            </Button>
                            <span className="w-10 text-center text-[10px] tabular-nums text-muted-foreground">
                              {Math.round(zoom * 100)}%
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => setZoom((z) => Math.min(2, z + 0.1))}
                            >
                              <span className="text-xs">+</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                            >
                              <ZoomIn className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                        <div className="grid h-[460px] place-items-center overflow-auto p-6">
                          <motion.div
                            animate={{ scale: zoom }}
                            transition={{ duration: 0.2 }}
                            className="relative aspect-[1/1.3] w-[340px] rounded-md border border-border/70 bg-white p-6 shadow-lg dark:bg-zinc-100"
                          >
                            <div className="border-b border-zinc-300 pb-3">
                              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                                Tax Invoice
                              </p>
                              <p className="mt-1 text-sm font-bold text-zinc-900">
                                {tx.vendor_name ?? "Vendor Pvt. Ltd."}
                              </p>
                              <p className="text-[9px] text-zinc-500">
                                GSTIN: 27AABCV1234N1Z9
                              </p>
                            </div>
                            <div className="mt-3 grid grid-cols-2 gap-2 text-[9px]">
                              <div>
                                <p className="font-semibold text-zinc-500">
                                  Invoice #
                                </p>
                                <p className="text-zinc-900">
                                  {tx.invoice_number ?? "INV-2026-0001"}
                                </p>
                              </div>
                              <div>
                                <p className="font-semibold text-zinc-500">Date</p>
                                <p className="text-zinc-900">
                                  {formatDate(tx.invoice_date)}
                                </p>
                              </div>
                            </div>
                            <div className="mt-3 rounded border border-zinc-300">
                              <div className="grid grid-cols-3 gap-1 border-b border-zinc-300 bg-zinc-50 p-1 text-[8px] font-semibold text-zinc-700">
                                <span>Item</span>
                                <span className="text-right">Qty</span>
                                <span className="text-right">Amount</span>
                              </div>
                              {[
                                {
                                  d: "Consulting · Q1",
                                  q: 1,
                                  a: Math.round(
                                    (tx.total_amount ?? 1000) * 0.7,
                                  ),
                                },
                                {
                                  d: "Travel reimbursement",
                                  q: 1,
                                  a: Math.round(
                                    (tx.total_amount ?? 1000) * 0.2,
                                  ),
                                },
                                {
                                  d: "GST 18%",
                                  q: 1,
                                  a: Math.round(
                                    (tx.total_amount ?? 1000) * 0.1,
                                  ),
                                },
                              ].map((r, i) => (
                                <div
                                  key={i}
                                  className="grid grid-cols-3 gap-1 border-b border-zinc-200 p-1 text-[8px] text-zinc-800"
                                >
                                  <span>{r.d}</span>
                                  <span className="text-right">{r.q}</span>
                                  <span className="text-right tabular-nums">
                                    ₹{r.a.toLocaleString("en-IN")}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="mt-3 flex justify-between border-t border-zinc-300 pt-2 text-[10px] font-bold text-zinc-900">
                              <span>Total</span>
                              <span className="tabular-nums">
                                {formatCurrency(tx.total_amount)}
                              </span>
                            </div>
                            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-1 py-0.5 text-[7px] font-bold uppercase tracking-wider text-emerald-700">
                              <Sparkles className="h-2 w-2" />
                              OCR locked
                            </span>
                            <span className="pointer-events-none absolute inset-x-2 top-[88px] h-4 rounded border-2 border-dashed border-primary/50 bg-primary/10" />
                            <span className="pointer-events-none absolute bottom-10 right-2 h-4 w-24 rounded border-2 border-dashed border-emerald-500/50 bg-emerald-500/10" />
                          </motion.div>
                        </div>
                      </div>
                      <p className="mt-2 text-[10px] text-muted-foreground">
                        Dotted regions show where AI extracted high-confidence
                        fields directly from the document.
                      </p>
                    </TabsContent>

                    <TabsContent value="ai" className="mt-0 space-y-4">
                      <div className="rounded-xl border border-primary/30 bg-gradient-to-br from-primary/5 via-fuchsia-500/5 to-cyan-500/5 p-4">
                        <div className="flex items-center gap-2">
                          <span className="grid h-7 w-7 place-items-center rounded-md bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 text-white">
                            <Brain className="h-3.5 w-3.5" />
                          </span>
                          <p className="text-sm font-semibold">AI reasoning</p>
                          <ConfidenceMeter value={tx.ai_confidence} />
                        </div>
                        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                          {tx.reasoning}
                        </p>
                      </div>

                      <Section title="Extracted fields">
                        <div className="space-y-2">
                          {[
                            {
                              k: "Vendor name",
                              v: tx.vendor_name ?? "—",
                              c: Math.min(99, tx.ai_confidence + 3),
                            },
                            {
                              k: "Invoice number",
                              v: tx.invoice_number ?? "—",
                              c: Math.max(60, tx.ai_confidence - 4),
                            },
                            {
                              k: "Invoice date",
                              v: formatDate(tx.invoice_date),
                              c: Math.min(99, tx.ai_confidence + 1),
                            },
                            {
                              k: "Total amount",
                              v: formatCurrency(tx.total_amount),
                              c: Math.min(99, tx.ai_confidence + 5),
                            },
                            {
                              k: "Category",
                              v: tx.category ?? "Inferred · Other",
                              c: Math.max(55, tx.ai_confidence - 12),
                            },
                            {
                              k: "GSTIN",
                              v: "27AABCV1234N1Z9",
                              c: Math.max(60, tx.ai_confidence - 7),
                            },
                          ].map((f) => (
                            <div
                              key={f.k}
                              className="flex items-center justify-between rounded-md border border-border/50 bg-muted/30 px-3 py-2"
                            >
                              <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                  {f.k}
                                </p>
                                <p className="text-xs font-medium">{f.v}</p>
                              </div>
                              <ConfidenceMeter value={f.c} />
                            </div>
                          ))}
                        </div>
                      </Section>

                      <Section title="Extraction timeline">
                        <div className="rounded-lg border border-border/60 bg-card/40 p-3 text-xs">
                          {[
                            { t: "OCR pipeline started", ms: 0 },
                            { t: "Layout parsing complete", ms: 420 },
                            { t: "Vendor name resolved against directory", ms: 980 },
                            { t: "GST + amount cross-validated", ms: 1640 },
                            { t: "Category inferred via LLM", ms: 2310 },
                            { t: "Duplicate scan complete", ms: 2890 },
                          ].map((s, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between border-b border-border/30 py-1.5 last:border-b-0"
                            >
                              <span>{s.t}</span>
                              <span className="font-mono text-[10px] text-muted-foreground">
                                +{s.ms}ms
                              </span>
                            </div>
                          ))}
                        </div>
                      </Section>
                    </TabsContent>

                    <TabsContent value="workflow" className="mt-0">
                      <div className="rounded-xl border border-border/60 bg-card/40 p-4">
                        {workflow.map((w, i) => (
                          <StepDot
                            key={w.stage}
                            state={w.state as "done" | "current" | "upcoming"}
                            label={
                              w.stage === "uploaded"
                                ? "Document uploaded"
                                : w.stage === "ai_processed"
                                  ? "AI extraction completed"
                                  : w.stage === "under_review"
                                    ? "Accountant reviewing"
                                    : "Approved & posted"
                            }
                            time={
                              w.state === "done"
                                ? `${i + 1}h ago`
                                : w.state === "current"
                                  ? "In progress"
                                  : undefined
                            }
                            who={
                              w.stage === "uploaded"
                                ? tx.uploader_name ?? "System"
                                : w.stage === "ai_processed"
                                  ? "FinBridge AI"
                                  : w.stage === "under_review"
                                    ? "Priya Sharma"
                                    : "Pending approver"
                            }
                            isLast={i === workflow.length - 1}
                          />
                        ))}
                      </div>

                      <div className="mt-4 rounded-xl border border-border/60 bg-card/40 p-4">
                        <p className="text-xs font-semibold">Add a comment</p>
                        <textarea
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          placeholder="Leave a note for the reviewer…"
                          rows={3}
                          className="mt-2 w-full resize-none rounded-md border border-border/60 bg-background px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-primary/40"
                        />
                        <div className="mt-2 flex items-center justify-end gap-2">
                          <Button variant="ghost" size="sm">
                            Cancel
                          </Button>
                          <Button size="sm" variant="gradient" className="gap-1.5">
                            <MessageCircle className="h-3 w-3" />
                            Post comment
                          </Button>
                        </div>
                      </div>

                      {tx.status === "accepted" || tx.status === "rejected" ? (
                        <div className="mt-4 flex items-center gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground">
                          <CheckCircle2
                            className={cn(
                              "h-3.5 w-3.5",
                              tx.status === "accepted"
                                ? "text-emerald-500"
                                : "text-rose-500",
                            )}
                          />
                          This transaction is{" "}
                          <span className="font-semibold text-foreground">
                            {tx.status === "accepted" ? "approved" : "rejected"}
                          </span>{" "}
                          and locked from further state changes. Audit trail is
                          preserved.
                        </div>
                      ) : (
                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <Button
                            size="sm"
                            variant="success"
                            className="gap-1.5"
                            onClick={() => onApprove?.(tx.id)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="gap-1.5"
                            onClick={() => onReject?.(tx.id)}
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="insights" className="mt-0 space-y-4">
                      <Section title="Duplicate detection">
                        <div className="rounded-lg border border-border/60 bg-card/40 p-3">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold">
                              Match probability
                            </p>
                            <span
                              className={cn(
                                "text-xs font-bold tabular-nums",
                                tx.duplicate_score > 78
                                  ? "text-rose-500"
                                  : "text-emerald-500",
                              )}
                            >
                              {tx.duplicate_score}%
                            </span>
                          </div>
                          <div className="relative mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                            <div
                              className={cn(
                                "absolute inset-y-0 left-0 rounded-full",
                                tx.duplicate_score > 78
                                  ? "bg-gradient-to-r from-rose-500 to-red-500"
                                  : "bg-gradient-to-r from-emerald-500 to-teal-500",
                              )}
                              style={{ width: `${tx.duplicate_score}%` }}
                            />
                          </div>
                          {tx.duplicate_score > 78 && (
                            <div className="mt-3 flex items-center gap-2 rounded-md border border-rose-500/30 bg-rose-500/5 p-2 text-[11px]">
                              <Copy className="h-3 w-3 text-rose-500" />
                              <span>
                                Similar to{" "}
                                <Link
                                  href="#"
                                  className="font-semibold text-rose-500 underline-offset-2 hover:underline"
                                >
                                  INV-2026-0421
                                </Link>{" "}
                                · same vendor + amount within 12 days
                              </span>
                            </div>
                          )}
                        </div>
                      </Section>

                      <Section title="Vendor spending trend (6m)">
                        <div className="rounded-lg border border-border/60 bg-card/40 p-3">
                          <div className="h-32">
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart data={vendorMonths}>
                                <defs>
                                  <linearGradient id="vendor-grad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
                                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                                  </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                <XAxis
                                  dataKey="name"
                                  fontSize={9}
                                  stroke="hsl(var(--muted-foreground))"
                                  axisLine={false}
                                  tickLine={false}
                                />
                                <YAxis hide />
                                <RTooltip
                                  contentStyle={{
                                    fontSize: 10,
                                    background: "hsl(var(--popover))",
                                    border: "1px solid hsl(var(--border))",
                                    borderRadius: 8,
                                  }}
                                />
                                <Area
                                  type="monotone"
                                  dataKey="spend"
                                  stroke="#3b82f6"
                                  fill="url(#vendor-grad)"
                                  strokeWidth={2}
                                />
                              </AreaChart>
                            </ResponsiveContainer>
                          </div>
                          <div className="mt-2 grid grid-cols-3 gap-2 border-t border-border/40 pt-2 text-[10px]">
                            <div>
                              <p className="font-semibold text-muted-foreground">
                                6-mo total
                              </p>
                              <p className="text-xs font-bold">
                                {formatCurrency(
                                  vendorMonths.reduce(
                                    (a, m) => a + m.spend * 1000,
                                    0,
                                  ),
                                )}
                              </p>
                            </div>
                            <div>
                              <p className="font-semibold text-muted-foreground">
                                Avg ticket
                              </p>
                              <p className="text-xs font-bold">
                                {formatCurrency(
                                  Math.round(
                                    vendorMonths.reduce(
                                      (a, m) => a + m.spend * 1000,
                                      0,
                                    ) / vendorMonths.length,
                                  ),
                                )}
                              </p>
                            </div>
                            <div>
                              <p className="font-semibold text-muted-foreground">
                                Trend
                              </p>
                              <p className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500">
                                <TrendingUp className="h-3 w-3" />
                                +14%
                              </p>
                            </div>
                          </div>
                        </div>
                      </Section>

                      <Section title="Recommendations">
                        <div className="space-y-2">
                          {[
                            {
                              icon: Lightbulb,
                              tone: "text-amber-500",
                              text: "Negotiate a quarterly rate with this vendor — projected save ₹42K.",
                            },
                            {
                              icon: TrendingDown,
                              tone: "text-emerald-500",
                              text: "Consolidate similar invoices to reduce manual review time by 38%.",
                            },
                            {
                              icon: AlertTriangle,
                              tone: "text-rose-500",
                              text: "Vendor risk elevated — request fresh KYC and re-verify GST.",
                            },
                          ].map((r, i) => (
                            <div
                              key={i}
                              className="flex items-start gap-2 rounded-md border border-border/50 bg-card/40 p-2.5"
                            >
                              <r.icon className={cn("mt-0.5 h-3.5 w-3.5", r.tone)} />
                              <p className="text-xs leading-snug">{r.text}</p>
                            </div>
                          ))}
                        </div>
                      </Section>
                    </TabsContent>

                    <TabsContent value="audit" className="mt-0">
                      <div className="rounded-xl border border-border/60 bg-card/40 p-3">
                        <div className="mb-3 flex items-center gap-2">
                          <Activity className="h-3.5 w-3.5 text-primary" />
                          <p className="text-xs font-semibold">Audit trail</p>
                          <span className="ml-auto inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                            Live
                          </span>
                        </div>
                        <div className="space-y-3">
                          {[
                            {
                              who: tx.uploader_name ?? "Uploader",
                              what: "uploaded the invoice via " + Source.label.toLowerCase(),
                              when: formatDateTime(tx.created_at),
                              icon: Source.icon,
                              tone: Source.tone,
                            },
                            {
                              who: "FinBridge AI",
                              what: `extracted ${Math.round(6 + tx.ai_confidence / 20)} fields with ${tx.ai_confidence}% confidence`,
                              when: "2 minutes later",
                              icon: Bot,
                              tone: "text-primary",
                            },
                            {
                              who: "FinBridge AI",
                              what: `flagged ${tx.flags.length} risk${tx.flags.length === 1 ? "" : "s"} — ${tx.flags.join(", ")}`,
                              when: "Just now",
                              icon: Sparkles,
                              tone: "text-fuchsia-500",
                            },
                            {
                              who: "Priya Sharma",
                              what: "opened the transaction for review",
                              when: "4 hours ago",
                              icon: Eye,
                              tone: "text-cyan-500",
                            },
                          ].map((e, i) => (
                            <div key={i} className="flex items-start gap-2.5">
                              <span
                                className={cn(
                                  "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border bg-background",
                                  e.tone,
                                )}
                              >
                                <e.icon className="h-3 w-3" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs">
                                  <span className="font-semibold">{e.who}</span>{" "}
                                  <span className="text-muted-foreground">
                                    {e.what}
                                  </span>
                                </p>
                                <p className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                                  <Clock className="h-2.5 w-2.5" />
                                  {e.when}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </TabsContent>
                  </div>
                </ScrollArea>
              </Tabs>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      {children}
    </div>
  );
}

function DataRow({
  icon: Icon,
  label,
  value,
  mono,
  capitalize,
  pill,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  mono?: boolean;
  capitalize?: boolean;
  pill?: boolean;
}) {
  return (
    <div className="flex items-center justify-between border-b border-border/30 py-2 last:border-b-0">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      {pill ? (
        <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
          {value}
        </span>
      ) : (
        <span
          className={cn(
            "text-xs font-medium",
            mono && "font-mono",
            capitalize && "capitalize",
          )}
        >
          {value}
        </span>
      )}
    </div>
  );
}
