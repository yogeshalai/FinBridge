import { requireAuth, ROLE_LABEL } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Settings · FinBridge" };

export default async function SettingsPage() {
  const { profile } = await requireAuth();
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your account and workspace preferences.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>How you appear inside FinBridge</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 text-sm">
          <KV k="Name" v={profile.full_name ?? "—"} />
          <KV k="Email" v={profile.email} />
          <KV k="Role" v={<Badge variant="primary">{ROLE_LABEL[profile.role]}</Badge>} />
          <KV k="Firm ID" v={profile.firm_id ?? "—"} />
          <KV k="Company ID" v={profile.company_id ?? "—"} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>About FinBridge</CardTitle>
          <CardDescription>Tech stack & architecture</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-1.5">
          <p>Next.js 15 (App Router) · TypeScript · Tailwind + shadcn/ui</p>
          <p>Supabase (Postgres + Auth + Storage + Realtime + RLS)</p>
          <p>Claude Vision (Opus 4.7) for invoice extraction</p>
          <p>Claude Sonnet 4.6 for the AI finance assistant</p>
        </CardContent>
      </Card>
    </div>
  );
}

function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{k}</p>
      <div className="mt-1 font-medium">{v}</div>
    </div>
  );
}
