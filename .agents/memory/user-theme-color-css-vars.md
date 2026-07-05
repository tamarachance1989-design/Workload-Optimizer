---
name: Per-user theme color via CSS var overrides
description: How a user-adjustable accent color setting was implemented without needing multiple prebuilt themes or a rebuild per color.
---

## Decision

To let a user pick their own accent color (e.g. a choice of green-family hues) without maintaining N separate theme files:

- Persist a single value per user (e.g. `themeColor` enum/string) server-side.
- Define a small hue map client-side keyed by that value.
- Apply it at runtime by setting CSS custom properties (`--primary`, `--ring`, `--sidebar`, `--sidebar-accent`, `--chart-1/2`, etc.) on a root element from a small `ThemeApplier` component that reads the current user's preference — no rebuild, no separate CSS bundles per theme.

**Why:** Keeps the design system (shadcn/Tailwind CSS variables) as the single source of truth for color, so switching themes is just overriding variables already consumed everywhere, rather than duplicating component styles per theme.

**How to apply:** Any time a project wants "pick your accent color" as a user preference (not a full light/dark mode swap), prefer overriding the existing CSS variable set over introducing new theme classes or duplicate stylesheets.
