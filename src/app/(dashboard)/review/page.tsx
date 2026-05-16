import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import {
  formatCurrency,
  formatDate,
  STATUS_LABEL,
  STATUS_TONE,
} from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata = { title: "Review queue · FinBridge" };

export default async function ReviewQueuePage() {
  await requireAuth(["accountant", "firm_admin", "platform_admin", "company_admin"]);
  const supabase = await createSupabaseServerClient();
  const { data: txs } = await supabase
    .from("transactions")
    .select(
      "id, vendor_name, invoice_number, invoice_date, total_amount, ai_confidence, status, category, type, is_duplicate, created_at, uploader:profiles!transactions_uploaded_by_fkey(full_name, email)",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  const items = (txs ?? []).map((t: any) => ({
    ...t,
    uploader_name:
      (t.uploader?.full_name as string | null) ??
      (t.uploader?.email as string | null) ??
      null,
  }));
  const groups = {
    pending: items.filter((t) =>
      ["uploaded", "ai_processed", "under_review"].includes(t.status as string),
    ),
    accepted: items.filter((t) => t.status === "accepted"),
    rejected: items.filter((t) => t.status === "rejected"),
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Review queue</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          AI-extracted transactions awaiting your eyes. Approve, edit or reject.
        </p>
      </header>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending ({groups.pending.length})</TabsTrigger>
          <TabsTrigger value="accepted">Accepted ({groups.accepted.length})</TabsTrigger>
          <TabsTrigger value="rejected">Rejected ({groups.rejected.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="pending">
          <ReviewTable rows={groups.pending} />
        </TabsContent>
        <TabsContent value="accepted">
          <ReviewTable rows={groups.accepted} />
        </TabsContent>
        <TabsContent value="rejected">
          <ReviewTable rows={groups.rejected} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ReviewTable({ rows }: { rows: any[] }) {
  if (rows.length === 0) {
    return (
      <Card className="p-10 text-center text-sm text-muted-foreground">
        Nothing here yet.
      </Card>
    );
  }
  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Vendor</TableHead>
            <TableHead>Invoice</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>AI conf.</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Uploaded by</TableHead>
            <TableHead className="text-right"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((t) => (
            <TableRow key={t.id}>
              <TableCell className="font-medium">
                <div className="flex items-center gap-2">
                  {t.vendor_name ?? "—"}
                  {t.is_duplicate && (
                    <Badge variant="warning">Duplicate</Badge>
                  )}
                </div>
              </TableCell>
              <TableCell className="text-xs">
                {t.invoice_number ?? "—"}
              </TableCell>
              <TableCell className="text-xs">{formatDate(t.invoice_date)}</TableCell>
              <TableCell className="font-semibold">
                {formatCurrency(Number(t.total_amount ?? 0))}
              </TableCell>
              <TableCell>
                {t.category ? <Badge variant="outline">{t.category}</Badge> : "—"}
              </TableCell>
              <TableCell>
                <ConfidenceBar value={Number(t.ai_confidence ?? 0)} />
              </TableCell>
              <TableCell>
                <Badge variant={STATUS_TONE[t.status as string] as any}>
                  {STATUS_LABEL[t.status as string]}
                </Badge>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {t.uploader_name ?? "—"}
              </TableCell>
              <TableCell className="text-right">
                <Link
                  href={`/review/${t.id}`}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Open →
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function ConfidenceBar({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const tone =
    pct >= 90 ? "from-emerald-500 to-teal-500" : pct >= 70 ? "from-primary to-cyan-500" : "from-amber-500 to-orange-500";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-secondary">
        <div className={`h-full bg-gradient-to-r ${tone}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-8 text-right text-xs tabular-nums text-muted-foreground">
        {pct}%
      </span>
    </div>
  );
}
