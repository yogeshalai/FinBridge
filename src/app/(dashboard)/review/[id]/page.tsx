import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ReviewDetail } from "@/components/review/review-detail";

export const metadata = { title: "Review · FinBridge" };

export default async function ReviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAuth();
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();

  const { data: tx } = await supabase
    .from("transactions")
    .select("*")
    .eq("id", id)
    .single();
  if (!tx) return notFound();

  let documentUrl: string | null = null;
  let documentMime: string | null = null;
  if (tx.document_id) {
    const { data: doc } = await supabase
      .from("documents")
      .select("*")
      .eq("id", tx.document_id)
      .single();
    if (doc) {
      documentMime = doc.mime_type;
      const { data: signed } = await admin.storage
        .from(doc.storage_bucket)
        .createSignedUrl(doc.storage_path, 60 * 30);
      documentUrl = signed?.signedUrl ?? null;
    }
  }

  const { data: heads } = await supabase
    .from("payment_heads")
    .select("id,name,code,is_income,company_id")
    .eq("company_id", tx.company_id)
    .order("sort_order");

  const { data: subHeads } = await supabase
    .from("payment_sub_heads")
    .select("id,name,head_id")
    .order("sort_order");

  const { data: audit } = await supabase
    .from("audit_logs")
    .select("*")
    .eq("entity_type", "transaction")
    .eq("entity_id", id)
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <div className="space-y-6">
      <Link href="/review" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" /> Back to review queue
      </Link>
      <ReviewDetail
        transaction={tx}
        documentUrl={documentUrl}
        documentMime={documentMime}
        heads={heads ?? []}
        subHeads={subHeads ?? []}
        audit={audit ?? []}
      />
    </div>
  );
}
