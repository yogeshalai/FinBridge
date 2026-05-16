"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  ChevronDown,
  Filter,
  Save,
  Search,
  Sliders,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { PRESETS, type EnrichedTx } from "./tx-utils";

export interface TxFilters {
  search: string;
  statuses: string[];
  vendors: string[];
  categories: string[];
  uploaders: string[];
  amountMin: number | null;
  amountMax: number | null;
  confidenceMin: number;
  dateRange: "all" | "today" | "7d" | "30d" | "90d" | "ytd";
  duplicatesOnly: boolean;
  fraudOnly: boolean;
  preset: string | null;
}

export const EMPTY_FILTERS: TxFilters = {
  search: "",
  statuses: [],
  vendors: [],
  categories: [],
  uploaders: [],
  amountMin: null,
  amountMax: null,
  confidenceMin: 0,
  dateRange: "all",
  duplicatesOnly: false,
  fraudOnly: false,
  preset: null,
};

const STATUS_OPTIONS = [
  { id: "uploaded", label: "Uploaded" },
  { id: "ai_processed", label: "AI Processed" },
  { id: "under_review", label: "Under Review" },
  { id: "accepted", label: "Accepted" },
  { id: "rejected", label: "Rejected" },
];

const DATE_OPTIONS: { id: TxFilters["dateRange"]; label: string }[] = [
  { id: "all", label: "All time" },
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
  { id: "ytd", label: "Year to date" },
];

function activeFilterCount(f: TxFilters): number {
  let n = 0;
  if (f.search.trim()) n++;
  if (f.statuses.length) n++;
  if (f.vendors.length) n++;
  if (f.categories.length) n++;
  if (f.uploaders.length) n++;
  if (f.amountMin !== null || f.amountMax !== null) n++;
  if (f.confidenceMin > 0) n++;
  if (f.dateRange !== "all") n++;
  if (f.duplicatesOnly) n++;
  if (f.fraudOnly) n++;
  if (f.preset) n++;
  return n;
}

