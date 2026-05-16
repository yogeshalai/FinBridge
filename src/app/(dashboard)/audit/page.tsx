import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AuditTrail } from "@/components/audit/audit-trail";
import type { AuditRow } from "@/components/audit/audit-utils";

export const metadata = { title: "Audit · FinBridge" };

export default async function AuditPage() {
  const { profile } = await requireAuth();
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("audit_logs")
    .select(
      "id, actor_id, action, entity_type, entity_id, message, ip_address, created_at, actor:profiles!audit_logs_actor_id_fkey(id, full_name, email, role, avatar_url)",
    )
    .order("created_at", { ascending: false })
    .limit(250);

  if (profile.role === "firm_admin" || profile.role === "accountant") {
    if (profile.firm_id) query = query.eq("firm_id", profile.firm_id);
  } else if (
    profile.role === "company_admin" ||
    profile.role === "uploader"
  ) {
    if (profile.company_id) query = query.eq("company_id", profile.company_id);
  }

  const { data } = await query;

  const rows: AuditRow[] = (data ?? []).map((r: any) => ({
    id: r.id,
    actor_id: r.actor_id ?? null,
    action: r.action,
    entity_type: r.entity_type ?? null,
    entity_id: r.entity_id ?? null,
    message: r.message ?? null,
    ip_address: r.ip_address ?? null,
    created_at: r.created_at,
    actor: r.actor
      ? {
          id: r.actor.id ?? null,
          full_name: r.actor.full_name ?? null,
          email: r.actor.email ?? null,
          role: r.actor.role ?? null,
          avatar_url: r.actor.avatar_url ?? null,
        }
      : null,
  }));

  return <AuditTrail initial={rows} />;
}
