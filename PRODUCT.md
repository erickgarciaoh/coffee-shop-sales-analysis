# Product

## Register

brand

## Users

Two audiences view this data-story, prioritized in this order:

1. **Recruiters and hiring managers (primary).** Non-specialist or semi-specialist. Scanning a portfolio in ~30 seconds to decide "is this person worth interviewing?" Context: a browser tab among many, low patience, deciding fast. The job to be done: reach an obvious, credible verdict about analytical skill without reading methodology.
2. **Technical directors and data analysts (secondary).** Domain-literate. They can and will inspect the reasoning if the surface earns their trust. The job to be done: confirm the analysis is rigorous, the assumptions are declared, and the conclusions follow from the data.

The design resolves tension between the two toward the recruiter: **immediate impact wins over methodological depth on the surface**, with rigor available one level down for those who look.

## Product Purpose

A single-page, self-contained analytical data-story (English) built from a real 149,116-row coffee-shop sales dataset (Jan–Jun 2023, 3 stores). It answers five business questions — growth decomposition, daily rhythm, store-vs-store identity, product portfolio, basket co-occurrence — each as one narrative beat with one headline finding.

It exists to be a **portfolio piece**: the design is the product. Success is a recruiter concluding, in one skim, that the author does credible, well-communicated data analysis — and a technical reviewer, on a closer read, finding the method sound and the assumptions honestly stated. It ships live on GitHub Pages as a URL an author can hand to anyone.

## Brand Personality

Inherited from the committed personal brand system (`personal-brand-design`), identity **"Architectural Restraint meets Editorial Authority"**:

- **Three words:** sober, rigorous, quietly-confident.
- **Voice:** authority without arrogance; precision without sterility; warmth carried by texture and typography, not by decoration.
- **Emotional goal:** the page should read as *authored by a person who knows what they're doing* — not generated from a template. It commands attention through structure and proportion, not through noise. The single amber accent means "look here" and is spent sparingly.
- **Copy tone:** declarative, plain, numerate. Findings stated as findings; analyst assumptions stated as hypotheses, never as facts.

## Anti-references

Actively avoid looking like:

- **A generic BI dashboard** (Power BI / Tableau default): cool gray-white ground, cloned KPI cards, chart grid with no narrative thread, filter bars and legends doing the storytelling's job. The brand system already counter-positions this (warm canvas, not cool white; borders over shadows; scarce accent). This is a *narrative*, not a dashboard — the reader is led, not left to explore.
- **Flat slideware / a deck** (PowerPoint-shaped): isolated sections with no connective tissue, one disconnected idea per "slide," slide-transition motion. The five questions must read as one argument with a spine, not five unrelated panels.

Plus the skill's absolute bans regardless of the above: no side-stripe borders, no gradient text, no glassmorphism-by-default, no hero-metric SaaS template, no identical card grids, no tracked uppercase eyebrow above every section, no numbered `01/02/03` section scaffolding, no text overflowing its container at any breakpoint.

## Design Principles

1. **One finding per beat.** Each of the five questions gets one screen-scale moment with one unmistakable headline takeaway. If a recruiter reads only the headline and the chart's focal mark, they still get the point. Supporting detail never competes with the finding.
2. **Rigor is available, not imposed.** Method, decomposition math, and declared assumptions live one level down (progressive disclosure) — present enough to earn a specialist's trust, subordinated enough to never slow the skim.
3. **The accent is the argument.** Amber marks the one thing each view is about (the focal series, the surprising datum). It is never a decorative or categorical rotation color. Spend it once per view; its scarcity is what gives it meaning.
4. **Show the real work.** Anti-photographic: the imagery is the data itself — real charts, real numbers, honest compositions — not stock photos or illustration. Credibility comes from showing the actual analysis.
5. **Honest by construction.** Every analyst assumption is labeled as a hypothesis (the basket proxy, the growth-ceiling framing). Counter-intuitive real findings (e.g. the negative bakery attach-rate lift) are told straight, because being surprised by your own data and reporting it anyway is the credibility signal.

## Accessibility & Inclusion

- **Target: WCAG 2.1 AA.** Body text ≥4.5:1 against its background; large/bold text ≥3:1. No muted-gray-on-tinted-white body copy — bias toward the ink end of the ramp when contrast is close.
- **Reduced motion:** every animation ships a `prefers-reduced-motion: reduce` alternative (crossfade or instant). Reveal motion enhances already-visible content; content is never gated behind a transition.
- **Keyboard and semantics:** full keyboard navigation; semantic landmarks and heading order; charts carry text/table equivalents or accessible summaries so the findings survive without vision.
- **Color independence:** the emphasis-pattern dataviz (mute all, highlight one) already reduces reliance on hue discrimination; where categorical series appear, don't rely on color alone to distinguish them.
