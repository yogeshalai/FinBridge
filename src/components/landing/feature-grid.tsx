"use client";

import { motion } from "framer-motion";
import {
  Bot,
  Building2,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Workflow as WorkflowIcon,
  FileBarChart,
  Bell,
  Users,
  History,
} from "lucide-react";

const features = [
  {
    icon: Building2,
    title: "Three-tier multi-tenancy",
    desc: "Platform Admin → Accounting Firm → Company. Tenant-isolated by Supabase RLS down to every row.",
  },
  {
    icon: ScanLine,
    title: "Claude Vision invoice OCR",
    desc: "Upload a PDF or photo of an invoice. Claude extracts vendor, GSTIN, line items and totals — with confidence scores.",
  },
  {
    icon: WorkflowIcon,
    title: "Accountant review queue",
    desc: "Side-by-side preview & editable extraction. One-click approve, reject with reason, or send back to uploader.",
  },
  {
    icon: ShieldCheck,
    title: "RBAC + row-level security",
    desc: "Five built-in roles, hardened with Postgres RLS so a company never sees another company’s data.",
  },
  {
    icon: Bot,
    title: "AI finance assistant",
    desc: "Ask “show unpaid invoices” or “top expenses this month” — Claude answers grounded in your real data.",
  },
  {
    icon: FileBarChart,
    title: "MIS reports & dashboards",
    desc: "Accountants publish monthly reports; companies view cash flow, expenses by head, and approval analytics.",
  },
  {
    icon: Bell,
    title: "Realtime notifications",
    desc: "Powered by Supabase Realtime — every approval, rejection or new upload streams instantly.",
  },
  {
    icon: History,
    title: "Audit trail",
    desc: "Every edit, approval and report upload is logged with diffs — compliance-grade timeline.",
  },
  {
    icon: Users,
    title: "Smart categorization",
    desc: "Each transaction is auto-tagged: Travel, Utilities, Salaries, Raw Materials, Subscriptions, more.",
  },
];

export function FeatureGrid() {
  return (
    <section id="features" className="container py-24">
      <div className="mx-auto max-w-2xl text-center">
        <Sparkles className="mx-auto h-6 w-6 text-primary" />
        <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">
          Everything a modern firm needs.
        </h2>
        <p className="mt-3 text-muted-foreground">
          From onboarding clients to publishing MIS reports — FinBridge replaces
          the WhatsApp-and-email tangle with one secure workspace.
        </p>
      </div>

      <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {features.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.05 }}
            className="group relative overflow-hidden rounded-xl border bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg"
          >
            <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary/15 to-fuchsia-500/15 text-primary">
              <f.icon className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold">{f.title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
