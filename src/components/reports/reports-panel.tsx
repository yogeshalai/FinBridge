"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { FileBarChart2, Sparkles, BookOpenCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MisKpis } from "@/components/reports/mis-kpis";
import { MisUpload } from "@/components/reports/mis-upload";
import { MisSummary } from "@/components/reports/mis-summary";
import { MisCharts } from "@/components/reports/mis-charts";
import { MisTable } from "@/components/reports/mis-table";
import { MisActivity } from "@/components/reports/mis-activity";
import { MisAIChat } from "@/components/reports/mis-ai-chat";
import { MisGenerate } from "@/components/reports/mis-generate";
import type { AppRole, AuditLog, Report } from "@/lib/types";

interface Tx {
  id: string;
  category: string | null;
  total_amount: number | null;
  invoice_date: string | null;
  created_at: string;
  type: string;
  status: string;
  vendor_name: string | null;
}

interface MonthlyTx {
  id: string;
  status: string;
  total_amount: number | null;
  type: string;
  invoice_date: string | null;
  created_at: string;
  ai_confidence: number | null;
}

export function ReportsPanel({
  role,
  reports,
  companies,
  transactions = [],
  monthlyTransactions = [],
  audit = [],
}: {
  role: AppRole;
  reports: Report[];
  companies: { id: string; name: string }[];
  transactions?: Tx[];
  monthlyTransactions?: MonthlyTx[];
  audit?: AuditLog[];
}) {
  const canUpload = ["firm_admin", "accountant", "platform_admin"].includes(role);

  const {
    totalReports,
    pendingReports,
    companiesServed,
    monthlySpend,
    thisMonthReports,
    aiInsightsCount,
  } = useMemo(() => {
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${now.getMonth()}`;
    const monthlySpend = monthlyTransactions
      .filter(
        (t) =>
          t.status === "accepted" &&
          t.type !== "invoice_sales" &&
          t.type !== "payment_receipt",
      )
      .reduce((sum, t) => sum + Number(t.total_amount ?? 0), 0);
    const thisMonthCount = reports.filter((r) => {
      const d = new Date(r.created_at);
      return `${d.getFullYear()}-${d.getMonth()}` === thisMonth;
    }).length;
    const pendingCount = transactions.filter(
      (t) =>
        t.status === "uploaded" ||
        t.status === "ai_processed" ||
        t.status === "under_review",
    ).length;
    const aiCount = monthlyTransactions.filter(
      (t) => t.ai_confidence !== null && t.ai_confidence !== undefined,
    ).length;
    return {
      totalReports: reports.length,
      pendingReports: pendingCount,
      companiesServed: companies.length,
      monthlySpend,
      thisMonthReports: thisMonthCount,
      aiInsightsCount: aiCount,
    };
  }, [reports, transactions, monthlyTransactions, companies.length]);

  return (
    <div className="space-y-6 pb-12">
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-fuchsia-500/5 to-cyan-500/10 p-6"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-primary/40 via-fuchsia-500/30 to-cyan-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-44 w-44 rounded-full bg-gradient-to-br from-cyan-500/30 to-emerald-500/20 blur-3xl" />
        <div className="relative flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 text-white shadow-lg">
                <FileBarChart2 className="h-5 w-5" />
              </span>
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                MIS Reports
              </h1>
              <Badge variant="primary" className="gap-1">
                <Sparkles className="h-3 w-3" /> AI-powered
              </Badge>
            </div>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Publish board-ready MIS reports, monitor financial health, and let AI
              surface the trends, vendors and risks that matter most.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 rounded-full border bg-background/60 px-2 py-1 backdrop-blur">
                <BookOpenCheck className="h-3 w-3 text-emerald-500" />
                {reports.length} reports published
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border bg-background/60 px-2 py-1 backdrop-blur">
                <Sparkles className="h-3 w-3 text-primary" />
                {aiInsightsCount} AI insights this month
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border bg-background/60 px-2 py-1 backdrop-blur">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                Live workspace
              </span>
            </div>
          </div>
          {canUpload && <MisGenerate companies={companies} />}
        </div>
      </motion.header>

      <MisKpis
        totalReports={totalReports}
        pendingReports={pendingReports}
        companiesServed={companiesServed}
        monthlySpend={monthlySpend}
        thisMonthReports={thisMonthReports}
        aiInsights={aiInsightsCount}
      />

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          {canUpload && (
            <MisUpload
              companies={companies}
              onPublished={() => {
                if (typeof window !== "undefined") {
                  setTimeout(() => location.reload(), 200);
                }
              }}
            />
          )}
          <MisActivity audit={audit} />
        </div>
        <div className="lg:col-span-2">
          <MisSummary data={transactions} />
        </div>
      </div>

      <MisCharts transactions={transactions} reports={reports} />

      <MisTable reports={reports} companies={companies} />

      <MisAIChat />
    </div>
  );
}
