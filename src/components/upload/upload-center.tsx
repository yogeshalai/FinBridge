"use client";

import { useState } from "react";
import Link from "next/link";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Sparkles,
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
  status: "uploading" | "extracting" | "done" | "error";
  progress: number;
  error?: string;
  txId?: string;
  vendor?: string;
  total?: number;
  confidence?: number;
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

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/webp": [".webp"],
      "application/pdf": [".pdf"],
    },
    multiple: true,
    onDrop: (accepted) => {
      if (!companyId) {
        toast.error("Pick a company first");
        return;
      }
      accepted.forEach((f) => processFile(f));
    },
  });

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
        const msg =
          (typeof e?.error === "string" && e.error) ||
          e?.error?.formErrors?.[0] ||
          (Array.isArray(e?.error?.fieldErrors) && e.error.fieldErrors[0]) ||
          (e?.detail && `${e?.error ?? "Extraction failed"} — ${e.detail}`) ||
          `Extraction failed (HTTP ${res.status})`;
        throw new Error(msg);
      }
      const { transaction } = await res.json();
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
              }
            : p,
        ),
      );
      toast.success(
        `Extracted "${transaction.vendor_name ?? "document"}" — review in queue`,
      );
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
            {isDragActive ? "Drop to upload" : "Drag & drop files here"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            PNG, JPG, WEBP or PDF · up to 10 MB · multiple files supported
          </p>
          <Button type="button" variant="gradient" size="sm" className="mt-5">
            <Sparkles className="h-3.5 w-3.5" /> Choose files & extract
          </Button>
        </div>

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
                    {it.status === "done" && it.txId && (
                      <Link
                        href={`/review/${it.txId}`}
                        className="mt-2 inline-block text-xs font-medium text-primary hover:underline"
                      >
                        Review extracted data →
                      </Link>
                    )}
                    {it.error && (
                      <p className="mt-2 text-xs text-destructive">{it.error}</p>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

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
  return (
    <Badge variant="destructive">
      <XCircle className="mr-1 h-3 w-3" /> Failed
    </Badge>
  );
}
