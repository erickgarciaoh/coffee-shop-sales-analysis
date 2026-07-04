# Design

> Visual system for the coffee-shop sales data-story. **Not invented here** — derived from the committed personal brand system (`personal-brand-design`, identity *"Architectural Restraint meets Editorial Authority"*). The machine-readable source of truth is the token file shipped into this repo:
> `docs/assets/tokens/tokens.css` (+ `tokens.dark.css`, `tokens.flat.json`). If any value below diverges from those files, the token files win.

## Theme

**Base: light mode.** Per the brand philosophy — *"light surfaces carry information, dark surfaces carry authority"* — a public-facing HTML document defaults to the warm-canvas light theme. Dark is reserved for deliberate **authority moments** (a hero, a single dramatic beat), used as intentional per-section art direction, not as the page default. The exact light/dark orchestration across the five story beats is a shape-brief decision, not fixed here.

Scene sentence anchoring the choice: *a recruiter opens this in a browser tab in daylight, mid-skim, deciding in seconds whether the author is worth an interview.* Information legibility on a warm, authored ground beats dark-for-drama as the default; drama is spent, not ambient.

## Color

Full palette lives in `tokens.css`. Roles that govern this project:

| Role | Token | Value | Use in the data-story |
|---|---|---|---|
| Page ground | `--canvas` / `--surface-page` | `#E7E5E0` | Warm parchment floor. **Never** cool gray-white (that is the BI-default anti-reference). |
| Card / raised surface | `--surface-card` | `#F5F4F1` | Story panels, chart containers on light. |
| Primary ink | `--ink` / `--text-primary` | `#111827` | Headlines, body. Blue-charcoal, not pure black. |
| Secondary text | `--text-secondary` | `#6E6A62` | Captions, axis labels. Verify ≥4.5:1 on its actual ground before shipping. |
| Border | `--border-default` | `#D2CFC8` | Structure over shadow. |
| **Accent (emphasis)** | `--accent` | `#C27C35` | Warm amber. The scarcest element: **one focal point per view.** Marks the single datum/series each beat is about. Never decorative, never a categorical rotation color. |

