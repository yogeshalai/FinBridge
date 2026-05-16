"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Bot, Loader2, Send, Sparkles, User } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/lib/utils";

interface Msg { role: "user" | "assistant"; content: string }

const SUGGESTIONS = [
  "Show me unpaid invoices",
  "Top expenses this month",
  "Salaries paid in April",
  "What's pending approval?",
  "Largest single bill last quarter",
  "Compare cash flow this month vs last",
];

export function AssistantChat({ userName }: { userName: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Hi! I'm your FinBridge finance copilot — I can answer questions about your transactions, vendors, approvals, MIS reports and more. Ask me anything.",
    },
  ]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, pending]);

  async function send(text?: string) {
    const q = (text ?? input).trim();
    if (!q || pending) return;
    setInput("");
    const next: Msg[] = [...msgs, { role: "user", content: q }];
    setMsgs(next);
    setPending(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          question: q,
          history: next.slice(-8, -1),
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const { answer } = await res.json();
      setMsgs((m) => [...m, { role: "assistant", content: answer }]);
    } catch (err: any) {
      toast.error(err.message ?? "Assistant failed");
      setMsgs((m) => [
        ...m,
        {
          role: "assistant",
          content:
            "I couldn't reach the model right now. Please check ANTHROPIC_API_KEY and try again.",
        },
      ]);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid h-full gap-6 lg:grid-cols-4">
      <Card className="lg:col-span-3 flex h-[calc(100vh-9rem)] flex-col overflow-hidden">
        <CardHeader className="border-b shrink-0">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            FinBridge Assistant
          </CardTitle>
          <CardDescription>
            Powered by Claude · grounded in your real transactions
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-1 min-h-0 flex-col p-0">
          <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto p-6 space-y-4">
            {msgs.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}
              >
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className={m.role === "user" ? "bg-secondary text-secondary-foreground" : "bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 text-white"}>
                    {m.role === "user" ? initials(userName) : <Bot className="h-4 w-4" />}
                  </AvatarFallback>
                </Avatar>
                <div
                  className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  }`}
                >
                  {m.content}
                </div>
              </motion.div>
            ))}
            {pending && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" /> Claude is thinking…
              </div>
            )}
          </div>
          <form
            className="shrink-0 border-t bg-background/60 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <div className="flex gap-2">
              <Input
                placeholder="Ask about invoices, vendors, approvals, spend trends…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <Button type="submit" variant="gradient" disabled={pending}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Try asking</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="block w-full rounded-lg border bg-background px-3 py-2 text-left text-sm hover:border-primary/40 hover:bg-muted/40"
              >
                {s}
              </button>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 text-xs text-muted-foreground">
            Answers are grounded in transactions and reports you have permission
            to see — Postgres RLS scopes the context.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
