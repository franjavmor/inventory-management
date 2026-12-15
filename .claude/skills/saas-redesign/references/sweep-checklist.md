# Sweep Checklist

Apply per file, one file at a time, after the tokens and shell are in place. Keep diffs limited to styles and class names. Do not change script logic.

## Global rules
- Replace literal paddings, margins and gaps with the nearest `--space-*` token. Snap odd values (e.g. 14px, 18px, 22px) to the 4px scale.
- Replace literal radii with `--radius-*` and box-shadows with `--shadow-*`.
- Replace literal font sizes with `--text-*`. Normalize weights to 400/500/600.
- Replace repeated hex colors with `--color-*` tokens. Leave one-off chart or status colors if no token fits, and note them in the report.
- Do not remove any `v-for` `:key`. If you see `:key="index"`, mention it but leave it.

## Page structure (views)
- Page title: one `h1`-level heading per view, `--text-2xl`, semibold, with the page's subtitle in `--text-sm` muted. Spacing below the header `--space-6`.
- Sections: stacked with `--space-6` between them.
- KPI/stat cards: CSS grid, `repeat(auto-fit, minmax(220px, 1fr))`, gap `--space-4`.
- Cards: surface background, 1px border, `--radius-lg`, `--shadow-sm`, padding `--space-5`. Card title `--text-lg` semibold.

## Tables
- Header row: `--text-xs`, muted, uppercase optional, bottom border, subtle background.
- Cells: padding `--space-3` `--space-4`, row separators 1px border (no zebra unless already present), row hover uses `--color-accent-soft`.
- Wrap wide tables in a container with `overflow-x: auto` so the page itself never scrolls horizontally.
- Numeric columns right-aligned with tabular numerals (`font-variant-numeric: tabular-nums`).

## Buttons and inputs
- Height about 36px, padding `--space-2` `--space-4`, `--radius-md`, `--text-base`.
- Primary: accent background. Secondary: surface with border. Destructive: danger color.
- Inputs and selects share the same height, border and radius. Focus: 2px accent outline (never remove outlines without a replacement).

## Badges and status
- Pill or `--radius-sm`, `--text-xs`, medium weight, soft tinted background of the status color (alpha) with the solid color for text.

## Modals
- Overlay `rgba(15, 23, 42, 0.5)`, panel surface, `--radius-lg`, `--shadow-lg`, padding `--space-6`.
- Header with title and close button, divider, footer actions right-aligned with `--space-3` gap.
- Max width, plus `max-height: 90vh` with the body scrolling.
- z-index above the sidebar and its backdrop.

## Charts (custom SVG)
- Check that charts use `viewBox` and `width: 100%` so they adapt to the narrower content column. Do not change data logic.
- Axis and label text uses muted color and `--text-xs`.

## Filter bar
- Sits at the top of the content column, `--space-3` `--space-6` padding, surface background, bottom border.
- Sticky at `top: 0` with a z-index below modals and above content. Controls wrap on narrow widths (`flex-wrap: wrap`, gap `--space-3`).

## Per-file output
After each file note: tokens substituted, any values left as-is and why, and anything that looked broken in a screenshot.
