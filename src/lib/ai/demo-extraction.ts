import type { AIExtractionResult } from "@/lib/types";

/**
 * Deterministic, vendor-aware mock extractions for hackathon demos
 * and when the Anthropic account has no credits.
 *
 * The picker chooses a fixture based on keywords in the filename,
 * then falls back to a generic invoice. Each fixture is a realistic-looking
 * extraction so the rest of the FinBridge flow (review queue, approve,
 * dashboard charts) stays believable.
 */
const FIXTURES: Array<{
  match: RegExp;
  data: AIExtractionResult;
}> = [
  {
    match: /uber|ride|cab|taxi|ola/i,
    data: {
      vendor_name: "Uber India Systems Pvt Ltd",
      vendor_gstin: "06AAHCU4988J1Z2",
      invoice_number: "INV-19MAY2025-091542",
      invoice_date: "2025-05-19",
      subtotal: 349.1,
      tax_amount: 16.83,
      total_amount: 352.45,
      currency: "INR",
      category: "Travel",
      payment_head_hint: "Travel > Cab",
      line_items: [
        { description: "Base fare", amount: 120 },
        { description: "Distance fare (18.7 km)", amount: 149.6 },
        { description: "Time fare (33 min)", amount: 49.5 },
        { description: "Booking fee", amount: 10 },
        { description: "Toll / Parking", amount: 20 },
      ],
      confidence: 0.93,
      notes: "Demo-mode extraction (Anthropic billing unavailable).",
    },
  },
  {
    match: /electric|power|tata|bescom|adani|utility/i,
    data: {
      vendor_name: "PowerGrid Utility",
      vendor_gstin: "27AABCP9999F1Z1",
      invoice_number: "PG-04-3321",
      invoice_date: "2026-04-05",
      subtotal: 38400,
      tax_amount: 6912,
      total_amount: 45312,
      currency: "INR",
      category: "Utilities",
      payment_head_hint: "Utilities > Electricity",
      line_items: [
        { description: "Electricity — Plant A (8,400 kWh)", amount: 38400 },
      ],
      confidence: 0.91,
      notes: "Demo-mode extraction (Anthropic billing unavailable).",
    },
  },
  {
    match: /salary|payroll|pay.?slip|wage/i,
    data: {
      vendor_name: "Internal — Payroll",
      invoice_number: "PAY-2026-04",
      invoice_date: "2026-04-30",
      subtotal: 1820000,
      tax_amount: 0,
      total_amount: 1820000,
      currency: "INR",
      category: "Salaries",
      payment_head_hint: "Salaries > Production Staff",
      confidence: 0.95,
      notes: "Demo-mode extraction (Anthropic billing unavailable).",
    },
  },
  {
    match: /bank|statement|hdfc|icici|axis|kotak|sbi/i,
    data: {
      vendor_name: "HDFC Bank",
      invoice_number: "STMT-APR-2026",
      invoice_date: "2026-04-30",
      currency: "INR",
      category: "Other",
      confidence: 0.97,
      notes: "Demo-mode extraction (Anthropic billing unavailable).",
    },
  },
  {
    match: /steel|metal|raw/i,
    data: {
      vendor_name: "SteelCorp Industries",
      vendor_gstin: "27AABCS1234E1Z2",
      invoice_number: "SC-2026-0411",
      invoice_date: "2026-04-12",
      subtotal: 145000,
      tax_amount: 26100,
      total_amount: 171100,
      currency: "INR",
      category: "Raw Materials",
      payment_head_hint: "Raw Materials > Steel",
      line_items: [
        { description: "TMT Bars 12mm", qty: 50, unit_price: 2200, amount: 110000 },
        { description: "MS Plates 6mm", qty: 10, unit_price: 3500, amount: 35000 },
      ],
      confidence: 0.96,
      notes: "Demo-mode extraction (Anthropic billing unavailable).",
    },
  },
];

const FALLBACK: AIExtractionResult = {
  vendor_name: "[Demo] Vendor Pvt Ltd",
  vendor_gstin: "27AAAPL1234C1ZV",
  invoice_number: `DEMO-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`,
  invoice_date: new Date().toISOString().slice(0, 10),
  subtotal: 12500,
  tax_amount: 2250,
  total_amount: 14750,
  currency: "INR",
  category: "Office Expenses",
  payment_head_hint: "Office Expenses",
  line_items: [
    { description: "Consulting hours", qty: 10, unit_price: 1250, amount: 12500 },
  ],
  confidence: 0.85,
  notes:
    "Demo-mode extraction — your Anthropic key is missing or out of credits. Add credits or unset FINBRIDGE_DEMO_MODE for real Claude Vision.",
};

export function getDemoExtraction(filename?: string): AIExtractionResult {
  if (filename) {
    for (const f of FIXTURES) {
      if (f.match.test(filename)) return { ...f.data };
    }
  }
  return { ...FALLBACK };
}
