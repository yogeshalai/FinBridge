import { describe, it, expect } from "vitest";
import { parseExtractionJSON } from "@/lib/ai/extract-invoice";

describe("parseExtractionJSON", () => {
  it("parses a clean JSON response", () => {
    const raw = JSON.stringify({
      vendor_name: "SteelCorp Industries",
      vendor_gstin: "27AABCS1234E1Z2",
      invoice_number: "SC-2026-0411",
      invoice_date: "2026-04-12",
      subtotal: 145000,
      tax_amount: 26100,
      total_amount: 171100,
      currency: "INR",
      category: "Raw Materials",
      confidence: 0.96,
    });
    const out = parseExtractionJSON(raw);
    expect(out.vendor_name).toBe("SteelCorp Industries");
    expect(out.total_amount).toBe(171100);
    expect(out.confidence).toBeCloseTo(0.96);
  });

  it("strips ```json code fences", () => {
    const raw = "```json\n" + JSON.stringify({ confidence: 0.7 }) + "\n```";
    const out = parseExtractionJSON(raw);
    expect(out.confidence).toBe(0.7);
  });

  it("recovers when the model wraps JSON in prose", () => {
    const raw =
      "Sure, here is the extraction:\n" +
      JSON.stringify({
        vendor_name: "ACME",
        total_amount: 1000,
        confidence: 0.81,
      }) +
      "\nLet me know if you need more.";
    const out = parseExtractionJSON(raw);
    expect(out.vendor_name).toBe("ACME");
    expect(out.total_amount).toBe(1000);
  });

  it("coerces numeric strings into numbers", () => {
    const raw = JSON.stringify({
      total_amount: "₹1,71,100",
      subtotal: "145000",
      tax_amount: "26,100",
      confidence: "0.92",
    });
    const out = parseExtractionJSON(raw);
    expect(out.total_amount).toBe(171100);
    expect(out.subtotal).toBe(145000);
    expect(out.tax_amount).toBe(26100);
    expect(out.confidence).toBeCloseTo(0.92);
  });

  it("defaults confidence to 0.5 when missing", () => {
    const out = parseExtractionJSON(JSON.stringify({ vendor_name: "X" }));
    expect(out.confidence).toBe(0.5);
  });

  it("returns confidence 0 with a notes payload for garbage input", () => {
    const out = parseExtractionJSON("this is not JSON at all");
    expect(out.confidence).toBe(0);
    expect(out.notes).toMatch(/Failed to parse/);
  });

  it("handles nested objects without losing data", () => {
    const raw = JSON.stringify({
      vendor_name: "Vendor",
      line_items: [
        { description: "Item A", qty: 2, amount: 200, tax: 36 },
        { description: "Item B", qty: 1, amount: 500 },
      ],
      confidence: 0.88,
    });
    const out = parseExtractionJSON(raw);
    expect(out.line_items).toHaveLength(2);
    expect(out.line_items![0]?.description).toBe("Item A");
  });
});
