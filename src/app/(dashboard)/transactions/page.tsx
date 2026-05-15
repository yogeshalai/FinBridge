import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatCurrency,
  formatDate,
  STATUS_LABEL,
  STATUS_TONE,
} from "@/lib/utils";

export const metadata = { title: "Transactions · FinBridge" };

export default async function TransactionsPage() {
  await requireAuth();
  const supabase = await createSupabaseServerClient();
  const { data: txs } = await supabase
    .from("transactions")
    .select(
      "id, vendor_name, invoice_number, invoice_date, total_amount, status, type, category, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(500);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Transactions</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          All financial records across this workspace.
        </p>
      </header>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vendor / Source</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Invoice</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(txs ?? []).map((t) => (
              <TableRow key={t.id}>
                <TableCell className="font-medium">{t.vendor_name ?? "—"}</TableCell>
                <TableCell className="text-xs capitalize text-muted-foreground">
                  {t.type.replace(/_/g, " ")}
                </TableCell>
                <TableCell className="text-xs">{t.invoice_number ?? "—"}</TableCell>
                <TableCell className="text-xs">{formatDate(t.invoice_date)}</TableCell>
                <TableCell className="text-right font-semibold">
                  {formatCurrency(Number(t.total_amount ?? 0))}
                </TableCell>
                <TableCell>
                  {t.category ? <Badge variant="outline">{t.category}</Badge> : "—"}
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_TONE[t.status] as any}>{STATUS_LABEL[t.status]}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Link href={`/review/${t.id}`} className="text-xs font-medium text-primary hover:underline">
                    Open →
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
