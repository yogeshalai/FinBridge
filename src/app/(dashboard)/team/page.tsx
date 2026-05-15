import { requireAuth, ROLE_LABEL } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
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

export const metadata = { title: "Team · FinBridge" };

export default async function TeamPage() {
  const { profile } = await requireAuth(["firm_admin", "platform_admin"]);
  const supabase = await createSupabaseServerClient();
  const q = supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });
  if (profile.firm_id) q.eq("firm_id", profile.firm_id);
  const { data } = await q;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Accountants and admins working in your firm.
        </p>
      </header>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data ?? []).map((p: any) => (
              <TableRow key={p.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback>{initials(p.full_name)}</AvatarFallback>
                    </Avatar>
                    <span className="font-medium">{p.full_name ?? "—"}</span>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{p.email}</TableCell>
                <TableCell>
                  <Badge variant="primary">{ROLE_LABEL[p.role as keyof typeof ROLE_LABEL]}</Badge>
                </TableCell>
                <TableCell className="text-xs">{formatDate(p.created_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
