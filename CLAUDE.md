# coffee-shop-sales-analysis

## Objetivo
Análisis de 149.116 transacciones reales de una cadena de 3 cafeterías (NYC, ene–jun 2023): pipeline SQL de raw a narrativa, resuelto en un data-story interactivo y un reporte Power BI. Pieza de portfolio dirigida a reclutadores/directores técnicos.

## Método
Pipeline SQL-céntrico construido con loops agénticos: ejecutar SQL real contra la BDD → leer el resultado/error → corregir. Cada fase = un commit. No codear sin plan acordado (regla anti-abandono); no reiniciar ni cambiar de rumbo sin decisión explícita de Erick. Idea nueva a mitad de camino → clasificar (ahora / backlog / descarte) antes de tocar nada.

Primer paso de cualquier sesión de trabajo: verificar que el MCP de SQL responde con un `list_databases` (mostrará master/tempdb/model/msdb aunque no haya BDD de usuario). Sin esa herramienta el loop no cierra el ciclo.

## Plan por fases
<!-- Esqueleto estándar de la metodología. Ajustar descripciones al dataset; no quitar fases sin decisión explícita. -->

| Fase | Descripción | Criterio de éxito | Estado |
|---|---|---|---|
| 0 | Setup: estructura, git, CLAUDE.md con plan | Repo versionado | Hecho |
| 1 | Ingesta: BDD del proyecto + tabla raw (todo NVARCHAR) + SP importador del/los archivo(s) de data/raw/ (loop ejecutar→corregir) | `COUNT(*)` en raw == filas del archivo (sin truncamiento) | Hecho |
| 2 | Exploración + calidad de datos: perfilar, VERIFICAR premisas contra la fuente real, fijar reglas de limpieza/ventana temporal, y PROPONER las preguntas de análisis que el dataset soporta | Doc de hallazgos; premisas confirmadas o corregidas; lista de preguntas de análisis (Fase 4) propuesta y aprobada por Erick | Hecho |
| 3 | Transformación: SPs que limpian/castean y materializan el modelo procesado (estrella ligera: fact + dims) | Tablas core pobladas; conteos cuadran con raw | Hecho |
| 4 | Análisis: una vista por pregunta de negocio en esquema `analysis`; export a JSON estático | Cada vista responde su pregunta; JSON generados | Hecho |
| 5 | Diseño de delivery: copiar tokens de marca a docs/assets/, `/impeccable init` (PRODUCT.md + DESIGN.md) y `/impeccable shape` del data-story: mapeo historia→visual, layout (anti-bloatware). Sin codear | PRODUCT.md y DESIGN.md escritos; brief de visualización aprobado | Hecho |
| 6 | HTML data-story en docs/ (front-end primario, hosteable en GitHub Pages), construido según el brief de Fase 5 con los tokens de marca; tras el build, `/impeccable audit docs/` y `/impeccable polish docs/` hasta refinar al máximo | Página carga, charts renderizan, usa tokens de marca; audit y polish pasados | Hecho |
| 7 | Power BI: modelo + DAX + reporte PBIR + tema derivado de los tokens de marca + captura (capa aditiva) | Reporte abre y renderiza con el theme de marca; captura en powerbi/captures | Hecho |
| 8 | Landing/repo: README de portfolio + captura del data-story para el README + crear remote público en GitHub, push y activar Pages desde /docs (única fase autorizada a crear remote) | Data-story en vivo accesible por URL; captura en el README | Hecho |

Regla de corte anti-abandono: las fases 1→6 forman una pieza de portfolio completa y publicable por sí sola. La 7 es aditiva; si baja la energía, parar en 6 con entregable terminado, no a medias.

### Preguntas de análisis (Fase 4)
Aprobadas por Erick (2026-07-03). Cada una = una vista en esquema `analysis` = una historia del data-story. Calcular desde el fact, no hardcodear. Las 5 son core.

