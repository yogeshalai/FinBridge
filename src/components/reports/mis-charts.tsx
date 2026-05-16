"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, LineChart as LineIcon, PieChart as PieIcon, Sparkles } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

interface Tx {
  category: string | null;
  total_amount: number | null;
  invoice_date: string | null;
  created_at: string;
  type: string;
  status: string;
  vendor_name?: string | null;
}

const CAT_COLORS = [
  "hsl(217 91% 60%)",
  "hsl(280 90% 60%)",
  "hsl(160 84% 45%)",
  "hsl(38 92% 55%)",
  "hsl(0 84% 60%)",
  "hsl(195 95% 50%)",
  "hsl(255 85% 65%)",
];

const tooltipStyle = {
  background: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 8,
  fontSize: 12,
  color: "hsl(var(--popover-foreground))",
};

function EmptyChart({ message, height = 240 }: { message: string; height?: number }) {
  return (
    <div
      className="flex items-center justify-center rounded-lg border border-dashed bg-muted/20 text-xs text-muted-foreground"
      style={{ height }}
    >
      {message}
    </div>
  );
}

export function MisCharts({
  transactions,
  reports,
}: {
  transactions: Tx[];
  reports: { created_at: string; description?: string | null }[];
}) {
  const monthly = useMemo(() => {
    const buckets: Record<string, { month: string; inflow: number; outflow: number; net: number }> = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      buckets[key] = {
        month: d.toLocaleString("en-IN", { month: "short" }),
        inflow: 0,
        outflow: 0,
        net: 0,
      };
    }
    for (const t of transactions) {
      if (!t.total_amount) continue;
      const d = new Date(t.invoice_date ?? t.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!buckets[key]) continue;
      if (t.type === "invoice_sales" || t.type === "payment_receipt") {
        buckets[key].inflow += Number(t.total_amount);
      } else if (t.status === "accepted") {
        buckets[key].outflow += Number(t.total_amount);
      }
    }
    return Object.values(buckets).map((b) => ({ ...b, net: b.inflow - b.outflow }));
  }, [transactions]);

  const monthlyEmpty = monthly.every((m) => m.inflow === 0 && m.outflow === 0);

  const categoryData = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const t of transactions) {
      if (t.status !== "accepted") continue;
      if (t.type === "invoice_sales" || t.type === "payment_receipt") continue;
      const c = t.category || "Other";
      totals[c] = (totals[c] || 0) + Number(t.total_amount || 0);
    }
    return Object.entries(totals)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);
  }, [transactions]);
  const catTotal = categoryData.reduce((s, c) => s + c.value, 0);

  const vendorData = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const t of transactions) {
      if (t.status !== "accepted") continue;
      if (!t.vendor_name) continue;
      if (t.type === "invoice_sales") continue;
      totals[t.vendor_name] =
        (totals[t.vendor_name] || 0) + Number(t.total_amount || 0);
    }
    return Object.entries(totals)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [transactions]);

  const totalReports = reports.length;

  const uploadTimeline = useMemo(() => {
    const buckets: Record<string, { day: string; count: number }> = {};
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = `${d.getMonth() + 1}-${d.getDate()}`;
      buckets[key] = {
        day: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        count: 0,
      };
    }
    for (const r of reports) {
      const d = new Date(r.created_at);
      const key = `${d.getMonth() + 1}-${d.getDate()}`;
      if (buckets[key]) buckets[key].count++;
    }
    return Object.values(buckets);
  }, [reports]);

  const uploadTimelineEmpty = uploadTimeline.every((b) => b.count === 0);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="flex-row items-start justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <LineIcon className="h-4 w-4 text-primary" /> Monthly Expense &amp; Cash Flow
            </CardTitle>
            <CardDescription>Inflow vs outflow across the last 6 months.</CardDescription>
          </div>
          <Badge variant="info" className="gap-1">
            <Sparkles className="h-3 w-3" /> Trend
          </Badge>
        </CardHeader>
        <CardContent className="pl-2">
          {monthlyEmpty ? (
            <EmptyChart
              height={280}
              message="No accepted transactions yet — once invoices are processed, monthly inflow and outflow will appear here."
            />
          ) : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={monthly} margin={{ left: 0, right: 8, top: 12, bottom: 0 }}>
              <defs>
                <linearGradient id="in" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(160 84% 50%)" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="hsl(160 84% 50%)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="out" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(280 90% 60%)" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="hsl(280 90% 60%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <YAxis
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                tickFormatter={(v) =>
                  v >= 100000 ? `${(v / 100000).toFixed(1)}L` : `${v / 1000}k`
                }
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(v: number) => formatCurrency(Number(v))}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area
                type="monotone"
                dataKey="inflow"
                stroke="hsl(160 84% 50%)"
                strokeWidth={2.5}
                fill="url(#in)"
                name="Inflow"
                animationDuration={900}
              />
              <Area
                type="monotone"
                dataKey="outflow"
                stroke="hsl(280 90% 60%)"
                strokeWidth={2.5}
                fill="url(#out)"
                name="Outflow"
                animationDuration={900}
              />
              <Line
                type="monotone"
                dataKey="net"
                stroke="hsl(38 92% 55%)"
                strokeWidth={2}
                dot={{ r: 3, fill: "hsl(38 92% 55%)" }}
                name="Net"
                animationDuration={1100}
              />
            </AreaChart>
          </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieIcon className="h-4 w-4 text-fuchsia-500" /> Category Breakdown
          </CardTitle>
          <CardDescription>Top expense categories for the period.</CardDescription>
        </CardHeader>
        <CardContent>
          {categoryData.length === 0 ? (
            <EmptyChart height={260} message="No category data yet." />
          ) : (
            <>
              <div className="relative h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      innerRadius={56}
                      outerRadius={86}
                      paddingAngle={2}
                      dataKey="value"
                      stroke="hsl(var(--background))"
                      strokeWidth={2}
                      animationDuration={900}
                    >
                      {categoryData.map((_, i) => (
                        <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v: number) => formatCurrency(Number(v))}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-items-center">
                  <div className="text-center">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Total
                    </p>
                    <p className="text-base font-bold">{formatCurrency(catTotal)}</p>
                  </div>
                </div>
              </div>
              <div className="mt-3 space-y-1">
                {categoryData.slice(0, 5).map((c, i) => (
                  <div key={c.name} className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: CAT_COLORS[i % CAT_COLORS.length] }}
                      />
                      {c.name}
                    </span>
                    <span className="font-semibold">{formatCurrency(c.value)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-emerald-500" /> Top Vendors by Spend
          </CardTitle>
          <CardDescription>Vendors driving the largest outflows this quarter.</CardDescription>
        </CardHeader>
        <CardContent>
          {vendorData.length === 0 ? (
            <EmptyChart height={240} message="No vendor spend yet — accepted purchase invoices will populate this chart." />
          ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={vendorData} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
              <XAxis
                type="number"
                stroke="hsl(var(--muted-foreground))"
                fontSize={11}
                tickFormatter={(v) => `${v / 1000}k`}
              />
              <YAxis
                type="category"
                dataKey="name"
                stroke="hsl(var(--muted-foreground))"
                fontSize={11}
                width={120}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ fill: "hsl(var(--accent) / 0.4)" }}
                formatter={(v: number) => formatCurrency(Number(v))}
              />
              <defs>
                <linearGradient id="vendor-bar" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="hsl(217 91% 60%)" />
                  <stop offset="100%" stopColor="hsl(280 90% 60%)" />
                </linearGradient>
              </defs>
              <Bar
                dataKey="value"
                fill="url(#vendor-bar)"
                radius={[0, 8, 8, 0]}
                animationDuration={900}
              />
            </BarChart>
          </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieIcon className="h-4 w-4 text-amber-500" /> Reports Published
          </CardTitle>
          <CardDescription>Total MIS reports in this workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          {totalReports === 0 ? (
            <EmptyChart height={180} message="No reports published yet." />
          ) : (
            <div className="flex h-[180px] flex-col items-center justify-center">
              <p className="gradient-text text-5xl font-bold">{totalReports}</p>
              <p className="mt-2 text-xs uppercase tracking-wider text-muted-foreground">
                {totalReports === 1 ? "Report" : "Reports"} published
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-cyan-500" /> Upload Activity (14 days)
          </CardTitle>
          <CardDescription>Daily report uploads — spot publishing cadence.</CardDescription>
        </CardHeader>
        <CardContent>
          {uploadTimelineEmpty ? (
            <EmptyChart height={180} message="No uploads in the last 14 days." />
          ) : (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={uploadTimeline} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <defs>
                <linearGradient id="upload-bar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(195 95% 55%)" />
                  <stop offset="100%" stopColor="hsl(217 91% 60%)" />
                </linearGradient>
              </defs>
              <Bar
                dataKey="count"
                fill="url(#upload-bar)"
                radius={[6, 6, 0, 0]}
                animationDuration={900}
              />
            </BarChart>
          </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