**Data-viz palette.** The emphasis pattern is the signature move: mute every series to a neutral (`--data-5` steel / `canvas-400`) and lift the one that carries the finding to `--accent` (#C27C35) at full saturation. Use the full categorical ramp (`--data-1` … `--data-7`, amber deliberately absent) only when all series carry equal weight.

- Categorical order (never skip): `data-1` slate `#4A7FA5` → `data-2` teal `#3D9E8C` → `data-3` rose `#B55577` → `data-4` violet `#7157A8` → `data-5` steel `#6B7A8D` → `data-6` sage `#8FAE5A` → `data-7` clay `#9C6B4E`.
- Sequential (heatmap — Q2 hour×weekday): `#E7E5E0 → #C9C4BA → #A08C72 → #6E5A3A → #3A2E1C → #111827`. Never categorical for a single-metric matrix.
- Diverging (signed deltas — Q1 drivers): `#C03B3B → #E0A0A0 → #E7E5E0 → #A0CCB8 → #28A45A`.
- Semantic deltas: `--success` `#28A45A` positive, `--error` `#C03B3B` negative.

## Typography

Families (loaded from Google Fonts; the reflex-reject status of Cormorant is overridden — it is committed brand identity, identity-preservation wins):

- **Display** — `--font-display` = `'Cormorant Garamond', Georgia, serif`. Editorial serif. Hero/beat headlines only, ≥28px (contrast strokes degrade below 24px). A single italic word at weight 600 is the brand's signature emphasis move — use once, deliberately.
- **Interface** — `--font-ui` = `'Barlow', system-ui, sans-serif`. All body, labels, nav, captions.
- **Numeric** — Barlow **Thin** (weight 100–200) for metrics/KPIs. Always `font-variant-numeric: tabular-nums` + `font-feature-settings: "tnum"`. The thin large numeral is the brand's data voice — never set headline numbers in a heavy default sans.
- **Mono** — `--font-mono` = `'JetBrains Mono', monospace`. SQL snippets, technical IDs only.

Scale: modular, fluid `clamp()` for display headings, ratio ≥1.25. Display letter-spacing floor −0.02em (the brand's own display tokens sit at −0.02/−0.01em). Hero clamp max ≤6rem. `text-wrap: balance` on headlines, `pretty` on prose. Body line length 65–75ch.

Key tokens: `display-xl` 72/600/−0.02em, `display-lg` 56, `display-md` 40, `metric-xl` 64/100 tnum, `metric-lg` 48/100 tnum, `body-lg` 16/400/1.65, `label-sm` 11/600/0.08em uppercase (axis labels, column headers).

## Spacing & Layout

- 4px base grid. Tokens `--space-1`…`--space-24`. Never arbitrary values off the scale.
- HTML-page container: 12-col, 24px gutter, **max-width 1280px**, centered. Mobile: single-column stack below 768px.
- Density `comfortable` for this public document (row 48 / control 44 / pad 24px) — satisfies the 44×44 touch minimum automatically.
- Radius: `--radius-lg` 8px for document-context cards/panels (dashboard would be 4px; this is a document).
- Rhythm via fluid `clamp()` section spacing that breathes on wide viewports — generous separation between beats, tight grouping within a beat. Vary it; do not apply one uniform gap.
- **Cards are not the default container.** The story is a scroll narrative; use full-bleed beats and asymmetric composition where the finding warrants emphasis. No identical card grid. No nested cards.

## Elevation & Motion

- **Light surfaces: shadows** (`--shadow-1`…`--shadow-4`). **Dark surfaces: borders + surface steps**, not shadows (invisible on dark). `--shadow-brand` `4px 4px 0px #111827` is the hard-offset editorial mark — reserved, sparing.
- Motion tokens: `--motion-fast` 80ms (hover/focus), `--motion-base` 150ms (state), `--motion-medium` 250ms, `--motion-page` 450ms cubic-bezier(0.16,1,0.3,1) (beat transitions). Ease out with exponential curves; no bounce, no elastic.
- Motion principle (brand): *communicates state, not personality; exit-fast / enter-slow.* Chart series enter staggered (40ms/series, opacity 0→1 + translateY 8px→0). One well-orchestrated reveal per beat beats scattered micro-interactions.
- **`prefers-reduced-motion: reduce` is mandatory** on every animation (crossfade or instant fallback). Reveals enhance already-visible content — never gate a beat's visibility on a class-triggered transition (it ships blank on hidden tabs / headless renders).

## Iconography & Imagery

- Icons: **Lucide**, outline/stroke only, 1.5px (2px ≤16px), one set only. Functional, not decorative. Accent-colored icon follows the same scarcity rule as the accent.
- **Anti-photographic.** The imagery *is* the data: real charts, honest compositions, the numbers themselves. No stock business photography, no 3D renders, no glossy mockups (all break the restraint identity). Optional minimal line-art in accent+ink strokes on canvas if a non-chart visual is ever needed.

## Charts — encoding by question

Pick the encoding from the question, not from variety. ≤4 categorical colors per chart, else switch to the emphasis pattern or small multiples. No dual axes, no 3D, no pie >3 slices.

| Beat | Question | Encoding |
|---|---|---|
| Q1 `v_growth_decomposition` | Growth vs. just busier | Multiplicative-driver decomposition → diverging/waterfall-style bars, focal driver in accent |
| Q2 `v_hourly_heatmap` | When the day is won | Hour × weekday **heatmap**, sequential scale (never categorical) |
| Q3 `v_store_profile` | Are the 3 stores one business | Distribution comparison → small multiples / grouped bars, mute-all-highlight-one |
| Q4 `v_product_portfolio` | What pays the rent | Pareto (bar + cumulative line) + volume×price quadrant scatter, outliers in accent |
| Q5 `v_basket_proxy` | What sells together | Lift vs. baseline — the counter-intuitive negative-lift finding told straight, accent on the surprise |

Chart tokens: container `--surface-card` bg + `--border-default` 1px + radius 4px; gridlines 0.5 opacity; ticks hidden (labels carry information); tooltip always dark (`ink-900` bg, `canvas-200` text) even on light charts; axis labels `label-sm` 11px uppercase.

## Accessibility (see PRODUCT.md)

WCAG 2.1 AA contrast, mandatory reduced-motion, full keyboard nav + semantic landmarks, charts carry text/table equivalents, no color-only encoding. Self-contained for GitHub Pages: fonts and tokens are vendored into `docs/assets/`, not linked off-repo.
