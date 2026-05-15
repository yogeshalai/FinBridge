import { describe, it, expect } from "vitest";
import {
  cn,
  formatCurrency,
  formatDate,
  formatDateTime,
  initials,
  bytesToReadable,
  clamp,
  STATUS_LABEL,
  STATUS_TONE,
} from "@/lib/utils";

describe("cn (tailwind class merge)", () => {
  it("merges class names", () => {
    expect(cn("a", "b")).toBe("a b");
  });

  it("deduplicates conflicting Tailwind classes (last wins)", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });

  it("handles falsy values", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });

  it("supports object syntax", () => {
    expect(cn("a", { b: true, c: false })).toBe("a b");
  });
});

describe("formatCurrency", () => {
  it("formats INR with the rupee symbol by default", () => {
    expect(formatCurrency(1500)).toMatch(/₹/);
    expect(formatCurrency(1500)).toMatch(/1,500/);
  });

  it("returns em-dash for null/undefined/NaN", () => {
    expect(formatCurrency(null)).toBe("—");
    expect(formatCurrency(undefined)).toBe("—");
    expect(formatCurrency(NaN)).toBe("—");
  });

  it("uses zero fraction digits", () => {
    expect(formatCurrency(1500.55)).not.toMatch(/\./);
  });

  it("supports other currencies", () => {
    const usd = formatCurrency(2500, "USD");
    expect(usd).toMatch(/\$/);
  });
});

describe("formatDate / formatDateTime", () => {
  it("formats an ISO date as DD Mon YYYY", () => {
    expect(formatDate("2026-04-12")).toMatch(/Apr/);
    expect(formatDate("2026-04-12")).toMatch(/2026/);
  });

  it("returns em-dash for empty values", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate(undefined)).toBe("—");
    expect(formatDateTime(null)).toBe("—");
  });

  it("formatDateTime includes time component", () => {
    const out = formatDateTime("2026-04-12T10:30:00Z");
    expect(out).toMatch(/Apr/);
    expect(out).toMatch(/\d{2}:\d{2}/);
  });
});

describe("initials", () => {
  it("returns first letter of each token, upper-cased, max 2", () => {
    expect(initials("Karan Mehta")).toBe("KM");
    expect(initials("Priya")).toBe("P");
    expect(initials("a b c d")).toBe("AB");
  });

  it("falls back to U for empty input", () => {
    expect(initials(null)).toBe("U");
    expect(initials(undefined)).toBe("U");
    expect(initials("")).toBe("U");
  });
});

describe("bytesToReadable", () => {
  it("formats bytes into KB/MB/GB", () => {
    expect(bytesToReadable(500)).toBe("500.0 B");
    expect(bytesToReadable(2048)).toBe("2.0 KB");
    expect(bytesToReadable(5 * 1024 * 1024)).toBe("5.0 MB");
    expect(bytesToReadable(3 * 1024 * 1024 * 1024)).toBe("3.0 GB");
  });

  it("returns em-dash for null/undefined/0", () => {
    expect(bytesToReadable(null)).toBe("—");
    expect(bytesToReadable(undefined)).toBe("—");
    expect(bytesToReadable(0)).toBe("—");
  });
});

describe("clamp", () => {
  it("clamps within range", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
  });
});

describe("STATUS_LABEL / STATUS_TONE", () => {
  it("has labels for every transaction status", () => {
    for (const s of [
      "uploaded",
      "ai_processed",
      "under_review",
      "accepted",
      "rejected",
    ]) {
      expect(STATUS_LABEL[s]).toBeTruthy();
      expect(STATUS_TONE[s]).toBeTruthy();
    }
  });

  it("uses success tone for accepted and destructive for rejected", () => {
    expect(STATUS_TONE.accepted).toBe("success");
    expect(STATUS_TONE.rejected).toBe("destructive");
  });
});
