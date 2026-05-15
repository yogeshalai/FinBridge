# FinBridge — Architecture

A production-style hackathon SaaS. Three-tier multi-tenancy (Platform → Firm
→ Company), AI invoice extraction with Claude Vision, an accountant review
workflow and a finance copilot — all wired to Supabase with hardened RLS.

![FinBridge architecture diagram](./architecture.svg)

## Mermaid (editable view)

```mermaid
flowchart LR
    classDef tenant fill:#0b1020,stroke:#3b82f6,color:#f8fafc
    classDef web fill:#0f172a,stroke:#3b82f6,color:#f8fafc
    classDef ai fill:#1e1432,stroke:#a855f7,color:#f8fafc
    classDef data fill:#06231e,stroke:#10b981,color:#f8fafc
    classDef storage fill:#2a1b07,stroke:#f59e0b,color:#f8fafc

    subgraph Roles["1 · Tenants"]
        PA[Platform admin]:::tenant
        FA[Firm admin]:::tenant
        AC[Accountant]:::tenant
        CA[Company admin]:::tenant
        UP[Uploader]:::tenant
    end

    subgraph FE["2 · Next.js 15 · App Router"]
        Land[Landing / login / signup]:::web
        Dash[Dashboards · Upload · Review · Reports]:::web
        AI1[/review/[id] side-by-side/]:::web
        AI2[/assistant/]:::web
        MW[Middleware · session refresh]:::web
    end

    subgraph API["3 · API + AI services"]
        EX[POST /api/extract]:::web
        AS[POST /api/assistant]:::web
        Vision[Claude Opus 4.7 · Vision]:::ai
        Chat[Claude Sonnet 4.6 · Chat]:::ai
    end

    subgraph SB["4 · Supabase"]
        Auth[Auth · 5 roles]:::data
        PG[(Postgres + RLS)]:::data
        Stor[(Storage · 4 buckets)]:::storage
        RT((Realtime channel)):::data
    end

    PA & FA & AC & CA & UP --> FE
    Land --> Auth
    MW --> Auth
    Dash --> PG
    Dash --> Stor
    AI1 --> EX
    AI2 --> AS
    EX --> Vision
    EX --> PG
    EX --> Stor
    AS --> Chat
    AS --> PG
    PG -. postgres_changes .-> RT
    RT -. notifications .-> Dash
```

## Component responsibilities

### Frontend — `src/app/**`
- **(public)** — marketing landing, login, signup, OAuth callback.
- **(dashboard)** — protected app shell with sidebar + topbar + navigation
  provider. The `NavigationProvider` wraps the entire tree and gates the
  content area with a financial-themed loader the moment a sidebar link is
  clicked, so the user never stares at the previous page.
- **api/extract** — receives an uploaded document, calls Claude Vision,
  inserts a transaction in `ai_processed` state, writes audit + notifications.
- **api/assistant** — pulls RLS-scoped transaction context and asks Claude
  Sonnet a grounded question.
- **middleware.ts** — refreshes the Supabase session on every request and
  redirects unauthenticated users to `/login`.

### AI — `src/lib/ai/**`
- `extract-invoice.ts` — strict JSON-only system prompt; supports both
  `image/*` and `application/pdf` content blocks; defensive JSON parser that
  recovers from code-fenced or partial outputs.
- `assistant.ts` — slims the user's transactions/reports/heads to a compact
  `<context>` block, then asks Claude to answer in 1–3 lines.

### Database — `supabase/**`
| Object             | Purpose                                                    |
| ------------------ | ---------------------------------------------------------- |
| `firms`            | Accounting firms (top tenant)                              |
| `companies`        | Client companies owned by a firm                           |
| `profiles`         | Mirrors `auth.users`, carries role + firm_id + company_id  |
| `payment_heads`    | Configurable accounting heads per company                  |
| `payment_sub_heads`| Sub-categorization                                          |
| `documents`        | Raw uploaded files                                         |
| `transactions`     | Structured records (often derived from documents)          |
| `reports`          | MIS uploads from accountants                               |
| `audit_logs`       | Immutable activity history                                 |
| `notifications`    | User-facing realtime events                                |
| `categories`       | Smart category catalog (firm-scoped)                       |

### Row-Level Security
Every tenant table enables RLS. Policies use three helpers, all
`SECURITY DEFINER`:
- `auth_role()` — caller's role
- `auth_firm_id()` / `auth_company_id()` — caller's tenancy
- `can_access_company(uuid)` — encapsulates the platform/firm/company access
  logic

Storage policies re-use `can_access_company()` against the first segment of
each object's path (which is always the company UUID).

### Realtime
The dashboard subscribes to `notifications` filtered by `recipient_id`. The
API routes insert rows whenever a transaction transitions state — the
notification bell streams them in without a refresh.

## Key flows

### A. Upload → AI extraction → Review
1. Uploader drops a file in `/upload`.
2. Browser puts the file in Supabase Storage under
   `<company_id>/yyyy/mm/<uuid>-<filename>`.
3. Browser inserts a `documents` row.
4. Browser calls `POST /api/extract { documentId }`.
5. Server downloads the file with the service-role client, base64-encodes
   it, hands it to Claude Opus 4.7 with a strict JSON schema.
6. Server parses the response → inserts a `transactions` row in
   `ai_processed` state, writes an audit log, fires notifications to the
   firm's accountants.
7. Accountant opens `/review/[id]`, sees the original file alongside an
   editable extraction form, hits Approve.

### B. Finance assistant Q&A
1. User asks "top expenses this month" on `/assistant`.
2. `POST /api/assistant` runs three RLS-scoped queries (transactions,
   reports, heads) and passes a compact JSON slice to Claude Sonnet 4.6 as
   `<context>`.
3. Claude returns 1–3 lines of grounded answer. The UI streams it back into
   the chat.

## Why these choices?

- **Next.js 15 + RSC** — server components keep secrets server-side, ship
  zero JS for static pages, and stream interactive bits via client
  components.
- **Supabase** — auth + Postgres + storage + realtime out of one box, with
  RLS so multi-tenancy can't accidentally leak across firms.
- **Claude Opus for vision, Sonnet for chat** — Opus's accuracy matters on
  hand-written / low-quality invoices; Sonnet's latency matters in a chat
  loop.
- **Single Next app over a turborepo** — for hackathon scope, a single
  `src/lib/{ai,supabase,types,utils}` layout is faster to iterate than a
  packages monorepo and ships the same architectural boundaries.
