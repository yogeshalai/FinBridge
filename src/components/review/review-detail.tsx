"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  Bot,
  Check,
  ChevronLeft,
  Loader2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  STATUS_LABEL,
  STATUS_TONE,
  formatCurrency,
  formatDate,
  formatDateTime,
} from "@/lib/utils";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { AppRole, LineItem, Transaction } from "@/lib/types";

interface PaymentHeadOpt {
  id: string;
  name: string;
  code: string | null;
  is_income: boolean;
}
interface SubHeadOpt {
  id: string;
  name: string;
  head_id: string;
}

export function ReviewDetail({
  transaction,
  documentUrl,
  documentMime,
  heads,
  subHeads,
  audit,
  canReview = false,
  currentUserId,
  currentUserRole,
  backHref = "/transactions",
  backLabel = "Back to transactions",
}: {
  transaction: Transaction;
  documentUrl: string | null;
  documentMime: string | null;
  heads: PaymentHeadOpt[];
  subHeads: SubHeadOpt[];
  audit: any[];
  canReview?: boolean;
  currentUserId: string;
  currentUserRole: AppRole;
  backHref?: string;
  backLabel?: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState<Transaction>(transaction);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [decision, setDecision] = useState<"approve" | "reject" | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Only the original uploader can delete, and only while the transaction is
  // still pending review (mirrors the server-side check and the rule on the
  // transactions list). Accountants don't see the button at all — they
  // review, they don't delete.
  const isOwner =
    !!transaction.uploaded_by && transaction.uploaded_by === currentUserId;
  const isOpenForDelete =
    transaction.status === "uploaded" ||
    transaction.status === "ai_processed" ||
    transaction.status === "under_review";
  const hideDeleteForRole = currentUserRole === "accountant";
  const canDelete = isOwner && isOpenForDelete && !hideDeleteForRole;
  const deleteTitle = canDelete
    ? "Delete this transaction"
    : !isOpenForDelete
      ? `Can't delete a ${transaction.status} transaction — audit trail preserved`
      : "Only the user who uploaded this document can delete it";

  async function onDelete() {
    if (!canDelete || deleting) return;
    const sure = window.confirm(
      `Delete ${
        form.vendor_name ? `"${form.vendor_name}"` : "this transaction"
      }? The uploaded file and its extraction will be removed.`,
    );
    if (!sure) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/transactions/${form.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e?.error ?? `Delete failed (HTTP ${res.status})`);
      }
      toast.success(
        form.vendor_name ? `Deleted "${form.vendor_name}"` : "Transaction deleted",
      );
      router.push(backHref);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message ?? "Delete failed");
      setDeleting(false);
    }
  }
  const [duplicateAlert, setDuplicateAlert] = useState<{
    id: string;
    vendor_name: string | null;
    invoice_number: string | null;
    invoice_date: string | null;
    total_amount: number | null;
    currency: string | null;
    status: string;
    created_at: string;
  } | null>(null);

  const filteredSubs = subHeads.filter((s) => s.head_id === form.payment_head_id);

  function set<K extends keyof Transaction>(k: K, v: Transaction[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function save(nextStatus?: Transaction["status"]) {
    setSaving(true);
    try {
      // Duplicate guard — refuse to persist (and refuse to approve) when the
      // invoice number collides with another transaction in this company.
      if (
        form.invoice_number &&
        (form.type === "invoice_purchase" || form.type === "invoice_sales") &&
        nextStatus !== "rejected"
      ) {
        const dupRes = await fetch("/api/transactions/check-duplicate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            companyId: form.company_id,
            invoiceNumber: form.invoice_number,
            vendorName: form.vendor_name,
            excludeId: form.id,
          }),
        });
        if (dupRes.ok) {
          const { duplicate } = await dupRes.json();
          if (duplicate) {
            setDuplicateAlert(duplicate);
            setSaving(false);
            setDecision(null);
            return;
          }
        }
      }

      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from("transactions")
        .update({
          vendor_name: form.vendor_name,
          vendor_gstin: form.vendor_gstin,
          customer_name: form.customer_name,
          invoice_number: form.invoice_number,
          invoice_date: form.invoice_date,
          due_date: form.due_date,
          subtotal: form.subtotal,
          tax_amount: form.tax_amount,
          total_amount: form.total_amount,
          currency: form.currency,
          category: form.category,
          payment_head_id: form.payment_head_id,
          payment_sub_head_id: form.payment_sub_head_id,
          line_items: form.line_items,
          review_notes: form.review_notes,
          rejection_reason: nextStatus === "rejected" ? rejectReason || form.rejection_reason : null,
          status: nextStatus ?? form.status,
        })
        .eq("id", form.id);
      if (error) throw error;

      // best-effort audit + notification
      await supabase.from("audit_logs").insert({
        company_id: form.company_id,
        action:
          nextStatus === "accepted"
            ? "approve"
            : nextStatus === "rejected"
              ? "reject"
              : "edit",
        entity_type: "transaction",
        entity_id: form.id,
        message:
          nextStatus === "rejected"
            ? `Rejected: ${rejectReason}`
            : nextStatus === "accepted"
              ? "Approved"
              : "Edited fields",
      });

      if (form.uploaded_by) {
        await supabase.from("notifications").insert({
          recipient_id: form.uploaded_by,
          title:
            nextStatus === "accepted"
              ? "Transaction approved"
              : nextStatus === "rejected"
                ? "Transaction rejected"
                : "Transaction updated",
          body: `${form.vendor_name ?? "Untitled"} · ${formatCurrency(Number(form.total_amount ?? 0))}`,
          link: `/transactions`,
          type:
            nextStatus === "accepted"
              ? "success"
              : nextStatus === "rejected"
                ? "error"
                : "info",
        });
      }

      toast.success(
        nextStatus === "accepted"
          ? "Approved"
          : nextStatus === "rejected"
            ? "Rejected"
            : "Saved",
      );
      router.refresh();
    } catch (err: any) {
      toast.error(err.message ?? "Save failed");
    } finally {
      setSaving(false);
      setDecision(null);
    }
  }

  const conf = Math.round((form.ai_confidence ?? 0) * 100);

  // Detect demo-mode extractions so we can warn the reviewer that the
  // fields below are placeholder data, not Claude's actual vision output.
  const aiRaw: any = transaction.ai_raw;
  const isDemoExtraction =
    typeof aiRaw?.notes === "string" &&
    /demo[- ]?mode/i.test(aiRaw.notes);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" /> {backLabel}
        </Link>
        {!hideDeleteForRole && (
          <Button
            variant="ghost"
            size="sm"
            className={
              canDelete
                ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                : "cursor-not-allowed text-muted-foreground/50"
            }
            disabled={!canDelete || deleting || saving}
            onClick={canDelete ? onDelete : undefined}
            title={deleteTitle}
          >
            {deleting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            Delete
          </Button>
        )}
      </div>
    <div className="grid gap-6 lg:grid-cols-5">
      {isDemoExtraction && (
        <div className="lg:col-span-5">
          <Card className="border-warning/50 bg-warning/10">
            <CardContent className="flex items-start gap-3 p-4 text-sm">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
              <div>
                <p className="font-semibold">Placeholder extraction — Claude was unavailable</p>
                <p className="mt-1 text-muted-foreground">
                  {aiRaw?.notes ??
                    "These fields are demo data, not parsed from the uploaded document."}
                  {" "}Add credits to your Anthropic account (or fix{" "}
                  <code className="rounded bg-background/60 px-1">ANTHROPIC_API_KEY</code>) and re-upload to get the real extraction.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* document preview */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Original document</span>
            <Badge variant={STATUS_TONE[form.status] as any}>
              {STATUS_LABEL[form.status]}
            </Badge>
          </CardTitle>
          <CardDescription>
            {documentMime ?? "—"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!documentUrl ? (
            <div className="grid h-72 place-items-center rounded-lg border bg-muted/40 text-sm text-muted-foreground">
              No document attached
            </div>
          ) : documentMime?.includes("pdf") ? (
            <iframe
              src={documentUrl}
              className="h-[640px] w-full rounded-lg border bg-background"
            />
          ) : (
            <img
              src={documentUrl}
              alt="document"
              className="max-h-[640px] w-full rounded-lg border bg-background object-contain"
            />
          )}
        </CardContent>
      </Card>

      {/* extracted form */}
      <div className="space-y-5 lg:col-span-3">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" /> Claude extraction
              </CardTitle>
              <Badge variant={conf >= 90 ? "success" : conf >= 70 ? "primary" : "warning"}>
                {conf}% confidence
              </Badge>
            </div>
            <Progress value={conf} className="mt-2 h-1" />
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <FormField label="Vendor name">
              <Input
                value={form.vendor_name ?? ""}
                onChange={(e) => set("vendor_name", e.target.value)}
                readOnly={!canReview}
              />
            </FormField>
            <FormField label="GSTIN">
              <Input
                value={form.vendor_gstin ?? ""}
                onChange={(e) => set("vendor_gstin", e.target.value)}
                readOnly={!canReview}
              />
            </FormField>
            <FormField label="Invoice number">
              <Input
                value={form.invoice_number ?? ""}
                onChange={(e) => set("invoice_number", e.target.value)}
                readOnly={!canReview}
              />
            </FormField>
            <FormField label="Invoice date">
              <Input
                type="date"
                value={form.invoice_date ?? ""}
                onChange={(e) => set("invoice_date", e.target.value)}
                readOnly={!canReview}
              />
            </FormField>
            <FormField label="Subtotal">
              <Input
                type="number"
                step="0.01"
                value={form.subtotal ?? ""}
                onChange={(e) => set("subtotal", Number(e.target.value) as any)}
                readOnly={!canReview}
              />
            </FormField>
            <FormField label="Tax amount">
              <Input
                type="number"
                step="0.01"
                value={form.tax_amount ?? ""}
                onChange={(e) => set("tax_amount", Number(e.target.value) as any)}
                readOnly={!canReview}
              />
            </FormField>
            <FormField label="Total">
              <Input
                type="number"
                step="0.01"
                value={form.total_amount ?? ""}
                onChange={(e) => set("total_amount", Number(e.target.value) as any)}
                readOnly={!canReview}
              />
            </FormField>
            <FormField label="Category">
              <Input
                value={form.category ?? ""}
                onChange={(e) => set("category", e.target.value)}
                readOnly={!canReview}
              />
            </FormField>
            <FormField label="Payment head">
              <Select
                value={form.payment_head_id ?? ""}
                onValueChange={(v) => {
                  set("payment_head_id", v as any);
                  set("payment_sub_head_id", null as any);
                }}
                disabled={!canReview}
              >
                <SelectTrigger><SelectValue placeholder="Pick a head" /></SelectTrigger>
                <SelectContent>
                  {heads.map((h) => (
                    <SelectItem key={h.id} value={h.id}>
                      {h.code ? `${h.code} · ` : ""}{h.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Sub-head">
              <Select
                value={form.payment_sub_head_id ?? ""}
                onValueChange={(v) => set("payment_sub_head_id", v as any)}
                disabled={!canReview}
              >
                <SelectTrigger><SelectValue placeholder="Pick a sub-head" /></SelectTrigger>
                <SelectContent>
                  {filteredSubs.length === 0 && (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                      No sub-heads
                    </div>
                  )}
                  {filteredSubs.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </CardContent>
        </Card>

        {/* line items */}
        {form.line_items && form.line_items.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Line items</CardTitle>
              <CardDescription>{form.line_items.length} items extracted</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Unit</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {form.line_items.map((li, i) => (
                    <TableRow key={i}>
                      <TableCell>{li.description}</TableCell>
                      <TableCell className="text-right">{li.qty ?? "—"}</TableCell>
                      <TableCell className="text-right">
                        {li.unit_price ? formatCurrency(li.unit_price) : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {li.amount ? formatCurrency(li.amount) : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* duplicate warning */}
        {form.is_duplicate && (
          <Card className="border-warning/50 bg-warning/5">
            <CardContent className="flex items-center gap-3 p-5 text-sm">
              <AlertTriangle className="h-5 w-5 text-warning" />
              <div>
                <p className="font-semibold">Possible duplicate</p>
                <p className="text-muted-foreground">
                  Another transaction with the same vendor + invoice number
                  already exists. Verify before approving.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* review notes + actions — only visible to reviewers */}
        {canReview ? (
          <Card>
            <CardHeader>
              <CardTitle>Reviewer notes</CardTitle>
              <CardDescription>
                Visible to firm admins and accountants only.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="Internal notes about this transaction…"
                value={form.review_notes ?? ""}
                onChange={(e) => set("review_notes", e.target.value)}
              />
              {decision === "reject" && (
                <Textarea
                  placeholder="Reason for rejection (sent to uploader)…"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                />
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" disabled={saving} onClick={() => save()}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
                </Button>
                <Button
                  variant="success"
                  disabled={saving}
                  onClick={() => save("accepted")}
                >
                  <Check className="h-4 w-4" /> Approve
                </Button>
                {decision !== "reject" ? (
                  <Button
                    variant="destructive"
                    disabled={saving}
                    onClick={() => setDecision("reject")}
                  >
                    <X className="h-4 w-4" /> Reject…
                  </Button>
                ) : (
                  <Button
                    variant="destructive"
                    disabled={saving || !rejectReason}
                    onClick={() => save("rejected")}
                  >
                    <X className="h-4 w-4" /> Confirm reject
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="flex items-center gap-3 p-5 text-sm">
              <Bot className="h-5 w-5 text-primary" />
              <div>
                <p className="font-semibold">Awaiting your accountant</p>
                <p className="text-muted-foreground">
                  {form.status === "accepted"
                    ? "This transaction has been approved."
                    : form.status === "rejected"
                      ? "This transaction was rejected — see notes below."
                      : "Your firm's reviewer will approve, edit or reject this transaction. You'll be notified when it's done."}
                </p>
                {form.status === "rejected" && form.rejection_reason && (
                  <p className="mt-2 rounded-md border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">
                    Rejection reason: {form.rejection_reason}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <Dialog
          open={!!duplicateAlert}
          onOpenChange={(open) => !open && setDuplicateAlert(null)}
        >
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-warning">
                <AlertTriangle className="h-5 w-5" /> Duplicate invoice — save blocked
              </DialogTitle>
              <DialogDescription>
                Another transaction in this company already uses invoice
                number <b>{form.invoice_number}</b>. Change the invoice number
                or open the existing record instead.
              </DialogDescription>
            </DialogHeader>
            {duplicateAlert && (
              <div className="space-y-3 text-sm">
                <div className="rounded-lg border border-warning/40 bg-warning/5 p-3">
                  <p className="text-xs uppercase tracking-wider text-warning">
                    Existing transaction
                  </p>
                  <p className="font-medium">
                    {duplicateAlert.vendor_name ?? "Unknown vendor"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Invoice #{duplicateAlert.invoice_number ?? "—"}
                    {duplicateAlert.invoice_date &&
                      ` · ${formatDate(duplicateAlert.invoice_date)}`}
                    {duplicateAlert.total_amount != null &&
                      ` · ${formatCurrency(
                        Number(duplicateAlert.total_amount),
                        duplicateAlert.currency ?? "INR",
                      )}`}
                  </p>
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    Uploaded {formatDate(duplicateAlert.created_at)} ·
                    status: {duplicateAlert.status}
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDuplicateAlert(null)}
                  >
                    Close
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    variant="gradient"
                    onClick={() => setDuplicateAlert(null)}
                  >
                    <a href={`/review/${duplicateAlert.id}`}>Open existing</a>
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* audit timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-primary" /> Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {audit.length === 0 ? (
              <p className="text-sm text-muted-foreground">No activity yet.</p>
            ) : (
              <ol className="relative space-y-3 border-l pl-6">
                {audit.map((a) => (
                  <li key={a.id}>
                    <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full bg-primary/30 ring-2 ring-background" />
                    <p className="text-sm font-medium capitalize">{a.action.replace(/_/g, " ")}</p>
                    {a.message && (
                      <p className="text-xs text-muted-foreground">{a.message}</p>
                    )}
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {formatDateTime(a.created_at)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
    </div>
  );
}

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}
