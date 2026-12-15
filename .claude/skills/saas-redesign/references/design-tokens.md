# Design Tokens

Define once as CSS custom properties on `:root`. All components reference tokens instead of literal values.

## Colors: derive, don't invent

Map the colors already used in the app onto semantic names. Use the audit to find the dominant values. If the project documents a palette (for example slate/gray), use it. Example mapping for a slate palette:

| Token | Purpose | Example source |
|---|---|---|
| `--color-bg` | Page background | lightest neutral used (e.g. `#f8fafc`) |
| `--color-surface` | Cards, sidebar, modals | `#ffffff` |
| `--color-border` | Dividers, card borders | existing light border (e.g. `#e2e8f0`) |
| `--color-text` | Primary text | darkest neutral (e.g. `#0f172a`) |
| `--color-text-muted` | Secondary text, labels | mid neutral (e.g. `#64748b`) |
| `--color-accent` | Active nav item, primary buttons, links | the app's existing accent |
| `--color-accent-soft` | Active nav background, hover tints | accent at about 8-10% alpha |
| `--color-success` / `-info` / `-warning` / `-danger` | Status colors | existing green/blue/yellow/red |

Do not add colors that do not appear in the app. If you need a tint, use alpha on an existing color.

## Spacing (4px base)

```
--space-1: 4px;   --space-2: 8px;   --space-3: 12px;  --space-4: 16px;
--space-5: 20px;  --space-6: 24px;  --space-8: 32px;  --space-10: 40px;
```

Rules: card padding `--space-5` or `--space-6`, gap between cards `--space-4` or `--space-6`, page padding `--space-6` (desktop) and `--space-4` (mobile). Use only these values.

## Radius and elevation

```
--radius-sm: 6px;  --radius-md: 8px;  --radius-lg: 12px;
--shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.06);
--shadow-md: 0 4px 12px rgba(15, 23, 42, 0.08);
--shadow-lg: 0 12px 32px rgba(15, 23, 42, 0.14);   /* modals, popovers */
```

Cards: `--radius-lg`, 1px `--color-border`, `--shadow-sm`. Buttons and inputs: `--radius-md`. Chips and small controls: `--radius-sm`.

## Typography

Keep the app's font family. Define the scale:

```
--text-xs: 12px;  --text-sm: 13px;  --text-base: 14px;
--text-lg: 16px;  --text-xl: 20px;  --text-2xl: 24px;
--weight-regular: 400;  --weight-medium: 500;  --weight-semibold: 600;
```

Page title `--text-2xl`/semibold, section title `--text-lg`/semibold, body `--text-base`, table headers and labels `--text-xs`, uppercase optional, `--color-text-muted`.

## Layout

```
--sidebar-width: 240px;
--sidebar-width-collapsed: 64px;   /* optional */
--header-height: 56px;
--content-max-width: 1440px;
--transition-fast: 120ms ease;
```

## Ready-to-paste block

```css
:root {
  /* Colors: replace the values with the app's own palette from the audit */
  --color-bg: #f8fafc;
  --color-surface: #ffffff;
  --color-border: #e2e8f0;
  --color-text: #0f172a;
  --color-text-muted: #64748b;
  --color-accent: #0f172a;
  --color-accent-soft: rgba(15, 23, 42, 0.06);

  --space-1: 4px;  --space-2: 8px;  --space-3: 12px;  --space-4: 16px;
  --space-5: 20px; --space-6: 24px; --space-8: 32px; --space-10: 40px;

  --radius-sm: 6px; --radius-md: 8px; --radius-lg: 12px;
  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.06);
  --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.08);
  --shadow-lg: 0 12px 32px rgba(15, 23, 42, 0.14);

  --text-xs: 12px; --text-sm: 13px; --text-base: 14px;
  --text-lg: 16px; --text-xl: 20px; --text-2xl: 24px;

  --sidebar-width: 240px;
  --header-height: 56px;
  --transition-fast: 120ms ease;
}
```
