import { notFound } from "next/navigation";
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
  const { profile } = await requireAuth();
  const canReview =
    profile.role === "accountant" ||
    profile.role === "firm_admin" ||
    profile.role === "platform_admin";
  const currentUserId = profile.id;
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

  const backHref = canReview ? "/review" : "/transactions";
  const backLabel = canReview ? "Back to review queue" : "Back to transactions";

  return (
    <div className="space-y-6">
      <ReviewDetail
        transaction={tx}
        documentUrl={documentUrl}
        documentMime={documentMime}
        heads={heads ?? []}
        subHeads={subHeads ?? []}
        audit={audit ?? []}
        canReview={canReview}
        currentUserId={currentUserId}
        currentUserRole={profile.role}
        backHref={backHref}
        backLabel={backLabel}
      />
    </div>
  );
}
