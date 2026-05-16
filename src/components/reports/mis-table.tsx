"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpDown,
  Check,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Heart,
  History,
  MoreHorizontal,
  Search,
  Share2,
  Sparkles,
  Star,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { bytesToReadable, formatDate, initials } from "@/lib/utils";
import { toast } from "sonner";
import type { Report } from "@/lib/types";

type Status = "draft" | "under_review" | "approved" | "published" | "rejected";

const STATUS_TONE: Record<Status, "default" | "primary" | "success" | "warning" | "destructive" | "info"> = {
  draft: "default",
  under_review: "warning",
  approved: "info",
  published: "success",
  rejected: "destructive",
};

const STATUS_LABEL: Record<Status, string> = {
  draft: "Draft",
  under_review: "Under Review",
  approved: "Approved",
  published: "Published",
  rejected: "Rejected",
};

function statusFromReport(r: Report): Status {
  const desc = (r.description || "").toLowerCase();
  if (desc.includes("rejected")) return "rejected";
  if (desc.includes("draft")) return "draft";
  if (desc.includes("under review")) return "under_review";
  if (desc.includes("approved")) return "approved";
  return "published";
}

function reportTypeFromReport(r: Report): string {
  const desc = (r.description || "").toLowerCase();
  if (desc.includes("balance sheet")) return "Balance Sheet";
  if (desc.includes("profit")) return "P&L";
  if (desc.includes("cash flow")) return "Cash Flow";
  if (desc.includes("tax")) return "Tax";
  if (desc.includes("audit")) return "Audit";
  return "MIS";
}

function fileIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf"))
    return <FileText className="h-3.5 w-3.5 text-rose-500" />;
  return <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />;
}

const COMPANY_COLORS = [
  "from-blue-500 to-indigo-500",
  "from-fuchsia-500 to-pink-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-500",
  "from-cyan-500 to-sky-500",
  "from-violet-500 to-purple-500",
];