| # | Pregunta | Técnica | Vista |
|---|---|---|---|
| Q1 | ¿Crece el negocio o solo está más ocupado? Descomponer el +104% ene→jun en drivers (txns × qty media × precio medio) por tienda y categoría, normalizado por días operativos | Descomposición multiplicativa de KPIs | `v_growth_decomposition` |
| Q2 | ¿Cuándo se gana el día? Peso de la mañana (07–10h) vs. tarde; heatmap hora × día-de-semana | Agregación bidimensional | `v_hourly_heatmap` |
| Q3 | ¿Son las 3 tiendas el mismo negocio? Comparar mix de producto, ticket medio y curva horaria entre locales de volumen casi idéntico | Comparación de distribuciones | `v_store_profile` |
| Q4 | ¿Qué productos pagan el alquiler? Pareto 80/20 por revenue + matriz volumen×precio (tráfico vs. margen) | ABC / cuadrantes | `v_product_portfolio` |
| Q5 | ¿Qué se vende junto? Attach rate Bakery↔café mañanero por co-ocurrencia tienda+timestamp (proxy de ticket, asunción declarada) | Reglas de asociación simplificadas (lift) | `v_basket_proxy` |

## Backlog (explícitamente diferido)
<!-- Ideas diferidas. Nada se descarta sin registrarse aquí. -->

## Stack
- Motor de datos único: SQL Server, instancia `XTREMUS\DB001` (Windows Auth), vía MCP `sql-mcp-server`.
- Consumo primario: HTML/JS data-story (ECharts vía CDN, sin build; hosteable en GitHub Pages desde /docs).
- Consumo aditivo: Power BI + DAX (PBIR en repo + capturas + publish-to-web manual).
- Versionado: git local desde Fase 0.

