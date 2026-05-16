import { requireAuth, ROLE_LABEL } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { initials, formatDate } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AssignUserDialog } from "@/components/team/assign-user-dialog";
import type { AppRole, Profile } from "@/lib/types";

export const metadata = { title: "Team · FinBridge" };

export default async function TeamPage() {
  const { profile } = await requireAuth(["firm_admin", "platform_admin"]);
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();

  // Profiles — RLS scopes firm_admin to their firm; platform_admin uses
  // service-role client to also surface unassigned (firm_id null) users.
  let profiles: Profile[] = [];
  if (profile.role === "platform_admin") {
    const { data } = await admin
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });
    profiles = (data ?? []) as Profile[];
  } else {
    const { data: firmProfiles } = await supabase
      .from("profiles")
      .select("*")
      .eq("firm_id", profile.firm_id!)
      .order("created_at", { ascending: false });
    // Firm admins also need to see unassigned users so they can claim them
    // into their firm. RLS hides those, so we use the admin client for a
    // narrowly-scoped lookup of firm_id IS NULL profiles.
    const { data: unassigned } = await admin
      .from("profiles")
      .select("*")
      .is("firm_id", null)
      .order("created_at", { ascending: false });
    profiles = [...((firmProfiles ?? []) as Profile[]), ...((unassigned ?? []) as Profile[])];
  }

  // Firms + companies for the dialog
  let firms: { id: string; name: string }[] = [];
  let companies: { id: string; name: string; firm_id: string }[] = [];
  if (profile.role === "platform_admin") {
    const [{ data: f }, { data: c }] = await Promise.all([
      admin.from("firms").select("id,name").order("name"),
      admin.from("companies").select("id,name,firm_id").order("name"),
    ]);
    firms = f ?? [];
    companies = c ?? [];
  } else if (profile.firm_id) {
    const [{ data: f }, { data: c }] = await Promise.all([
      supabase.from("firms").select("id,name").eq("id", profile.firm_id),
      supabase
        .from("companies")
        .select("id,name,firm_id")
        .eq("firm_id", profile.firm_id)
        .order("name"),
    ]);
    firms = f ?? [];
    companies = c ?? [];
  }

  const firmName = (id: string | null) =>
    id ? (firms.find((f) => f.id === id)?.name ?? "—") : "—";
  const companyName = (id: string | null) =>
    id ? (companies.find((c) => c.id === id)?.name ?? "—") : "—";

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {profile.role === "platform_admin"
            ? "All users across the platform. Assign firms, companies, and roles."
            : "Accountants and admins working in your firm. Unassigned users can be claimed into your firm."}
        </p>
      </header>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Firm</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="w-[1%]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {profiles.map((p) => {
              const isUnassigned = !p.firm_id && !p.company_id;
              return (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>{initials(p.full_name)}</AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{p.full_name ?? "—"}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {p.email}
                  </TableCell>
                  <TableCell>
                    <Badge variant="primary">
                      {ROLE_LABEL[p.role as keyof typeof ROLE_LABEL]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    {isUnassigned ? (
                      <Badge variant="primary" className="bg-amber-500/10 text-amber-600">
                        Unassigned
                      </Badge>
                    ) : (
                      firmName(p.firm_id)
                    )}
                  </TableCell>
                  <TableCell className="text-xs">
                    {companyName(p.company_id)}
                  </TableCell>
                  <TableCell className="text-xs">
                    {formatDate(p.created_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <AssignUserDialog
                      profile={{
                        id: p.id,
                        email: p.email,
                        full_name: p.full_name,
                        role: p.role as AppRole,
                        firm_id: p.firm_id,
                        company_id: p.company_id,
                      }}
                      firms={firms}
                      companies={companies}
                      viewerRole={profile.role}
                      viewerFirmId={profile.firm_id}
                      triggerLabel={isUnassigned ? "Assign" : "Edit"}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
