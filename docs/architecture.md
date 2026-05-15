# FinBridge — Architecture

## High-level

```
 ┌──────────────────┐      drag-drop      ┌──────────────────┐
 │ Company / Uploader│ ───────────────────▶│ Next.js (RSC)    │
 │  (web + PWA)      │                     │ /upload          │
 └──────────────────┘                     └────────┬─────────┘
                                                    │
                                                    │ multipart upload
                                                    ▼
                                          ┌──────────────────┐
                                          │ Supabase Storage │
                                          │  (RLS-bucketed)  │
                                          └────────┬─────────┘
                                                    │ signed URL
                                                    ▼
                                          ┌──────────────────┐
                                          │ POST /api/extract│
                                          │ Server Action    │
                                          └────────┬─────────┘
                                                    │ base64 / pdf
                                                    ▼
                                          ┌──────────────────┐
                                          │ Claude Opus 4.7  │
                                          │ Vision Extraction│
                                          └────────┬─────────┘
                                                    │ structured JSON
                                                    ▼
                                          ┌──────────────────┐
                                          │ Postgres (tx)    │
                                          │ ai_processed →   │
                                          │ under_review →   │
                                          │ accepted/rejected│
                                          └────────┬─────────┘
                                                    │ realtime
                                                    ▼
                                          ┌──────────────────┐
                                          │ Accountant       │
                                          │ /review/[id]     │
                                          └──────────────────┘
```

## Data model

- `firms`           — accounting firms (tenants)
- `companies`       — client companies owned by a firm
- `profiles`        — auth.users mirror; carries role + firm_id + company_id
- `payment_heads`   — top-level categorization, configured per company
- `payment_sub_heads`
- `documents`       — raw uploaded files (one per upload)
- `transactions`    — derived/extracted financial records
- `reports`         — MIS files published by accountants
- `audit_logs`      — append-only history
- `notifications`   — realtime user-facing events

## Row-Level Security

Every tenant table enables RLS. Policies use three helpers:

- `auth_role()` — caller's role
- `auth_firm_id()` / `auth_company_id()` — caller's tenancy
- `can_access_company(uuid)` — encapsulates the platform/firm/company access logic

Storage objects use the same helper, applied to the first segment of the
object path which is always the company UUID.

## AI flows

- **Vision extraction** (`/api/extract`): downloads the document via the
  service role, sends it to Claude Opus 4.7 with a strict JSON schema, then
  inserts a `transactions` row in `ai_processed` status plus an audit log.
- **Finance assistant** (`/api/assistant`): RLS-scoped query fetches a slim
  view of recent transactions/reports/heads, sent to Claude Sonnet 4.6 as a
  `<context>` block. Claude answers in 1-3 lines.

## Frontend

- Next.js 15 App Router. Most pages are RSCs that hit Supabase via the SSR
  client. Interactive bits (forms, dropzones, the chat) are client components.
- Theme: shadcn/ui new-york + a custom CSS-variable palette with first-class
  dark mode.
- Animations via Framer Motion (page enter, list stagger, hover lifts).
- Charts via Recharts (responsive cash flow, donut).

## Notifications

Supabase Realtime channel filtered by `recipient_id`. The notification bell
listens for inserts and updates count in place. The review API inserts
notifications when a transaction transitions states.
