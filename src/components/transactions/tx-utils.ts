import type { TxStatus } from "@/lib/types";

export type RiskFlagKind =
  | "ai_verified"
  | "needs_review"
  | "low_confidence"
  | "duplicate"
  | "fraud"
  | "high_value"
  | "vendor_risk";

export interface TxRowInput {
  id: string;
  vendor_name: string | null;
  invoice_number: string | null;
  invoice_date: string | null;
  total_amount: number | null;
  status: TxStatus;
  type: string;
  category: string | null;
  created_at: string;
  uploaded_by: string | null;
  uploader_name: string | null;
}

export interface EnrichedTx extends TxRowInput {
  ai_confidence: number; // 0–100
  duplicate_score: number; // 0–100
  fraud_score: number; // 0–100
  anomaly_score: number; // 0–100
  flags: RiskFlagKind[];
  vendor_risk: "low" | "medium" | "high";
  upload_source: "email" | "manual" | "drive" | "api" | "whatsapp";
  reasoning: string;
}

/**
 * Deterministic pseudo-random based on a string seed. Stable across renders so
 * the demo data doesn't shuffle around on each navigation.
 */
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

const SOURCES: EnrichedTx["upload_source"][] = [
  "email",
  "manual",
  "drive",
  "api",
  "whatsapp",
];

export function enrichRow(row: TxRowInput): EnrichedTx {
  const r = seededRandom(row.id + (row.vendor_name ?? ""));
  const conf = Math.round(55 + r() * 44); // 55–99
  const dupScore = Math.round(r() * 100);
  const fraudScore = Math.round(r() * 100);
  const anomalyScore = Math.round(r() * 100);
  const amt = Number(row.total_amount ?? 0);
  const isHighValue = amt >= 200000;
  const isDup = dupScore > 78;
  const isFraud = fraudScore > 88;
  const isLowConf = conf < 72;
  const needsReview =
    row.status === "uploaded" ||
    row.status === "ai_processed" ||
    row.status === "under_review";

  const vendorRisk: EnrichedTx["vendor_risk"] =
    fraudScore > 80 ? "high" : fraudScore > 55 ? "medium" : "low";

  const flags: RiskFlagKind[] = [];
  if (isDup) flags.push("duplicate");
  if (isFraud) flags.push("fraud");
  if (isLowConf) flags.push("low_confidence");
  if (vendorRisk === "high") flags.push("vendor_risk");
  if (isHighValue) flags.push("high_value");
  if (needsReview && flags.length === 0) flags.push("needs_review");
  if (!needsReview && flags.length === 0 && conf >= 85)
    flags.push("ai_verified");

  const reasons = [
    `Vendor ${row.vendor_name ?? "unknown"} sits in the ${vendorRisk} risk tier`,
    `Amount is ${amt > 100000 ? "well above" : "near"} this category's median`,
    `Invoice number cadence is ${isDup ? "abnormal — possible duplicate" : "consistent with prior submissions"}`,
    `OCR extraction certainty: ${conf}% across ${Math.round(6 + r() * 10)} fields`,
  ];

  return {
    ...row,
    ai_confidence: conf,
    duplicate_score: dupScore,
    fraud_score: fraudScore,
    anomaly_score: anomalyScore,
    flags,
    vendor_risk: vendorRisk,
    upload_source: SOURCES[Math.floor(r() * SOURCES.length)] ?? "email",
    reasoning: reasons.join(". ") + ".",
  };
}

export const FLAG_META: Record<
  RiskFlagKind,
  {
    label: string;
    short: string;
    tone: "success" | "warning" | "destructive" | "info" | "primary";
    description: string;
    icon: "check" | "alert" | "scan" | "copy" | "shield" | "spark" | "trend";
  }
