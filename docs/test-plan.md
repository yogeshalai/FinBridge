# FinBridge — Test Plan

This document is the single source of truth for what FinBridge tests
and how to run the suite.

## Stack

| Layer        | Tool                     | Where                  |
| ------------ | ------------------------ | ---------------------- |
| Unit         | Vitest + Testing Library | `tests/unit/*`         |
| API / route  | Vitest (mocks Supabase + Anthropic) | `tests/api/*`  |
| E2E          | Playwright (Chromium + mobile profile) | `tests/e2e/*` |

## Commands

```bash
npm run test            # Vitest — unit + API in jsdom
npm run test:watch      # Vitest watch mode
npm run test:coverage   # Vitest with V8 coverage report (text + html)
npm run test:e2e        # Playwright headless
npm run test:e2e:ui     # Playwright UI mode (debug)
npm run test:all        # both suites
```

The Playwright config auto-starts `npm run dev` on port 3000 if no
`E2E_BASE_URL` is set, and reuses an already-running dev server.

## Coverage targets

| Module                          | Goal |
| ------------------------------- | ---- |
| `src/lib/utils.ts`              | 95%+ |
| `src/lib/ai/extract-invoice.ts` | 90%+ (parser branches) |
| `src/lib/roles.ts`              | 100% |
| `src/app/api/extract/route.ts`  | 80%+ (happy + 3 error paths) |
| `src/app/api/assistant/route.ts`| 80%+ |

## Test matrix

### TC-01 · Utilities

| ID       | Spec                                                       | Type | File                            |
| -------- | ---------------------------------------------------------- | ---- | ------------------------------- |
| U-01.1   | `cn` merges Tailwind classes, last wins                    | Unit | `tests/unit/utils.test.ts`      |
| U-01.2   | `cn` ignores falsy values + supports object syntax         | Unit | "                               |
| U-01.3   | `formatCurrency` outputs INR with the ₹ symbol             | Unit | "                               |
| U-01.4   | `formatCurrency` returns em-dash for null/undefined/NaN    | Unit | "                               |
| U-01.5   | `formatCurrency` supports USD via param                    | Unit | "                               |
| U-01.6   | `formatDate` / `formatDateTime` format ISO inputs          | Unit | "                               |
| U-01.7   | `initials` returns up to 2 upper-cased letters, "U" default| Unit | "                               |
| U-01.8   | `bytesToReadable` formats B/KB/MB/GB                       | Unit | "                               |
| U-01.9   | `clamp` clamps within range                                | Unit | "                               |
| U-01.10  | `STATUS_LABEL` & `STATUS_TONE` cover all 5 statuses        | Unit | "                               |

### TC-02 · AI extraction parser

