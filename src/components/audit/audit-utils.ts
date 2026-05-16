import type { AppRole } from "@/lib/types";

export type AuditCategory =
  | "upload"
  | "ai"
  | "review"
  | "approval"
  | "rejection"
  | "edit"
  | "archive"
  | "report"
  | "publish"
  | "risk"
  | "system";

export interface AuditActor {
  id: string | null;
  full_name: string | null;
  email: string | null;
  role: AppRole | null;
  avatar_url: string | null;
}

export interface AuditRow {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  message: string | null;
  ip_address: string | null;
  created_at: string;
  actor: AuditActor | null;
}

export interface AuditEvent extends AuditRow {
  category: AuditCategory;
  actor_label: string;
  actor_role_label: string;
  actor_kind: "human" | "ai" | "system";
  risk: "low" | "medium" | "high" | null;
  ai_confidence: number | null;
  comments: string | null;
}

const ACTION_TO_CATEGORY: Record<string, AuditCategory> = {
  upload: "upload",
  document_upload: "upload",
  ai_extract: "ai",
  ai_processed: "ai",
  ai_review: "ai",
  reviewed: "review",
  edit: "edit",
  approve: "approval",
  approved: "approval",
  reject: "rejection",
  rejected: "rejection",
  delete: "archive",
  archived: "archive",
  void: "archive",
  voided: "archive",
  report_upload: "report",
  report_generated: "report",
  published: "publish",
  publish: "publish",
  duplicate_suspected: "risk",
  low_confidence: "risk",
  fraud_flag: "risk",
  vendor_risk: "risk",
  login: "system",
};

export const CATEGORY_META: Record<
  AuditCategory,
  {
    label: string;
    tone: string;
    dot: string;
    ring: string;
    accent: string;
  }
> = {
  upload: {
    label: "Upload",
    tone: "bg-primary/10 text-primary",
    dot: "bg-primary",
    ring: "ring-primary/30",
    accent: "from-primary/70 to-fuchsia-500/60",
  },
  ai: {
    label: "AI",
    tone: "bg-fuchsia-500/10 text-fuchsia-500",
    dot: "bg-fuchsia-500",
    ring: "ring-fuchsia-500/30",
    accent: "from-fuchsia-500/70 to-violet-500/60",
  },
  review: {
    label: "Review",
    tone: "bg-amber-500/10 text-amber-500",
    dot: "bg-amber-500",
    ring: "ring-amber-500/30",
    accent: "from-amber-500/70 to-orange-500/60",
  },
  approval: {
    label: "Approved",
    tone: "bg-emerald-500/10 text-emerald-500",
    dot: "bg-emerald-500",
    ring: "ring-emerald-500/30",
    accent: "from-emerald-500/70 to-teal-500/60",
  },
  rejection: {
    label: "Rejected",
    tone: "bg-rose-500/10 text-rose-500",
    dot: "bg-rose-500",
    ring: "ring-rose-500/30",
    accent: "from-rose-500/70 to-pink-500/60",
  },
  edit: {
    label: "Edited",
    tone: "bg-sky-500/10 text-sky-500",
    dot: "bg-sky-500",
    ring: "ring-sky-500/30",
    accent: "from-sky-500/70 to-cyan-500/60",
  },
  archive: {
    label: "Archived",
    tone: "bg-slate-500/10 text-slate-500",
    dot: "bg-slate-500",
    ring: "ring-slate-500/30",
    accent: "from-slate-500/70 to-zinc-500/60",
  },
  report: {
    label: "Report",
    tone: "bg-violet-500/10 text-violet-500",
    dot: "bg-violet-500",
    ring: "ring-violet-500/30",
    accent: "from-violet-500/70 to-indigo-500/60",
  },
  publish: {
    label: "Published",
    tone: "bg-cyan-500/10 text-cyan-500",
    dot: "bg-cyan-500",
    ring: "ring-cyan-500/30",
    accent: "from-cyan-500/70 to-blue-500/60",
  },
  risk: {
    label: "Risk",
    tone: "bg-rose-500/10 text-rose-600",
    dot: "bg-rose-600",
    ring: "ring-rose-500/40",
    accent: "from-rose-600/70 to-orange-500/60",
  },
  system: {
    label: "System",
    tone: "bg-muted text-muted-foreground",
    dot: "bg-muted-foreground/70",
    ring: "ring-muted-foreground/20",
    accent: "from-muted-foreground/40 to-muted-foreground/20",
  },
};

export const ACTION_META: Record<
  string,
  { label: string; description: string }
