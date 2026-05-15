"use client";

import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

export function DashboardPreview() {
  return (
    <section id="dashboard" className="container py-24">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
          A control center that looks the part.
        </h2>
        <p className="mt-3 text-muted-foreground">
          KPIs, cash flow trends, top vendors and pending approvals — all in
          one dark-mode-first dashboard.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="relative mx-auto mt-12 max-w-6xl"
      >
        <div className="absolute -inset-x-6 -top-8 -z-10 h-72 bg-gradient-to-r from-primary/30 via-fuchsia-500/30 to-cyan-500/30 blur-3xl opacity-50" />
        <div className="rounded-2xl border bg-card p-4 shadow-2xl">
          <div className="grid gap-4 md:grid-cols-4">
            <KPI label="Total uploads" value="1,248" tone="default" delta="+12%" />
            <KPI label="Pending review" value="34" tone="warning" delta="+3" />
            <KPI label="Monthly spend" value="₹42.6L" tone="primary" delta="-4.2%" />
            <KPI label="Approval rate" value="96%" tone="success" delta="+1.4%" />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <div className="rounded-xl border p-5 lg:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold">Cash flow</p>
                <Badge variant="outline">Last 30 days</Badge>
              </div>
              <FakeAreaChart />
            </div>
            <div className="rounded-xl border p-5">
              <p className="text-sm font-semibold">Top categories</p>
              <div className="mt-4 space-y-3">
                <Cat color="from-primary to-cyan-500" label="Raw Materials" pct={42} />
                <Cat color="from-fuchsia-500 to-pink-500" label="Salaries" pct={28} />
                <Cat color="from-emerald-500 to-teal-500" label="Utilities" pct={15} />
                <Cat color="from-amber-500 to-orange-500" label="Logistics" pct={9} />
                <Cat color="from-violet-500 to-purple-500" label="Subscriptions" pct={6} />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

function KPI({
  label,
  value,
  tone,
  delta,
}: {
  label: string;
  value: string;
  tone: "default" | "primary" | "warning" | "success";
  delta: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
      <Badge variant={tone === "default" ? "outline" : tone} className="mt-3">
        {delta}
      </Badge>
    </div>
  );
}

function Cat({ color, label, pct }: { color: string; label: string; pct: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span>{label}</span>
        <span className="text-muted-foreground">{pct}%</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function FakeAreaChart() {
  const points = [12, 28, 18, 36, 22, 42, 30, 48, 35, 60, 44, 70, 58, 78];
  const max = Math.max(...points);
  const w = 600;
  const h = 160;
  const step = w / (points.length - 1);
  const path = points
    .map((v, i) => `${i === 0 ? "M" : "L"} ${i * step} ${h - (v / max) * h}`)
    .join(" ");
  const area = `${path} L ${w} ${h} L 0 ${h} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-40 w-full">
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(217 91% 60%)" stopOpacity="0.6" />
          <stop offset="100%" stopColor="hsl(217 91% 60%)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#g1)" />
      <path
        d={path}
        fill="none"
        stroke="hsl(217 91% 60%)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
