# LedgerLens

A small-business accounting app: scan/track income and expense transactions, see color-coded Balance Sheet and Income Statement reports, get reminded about bills due, and manage your books behind real username/password login.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000, routed at `/api`)
- `pnpm --filter @workspace/workload-optimizer run dev` — run the frontend (routed at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — session signing secret (app throws at startup if unset)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5, `express-session` for auth sessions
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite, Recharts for charts

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for the API contract (auth, transactions/documents, capacity, insights, reports endpoints)
- `lib/db/src/schema/users.ts` — users table (username, password hash, `themeColor`, `passwordChangedAt`)
- `lib/db/src/schema/transactions.ts`, `documents.ts` — scoped by `userId`; transactions carry `dueDate`/`paid` for expense bill tracking
- `artifacts/api-server/src/lib/passwords.ts` — scrypt password hashing + 90-day expiry logic
- `artifacts/api-server/src/lib/auth.ts` — `requireAuth` middleware, session typing, `serializeAuthUser`
- `artifacts/api-server/src/routes/` — Express routes: `auth.ts`, `transactions.ts`, `documents.ts`, `capacity.ts`, `insights.ts` (includes bills-due), `reports.ts` (income-statement, balance-sheet)
- `artifacts/workload-optimizer/src/lib/auth-context.tsx` — `AuthProvider`/`useAuth`
- `artifacts/workload-optimizer/src/lib/theme.ts` — `ThemeApplier` + `THEME_HUES` (green/teal/emerald/forest/sage) applied via CSS custom properties
- `artifacts/workload-optimizer/src/pages/` — `login.tsx`, `change-password.tsx`, `reports.tsx` (color-coded Income Statement + Balance Sheet), `settings.tsx` (theme picker + capacity), `transactions.tsx`, `scan.tsx`, dashboard

## Architecture decisions

- Auth is session-based (`express-session`), not JWT — passwords hashed with Node's built-in `scrypt` (no bcrypt, to avoid native compile issues).
- Password expiry: 90 days from `passwordChangedAt`. `mustChangePassword` is computed server-side; middleware blocks all routes except `/auth/change-password`, `/auth/logout`, `/auth/me` with a 403 `PASSWORD_EXPIRED` when expired. Frontend redirects to `/change-password` when `user.mustChangePassword`.
- Balance Sheet is intentionally simplified (no full double-entry ledger): cashOnHand = income − paid expenses; outstandingBills = unpaid expenses; totalAssets = cashOnHand; totalLiabilities = outstandingBills; equity = assets − liabilities.
- Bills-due classifies unpaid expense transactions with a `dueDate` into overdue / due-soon (within 7 days) / upcoming, surfaced via a dashboard banner.
- Theme color is persisted server-side per user (`themeColor`) and applied client-side by overriding `--primary`, `--ring`, `--sidebar`, `--sidebar-accent`, `--chart-1/2` CSS variables based on a hue map — no rebuild needed to switch themes.
- Insights/reports are computed server-side from transactions + capacity rather than duplicated in the frontend.
- Capacity is modeled per day-of-week (0-6), not per calendar date, so a user sets a recurring weekly schedule once.
- Drizzle `timestamp()` columns return native `Date` objects, but generated Zod response schemas expect ISO strings — route handlers must serialize dates before `.parse()` (see gotcha below).

## Product

- **Login/Register**: real username/password auth; forced password change every 90 days.
- **Dashboard**: task/workload command center plus a bills-due reminder banner (overdue/due-soon unpaid expenses).
- **Transactions**: income/expense ledger with vendor, category, date, amount, and (for expenses) due date + paid/unpaid status toggle.
- **Reports**: color-coded Income Statement (income vs. expenses by category, net income) and Balance Sheet (cash, outstanding bills, equity) in a dedicated Reports section.
- **Settings**: weekly capacity editor plus a user-adjustable theme color picker (green family: green/teal/emerald/forest/sage).

## User preferences

- Calm, bold, "in-control" visual tone — green theme by default (Deep Green, Plus Jakarta Sans), user-adjustable among green-family hues — avoid generic gray/white default UI aesthetics.

## Gotchas

- Any route returning a `timestamp()` DB column must convert `Date` → ISO string (`.toISOString()`) before validating against the generated Zod response schema, or it will throw a 500 ZodError at runtime (types won't catch this).
- Run `pnpm run typecheck:libs` after changing `lib/db` schema files before typechecking artifacts that import from `@workspace/db` — otherwise stale declarations cause false "missing export" errors.
- `pnpm --filter @workspace/workload-optimizer run build` fails from bash (missing `PORT`/`BASE_PATH`) — this is expected; use `typecheck` to verify, and rely on the running workflow/preview for a live build check.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