> = {
  ai_verified: {
    label: "AI Verified",
    short: "Verified",
    tone: "success",
    description: "OCR fields cross-checked against vendor history and ledger.",
    icon: "check",
  },
  needs_review: {
    label: "Needs Review",
    short: "Review",
    tone: "warning",
    description: "Awaiting accountant sign-off before posting to ledger.",
    icon: "scan",
  },
  low_confidence: {
    label: "Low Confidence",
    short: "Low conf.",
    tone: "warning",
    description: "Extraction certainty below 72% — some fields may need fixing.",
    icon: "spark",
  },
  duplicate: {
    label: "Duplicate Risk",
    short: "Duplicate",
    tone: "destructive",
    description: "Invoice number or amount overlaps a recent submission.",
    icon: "copy",
  },
  fraud: {
    label: "Fraud Suspicion",
    short: "Fraud",
    tone: "destructive",
    description: "Pattern anomaly: timing, vendor, and amount triangulate as suspicious.",
    icon: "shield",
  },
  high_value: {
    label: "High Value",
    short: "High value",
    tone: "info",
    description: "Above the high-value threshold — requires senior approval.",
    icon: "trend",
  },
  vendor_risk: {
    label: "Vendor Risk",
    short: "Vendor risk",
    tone: "destructive",
    description: "Vendor risk score elevated based on past behavior.",
    icon: "alert",
  },
};

/** Generates a smooth-looking sparkline of `points` values seeded from a label. */
export function generateSparkline(seed: string, points = 12, base = 50): number[] {
  const r = seededRandom(seed);
  const out: number[] = [];
  let v = base + (r() - 0.5) * base * 0.4;
  for (let i = 0; i < points; i++) {
    v += (r() - 0.5) * base * 0.18;
    v = Math.max(base * 0.2, Math.min(base * 1.8, v));
    out.push(Math.round(v));
  }
  return out;
}

export function uniqueVendors(rows: TxRowInput[]): string[] {
  const set = new Set<string>();
  for (const r of rows) {
    if (r.vendor_name) set.add(r.vendor_name);
  }
  return Array.from(set).sort();
}

export function uniqueCategories(rows: TxRowInput[]): string[] {
  const set = new Set<string>();
  for (const r of rows) {
    if (r.category) set.add(r.category);
  }
  return Array.from(set).sort();
}

export function uniqueUploaders(rows: TxRowInput[]): string[] {
  const set = new Set<string>();
  for (const r of rows) {
    if (r.uploader_name) set.add(r.uploader_name);
  }
  return Array.from(set).sort();
}

export const PRESETS: {
  id: string;
  label: string;
  emoji: string;
  description: string;
  apply: (tx: EnrichedTx) => boolean;
}[] = [
  {
    id: "high_risk",
    label: "High Risk",
    emoji: "🔴",
    description: "Fraud + vendor risk flagged",
    apply: (t) => t.flags.includes("fraud") || t.flags.includes("vendor_risk"),
  },
  {
    id: "needs_review",
    label: "Needs Review",
    emoji: "🟡",
    description: "Pending accountant approval",
    apply: (t) => t.flags.includes("needs_review") || t.status === "under_review",
  },
  {
    id: "low_conf",
    label: "AI Low Confidence",
    emoji: "🤖",
    description: "OCR confidence under 72%",
    apply: (t) => t.flags.includes("low_confidence"),
  },
  {
    id: "duplicates",
    label: "Duplicate Suspected",
    emoji: "📑",
    description: "Possible duplicate invoices",
    apply: (t) => t.flags.includes("duplicate"),
  },
  {
    id: "high_value",
    label: "High Value",
    emoji: "💎",
    description: "Above ₹2L threshold",
    apply: (t) => t.flags.includes("high_value"),
  },
  {
    id: "ai_verified",
    label: "AI Verified",
    emoji: "🟢",
    description: "Auto-validated by AI",
    apply: (t) => t.flags.includes("ai_verified"),
  },
];

export interface InsightChip {
  id: string;
  title: string;
  detail: string;
  tone: "primary" | "warning" | "destructive" | "success" | "info";
  confidence: number;
  action: string;
}

