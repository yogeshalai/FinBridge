"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  Brain,
  ChevronDown,
  MessageSquare,
  Send,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
};

const SUGGESTED = [
  "What are top 5 expenses this month?",
  "Which vendor increased spend the most?",
  "Show unusual transactions",
  "Compare this month with last month",
  "Which company has highest burn?",
];

const RESPONSES: Record<string, string> = {
  expenses:
    "Top 5 expenses this month — Salaries ₹4.2L, Raw Materials ₹2.8L, Logistics ₹1.6L, Travel ₹92K, Utilities ₹64K. Travel rose 28% vs trailing 90-day average.",
  vendor:
    "Globex Logistics increased spend by 41% (₹71K → ₹245K). 6 invoices, average ticket ₹40.8K. I recommend negotiating a quarterly rate — projected save ₹42K.",
  unusual:
    "I flagged 3 anomalies: INV-2026-0431 (₹68K, 3.2σ above vendor median), INV-2026-0489 (duplicate of #0421), and a Sat 11pm transfer of ₹1.2L from your ops account.",
  compare:
    "MoM: Outflow up 14.2% (₹9.8L → ₹11.2L). Inflow up 11.4%. Net surplus shrank by ₹16K. Subscriptions and travel drove the increase.",
  burn:
    "Acme Manufacturing has the highest burn at ₹11.2L this month — ~22% above its 6-month median. Cash runway estimated at 8.4 months at this rate.",
  default:
    "Based on the MIS reports across your workspace: revenue is trending up 11.4% QoQ, expenses are concentrated in 3 categories, and cash flow is healthy. Ask me about a specific report, vendor, or category.",
};

function generate(query: string): string {
  const q = query.toLowerCase();
  if (q.includes("expense") || q.includes("top") || q.includes("spend"))
    return RESPONSES.expenses;
  if (q.includes("vendor") || q.includes("supplier")) return RESPONSES.vendor;
  if (q.includes("unusual") || q.includes("anomal") || q.includes("fraud"))
    return RESPONSES.unusual;
  if (q.includes("compare") || q.includes("month") || q.includes("previous"))
    return RESPONSES.compare;
  if (q.includes("burn") || q.includes("runway") || q.includes("company"))
    return RESPONSES.burn;
  return RESPONSES.default;
}

export function MisAIChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: "assistant",
      content:
        "Hi 👋 I'm your MIS copilot. Ask me about expenses, vendors, anomalies or trends — I'll pull insights from your reports in real time.",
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

    const full = generate(value);
    const assistantId = Date.now() + 1;
    setMessages((m) => [...m, { id: assistantId, role: "assistant", content: "" }]);

    let i = 0;
    const step = () => {
      i = Math.min(full.length, i + Math.max(2, Math.round(full.length / 60)));
      setMessages((m) =>
        m.map((msg) =>
          msg.id === assistantId ? { ...msg, content: full.slice(0, i) } : msg,
        ),
      );
      if (i < full.length) {
        setTimeout(step, 30);
      } else {
        setStreaming(false);
      }
    };
    setTimeout(step, 250);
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
              onClick={() => setOpen(true)}
              className="group relative flex items-center gap-2 rounded-full bg-gradient-to-r from-primary via-fuchsia-500 to-cyan-500 px-4 py-3 text-sm font-semibold text-white shadow-2xl shadow-primary/30 hover:shadow-primary/50"
            >
              <span className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-primary via-fuchsia-500 to-cyan-500 opacity-60 blur-xl transition-opacity group-hover:opacity-100" />
              <div className="relative grid h-7 w-7 place-items-center rounded-full bg-white/15 backdrop-blur">
                <Brain className="h-4 w-4" />
                <span className="absolute -right-0 -top-0 h-2 w-2 animate-pulse rounded-full bg-emerald-300 ring-2 ring-primary" />
              </div>
              Ask MIS Copilot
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
            className="fixed bottom-6 right-6 z-50 flex h-[560px] w-[380px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-border/60 bg-background/95 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b bg-gradient-to-r from-primary/10 via-fuchsia-500/5 to-cyan-500/10 p-3">
              <div className="flex items-center gap-2">
                <div className="relative grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 text-white shadow-md">
                  <Bot className="h-4 w-4" />
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 animate-pulse rounded-full bg-emerald-400 ring-2 ring-background" />
                </div>
                <div>
                  <p className="text-sm font-semibold">MIS Copilot</p>
                  <p className="text-[10px] text-muted-foreground">
                    AI-powered · streaming responses
                  </p>
                </div>
              </div>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setOpen(false)}>
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto p-3"
            >
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-2 ${m.role === "user" ? "justify-end" : ""}`}
                >
                  {m.role === "assistant" && (
                    <div className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 text-white">
                      <Sparkles className="h-3 w-3" />
                    </div>
                  )}
                  <div
                    className={`max-w-[78%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                      m.role === "user"
                        ? "rounded-br-sm bg-primary text-primary-foreground"
                        : "rounded-bl-sm border bg-muted/40"
                    }`}
                  >
                    {m.content}
                    {streaming &&
                      m === messages[messages.length - 1] &&
                      m.role === "assistant" && (
                        <span className="ml-0.5 inline-block h-3 w-1 animate-pulse bg-primary align-middle" />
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
              <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
                {SUGGESTED.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    disabled={streaming}
                    className="shrink-0 rounded-full border bg-background px-2.5 py-1 text-[10px] font-medium text-muted-foreground transition-all hover:border-primary/40 hover:text-foreground disabled:opacity-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border bg-background px-2 py-1">
                <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                  placeholder="Ask anything about your reports…"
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
                    BETA
                  </Badge>
                  Responses use mock data for demo
                </span>
                <button
                  onClick={() => setOpen(false)}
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
