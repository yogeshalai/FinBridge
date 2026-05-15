import "server-only";
import { anthropic, CHAT_MODEL } from "./anthropic";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * Lightweight RAG: we pull a slice of recent transactions/notifications/reports
 * (already scoped by Supabase RLS to the calling user) and let Claude reason
 * over a compact JSON context. Good enough for hackathon demo Q&A like:
 *   - "show unpaid invoices"
 *   - "top expenses this month"
 *   - "salary paid in April"
 *   - "pending approvals"
 */
export async function answerFinanceQuestion(
  question: string,
  history: ChatMessage[],
  context: {
    transactions: any[];
    reports: any[];
    paymentHeads: any[];
  },
) {
  const slim = {
    transactions: context.transactions.slice(0, 120).map((t) => ({
      id: t.id,
      vendor: t.vendor_name,
      type: t.type,
      status: t.status,
      total: t.total_amount,
      date: t.invoice_date ?? t.created_at?.slice(0, 10),
      category: t.category,
      head: t.payment_head_id,
    })),
    reports: context.reports.slice(0, 25).map((r) => ({
      title: r.title,
      period: [r.period_start, r.period_end],
    })),
    payment_heads: context.paymentHeads.map((h) => ({
      name: h.name,
      code: h.code,
      is_income: h.is_income,
    })),
  };

  const system = `You are FinBridge's finance copilot. You answer questions about a company's accounting data.

Rules:
- Use ONLY the data inside <context> below. If something isn't in context, say so plainly.
- Be concise. Lead with the answer, then 1-3 bullets of evidence.
- Format currency in Indian rupees with ₹ and comma grouping.
- When relevant, end with a one-line suggestion (e.g. "Want me to open the review queue?").
- Today's date: ${new Date().toISOString().slice(0, 10)}.

<context>
${JSON.stringify(slim)}
</context>`;

  const messages = [
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user" as const, content: question },
  ];

  const resp = await anthropic().messages.create({
    model: CHAT_MODEL,
    max_tokens: 800,
    temperature: 0.2,
    system,
    messages,
  });

  return resp.content
    .filter((b: any) => b.type === "text")
    .map((b: any) => b.text)
    .join("\n")
    .trim();
}
