# Coffee Shop Sales — Exploración

## 1. Contexto y origen
Registros transaccionales de Maven Roasters, cadena ficticia de café con 3 locales en NYC (Maven Analytics). Un archivo `Coffee Shop Sales.xlsx`, hoja única `Transactions`. **149.116 filas**, ventana **2023-01-01 → 2023-06-30** (181 días, cobertura completa: hay ventas todos los días). Revenue total implícito: **$698.812**.

## 2. Estructura
Tabla única, grano = **línea de transacción** (un producto por fila; no hay ticket multi-línea identificable).

| Columna | Tipo | Notas verificadas |
|---|---|---|
| `transaction_id` | int | Único (PK). Max 149.456 vs 149.116 filas → 340 IDs faltantes (~0,2%), secuencia con huecos |
| `transaction_date` | date | 181 valores, sin huecos de calendario |
| `transaction_time` | time | 25.762 valores; horario operativo 06:00–20:59 |
| `transaction_qty` | int | 1–8; 98% es 1 o 2 |
| `store_id` / `store_location` | int / str | 3 tiendas: Hell's Kitchen (50.735), Astoria (50.599), Lower Manhattan (47.782) — volumen casi idéntico |
| `product_id` / `product_detail` | int / str | 80 productos, mapeo 1:1 |
| `product_category` | str | 9 categorías |
| `product_type` | str | 29 tipos (jerarquía categoría → tipo → producto) |
| `unit_price` | float | $0,80–$45,00 (max: café en grano "Civet Cat") |

No hay columna de revenue: se deriva `qty × unit_price`. No hay identificador de cliente ni de ticket → imposibilita análisis de cliente (LTV, retención, basket real).

## 3. Calidad de datos
- **0 nulos** en las 11 columnas; **0 duplicados** de fila completa.
- `transaction_id` único; 340 huecos en la secuencia (posibles anulaciones — inocuo, pero mencionable como hallazgo).
- Dimensión producto perfectamente consistente (`product_id` ↔ `product_detail` 1:1; cada producto pertenece a una sola categoría/tipo).
- Sin outliers sospechosos: precio max $45 corresponde a un producto premium real del catálogo, no a error de captura.
- Dataset limpio "de fábrica" — el reto no es limpieza, es profundidad analítica.

## 4. Preguntas de negocio (storytelling)
1. **¿El negocio está creciendo o solo está más ocupado?** El volumen mensual se duplica ene→jun (17.314 → 35.352 transacciones, +104%). ¿Es crecimiento real, estacionalidad de temperatura, o maduración de tiendas nuevas?
2. **¿Cuándo se gana el día?** Las horas 8–10 concentran ~37% del revenue diario. ¿Qué pasa si la mañana falla? ¿La tarde es rescatable o estructuralmente débil?
3. **¿Las 3 tiendas son el mismo negocio?** Volumen casi idéntico entre locales — ¿también lo son el mix de producto, el ticket medio y la curva horaria, o hay tres clientelas distintas bajo un mismo total?
4. **¿Qué productos pagan el alquiler?** Coffee + Tea = 67% del revenue. ¿El 80/20 aplica a nivel producto? ¿Qué rol juegan las categorías cola (Branded, Packaged Chocolate): margen, tráfico o ruido?
5. **¿Qué se vende junto?** Sin ticket ID no hay basket real, pero ¿la co-ocurrencia temporal (misma tienda, mismo minuto) permite aproximar attach rate de Bakery al café de la mañana?

## 5. Análisis de mayor valor (ranqueados)
1. **Descomposición del crecimiento** — el +104% ene→jun se descompone en drivers: transacciones × qty media × precio medio, por tienda y categoría. Técnica: descomposición multiplicativa de KPIs (mismo patrón volumen×precio del waterfall LTV del proyecto de referencia). Es la historia central del dataset.
2. **Perfil horario-semanal por tienda** — heatmap hora × día de semana, normalizado por tienda. Técnica: agregación bidimensional + comparación de distribuciones (chi-cuadrado si se quiere formalizar que las curvas difieren). Responde P2 y P3 y alimenta decisiones de staffing.
3. **Pareto y matriz de portafolio de producto** — curva 80/20 por revenue y matriz volumen vs precio (qué es tráfico, qué es margen). Técnica: análisis ABC + scatter cuadrantes. Responde P4.
4. **Estacionalidad intra-semanal formalizada** — descomposición de la serie diaria (tendencia + día-de-semana + residuo) con STL o medias móviles. Demuestra manejo de series temporales sin sobre-ingeniería para 181 puntos.
5. **Proxy de market basket** — co-ocurrencia tienda+timestamp como aproximación de ticket; attach rate de Bakery/Flavours sobre bebidas. Declarar explícitamente la asunción (mismo minuto ≈ mismo cliente). Técnica: reglas de asociación simplificadas (lift). Diferenciador frente al análisis típico de este dataset.

## 6. Recomendación de proyecto
- **Motor**: SQL Server (XTREMUS\DB001) — 149k filas es trivial; pipeline raw → estrella (fact_sale_line + dim_product jerárquico, dim_store, dim_date, dim_time) replica la metodología del repo de referencia y luce en portfolio.
- **Consumo**: Power BI es el fit natural (heatmaps horarios, decomposition tree de crecimiento, matriz de producto). Alternativa HTML story si se quiere pieza pública hosteada.
- **Perfil que demuestra**: retail analytics operativo — KPIs de tienda, staffing, portafolio de producto. Complementa (no repite) el proyecto de LTV.

## 7. Limitaciones
- **Sin ID de cliente ni de ticket**: nada de retención, frecuencia ni basket real. Cualquier análisis de "cliente" sería inventado — declararlo.
- **6 meses de un solo año**: la "estacionalidad anual" no es estimable; solo intra-semanal e intra-día. El crecimiento ene→jun no se puede separar de estacionalidad de clima con estos datos.
- Dataset ficticio y muy limpio: sirve para demostrar técnica, no descubrimiento de problemas de calidad reales.
