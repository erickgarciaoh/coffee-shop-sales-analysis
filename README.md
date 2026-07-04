# Reading a Coffee Chain, Line by Line

Analysis of 149,116 real transactions across 3 NYC coffee shops (Jan–Jun 2023), built as an end-to-end SQL-to-narrative pipeline: raw ingestion → data quality audit → star-schema model → analytical views → two front ends (an interactive data-story and a Power BI report).

**[View the live data-story](https://erickgarciaoh.github.io/coffee-shop-sales-analysis/)**

![Data-story hero](assets/readme/data-story-hero.png)

## The five findings

| # | Question | Finding |
|---|---|---|
| Q1 | Is the business growing or just busier? | Revenue is up +104% Jan→Jun, but it's almost entirely more transactions (×2.04), not bigger or pricier tickets (qty +0.3%, price −0.5%) |
| Q2 | When is the day won? | The 7–10am window alone accounts for 45.8% of revenue |
| Q3 | Are the 3 stores the same business? | No — near-identical volume, different product mix (e.g. coffee beans 7.9% at Hell's Kitchen vs. ~4.4–4.9% elsewhere) |
| Q4 | Which products pay the rent? | 43 of 80 products drive 80% of revenue — no clean 80/20, a wider core than the rule of thumb predicts |
| Q5 | What sells together? | Bakery items are *less* likely to appear on a morning-coffee ticket (56.4%) than on any other ticket (75.0%, lift 0.75) — the intuitive pairing doesn't hold in the data |

Each finding is a declared hypothesis where the underlying proxy requires one (see [Q5's basket-proxy caveat](docs/index.html)), not an overreach dressed as fact.

## What's here

- **`src/`** — SQL-centric pipeline, numbered by execution order: raw ingestion (`00`–`02`), star schema transform (`03`–`04`), analytical views + JSON export (`05`–`06`).
- **`docs/`** — Interactive data-story (HTML/CSS/JS, ECharts via CDN, no build step). Self-contained, hosted on GitHub Pages from this folder.
- **`powerbi/`** — Power BI report (`.pbip`, PBIR format): star-schema model, 33 DAX measures, 4-page report using a theme derived from the same design tokens as the data-story. Captures in `powerbi/captures/`.
- **`data/raw/`** — Source dataset + exploration (`EXPLORATION.md`) and data-quality findings (`QUALITY.md`).
- **`PRODUCT.md` / `DESIGN.md`** — the design brief the data-story was built against (audience, brand register, principles), if you want to see the "why" behind the visual choices.

## Methodology

Built in phases, each gated by a working, committed state — no phase started without an agreed plan, no rewrite without an explicit decision to do so:

0. Setup → 1. Ingestion (raw, untyped) → 2. Exploration & data-quality audit (verify assumptions against source, not documentation) → 3. Star-schema transform (`core` schema) → 4. One analytical view per business question (`analysis` schema) + static JSON export → 5. Design brief derived from a personal brand design system (no invented palette/type) → 6. Data-story build + accessibility/performance audit → 7. Power BI layer (additive) → 8. Portfolio packaging.

Data was queried live against SQL Server throughout (loop: run real SQL → read the result or error → correct), not assumed from a schema doc. Every headline number in the data-story and the Power BI report traces back to the same fact table and is cross-checked to match across both.

## Stack

SQL Server (T-SQL) · Python (pandas, pyodbc) · HTML/CSS/JS + ECharts · Power BI (DAX, PBIR)

## Reproducing this

1. Run `src/00_xlsx_to_csv.py` against `data/raw/Coffee Shop Sales.xlsx` to stage a CSV.
2. Execute the `src/*.sql` scripts in numeric order against a SQL Server instance (raw import → core transform → analysis views).
3. Run `src/06_export_analysis_json.py` to refresh `docs/data/*.json`.
4. Open `docs/index.html` via a local static server (it fetches JSON, so `file://` won't work) — or visit the published Pages site.
5. Open `powerbi/coffee_shop_sales.pbip` in Power BI Desktop for the report.
