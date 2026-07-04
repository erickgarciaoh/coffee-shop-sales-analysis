# coffee-shop-sales-analysis

## Objetivo
<!-- Una o dos líneas: qué análisis y para quién (portfolio + reclutadores). -->

## Método
Pipeline SQL-céntrico construido con loops agénticos: ejecutar SQL real contra la BDD → leer el resultado/error → corregir. Cada fase = un commit. No codear sin plan acordado (regla anti-abandono); no reiniciar ni cambiar de rumbo sin decisión explícita de Erick. Idea nueva a mitad de camino → clasificar (ahora / backlog / descarte) antes de tocar nada.

Primer paso de cualquier sesión de trabajo: verificar que el MCP de SQL responde con un `list_databases` (mostrará master/tempdb/model/msdb aunque no haya BDD de usuario). Sin esa herramienta el loop no cierra el ciclo.

## Plan por fases
<!-- Esqueleto estándar de la metodología. Ajustar descripciones al dataset; no quitar fases sin decisión explícita. -->

| Fase | Descripción | Criterio de éxito | Estado |
|---|---|---|---|
| 0 | Setup: estructura, git, CLAUDE.md con plan | Repo versionado | Hecho |
| 1 | Ingesta: BDD del proyecto + tabla raw (todo NVARCHAR) + SP importador del/los archivo(s) de data/raw/ (loop ejecutar→corregir) | `COUNT(*)` en raw == filas del archivo (sin truncamiento) | Hecho |
| 2 | Exploración + calidad de datos: perfilar, VERIFICAR premisas contra la fuente real, fijar reglas de limpieza/ventana temporal, y PROPONER las preguntas de análisis que el dataset soporta | Doc de hallazgos; premisas confirmadas o corregidas; lista de preguntas de análisis (Fase 4) propuesta y aprobada por Erick | Pendiente |
| 3 | Transformación: SPs que limpian/castean y materializan el modelo procesado (estrella ligera: fact + dims) | Tablas core pobladas; conteos cuadran con raw | Pendiente |
| 4 | Análisis: una vista por pregunta de negocio en esquema `analysis`; export a JSON estático | Cada vista responde su pregunta; JSON generados | Pendiente |
| 5 | Diseño de delivery: copiar tokens de marca a docs/assets/, `/impeccable init` (PRODUCT.md + DESIGN.md) y `/impeccable shape` del data-story: mapeo historia→visual, layout (anti-bloatware). Sin codear | PRODUCT.md y DESIGN.md escritos; brief de visualización aprobado | Pendiente |
| 6 | HTML data-story en docs/ (front-end primario, hosteable en GitHub Pages), construido según el brief de Fase 5 con los tokens de marca; tras el build, `/impeccable audit docs/` y `/impeccable polish docs/` hasta refinar al máximo | Página carga, charts renderizan, usa tokens de marca; audit y polish pasados | Pendiente |
| 7 | Power BI: modelo + DAX + reporte PBIR + tema derivado de los tokens de marca + captura (capa aditiva) | Reporte abre y renderiza con el theme de marca; captura en powerbi/captures | Pendiente |
| 8 | Landing/repo: README de portfolio + captura del data-story para el README + crear remote público en GitHub, push y activar Pages desde /docs (única fase autorizada a crear remote) | Data-story en vivo accesible por URL; captura en el README | Pendiente |

Regla de corte anti-abandono: las fases 1→6 forman una pieza de portfolio completa y publicable por sí sola. La 7 es aditiva; si baja la energía, parar en 6 con entregable terminado, no a medias.

### Preguntas de análisis (Fase 4)
<!-- Se fijan en Fase 2 y se aprueban ANTES de construir (regla anti-abandono). Origen: (a) preguntas que trae Erick, (b) candidatas derivadas de la exploración cuando el dataset es desconocido (ej. bajado de internet), o (c) mezcla. Listar aquí las acordadas; marcar core vs adicionales. -->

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
- Calidad (Fase 2): <!-- nulos, duplicados, rangos, PK natural, ventana temporal --> 
- Modelo objetivo (Fase 3): estrella ligera — `fact_<grano>` + `dim_*`.
- Capa de consumo (Fase 4): esquema `analysis`, una vista por historia, exportada a docs/data/*.json.

## Convenciones
- SQL en src/ numerado por orden de ejecución (01_, 02_, ...). Comentarios e identificadores en inglés.
- Una vista analítica = una pregunta de negocio. Calcular desde el fact, no hardcodear.
- Declarar supuestos del analista como hipótesis en los entregables, no como hechos. En proyecciones/forecasts, declarar límites del método (ej. "techo de planificación, no pronóstico").
- Idioma de los outputs: el data-story HTML y el reporte de Power BI se redactan en INGLÉS (títulos, copy, labels, tooltips). El desarrollo/conversación sigue en español; solo los entregables van en inglés.
