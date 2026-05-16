# FinBridge — AI-powered Multi-Tenant Financial Data Exchange

> Built for the **FinBridge Hackathon**. A modern SaaS that connects mid-sized
> businesses with their accounting firms — and lets Claude do the heavy
> lifting on data entry, review and reporting.

![architecture](./docs/architecture.svg)

---

## ✨ What it does

1. **Companies upload** financial documents — invoices, payment receipts,
   salary registers, bank statements.
2. **Claude Vision (Opus 4.7)** extracts each document into structured JSON:
   vendor, GSTIN, invoice #, dates, line items, taxes, totals, smart
   category, and a confidence score.
3. **Accountants review** the extraction in a side-by-side UI, fix any
   field in one click, then approve or reject.
4. **MIS reports** are published back to the company; dashboards show
   cash flow, top categories, approval rate, and pending work.
5. **AI Finance Assistant (Sonnet 4.6)** answers questions like
   *"show unpaid invoices"* or *"top expenses this month"* — grounded in
   the user's real, RLS-scoped data.

---

## 🧱 Tech stack

| Layer        | Tech |
| ------------ | ---- |
| Frontend     | **Next.js 15** (App Router, RSC) · TypeScript · Tailwind · shadcn/ui · Framer Motion · Recharts · React Query |
| Auth & DB    | **Supabase** — Postgres, Auth, Storage, Realtime, **Row-Level Security** |
| AI           | **Claude Opus 4.7** (Vision) + **Claude Sonnet 4.6** (Assistant) via the official Anthropic SDK |
| Delivery     | **PWA-ready** shell (installable, offline-capable) · Vercel-ready hosting · middleware-refreshed sessions |

---

## 👥 Roles & multi-tenancy

| Role             | Can do |
| ---------------- | ------ |
| `platform_admin` | Onboard accounting firms; sees everything. |
| `firm_admin`     | Manage accountants; onboard client companies; configure payment heads. |
| `accountant`     | Review & approve transactions; publish MIS reports. |
| `company_admin`  | Upload financials; invite uploaders; view reports & dashboards. |
| `uploader`       | Upload documents only. |

Tenant isolation is enforced **at the database** by Postgres Row-Level
Security — see [supabase/rls.sql](./supabase/rls.sql). The same
`can_access_company()` helper backs both data and storage policies, so a
forgotten `WHERE` clause cannot leak data across firms.

---

## 📁 Project structure

```
finbridge/
├── src/
│   ├── app/
│   │   ├── (public)/login, signup       # Auth pages
│   │   ├── (dashboard)/                  # Authed app shell
│   │   │   ├── dashboard/                # Home, KPIs, charts, insights
│   │   │   ├── upload/                   # Drag-drop + Claude extraction
│   │   │   ├── review/[id]/              # Side-by-side review UI
│   │   │   ├── transactions/, reports/
│   │   │   ├── companies/, firms/, team/
│   │   │   ├── assistant/                # AI finance copilot
│   │   │   ├── audit/, settings/
│   │   ├── api/
│   │   │   ├── extract/                  # POST → Claude Vision extraction
│   │   │   └── assistant/                # POST → Claude chat with RAG
│   │   ├── auth/callback/                # Supabase OAuth callback
│   │   ├── page.tsx                      # Landing page
│   │   ├── layout.tsx, globals.css
│   │   └── middleware.ts                 # Session refresh + route guards
│   ├── components/
│   │   ├── ui/                           # shadcn primitives
│   │   ├── landing/                      # Hero, features, CTA, etc.
│   │   ├── dashboard/                    # Sidebar, topbar, charts, KPIs
│   │   ├── upload/                       # Dropzone + extraction pipeline
│   │   ├── review/                       # Editable extraction form
│   │   ├── transactions/, audit/         # MIS, audit, transactions UI
│   │   ├── reports/, companies/, firms/
│   │   └── assistant/                    # Chat UI
│   ├── lib/
│   │   ├── supabase/                     # Browser, server & admin clients
│   │   ├── ai/                           # Anthropic SDK + extract + chat
│   │   ├── auth.ts                       # requireAuth, RBAC helpers
│   │   ├── types.ts                      # Shared TS types
│   │   └── utils.ts                      # Formatting + status helpers
├── supabase/
│   ├── schema.sql                        # Tables, enums, triggers
│   ├── rls.sql                           # Row-Level Security policies
│   ├── storage.sql                       # Buckets + storage policies
│   └── seed.sql                          # Demo firms, companies, transactions
├── scripts/seed.ts                       # Creates demo auth users
├── docs/                                 # Architecture, setup, deck
└── README.md
```

