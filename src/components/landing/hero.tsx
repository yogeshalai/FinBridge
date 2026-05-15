"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Bot, ScanLine, Zap } from "lucide-react";

export function Hero() {
  return (
    <section className="container relative pt-16 pb-24 md:pt-24 md:pb-32">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="mx-auto max-w-3xl text-center"
      >
        <Badge variant="primary" className="mx-auto mb-6 px-3 py-1">
          <Bot className="mr-1.5 h-3.5 w-3.5" /> Powered by Claude Vision
        </Badge>
        <h1 className="text-balance text-4xl font-bold tracking-tight md:text-6xl">
          The financial back-office,{" "}
          <span className="gradient-text">on autopilot.</span>
        </h1>
        <p className="mt-6 text-balance text-lg leading-relaxed text-muted-foreground md:text-xl">
          FinBridge is the multi-tenant data exchange between companies and
          their accounting firms. Drop in a bill, salary register or bank
          statement — Claude reads it, your accountant approves it.
        </p>
        <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Button asChild size="xl" variant="gradient" className="group">
            <Link href="/signup">
              Start free — onboard a firm
              <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Button>
          <Button asChild size="xl" variant="outline">
            <Link href="/login">Try the demo</Link>
          </Button>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <ScanLine className="h-3.5 w-3.5 text-primary" /> Vision-grade invoice OCR
          </span>
          <span className="flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-fuchsia-500" /> Realtime review workflow
          </span>
          <span className="flex items-center gap-1.5">
            <Bot className="h-3.5 w-3.5 text-cyan-500" /> AI finance assistant
          </span>
        </div>
      </motion.div>

      {/* product card peek */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="relative mx-auto mt-16 max-w-5xl"
      >
        <div className="absolute -inset-x-12 -top-20 -z-10 h-72 bg-gradient-to-r from-primary/30 via-fuchsia-500/30 to-cyan-500/30 blur-3xl" />
        <div className="rounded-2xl border bg-card/60 p-2 shadow-2xl backdrop-blur-xl">
          <div className="rounded-xl border bg-background/80 p-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-lg border bg-muted/30 p-5">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Invoice
                  </p>
                  <Badge variant="info">PDF</Badge>
                </div>
                <p className="text-sm font-semibold">SteelCorp Industries</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  INV #SC-2026-0411 · 12 Apr 2026
                </p>
                <div className="mt-5 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>₹1,45,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">GST 18%</span>
                    <span>₹26,100</span>
                  </div>
                  <div className="flex justify-between border-t pt-2 font-semibold">
                    <span>Total</span>
                    <span>₹1,71,100</span>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border bg-gradient-to-br from-primary/10 via-fuchsia-500/10 to-cyan-500/10 p-5">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs uppercase tracking-wider text-primary">
                    Claude Vision Extraction
                  </p>
                  <Badge variant="success">96% confidence</Badge>
                </div>
                <div className="space-y-2.5 text-sm">
                  <KV k="Vendor" v="SteelCorp Industries" />
                  <KV k="GSTIN" v="27AABCS1234E1Z2" />
                  <KV k="Invoice No" v="SC-2026-0411" />
                  <KV k="Date" v="12 Apr 2026" />
                  <KV k="Category" v="Raw Materials" />
                  <KV k="Total" v="₹1,71,100" highlight />
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

function KV({ k, v, highlight }: { k: string; v: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-muted-foreground">{k}</span>
      <span
        className={
          highlight
            ? "rounded-md bg-gradient-to-r from-primary to-fuchsia-500 px-2 py-0.5 text-xs font-semibold text-white"
            : "font-medium"
        }
      >
        {v}
      </span>
    </div>
  );
}
