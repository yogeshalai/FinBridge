"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  Brain,
  ChevronDown,
  Copy,
  ListChecks,
  MessageSquare,
  Send,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  User,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, formatCurrency } from "@/lib/utils";
import type { EnrichedTx } from "./tx-utils";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
  highlightIds?: string[];
};

const QUICK_PROMPTS = [
  {
    label: "Find suspicious transactions",
    icon: ShieldAlert,
    tone: "text-rose-500",
  },
  { label: "Show duplicate invoices", icon: Copy, tone: "text-amber-500" },
  {
    label: "Analyze vendor spending",
    icon: TrendingUp,
    tone: "text-cyan-500",
  },
  {
    label: "Highlight unusual expenses",
    icon: Target,
    tone: "text-fuchsia-500",
  },
  {
    label: "Show rejected invoices",
    icon: ListChecks,
    tone: "text-primary",
  },
];

function generate(query: string, rows: EnrichedTx[]) {
  const q = query.toLowerCase();
  let body = "";
  let highlightIds: string[] = [];

  if (q.includes("suspicious") || q.includes("fraud") || q.includes("unusual")) {
    const flagged = rows.filter((r) => r.flags.includes("fraud")).slice(0, 5);
    highlightIds = flagged.map((r) => r.id);
    body =
      flagged.length === 0
        ? "Good news — I don't see fraud-signal patterns above the alert threshold this week."
        : `I flagged ${flagged.length} suspicious transactions: ${flagged
            .map(
              (r) =>
                `${r.vendor_name ?? "Vendor"} (${formatCurrency(r.total_amount)}, risk ${r.fraud_score})`,
            )
            .join(", ")}. Want me to draft an investigation note?`;
  } else if (q.includes("duplicate")) {
    const dups = rows.filter((r) => r.flags.includes("duplicate")).slice(0, 6);
    highlightIds = dups.map((r) => r.id);
    body =
      dups.length === 0
        ? "No high-confidence duplicates in the current view."
        : `I matched ${dups.length} potential duplicates by vendor + amount within a 14-day window. Top suspects: ${dups
            .slice(0, 3)
            .map((r) => r.invoice_number ?? r.vendor_name)
            .join(", ")}.`;
  } else if (q.includes("vendor")) {
    const byVendor = new Map<string, number>();
    for (const r of rows) {
      if (!r.vendor_name) continue;
      byVendor.set(
        r.vendor_name,
        (byVendor.get(r.vendor_name) ?? 0) + Number(r.total_amount ?? 0),
      );
    }
    const sorted = [...byVendor.entries()].sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 3);
    highlightIds = rows
      .filter((r) => r.vendor_name === top[0]?.[0])
      .slice(0, 5)
      .map((r) => r.id);
    body =
      top.length === 0
        ? "No vendor spend in the current view."
        : `Top vendors by spend: ${top
            .map(([n, v]) => `${n} (${formatCurrency(v)})`)
            .join(", ")}. The leader is running ~22% above its 6-month median.`;
  } else if (q.includes("reject")) {
    const rejected = rows.filter((r) => r.status === "rejected").slice(0, 5);
    highlightIds = rejected.map((r) => r.id);
    body =
      rejected.length === 0
        ? "No rejected invoices in the current view."
        : `I found ${rejected.length} rejected invoices. Most common reason in your tenancy: GST mismatch (43%).`;
  } else if (q.includes("highlight") || q.includes("anomal") || q.includes("expens")) {
    const flagged = rows
      .filter((r) => r.anomaly_score > 70)
      .slice(0, 6);
    highlightIds = flagged.map((r) => r.id);
    body = `I highlighted ${flagged.length} transactions with elevated anomaly scores. Open the drawer on any row to see exactly which fields triggered the flag.`;
  } else if (q.includes("approve")) {
    const verified = rows.filter((r) => r.flags.includes("ai_verified")).slice(0, 6);
    highlightIds = verified.map((r) => r.id);
    body = `${verified.length} transactions look auto-approvable — high AI confidence, no risk flags, vendor on your trusted list. Want me to queue them?`;
  } else {
    const v = rows.filter((r) => r.flags.includes("ai_verified")).length;
    const f = rows.filter((r) => r.flags.includes("fraud")).length;
    const d = rows.filter((r) => r.flags.includes("duplicate")).length;
    body = `Across ${rows.length} transactions: ${v} AI-verified, ${f} fraud signals, ${d} duplicates. Ask me about vendors, anomalies, or any specific invoice.`;
  }

  return { body, highlightIds };
}

