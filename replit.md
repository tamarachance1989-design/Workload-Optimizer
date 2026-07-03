# Workload Optimizer

A task manager and workload analytics app that helps you see your workload at a glance, catch overload before it happens, and stay in control of your schedule.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000, routed at `/api`)
- `pnpm --filter @workspace/workload-optimizer run dev` — run the frontend (routed at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite, Recharts for charts

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for the API contract (tasks CRUD, capacity, insights endpoints)
- `lib/db/src/schema/tasks.ts`, `lib/db/src/schema/capacity.ts` — DB schema (tasks table, day-of-week capacity table)
- `artifacts/api-server/src/routes/` — Express routes: `tasks.ts`, `capacity.ts`, `insights.ts`
- `artifacts/workload-optimizer/src/pages/` — frontend pages: Dashboard (`/`), Tasks (`/tasks`), Settings (`/settings`)

## Architecture decisions

- Insights (summary, schedule outlook, priority/category breakdowns, recommendations) are computed server-side in `insights.ts` from tasks + capacity rather than duplicated in the frontend.
- Capacity is modeled per day-of-week (0-6), not per calendar date, so a user sets a recurring weekly schedule once.
- Drizzle `timestamp()` columns return native `Date` objects, but generated Zod response schemas expect ISO strings — route handlers must serialize dates before `.parse()` (see gotcha below).

## Product

- **Dashboard**: "Command Center" view — open/overdue/completed task counts, completion rate, 7-day scheduled-hours-vs-capacity chart, priority and category breakdowns, and auto-generated recommendations/warnings (e.g. overdue tasks, overloaded days).
- **Tasks**: full CRUD task list with status filtering, priority/category tags, due dates, and estimated hours.
- **Settings**: weekly capacity editor — set how many hours you can realistically work each day of the week.

## User preferences

- Calm, bold, "in-control" visual tone (Deep Green theme, Plus Jakarta Sans) — avoid generic gray/white default UI aesthetics.

## Gotchas

- Any route returning a `timestamp()` DB column must convert `Date` → ISO string (`.toISOString()`) before validating against the generated Zod response schema, or it will throw a 500 ZodError at runtime (types won't catch this).
- Run `pnpm run typecheck:libs` after changing `lib/db` schema files before typechecking artifacts that import from `@workspace/db` — otherwise stale declarations cause false "missing export" errors.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