| ID      | Spec                                                       | Type | File                                       |
| ------- | ---------------------------------------------------------- | ---- | ------------------------------------------ |
| AI-02.1 | Parses a clean JSON response from Claude                   | Unit | `tests/unit/ai-extract-parser.test.ts`     |
| AI-02.2 | Strips \`\`\`json code fences                              | Unit | "                                          |
| AI-02.3 | Recovers a JSON object wrapped in prose                    | Unit | "                                          |
| AI-02.4 | Coerces "₹1,71,100" / "0.92" strings into numbers          | Unit | "                                          |
| AI-02.5 | Defaults `confidence` to 0.5 when missing                  | Unit | "                                          |
| AI-02.6 | Returns `confidence: 0` + notes on garbage input           | Unit | "                                          |
| AI-02.7 | Preserves `line_items[]` structure                         | Unit | "                                          |

### TC-03 · Roles & RBAC helpers

| ID      | Spec                                                       | Type | File                          |
| ------- | ---------------------------------------------------------- | ---- | ----------------------------- |
| R-03.1  | `ROLE_LABEL` defined for every `AppRole`                   | Unit | `tests/unit/roles.test.ts`    |
| R-03.2  | `ROLE_HOME` returns a path starting with `/` for every role| Unit | "                             |
| R-03.3  | Accountant lands on `/review`                              | Unit | "                             |
| R-03.4  | Uploader lands on `/upload`                                | Unit | "                             |

### TC-04 · UI primitives

| ID      | Spec                                                | Type | File                              |
| ------- | --------------------------------------------------- | ---- | --------------------------------- |
| UI-04.1 | `<Button>` renders all 8 variants without crashing  | Unit | `tests/unit/ui-primitives.test.tsx` |
| UI-04.2 | `<Button>` fires onClick and respects disabled      | Unit | "                                 |
| UI-04.3 | `<Badge>` renders children                          | Unit | "                                 |
| UI-04.4 | `<Input>` accepts user typing                       | Unit | "                                 |
| UI-04.5 | `<FinanceLoader>` renders message + rupee glyph     | Unit | `tests/unit/finance-loader.test.tsx` |
| UI-04.6 | `<FinanceSpinner>` accepts className                | Unit | "                                 |

### TC-05 · POST /api/extract

| ID      | Scenario                                                                     | Expected status | File                          |
| ------- | ---------------------------------------------------------------------------- | --------------- | ----------------------------- |
| EX-05.1 | Empty body                                                                   | 400             | `tests/api/extract.test.ts`   |
| EX-05.2 | Happy path with `documentId` — returns transaction + extraction              | 200             | "                             |
| EX-05.3 | `documentId` references a missing document                                   | 404             | "                             |
| EX-05.4 | Supabase Storage download fails                                              | 500             | "                             |
| EX-05.5 | Inline `base64` + `mediaType` + `companyId` (no `documentId`)                | 200             | "                             |
| EX-05.6 | Invalid `type` enum                                                          | 400             | "                             |

### TC-06 · POST /api/assistant

| ID      | Scenario                                              | Expected status | File                            |
| ------- | ----------------------------------------------------- | --------------- | ------------------------------- |
| AS-06.1 | Valid question                                        | 200             | `tests/api/assistant.test.ts`   |
| AS-06.2 | Empty question                                        | 400             | "                               |
| AS-06.3 | Question longer than 500 chars                        | 400             | "                               |
| AS-06.4 | Accepts optional `history` of valid roles             | 200             | "                               |
| AS-06.5 | Rejects history with disallowed `role` value          | 400             | "                               |

### TC-07 · Landing page (E2E)

| ID      | Spec                                                  | Type | File                          |
| ------- | ----------------------------------------------------- | ---- | ----------------------------- |
| L-07.1  | Hero heading + Start free + Try the demo CTAs visible | E2E  | `tests/e2e/landing.spec.ts`   |
| L-07.2  | Top nav "Sign in" links to /login                     | E2E  | "                             |
| L-07.3  | Top nav "Get started" links to /signup                | E2E  | "                             |
| L-07.4  | AI extraction showcase section renders                | E2E  | "                             |
| L-07.5  | Mobile viewport renders hero (Pixel 7)                | E2E  | "                             |

### TC-08 · Auth pages (E2E)

| ID      | Spec                                                  | Type | File                       |
| ------- | ----------------------------------------------------- | ---- | -------------------------- |
| A-08.1  | Login form renders with demo persona shortcuts        | E2E  | `tests/e2e/auth.spec.ts`   |
| A-08.2  | Clicking a persona pre-fills the email field          | E2E  | "                          |
| A-08.3  | Invalid credentials don't crash the UI                | E2E  | "                          |
| A-08.4  | Signup page renders inputs + CTA                      | E2E  | "                          |
| A-08.5  | /dashboard while unauthenticated redirects to /login  | E2E  | "                          |

### TC-09 · Dashboard flows (E2E)

> These need a working Supabase + the demo seed. Gate them with
> `E2E_RUN_AUTH=1`.

| ID      | Spec                                                       | Type | File                                  |
| ------- | ---------------------------------------------------------- | ---- | ------------------------------------- |
| D-09.1  | Uploader signs in → lands on dashboard/upload              | E2E  | `tests/e2e/dashboard-flow.spec.ts`    |
| D-09.2  | Sidebar navigates to Upload Center                         | E2E  | "                                     |
| D-09.3  | Accountant sees Review Queue tabs (Pending/Accepted/Rejected) | E2E | "                                  |
| D-09.4  | AI Assistant accepts a question without UI crash           | E2E  | "                                     |
| D-09.5  | Sidebar click shows the financial loader transition        | E2E  | "                                     |
| D-09.6  | Avatar menu → Sign out → /login                            | E2E  | "                                     |

### TC-10 · Accessibility smoke (E2E)

| ID       | Spec                                          | Type | File                                |
| -------- | --------------------------------------------- | ---- | ----------------------------------- |
| AX-10.1  | Landing has at least one h1                   | E2E  | `tests/e2e/accessibility.spec.ts`   |
| AX-10.2  | Login form inputs are labelled                | E2E  | "                                   |
| AX-10.3  | Buttons have accessible names                 | E2E  | "                                   |
| AX-10.4  | 404 page has a "back to FinBridge" CTA        | E2E  | "                                   |

## Manual exploratory checklist

For the live demo dry-run, in addition to automation:

- [ ] Upload a PNG invoice → confirm extraction confidence ≥ 0.7
- [ ] Upload a PDF salary register → confirm correct document type stored
- [ ] Reject a transaction with a reason → uploader sees in-app notification
- [ ] Approve a transaction → uploader sees realtime notification within 2s
- [ ] As `firm_admin`, add a company → payment heads auto-seed for the chosen business type
- [ ] As `platform_admin`, add a new firm → it appears in /firms
- [ ] Refresh the assistant page mid-stream → no console errors
- [ ] Toggle dark/light theme on the dashboard → no FOUC
- [ ] Cross-tenant RLS check: as `admin@acme.demo`, try a direct fetch of another firm's `transactions` (expect 0 rows)

## Adding new tests

1. Pure logic → `tests/unit/*.test.ts(x)`
2. Server routes → `tests/api/*.test.ts` (mock Supabase + Anthropic via `vi.mock`)
3. User-visible behaviour → `tests/e2e/*.spec.ts`
4. Update this matrix in the same PR
