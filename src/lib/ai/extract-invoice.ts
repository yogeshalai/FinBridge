import "server-only";
import { groqVision } from "./groq";
import { xaiVision } from "./xai";
import { hfVision } from "./huggingface";
import { getDemoExtraction } from "./demo-extraction";
import type { AIExtractionResult } from "@/lib/types";

function isRateLimit(err: any) {
  return err?.status === 429;
}
function isAuth(err: any) {
  return err?.status === 401 || err?.status === 403;
}

function isDemoModeOn() {
  const v = process.env.FINBRIDGE_DEMO_MODE;
  return v === "1" || v === "true" || v === "on";
}

const SYSTEM_PROMPT = `You are FinBridge's invoice extraction engine. You convert images and PDFs of Indian financial documents (tax invoices, receipts, salary registers, bank statements) into clean, structured JSON used to create accounting transactions.

Rules:
- Reply with ONE JSON object only. No prose, no markdown, no code fences.
- All amounts are numbers (not strings), no currency symbols, no commas.
- Dates are ISO 8601 (YYYY-MM-DD). If only month/year is shown, use the 1st of that month.
- vendor_gstin is a 15-character Indian GSTIN if present, otherwise omit.
- If a field cannot be determined with reasonable confidence, omit it instead of guessing.
- confidence is a single number from 0 to 1 reflecting OVERALL extraction confidence.
- category MUST be one of: "Travel", "Utilities", "Salaries", "Office Expenses", "Subscriptions", "Raw Materials", "Logistics", "Other".
- payment_head_hint is a short string suggesting the accounting head (e.g. "Raw Materials > Steel").
- line_items is an array of objects: { description, qty?, unit_price?, amount?, tax?, hsn_sac? }.
- currency defaults to "INR" unless the document clearly indicates otherwise.

Return shape:
{
  "vendor_name": string,
  "vendor_gstin": string,
  "customer_name": string,
  "invoice_number": string,
  "invoice_date": "YYYY-MM-DD",
  "due_date": "YYYY-MM-DD",
  "subtotal": number,
  "tax_amount": number,
  "total_amount": number,
  "currency": "INR",
  "category": "Travel"|"Utilities"|"Salaries"|"Office Expenses"|"Subscriptions"|"Raw Materials"|"Logistics"|"Other",
  "payment_head_hint": string,
  "line_items": [ { "description": string, "qty": number, "unit_price": number, "amount": number, "tax": number, "hsn_sac": string } ],
  "confidence": number,
  "notes": string
}`;

const USER_PROMPT = `Extract this document into the FinBridge JSON schema. Be precise. If the document is not a financial document at all, return {"confidence": 0, "notes": "Not a financial document"}.`;

export class ExtractionError extends Error {
  status: number;
  detail?: string;
  constructor(message: string, status = 500, detail?: string) {
    super(message);
    this.name = "ExtractionError";
    this.status = status;
    this.detail = detail;
  }
}

export interface ExtractInput {
  /** base64 (no data: prefix) */
  base64: string;
  mediaType:
    | "image/png"
    | "image/jpeg"
    | "image/webp"
    | "image/gif"
    | "application/pdf";
  /** optional original filename, used by demo-mode fixtures */
  filename?: string;
}

interface VisionProvider {
  name: string;
  enabled: boolean;
  /** Set true if this provider can't handle PDFs. */
  imagesOnly?: boolean;
  call: (i: ExtractInput) => Promise<string>;
}

/**
 * Vision extraction with a provider chain. Each provider is tried in
 * order; the first successful response wins. Auth errors skip a
 * provider quietly; rate-limits (429) move on to the next; everything
 * else also moves on — only after all providers are exhausted do we
 * decide between (a) surfacing a clean error and (b) the demo fallback.
 */
