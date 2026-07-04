# Design Brief — Coffee Shop Sales Data-Story

> Fase 5 deliverable. Approved by Erick (2026-07-04). Input to Fase 6 build.
> Strategic context in `PRODUCT.md`, visual system in `DESIGN.md` (both at repo root).
> **Not** under `docs/` (that dir publishes to GitHub Pages and is the impeccable loader's fallback).

## 1. Feature Summary
Single-page scrollytelling data-story (English, self-contained, GitHub Pages) turning 149,116 real transactions (3 NYC stores, Jan–Jun 2023, $698,812.33 revenue) into five chained findings. Primary audience: recruiter skimming in ~30s; secondary: technical analyst auditing rigor one level down. Design IS the product; success = the skim concludes "this person does credible, well-communicated analysis."

## 2. Primary User Action
Understand, without reading methodology, the headline finding of each of the 5 beats — led by scroll, with the amber mark pointing at the one thing that matters per view.

## 3. Design Direction
- **Color strategy:** Committed-restrained — warm canvas as the dominant body voice + scarce amber accent as the argument (emphasis pattern: mute-all-highlight-one). Categorical palette only when series carry equal weight (Q3).
- **Scene sentence:** *a recruiter opens this in a tab in daylight, mid-morning, deciding in seconds whether the author is worth an interview* → **light** body (legible information); **dark hero** as the single authority moment (drama spent once).
- **Anchor references:** (1) *The Pudding* — pinned chart transforms, text leads; (2) *Reuters/NYT data narratives* — one argument with a spine, not five panels; (3) the brand system *"Architectural Restraint meets Editorial Authority"* — Cormorant serif headlines, Barlow Thin numerals.
- **Visual probes:** skipped (no native image generation in this harness).
- **Theme override:** hero is intrinsically dark (art-direction, toggle-independent); body defaults light; user toggle flips the whole body light/dark (`tokens.dark.css` vendored).

## 4. Scope
Production-ready, publishable on Pages. Full surface (hero + 5 beats + closing methodology). Real scrollytelling (ECharts reacting to scroll). Light/dark theme toggle. Polish until ship.

## 5. Layout Strategy
Centered narrative column, max-width 1280px, `comfortable` density. Scrollytelling: **sticky visual** (pinned chart panel) + **advancing text** (steps trigger `setOption` on viewport-enter via IntersectionObserver). Variable `clamp()` rhythm: generous between beats, braided within. No card-grid, no nested cards. Asymmetric composition where the finding warrants emphasis. Closing = methodology strip (progressive disclosure: declared assumptions, grain, time window) — earns the analyst's trust without slowing the skim.

**Five beats:**
| Beat | Headline finding | Scrolly encoding |
|---|---|---|
| Q1 Growth | +104% Jan→Jun: growing or just busier? Decompose txns × qty × price | Waterfall/diverging of drivers; steps reveal each driver, focal in amber |
| Q2 Rhythm | Morning (07–10h) wins the day | Hour×weekday heatmap (sequential scale); step lights the morning window |
| Q3 Stores | 3 near-identical-volume stores, same business? | Small multiples / distribution; mute-all but the focal store |
| Q4 Portfolio | What pays the rent: 80/20 Pareto + volume×price quadrant | Pareto (bar+cumulative line) → quadrant scatter; outliers in amber |
| Q5 Basket | Counter-intuitive: Bakery attach LOWER in morning-coffee (56.4% vs 75.0%, lift 0.75) | Two-bar comparison + baseline; amber on the surprise |

## 6. Key States
- **Default:** hero visible without JS (content not gated by transition).
- **Scroll-progress:** subtle top progress bar (accent) across the 5 beats.
- **Reduced-motion:** `prefers-reduced-motion` → charts show final state directly (crossfade/instant), no scroll-driven transition; content never blank.
- **No-JS / fallback:** each chart degrades to its finding in text + accessible table (findings survive without render).
- **Loading:** small local JSON (≤72KB); minimal/instant skeleton.
- **Toggle:** persists preference (localStorage); respects initial `prefers-color-scheme`.
- **Responsive:** <768px sticky relaxes to stacked (chart above, text below); heatmap and tables horizontal-scroll, never wrap numeric cells.

## 7. Interaction Model
- **Scroll = narrative engine.** IntersectionObserver marks active step → `chart.setOption` transition (350ms ease-out, 40ms/series stagger). Sticky via `position: sticky`.
- **Chart hover:** dark tooltip (ink-900) always, even on light.
- **Theme toggle:** flips body light/dark; hero stays dark.
- **Keyboard:** full nav; beats are landmarks; visible focus in accent.
- No aggressive scroll-hijacking (breaks a11y and the anti-slideware goal); native scroll leads, motion accompanies.

## 8. Content Requirements
- **English copy**, declarative, numerate. Serif headlines; findings as facts; analyst assumptions labeled as hypotheses (Q5 ticket proxy, Q1 ceiling framing — never as forecast).
- **Hero:** anchor figures ($698,812 revenue, 149,116 txns, 3 stores, H1 2023) + one-line thesis.
- **Per beat:** headline + 1–2 reading sentences + chart + (collapsed) method note.
- **Imagery = the data itself** (anti-photographic): real ECharts, no stock. EG monogram (vendored) in nav/footer. Lucide outline icons, scarce.
- **Closing methodology:** source (149,116 rows xlsx), window, grain (transaction_id 1:1 row; Q5 uses store+timestamp as declared proxy), SQL Server→JSON pipeline. Repo link.
- **Dynamic data:** none at runtime — static JSON already in `docs/data/`.

## 9. Recommended References (Fase 6)
- `animate.md` — scrollytelling, reveals, reduced-motion (build core).
- `layout.md` — sticky/scroll composition, rhythm, responsive.
- `typeset.md` — serif/thin-numeric hierarchy, fluid scale.
- `audit.md` + `polish.md` — Fase 6 close (a11y/perf/responsive + final pass).
- `dataviz` skill — chart specs (heatmap, Pareto, emphasis pattern).

## 10. Decisions asserted (no open blockers)
- ECharts via CDN (CLAUDE.md stack).
- Lenis **no** — native scroll + IntersectionObserver suffices and is more a11y-safe.
- Scroll-progress = thin top bar in accent.
- Toggle persisted in localStorage, initial from `prefers-color-scheme`.
