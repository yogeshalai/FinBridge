"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency } from "@/lib/utils";

const COLORS = [
  "hsl(217 91% 60%)",
  "hsl(280 90% 60%)",
  "hsl(160 84% 45%)",
  "hsl(38 92% 55%)",
  "hsl(0 84% 60%)",
  "hsl(195 95% 50%)",
  "hsl(255 85% 65%)",
];

export function CategoryDonut({ data }: { data: any[] }) {
  const totals: Record<string, number> = {};
  for (const t of data) {
    if (t.status !== "accepted") continue;
    if (t.type === "invoice_sales" || t.type === "payment_receipt") continue;
    const c = t.category || "Other";
    totals[c] = (totals[c] || 0) + Number(t.total_amount || 0);
  }
  const series = Object.entries(totals)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
  const total = series.reduce((a, b) => a + b.value, 0);

  if (series.length === 0) {
    return (
      <div className="grid h-[280px] place-items-center text-sm text-muted-foreground">
        No data yet — accept some transactions to populate
      </div>
    );
  }

  return (
    <div>
      <div className="relative h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={series}
              innerRadius={60}
              outerRadius={88}
              paddingAngle={2}
              dataKey="value"
              stroke="hsl(var(--background))"
              strokeWidth={2}
            >
              {series.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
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
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Total
            </p>
            <p className="text-lg font-bold">{formatCurrency(total)}</p>
          </div>
        </div>
      </div>
      <div className="mt-3 space-y-1.5">
        {series.map((s, i) => (
          <div key={s.name} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: COLORS[i % COLORS.length] }}
              />
              {s.name}
            </span>
            <span className="font-medium">{formatCurrency(s.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
