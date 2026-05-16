"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Banknote,
  Brain,
  Building2,
  CheckCircle2,
  Download,
  FileBarChart2,
  Loader2,
  ReceiptText,
  Sparkles,
  TrendingUp,
  Wallet,
  Wand2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";

type Source = "invoices" | "transactions" | "salaries" | "bank";
type Stage = "idle" | "collecting" | "analysing" | "drafting" | "done";

const SOURCE_META: Record<Source, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  invoices: { label: "Invoices", icon: ReceiptText },
  transactions: { label: "Transactions", icon: TrendingUp },
  salaries: { label: "Salary register", icon: Wallet },
  bank: { label: "Bank statements", icon: Banknote },
};

const STAGES: { key: Stage; label: string; pct: number }[] = [
  { key: "collecting", label: "Collecting data from connected sources…", pct: 22 },
  { key: "analysing", label: "Analysing transactions, vendors & cash flow…", pct: 58 },
  { key: "drafting", label: "Drafting executive summary & visualisations…", pct: 88 },
  { key: "done", label: "Report ready", pct: 100 },
];

export function MisGenerate({
  companies,
}: {
  companies: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? "");
  const [period, setPeriod] = useState("month");
  const [sources, setSources] = useState<Record<Source, boolean>>({
    invoices: true,
    transactions: true,
    salaries: true,
    bank: true,
  });
  const [stage, setStage] = useState<Stage>("idle");
  const [pct, setPct] = useState(0);
  const [insights, setInsights] = useState<string[]>([]);

  function toggleSource(s: Source) {
    setSources((prev) => ({ ...prev, [s]: !prev[s] }));
  }

  function reset() {
    setStage("idle");
    setPct(0);
    setInsights([]);
  }

  async function generate() {
    if (!Object.values(sources).some(Boolean)) {
      toast.error("Pick at least one data source");
      return;
    }
    reset();
    const steps: Stage[] = ["collecting", "analysing", "drafting", "done"];
    const targets = [22, 58, 88, 100];
    for (let i = 0; i < steps.length; i++) {
      setStage(steps[i]);
      await new Promise<void>((resolve) => {
        const start = i === 0 ? 0 : targets[i - 1];
        const end = targets[i];
        const duration = i === steps.length - 1 ? 600 : 1100;
        const t0 = performance.now();
        const tick = () => {
          const elapsed = performance.now() - t0;
          const ratio = Math.min(1, elapsed / duration);
          setPct(start + (end - start) * ratio);
          if (ratio < 1) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });
    }
    setInsights([
      "Operating margin held at 21% despite a 14% rise in expenses.",
      "Top vendor consolidation could save ₹62K/yr across logistics + SaaS.",
      "Travel category exceeded baseline by 28% — recommend a Q1 cap.",
      "3 anomalies flagged; review before next reconciliation cycle.",
      "Cash runway: 8.4 months at current burn rate — healthy.",
    ]);
  }

  return (
    <>
      <Button
        variant="gradient"
        size="lg"
        className="group relative overflow-hidden"
        onClick={() => setOpen(true)}
      >
        <span className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.4),transparent)] opacity-0 transition-opacity group-hover:opacity-100" />
        <Wand2 className="h-4 w-4" />
        Generate AI MIS Report
        <Badge variant="default" className="ml-1 bg-white/20 text-[9px] text-white">
          NEW
        </Badge>
      </Button>

      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) reset();
        }}
      >
        <DialogContent className="max-w-2xl overflow-hidden p-0">
          <div className="relative bg-gradient-to-br from-primary/15 via-fuchsia-500/10 to-cyan-500/15 p-6">
            <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gradient-to-br from-primary/40 to-fuchsia-500/30 blur-3xl" />
            <DialogHeader className="relative">
              <DialogTitle className="flex items-center gap-2 text-xl">
                <span className="relative grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 text-white shadow-md">
                  <Brain className="h-5 w-5" />
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 animate-pulse rounded-full bg-emerald-400 ring-2 ring-background" />
                </span>
                Generate AI MIS Report
              </DialogTitle>
              <DialogDescription>
                Aggregates your invoices, transactions, salaries and bank movements into a
                board-ready report — with charts, KPIs and recommendations.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="space-y-4 p-6">
            <AnimatePresence mode="wait">
              {stage === "idle" && (
                <motion.div
                  key="setup"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-muted-foreground">Company</p>
                      <Select value={companyId} onValueChange={setCompanyId}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {companies.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-muted-foreground">Period</p>
                      <Select value={period} onValueChange={setPeriod}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="month">Current month</SelectItem>
                          <SelectItem value="quarter">Current quarter</SelectItem>
                          <SelectItem value="ytd">Year to date</SelectItem>
                          <SelectItem value="prev-month">Previous month</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-medium text-muted-foreground">
                      Data sources
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {(Object.keys(SOURCE_META) as Source[]).map((s) => {
                        const meta = SOURCE_META[s];
                        const active = sources[s];
                        return (
                          <button
                            key={s}
                            onClick={() => toggleSource(s)}
                            className={`group flex items-center gap-3 rounded-lg border p-3 text-left transition-all ${
                              active
                                ? "border-primary/60 bg-primary/5"
                                : "hover:border-primary/30"
                            }`}
                          >
                            <div
                              className={`rounded-md p-2 ${active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                            >
                              <meta.icon className="h-3.5 w-3.5" />
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-medium">{meta.label}</p>
                              <p className="text-[10px] text-muted-foreground">
                                {active ? "Included" : "Click to include"}
                              </p>
                            </div>
                            <div
                              className={`grid h-5 w-5 place-items-center rounded-md border ${active ? "border-primary bg-primary text-primary-foreground" : ""}`}
                            >
                              {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Button
                    variant="gradient"
                    size="lg"
                    className="w-full"
                    onClick={generate}
                  >
                    <Sparkles className="h-4 w-4" />
                    Generate report
                  </Button>
                </motion.div>
              )}

              {stage !== "idle" && stage !== "done" && (
                <motion.div
                  key="progress"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4 py-4"
                >
                  <div className="flex items-center justify-center">
                    <div className="relative">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
                        className="grid h-20 w-20 place-items-center rounded-2xl bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 text-white shadow-2xl"
                      >
                        <Brain className="h-9 w-9" />
                      </motion.div>
                      <div className="absolute inset-0 -z-10 animate-pulse rounded-2xl bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 opacity-50 blur-2xl" />
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-semibold">
                      {STAGES.find((s) => s.key === stage)?.label}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Don&apos;t close this window — should take less than a minute.
                    </p>
                  </div>
                  <Progress value={pct} className="h-2" />
                  <div className="grid grid-cols-3 gap-2 text-center text-[10px] text-muted-foreground">
                    {STAGES.slice(0, 3).map((s) => {
                      const reached =
                        STAGES.findIndex((x) => x.key === s.key) <=
                        STAGES.findIndex((x) => x.key === stage);
                      return (
                        <div
                          key={s.key}
                          className={`rounded-md border p-2 ${reached ? "border-primary/40 bg-primary/5 text-primary" : ""}`}
                        >
                          {reached ? (
                            <CheckCircle2 className="mx-auto h-3.5 w-3.5" />
                          ) : (
                            <Loader2 className="mx-auto h-3.5 w-3.5 animate-spin" />
                          )}
                          <p className="mt-1 text-[10px] capitalize">{s.key}</p>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {stage === "done" && (
                <motion.div
                  key="done"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <Card className="overflow-hidden border-primary/30 bg-gradient-to-br from-primary/10 via-fuchsia-500/5 to-cyan-500/10 p-4">
                    <div className="flex items-center gap-3">
                      <div className="relative grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 text-white shadow-md">
                        <FileBarChart2 className="h-5 w-5" />
                        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-background" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">
                          {companies.find((c) => c.id === companyId)?.name ?? "MIS"} ·{" "}
                          {period === "month"
                            ? "Current month"
                            : period === "quarter"
                              ? "Current quarter"
                              : period === "ytd"
                                ? "Year to date"
                                : "Previous month"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          12-page report · 6 charts · 18 KPIs · {insights.length} insights
                        </p>
                      </div>
                      <Badge variant="success" className="gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Ready
                      </Badge>
                    </div>
                  </Card>

                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Sparkles className="h-3 w-3 text-primary" /> AI insights preview
                    </p>
                    {insights.map((ins, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.08 }}
                        className="flex items-start gap-2 rounded-md border bg-muted/30 p-2"
                      >
                        <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                        <p className="text-xs">{ins}</p>
                      </motion.div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="gradient"
                      className="flex-1"
                      onClick={() => {
                        toast.success("Downloading PDF…");
                        setTimeout(() => setOpen(false), 800);
                      }}
                    >
                      <Download className="h-4 w-4" />
                      Download PDF
                    </Button>
                    <Button variant="outline" onClick={reset}>
                      Generate again
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
