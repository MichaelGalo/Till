# Financial Dashboard 2.0 — Modern Rewrite

## Context

The repo contains four standalone vanilla HTML/CSS/JS personal-finance tools (~5,200 LOC total), each self-contained with duplicated utilities and a shared dark-indigo design language: **debt-payoff** (amortization, 3 debts), **fire-dashboard** (Coast FIRE calculator), **income-percentage-tracker** (50/30/20 budget), **net-worth-tracker** (asset categories + localStorage). This is the 1.0 beta.

Goal: preserve 1.0 untouched, and build **2.0** — a unified, SaaS-ready app with a Next.js frontend and a FastAPI backend, each destined for its own Cloud Run service, backed by serverless Postgres (Neon). Decisions: personal-use first but SaaS-ready schema; faithful port of the 4 tools; keep the dark high-contrast design with **subtle retro-console accents** (JetBrains Mono for numbers/labels, Inter body); generic "Financial Dashboard" branding for now; **deployment deferred to a later session** (build locally + Docker-ready); **no data migration** from 1.0 localStorage (fresh start).

## Target layout

```
financial-dashboard/
├── .gitignore
├── README.md
├── 1.0/                          # frozen originals (moved, untouched)
│   ├── debt-payoff/
│   ├── fire-dashboard/           # its stray .git DELETED before root git init
│   ├── income-percentage-tracker/
│   └── net-worth-tracker/
└── 2.0/
    ├── web/                      # Next.js 15, App Router, TS, Tailwind v4
    ├── api/                      # FastAPI, SQLAlchemy 2 async, Alembic
    └── docker-compose.yml        # validates containers locally (deploy later)
```

## Stack decisions

- **Web**: Next.js 15 (App Router, TypeScript, `output: 'standalone'`), Tailwind CSS v4 (1.0 tokens mapped via `@theme`), Zustand 5 (+`persist` to localStorage), **react-chartjs-2 + Chart.js 4.4** — 1.0 chart configs port nearly verbatim for pixel-faithful parity. Charts are `'use client'` components with one-time registration in `components/charts/registry.ts`, `maintainAspectRatio: false` inside fixed-height cards.
- **Fonts**: `next/font` — Inter (body) + JetBrains Mono (stat values, numeric readouts, section labels) = the retro-console accent.
- **API**: Python 3.12, FastAPI ≥0.115, Pydantic v2, SQLAlchemy 2.0 async + asyncpg, Alembic, pytest + httpx.
- **DB**: Neon Postgres (free tier, pooled endpoint). Local fallback: `docker run postgres:16`.
- **Tests**: Vitest for the finance math lib (parity fixtures vs 1.0 outputs).

## Web app structure (`2.0/web/src/`)

```
app/
  layout.tsx                # fonts, dark theme, AppShell
  page.tsx                  # landing: four tool cards
  globals.css               # @theme tokens (bg #09090f, surface #111118,
                            #  border #22223a, text #e4e6f0, accent #6366f1,
                            #  green #34d399, red #f43f5e), slider styles
  tools/net-worth/page.tsx
  tools/debt-payoff/page.tsx
  tools/coast-fire/page.tsx
  tools/budget/page.tsx
components/
  shell/                    # AppShell, SideNav (docs-style tool list), TopHeader
  ui/                       # Card, StatCard, StatusPill, Banner, CurrencyInput,
                            # SliderInput, ChartCard, SegmentedToggle, LineItemRow
  charts/                   # LineChart.tsx, DoughnutChart.tsx (dark defaults)
lib/
  format.ts                 # formatCurrency, formatCurrencyCompact, parseCurrency, formatPct
  finance/amortization.ts   # monthlyRate, buildSchedule (from debt-payoff/js/app.js)
  finance/coastFire.ts      # toRealRate, futureValue, coastNumber (from fire-dashboard/js/app.js)
  finance/budget.ts         # getStatus, group logic, tax math (from income-percentage-tracker/js/app.js)
  finance/netWorth.ts       # sumLineItems, calcHomeEquity (from net-worth-tracker/js/app.js)
  finance/__tests__/        # Vitest parity fixtures
  constants/                # CATEGORIES, GROUPS, colors, per-tool defaults
  api/client.ts             # fetch wrapper, attaches X-API-Key
stores/                     # one Zustand store per tool (raw inputs only;
                            # derived values computed via lib/finance in selectors)
```

State model: stores hold raw inputs; schedules/coast numbers/statuses are derived at render via pure functions — replaces 1.0's debounced `updateAll`. `CurrencyInput` keeps an internal string state (raw while focused, formatted on blur) and emits parsed numbers, mirroring 1.0 `setupCurrencyInput` semantics.

## API structure (`2.0/api/app/`)

`main.py` (CORS: `FRONTEND_ORIGIN`, `/healthz`), `config.py` (pydantic-settings), `db.py` (async engine/session), `deps.py` (**auth stub**: optional `X-API-Key` → resolves to seeded default user; swapping in real auth later — Supabase Auth or Clerk — replaces this one dependency), `models/` + `schemas/` + `routers/snapshots.py`, `routers/scenarios.py`, `tests/`.

Endpoints:
- `GET/POST /api/net-worth/snapshots` (list = history by `as_of_date`; POST upserts by date), `/latest`, `GET/PUT/DELETE .../{id}`
- `GET/POST /api/tools/{tool_slug}/scenarios` + item CRUD; scenario named `"default"` = autosaved working state per tool.

