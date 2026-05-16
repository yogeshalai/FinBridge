"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "@/lib/utils";

interface Tx {
  invoice_date: string | null;
  created_at: string;
  total_amount: number | null;
  type: string;
  status: string;
}

export function CashflowChart({ data }: { data: Tx[] }) {
  // Group by month (last 6 months)
  const buckets: Record<string, { month: string; inflow: number; outflow: number }> = {};
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    buckets[key] = {
      month: d.toLocaleString("en-IN", { month: "short" }),
      inflow: 0,
      outflow: 0,
    };
  }
  for (const t of data) {
    if (!t.total_amount) continue;
    const raw = t.invoice_date ?? t.created_at;
    const d = new Date(raw);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (!buckets[key]) continue;
    if (t.type === "invoice_sales" || t.type === "payment_receipt") {
      buckets[key].inflow += Number(t.total_amount);
    } else {
      buckets[key].outflow += Number(t.total_amount);
    }
  }
  const chart = Object.values(buckets);

  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={chart} margin={{ left: 0, right: 8, top: 12, bottom: 0 }}>
        <defs>
          <linearGradient id="inflow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(160 84% 50%)" stopOpacity={0.5} />
            <stop offset="100%" stopColor="hsl(160 84% 50%)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="outflow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(217 91% 60%)" stopOpacity={0.5} />
            <stop offset="100%" stopColor="hsl(217 91% 60%)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
        <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
        <YAxis
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
          tickFormatter={(v) => (v >= 100000 ? `${(v / 100000).toFixed(0)}L` : `${v / 1000}k`)}
        />
        <Tooltip
          contentStyle={{
            background: "hsl(var(--popover))",
            border: "1px solid hsl(var(--border))",
            borderRadius: 8,
            fontSize: 12,
            color: "hsl(var(--popover-foreground))",
          }}
          itemStyle={{ color: "hsl(var(--popover-foreground))" }}
          labelStyle={{ color: "hsl(var(--popover-foreground))" }}
          formatter={(v: any) => formatCurrency(Number(v))}
        />
        <Area
          type="monotone"
          dataKey="inflow"
          stroke="hsl(160 84% 50%)"
          strokeWidth={2}
          fill="url(#inflow)"
          name="Inflow"
        />
        <Area
          type="monotone"
          dataKey="outflow"
          stroke="hsl(217 91% 60%)"
          strokeWidth={2}
          fill="url(#outflow)"
          name="Outflow"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
