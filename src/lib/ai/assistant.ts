import "server-only";
import { groqChat, GroqError } from "./groq";
import { xaiChat, XAIError } from "./xai";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * Lightweight RAG: we pull a slice of recent transactions/reports/heads
 * (already scoped by Supabase RLS to the calling user) and let the LLM
 * reason over a compact JSON context. Good enough for hackathon demo Q&A like:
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

  const hasGroq = !!process.env.GROQ_API_KEY;
  const hasXai = !!process.env.XAI_API_KEY;

  if (!hasGroq && !hasXai) {
    return "No chat provider configured. Set GROQ_API_KEY (https://console.groq.com/keys) or XAI_API_KEY in .env and restart.";
  }

  let groqErr: GroqError | Error | null = null;

  if (hasGroq) {
    try {
      const answer = await groqChat({
        systemPrompt: system,
        history,
        question,
        maxOutputTokens: 800,
      });
      return answer.trim();
    } catch (err) {
      groqErr = err as GroqError;
      if (!hasXai) {
        const msg = err instanceof GroqError ? err.message : String((err as Error)?.message ?? err);
        return `I couldn't reach Groq just now (${msg}). Check GROQ_API_KEY or add XAI_API_KEY as a fallback.`;
      }
    }
  }

  if (hasXai) {
    try {
      const answer = await xaiChat({
        systemPrompt: system,
        history,
        question,
        maxOutputTokens: 800,
      });
      return answer.trim();
    } catch (xaiErr) {
      const xaiMsg =
        xaiErr instanceof XAIError
          ? xaiErr.message
          : String((xaiErr as Error)?.message ?? xaiErr);
      if (groqErr) {
        const groqMsg = groqErr instanceof GroqError ? groqErr.message : String(groqErr.message);
        return `Both providers are unavailable. Groq: ${groqMsg}. xAI fallback: ${xaiMsg}.`;
      }
      return `xAI is unavailable: ${xaiMsg}.`;
    }
  }

  return "Chat is unavailable right now.";
}
