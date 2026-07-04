# Fase 2 — Calidad de datos y verificación de premisas

Perfilado ejecutado contra `raw.transactions_raw` (coffee_shop_sales, XTREMUS\DB001), no contra el xlsx. Complementa `EXPLORATION.md` (análisis pre-ingesta): aquí se **verifica** cada premisa contra la fuente cargada y se documentan hallazgos nuevos.

## 1. Premisas confirmadas contra la BDD

| Premisa (EXPLORATION.md) | Verificado en raw | Estado |
|---|---|---|
| 149.116 filas, sin truncamiento | `COUNT(*)` = 149.116 | Confirmado |
| Ventana 2023-01-01 → 2023-06-30 | min/max `transaction_date` idénticos | Confirmado |
| Horario operativo 06:00–20:59 | min 06:00:00 / max 20:59:32 | Confirmado |
| `transaction_id` único (PK natural) | 149.116 distintos = filas; 0 duplicados | Confirmado |
| 340 huecos en la secuencia de ID | span 1–149.456 = 149.456; gaps = 340 | Confirmado |
| 25.762 tiempos distintos | `COUNT(DISTINCT time)` = 25.762 | Confirmado |
| qty 1–8, ~98% es 1 o 2 | qty∈{1,2} = 145.801 = 97,8% | Confirmado |
| 3 tiendas, volumen casi idéntico | Hell's Kitchen 50.735 / Astoria 50.599 / Lower Manhattan 47.782 | Confirmado |
| 80 productos, `product_id` ↔ `product_detail` 1:1 | 80 product_id, 80 pares detalle, 80 tuplas full-jerarquía | Confirmado |
| 9 categorías, 29 tipos, jerarquía limpia | cat=9, type=29, cada product_id → 1 sola (cat,type,detail) | Confirmado |
| unit_price $0,80–$45,00 | min 0,80 / max 45,00 | Confirmado |
| Revenue total ≈ $698.812 | Σ(qty×price) = 698.812,33 | Confirmado |
| 0 nulos, 0 filas negativas/cero | nulos=0 en 11 cols; qty≤0=0; price≤0=0 | Confirmado |

Todas las columnas son parseables sin excepción: `TRY_CONVERT` a date/time/int/decimal falla en 0 filas. El cast en Fase 3 es seguro sin defensivas por fila mala.

## 2. Hallazgo nuevo — precio variable por producto (relevante para el modelo)

`unit_price` **no es atributo fijo del producto**. Hay 80 `product_id` pero 98 pares `product_id|unit_price`: 18 productos registran más de un precio.

Patrón:
- **Bakery (10 productos):** un precio dominante (~1.900–3.000 filas) más una variante rara de exactamente **+25%** (3,25→4,06; 3,75→4,69; 3,50→4,38; 4,50→5,63), presente en 2–26 filas. Repartida por toda la ventana temporal y concentrada casi siempre en una sola tienda (store 5). No es un cambio de precio con fecha de corte: parece ruido esporádico de captura o ajuste puntual.
- **Producto 87 (Ouro Brasileiro shot):** dos precios de alto volumen — 2,10 (750 filas) y 3,00 (1.472). Ambos abarcan toda la ventana, en stores 5 y 8. Split de precio real, no anomalía.
- **Branded / Coffee beans (p.ej. 9, 81, 82, 83):** 2–4 precios dispersos (12/22,50/23/28). SKUs de merch/grano con precios genuinamente distintos.

**Implicación de diseño (Fase 3):** `unit_price` vive en el **grano del hecho** (`fact_sale_line`), no como columna fija de `dim_product`. Revenue = `qty × unit_price` calculado desde el fact. `dim_product` puede llevar un precio de referencia (modal) solo como atributo descriptivo, nunca como base del revenue. No se "corrige" ni se colapsa el precio: se respeta el registrado por transacción.

## 3. Matices analíticos detectados

- **Crecimiento no monótono:** el volumen NO se duplica linealmente. Febrero cae bajo enero (16.359 < 17.314 txns; parte es efecto días-del-mes: 28 vs 31). El salto real es marzo→junio. La descomposición del crecimiento debe normalizar por días operativos, no comparar meses crudos.

| Mes | Txns | Unidades | Revenue |
|---|---|---|---|
| 2023-01 | 17.314 | 24.870 | 81.677,74 |
| 2023-02 | 16.359 | 23.550 | 76.145,19 |
| 2023-03 | 21.229 | 30.406 | 98.834,68 |
| 2023-04 | 25.335 | 36.469 | 118.941,08 |
| 2023-05 | 33.527 | 48.233 | 156.727,76 |
| 2023-06 | 35.352 | 50.942 | 166.485,88 |

- **Curva horaria:** pico mañanero fuerte 07–10h (concentra la mayor densidad), meseta plana mediodía-tarde, caída hasta el cierre. Hora 20 es parcial (603 filas). Consistente con perfil de cafetería.
- **340 huecos de ID:** inocuos para el análisis (posibles anulaciones). No hay forma de recuperarlos ni afectan agregados.

## 4. Reglas de limpieza / transformación (input a Fase 3)

Dataset limpio de fábrica: el trabajo de Fase 3 es **castear y modelar**, no depurar.

1. Cast directo: `transaction_id`→int, `transaction_date`→date, `transaction_time`→time, `transaction_qty`→int, `store_id`/`product_id`→int, `unit_price`→decimal(10,2). Sin filtros de fila (no hay basura).
2. Sin recorte de ventana temporal: los 181 días son todos válidos y se conservan.
3. `unit_price` al fact; `dim_product` con precio modal como referencia.
4. Derivar `line_revenue = transaction_qty * unit_price` en el fact (columna calculada o en la vista de carga).
5. Modelo objetivo: estrella ligera — `fact_sale_line` (grano = línea de transacción) + `dim_product` (jerarquía cat→type→detail) + `dim_store` + `dim_date` + `dim_time`.

## 5. Limitaciones (heredadas, confirmadas)

- Sin ID de cliente ni de ticket → nada de retención/LTV/basket real. El "market basket" sólo como proxy de co-ocurrencia tienda+timestamp, declarando la asunción.
- 6 meses de un año → no hay estacionalidad anual estimable; sólo intra-semana e intra-día. El crecimiento ene→jun no se puede separar de estacionalidad de clima.
- Dataset ficticio y muy limpio: demuestra técnica analítica, no descubrimiento de problemas de calidad reales.
