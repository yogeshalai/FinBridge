"use client";

import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Check, ScanLine, Sparkles } from "lucide-react";

const FIELDS = [
  { label: "Vendor", value: "PowerGrid Utility", conf: 0.96 },
  { label: "GSTIN", value: "27AABCP9999F1Z1", conf: 0.92 },
  { label: "Invoice #", value: "PG-04-3321", conf: 0.97 },
  { label: "Date", value: "05 Apr 2026", conf: 0.99 },
  { label: "Subtotal", value: "₹38,400", conf: 0.94 },
  { label: "Tax", value: "₹6,912", conf: 0.94 },
  { label: "Total", value: "₹45,312", conf: 0.98 },
  { label: "Category", value: "Utilities", conf: 0.91 },
];

export function ExtractionShowcase() {
  return (
    <section
      id="extraction"
      className="relative border-y border-border/50 bg-muted/20 py-24"
    >
      <div className="container">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="primary" className="mx-auto mb-3">
            <ScanLine className="mr-1.5 h-3.5 w-3.5" /> AI Extraction
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            From scribbled PDF to clean transaction in 4 seconds.
          </h2>
          <p className="mt-3 text-muted-foreground">
            Drop a bill. Claude reads vendor, GSTIN, line items, tax, totals
            and a smart category — accountants approve in one click.
          </p>
        </div>

        <div className="mx-auto mt-14 grid max-w-6xl gap-6 lg:grid-cols-2">
          {/* invoice preview */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="overflow-hidden rounded-2xl border bg-card shadow-xl"
          >
            <div className="border-b bg-muted/40 px-5 py-3 text-xs font-medium text-muted-foreground">
              invoice-april-2026.pdf · 184 KB
            </div>
            <div className="p-8 font-mono text-xs leading-relaxed">
              <div className="mb-6 flex items-start justify-between">
                <div>
                  <p className="text-base font-bold">POWERGRID UTILITY</p>
                  <p className="text-muted-foreground">
                    GSTIN: 27AABCP9999F1Z1
                  </p>
                  <p className="text-muted-foreground">
                    A-22, Industrial Estate, Mumbai
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-base font-bold">TAX INVOICE</p>
                  <p className="text-muted-foreground">No: PG-04-3321</p>
                  <p className="text-muted-foreground">Date: 05/04/2026</p>
                </div>
              </div>
              <div className="rounded border">
                <div className="grid grid-cols-12 border-b bg-muted/40 px-3 py-2 font-semibold">
                  <span className="col-span-7">Description</span>
                  <span className="col-span-2 text-right">Units</span>
                  <span className="col-span-3 text-right">Amount</span>
                </div>
                <div className="grid grid-cols-12 px-3 py-2">
                  <span className="col-span-7">Electricity — Plant A</span>
                  <span className="col-span-2 text-right">8,400 kWh</span>
                  <span className="col-span-3 text-right">₹38,400</span>
                </div>
              </div>
              <div className="mt-4 space-y-1 text-right">
                <p>Subtotal: ₹38,400</p>
                <p>GST 18%: ₹6,912</p>
                <p className="font-bold">Total: ₹45,312</p>
              </div>
            </div>
          </motion.div>

          {/* extracted card */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="overflow-hidden rounded-2xl border bg-card shadow-xl"
          >
            <div className="flex items-center justify-between border-b bg-gradient-to-r from-primary/10 to-fuchsia-500/10 px-5 py-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Sparkles className="h-4 w-4 text-primary" />
                Extraction result
              </div>
              <Badge variant="success">
                <Check className="mr-1 h-3 w-3" /> Ready for review
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-3 p-6">
              {FIELDS.map((f, i) => (
                <motion.div
                  key={f.label}
                  initial={{ opacity: 0, y: 6 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                  className="rounded-lg border bg-background p-3"
                >
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {f.label}
                  </div>
                  <div className="mt-1 text-sm font-semibold">{f.value}</div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-cyan-500"
                        style={{ width: `${f.conf * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      {(f.conf * 100).toFixed(0)}%
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
