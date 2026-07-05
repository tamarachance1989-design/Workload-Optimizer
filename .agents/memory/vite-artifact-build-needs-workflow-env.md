---
name: Vite artifact build fails from bash
description: Why running `pnpm --filter <artifact> run build` directly from a shell command fails, and what to do instead.
---

## Observation

Running a Vite artifact's `build` script directly via bash fails with `PORT environment variable is required but was not provided` (or similar), even when the code is correct and `typecheck` passes cleanly.

**Why:** The artifact's `vite.config.ts` expects `PORT`/`BASE_PATH` env vars that are normally injected by the Replit workflow runner, not present in a bare shell invocation.

**How to apply:** Don't treat a bash `build` failure as a code problem by itself. Verify correctness with `pnpm --filter <artifact> run typecheck` (or the full `pnpm run typecheck`) and by checking the already-running workflow/dev server in the preview, rather than chasing the `build` command through bash.
