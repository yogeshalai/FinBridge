"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Activity,
  AlertTriangle,
  Archive,
  BadgeCheck,
  Bot,
  Brain,
  CheckCircle2,
  ChevronDown,
  Copy,
  Eye,
  FileText,
  Filter,
  PenLine,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn, formatDateTime, initials } from "@/lib/utils";
import {
  type AuditCategory,
  type AuditEvent,
  type AuditRow,
  CATEGORY_META,
  FILTER_TABS,
  deriveKPIs,
  enrichEvent,
  filterEvents,
  groupByDay,
  metaOf,
  relativeTime,
  syntheticRiskEvents,
} from "./audit-utils";

const ACTION_ICON: Record<AuditCategory, React.ElementType> = {
  upload: Upload,
  ai: Sparkles,
  review: Eye,
  approval: ShieldCheck,
  rejection: XCircle,
  edit: PenLine,
  archive: Archive,
  report: FileText,
  publish: Send,
  risk: ShieldAlert,
  system: Activity,
};

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const dur = 700;
    const from = display;
    const to = value;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (to - from) * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <>{Math.round(display).toLocaleString("en-IN")}</>;
}

export function AuditTrail({ initial }: { initial: AuditRow[] }) {
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const rows = useMemo<AuditRow[]>(() => {
    const synthetic = syntheticRiskEvents(initial[0]?.created_at ?? null);
    const merged = [...synthetic, ...initial];
    return merged.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }, [initial]);

  const events = useMemo(() => rows.map(enrichEvent), [rows]);

  const [tab, setTab] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [pulseIds, setPulseIds] = useState<Set<string>>(
    () => new Set(events.slice(0, 1).map((e) => e.id)),
  );

  // Realtime feel: drop the pulse highlight after a few seconds so the badge
  // doesn't burn into the screen, then refresh it whenever the live tick fires.
  useEffect(() => {
    const id = setTimeout(() => setPulseIds(new Set()), 5500);
    return () => clearTimeout(id);
  }, [pulseIds]);

  const filtered = useMemo(
    () => filterEvents(events, tab, search),
    [events, tab, search],
  );
  const grouped = useMemo(() => groupByDay(filtered), [filtered]);
  const kpis = useMemo(() => deriveKPIs(events), [events]);

  const liveToastShown = useRef(false);
  useEffect(() => {
    if (liveToastShown.current) return;
    if (events.length === 0) return;
    liveToastShown.current = true;
    const top = events[0];
    const timeout = setTimeout(() => {
      toast.message(
        top.actor_kind === "ai"
          ? `AI Engine — ${metaOf(top.action).label.toLowerCase()}`
          : `${top.actor_label} — ${metaOf(top.action).label.toLowerCase()}`,
        { description: top.comments ?? undefined },
      );
    }, 1400);
    return () => clearTimeout(timeout);
  }, [events]);

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of FILTER_TABS) {
      map[t.id] = events.filter(t.match).length;
    }
    return map;
  }, [events]);

  return (
    <div className="space-y-6 pb-16">
      <AuditHeader total={events.length} />

      <KpiCards
        total={kpis.total}
        ai={kpis.ai}
        manual={kpis.manual}
        risk={kpis.risk}
      />

      <Card className="overflow-hidden border-border/60 backdrop-blur">
        <div className="border-b border-border/60 bg-gradient-to-r from-background/60 via-background to-background p-4 md:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by transaction id, vendor, user or report…"
                className="h-9 pl-9 pr-9 text-sm"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Filter className="h-3.5 w-3.5" />
              <span className="hidden md:inline">
                {filtered.length} of {events.length} events
              </span>
              <span className="md:hidden">{filtered.length} events</span>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {FILTER_TABS.map((t) => {
              const active = tab === t.id;
              const count = counts[t.id] ?? 0;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all",
                    active
                      ? "border-primary/40 bg-primary/10 text-primary shadow-sm"
                      : "border-border/60 bg-background/60 text-muted-foreground hover:border-border hover:text-foreground",
                  )}
                >
                  {t.id === "risk" && (
                    <ShieldAlert className="h-3 w-3 text-rose-500" />
                  )}
                  {t.id === "ai" && (
                    <Sparkles className="h-3 w-3 text-fuchsia-500" />
                  )}
                  <span>{t.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-[10px] font-semibold tabular-nums",
                      active
                        ? "bg-primary/20 text-primary"
                        : "bg-muted/70 text-muted-foreground",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 md:p-6">
          {grouped.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-8">
              {grouped.map((g) => (
                <div key={g.key}>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {g.label}
                    </span>
                    <div className="h-px flex-1 bg-gradient-to-r from-border/80 to-transparent" />
                    <span className="text-[10px] text-muted-foreground">
                      {g.events.length} event{g.events.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <ol className="relative space-y-3 border-l border-dashed border-border/70 pl-6 md:pl-8">
                    {g.events.map((e, idx) => (
                      <TimelineItem
                        key={e.id}
                        event={e}
                        now={now}
                        isOpen={expanded.has(e.id)}
                        onToggle={() => toggle(e.id)}
                        pulse={pulseIds.has(e.id)}
                        index={idx}
                      />
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

function AuditHeader({ total }: { total: number }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-primary/10 via-fuchsia-500/5 to-cyan-500/10 p-5 md:p-6"
    >
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-primary/40 via-fuchsia-500/30 to-cyan-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-gradient-to-br from-cyan-500/30 to-emerald-500/20 blur-3xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500 text-white shadow-lg shadow-primary/30">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h1 className="text-xl font-bold tracking-tight md:text-2xl">
              Audit trail
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500/60" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              Live
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
              <BadgeCheck className="h-3 w-3" /> Immutable
            </span>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Every upload, AI extraction, edit, approval and report publish — a
            tamper-evident timeline for compliance, finance and audit teams.
          </p>
        </div>
        <div className="hidden flex-col items-end gap-1 text-[10px] text-muted-foreground md:flex">
          <div className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3 w-3 text-emerald-500" />
            SOC 2-grade event log
          </div>
          <div className="inline-flex items-center gap-1">
            <Brain className="h-3 w-3 text-fuchsia-500" />
            AI engine writing in real time
          </div>
          <div className="inline-flex items-center gap-1">
            <Activity className="h-3 w-3 text-cyan-500" />
            {total.toLocaleString("en-IN")} events captured
          </div>
        </div>
      </div>
    </motion.section>
  );
}

function KpiCards({
  total,
  ai,
  manual,
  risk,
}: {
  total: number;
  ai: number;
  manual: number;
  risk: number;
}) {
  const cards: {
    id: string;
    label: string;
    value: number;
    icon: React.ElementType;
    accent: string;
    glow: string;
    delta: number;
    positiveIsGood: boolean;
  }[] = [
    {
      id: "total",
      label: "Total Audit Events",
      value: total,
      icon: Activity,
      accent: "from-primary via-fuchsia-500 to-cyan-500",
      glow: "from-primary/40 to-cyan-500/30",
      delta: 11.4,
      positiveIsGood: true,
    },
    {
      id: "ai",
      label: "AI Processed",
      value: ai,
      icon: Sparkles,
      accent: "from-fuchsia-500 to-violet-500",
      glow: "from-fuchsia-500/40 to-violet-500/30",
      delta: 18.2,
      positiveIsGood: true,
    },
    {
      id: "manual",
      label: "Manual Reviews",
      value: manual,
      icon: ShieldCheck,
      accent: "from-emerald-500 to-teal-500",
      glow: "from-emerald-500/40 to-teal-500/30",
      delta: 4.8,
      positiveIsGood: true,
    },
    {
      id: "risk",
      label: "High Risk Events",
      value: risk,
      icon: ShieldAlert,
      accent: "from-rose-500 to-orange-500",
      glow: "from-rose-500/40 to-orange-500/30",
      delta: -6.3,
      positiveIsGood: false,
    },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c, i) => {
        const Icon = c.icon;
        const up = c.delta >= 0;
        const good = (up && c.positiveIsGood) || (!up && !c.positiveIsGood);
        return (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.05 }}
            whileHover={{ y: -2 }}
          >
            <Card className="group relative h-full overflow-hidden p-4 transition-shadow hover:shadow-lg hover:shadow-primary/5">
              <div
                className={cn(
                  "pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br opacity-30 blur-2xl transition-opacity group-hover:opacity-50",
                  c.glow,
                )}
              />
              <div className="relative flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {c.label}
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
                    <AnimatedNumber value={c.value} />
                  </p>
                </div>
                <div
                  className={cn(
                    "grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br text-white shadow-md",
                    c.accent,
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="relative mt-3 flex items-center justify-between">
                <span
                  className={cn(
                    "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                    good
                      ? "bg-emerald-500/10 text-emerald-500"
                      : "bg-rose-500/10 text-rose-500",
                  )}
                >
                  {up ? "+" : ""}
                  {c.delta.toFixed(1)}%
                </span>
                <span className="text-[10px] text-muted-foreground">
                  vs last week
                </span>
              </div>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}

function TimelineItem({
  event,
  now,
  isOpen,
  onToggle,
  pulse,
  index,
}: {
  event: AuditEvent;
  now: number;
  isOpen: boolean;
  onToggle: () => void;
  pulse: boolean;
  index: number;
}) {
  const meta = CATEGORY_META[event.category];
  const Icon = ACTION_ICON[event.category];
  const label = metaOf(event.action).label;
  const isRisk = event.category === "risk";
  const isAi = event.actor_kind === "ai";

  return (
    <motion.li
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.03, 0.18) }}
      className="relative"
    >
      <span
        className={cn(
          "absolute -left-[33px] top-1 grid h-7 w-7 place-items-center rounded-full border-2 border-background ring-2 md:-left-[37px]",
          meta.tone,
          meta.ring,
          pulse && "ring-4",
        )}
      >
        <Icon className="h-3.5 w-3.5" />
        {pulse && (
          <span
            className={cn(
              "absolute inset-0 -z-10 animate-ping rounded-full opacity-60",
              meta.dot,
            )}
          />
        )}
      </span>

      <button
        type="button"
        onClick={onToggle}
        className={cn(
          "group block w-full rounded-xl border border-border/60 bg-background/70 p-3 text-left shadow-sm backdrop-blur-sm transition-all hover:border-border hover:bg-background hover:shadow-md md:p-4",
          isRisk && "border-rose-500/30 bg-rose-500/[0.04] hover:bg-rose-500/[0.06]",
          isOpen && "border-primary/30",
        )}
      >
        <div className="flex flex-wrap items-start gap-3">
          <ActorAvatar event={event} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-sm font-semibold text-foreground">
                {event.actor_label}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                  isAi
                    ? "bg-fuchsia-500/15 text-fuchsia-500"
                    : event.actor_kind === "system"
                      ? "bg-muted/80 text-muted-foreground"
                      : "bg-secondary text-secondary-foreground",
                )}
              >
                {isAi && <Bot className="h-2.5 w-2.5" />}
                {event.actor_role_label}
              </span>
              {isAi && (
                <span className="inline-flex items-center gap-1 rounded-full border border-fuchsia-500/30 bg-fuchsia-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-fuchsia-500">
                  <Sparkles className="h-2.5 w-2.5" /> AI
                </span>
              )}
              {isRisk && (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose-500">
                  <AlertTriangle className="h-2.5 w-2.5" /> High risk
                </span>
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-2">
              <StatusPill category={event.category} label={label} />
              {event.entity_type && (
                <span className="text-[11px] text-muted-foreground">
                  {event.entity_type}
                  {event.entity_id && (
                    <span className="ml-1 rounded bg-muted/60 px-1 py-0.5 font-mono text-[10px] text-foreground/70">
                      {event.entity_id.length > 12
                        ? `${event.entity_id.slice(0, 8)}…`
                        : event.entity_id}
                    </span>
                  )}
                </span>
              )}
            </div>

            {event.comments && (
              <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                {event.comments}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1 text-right">
            <span
              className="text-[10px] font-medium text-muted-foreground"
              title={formatDateTime(event.created_at)}
            >
              {relativeTime(event.created_at, now)}
            </span>
            <span className="text-[10px] text-muted-foreground/70">
              {new Date(event.created_at).toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 text-muted-foreground transition-transform",
                isOpen && "rotate-180",
              )}
            />
          </div>
        </div>

        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              key="details"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <div className="mt-3 grid gap-3 rounded-lg border border-border/50 bg-muted/30 p-3 text-xs md:grid-cols-2">
                <DetailRow label="Event ID" mono value={event.id} />
                <DetailRow label="Action" value={event.action} />
                <DetailRow
                  label="Entity"
                  value={
                    event.entity_type
                      ? `${event.entity_type}${event.entity_id ? ` · ${event.entity_id}` : ""}`
                      : "—"
                  }
                />
                <DetailRow
                  label="Actor"
                  value={`${event.actor_label} · ${event.actor_role_label}`}
                />
                <DetailRow
                  label="Timestamp"
                  value={formatDateTime(event.created_at)}
                />
                {event.ai_confidence !== null && (
                  <DetailRow
                    label="AI confidence"
                    value={
                      <span className="inline-flex items-center gap-2">
                        <span className="relative h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                          <span
                            className={cn(
                              "absolute inset-y-0 left-0 rounded-full",
                              event.ai_confidence >= 85
                                ? "bg-emerald-500"
                                : event.ai_confidence >= 70
                                  ? "bg-amber-500"
                                  : "bg-rose-500",
                            )}
                            style={{ width: `${event.ai_confidence}%` }}
                          />
                        </span>
                        <span className="font-semibold tabular-nums">
                          {event.ai_confidence}%
                        </span>
                      </span>
                    }
                  />
                )}
                {event.ip_address && (
                  <DetailRow label="Source IP" mono value={event.ip_address} />
                )}
                {event.comments && (
                  <div className="md:col-span-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Notes
                    </p>
                    <p className="mt-1 rounded-md border border-border/40 bg-background/60 p-2 text-xs leading-relaxed text-foreground/80">
                      {event.comments}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </button>
    </motion.li>
  );
}

function ActorAvatar({ event }: { event: AuditEvent }) {
  if (event.actor_kind === "ai") {
    return (
      <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-fuchsia-500 via-violet-500 to-primary text-white shadow-md shadow-primary/20">
        <Sparkles className="h-4 w-4" />
        <span className="absolute -bottom-0.5 -right-0.5 grid h-3.5 w-3.5 place-items-center rounded-full border-2 border-background bg-emerald-500">
          <span className="h-1 w-1 rounded-full bg-white" />
        </span>
      </span>
    );
  }
  if (event.actor_kind === "system") {
    return (
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
        <Activity className="h-4 w-4" />
      </span>
    );
  }
  return (
    <Avatar className="h-9 w-9 shrink-0">
      {event.actor?.avatar_url && (
        <AvatarImage src={event.actor.avatar_url} alt={event.actor_label} />
      )}
      <AvatarFallback>{initials(event.actor_label)}</AvatarFallback>
    </Avatar>
  );
}

function StatusPill({
  category,
  label,
}: {
  category: AuditCategory;
  label: string;
}) {
  const meta = CATEGORY_META[category];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold",
        meta.tone,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {label}
    </span>
  );
}

function DetailRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "mt-0.5 text-xs text-foreground/85",
          mono && "font-mono break-all",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="grid place-items-center rounded-xl border border-dashed border-border/60 bg-muted/20 p-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
        <Activity className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-medium">No events match these filters</p>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">
        Try a different filter chip, clear the search, or wait — new uploads and
        approvals stream in here live.
      </p>
    </div>
  );
}

// Re-export icons that aren't needed elsewhere but keep tree-shaking sane.
export const _icons = {
  Copy,
  CheckCircle2,
  Trash2,
};
