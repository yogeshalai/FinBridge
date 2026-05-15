import { describe, it, expect, beforeEach, vi } from "vitest";

const hoisted = vi.hoisted(() => ({
  authedProfile: {
    id: "user-1",
    email: "admin@acme.demo",
    full_name: "Karan",
    role: "company_admin" as const,
    firm_id: "firm-1",
    company_id: "company-1",
  },
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: vi.fn().mockImplementation((table: string) => {
      if (table === "payment_heads") {
        return { select: () => ({ limit: () => ({ data: [], error: null }) }) };
      }
      // transactions / reports both follow: select().order().limit()
      return {
        select: () => ({
          order: () => ({ limit: () => ({ data: [], error: null }) }),
        }),
      };
    }),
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

vi.mock("@/lib/ai/assistant", () => ({
  answerFinanceQuestion: vi.fn(async (q: string) => `Answered: ${q}`),
}));

import { POST } from "@/app/api/assistant/route";

function req(body: unknown) {
  return new Request("http://localhost/api/assistant", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => vi.clearAllMocks());

describe("POST /api/assistant", () => {
  it("returns a Claude answer for a valid question", async () => {
    const res = await POST(req({ question: "Show me unpaid invoices" }));
    expect(res.status).toBe(200);
    const json: any = await res.json();
    expect(json.answer).toBe("Answered: Show me unpaid invoices");
  });

  it("rejects an empty question with 400", async () => {
    const res = await POST(req({ question: "" }));
    expect(res.status).toBe(400);
  });

  it("rejects a question above the 500-char limit", async () => {
    const res = await POST(req({ question: "a".repeat(501) }));
    expect(res.status).toBe(400);
  });

  it("accepts an optional history array", async () => {
    const res = await POST(
      req({
        question: "Follow up",
        history: [
          { role: "user", content: "previous" },
          { role: "assistant", content: "previous answer" },
        ],
      }),
    );
    expect(res.status).toBe(200);
  });

  it("rejects malformed history role values", async () => {
    const res = await POST(
      req({
        question: "x",
        history: [{ role: "system", content: "nope" }],
      }),
    );
    expect(res.status).toBe(400);
  });
});
