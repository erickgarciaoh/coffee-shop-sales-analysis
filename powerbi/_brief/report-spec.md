# Report Spec — Coffee Shop Sales (H1 2023)

## Report identity
- Report name: Coffee Sales — First Half 2023
- Semantic model: coffee_shop_sales (local PBIP `.SemanticModel`, Import from `XTREMUS\DB001` schema `core`)
- Audience: portfolio / external (recruiters + analysts)
- Primary purpose: the same five business questions as the HTML data-story, told *interactively* — the additive Power BI layer, not a re-plot
- Delivery target: local PBIP; publish-to-web decided later

## Relationship to the HTML data-story
The `docs/` scrollytelling piece is the primary, linear narrative (light, editorial).
This report is the **complementary interactive layer** (dark, dashboard): global slicers,
cross-filter, drill, tooltips — what the static story cannot do. Same findings, same
headline numbers (verified identical to Fase 4), different reading mode. Dark theme
deliberately differentiates it from the light HTML document and matches the prior
portfolio Power BI pieces.

## Design identity
- Theme: `powerbi/theme/coffee_shop_sales.theme.json` — brand dark ("Erick Garcia - Brand (Dark)").
  Page `#111827`, visuals `#1C2636`, borders `#374459`, text `#E7E5E0` / `#96928A`,
  amber `#C27C35`/`#E09A50` = emphasis only. Fonts: Cormorant Garamond SemiBold (display),
  Barlow (body), Barlow Thin (KPI numerals). Derived from `personal-brand-design` tokens.
- Emphasis pattern: one amber accent per view (focal KPI accent bar, Pareto cumulative line,
  heatmap peak). Categorical series use the brand rotation (slate/teal/rose).
- Filter pane hidden report-wide (`report.json → objects.outspacePane.visible=false`).
- Canvas 1280×720 per page, FitToPage.

## Page plan (4 pages, hybrid interactive)
1. **Overview** — 4 KPI cards (Revenue, Transactions, Avg line value, Units), monthly
   revenue line (amber), Revenue by store + by category bars, global slicers (Store, Month).
2. **Growth (Q1)** — 4 factor cards (Revenue growth 103.8%, Traffic ×2.04, Basket ×1.00,
   Price ×0.99), a multiplicative-decomposition **waterfall** (Jan → Traffic → Basket →
   Price → Jun; green/red sentiment, traffic dominates), monthly revenue line.
3. **Rhythm & Stores (Q2+Q3)** — morning-share KPIs (45.8%), hour×weekday **heatmap**
   (sequential dark→amber gradient), category mix by store + hourly curve by store
   (the three stores are near-twins).
4. **Products (Q4+Q5)** — revenue **Pareto** (steel bars + amber cumulative line; 43 of 80
   products reach 80%), volume×price scatter, bakery attach-rate bars (morning-coffee 56.4%
   vs other 75.0%; lift 0.75 — the counter-intuitive finding).

## Model (built via powerbi-modeling-mcp; persisted by Ctrl-S)
- Star: `core fact_sale_line` + `core dim_date` (marked date table) / `dim_time` / `dim_store`
  / `dim_product`. Relationships auto-detected on natural keys (many-to-one, single direction).
- Helper calc tables: `ticket_proxy` (29,260 multi-line tickets with morning/bakery flags,
  proxy for Q5), `growth_step` (4-step waterfall axis).
- 33 DAX measures in `_Measures` (folders: 01 Base, Q1 Growth … Q5 Basket). Every headline
  verified identical to the Fase 4 SQL views: revenue $698,812.33; growth +103.8% =
  traffic ×2.04 × basket ×1.003 × price ×0.995; morning 45.8%; 43 products to 80%; lift 0.75.

## Build workflow (Claude ↔ Erick handshake)
- Model/measures: Claude via MCP → **Erick Ctrl-S** to persist to TMDL.
- Theme: Claude writes JSON → **Erick imports** in Desktop (View → Themes → Browse).
- Report pages: Claude authors PBIR on disk (Node generator), validates with
  `powerbi-report-author validate`, reloads via `powerbi-desktop`, screenshots.
- Filter-pane hide (report-level object) requires a Desktop **reopen**, not just reload.

## Validation
- `powerbi-report-author validate` → 0 errors, 0 warnings.
- Rendered review (Desktop screenshots): all 4 pages bind data, dark theme applied,
  cross-filter works. Captures in `powerbi/captures/`.

## Known notes
- Number format shows es-CO separators (comma decimal) on the author's machine locale;
  the published/en-US view renders period decimals. Cosmetic, locale-driven.
- Pareto x-axis (80 products) scrolls to fit; the "43 to 80%" headline is carried by the
  KPI card and title.
