"use client";

import { useState, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  CheckCircle2,
  CloudUpload,
  FileSpreadsheet,
  FileText,
  Loader2,
  Sparkles,
  Tag as TagIcon,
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { bytesToReadable } from "@/lib/utils";

type ReportType = "mis" | "balance_sheet" | "p_and_l" | "cash_flow" | "tax" | "audit" | "custom";
type ReportStatus = "draft" | "under_review" | "approved" | "published";

const REPORT_TYPES: { value: ReportType; label: string }[] = [
  { value: "mis", label: "MIS Report" },
  { value: "balance_sheet", label: "Balance Sheet" },
  { value: "p_and_l", label: "Profit & Loss" },
  { value: "cash_flow", label: "Cash Flow" },
  { value: "tax", label: "Tax Filing" },
  { value: "audit", label: "Audit Report" },
  { value: "custom", label: "Custom" },
];

const STATUSES: { value: ReportStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "under_review", label: "Under Review" },
  { value: "approved", label: "Approved" },
  { value: "published", label: "Published" },
];

function fileIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf")) return FileText;
  if (lower.endsWith(".xlsx") || lower.endsWith(".xls") || lower.endsWith(".csv"))
    return FileSpreadsheet;
  return FileText;
}

export function MisUpload({
  companies,
  onPublished,
}: {
  companies: { id: string; name: string }[];
  onPublished?: () => void;
}) {
  const [title, setTitle] = useState("");
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? "");
  const [reportType, setReportType] = useState<ReportType>("mis");
  const [status, setStatus] = useState<ReportStatus>("published");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState<string[]>(["Q4-2025", "Monthly"]);
  const [tagInput, setTagInput] = useState("");
  const [period, setPeriod] = useState<{ start: string; end: string }>({
    start: "",
    end: "",
  });
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState(0);
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const progressRef = useRef<number | null>(null);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    multiple: true,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "application/vnd.ms-excel": [".xls"],
      "text/csv": [".csv"],
    },
    maxSize: 25 * 1024 * 1024,
    onDrop: (accepted, rejections) => {
      if (rejections.length) {
        toast.error(
          `${rejections.length} file${rejections.length > 1 ? "s" : ""} rejected — only PDF / XLSX / CSV under 25MB`,
        );
      }
      if (accepted.length) {
        setFiles((prev) => [...prev, ...accepted]);
      }
    },
  });

  function addTag(t: string) {
    const v = t.trim();
    if (!v || tags.includes(v)) return;
    setTags([...tags, v]);
  }
  function removeTag(t: string) {
    setTags(tags.filter((x) => x !== t));
  }
  function removeFile(idx: number) {
    setFiles(files.filter((_, i) => i !== idx));
  }

  async function publish() {
    if (!files.length) return toast.error("Drop at least one file");
    if (!title) return toast.error("Add a report title");
    if (!companyId) return toast.error("Pick a company");
    setPending(true);
    setSuccess(false);
    setProgress(0);

    const interval = window.setInterval(() => {
      setProgress((p) => Math.min(92, p + Math.random() * 11));
    }, 220);
    progressRef.current = interval;

    try {
      const supabase = createSupabaseBrowserClient();
      const now = new Date();
      for (const file of files) {
        const path = `${companyId}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}-${file.name}`;
        const { error: upErr } = await supabase.storage
          .from("reports")
          .upload(path, file, { contentType: file.type });
        if (upErr) throw upErr;

        const description = [
          `Type: ${REPORT_TYPES.find((r) => r.value === reportType)?.label}`,
          `Status: ${STATUSES.find((s) => s.value === status)?.label}`,
          tags.length ? `Tags: ${tags.join(", ")}` : null,
          notes ? `Notes: ${notes}` : null,
        ]
          .filter(Boolean)
          .join(" · ");

        const { error } = await supabase.from("reports").insert({
          company_id: companyId,
          title: files.length > 1 ? `${title} — ${file.name}` : title,
          description,
          period_start: period.start || null,
          period_end: period.end || null,
          storage_bucket: "reports",
          storage_path: path,
          file_name: file.name,
          file_size: file.size,
          mime_type: file.type,
        });
        if (error) throw error;

        await supabase.from("audit_logs").insert({
          company_id: companyId,
          action: "report_upload",
          entity_type: "report",
          message: title,
        });
      }

      setProgress(100);
      setSuccess(true);
      toast.success(`${files.length} report${files.length > 1 ? "s" : ""} published`);
      setTimeout(() => {
        setTitle("");
        setNotes("");
        setPeriod({ start: "", end: "" });
        setFiles([]);
        setSuccess(false);
        setProgress(0);
        onPublished?.();
      }, 1100);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload failed";
      toast.error(message);
    } finally {
      if (progressRef.current) window.clearInterval(progressRef.current);
      progressRef.current = null;
      setPending(false);
    }
  }

  return (
    <Card className="relative overflow-hidden">
      <div className="pointer-events-none absolute -right-24 -top-24 h-48 w-48 rounded-full bg-gradient-to-br from-primary/40 via-fuchsia-500/30 to-cyan-500/30 blur-3xl" />
      <CardHeader className="relative">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CloudUpload className="h-4 w-4 text-primary" />
              Publish a report
            </CardTitle>
            <CardDescription>
              Upload PDFs, spreadsheets or CSVs — AI will tag and summarise automatically.
            </CardDescription>
          </div>
          <Badge variant="primary" className="hidden gap-1 sm:inline-flex">
            <Sparkles className="h-3 w-3" /> AI-assisted
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="relative grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Title</Label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="April 2026 MIS"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Company</Label>
          <Select value={companyId} onValueChange={setCompanyId}>
            <SelectTrigger>
              <SelectValue placeholder="Select company" />
            </SelectTrigger>
            <SelectContent>
              {companies.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Report type</Label>
          <Select value={reportType} onValueChange={(v) => setReportType(v as ReportType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REPORT_TYPES.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as ReportStatus)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Period start</Label>
          <Input
            type="date"
            value={period.start}
            onChange={(e) => setPeriod({ ...period, start: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Period end</Label>
          <Input
            type="date"
            value={period.end}
            onChange={(e) => setPeriod({ ...period, end: e.target.value })}
          />
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <Label className="flex items-center gap-1.5">
            <TagIcon className="h-3.5 w-3.5" /> Tags
          </Label>
          <div className="flex flex-wrap items-center gap-1.5 rounded-md border bg-background px-2 py-2">
            {tags.map((t) => (
              <Badge
                key={t}
                variant="primary"
                className="gap-1 pl-2 pr-1 font-medium"
              >
                {t}
                <button
                  onClick={() => removeTag(t)}
                  className="rounded-full p-0.5 hover:bg-primary/20"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag(tagInput);
                  setTagInput("");
                }
                if (e.key === "Backspace" && !tagInput && tags.length) {
                  removeTag(tags[tags.length - 1]);
                }
              }}
              placeholder="Add tag and press Enter…"
              className="flex-1 min-w-[120px] bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <Label>Notes / Comments</Label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything reviewers should know about this report…"
            rows={2}
          />
        </div>

        <div
          {...getRootProps()}
          className={`group/drop relative md:col-span-2 cursor-pointer overflow-hidden rounded-xl border-2 border-dashed p-8 text-center transition-all hover:scale-[1.005] active:scale-[0.995] ${
            isDragReject
              ? "border-destructive bg-destructive/5"
              : isDragActive
                ? "border-primary bg-primary/10"
                : "border-border hover:border-primary/60 hover:bg-primary/5"
          }`}
        >
          <input {...getInputProps()} />
          <AnimatePresence mode="wait">
            {isDragActive ? (
              <motion.div
                key="drag"
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.96, opacity: 0 }}
                className="flex flex-col items-center"
              >
                <CloudUpload className="h-10 w-10 animate-bounce text-primary" />
                <p className="mt-2 text-sm font-medium text-primary">Drop to upload</p>
              </motion.div>
            ) : (
              <motion.div
                key="idle"
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center"
              >
                <div className="relative">
                  <div className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
                  <div className="relative rounded-full bg-gradient-to-br from-primary to-fuchsia-500 p-3 text-white shadow-lg">
                    <CloudUpload className="h-6 w-6" />
                  </div>
                </div>
                <p className="mt-3 text-sm font-medium">
                  Drag &amp; drop or <span className="text-primary underline-offset-2 hover:underline">click to browse</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  PDF, XLSX, CSV — up to 25MB each · multiple files supported
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {files.length > 0 && (
            <motion.div
              className="md:col-span-2 space-y-2"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
            >
              {files.map((f, i) => {
                const Icon = fileIcon(f.name);
                return (
                  <motion.div
                    key={`${f.name}-${i}`}
                    initial={{ x: -10, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    className="flex items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2"
                  >
                    <div className="rounded-md bg-primary/10 p-2 text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{f.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {bytesToReadable(f.size)} · {f.type || "file"}
                      </p>
                    </div>
                    <button
                      onClick={() => removeFile(i)}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {pending && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="md:col-span-2 space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {success ? "Finalising…" : "Uploading & extracting metadata…"}
                </span>
                <span className="font-mono text-muted-foreground">
                  {Math.round(progress)}%
                </span>
              </div>
              <Progress value={progress} />
            </motion.div>
          )}
        </AnimatePresence>

        <Button
          variant="gradient"
          size="lg"
          className="md:col-span-2"
          disabled={pending}
          onClick={publish}
        >
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Publishing…
            </>
          ) : success ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Published!
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Publish report{files.length > 1 ? `s (${files.length})` : ""}
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