export async function extractInvoice(
  input: ExtractInput,
): Promise<AIExtractionResult> {
  if (isDemoModeOn()) {
    console.warn("[extractInvoice] FINBRIDGE_DEMO_MODE=1 → demo fixtures.");
    return getDemoExtraction(input.filename);
  }

  const providers: VisionProvider[] = [
    {
      name: "xAI Grok",
      enabled: !!process.env.XAI_API_KEY,
      imagesOnly: true,
      call: (i) =>
        xaiVision({
          base64: i.base64,
          mediaType: i.mediaType as any,
          systemPrompt: SYSTEM_PROMPT,
          userPrompt: USER_PROMPT,
        }),
    },
    {
      name: "Groq Llama",
      enabled: !!process.env.GROQ_API_KEY,
      imagesOnly: true,
      call: (i) =>
        groqVision({
          base64: i.base64,
          mediaType: i.mediaType as any,
          systemPrompt: SYSTEM_PROMPT,
          userPrompt: USER_PROMPT,
        }),
    },
    {
      name: "HuggingFace",
      enabled: !!(process.env.HF_TOKEN ?? process.env.HUGGINGFACE_TOKEN),
      imagesOnly: true,
      call: (i) =>
        hfVision({
          base64: i.base64,
          mediaType: i.mediaType as any,
          systemPrompt: SYSTEM_PROMPT,
          userPrompt: USER_PROMPT,
        }),
    },
  ];

  const active = providers.filter((p) => p.enabled);

  if (active.length === 0) {
    console.warn(
      "[extractInvoice] No vision provider keys set " +
        "(XAI_API_KEY / GROQ_API_KEY / HF_TOKEN). " +
        "Returning demo fixtures.",
    );
    return {
      ...getDemoExtraction(input.filename),
      notes:
        "No vision provider configured — set at least one of XAI_API_KEY, GROQ_API_KEY, HF_TOKEN in .env and restart.",
    };
  }

  const bytes = Math.round((input.base64.length * 3) / 4);
  const fileTag = input.filename ?? "(inline)";
  const errors: Array<{ name: string; err: any }> = [];

  for (const p of active) {
    if (p.imagesOnly && input.mediaType === "application/pdf") {
      console.log(`[extractInvoice] Skipping ${p.name} (PDF not supported)`);
      continue;
    }
    console.log(
      `[extractInvoice] Trying ${p.name} (${input.mediaType}, ${bytes}B, ${fileTag})…`,
    );
    try {
      const text = await p.call(input);
      const parsed = parseJSON(text);
      console.log(
        `[extractInvoice] ${p.name} → vendor="${parsed.vendor_name ?? "?"}" total=${parsed.total_amount ?? "?"} conf=${parsed.confidence ?? 0}`,
      );
      return parsed;
    } catch (err: any) {
      errors.push({ name: p.name, err });
      console.warn(
        `[extractInvoice] ${p.name} failed (${err?.status ?? "?"}): ${err?.message ?? err}`,
      );
      // Try the next provider for any error.
    }
  }

  // ---- All providers failed: decide how to surface ----
  const rateLimited = errors.filter((e) => isRateLimit(e.err)).map((e) => e.name);
  const authFailed = errors.filter((e) => isAuth(e.err)).map((e) => e.name);
  const otherFailed = errors
    .filter((e) => !isRateLimit(e.err) && !isAuth(e.err))
    .map((e) => `${e.name}(${e.err?.status ?? "?"})`);
  const notConfigured = providers
    .filter((p) => !p.enabled)
    .map((p) => p.name);
  const skipped = active
    .filter((p) => p.imagesOnly && input.mediaType === "application/pdf")
    .map((p) => p.name);

  const lines: string[] = [];
  if (rateLimited.length)
    lines.push(`rate-limited: ${rateLimited.join(", ")}`);
  if (authFailed.length)
    lines.push(`auth failed: ${authFailed.join(", ")}`);
  if (otherFailed.length)
    lines.push(`other errors: ${otherFailed.join(", ")}`);
  if (notConfigured.length)
    lines.push(`not configured: ${notConfigured.join(", ")}`);
  if (skipped.length)
    lines.push(`skipped (no PDF support): ${skipped.join(", ")}`);

  const summary = lines.join(" · ");
  console.warn(`[extractInvoice] all providers failed — ${summary}`);

  if (rateLimited.length) {
    throw new ExtractionError(
      `All configured vision providers failed. ${summary}. ` +
        "Wait ~60s, or add another key " +
        "(XAI_API_KEY / GROQ_API_KEY / HF_TOKEN) to .env and restart.",
      429,
    );
  }

  if (errors.length > 0 && authFailed.length === errors.length) {
    return {
      ...getDemoExtraction(input.filename),
      notes:
        `Demo fallback — every configured key returned auth error (${summary}). ` +
        "Verify prefixes: xAI=xai-…, Groq=gsk_…, HF=hf_….",
      confidence: 0.6,
    };
  }

  const first = errors[0]?.err;
  const status = first?.status ?? 500;
  const baseMsg = first?.message ?? "All vision providers failed";
  throw new ExtractionError(
    `Vision extraction failed (${status}): ${baseMsg}. ${summary}`,
    typeof status === "number" ? status : 500,
  );
}

export function parseExtractionJSON(raw: string): AIExtractionResult {
  return parseJSON(raw);
}

function parseJSON(raw: string): AIExtractionResult {
  // Try direct, then strip code fences, then locate first {...}
  const candidates = [
    raw,
    raw.replace(/^```(?:json)?/i, "").replace(/```$/, ""),
    extractFirstJsonObject(raw),
  ].filter(Boolean) as string[];

  for (const c of candidates) {
    try {
      const obj = JSON.parse(c);
      ["subtotal", "tax_amount", "total_amount", "confidence"].forEach((k) => {
        if (typeof obj[k] === "string")
          obj[k] = Number(obj[k].replace(/[,₹$]/g, ""));
      });
      if (typeof obj.confidence !== "number") obj.confidence = 0.5;
      return obj as AIExtractionResult;
    } catch {
      /* try next candidate */
    }
  }

  return {
    confidence: 0,
    notes:
      "Failed to parse extraction. Raw response: " + raw.slice(0, 400),
  };
}

function extractFirstJsonObject(s: string): string | null {
  const start = s.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  for (let i = start; i < s.length; i++) {
    if (s[i] === "{") depth++;
    else if (s[i] === "}") {
      depth--;
      if (depth === 0) return s.slice(start, i + 1);
    }
  }
  return null;
}