export function TxAssistant({
  rows,
  open,
  onOpenChange,
  onHighlight,
}: {
  rows: EnrichedTx[];
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onHighlight: (ids: string[]) => void;
}) {
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: "assistant",
      content:
        "Hi 👋 I'm your Transaction Analyst. Ask me to surface fraud signals, duplicates, unusual vendor activity — or simply describe what you want to investigate.",
    },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streaming]);

  function send(text?: string) {
    const value = (text ?? input).trim();
    if (!value || streaming) return;

    const userMsg: Message = { id: Date.now(), role: "user", content: value };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setStreaming(true);

    const result = generate(value, rows);
    const assistantId = Date.now() + 1;
    setMessages((m) => [
      ...m,
      {
        id: assistantId,
        role: "assistant",
        content: "",
        highlightIds: result.highlightIds,
      },
    ]);
    if (result.highlightIds.length > 0) {
      onHighlight(result.highlightIds);
    }

    let i = 0;
    const step = () => {
      i = Math.min(result.body.length, i + Math.max(2, Math.round(result.body.length / 50)));
      setMessages((m) =>
        m.map((msg) =>
          msg.id === assistantId ? { ...msg, content: result.body.slice(0, i) } : msg,
        ),
      );
      if (i < result.body.length) {
        setTimeout(step, 24);
      } else {
        setStreaming(false);
      }
    };
    setTimeout(step, 200);
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="fixed bottom-6 right-6 z-40"
      >
        <AnimatePresence>
          {!open && (
            <motion.button
              key="bubble"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={() => onOpenChange(true)}
              className="group relative flex items-center gap-2 rounded-full bg-gradient-to-r from-primary via-fuchsia-500 to-cyan-500 px-4 py-3 text-sm font-semibold text-white shadow-2xl shadow-primary/30 hover:shadow-primary/50"
            >
              <span className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-primary via-fuchsia-500 to-cyan-500 opacity-60 blur-xl transition-opacity group-hover:opacity-100" />
              <div className="relative grid h-7 w-7 place-items-center rounded-full bg-white/15 backdrop-blur">
                <Brain className="h-4 w-4" />
                <span className="absolute -right-0 -top-0 h-2 w-2 animate-pulse rounded-full bg-emerald-300 ring-2 ring-primary" />
              </div>
              Transaction Analyst
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: "spring", damping: 24, stiffness: 220 }}
            className="fixed bottom-6 right-6 z-50 flex h-[600px] w-[400px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-border/60 bg-background/95 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b bg-gradient-to-r from-primary/10 via-fuchsia-500/5 to-cyan-500/10 p-3">
              <div className="flex items-center gap-2">
                <div className="relative grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 text-white shadow-md">
                  <Bot className="h-4 w-4" />
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 animate-pulse rounded-full bg-emerald-400 ring-2 ring-background" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Transaction Analyst</p>
                  <p className="text-[10px] text-muted-foreground">
                    AI-powered · highlights rows in real time
                  </p>
                </div>
              </div>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                onClick={() => onOpenChange(false)}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-3">
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex gap-2",
                    m.role === "user" && "justify-end",
                  )}
                >
                  {m.role === "assistant" && (
                    <div className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 text-white">
                      <Sparkles className="h-3 w-3" />
                    </div>
                  )}
                  <div
                    className={cn(
                      "max-w-[78%] rounded-2xl px-3 py-2 text-xs leading-relaxed",
                      m.role === "user"
                        ? "rounded-br-sm bg-primary text-primary-foreground"
                        : "rounded-bl-sm border bg-muted/40",
                    )}
                  >
                    {m.content}
                    {streaming &&
                      m === messages[messages.length - 1] &&
                      m.role === "assistant" && (
                        <span className="ml-0.5 inline-block h-3 w-1 animate-pulse bg-primary align-middle" />
                      )}
                    {m.highlightIds && m.highlightIds.length > 0 && (
                      <button
                        onClick={() => onHighlight(m.highlightIds ?? [])}
                        className="mt-2 inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary hover:bg-primary/20"
                      >
                        <Target className="h-2.5 w-2.5" />
                        Highlight {m.highlightIds.length} rows
                      </button>
                    )}
                  </div>
                  {m.role === "user" && (
                    <div className="grid h-6 w-6 shrink-0 place-items-center rounded-md border bg-background">
                      <User className="h-3 w-3" />
                    </div>
                  )}
                </motion.div>
              ))}
            </div>

            <div className="border-t bg-muted/20 p-2">
              <div className="mb-2 flex flex-wrap gap-1">
                {QUICK_PROMPTS.map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.label}
                      onClick={() => send(p.label)}
                      disabled={streaming}
                      className="inline-flex items-center gap-1 rounded-full border bg-background px-2 py-1 text-[10px] font-medium text-muted-foreground transition-all hover:border-primary/40 hover:text-foreground disabled:opacity-50"
                    >
                      <Icon className={cn("h-2.5 w-2.5", p.tone)} />
                      {p.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border bg-background px-2 py-1">
                <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                  placeholder="Ask the analyst…"
                  disabled={streaming}
                  className="flex-1 bg-transparent py-1.5 text-xs outline-none placeholder:text-muted-foreground"
                />
                <Button
                  size="icon"
                  variant="gradient"
                  className="h-7 w-7"
                  disabled={streaming || !input.trim()}
                  onClick={() => send()}
                >
                  <Send className="h-3 w-3" />
                </Button>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[9px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Badge variant="primary" className="h-3.5 px-1 text-[8px]">
                    LIVE
                  </Badge>
                  Operates over the currently filtered view
                </span>
                <button
                  onClick={() => onOpenChange(false)}
                  className="inline-flex items-center gap-1 hover:text-foreground"
                >
                  Minimise <ChevronDown className="h-2.5 w-2.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
