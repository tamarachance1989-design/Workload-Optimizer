---
name: Drizzle timestamp columns vs Zod string schemas
description: Route handlers returning drizzle rows with timestamp() columns must serialize Date to ISO string before validating against OpenAPI/Zod response schemas.
---

When a DB schema column is defined with `timestamp("col_name")` (drizzle-orm/pg-core), the driver returns a native JS `Date` object for that field on select/insert/update `.returning()` results.

The OpenAPI spec (and its generated Zod response schemas via orval/api-spec codegen) typically declares date fields as `type: string, format: date-time`, which Zod validates as a plain string — not a `Date` instance. Calling `SomeResponseSchema.parse(rowFromDb)` on the raw row throws `ZodError: invalid_type, expected string, received date`, surfacing as a 500 on any endpoint returning that row (list, get, create, update).

**Why:** This is easy to miss because insert/update work fine until the response is serialized/validated — the bug only appears at the `.parse()` call in the route handler, not at the DB layer or in TypeScript types.

**How to apply:** In the route handler, map DB rows through a small serializer that converts `Date` fields to `.toISOString()` before passing to the Zod response schema's `.parse()`. Apply this consistently across all routes returning that table (list, get-by-id, create, update) — not just the first one you test.
