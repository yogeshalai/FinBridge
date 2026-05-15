import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { answerFinanceQuestion } from "@/lib/ai/assistant";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({
  question: z.string().min(1).max(500),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      }),
    )
    .max(20)
    .default([]),
});

export async function POST(req: Request) {
  await requireAuth();
  const body = await req.json();
  const parsed = Body.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();

  // RLS automatically scopes to what the user can see
  const [{ data: txs }, { data: reports }, { data: heads }] = await Promise.all([
    supabase
      .from("transactions")
      .select(
        "id,vendor_name,type,status,total_amount,invoice_date,created_at,category,payment_head_id",
      )
      .order("invoice_date", { ascending: false })
      .limit(200),
    supabase
      .from("reports")
      .select("title,period_start,period_end")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("payment_heads").select("name,code,is_income").limit(100),
  ]);

  const answer = await answerFinanceQuestion(parsed.data.question, parsed.data.history, {
    transactions: txs ?? [],
    reports: reports ?? [],
    paymentHeads: heads ?? [],
  });

  return NextResponse.json({ answer });
}
