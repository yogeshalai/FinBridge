# FinBridge — Setup Guide

A no-frills, copy-paste-friendly setup path. Should take 10 minutes.

## 0. Prereqs

- Node.js 20+ and npm
- Free Supabase account → https://supabase.com
- Anthropic API key → https://console.anthropic.com

## 1. Clone & install

```bash
git clone <repo>
cd finbridge
npm install
cp .env.example .env
```

## 2. Create the Supabase project

1. New project on Supabase. Region close to you.
2. Settings → API → copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY`
3. Auth → Providers → keep Email enabled. Disable "Confirm email" for the
   hackathon demo (Settings → Auth → Email → "Enable email confirmations" off).

## 3. Run the SQL

In Supabase → SQL editor, run these in order (each ends with no errors):

1. [`supabase/schema.sql`](../supabase/schema.sql) — tables, enums, triggers.
2. [`supabase/rls.sql`](../supabase/rls.sql) — Row-Level Security.
3. [`supabase/storage.sql`](../supabase/storage.sql) — buckets + storage policies.
4. [`supabase/seed.sql`](../supabase/seed.sql) — demo firms, companies, transactions.

> Tip — if you have the Supabase CLI installed, you can run them all with
> `psql $DATABASE_URL -f supabase/schema.sql` etc.

## 4. Set Anthropic key

In `.env`:

```
ANTHROPIC_API_KEY=sk-ant-...
```

## 5. Seed the demo users

```bash
npm run db:seed
```

Creates the 5 demo accounts and links them to their firms/companies.

## 6. Run the app

```bash
npm run dev
```

Open http://localhost:3000.

## 7. Demo path (2 minutes)

| Step | As                     | Where         | What happens                            |
| ---- | ---------------------- | ------------- | --------------------------------------- |
| 1    | uploader@acme.demo     | /upload       | Drop an invoice PDF. Claude extracts it.|
| 2    | uploader@acme.demo     | /transactions | See the `ai_processed` transaction.     |
| 3    | reviewer@summitca.demo | /review       | Open it, tweak any field, approve.      |
| 4    | uploader@acme.demo     | bell icon     | Realtime "approved" notification.       |
| 5    | admin@acme.demo        | /assistant    | Ask "top expenses this month".          |
| 6    | reviewer@summitca.demo | /reports      | Upload a PDF MIS report.                |
| 7    | admin@acme.demo        | /reports      | Download the published report.          |

## Troubleshooting

- **"Profile not found" after signup** — the `on_auth_user_created` trigger
  in [supabase/schema.sql](../supabase/schema.sql) auto-creates a profile.
  Make sure you ran schema.sql successfully.
- **Storage upload fails with 401** — check that
  `supabase/storage.sql` was run, and the user's profile has a `company_id`
  matching the bucket path prefix.
- **AI extraction returns `confidence: 0`** — the file might be unreadable.
  Check the raw payload echoed back in `transactions.ai_raw.notes`.
- **Assistant errors** — verify `ANTHROPIC_API_KEY` and that you have access
  to the `claude-sonnet-4-6` and `claude-opus-4-7` models. You can override
  in `.env` with `ANTHROPIC_VISION_MODEL` / `ANTHROPIC_CHAT_MODEL`.