## Diseño (marca) — input fijo
El diseño del data-story HTML y del reporte de Power BI DEBE basarse en el design system de marca personal en `D:\Dev\Projects\personal-brand-design`. No inventar paleta, tipografía ni espaciado: derivarlos de los tokens. Fuentes canónicas:
- Spec (referencia humana): `D:\Dev\Projects\personal-brand-design\src\PERSONAL_BRAND_DESIGN.md`.
- Tokens (fuente de verdad): construir con `pnpm build:tokens` en ese repo → `outputs\css\tokens.css` (+ `tokens.dark.css`) para el HTML, y `outputs\json\tokens.flat.json` para derivar el theme JSON de Power BI.
- Assets de marca (monograma): `D:\Dev\Projects\personal-brand-design\src\brand\`.
- Aplicación: copiar/importar los tokens CSS a docs/assets/ del proyecto (no enlazar fuera del repo, para que GitHub Pages sea autocontenido); el theme de Power BI en powerbi/theme/ se deriva de los mismos tokens.
- Fase 5 (hecho): tokens (`tokens.css`, `tokens.dark.css`, `tokens.flat.json`) y monograma vendored en `docs/assets/{tokens,brand}/`. `PRODUCT.md` (register `brand`, reclutador-primero, anti-refs = dashboard BI genérico + slideware, WCAG 2.1 AA + reduced-motion) y `DESIGN.md` (deriva de los tokens, base light + hero dark, patrón de énfasis ámbar) en la raíz. Brief aprobado (2026-07-04) en `planning/DATA_STORY_BRIEF.md` (FUERA de docs/): scrollytelling completo, hero dark + cuerpo light con toggle, ECharts vía CDN + IntersectionObserver (sin Lenis), production-ready. Es el input de Fase 6.

## Protocolo /impeccable (fases 5–6)
Invocar siempre como `/impeccable <subcomando> <target>`. El skill carga solo sus referencias y scripts; no explorarlo manualmente.
- Prerrequisito duro: `PRODUCT.md` en la RAÍZ del proyecto. Todo comando del skill corre primero su loader de contexto; sin ese archivo se bloquea y fuerza el flujo `init`. Por eso Fase 5 arranca con `/impeccable init` (entrevista corta con Erick). Register: `brand` — el data-story es pieza de portfolio, el diseño ES el producto.
- `PRODUCT.md` y `DESIGN.md` van en la raíz, NUNCA en docs/ (docs/ se publica en GitHub Pages y además es directorio de fallback del loader del skill).
- Orden estricto: copiar los tokens de marca a docs/assets/ ANTES de cualquier comando de diseño. Con tokens comprometidos en el repo el skill preserva la identidad de marca; sin ellos genera una paleta propia (violaría "no inventar paleta").
- Mapeo de fases: Fase 5 → `init` + `shape <data-story>` (brief, sin codear; el gate de aprobación queda entre fases). Fase 6 → construir según el brief; después `audit docs/` (a11y/perf/responsive) y `polish docs/` (pase final). No usar `craft` (haría shape+build de golpe y saltaría el gate).

## Datos
- Fuente canónica (versionada): `data/raw/Coffee Shop Sales.xlsx`, hoja `Transactions`, 149.116 filas, 11 columnas, ventana 2023-01-01→2023-06-30. Detalle en `data/raw/EXPLORATION.md`.
- BDD del proyecto: `coffee_shop_sales` en `XTREMUS\DB001`. Tabla raw: `raw.transactions_raw` (todo NVARCHAR); castear en el SP de transformación (Fase 3), no en la carga.
- Ingesta (Fase 1): `OPENROWSET`+ACE OLEDB falló (Access Denied vía DCOM, no arreglable sin tocar config de máquina). Mecanismo elegido: `src/00_xlsx_to_csv.py` (pandas) convierte el xlsx a `outputs/staging/coffee_shop_sales.csv` (no versionado, `outputs/` está en .gitignore); `raw.usp_import_transactions_raw` (src/02_sp_import_raw_transactions.sql) hace `TRUNCATE` + `BULK INSERT` con `ROWTERMINATOR='0x0d0a'` (pandas.to_csv en Windows escribe CRLF). Sin comas embebidas en el dataset → CSV plano sin quoting es seguro. Re-ejecutar el .py antes del SP si el xlsx cambia.
- Calidad (Fase 2): dataset limpio de fábrica — 0 nulos, 0 duplicados, PK natural `transaction_id` (149.116 únicos, 340 huecos inocuos), ventana 2023-01-01→06-30 completa, todo parseable. Hallazgo clave: `unit_price` es variable por producto (98 pares product_id|price para 80 productos) → va al grano del fact, NO a `dim_product`. Detalle en `data/raw/QUALITY.md`.
- Modelo objetivo (Fase 3): estrella ligera en esquema `core` — `fact_sale_line` (grano = línea, PK natural `transaction_id`) + `dim_date`/`dim_time`/`dim_store`/`dim_product` (PK naturales, sin surrogate keys). `core.usp_transform_core` (src/04_sp_transform_core.sql) puebla desde raw; conteos verificados: 149.116 filas fact = raw, 181 fechas, 25.762 horas, 3 tiendas, 80 productos, revenue $698.812,33 = Fase 2. Nota MCP: `TRUNCATE` falla en tablas referenciadas por FK aunque estén vacías (bloqueo de SQL Server, no del proyecto) → dims usan `DELETE`, solo `fact_sale_line` usa `TRUNCATE`.
- Capa de consumo (Fase 4): esquema `analysis` (src/05_analysis_schema.sql), una vista por historia (`v_growth_decomposition`, `v_hourly_heatmap`, `v_store_profile`, `v_product_portfolio`, `v_basket_proxy`), exportada a `docs/data/*.json` vía `src/06_export_analysis_json.py` (pyodbc + `FOR JSON PATH`). Conteos verificados: revenue total $698.812,33 = Fase 2/3 en todas las vistas que lo agregan. Hallazgo de `v_basket_proxy`: el attach rate de Bakery es MENOR en tickets de café-mañanero (56,4%) que en el resto (75,0%; lift 0,75) — contrario a la hipótesis intuitiva, dato real a llevar al data-story. Nota de grano: `transaction_id` es 1:1 con fila (no hay ticket real multi-línea); Q5 usa store+fecha+timestamp exacto como proxy de ticket (29.260 de 116.790 grupos-timestamp tienen >1 línea).
- Power BI (Fase 7): `powerbi/coffee_shop_sales.pbip` (Import desde `core`). Modelo construido vía `powerbi-modeling-mcp` contra el Desktop en vivo + **Ctrl-S manual de Erick** para persistir a disco (NO escribir TMDL a mano — ver memoria `powerbi-fase7-workflow`); tablas importadas por Erick con prefijo `core ` (`core fact_sale_line`, etc.). Estrella + `dim_date` date table; 2 calc tables aux (`ticket_proxy` 29.260 tickets, `growth_step`); 33 medidas DAX en `_Measures` (headlines idénticos a Fase 4: revenue $698.812,33; +103,8% = tráfico ×2,04 × basket ×1,003 × precio ×0,995; morning 45,8%; 43 productos/80%; lift 0,75). Theme dark de marca `powerbi/theme/coffee_shop_sales.theme.json` (Erick lo **importa manualmente**; queda en `Report/StaticResources/RegisteredResources/`). Reporte PBIR 4 páginas (Overview, Growth con waterfall, Rhythm&Stores con heatmap, Products con Pareto+scatter+attach) generado por script Node determinista (`scratchpad/gen.js`), `validate` 0/0, filter pane oculto (`report.json objects.outspacePane.visible=false`, requiere **reopen** no solo reload). Capturas en `powerbi/captures/*.png`; spec en `powerbi/_brief/report-spec.md`. Nota locale: los decimales salen con coma (es-CO) en la máquina local; en-US/publicado usa punto (cosmético).
- Data-story (Fase 6): `docs/index.html` + `docs/assets/story.js` (scrollytelling, sin build). ECharts vía CDN (jsdelivr) + Google Fonts (Cormorant/Barlow/JetBrains); tokens de marca vía `docs/assets/tokens/*.css`. Los 5 charts se calculan en JS desde `docs/data/*.json` (Q1 agrega los totales mensuales en cliente; nada hardcodeado salvo los fallbacks). Toggle light/dark (localStorage + `prefers-color-scheme`); hero dark art-directed toggle-independiente; paletas de chart theme-aware (neutrales `strong`/`quiet` + rampa secuencial ámbar en dark). Emphasis pattern = mute-all-highlight-one por beat. Fallbacks accesibles (tablas sin-JS) + reduced-motion (charts a estado final). Headlines verificados contra el fact: Q1 +104% = ×2,04 txns (qty +0,3%, precio −0,5%); Q2 7–10h = 45,8% del revenue; Q3 Coffee beans 7,9% HK vs ~4,4–4,9%; Q4 43 de 80 productos para el 80% (no hay 80/20); Q5 lift 0,75. **Nota a11y**: `--text-secondary` (#6e6a62) da 4,29:1 sobre el canvas → override a `#5c5850` solo en light (`[data-theme="light"]`) para pasar AA. `/impeccable audit` + `polish` aplicados: folio editorial en vez de eyebrow tracked-caps (anti-referencia), heading order sin saltos, `<summary>` ≥24px, echarts `defer`. Verificado en Playwright (light/dark, 375px, 5 charts, 0 errores de consola).
- Publicación (Fase 8): remote público `https://github.com/erickgarciaoh/coffee-shop-sales-analysis` (creado vía `gh repo create`, único paso autorizado a crear remote). Pages activado desde `master:/docs` vía API (`gh api repos/.../pages`) → sitio en vivo `https://erickgarciaoh.github.io/coffee-shop-sales-analysis/`. README de portfolio en la raíz con las 5 findings, metodología y captura del hero dark (`assets/readme/data-story-hero.png`, capturada con Playwright sirviendo `docs/` por HTTP local — el data-story hace `fetch` de JSON, no funciona con `file://`). `.claude/settings.json` revisado (vacío, sin rutas/secretos) antes de hacer público el repo.

## Convenciones
- SQL en src/ numerado por orden de ejecución (01_, 02_, ...). Comentarios e identificadores en inglés.
- Una vista analítica = una pregunta de negocio. Calcular desde el fact, no hardcodear.
- Declarar supuestos del analista como hipótesis en los entregables, no como hechos. En proyecciones/forecasts, declarar límites del método (ej. "techo de planificación, no pronóstico").
- Idioma de los outputs: el data-story HTML y el reporte de Power BI se redactan en INGLÉS (títulos, copy, labels, tooltips). El desarrollo/conversación sigue en español; solo los entregables van en inglés.