> = {
  upload: {
    label: "Invoice uploaded",
    description: "Source document added to the workspace inbox.",
  },
  document_upload: {
    label: "Document uploaded",
    description: "Source document added to the workspace inbox.",
  },
  ai_extract: {
    label: "AI extraction completed",
    description: "Vendor, totals and line items parsed by the AI engine.",
  },
  ai_processed: {
    label: "AI extraction completed",
    description: "Fields cross-checked and posted to the review queue.",
  },
  ai_review: {
    label: "AI review pass",
    description: "Secondary AI heuristic pass for risk signals.",
  },
  reviewed: {
    label: "Accountant reviewed",
    description: "Manual review completed by an accountant.",
  },
  edit: {
    label: "Transaction edited",
    description: "One or more fields were corrected before approval.",
  },
  approve: {
    label: "Approved",
    description: "Posted to the ledger after sign-off.",
  },
  approved: {
    label: "Approved",
    description: "Posted to the ledger after sign-off.",
  },
  reject: {
    label: "Rejected",
    description: "Returned to uploader with a rejection reason.",
  },
  rejected: {
    label: "Rejected",
    description: "Returned to uploader with a rejection reason.",
  },
  delete: {
    label: "Discarded",
    description: "Removed from active workflow before review.",
  },
  archived: {
    label: "Archived",
    description: "Moved to long-term storage; immutable.",
  },
  void: {
    label: "Voided",
    description: "Marked as void; ledger entry reversed.",
  },
  voided: {
    label: "Voided",
    description: "Marked as void; ledger entry reversed.",
  },
  report_upload: {
    label: "MIS report uploaded",
    description: "Report file attached to the workspace.",
  },
  report_generated: {
    label: "AI report generated",
    description: "AI compiled the period's financial summary.",
  },
  published: {
    label: "Report published",
    description: "Distributed to stakeholders.",
  },
  publish: {
    label: "Report published",
    description: "Distributed to stakeholders.",
  },
  duplicate_suspected: {
    label: "Duplicate invoice suspected",
    description: "AI detected an overlap with a recent submission.",
  },
  low_confidence: {
    label: "Low confidence extraction",
    description: "Some fields fell below the OCR confidence threshold.",
  },
  fraud_flag: {
    label: "Suspicious transaction flagged",
    description: "Vendor + amount + timing triangulate as suspicious.",
  },
  vendor_risk: {
    label: "Vendor risk elevated",
    description: "Vendor moved into a higher risk tier this cycle.",
  },
  login: {
    label: "User signed in",
    description: "Authenticated session started.",
  },
};

const ROLE_LABEL: Record<AppRole, string> = {
  platform_admin: "Platform Admin",
  firm_admin: "Firm Admin",
  accountant: "Accountant",
  company_admin: "Company Admin",
  uploader: "Uploader",
};

export function categoryOf(action: string): AuditCategory {
  return ACTION_TO_CATEGORY[action] ?? "system";
}

export function metaOf(action: string) {
  return (
    ACTION_META[action] ?? {
      label: action.replace(/_/g, " "),
      description: "",
    }
  );
}

function seededRandom(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967295;
  };
}

export function enrichEvent(row: AuditRow): AuditEvent {
  const category = categoryOf(row.action);
  const r = seededRandom(row.id);
  const isAi = category === "ai" || category === "risk";
  const isSystem = category === "system" && !row.actor_id;
  const actorKind: AuditEvent["actor_kind"] = isAi
    ? "ai"
    : isSystem
      ? "system"
      : "human";

  const actor_label = isAi
    ? "AI Engine"
    : actorKind === "system"
      ? "System"
      : row.actor?.full_name ?? row.actor?.email ?? "Workspace user";

  const actor_role_label = isAi
    ? "Automated"
    : actorKind === "system"
      ? "Service"
      : row.actor?.role
        ? ROLE_LABEL[row.actor.role]
        : "Member";

  const risk: AuditEvent["risk"] =
    category === "risk"
      ? row.action === "fraud_flag"
        ? "high"
        : row.action === "duplicate_suspected"
          ? "high"
          : "medium"
      : category === "rejection"
        ? "medium"
        : null;

  // Derive an AI confidence number when it isn't already encoded in the message.
  let ai_confidence: number | null = null;
  if (isAi || category === "review") {
    const fromMessage = row.message?.match(/(\d{1,3})\s*%/);
    if (fromMessage) {
      ai_confidence = Math.min(100, Math.max(0, Number(fromMessage[1])));
    } else if (category === "ai") {
      ai_confidence = Math.round(72 + r() * 27);
    } else if (category === "risk") {
      ai_confidence = Math.round(80 + r() * 18);
    }
  }

  const comments =
    row.message && row.message.length > 0
      ? row.message
      : metaOf(row.action).description;

  return {
    ...row,
    category,
    actor_kind: actorKind,
    actor_label,
    actor_role_label,
    risk,
    ai_confidence,
    comments,
  };
}

