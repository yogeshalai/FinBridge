/**
 * Integration test for POST /api/extract — Supabase + Anthropic are
 * fully mocked so the test runs offline.
 *
 * Uses vi.hoisted() because Vitest hoists vi.mock factories above all
 * top-level variable declarations.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";

const hoisted = vi.hoisted(() => {
  const ssrSingle = vi.fn();
  const ssrInsertSelectSingle = vi.fn();
  const storageDownload = vi.fn();

  const authedProfile = {
    id: "user-1",
    email: "uploader@acme.demo",
    full_name: "Riya",
    role: "uploader" as const,
    firm_id: "firm-1",
    company_id: "company-1",
  };

  return { ssrSingle, ssrInsertSelectSingle, storageDownload, authedProfile };
});

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: "user-1", email: hoisted.authedProfile.email } },
      }),
    },
    from: vi.fn().mockImplementation((table: string) => {
      if (table === "profiles") {
        return {
          select: () => ({
            eq: () => ({ single: async () => ({ data: hoisted.authedProfile }) }),
          }),
        };
      }
      if (table === "documents") {
        return {
          select: () => ({
            eq: () => ({ single: async () => hoisted.ssrSingle() }),
          }),
        };
      }
      if (table === "transactions") {
        return {
          insert: (_row: any) => ({
            select: () => ({
              single: () => hoisted.ssrInsertSelectSingle(),
            }),
          }),
        };
      }
      if (table === "audit_logs") {
        return { insert: vi.fn().mockResolvedValue({ error: null }) };
      }
      return {};
    }),
  }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: vi.fn().mockImplementation((table: string) => {
      if (table === "profiles") {
        return {
          select: () => ({ eq: () => ({ in: () => ({ data: [] }) }) }),
        };
      }
      if (table === "notifications") {
        return { insert: vi.fn().mockResolvedValue({ error: null }) };
      }
      return {};
    }),
    storage: {
      from: () => ({ download: hoisted.storageDownload }),
    },
  }),
}));

vi.mock("@/lib/auth", () => ({
  requireAuth: vi.fn().mockResolvedValue({
    user: { id: "user-1", email: hoisted.authedProfile.email },
    profile: hoisted.authedProfile,
  }),
  getAuthContext: vi.fn().mockResolvedValue({
    user: { id: "user-1", email: hoisted.authedProfile.email },
    profile: hoisted.authedProfile,
  }),
  ROLE_LABEL: {},
  ROLE_HOME: {},
}));

vi.mock("@/lib/ai/extract-invoice", () => ({
  extractInvoice: vi.fn(async () => ({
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
    line_items: [{ description: "Steel rods", qty: 10, amount: 145000 }],
  })),
  parseExtractionJSON: vi.fn(),
}));

import { POST } from "@/app/api/extract/route";

function jsonRequest(body: unknown) {
  return new Request("http://localhost/api/extract", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();

  hoisted.ssrSingle.mockResolvedValue({
    data: {
      id: "doc-1",
      company_id: "company-1",
      storage_bucket: "invoices",
      storage_path: "company-1/2026/04/doc-1.pdf",
      mime_type: "application/pdf",
    },
  });
  hoisted.storageDownload.mockResolvedValue({
    data: { arrayBuffer: async () => Buffer.from("fake-pdf").buffer },
    error: null,
  });
  hoisted.ssrInsertSelectSingle.mockResolvedValue({
    data: {
      id: "tx-1",
      vendor_name: "SteelCorp Industries",
      total_amount: 171100,
      ai_confidence: 0.96,
    },
    error: null,
  });
});

describe("POST /api/extract", () => {
  it("rejects an empty body with 400", async () => {
    const res = await POST(jsonRequest({}));
    expect(res.status).toBe(400);
  });

  it("happy path: returns the extracted transaction", async () => {
    const res = await POST(
      jsonRequest({
        documentId: "11111111-1111-1111-1111-111111111111",
        type: "invoice_purchase",
      }),
    );
    expect(res.status).toBe(200);
    const json: any = await res.json();
    expect(json.transaction).toBeTruthy();
    expect(json.transaction.id).toBe("tx-1");
    expect(json.extraction.vendor_name).toBe("SteelCorp Industries");
    expect(json.extraction.confidence).toBeCloseTo(0.96);
  });

  it("returns 404 when the document is missing", async () => {
    hoisted.ssrSingle.mockResolvedValueOnce({ data: null });
    const res = await POST(
      jsonRequest({
        documentId: "11111111-1111-1111-1111-111111111111",
        type: "invoice_purchase",
      }),
    );
    expect(res.status).toBe(404);
  });

  it("returns 500 when storage download fails", async () => {
    hoisted.storageDownload.mockResolvedValueOnce({
      data: null,
      error: { message: "object not found" },
    });
    const res = await POST(
      jsonRequest({
        documentId: "11111111-1111-1111-1111-111111111111",
        type: "invoice_purchase",
      }),
    );
    expect(res.status).toBe(500);
  });

  it("accepts inline base64 + mediaType when no documentId is provided", async () => {
    const res = await POST(
      jsonRequest({
        base64: Buffer.from("fake").toString("base64"),
        mediaType: "image/png",
        type: "invoice_purchase",
        companyId: "00000000-0000-0000-0000-000000000001",
      }),
    );
    expect(res.status).toBe(200);
  });

  it("validates document type enum", async () => {
    const res = await POST(
      jsonRequest({
        documentId: "11111111-1111-1111-1111-111111111111",
        type: "not_a_real_type",
      }),
    );
    expect(res.status).toBe(400);
  });
});