---

## 🚀 Getting started

### 1. Prereqs

- Node 20+ and npm
- A Supabase project (free tier is fine)
- An **Anthropic API key**

> 🔑 **Need an Anthropic API key for the demo?**
> Ping me personally — **[YogeshAlai@rezolve.com](mailto:YogeshAlai@rezolve.com)** — and I'll share a working key
> for evaluation. Please don't commit the key, don't share it further, and
> use it only against the demo accounts listed below.

### 2. Install

```bash
git clone <this-repo>
cd finbridge
npm install
cp .env.example .env
```

Fill in `.env`:

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
ANTHROPIC_API_KEY=sk-ant-...
```

### 3. Provision Supabase

In the Supabase SQL editor, run **in order**:

1. `supabase/schema.sql`   — tables, enums, triggers, auto-profile creation
2. `supabase/rls.sql`      — Row-Level Security policies
3. `supabase/storage.sql`  — buckets + storage policies
4. `supabase/seed.sql`     — demo firms, companies, payment heads, transactions

Then create the demo users:

```bash
npm run db:seed
```

(this script uses your `SUPABASE_SERVICE_ROLE_KEY` to create the five demo
accounts and wire them to firms/companies).

### 4. Run

```bash
npm run dev
```

Visit <http://localhost:3000>.

---

## 🧪 Demo accounts

All passwords are `Demo@12345`.

| Email                        | Role           |
| ---------------------------- | -------------- |
| platform@finbridge.demo      | Platform admin |
| admin@summitca.demo          | Firm admin     |
| reviewer@summitca.demo       | Accountant     |
| admin@acme.demo              | Company admin  |
| uploader@acme.demo           | Uploader       |

---

## 🎬 Demo flow (2 minutes)

1. Sign in as `uploader@acme.demo`.
2. Go to **Upload Center**, drop a sample invoice (PDF or image).
3. Watch Claude extract vendor / GSTIN / line items / totals.
4. Open the auto-generated transaction in the review queue.
5. Sign in as `reviewer@summitca.demo` (in another browser).
6. Approve the transaction — watch the realtime notification reach the uploader.
7. Go to **Assistant**, ask: *"show me top expenses this month"*.

---

## 🤖 AI extraction prompt

See [src/lib/ai/extract-invoice.ts](./src/lib/ai/extract-invoice.ts). It:

- Sends the file as `image` or `document` content blocks.
- Asks Claude to return one JSON object only.
- Forces ISO-8601 dates and numeric amounts.
- Classifies into a fixed category vocabulary (Travel, Utilities, Salaries,
  Office Expenses, Subscriptions, Raw Materials, Logistics, Other).
- Returns a `confidence` score we surface in the review UI.

---

## 🔐 Security

- Supabase RLS scopes every row by tenant (`firms` → `companies` → `users`).
- Storage objects live under a `<company_id>/...` path; storage policies
  re-use the same `can_access_company()` helper as the data RLS.
- The service-role key is only used inside server routes
  (`src/lib/supabase/admin.ts`).
- The middleware refreshes Supabase sessions and gates non-public paths.
- The Anthropic API key never leaves the server — all Claude calls run from
  `/api/extract` and `/api/assistant` route handlers.

---

## 🛣️ What we'd build next

- **Installable PWA** — add-to-home-screen, offline upload queue, push
  notifications, app-like UX on iOS & Android (no app store needed).
- **Mobile camera capture** — scan an invoice on the road, auto-crop, ship
  straight to extraction.
- **Vector embeddings** — Supabase `pgvector` for richer assistant retrieval
  across a company's full history.
- **Direct integrations** — push approved entries to Zoho Books, Tally and
  QuickBooks from the review screen.
- **Auto-categorisation feedback loop** — accountants' corrections fine-tune
  category vocab and field priors per firm.
- **Multi-currency, multi-org consolidation** views for groups with several
  entities.
- **Audit-grade signed trail** — immutable, signed audit logs exportable for
  statutory audits.
- **WhatsApp / GST e-invoice** — drop invoices via a WhatsApp bot; auto-fetch
  GST e-invoice JSON when an IRN exists.

---

## 📬 Contact

Questions, demo credentials, an Anthropic API key, or just curious about
how it's built? Ping me — **[YogeshAlai@rezolve.com](mailto:YogeshAlai@rezolve.com)**.

---

Built with [Claude](https://www.anthropic.com/claude) and a lot of espresso.