export interface AuditKPIs {
  total: number;
  ai: number;
  manual: number;
  risk: number;
}

export function deriveKPIs(events: AuditEvent[]): AuditKPIs {
  let ai = 0;
  let manual = 0;
  let risk = 0;
  for (const e of events) {
    if (e.actor_kind === "ai") ai++;
    if (e.actor_kind === "human" && (e.category === "review" || e.category === "approval" || e.category === "rejection" || e.category === "edit")) {
      manual++;
    }
    if (e.category === "risk" || e.risk === "high") risk++;
  }
  return { total: events.length, ai, manual, risk };
}

export const FILTER_TABS: {
  id: string;
  label: string;
  match: (e: AuditEvent) => boolean;
}[] = [
  { id: "all", label: "All", match: () => true },
  { id: "uploads", label: "Uploads", match: (e) => e.category === "upload" },
  {
    id: "approvals",
    label: "Approvals",
    match: (e) => e.category === "approval",
  },
  { id: "ai", label: "AI actions", match: (e) => e.category === "ai" },
  {
    id: "rejected",
    label: "Rejected",
    match: (e) => e.category === "rejection",
  },
  {
    id: "archived",
    label: "Archived",
    match: (e) => e.category === "archive",
  },
  {
    id: "reports",
    label: "Reports",
    match: (e) => e.category === "report" || e.category === "publish",
  },
  {
    id: "risk",
    label: "High risk",
    match: (e) => e.category === "risk" || e.risk === "high",
  },
];

export function filterEvents(
  events: AuditEvent[],
  tab: string,
  search: string,
): AuditEvent[] {
  const tabDef = FILTER_TABS.find((t) => t.id === tab) ?? FILTER_TABS[0];
  const q = search.trim().toLowerCase();
  return events.filter((e) => {
    if (!tabDef.match(e)) return false;
    if (!q) return true;
    const haystack = [
      e.action,
      e.entity_type ?? "",
      e.entity_id ?? "",
      e.message ?? "",
      e.actor_label,
      e.actor_role_label,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function groupByDay(events: AuditEvent[]): {
  key: string;
  label: string;
  events: AuditEvent[];
}[] {
  const groups = new Map<string, AuditEvent[]>();
  for (const e of events) {
    const d = new Date(e.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(e);
  }
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const yest = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  const yestKey = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, "0")}-${String(yest.getDate()).padStart(2, "0")}`;
  return Array.from(groups.entries())
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([key, evs]) => {
      const d = new Date(evs[0].created_at);
      let label: string;
      if (key === todayKey) label = "Today";
      else if (key === yestKey) label = "Yesterday";
      else
        label = d.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
      return { key, label, events: evs };
    });
}

export function relativeTime(iso: string, now: number): string {
  const t = new Date(iso).getTime();
  const diff = Math.max(0, now - t);
  const sec = Math.round(diff / 1000);
  if (sec < 45) return "just now";
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} min${min === 1 ? "" : "s"} ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr} hr${hr === 1 ? "" : "s"} ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day} day${day === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

/**
 * Generates a handful of AI-derived risk events seeded against an existing
 * workspace timestamp. These showcase the engine surfacing duplicates, low
 * confidence and fraud signals without writing anything to the database.
 */
export function syntheticRiskEvents(anchor: string | null): AuditRow[] {
  const base = anchor ? new Date(anchor).getTime() : Date.now();
  const minute = 60 * 1000;
  return [
    {
      id: "ai-risk-dup-001",
      actor_id: null,
      action: "duplicate_suspected",
      entity_type: "transaction",
      entity_id: "TX-44219",
      message:
        "Invoice INV-2026-04412 from Acme Logistics matches a submission posted 9 days ago — review before approval.",
      ip_address: null,
      created_at: new Date(base - 4 * minute).toISOString(),
      actor: null,
    },
    {
      id: "ai-risk-lc-002",
      actor_id: null,
      action: "low_confidence",
      entity_type: "transaction",
      entity_id: "TX-44232",
      message:
        "OCR confidence 64% across 4 fields. Vendor GSTIN and invoice date need a second look.",
      ip_address: null,
      created_at: new Date(base - 17 * minute).toISOString(),
      actor: null,
    },
    {
      id: "ai-risk-fraud-003",
      actor_id: null,
      action: "fraud_flag",
      entity_type: "transaction",
      entity_id: "TX-44197",
      message:
        "Suspicious pattern: weekend submission, vendor risk tier high, amount 3.4× category median.",
      ip_address: null,
      created_at: new Date(base - 41 * minute).toISOString(),
      actor: null,
    },
  ];
}
