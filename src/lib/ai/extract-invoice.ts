import "server-only";
import { anthropic, VISION_MODEL } from "./anthropic";
import type { AIExtractionResult } from "@/lib/types";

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

export interface ExtractInput {
  /** base64 (no data: prefix) */
  base64: string;
  mediaType: "image/png" | "image/jpeg" | "image/webp" | "image/gif" | "application/pdf";
}

export async function extractInvoice(
  input: ExtractInput,
): Promise<AIExtractionResult> {
  const client = anthropic();

  const isPdf = input.mediaType === "application/pdf";
  const content: any[] = [
    isPdf
      ? {
          type: "document",
          source: {
            type: "base64",
            media_type: "application/pdf",
            data: input.base64,
          },
        }
      : {
          type: "image",
          source: {
            type: "base64",
            media_type: input.mediaType,
            data: input.base64,
          },
        },
    { type: "text", text: USER_PROMPT },
  ];

  const resp = await client.messages.create({
    model: VISION_MODEL,
    max_tokens: 2048,
    temperature: 0,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content }],
  });

  // pull the first text block
  const text =
    resp.content
      .filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("\n")
      .trim() ?? "";

  return parseJSON(text);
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
      // Coerce numbers
      ["subtotal", "tax_amount", "total_amount", "confidence"].forEach((k) => {
        if (typeof obj[k] === "string") obj[k] = Number(obj[k].replace(/[,₹$]/g, ""));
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
