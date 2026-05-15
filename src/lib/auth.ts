import "server-only";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AppRole, Profile } from "@/lib/types";

export { ROLE_LABEL, ROLE_HOME } from "@/lib/roles";

export interface AuthContext {
  user: { id: string; email: string | null };
  profile: Profile;
}

/** Get the current session + profile, or null if not signed in. */
export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  if (!profile) return null;
  return {
    user: { id: user.id, email: user.email ?? null },
    profile: profile as Profile,
  };
}

/** Server-side guard: requires a logged-in user, optionally with one of the given roles. */
export async function requireAuth(roles?: AppRole[]): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  if (roles && !roles.includes(ctx.profile.role)) redirect("/dashboard");
  return ctx;
}

