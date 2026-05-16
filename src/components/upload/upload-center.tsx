"use client";

import { useState } from "react";
import Link from "next/link";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  FileText,
  Image as ImageIcon,
  Loader2,
  Minus,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  STATUS_LABEL,
  STATUS_TONE,
  bytesToReadable,
  formatCurrency,
  formatDate,
} from "@/lib/utils";
import type { DocumentType } from "@/lib/types";

interface UploadItem {
  id: string;
  file: File;
  status: "uploading" | "extracting" | "done" | "error" | "duplicate";
  progress: number;
  error?: string;
  txId?: string;
  vendor?: string;
  total?: number;
  confidence?: number;
  gstin?: string | null;
}

type StepState = "pending" | "active" | "done" | "failed" | "skipped";
interface Step {
  label: string;
  state: StepState;
}

interface DuplicateInfo {
  itemId: string;
  fileName: string;
  detail: string;
  duplicate: {
    id: string;
    vendor_name: string | null;
    invoice_number: string | null;
    invoice_date: string | null;
    total_amount: number | null;
    currency: string | null;
    status: string;
    created_at: string;
  };
  extraction: {
    vendor_name: string | null;
    invoice_number: string | null;
    invoice_date: string | null;
    total_amount: number | null;
    currency: string | null;
  };
}

const TYPE_OPTIONS: { value: DocumentType; label: string; bucket: string }[] = [
  { value: "invoice_purchase", label: "Purchase invoice", bucket: "invoices" },
  { value: "invoice_sales", label: "Sales invoice", bucket: "invoices" },
  { value: "payment_receipt", label: "Payment receipt", bucket: "invoices" },
  { value: "salary_register", label: "Salary register", bucket: "salary-registers" },
  { value: "bank_statement", label: "Bank statement", bucket: "bank-statements" },
];

