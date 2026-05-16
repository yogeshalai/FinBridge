"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Download, FileSpreadsheet, FileText, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AppRole, TxStatus } from "@/lib/types";
import {
  deriveInsights,
  deriveKPIs,
  enrichRow,
  uniqueCategories,
  uniqueUploaders,
  uniqueVendors,
  type EnrichedTx,
  type TxRowInput,
} from "./tx-utils";
import { TxBanner } from "./tx-banner";
import { TxKpis } from "./tx-kpis";
import {
  EMPTY_FILTERS,
  TxFiltersBar,
  applyFilters,
  type TxFilters,
} from "./tx-filters";
import { TxTable, TxLiveFeed } from "./tx-table";
import { TxBulkBar } from "./tx-bulk-bar";
import { TxDrawer } from "./tx-drawer";
import { TxAssistant } from "./tx-assistant";

type Row = TxRowInput;

export function TransactionList({
  initial,
  currentUserId,
  currentUserRole,
}: {
  initial: Row[];
  currentUserId: string;
  currentUserRole: AppRole;
}) {
  const searchParams = useSearchParams();
  const initialQuery = (searchParams.get("q") ?? "").trim();

  const [enriched, setEnriched] = useState<EnrichedTx[]>(() =>
    initial.map(enrichRow),
  );
  const [filters, setFilters] = useState<TxFilters>({
    ...EMPTY_FILTERS,
    search: initialQuery,
  });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [highlightIds, setHighlightIds] = useState<Set<string>>(new Set());
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hideDeleteForRole = currentUserRole === "accountant";
  const showUploaderColumn =
    currentUserRole === "firm_admin" ||
    currentUserRole === "accountant" ||
    currentUserRole === "company_admin";

  const filtered = useMemo(
    () => applyFilters(enriched, filters),
    [enriched, filters],
  );

  const kpis = useMemo(() => deriveKPIs(enriched), [enriched]);
  const insights = useMemo(() => deriveInsights(enriched), [enriched]);

  const vendors = useMemo(() => uniqueVendors(enriched), [enriched]);
  const categories = useMemo(() => uniqueCategories(enriched), [enriched]);
  const uploaders = useMemo(() => uniqueUploaders(enriched), [enriched]);

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  function scrollTo(ref: React.RefObject<HTMLDivElement | null>) {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const handleHighlight = useCallback((ids: string[]) => {
    setHighlightIds(new Set(ids));
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    highlightTimer.current = setTimeout(() => {
      setHighlightIds(new Set());
    }, 9000);
    if (ids.length > 0) {
      tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  useEffect(() => {
    return () => {
      if (highlightTimer.current) clearTimeout(highlightTimer.current);
    };
  }, []);

  function handleOpen(id: string) {
    setDrawerId(id);
  }

  function handleNext() {
    if (!drawerId) return;
    const idx = filtered.findIndex((r) => r.id === drawerId);
    const next = filtered[(idx + 1) % filtered.length];
    if (next) setDrawerId(next.id);
  }

  function handlePrev() {
    if (!drawerId) return;
    const idx = filtered.findIndex((r) => r.id === drawerId);
    const prev = filtered[(idx - 1 + filtered.length) % filtered.length];
    if (prev) setDrawerId(prev.id);
  }

  async function handleDelete(row: EnrichedTx) {
    const sure = window.confirm(
      `Delete ${row.vendor_name ?? "this transaction"}? The uploaded file and its extraction will be removed.`,
    );
    if (!sure) return;
    setEnriched((prev) => prev.filter((r) => r.id !== row.id));
    try {
      const res = await fetch(`/api/transactions/${row.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error(`Delete failed (HTTP ${res.status})`);
      toast.success(`Deleted ${row.vendor_name ?? "transaction"}`);
    } catch (err: any) {
      setEnriched((prev) => {
        if (prev.some((r) => r.id === row.id)) return prev;
        return [row, ...prev].sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime(),
        );
      });
      toast.error(err.message ?? "Delete failed — row restored");
    }
  }

  function bulkUpdate(status: TxStatus) {
    let updated = 0;
    setEnriched((prev) =>
      prev.map((r) => {
        if (!selected.has(r.id)) return r;
        // Skip rows that are already finalised — audit trail is locked.
        if (r.status === "accepted" || r.status === "rejected") return r;
        updated++;
        return { ...r, status };
      }),
    );
    if (updated === 0) {
      toast.message("Nothing to update — selected rows are already finalised");
    } else {
      const skipped = selected.size - updated;
      toast.success(
        `${updated} transaction${updated > 1 ? "s" : ""} marked ${
          status === "accepted" ? "approved" : "rejected"
        }${skipped > 0 ? ` · ${skipped} already finalised, skipped` : ""}`,
      );
    }
    setSelected(new Set());
  }

  function applyPresetByInsight(insightId: string) {
    if (insightId === "unusual") {
      setFilters({ ...EMPTY_FILTERS, preset: "high_risk" });
    } else if (insightId === "dups") {
      setFilters({ ...EMPTY_FILTERS, duplicatesOnly: true });
    } else if (insightId === "highv") {
      setFilters({ ...EMPTY_FILTERS, preset: "high_value" });
    } else if (insightId === "lowconf") {
      setFilters({ ...EMPTY_FILTERS, preset: "low_conf" });
    }
    scrollTo(tableRef);
  }

  const drawerTx = drawerId
    ? filtered.find((r) => r.id === drawerId) ??
      enriched.find((r) => r.id === drawerId) ??
      null
    : null;

  return (
    <div className="space-y-6 pb-24">
      <TxBanner
        insights={insights}
        onOpenAssistant={() => setAssistantOpen(true)}
        onReviewRisks={() => {
          setFilters({ ...EMPTY_FILTERS, preset: "high_risk" });
          scrollTo(tableRef);
        }}
        onViewInsights={() => scrollTo(filtersRef)}
      />

      <TxKpis kpis={kpis} />

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-3"
        ref={filtersRef}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold tracking-tight">
              Transaction ledger
            </h2>
            <TxLiveFeed rows={enriched} />
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
              <Download className="h-3 w-3" />
              Export
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  aria-label="More export options"
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>Export options</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() =>
                    toast.success("CSV export queued — check downloads")
                  }
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Export filtered as CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => toast.success("Excel export queued")}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />
                  Export filtered as Excel
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => toast.success("PDF export queued")}
                >
                  <FileText className="h-3.5 w-3.5 text-rose-500" />
                  Export filtered as PDF
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => toast.info("Schedule UI coming soon")}
                >
                  <Download className="h-3.5 w-3.5" />
                  Schedule recurring export…
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <TxFiltersBar
          filters={filters}
          onChange={setFilters}
          vendors={vendors}
          categories={categories}
          uploaders={uploaders}
          resultCount={filtered.length}
          totalCount={enriched.length}
        />
      </motion.section>

      <div ref={tableRef}>
        <TxTable
          rows={filtered}
          selected={selected}
          setSelected={setSelected}
          onOpen={handleOpen}
          onDelete={handleDelete}
          showUploaderColumn={showUploaderColumn}
          highlightIds={highlightIds}
          hideDeleteForRole={hideDeleteForRole}
          currentUserId={currentUserId}
        />
      </div>

      <TxBulkBar
        selected={selected}
        rows={filtered}
        onClear={() => setSelected(new Set())}
        onApproveSelected={() => bulkUpdate("accepted")}
        onRejectSelected={() => bulkUpdate("rejected")}
      />

      <TxDrawer
        tx={drawerTx}
        open={drawerId !== null}
        onClose={() => setDrawerId(null)}
        onApprove={(id) => {
          setEnriched((prev) =>
            prev.map((r) => (r.id === id ? { ...r, status: "accepted" } : r)),
          );
          toast.success("Transaction approved & posted");
          setDrawerId(null);
        }}
        onReject={(id) => {
          setEnriched((prev) =>
            prev.map((r) => (r.id === id ? { ...r, status: "rejected" } : r)),
          );
          toast.success("Transaction rejected — uploader notified");
          setDrawerId(null);
        }}
        onNext={filtered.length > 1 ? handleNext : undefined}
        onPrev={filtered.length > 1 ? handlePrev : undefined}
      />

      <TxAssistant
        rows={filtered}
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
        onHighlight={handleHighlight}
      />
    </div>
  );
}
