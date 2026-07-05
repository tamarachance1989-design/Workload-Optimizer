---
name: Session-based auth + password expiry pattern
description: How real username/password auth with forced periodic password rotation was implemented for a small full-stack app without external auth providers.
---

## Decision

For apps needing real username/password login plus a forced password-change policy (e.g. "must change every N days"), use:

- `express-session` for auth state, not JWT — simpler for a same-origin monorepo app, and session revocation is trivial (just destroy the session).
- Node's built-in `crypto.scryptSync` for password hashing instead of `bcrypt`/`argon2`.
- A server-computed `mustChangePassword` boolean derived from `passwordChangedAt` + expiry window, returned as part of the user payload — never trust a client-side timer for this.
- Middleware that blocks all authenticated routes except `change-password`/`logout`/`me` with a distinct error code (e.g. `PASSWORD_EXPIRED`) when expired, so the frontend can route to a dedicated "you must change your password" screen instead of erroring generically.

**Why:** `bcrypt`/`argon2` are native modules that can fail to compile in some sandboxed/Nix environments; `scrypt` is in Node core and avoids that entire class of environment problems. Computing expiry server-side (not just at login) ensures a stale client session gets forced to rotate mid-session too, not just at next login.

**How to apply:** When a project needs "real" auth (not OAuth/SSO) plus a compliance-style password rotation requirement, reach for this pattern before reaching for a heavier auth library or external service.
