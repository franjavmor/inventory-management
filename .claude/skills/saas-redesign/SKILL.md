---
name: saas-redesign
description: Redesign a Vue 3 application's UI into a modern SaaS-style interface with a vertical left sidebar instead of a top nav bar, consistent spacing tokens, and a polished professional look. Use when the user asks to "redesign the UI", "add a sidebar", "move the nav to the left", "give it a SaaS look", "modernize the layout", or "make the spacing consistent" in a Vue 3 project.
---

# SaaS Redesign for Vue 3

Turns a Vue 3 app with a top navigation bar into a modern SaaS layout: a left sidebar, a slim content header, and a consistent token-based design system. This is a **presentation-only** change. It never alters data flow, API calls, routes, or i18n keys.

Reference files (read them when you reach the matching step):
- `references/design-tokens.md` - token spec and the `:root` block
- `references/sidebar-layout.md` - app shell, sidebar, responsive and a11y pattern
- `references/sweep-checklist.md` - per-file rules for views and components

## Guardrails

- Read the project's `CLAUDE.md` first and obey it. Its rules override anything here (palette, "no emojis", mandatory subagents for `.vue` files, public-repo warnings).
- If `CLAUDE.md` requires a specialist agent for creating or significantly modifying `.vue` files (for example `vue-expert`), delegate every `.vue` edit to it and give it the relevant reference file plus the approved plan.
- Keep the existing palette and fonts. Do not invent new brand colors. Derive tokens from colors already in the code.
- No emojis in the UI. Use inline SVG icons. Add no icon library or any other dependency.
- Keep every `router-link` target and every i18n key. Only move and restyle them.
- Do not touch `.npmrc`, lockfiles, or credentials. Do not commit unless asked. Prefer working on a branch.
- Document non-obvious layout logic (sticky offsets, grid math, breakpoints) with short comments.

## Workflow

### 1. Audit (read-only)

Locate and report:
- Root component (usually `src/App.vue`), router file, and the list of nav items with their routes and labels (and i18n keys).
- Everything in the top bar: logo, nav links, language switcher, profile menu, search, and so on.
- Sticky or fixed elements (filter bars, headers) and their `top` offsets.
- Where styles live (scoped `<style>` per file, global CSS, or a design system).
- Hardcoded colors, font sizes, paddings and radii. Count distinct values to show how inconsistent they are.
- Wide content that may break in a narrower content column (tables, SVG charts, multi-column grids).

### 2. Plan (checkpoint)

Present a concise plan:
- Token set (see `design-tokens.md`), noting which existing colors map to which token.
- Sidebar structure: brand, nav items with icons, bottom-pinned controls.
- Where each top-bar element moves to.
- Files to touch, grouped by shell, shared components, and views.
- Risks (sticky offsets, wide tables, modals, charts).

**Stop and get approval before editing any file.** Use ExitPlanMode if in plan mode, otherwise ask the user directly.

### 3. Apply (in this order)

1. **Tokens.** Add the `:root` variables to a global stylesheet, or to an unscoped `<style>` in the root component if there is none.
2. **Shell.** Rewrite the root component template and styles to the sidebar layout (`sidebar-layout.md`). Keep the `<router-view />` and all existing links.
3. **Re-seat controls.** Move the language switcher and profile menu into the sidebar footer (or the content header), and fix any dropdowns that open in the wrong direction. Update the sticky filter bar's `top` to the new header height (or 0 if there is no header).
4. **Sweep.** Go through each view and component using `sweep-checklist.md`. Replace magic numbers with tokens, unify cards, tables, buttons, inputs and modals. Do one file at a time and keep the diff focused on styles.

### 4. Verify

- Start the app (use the project's start skill or `npm run dev`).
- With Playwright MCP (or the project's mandated browser tool), screenshot every route at about 1440px and about 768px wide.
- Check: active nav item matches the route, no horizontal page overflow, sticky bars do not overlap content, dropdowns and modals are not clipped, console has no new errors.
- Run `npm run build` and confirm it passes.
- Stop only the servers you started.

### 5. Report

Summarize the files changed, the tokens added, the screenshots taken (with their paths), and anything you left alone on purpose. Offer to commit, but do not do it unprompted.
