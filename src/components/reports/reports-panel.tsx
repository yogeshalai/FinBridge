"use client";

import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import { FileBarChart2, Loader2, UploadCloud } from "lucide-react";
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
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { bytesToReadable, formatDate } from "@/lib/utils";
import type { AppRole, Report } from "@/lib/types";

export function ReportsPanel({
  role,
  reports,
  companies,
}: {
  role: AppRole;
  reports: Report[];
  companies: { id: string; name: string }[];
}) {
  const canUpload = ["firm_admin", "accountant", "platform_admin"].includes(role);
  const [title, setTitle] = useState("");
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? "");
  const [pending, setPending] = useState(false);
  const [period, setPeriod] = useState<{ start: string; end: string }>({
    start: "",
    end: "",
  });

  const { getRootProps, getInputProps, isDragActive, acceptedFiles } =
    useDropzone({
      multiple: false,
      accept: {
        "application/pdf": [".pdf"],
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
        "application/vnd.ms-excel": [".xls"],
        "text/csv": [".csv"],
      },
    });

  async function publish() {
    const file = acceptedFiles[0];
    if (!file) return toast.error("Choose a file");
    if (!title) return toast.error("Add a title");
    if (!companyId) return toast.error("Pick a company");
    setPending(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const now = new Date();
      const path = `${companyId}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}-${file.name}`;
      const { error: upErr } = await supabase.storage
        .from("reports")
        .upload(path, file, { contentType: file.type });
      if (upErr) throw upErr;

      const { error } = await supabase.from("reports").insert({
        company_id: companyId,
        title,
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

      toast.success("Report published");
      setTitle("");
      setPeriod({ start: "", end: "" });
      location.reload();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setPending(false);
    }
  }

  async function downloadReport(r: Report) {
    const supabase = createSupabaseBrowserClient();
    const { data } = await supabase.storage
      .from(r.storage_bucket)
      .createSignedUrl(r.storage_path, 60 * 5);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">MIS Reports</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Accountants publish, companies download.
        </p>
      </header>

      {canUpload && (
        <Card>
          <CardHeader>
            <CardTitle>Publish a report</CardTitle>
            <CardDescription>Upload PDFs, spreadsheets or CSV.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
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
                <SelectTrigger><SelectValue placeholder="Company" /></SelectTrigger>
                <SelectContent>
                  {companies.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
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
            <div
              {...getRootProps()}
              className={`md:col-span-2 cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition ${isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
            >
              <input {...getInputProps()} />
              <UploadCloud className="mx-auto h-8 w-8 text-primary" />
              <p className="mt-2 text-sm">
                {acceptedFiles[0]?.name ?? "Drop a PDF / XLSX / CSV here"}
              </p>
            </div>
            <Button
              variant="gradient"
              className="md:col-span-2"
              disabled={pending}
              onClick={publish}
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Publish report"}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Published reports</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>File</TableHead>
                <TableHead>Published</TableHead>
                <TableHead className="text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                    No reports yet.
                  </TableCell>
                </TableRow>
              )}
              {reports.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <FileBarChart2 className="h-4 w-4 text-muted-foreground" />
                      {r.title}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    {r.period_start ? formatDate(r.period_start) : "—"} →{" "}
                    {r.period_end ? formatDate(r.period_end) : "—"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {r.file_name} · {bytesToReadable(r.file_size)}
                  </TableCell>
                  <TableCell className="text-xs">{formatDate(r.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => downloadReport(r)}>
                      Download
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
