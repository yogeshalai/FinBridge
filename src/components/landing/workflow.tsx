"use client";

import { motion } from "framer-motion";
import {
  Upload,
  Sparkles,
  ClipboardCheck,
  FileBarChart,
} from "lucide-react";

const STEPS = [
  {
    icon: Upload,
    title: "Company uploads",
    desc: "Bills, salary registers, bank statements — dragged into FinBridge from web or mobile.",
  },
  {
    icon: Sparkles,
    title: "Claude extracts",
    desc: "Vision OCR returns structured JSON: vendor, GSTIN, line items, tax, totals, category.",
  },
  {
    icon: ClipboardCheck,
    title: "Accountant approves",
    desc: "Side-by-side review queue. Edit any field, approve, reject or send back — full audit trail.",
  },
  {
    icon: FileBarChart,
    title: "MIS published",
    desc: "Accountants upload monthly reports. Companies see dashboards, cash flow and category trends.",
  },
];

export function Workflow() {
  return (
    <section id="workflow" className="container py-24">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
          One workflow. Zero spreadsheets.
        </h2>
        <p className="mt-3 text-muted-foreground">
          The four-step exchange that ends WhatsApp accounting forever.
        </p>
      </div>

      <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <motion.div
            key={s.title}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.08 }}
            className="relative rounded-xl border bg-card p-6"
          >
            <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <s.icon className="h-5 w-5" />
            </div>
            <span className="absolute right-4 top-4 text-3xl font-bold text-muted-foreground/20">
              0{i + 1}
            </span>
            <h3 className="text-base font-semibold">{s.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
