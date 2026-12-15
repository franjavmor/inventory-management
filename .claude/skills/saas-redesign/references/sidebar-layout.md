# Sidebar Layout Pattern

## App shell

```
+-----------+--------------------------------------+
| Sidebar   | Content header (title, filters)      |
| 240px     +--------------------------------------+
| brand     |                                      |
| nav items | <router-view />  (scrolls)           |
| ...       |                                      |
| controls  |                                      |
+-----------+--------------------------------------+
```

Template skeleton (adapt names, keep the project's existing links, i18n calls and components):

```vue
<div class="app-shell" :class="{ 'sidebar-open': sidebarOpen }">
  <aside class="sidebar" aria-label="Primary">
    <div class="sidebar-brand"><!-- existing logo / title / subtitle --></div>

    <nav class="sidebar-nav" aria-label="Main navigation">
      <router-link v-for="item in navItems" :key="item.to" :to="item.to" class="nav-item">
        <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><!-- path --></svg>
        <span>{{ t(item.labelKey) }}</span>
      </router-link>
    </nav>

    <div class="sidebar-footer">
      <!-- existing LanguageSwitcher and ProfileMenu -->
    </div>
  </aside>

  <div class="content">
    <header class="content-header">
      <button class="menu-button" aria-label="Open navigation" @click="sidebarOpen = true">
        <svg viewBox="0 0 24 24" aria-hidden="true"><!-- hamburger --></svg>
      </button>
      <!-- page title and/or the existing filter bar -->
    </header>
    <main class="main-content"><router-view /></main>
  </div>

  <div class="sidebar-backdrop" @click="sidebarOpen = false"></div>
</div>
```

Build `navItems` as an array from the existing links (same `to` and same label/i18n key). Do not rename anything. Close the drawer on route change (`watch` on `$route.path`).

## Core CSS

```css
.app-shell {
  display: grid;
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr); /* minmax(0) lets wide tables shrink instead of stretching the page */
  min-height: 100vh;
  background: var(--color-bg);
}
.sidebar {
  position: sticky; top: 0; height: 100vh;
  display: flex; flex-direction: column;
  padding: var(--space-4);
  background: var(--color-surface);
  border-right: 1px solid var(--color-border);
}
.sidebar-nav { display: flex; flex-direction: column; gap: var(--space-1); margin-top: var(--space-6); flex: 1; overflow-y: auto; }
.nav-item {
  display: flex; align-items: center; gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-text-muted); font-size: var(--text-base); font-weight: 500;
  text-decoration: none; transition: background var(--transition-fast), color var(--transition-fast);
}
.nav-item:hover { background: var(--color-accent-soft); color: var(--color-text); }
.nav-item.router-link-exact-active { background: var(--color-accent-soft); color: var(--color-text); }
.nav-item:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }
.nav-icon { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
.sidebar-footer { padding-top: var(--space-4); border-top: 1px solid var(--color-border); display: flex; flex-direction: column; gap: var(--space-3); }
.content { min-width: 0; display: flex; flex-direction: column; }
.main-content { padding: var(--space-6); max-width: var(--content-max-width, 1440px); width: 100%; }
.menu-button, .sidebar-backdrop { display: none; }
```

Use `router-link-exact-active` for `/` so the home item is not active on every route. For sections with child routes, use `router-link-active` on those items only.

## Active state

Active item: soft accent background, primary text color, medium/semibold weight. Optionally a 3px accent bar on the left edge. Vue Router sets `aria-current="page"` on exact-active links automatically.

## Sticky elements

The old top nav was usually sticky at `top: 0`, with the filter bar sticky below it at `top: <nav height>`. In the sidebar layout the top nav is gone, so the filter bar (or content header) becomes sticky at `top: 0` inside `.content`. Update any hardcoded `top` offsets and `z-index` values, and comment why.

## Responsive (below about 900px)

```css
@media (max-width: 900px) {
  .app-shell { grid-template-columns: minmax(0, 1fr); }
  .sidebar {
    position: fixed; inset: 0 auto 0 0; width: var(--sidebar-width); z-index: 40;
    transform: translateX(-100%); transition: transform 200ms ease; box-shadow: var(--shadow-lg);
  }
  .sidebar-open .sidebar { transform: translateX(0); }
  .menu-button { display: inline-flex; }
  .sidebar-open .sidebar-backdrop { display: block; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.4); z-index: 30; }
  .main-content { padding: var(--space-4); }
}
```

## Icons

Inline SVG, 24x24 viewBox, stroke-based (stroke `currentColor`) so they follow text color. Keep them in a small map keyed by route or nav item (home/grid, box for inventory, cart/list for orders, wallet/dollar for finance, trend line for forecast, document for reports). No emojis and no icon packages.

## Controls in the sidebar footer

Language switcher and profile menu: make dropdowns open **upward** (`bottom: 100%`) or to the right so they are not clipped by the viewport or the sidebar's `overflow`. Check both after moving them.

## Accessibility

- `<aside>` plus `<nav aria-label>`; icons are `aria-hidden`.
- Visible `:focus-visible` rings on all nav items and buttons.
- The drawer: Escape closes it, and focus returns to the menu button.
- Respect `prefers-reduced-motion` by disabling the transform transition.

## Collapsible icons-only rail (optional, for tablets)

Use a three-tier layout instead of a single 900px drawer breakpoint:

| Viewport | Default | Toggle |
|---|---|---|
| >= 1100px | expanded (240px) | yes, collapses to a 64px rail |
| 600-1099px | rail (64px) | yes, expands to 240px |
| < 600px | off-canvas drawer + hamburger | no |

State logic: `phone ? drawer : (storedPref ?? isTablet) ? collapsed : expanded`. Keep `isPhone`/`isTablet` in sync with `window.matchMedia` listeners, and persist the toggle in `localStorage` (read it synchronously in `setup()` to avoid a layout flash; wrap storage access in try/catch). The stored choice wins over the width default at every non-phone width.

Implementation notes and pitfalls:
- Put a `sidebar-collapsed` class on the shell and override `--sidebar-width` to 64px there, so the grid column and sidebar width follow. Transition `grid-template-columns` (about 200ms) and disable it under `prefers-reduced-motion`.
- Hide labels with the visually-hidden clip technique, not `display: none`, so screen readers keep the accessible name. Add a `title` on each link while collapsed for the tooltip.
- The nav's `overflow-y: auto` clips tooltips; use `overflow: visible` in rail mode (fine for a handful of items).
- Footer dropdowns (language, profile) must open sideways to the right of the rail (`left: calc(100% + gap); right: auto; bottom: 0; min-width: 220px`). Components usually have scoped dropdown rules, so beat them with selector specificity (`.sidebar-collapsed .x .dropdown-menu`), not `!important`.
- The drawer breakpoint (599px) appears in three places: the root component's CSS, the `matchMedia` query, and any sticky filter bar that offsets itself below the mobile header. Keep them identical and comment the coupling.
- Toggle button: `aria-label`, `aria-expanded`, `aria-controls`, chevron that flips direction, hidden on phones.