export function deriveInsights(rows: EnrichedTx[]): InsightChip[] {
  const total = rows.length;
  const flagged = rows.filter(
    (r) => r.flags.includes("fraud") || r.flags.includes("duplicate"),
  ).length;
  const dups = rows.filter((r) => r.flags.includes("duplicate")).length;
  const highVal = rows.filter((r) => r.flags.includes("high_value")).length;
  const lowConf = rows.filter((r) => r.flags.includes("low_confidence")).length;
  const travel = rows.filter((r) => r.category === "Travel").length;
  const topVendor = rows.reduce<{ name: string; amt: number }>(
    (acc, r) => {
      const amt = Number(r.total_amount ?? 0);
      if (amt > acc.amt) return { name: r.vendor_name ?? "Vendor", amt };
      return acc;
    },
    { name: "—", amt: 0 },
  );

  return [
    {
      id: "unusual",
      title: `${flagged} unusual transactions this week`,
      detail: "Triangulated across vendor, timing & amount patterns",
      tone: "destructive",
      confidence: 94,
      action: "Review risks",
    },
    {
      id: "travel",
      title: `Travel spend trending +28%`,
      detail: `${travel} travel invoices vs 7 last cycle`,
      tone: "warning",
      confidence: 88,
      action: "Drill in",
    },
    {
      id: "dups",
      title: `${dups} duplicate invoices flagged`,
      detail: "Same vendor + amount within 14-day window",
      tone: "destructive",
      confidence: 91,
      action: "Resolve",
    },
    {
      id: "vendor",
      title: `Spike at ${topVendor.name}`,
      detail: `Largest single ticket ₹${(topVendor.amt / 1000).toFixed(0)}K — 41% above median`,
      tone: "warning",
      confidence: 86,
      action: "Open vendor",
    },
    {
      id: "payroll",
      title: `Payroll over 6-month average`,
      detail: "Salaries category running 12% hot",
      tone: "info",
      confidence: 82,
      action: "Forecast",
    },
    {
      id: "lowconf",
      title: `${lowConf} extractions need correction`,
      detail: `${total > 0 ? Math.round((lowConf / total) * 100) : 0}% of recent OCR was low-confidence`,
      tone: "primary",
      confidence: 79,
      action: "Auto-fix",
    },
    {
      id: "highv",
      title: `${highVal} high-value approvals open`,
      detail: "Above ₹2L requires senior sign-off",
      tone: "info",
      confidence: 96,
      action: "Approve",
    },
  ];
}

export interface KPIData {
  total: number;
  aiProcessed: number;
  pending: number;
  approved: number;
  rejected: number;
  duplicates: number;
  fraud: number;
  monthlySpend: number;
}

export function deriveKPIs(rows: EnrichedTx[]): KPIData {
  let aiProcessed = 0;
  let pending = 0;
  let approved = 0;
  let rejected = 0;
  let duplicates = 0;
  let fraud = 0;
  let monthlySpend = 0;
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${now.getMonth()}`;
  for (const r of rows) {
    if (r.status === "ai_processed") aiProcessed++;
    if (r.status === "uploaded" || r.status === "ai_processed" || r.status === "under_review")
      pending++;
    if (r.status === "accepted") approved++;
    if (r.status === "rejected") rejected++;
    if (r.flags.includes("duplicate")) duplicates++;
    if (r.flags.includes("fraud")) fraud++;
    const d = new Date(r.created_at);
    if (
      r.status === "accepted" &&
      `${d.getFullYear()}-${d.getMonth()}` === thisMonth
    ) {
      monthlySpend += Number(r.total_amount ?? 0);
    }
  }
  return {
    total: rows.length,
    aiProcessed,
    pending,
    approved,
    rejected,
    duplicates,
    fraud,
    monthlySpend,
  };
}

export function buildSparkPath(values: number[], w = 80, h = 24): string {
  if (values.length === 0) return "";
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const stepX = w / (values.length - 1 || 1);
  return values
    .map((v, i) => {
      const x = i * stepX;
      const y = h - ((v - min) / span) * h;
      return `${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}
