import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { TransactionList } from "@/components/transactions/transaction-list";
import type { TxStatus } from "@/lib/types";

export const metadata = { title: "Transactions · FinBridge" };

export default async function TransactionsPage() {
  const ctx = await requireAuth();
  const supabase = await createSupabaseServerClient();
  const { data: txs } = await supabase
    .from("transactions")
    .select(
      "id, vendor_name, invoice_number, invoice_date, total_amount, status, type, category, created_at, uploaded_by, uploader:profiles!transactions_uploaded_by_fkey(full_name, email)",
    )
    .order("created_at", { ascending: false })
    .limit(500);

  const rows = (txs ?? []).map((t: any) => ({
    id: t.id as string,
    vendor_name: t.vendor_name as string | null,
    invoice_number: t.invoice_number as string | null,
    invoice_date: t.invoice_date as string | null,
    total_amount: t.total_amount as number | null,
    status: t.status as TxStatus,
    type: t.type as string,
    category: t.category as string | null,
    created_at: t.created_at as string,
    uploaded_by: (t.uploaded_by as string | null) ?? null,
    uploader_name:
      (t.uploader?.full_name as string | null) ??
      (t.uploader?.email as string | null) ??
      null,
  }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Transactions</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          All financial records across this workspace.
        </p>
      </header>
      <TransactionList
        initial={rows}
        currentUserId={ctx.profile.id}
        currentUserRole={ctx.profile.role}
      />
    </div>
  );
}
