"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TxStatus } from "@/lib/types";

interface Props {
  id: string;
  status: TxStatus;
  vendor?: string | null;
  /** Whether the current user uploaded this document. Non-owners see the
   *  delete button disabled. */
  isOwner: boolean;
  /** Hide the delete button entirely for roles that shouldn't see it
   *  (e.g. accountants — they review but don't delete). */
  hideDelete?: boolean;
  /** Called the moment delete is clicked — remove the row from local state. */
  onOptimisticRemove?: () => void;
  /** Called if the API delete fails — put the row back. */
  onFailureRestore?: () => void;
}

/**
 * Per-row actions for the Transactions table.
 *
 * - "Open" always available.
 * - "Delete" rendered for every status, but greyed-out + disabled once
 *   the transaction is accepted or rejected (audit trail preserved).
 * - On click: removes the row instantly (no confirm dialog), then fires
 *   the API. If the API fails, the row is restored.
 */
export function TransactionRowActions({
  id,
  status,
  vendor,
  isOwner,
  hideDelete = false,
  onOptimisticRemove,
  onFailureRestore,
}: Props) {
  const [pending, setPending] = useState(false);

  const isOpenForDelete =
    status === "uploaded" ||
    status === "ai_processed" ||
    status === "under_review";
  const canDelete = isOpenForDelete && isOwner;

  async function onDelete() {
    if (!canDelete || pending) return;

    const sure = window.confirm(
      `Delete ${vendor ? `"${vendor}"` : "this transaction"}? ` +
        "The uploaded file and its extraction will be removed.",
    );
    if (!sure) return;

    // Confirmed → remove from the list immediately, then call the API.
    setPending(true);
    onOptimisticRemove?.();

    try {
      const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e?.error ?? `Delete failed (HTTP ${res.status})`);
      }
      toast.success(
        vendor ? `Deleted "${vendor}"` : "Transaction deleted",
      );
    } catch (err: any) {
      // API failed → roll back the optimistic removal.
      onFailureRestore?.();
      toast.error(err.message ?? "Delete failed");
    } finally {
      setPending(false);
    }
  }

  const lockTitle = canDelete
    ? "Delete transaction"
    : !isOpenForDelete
      ? `Can't delete a ${status} transaction — audit trail preserved`
      : "Only the user who uploaded this document can delete it";

  return (
    <div className="flex items-center justify-end gap-2">
      <Link
        href={`/review/${id}`}
        className="text-xs font-medium text-primary hover:underline"
      >
        Open →
      </Link>
      {!hideDelete && (
        <Button
          variant="ghost"
          size="icon"
          className={
            canDelete
              ? "h-7 w-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
              : "h-7 w-7 cursor-not-allowed text-muted-foreground/40"
          }
          onClick={canDelete ? onDelete : undefined}
          disabled={!canDelete || pending}
          aria-label={lockTitle}
          title={lockTitle}
        >
          {pending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
        </Button>
      )}
    </div>
  );
}
