import { requireAuth } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { Activity } from "lucide-react";

export const metadata = { title: "Audit · FinBridge" };

export default async function AuditPage() {
  await requireAuth();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Audit trail</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every upload, edit, approval and rejection — immutable history.
        </p>
      </header>

      <Card className="p-6">
        <ol className="relative space-y-5 border-l-2 pl-6">
          {(data ?? []).map((a) => (
            <li key={a.id} className="relative">
              <span className="absolute -left-[31px] top-1.5 grid h-6 w-6 place-items-center rounded-full border-2 border-background bg-primary/15">
                <Activity className="h-3 w-3 text-primary" />
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary" className="capitalize">
                  {a.action.replace(/_/g, " ")}
                </Badge>
                {a.entity_type && (
                  <span className="text-xs text-muted-foreground">
                    {a.entity_type}
                    {a.entity_id ? ` · ${a.entity_id.slice(0, 8)}…` : ""}
                  </span>
                )}
                <span className="ml-auto text-xs text-muted-foreground">
                  {formatDateTime(a.created_at)}
                </span>
              </div>
              {a.message && (
                <p className="mt-1 text-sm text-foreground/80">{a.message}</p>
              )}
            </li>
          ))}
          {(data ?? []).length === 0 && (
            <li className="text-sm text-muted-foreground">No activity yet.</li>
          )}
        </ol>
      </Card>
    </div>
  );
}
