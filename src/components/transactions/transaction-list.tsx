"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { TransactionRowActions } from "@/components/transactions/transaction-row-actions";
import type { AppRole, TxStatus } from "@/lib/types";

interface Row {
  id: string;
  vendor_name: string | null;
  invoice_number: string | null;
  invoice_date: string | null;
  total_amount: number | null;
  status: TxStatus;
  type: string;
  category: string | null;
  created_at: string;
  uploaded_by: string | null;
  uploader_name: string | null;
}

/**
 * Client-side rendered transactions table. Owns the row state so the
 * delete action can remove a row immediately, without waiting for the
 * server round-trip or a confirmation dialog.
 */
export function TransactionList({
  initial,
  currentUserId,
  currentUserRole,
}: {
  initial: Row[];
  currentUserId: string;
  currentUserRole: AppRole;
}) {
  const [rows, setRows] = useState<Row[]>(initial);
  const hideDeleteForRole = currentUserRole === "accountant";
  const showUploaderColumn =
    currentUserRole === "firm_admin" ||
    currentUserRole === "accountant" ||
    currentUserRole === "company_admin";

  const searchParams = useSearchParams();
  const query = (searchParams.get("q") ?? "").trim().toLowerCase();

  const visibleRows = useMemo(() => {
    if (!query) return rows;
    return rows.filter((r) => {
      const haystack = [
        r.vendor_name,
        r.invoice_number,
        r.type,
        r.category,
        r.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [rows, query]);

  function removeOptimistic(id: string) {
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  function restoreOnFailure(row: Row) {
    setRows((prev) => {
      if (prev.some((r) => r.id === row.id)) return prev;
      return [row, ...prev].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
    });
    toast.error("Couldn't delete that transaction — restored to the list");
  }

  if (rows.length === 0) {
    return (
      <Card className="p-10 text-center text-sm text-muted-foreground">
        No transactions to show.
      </Card>
    );
  }

  if (visibleRows.length === 0) {
    return (
      <Card className="p-10 text-center text-sm text-muted-foreground">
        No transactions match “{query}”.
      </Card>
    );
  }

  return (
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
            {showUploaderColumn && <TableHead>Uploaded by</TableHead>}
            <TableHead className="text-right"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <AnimatePresence initial={false}>
            {visibleRows.map((t) => (
              <motion.tr
                key={t.id}
                layout
                initial={{ opacity: 1 }}
                exit={{ opacity: 0, x: 40 }}
                transition={{ duration: 0.18 }}
                className="border-b transition-colors hover:bg-muted/40"
              >
                <TableCell className="font-medium">
                  {t.vendor_name ?? "—"}
                </TableCell>
                <TableCell className="text-xs capitalize text-muted-foreground">
                  {t.type.replace(/_/g, " ")}
                </TableCell>
                <TableCell className="text-xs">
                  {t.invoice_number ?? "—"}
                </TableCell>
                <TableCell className="text-xs">
                  {formatDate(t.invoice_date)}
                </TableCell>
                <TableCell className="text-right font-semibold">
                  {formatCurrency(Number(t.total_amount ?? 0))}
                </TableCell>
                <TableCell>
                  {t.category ? (
                    <Badge variant="outline">{t.category}</Badge>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_TONE[t.status] as any}>
                    {STATUS_LABEL[t.status]}
                  </Badge>
                </TableCell>
                {showUploaderColumn && (
                  <TableCell className="text-xs text-muted-foreground">
                    {t.uploader_name ?? "—"}
                  </TableCell>
                )}
                <TableCell className="text-right">
                  <TransactionRowActions
                    id={t.id}
                    status={t.status}
                    vendor={t.vendor_name}
                    isOwner={
                      t.uploaded_by !== null &&
                      t.uploaded_by === currentUserId
                    }
                    hideDelete={hideDeleteForRole}
                    onOptimisticRemove={() => removeOptimistic(t.id)}
                    onFailureRestore={() => restoreOnFailure(t)}
                  />
                </TableCell>
              </motion.tr>
            ))}
          </AnimatePresence>
        </TableBody>
      </Table>
    </Card>
  );
}
