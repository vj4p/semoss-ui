# AGENTS.md - @semoss/ui Component Library

> **Inherits from:** [root AGENTS.md](../../AGENTS.md): non-negotiables, task skills, and [standards](../../docs/README.md#standards).

## Purpose

The single source of truth for design: shadcn/ui and Radix primitives styled with Tailwind CSS v4
(CSS-first; there is no `tailwind.config.*`). Tokens live in
[src/styles/globals.css](src/styles/globals.css); components live in [src/next/](src/next/), and
`src/next/index.ts` is the inventory. To add or change a component, use
[build-component](../../skills/build-component.skill.md).

## Boundaries

- **Never import `@semoss/utility`**, and own no store: components keep state in React
  (`useState`, context, controlled props).
- Consumers import only from `@semoss/ui/next`, and add `@import "@semoss/ui/globals.css";` once
  at the top of each app's `index.css`.
- The `@/*` alias (`@/lib/utils`) is internal to this package. Consumers never use it.
- Exception to the root rule: related components share a file (`Card`, `CardHeader`, `CardContent`).

## Invariants

- **Tokens:** a new token needs light (`:root`) and dark (`.dark`) values plus an `@theme inline`
  mapping, and changes every app. There is no `info` token; propose one before inventing blue
  status styling. Exceptions follow the [carve-outs](../../docs/standards/ui.md#carve-outs).
- **Reuse existing `cva` variant names**; never add synonyms. Every part carries `data-slot`, and
  `className` goes last in `cn()`.
- Peer dependency versions stay in sync with consuming packages. Never edit `dist/`. Be careful
  with `src/next/index.ts`, `src/index.ts`, `vite.config.ts`, and `components.json`: they affect
  every consumer.

## Validation

```bash
pnpm exec biome check libs/ui
pnpm --filter @semoss/ui build
```

Then check the change in a consumer (`pnpm --filter @semoss/playground dev`).

## Reference

- [DESIGN.md](../../DESIGN.md) for composition, and the
  [styling standard](../../docs/standards/ui.md#styling) for class usage
- [build-component](../../skills/build-component.skill.md) for the authoring pattern

## Fork overrides (UI refresh)

Where this section differs from the rest of this file, **it wins**.

| Token | Utilities | Use |
|---|---|---|
| `primary` / `primary-foreground` | `bg-primary`, `ring-primary` | Brand blue **fills** (buttons, selection); white text on it is 6.63:1 in light and 4.66:1 in dark |
| `primary-text` | `text-primary-text` | Links and text-only primary accents. Same blue in light; a lighter blue in dark so text stays AA |
| `canvas` | `bg-canvas` | App background behind panels (`bg-card`) |
| `destructive` / `-foreground` / `-tint` | `text-destructive`, `bg-destructive-tint` | Errors, dangerous actions |
| `success` / `-foreground` / `-tint` | `text-success`, `bg-success-tint` | Success/positive status |
| `warning` / `-foreground` / `-tint` | `text-warning`, `bg-warning-tint` | Warning/caution status |
| `info` / `-foreground` / `-tint` | `text-info`, `bg-info-tint` | Neutral informational callouts (replaces `blue-*`) |

- Status colors are `destructive`, `success`, `warning` and `info`. Each text color is AA on `background` and `card`
  in both themes; `globals.contrast.spec.ts` asserts every pairing (text 4.5:1, focus ring 3:1) and fails the build
  when a token change breaks one.
- **Radius**: a fixed scale, `rounded-sm/md/lg/xl` = 6/8/12/16px. Controls 8px, panels (`Card`) 12px, overlays
  (`Dialog`) 16px; fully round only for chips and avatars.
- **Fonts**: `--font-sans` (Geist Variable), `--font-mono` (Geist Mono Variable), self-hosted through
  `@fontsource-variable/*` and imported by `globals.css`; nothing loads from a CDN. Do not override `font-family` in an app.
- **Theming**: `ThemeProvider`, `useTheme` (`"dark" | "light" | "system"`), and `ThemeToggle` (an icon button with a
  Light / Dark / System menu; put one in every app's chrome). Every app stores the choice under
  `PLATFORM_THEME_STORAGE_KEY` (`smss-ui-theme`), passes `legacyStorageKeys={PLATFORM_LEGACY_THEME_KEYS}` so a choice
  stored under an old key is adopted, and shares it across open tabs and embedded frames through the `storage` event.
  Default is `system`. Colors that depend on the theme but cannot be a class use CSS `light-dark(<light>, <dark>)`.
- **Status**: `StatusBadge`, `STATUS_TEXT_CLASS`, `STATUS_LABELS`, `statusKindFromBackend` is the one status vocabulary
  (Queued, Running, Waiting on you, Done, Failed, Denied, Cancelled).
- **Composer**: `composerSurfaceClass` is the chat composer's surface, shared by the apps that have one.

