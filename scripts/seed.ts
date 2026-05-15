/**
 * FinBridge seed helper.
 * Creates demo Supabase Auth users and wires their roles/firm/company.
 *
 * Usage:
 *   1. supabase db reset (or run supabase/schema.sql + rls.sql + storage.sql + seed.sql)
 *   2. set SUPABASE_SERVICE_ROLE_KEY + NEXT_PUBLIC_SUPABASE_URL in .env
 *   3. npm run db:seed
 */
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import WS from "ws";

// Node < 22 doesn't have a native WebSocket; Supabase's realtime client
// initializes one on startup even though this script never uses it.
if (typeof (globalThis as any).WebSocket === "undefined") {
  (globalThis as any).WebSocket = WS;
}

config({ path: ".env.local" });
config({ path: ".env" });

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
if (!URL || !KEY) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}
const sb = createClient(URL, KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const FIRM_SUMMIT = "11111111-1111-1111-1111-111111111111";
const COMPANY_ACME = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";

const USERS = [
  { email: "platform@finbridge.demo", full_name: "Priyanka Rao",   role: "platform_admin", firm_id: null,         company_id: null },
  { email: "admin@summitca.demo",     full_name: "Aarav Shah",     role: "firm_admin",     firm_id: FIRM_SUMMIT,  company_id: null },
  { email: "reviewer@summitca.demo",  full_name: "Neha Iyer",      role: "accountant",     firm_id: FIRM_SUMMIT,  company_id: null },
  { email: "admin@acme.demo",         full_name: "Karan Mehta",    role: "company_admin",  firm_id: FIRM_SUMMIT,  company_id: COMPANY_ACME },
  { email: "uploader@acme.demo",      full_name: "Riya Kapoor",    role: "uploader",       firm_id: FIRM_SUMMIT,  company_id: COMPANY_ACME },
] as const;

async function ensureUser(u: (typeof USERS)[number]) {
  // Check if exists
  const existing = await sb.auth.admin.listUsers({ perPage: 1000 });
  const found = existing.data.users.find((x) => x.email === u.email);
  if (found) {
    await sb.auth.admin.updateUserById(found.id, {
      password: "Demo@12345",
      email_confirm: true,
      user_metadata: { full_name: u.full_name, role: u.role },
    });
    return found.id;
  }
  const created = await sb.auth.admin.createUser({
    email: u.email,
    password: "Demo@12345",
    email_confirm: true,
    user_metadata: { full_name: u.full_name, role: u.role },
  });
  if (created.error) throw created.error;
  return created.data.user!.id;
}

async function ensureProfile(id: string, u: (typeof USERS)[number]) {
  await sb
    .from("profiles")
    .upsert(
      {
        id,
        email: u.email,
        full_name: u.full_name,
        role: u.role,
        firm_id: u.firm_id,
        company_id: u.company_id,
      },
      { onConflict: "id" },
    );
}

(async () => {
  console.log("→ Seeding FinBridge demo users…");
  for (const u of USERS) {
    const id = await ensureUser(u);
    await ensureProfile(id, u);
    console.log("   ✓", u.email, "→", u.role);
  }
  console.log("Done. Password for all demo users: Demo@12345");
})();
