"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate, STATUS_LABEL, STATUS_TONE } from "@/lib/utils";

export function PendingApprovalCard({ transactions }: { transactions: any[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Awaiting review</CardTitle>
        <CardDescription>Transactions pending an accountant</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {transactions.length === 0 ? (
          <p className="text-sm text-muted-foreground">All caught up. 🎉</p>
        ) : (
          transactions.map((t) => (
            <Link
              key={t.id}
              href={`/review/${t.id}`}
              className="block rounded-lg border p-3 transition hover:border-primary/40 hover:bg-muted/40"
            >
              <div className="flex items-center justify-between">
                <p className="truncate text-sm font-medium">
                  {t.vendor_name || "Unknown vendor"}
                </p>
                <Badge variant={STATUS_TONE[t.status] as any}>
                  {STATUS_LABEL[t.status]}
                </Badge>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                <span>{formatDate(t.invoice_date)}</span>
                <span className="font-medium text-foreground">
                  {formatCurrency(Number(t.total_amount ?? 0))}
                </span>
              </div>
            </Link>
          ))
        )}
        <Link
          href="/review"
          className="block pt-1 text-center text-xs font-medium text-primary hover:underline"
        >
          Open review queue →
        </Link>
      </CardContent>
    </Card>
  );
}