export function applyFilters(rows: EnrichedTx[], f: TxFilters): EnrichedTx[] {
  const q = f.search.trim().toLowerCase();
  const now = new Date();
  const cutoff: Record<string, number | null> = {
    all: null,
    today: now.setHours(0, 0, 0, 0),
    "7d": Date.now() - 7 * 86400000,
    "30d": Date.now() - 30 * 86400000,
    "90d": Date.now() - 90 * 86400000,
    ytd: new Date(new Date().getFullYear(), 0, 1).getTime(),
  };
  const after = cutoff[f.dateRange];
  const preset = f.preset ? PRESETS.find((p) => p.id === f.preset) : null;

  return rows.filter((r) => {
    if (q) {
      const hay = [
        r.vendor_name,
        r.invoice_number,
        r.type,
        r.category,
        r.status,
        r.uploader_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (f.statuses.length && !f.statuses.includes(r.status)) return false;
    if (f.vendors.length && (!r.vendor_name || !f.vendors.includes(r.vendor_name)))
      return false;
    if (
      f.categories.length &&
      (!r.category || !f.categories.includes(r.category))
    )
      return false;
    if (
      f.uploaders.length &&
      (!r.uploader_name || !f.uploaders.includes(r.uploader_name))
    )
      return false;
    const amt = Number(r.total_amount ?? 0);
    if (f.amountMin !== null && amt < f.amountMin) return false;
    if (f.amountMax !== null && amt > f.amountMax) return false;
    if (f.confidenceMin > 0 && r.ai_confidence < f.confidenceMin) return false;
    if (after !== null) {
      const t = new Date(r.created_at).getTime();
      if (t < after) return false;
    }
    if (f.duplicatesOnly && !r.flags.includes("duplicate")) return false;
    if (f.fraudOnly && !r.flags.includes("fraud")) return false;
    if (preset && !preset.apply(r)) return false;
    return true;
  });
}

function MultiSelect({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: string; label: string }[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-8 gap-1.5 text-xs",
            value.length > 0 &&
              "border-primary/40 bg-primary/5 text-foreground",
          )}
        >
          <Filter className="h-3 w-3" />
          {label}
          {value.length > 0 && (
            <span className="ml-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {value.length}
            </span>
          )}
          <ChevronDown className="h-3 w-3 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56 max-h-72 overflow-y-auto">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>{label}</span>
          {value.length > 0 && (
            <button
              onClick={() => onChange([])}
              className="text-[10px] text-primary hover:underline"
            >
              Clear
            </button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {options.length === 0 ? (
          <div className="px-2 py-2 text-xs text-muted-foreground">No options</div>
        ) : (
          options.map((opt) => {
            const on = value.includes(opt.id);
            return (
              <DropdownMenuItem
                key={opt.id}
                onSelect={(e) => {
                  e.preventDefault();
                  onChange(
                    on ? value.filter((v) => v !== opt.id) : [...value, opt.id],
                  );
                }}
                className="cursor-pointer"
              >
                <span
                  className={cn(
                    "grid h-3.5 w-3.5 place-items-center rounded border",
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border",
                  )}
                >
                  {on && (
                    <svg
                      width="9"
                      height="9"
                      viewBox="0 0 9 9"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <polyline points="1 5 3.5 7.5 8 1" />
                    </svg>
                  )}
                </span>
                <span className="truncate text-xs">{opt.label}</span>
              </DropdownMenuItem>
            );
          })
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TxFiltersBar({
  filters,
  onChange,
  vendors,
  categories,
  uploaders,
  resultCount,
  totalCount,
}: {
  filters: TxFilters;
  onChange: (f: TxFilters) => void;
  vendors: string[];
  categories: string[];
  uploaders: string[];
  resultCount: number;
  totalCount: number;
}) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [savedFilters, setSavedFilters] = useState<
    { id: string; name: string; filters: TxFilters }[]
  >([
    {
      id: "default-1",
      name: "My Review Queue",
      filters: {
        ...EMPTY_FILTERS,
        statuses: ["under_review", "ai_processed"],
      },
    },
    {
      id: "default-2",
      name: "Above ₹1L This Month",
      filters: {
        ...EMPTY_FILTERS,
        amountMin: 100000,
        dateRange: "30d",
      },
    },
  ]);
  const [draftName, setDraftName] = useState("");

  const count = activeFilterCount(filters);

  function update<K extends keyof TxFilters>(k: K, v: TxFilters[K]) {
    onChange({ ...filters, [k]: v });
  }

  const vendorOpts = useMemo(
    () => vendors.map((v) => ({ id: v, label: v })),
    [vendors],
  );
  const catOpts = useMemo(
    () => categories.map((c) => ({ id: c, label: c })),
    [categories],
  );
  const upOpts = useMemo(
    () => uploaders.map((u) => ({ id: u, label: u })),
    [uploaders],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Quick presets
        </span>
        <div className="flex flex-1 flex-wrap gap-1.5">
          {PRESETS.map((p) => {
            const on = filters.preset === p.id;
            return (
              <motion.button
                key={p.id}
                onClick={() => update("preset", on ? null : p.id)}
                whileTap={{ scale: 0.96 }}
                className={cn(
                  "group inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all",
                  on
                    ? "border-primary/60 bg-primary/10 text-foreground shadow-sm"
                    : "border-border/60 bg-background/60 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
                title={p.description}
              >
                <span>{p.emoji}</span>
                {p.label}
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/60 bg-card/60 p-2 backdrop-blur-xl">
        <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-border/50 bg-background/80 px-2.5 py-1.5">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={filters.search}
            onChange={(e) => update("search", e.target.value)}
            placeholder="Search vendor, invoice, category…"
            className="h-6 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
          />
          {filters.search && (
            <button
              onClick={() => update("search", "")}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <MultiSelect
          label="Status"
          options={STATUS_OPTIONS}
          value={filters.statuses}
          onChange={(v) => update("statuses", v)}
        />
        <MultiSelect
          label="Vendor"
          options={vendorOpts}
          value={filters.vendors}
          onChange={(v) => update("vendors", v)}
        />
        <MultiSelect
          label="Category"
          options={catOpts}
          value={filters.categories}
          onChange={(v) => update("categories", v)}
        />
        <MultiSelect
          label="Uploaded by"
          options={upOpts}
          value={filters.uploaders}
          onChange={(v) => update("uploaders", v)}
        />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "h-8 gap-1.5 text-xs",
                filters.dateRange !== "all" &&
                  "border-primary/40 bg-primary/5",
              )}
            >
              {DATE_OPTIONS.find((d) => d.id === filters.dateRange)?.label}
              <ChevronDown className="h-3 w-3 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {DATE_OPTIONS.map((d) => (
              <DropdownMenuItem
                key={d.id}
                onSelect={() => update("dateRange", d.id)}
                className="text-xs"
              >
                {d.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setAdvancedOpen(true)}
          className="h-8 gap-1.5 text-xs"
        >
          <Sliders className="h-3 w-3" />
          Advanced
          {(filters.amountMin !== null ||
            filters.amountMax !== null ||
            filters.confidenceMin > 0) && (
            <span className="ml-1 h-1.5 w-1.5 rounded-full bg-primary" />
          )}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs">
              <Bookmark className="h-3 w-3" />
              Saved
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel>Saved filter sets</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {savedFilters.map((s) => (
              <DropdownMenuItem
                key={s.id}
                onSelect={() => onChange(s.filters)}
                className="cursor-pointer text-xs"
              >
                <Bookmark className="h-3 w-3 text-primary" />
                {s.name}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault();
                setSaveOpen(true);
              }}
              className="cursor-pointer text-xs"
            >
              <Save className="h-3 w-3" />
              Save current as…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {count > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange(EMPTY_FILTERS)}
            className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <X className="h-3 w-3" />
            Clear all ({count})
          </Button>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>
          Showing{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {resultCount.toLocaleString()}
          </span>{" "}
          of{" "}
          <span className="tabular-nums">{totalCount.toLocaleString()}</span>{" "}
          transactions
        </span>
        <AnimatePresence>
          {count > 0 && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="inline-flex items-center gap-1"
            >
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
              {count} filter{count > 1 ? "s" : ""} active
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <Dialog open={advancedOpen} onOpenChange={setAdvancedOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-primary" />
              Advanced filters
            </DialogTitle>
            <DialogDescription className="text-xs">
              Fine-tune by amount and AI confidence.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground">
                Amount range (₹)
              </label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <Input
                  type="number"
                  placeholder="Min"
                  value={filters.amountMin ?? ""}
                  onChange={(e) =>
                    update(
                      "amountMin",
                      e.target.value === "" ? null : Number(e.target.value),
                    )
                  }
                />
                <Input
                  type="number"
                  placeholder="Max"
                  value={filters.amountMax ?? ""}
                  onChange={(e) =>
                    update(
                      "amountMax",
                      e.target.value === "" ? null : Number(e.target.value),
                    )
                  }
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-muted-foreground">
                  Min AI confidence
                </label>
                <span className="text-xs tabular-nums">
                  {filters.confidenceMin}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={filters.confidenceMin}
                onChange={(e) => update("confidenceMin", Number(e.target.value))}
                className="mt-2 w-full accent-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 rounded-md border bg-muted/30 p-2 text-xs">
                <input
                  type="checkbox"
                  checked={filters.duplicatesOnly}
                  onChange={(e) => update("duplicatesOnly", e.target.checked)}
                  className="accent-primary"
                />
                Duplicates only
              </label>
              <label className="flex items-center gap-2 rounded-md border bg-muted/30 p-2 text-xs">
                <input
                  type="checkbox"
                  checked={filters.fraudOnly}
                  onChange={(e) => update("fraudOnly", e.target.checked)}
                  className="accent-primary"
                />
                Fraud only
              </label>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                onChange({
                  ...filters,
                  amountMin: null,
                  amountMax: null,
                  confidenceMin: 0,
                  duplicatesOnly: false,
                  fraudOnly: false,
                })
              }
            >
              Reset
            </Button>
            <Button size="sm" onClick={() => setAdvancedOpen(false)}>
              Apply
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Save filter set</DialogTitle>
            <DialogDescription className="text-xs">
              Give this view a name. You'll find it later under Saved.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="e.g. Travel over ₹50K"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setSaveOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="gradient"
              disabled={!draftName.trim()}
              onClick={() => {
                setSavedFilters((sf) => [
                  ...sf,
                  {
                    id: `${Date.now()}`,
                    name: draftName.trim(),
                    filters,
                  },
                ]);
                setDraftName("");
                setSaveOpen(false);
              }}
            >
              <Save className="h-3 w-3" />
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
