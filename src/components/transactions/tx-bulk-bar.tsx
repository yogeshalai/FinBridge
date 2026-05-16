"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Download,
  FileText,
  MessageSquare,
  Tag,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useState } from "react";
import { formatCurrency } from "@/lib/utils";
import type { EnrichedTx } from "./tx-utils";

export function TxBulkBar({
  selected,
  rows,
  onClear,
  onApproveSelected,
  onRejectSelected,
}: {
  selected: Set<string>;
  rows: EnrichedTx[];
  onClear: () => void;
  onApproveSelected: () => void;
  onRejectSelected: () => void;
}) {
  const [confirmKind, setConfirmKind] = useState<
    "approve" | "reject" | "export" | null
  >(null);

  if (selected.size === 0) return null;

  const selectedRows = rows.filter((r) => selected.has(r.id));
  const totalValue = selectedRows.reduce(
    (a, r) => a + Number(r.total_amount ?? 0),
    0,
  );
  // Approve / Reject are state transitions — only valid while the row is still
  // open (uploaded / ai_processed / under_review). Accepted and rejected rows
  // are locked for audit purposes.
  const approvable = selectedRows.filter(
    (r) =>
      r.status === "uploaded" ||
      r.status === "ai_processed" ||
      r.status === "under_review",
  ).length;
  const rejectable = approvable; // same eligibility set

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={{ type: "spring", damping: 22, stiffness: 240 }}
        className="pointer-events-auto sticky bottom-4 z-30 mx-auto w-fit max-w-full"
      >
        <div className="relative flex flex-wrap items-center gap-2 rounded-2xl border border-border/60 bg-background/85 px-3 py-2 shadow-2xl shadow-primary/10 backdrop-blur-2xl">
          <div className="pointer-events-none absolute inset-0 -z-10 rounded-2xl bg-gradient-to-r from-primary/20 via-fuchsia-500/10 to-cyan-500/20 opacity-50 blur-2xl" />
          <div className="flex items-center gap-2 border-r border-border/60 pr-3">
            <motion.span
              key={selected.size}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="grid h-7 min-w-7 place-items-center rounded-md bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 px-2 text-xs font-bold text-white"
            >
              {selected.size}
            </motion.span>
            <div className="text-xs">
              <p className="font-semibold leading-tight">selected</p>
              <p className="text-[10px] text-muted-foreground">
                {formatCurrency(totalValue)} total
              </p>
            </div>
          </div>

          <Button
            variant="success"
            size="sm"
            className="h-7 gap-1 text-[11px]"
            onClick={() => setConfirmKind("approve")}
            disabled={approvable === 0}
            title={
              approvable === 0
                ? "Selected rows are already finalised — nothing to approve"
                : approvable < selected.size
                  ? `${approvable} of ${selected.size} eligible (rest are already accepted/rejected)`
                  : "Approve selected"
            }
          >
            <CheckCircle2 className="h-3 w-3" />
            Approve
            {approvable > 0 && approvable < selected.size && (
              <span className="ml-0.5 rounded bg-white/20 px-1 text-[9px] font-bold tabular-nums">
                {approvable}
              </span>
            )}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            className="h-7 gap-1 text-[11px]"
            onClick={() => setConfirmKind("reject")}
            disabled={rejectable === 0}
            title={
              rejectable === 0
                ? "Selected rows are already finalised — nothing to reject"
                : rejectable < selected.size
                  ? `${rejectable} of ${selected.size} eligible (rest are already accepted/rejected)`
                  : "Reject selected"
            }
          >
            <XCircle className="h-3 w-3" />
            Reject
            {rejectable > 0 && rejectable < selected.size && (
              <span className="ml-0.5 rounded bg-white/20 px-1 text-[9px] font-bold tabular-nums">
                {rejectable}
              </span>
            )}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 gap-1 text-[11px]"
            onClick={() => setConfirmKind("export")}
          >
            <Download className="h-3 w-3" />
            Export
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 text-[11px]"
            onClick={() => toast.info("Bulk categorise coming soon")}
          >
            <Tag className="h-3 w-3" />
            Categorise
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 text-[11px]"
            onClick={() => toast.info("Accountant assigned to selection")}
          >
            <UserCheck className="h-3 w-3" />
            Assign
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 text-[11px]"
            onClick={() => toast.info("Review request sent")}
          >
            <MessageSquare className="h-3 w-3" />
            Request review
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onClear}
            aria-label="Clear selection"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </motion.div>

      <Dialog
        open={confirmKind !== null}
        onOpenChange={(o) => !o && setConfirmKind(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {confirmKind === "approve" && (
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              )}
              {confirmKind === "reject" && (
                <XCircle className="h-5 w-5 text-rose-500" />
              )}
              {confirmKind === "export" && (
                <FileText className="h-5 w-5 text-primary" />
              )}
              {confirmKind === "approve"
                ? `Approve ${approvable} transaction${approvable === 1 ? "" : "s"}?`
                : confirmKind === "reject"
                  ? `Reject ${rejectable} transaction${rejectable === 1 ? "" : "s"}?`
                  : `Export ${selected.size} transaction${selected.size === 1 ? "" : "s"}?`}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {confirmKind === "approve" && (
                <>
                  These transactions will be posted to the ledger and locked
                  from edits. An audit entry will be created for each.
                  {approvable < selected.size && (
                    <span className="mt-1 block text-amber-500">
                      {selected.size - approvable} already finalised row
                      {selected.size - approvable === 1 ? "" : "s"} will be
                      skipped.
                    </span>
                  )}
                </>
              )}
              {confirmKind === "reject" && (
                <>
                  Rejected transactions will be archived. Uploaders will be
                  notified to resubmit.
                  {rejectable < selected.size && (
                    <span className="mt-1 block text-amber-500">
                      {selected.size - rejectable} already finalised row
                      {selected.size - rejectable === 1 ? "" : "s"} will be
                      skipped.
                    </span>
                  )}
                </>
              )}
              {confirmKind === "export" &&
                `A CSV of ${selected.size} transactions (${formatCurrency(totalValue)} total) will be generated.`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirmKind(null)}
            >
              Cancel
            </Button>
            <Button
              variant={
                confirmKind === "reject"
                  ? "destructive"
                  : confirmKind === "approve"
                    ? "success"
                    : "gradient"
              }
              size="sm"
              onClick={() => {
                if (confirmKind === "approve") onApproveSelected();
                if (confirmKind === "reject") onRejectSelected();
                if (confirmKind === "export") {
                  toast.success(`Exported ${selected.size} transactions`);
                  onClear();
                }
                setConfirmKind(null);
              }}
            >
              Confirm
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AnimatePresence>
  );
}