## Schema (JSONB-heavy, SaaS-ready)

```sql
users (id uuid PK, email text unique nullable, created_at)
  -- seed migration inserts a default personal user (fixed UUID in config)

net_worth_snapshots (id, user_id FK, as_of_date date, data jsonb,
  net_worth numeric(14,2),   -- denormalized for cheap history charting
  timestamps, UNIQUE(user_id, as_of_date))

tool_scenarios (id, user_id FK, tool_slug text, name text default 'default',
  payload jsonb, schema_version int default 1, timestamps,
  UNIQUE(user_id, tool_slug, name))
```

JSONB over normalization: tools read/write whole documents, shapes will evolve, no cross-row queries needed at this scale. `user_id` filters on every query from day one = the SaaS-readiness contract. The denormalized `net_worth` column enables the flagship 2.0-only feature: a **net worth over time** history chart.

## Phases

- **A. Restructure + scaffold** — `mv` the four tool dirs into `1.0/`; **delete `1.0/fire-dashboard/.git` first** (one stale checkpoint commit, no value; left in place it becomes an empty gitlink); `git init` at root, `.gitignore` (node_modules, .next, __pycache__, .venv, .env*, .DS_Store, .claude/settings.local.json), initial commit = pristine 1.0 snapshot; `create-next-app` in `2.0/web`; FastAPI skeleton with `/healthz`. Verify: both dev servers boot.
- **B. Design system + app shell** — tokens, fonts, AppShell (sticky header, left nav, content grid), core `ui/` components, chart wrappers, landing page. Verify: side-by-side visual check against 1.0 pages.
- **C. Math lib + tests** — port `format.ts` + four `finance/` modules as pure TS; Vitest fixtures with expected values captured from running the 1.0 functions (e.g. `buildSchedule(12000, 22.9, 350)` total interest/months; `coastNumber` knowns; budget status boundaries). Verify: `npx vitest run` green.
- **D. Port tools**, order **coast-fire → debt-payoff → budget → net-worth**: the two pure calculators prove the component kit (sliders, currency inputs, line charts); budget adds the doughnut + status grid; net-worth lands last, immediately before persistence wiring — no throwaway plumbing. Each: page + store + comparison pass vs 1.0 with identical inputs.
- **E. API + DB wired to net worth** — models, Alembic initial migration + default-user seed, snapshots router, auth stub, CORS; net-worth store sync (load latest on mount, debounced save, explicit "Save snapshot as of date"). Verify: curl CRUD round-trip; browser refresh persists; history endpoint ordered.
- **F. Scenario persistence for the other three tools** — scenarios router + per-store sync via the `"default"` scenario. Verify: change inputs → reload → restored.
- **G. Containerization (local only)** — two Dockerfiles (web: multi-stage node:22-alpine, standalone output; api: python:3.12-slim + uvicorn on `$PORT`), `docker-compose.yml` (web + api + postgres) smoke test. **Cloud Run deploy itself is deferred to a later session**; Dockerfiles keep it a `gcloud run deploy --source` away. Note for then: `NEXT_PUBLIC_API_URL` bakes at build time; use Neon pooled endpoint + Secret Manager for `DATABASE_URL`.

## Verification

- **Math parity**: Vitest fixtures per finance module (Phase C) — the contract that 2.0 computes what 1.0 did.
- **Visual/behavioral parity**: open `1.0/<tool>/index.html` beside `localhost:3000/tools/<tool>` with identical inputs; compare banners, stats, chart shapes, status pills.
- **API**: pytest with httpx AsyncClient + curl scripts per endpoint against local Postgres/Neon dev branch.
- **Containers**: `docker compose up` → hit web on :3000, `curl :8000/healthz`, save a snapshot, confirm the row.

## Key 1.0 source files (read when porting)

- `1.0/debt-payoff/js/app.js` — amortization engine + chart datasets
- `1.0/fire-dashboard/js/app.js` — coast FIRE math + trajectory series
- `1.0/income-percentage-tracker/js/app.js` — CATEGORIES/GROUPS, status + tax logic
- `1.0/net-worth-tracker/js/app.js` — category/home-equity logic, persistence shape
- `1.0/net-worth-tracker/css/styles.css` — canonical design tokens for `@theme`

## Risks / gotchas

- Delete `fire-dashboard/.git` **before** the root `git init` first commit.
- Chart.js needs client components + one-time registration; fixed-height ChartCard avoids resize loops.
- Neon free-tier cold starts stack with future Cloud Run scale-to-zero — use the pooled endpoint, small asyncpg pool.
- Controlled currency inputs are fiddly — internal string state, parse on change, format on blur.

## Execution cost & model choice (subscription plan)

Executing this plan writes roughly 40–60 files / ~8–12k lines. Rough token footprint: ~200–300k output tokens, a few million input tokens (mostly cached context re-reads) — several focused sessions on a $20/month plan.

Recommended execution model: **Sonnet 4.6**. The hard architectural decisions are already made and encoded above; execution is pattern-following (port math, repeat a component recipe four times), which Sonnet does well at the lowest usage burn — it stretches Pro-plan session/weekly limits ~4–5× further than Opus-class models. Escalate to Opus (or Fable) only for a genuinely stuck debugging session or a design decision this plan doesn't cover, then switch back with `/model`. Fable is the right tool for planning like this document, not for grinding out the port.