export function UploadCenter({
  defaultCompanyId,
  companies,
  recent,
}: {
  defaultCompanyId: string;
  companies: { id: string; name: string }[];
  recent: any[];
}) {
  const [companyId, setCompanyId] = useState(defaultCompanyId);
  const [docType, setDocType] = useState<DocumentType>("invoice_purchase");
  const [items, setItems] = useState<UploadItem[]>([]);
  // Files picked but not yet uploaded — user must click "Upload" to begin.
  const [staged, setStaged] = useState<File[]>([]);
  const [duplicateAlert, setDuplicateAlert] = useState<DuplicateInfo | null>(
    null,
  );

  // Close the duplicate dialog and drop the blocked row from the upload queue
  // so the user is back to a clean slate.
  function dismissDuplicate() {
    if (duplicateAlert) {
      const blockedId = duplicateAlert.itemId;
      setItems((prev) => prev.filter((p) => p.id !== blockedId));
    }
    setDuplicateAlert(null);
  }

  const {
    getRootProps,
    getInputProps,
    isDragActive,
    open: openFilePicker,
  } = useDropzone({
    accept: {
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/webp": [".webp"],
      "application/pdf": [".pdf"],
    },
    multiple: true,
    noClick: false,
    // Drop / pick just stages the files — nothing is uploaded until the
    // user clicks the "Upload" button.
    onDrop: (accepted) => {
      if (accepted.length === 0) return;
      setStaged((prev) => {
        const seen = new Set(prev.map((f) => f.name + ":" + f.size));
        const incoming = accepted.filter(
          (f) => !seen.has(f.name + ":" + f.size),
        );
        if (incoming.length < accepted.length) {
          toast.info("Some files were already staged.");
        }
        return [...prev, ...incoming];
      });
    },
  });

  function removeStaged(file: File) {
    setStaged((prev) =>
      prev.filter((f) => !(f.name === file.name && f.size === file.size)),
    );
  }

  function uploadStaged() {
    if (!companyId) {
      toast.error("Pick a company first");
      return;
    }
    if (staged.length === 0) {
      toast.error("Nothing to upload — drop or pick a file first");
      return;
    }
    const files = staged.slice();
    setStaged([]);
    files.forEach((f) => processFile(f));
  }

  async function deleteItem(item: UploadItem) {
    const sure = window.confirm(
      `Delete "${item.file.name}"? The uploaded file and its extracted transaction will be removed.`,
    );
    if (!sure) return;

    // Confirmed → drop the row from the UI immediately.
    setItems((prev) => prev.filter((p) => p.id !== item.id));

    // If there's no server-side record yet, we're done.
    if (item.status !== "done" || !item.txId) return;

    try {
      const res = await fetch(`/api/transactions/${item.txId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e?.error ?? `Delete failed (HTTP ${res.status})`);
      }
      toast.success(`Deleted "${item.file.name}"`);
    } catch (err: any) {
      // Restore the row so the user can retry.
      setItems((prev) => {
        if (prev.some((p) => p.id === item.id)) return prev;
        return [item, ...prev];
      });
      toast.error(err.message ?? "Delete failed");
    }
  }

  async function processFile(file: File) {
    const id = crypto.randomUUID();
    const bucket = TYPE_OPTIONS.find((o) => o.value === docType)?.bucket ?? "invoices";

    setItems((prev) => [
      { id, file, status: "uploading", progress: 0 },
      ...prev,
    ]);

    try {
      const supabase = createSupabaseBrowserClient();
      const now = new Date();
      const path = `${companyId}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${id}-${file.name}`;

      // 1. Upload to Supabase Storage
      const { error: upErr } = await supabase.storage
        .from(bucket)
        .upload(path, file, {
          contentType: file.type,
          cacheControl: "3600",
        });
      if (upErr) throw upErr;

      // 2. Create documents row
      const { data: docRow, error: dErr } = await supabase
        .from("documents")
        .insert({
          company_id: companyId,
          type: docType,
          storage_bucket: bucket,
          storage_path: path,
          file_name: file.name,
          file_size: file.size,
          mime_type: file.type,
        })
        .select("*")
        .single();
      if (dErr) throw dErr;

      setItems((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, status: "extracting", progress: 60 } : p,
        ),
      );

      // 3. Call AI extraction
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          documentId: docRow.id,
          type: docType,
        }),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        if (res.status === 409 && e?.duplicate) {
          // Server already removed the just-uploaded document. Surface the
          // blocked state on the row, then open the dialog. The row is
          // discarded as soon as the user dismisses the dialog.
          setItems((prev) =>
            prev.map((p) =>
              p.id === id
                ? {
                    ...p,
                    status: "duplicate",
                    progress: 100,
                    error:
                      e.detail ??
                      "This invoice is already in the system — upload blocked.",
                  }
                : p,
            ),
          );
          setDuplicateAlert({
            itemId: id,
            fileName: file.name,
            detail:
              e.detail ??
              "An invoice with the same number already exists for this vendor.",
            duplicate: e.duplicate,
            extraction: e.extraction ?? {
              vendor_name: null,
              invoice_number: null,
              invoice_date: null,
              total_amount: null,
              currency: null,
            },
          });
          return;
        }
        const msg =
          (typeof e?.error === "string" && e.error) ||
          e?.error?.formErrors?.[0] ||
          (Array.isArray(e?.error?.fieldErrors) && e.error.fieldErrors[0]) ||
          (e?.detail && `${e?.error ?? "Extraction failed"} — ${e.detail}`) ||
          `Extraction failed (HTTP ${res.status})`;
        throw new Error(msg);
      }
      const { transaction } = await res.json();
      const isDemo =
        typeof transaction?.ai_raw?.notes === "string" &&
        /demo[- ]?mode/i.test(transaction.ai_raw.notes);
      setItems((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                status: "done",
                progress: 100,
                txId: transaction.id,
                vendor: transaction.vendor_name,
                total: transaction.total_amount,
                confidence: transaction.ai_confidence,
                gstin: transaction.vendor_gstin ?? null,
              }
            : p,
        ),
      );
      if (isDemo) {
        toast.warning(
          `Demo fallback used for "${transaction.vendor_name ?? "document"}" — Claude unavailable (check Anthropic credits)`,
        );
      } else {
        toast.success(
          `Extracted "${transaction.vendor_name ?? "document"}" — review in queue`,
        );
      }
    } catch (err: any) {
      setItems((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, status: "error", error: err.message } : p,
        ),
      );
      toast.error(err.message ?? "Upload failed");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {companies.length > 1 && (
          <div className="flex flex-col gap-1.5">
            <Label>Upload for company</Label>
            <Select value={companyId} onValueChange={setCompanyId}>
              <SelectTrigger className="max-w-xs"><SelectValue placeholder="Pick a company" /></SelectTrigger>
              <SelectContent>
                {companies.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label>Document type</Label>
          <Select value={docType} onValueChange={(v) => setDocType(v as DocumentType)}>
            <SelectTrigger className="max-w-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TYPE_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div
          {...getRootProps()}
          className={`group relative cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed p-12 text-center transition-all ${
            isDragActive
              ? "border-primary bg-primary/5"
              : "border-border bg-card hover:border-primary/50 hover:bg-muted/40"
          }`}
        >
          <input {...getInputProps()} />
          <div className="absolute inset-0 -z-10 bg-gradient-radial opacity-50" />
          <UploadCloud className="mx-auto h-10 w-10 text-primary" />
          <p className="mt-3 text-base font-semibold">
            {isDragActive ? "Drop to stage" : "Drag & drop files here"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            PNG, JPG, WEBP or PDF · up to 10 MB · multiple files supported
          </p>
          <Button type="button" variant="outline" size="sm" className="mt-5">
            <Plus className="h-3.5 w-3.5" /> Choose files
          </Button>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Files won't upload until you click <b>Upload</b> below.
          </p>
        </div>

        {/* Staged files — waiting for explicit Upload click */}
        {staged.length > 0 && (
          <div className="rounded-xl border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">
                  {staged.length} file{staged.length === 1 ? "" : "s"} ready to upload
                </p>
                <p className="text-xs text-muted-foreground">
                  Review the list, then click Upload to send for AI extraction.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setStaged([])}
                >
                  Clear
                </Button>
                <Button
                  type="button"
                  variant="gradient"
                  size="sm"
                  onClick={uploadStaged}
                >
                  <UploadCloud className="h-3.5 w-3.5" /> Upload {staged.length} file
                  {staged.length === 1 ? "" : "s"}
                </Button>
              </div>
            </div>
            <ul className="divide-y rounded-lg border">
              {staged.map((f) => (
                <li
                  key={`${f.name}-${f.size}-${f.lastModified}`}
                  className="flex items-center gap-3 px-3 py-2"
                >
                  <div className="grid h-8 w-8 place-items-center rounded-md bg-muted text-muted-foreground">
                    {f.type.startsWith("image/") ? (
                      <ImageIcon className="h-3.5 w-3.5" />
                    ) : (
                      <FileText className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{f.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {bytesToReadable(f.size)} · {f.type || "unknown"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => removeStaged(f)}
                    aria-label="Remove from queue"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {items.length > 0 && (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {items.filter((i) => i.status === "done").length} extracted ·{" "}
              {items.filter((i) => i.status === "uploading" || i.status === "extracting").length} in progress
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  // discard rows that haven't finished (best-effort UI cleanup)
                  setItems((prev) => prev.filter((p) => p.status === "done"));
                }}
              >
                Clear queue
              </Button>
              <Button
                type="button"
                variant="gradient"
                size="sm"
                onClick={() => {
                  if (!companyId) {
                    toast.error("Pick a company first");
                    return;
                  }
                  openFilePicker();
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Upload more
              </Button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <AnimatePresence>
            {items.map((it) => (
              <motion.div
                key={it.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-xl border bg-card p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-lg bg-muted text-muted-foreground">
                    {it.file.type.startsWith("image/") ? (
                      <ImageIcon className="h-4 w-4" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium">{it.file.name}</p>
                      <StatusPill status={it.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {bytesToReadable(it.file.size)}
                      {it.vendor && ` · ${it.vendor}`}
                      {it.total !== undefined && it.total !== null && (
                        <> · {formatCurrency(Number(it.total))}</>
                      )}
                      {it.confidence !== undefined && it.confidence !== null && (
                        <> · {Math.round(it.confidence * 100)}% confidence</>
                      )}
                    </p>
                    <Progress value={it.progress} className="mt-2 h-1" />
                    <ActivityTimeline item={it} />
                    {it.error && (
                      <p className="mt-2 text-xs text-destructive">{it.error}</p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {it.status === "done" && it.txId && (
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/review/${it.txId}`}>
                            <Sparkles className="h-3.5 w-3.5" /> Review extraction
                          </Link>
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => deleteItem(it)}
                        disabled={
                          it.status === "uploading" ||
                          it.status === "extracting"
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <Dialog
        open={!!duplicateAlert}
        onOpenChange={(open) => {
          if (!open) dismissDuplicate();
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-warning">
              <AlertTriangle className="h-5 w-5" /> Duplicate invoice blocked
            </DialogTitle>
            <DialogDescription>
              {duplicateAlert?.detail}
            </DialogDescription>
          </DialogHeader>
          {duplicateAlert && (
            <div className="space-y-3 text-sm">
              <div className="rounded-lg border bg-muted/40 p-3">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  This upload
                </p>
                <p className="font-medium">
                  {duplicateAlert.extraction.vendor_name ?? "Unknown vendor"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Invoice #{duplicateAlert.extraction.invoice_number ?? "—"}
                  {duplicateAlert.extraction.invoice_date &&
                    ` · ${formatDate(duplicateAlert.extraction.invoice_date)}`}
                  {duplicateAlert.extraction.total_amount != null &&
                    ` · ${formatCurrency(
                      Number(duplicateAlert.extraction.total_amount),
                      duplicateAlert.extraction.currency ?? "INR",
                    )}`}
                </p>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  File: {duplicateAlert.fileName}
                </p>
              </div>
              <div className="rounded-lg border border-warning/40 bg-warning/5 p-3">
                <p className="text-xs uppercase tracking-wider text-warning">
                  Already exists
                </p>
                <p className="font-medium">
                  {duplicateAlert.duplicate.vendor_name ?? "Unknown vendor"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Invoice #{duplicateAlert.duplicate.invoice_number ?? "—"}
                  {duplicateAlert.duplicate.invoice_date &&
                    ` · ${formatDate(duplicateAlert.duplicate.invoice_date)}`}
                  {duplicateAlert.duplicate.total_amount != null &&
                    ` · ${formatCurrency(
                      Number(duplicateAlert.duplicate.total_amount),
                      duplicateAlert.duplicate.currency ?? "INR",
                    )}`}
                </p>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Uploaded {formatDate(duplicateAlert.duplicate.created_at)} ·
                  status: {duplicateAlert.duplicate.status}
                </p>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={dismissDuplicate}
                >
                  OK, remove upload
                </Button>
                <Button
                  asChild
                  size="sm"
                  variant="gradient"
                  onClick={dismissDuplicate}
                >
                  <Link href={`/review/${duplicateAlert.duplicate.id}`}>
                    Open existing
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Card>
        <CardContent className="p-5">
          <p className="text-sm font-semibold">Recent uploads</p>
          <p className="mb-4 text-xs text-muted-foreground">
            Latest transactions across this workspace
          </p>
          <div className="space-y-3">
            {recent.length === 0 && (
              <p className="text-xs text-muted-foreground">No uploads yet.</p>
            )}
            {recent.map((t: any) => (
              <Link
                key={t.id}
                href={`/review/${t.id}`}
                className="block rounded-lg border p-3 hover:border-primary/40 hover:bg-muted/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium">
                    {t.vendor_name || "Untitled"}
                  </p>
                  <Badge variant={STATUS_TONE[t.status] as any}>
                    {STATUS_LABEL[t.status]}
                  </Badge>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{formatDate(t.created_at)}</span>
                  <span>{formatCurrency(Number(t.total_amount ?? 0))}</span>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function stepsForItem(it: UploadItem): Step[] {
  // Step 1 — file upload to Storage + documents row.
  // Done as soon as the API call to /api/extract has started or finished.
  const uploadDone =
    it.status === "extracting" ||
    it.status === "done" ||
    it.status === "duplicate" ||
    (it.status === "error" && it.progress >= 30);

  const uploadStep: Step = {
    label: "Invoice uploaded",
    state:
      it.status === "uploading"
        ? "active"
        : it.status === "error" && !uploadDone
          ? "failed"
          : "done",
  };

  // Step 2 — Claude Vision extracted vendor.
  const vendorStep: Step = {
    label: it.vendor ? `AI extracted vendor · ${it.vendor}` : "AI extracted vendor",
    state:
      it.status === "uploading"
        ? "pending"
        : it.status === "extracting"
          ? "active"
          : it.status === "done"
            ? it.vendor
              ? "done"
              : "skipped"
            : it.status === "duplicate"
              ? "done"
              : "failed",
  };

  // Step 3 — GSTIN parsed from the extraction.
  const gstStep: Step = {
    label: it.gstin ? `GST detected · ${it.gstin}` : "GST detected",
    state:
      it.status === "uploading"
        ? "pending"
        : it.status === "extracting"
          ? "active"
          : it.status === "done"
            ? it.gstin
              ? "done"
              : "skipped"
            : it.status === "duplicate"
              ? "done"
              : "failed",
  };

  // Step 4 — Duplicate check completed.
  const dupStep: Step = {
    label:
      it.status === "duplicate"
        ? "Duplicate detected — upload blocked"
        : "Duplicate check completed",
    state:
      it.status === "uploading"
        ? "pending"
        : it.status === "extracting"
          ? "active"
          : it.status === "done"
            ? "done"
            : it.status === "duplicate"
              ? "failed"
              : "failed",
  };

  // Step 5 — Transaction queued for accountant review.
  const reviewStep: Step = {
    label: "Sent to accountant review",
    state:
      it.status === "done"
        ? "done"
        : it.status === "duplicate" || it.status === "error"
          ? "skipped"
          : "pending",
  };

  return [uploadStep, vendorStep, gstStep, dupStep, reviewStep];
}

function StepIcon({ state }: { state: StepState }) {
  if (state === "done")
    return <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />;
  if (state === "active")
    return <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />;
  if (state === "failed")
    return <XCircle className="h-3.5 w-3.5 shrink-0 text-destructive" />;
  if (state === "skipped")
    return <Minus className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />;
  return <Circle className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40" />;
}

function ActivityTimeline({ item }: { item: UploadItem }) {
  const steps = stepsForItem(item);
  return (
    <ul className="mt-3 space-y-1.5 rounded-md border bg-muted/30 px-3 py-2">
      {steps.map((s) => (
        <li key={s.label} className="flex items-center gap-2 text-xs">
          <StepIcon state={s.state} />
          <span
            className={
              s.state === "done"
                ? "text-foreground"
                : s.state === "active"
                  ? "text-foreground/90"
                  : s.state === "failed"
                    ? "text-destructive"
                    : s.state === "skipped"
                      ? "text-muted-foreground line-through"
                      : "text-muted-foreground"
            }
          >
            {s.label}
          </span>
        </li>
      ))}
    </ul>
  );
}

function StatusPill({ status }: { status: UploadItem["status"] }) {
  if (status === "uploading")
    return (
      <Badge variant="info">
        <Loader2 className="mr-1 h-3 w-3 animate-spin" /> Uploading
      </Badge>
    );
  if (status === "extracting")
    return (
      <Badge variant="primary">
        <Sparkles className="mr-1 h-3 w-3 animate-pulse" /> Claude extracting
      </Badge>
    );
  if (status === "done")
    return (
      <Badge variant="success">
        <CheckCircle2 className="mr-1 h-3 w-3" /> Ready
      </Badge>
    );
  if (status === "duplicate")
    return (
      <Badge variant="warning">
        <AlertTriangle className="mr-1 h-3 w-3" /> Duplicate — blocked
      </Badge>
    );
  return (
    <Badge variant="destructive">
      <XCircle className="mr-1 h-3 w-3" /> Failed
    </Badge>
  );
}