export function MisTable({
  reports,
  companies,
}: {
  reports: Report[];
  companies: { id: string; name: string }[];
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [companyFilter, setCompanyFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [sortDesc, setSortDesc] = useState(true);
  const [page, setPage] = useState(1);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const PAGE_SIZE = 8;

  const companiesById = useMemo(() => {
    const map = new Map(companies.map((c) => [c.id, c.name]));
    return map;
  }, [companies]);

  const enriched = useMemo(() => {
    return reports.map((r, i) => ({
      ...r,
      _status: statusFromReport(r),
      _type: reportTypeFromReport(r),
      _summary: r.description?.trim() || "",
      _company: companiesById.get(r.company_id) ?? "Unknown",
      _companyColor: COMPANY_COLORS[i % COMPANY_COLORS.length],
    }));
  }, [reports, companiesById]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = enriched
      .filter((r) => (statusFilter === "all" ? true : r._status === statusFilter))
      .filter((r) => (companyFilter === "all" ? true : r.company_id === companyFilter))
      .filter((r) => (typeFilter === "all" ? true : r._type === typeFilter))
      .filter(
        (r) =>
          !q ||
          r.title.toLowerCase().includes(q) ||
          r._company.toLowerCase().includes(q) ||
          r._summary.toLowerCase().includes(q),
      )
      .sort((a, b) => {
        const av = new Date(a.created_at).getTime();
        const bv = new Date(b.created_at).getTime();
        return sortDesc ? bv - av : av - bv;
      });
    return rows;
  }, [enriched, search, statusFilter, companyFilter, typeFilter, sortDesc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function downloadReport(r: Report) {
    const supabase = createSupabaseBrowserClient();
    const { data } = await supabase.storage
      .from(r.storage_bucket)
      .createSignedUrl(r.storage_path, 60 * 5);
    if (data?.signedUrl) {
      window.open(data.signedUrl, "_blank");
      toast.success("Download started");
    } else {
      toast.error("Could not generate link");
    }
  }

  function toggleFavorite(id: string) {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const types = ["MIS", "Balance Sheet", "P&L", "Cash Flow", "Tax", "Audit"];

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            Published reports
            <Badge variant="outline" className="font-mono">
              {filtered.length}
            </Badge>
          </CardTitle>
          <CardDescription>
            Filter, sort and download — AI summaries inline.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search reports…"
              className="h-9 w-[200px] pl-8"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(STATUS_LABEL).map(([v, l]) => (
                <SelectItem key={v} value={v}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={typeFilter}
            onValueChange={(v) => {
              setTypeFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {types.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-9">
                <Filter className="h-3.5 w-3.5" />
                More
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Company</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setCompanyFilter("all")}>
                <Check className={`mr-2 h-3.5 w-3.5 ${companyFilter === "all" ? "opacity-100" : "opacity-0"}`} />
                All companies
              </DropdownMenuItem>
              {companies.map((c) => (
                <DropdownMenuItem key={c.id} onClick={() => setCompanyFilter(c.id)}>
                  <Check className={`mr-2 h-3.5 w-3.5 ${companyFilter === c.id ? "opacity-100" : "opacity-0"}`} />
                  {c.name}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  setStatusFilter("all");
                  setCompanyFilter("all");
                  setTypeFilter("all");
                  setSearch("");
                  setPage(1);
                }}
              >
                <X className="mr-2 h-3.5 w-3.5" /> Clear filters
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[6px]"></TableHead>
                <TableHead>Report</TableHead>
                <TableHead className="hidden md:table-cell">Company</TableHead>
                <TableHead className="hidden lg:table-cell">Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden xl:table-cell">AI Summary</TableHead>
                <TableHead className="hidden md:table-cell">
                  <button
                    className="inline-flex items-center gap-1 hover:text-foreground"
                    onClick={() => setSortDesc((s) => !s)}
                  >
                    Published
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageRows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-16">
                    <EmptyState />
                  </TableCell>
                </TableRow>
              )}
              <AnimatePresence>
                {pageRows.map((r, i) => {
                  const isFav = favorites.has(r.id);
                  return (
                    <motion.tr
                      key={r.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: i * 0.03 }}
                      className="border-b transition-colors hover:bg-muted/40"
                    >
                      <TableCell className="w-[6px] p-0">
                        <div className={`h-full w-1 bg-gradient-to-b ${r._companyColor}`} />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-start gap-2">
                          <button
                            onClick={() => toggleFavorite(r.id)}
                            className="mt-0.5 text-muted-foreground transition-colors hover:text-amber-500"
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${isFav ? "fill-amber-400 text-amber-400" : ""}`}
                            />
                          </button>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {fileIcon(r.file_name)}
                              <p className="truncate text-sm font-medium">{r.title}</p>
                            </div>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {r.file_name} · {bytesToReadable(r.file_size)}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex items-center gap-2">
                          <div
                            className={`grid h-6 w-6 place-items-center rounded-md bg-gradient-to-br ${r._companyColor} text-[10px] font-bold text-white shadow-sm`}
                          >
                            {initials(r._company)}
                          </div>
                          <span className="text-xs">{r._company}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <Badge variant="outline" className="text-[10px]">
                          {r._type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_TONE[r._status]} className="text-[10px]">
                          {STATUS_LABEL[r._status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden xl:table-cell">
                        {r._summary ? (
                          <div className="flex max-w-[280px] items-center gap-1.5 rounded-md bg-primary/5 px-2 py-1 text-[11px] text-muted-foreground">
                            <Sparkles className="h-3 w-3 shrink-0 text-primary" />
                            <span className="truncate">{r._summary}</span>
                          </div>
                        ) : (
                          <span className="text-[11px] italic text-muted-foreground/60">
                            No summary yet
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap text-xs md:table-cell">
                        {formatDate(r.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1 px-2 text-[11px]"
                            onClick={() => downloadReport(r)}
                          >
                            <Download className="h-3 w-3" />
                            <span className="hidden sm:inline">Get</span>
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button size="icon" variant="ghost" className="h-7 w-7">
                                <MoreHorizontal className="h-3.5 w-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                              <DropdownMenuItem onClick={() => downloadReport(r)}>
                                <Eye className="mr-2 h-3.5 w-3.5" /> Preview
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => downloadReport(r)}>
                                <Download className="mr-2 h-3.5 w-3.5" /> Download
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  navigator.clipboard?.writeText(r.title);
                                  toast.success("Title copied");
                                }}
                              >
                                <Copy className="mr-2 h-3.5 w-3.5" /> Copy title
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => toast.message("Sharing… (demo)")}
                              >
                                <Share2 className="mr-2 h-3.5 w-3.5" /> Share link
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => toast.message("Versions panel coming soon")}
                              >
                                <History className="mr-2 h-3.5 w-3.5" /> Version history
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() =>
                                  toast.error("Delete is disabled in demo mode")
                                }
                              >
                                <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </TableBody>
          </Table>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <p>
            Showing {(page - 1) * PAGE_SIZE + (pageRows.length ? 1 : 0)}–
            {(page - 1) * PAGE_SIZE + pageRows.length} of {filtered.length}
          </p>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <span className="mx-1 font-medium text-foreground">
              {page} / {totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center text-center">
      <div className="relative">
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
          className="relative rounded-2xl bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 p-4 text-white shadow-xl"
        >
          <FileText className="h-7 w-7" />
        </motion.div>
        <div className="absolute -bottom-1 left-1/2 h-2 w-12 -translate-x-1/2 rounded-full bg-foreground/10 blur-md" />
      </div>
      <p className="mt-4 text-sm font-semibold">No reports match this filter</p>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">
        Try clearing filters, or publish your first report above — AI will tag and summarise it instantly.
      </p>
      <Badge variant="primary" className="mt-3 gap-1">
        <Heart className="h-3 w-3" /> Pro tip: tag your reports for faster search
      </Badge>
    </div>
  );
}
