-- Fase 4: esquema analysis. Una vista por pregunta de negocio (Q1-Q5), calculada desde core.fact_sale_line.
-- Nota de grano: transaction_id es 1:1 con fila (no hay tickets multi-linea reales en el dataset).
-- Q5 usa store_id+full_date+time_of_day como proxy de "ticket" (asuncion declarada, ver README de la vista).
USE coffee_shop_sales;
GO

IF SCHEMA_ID('analysis') IS NULL
    EXEC('CREATE SCHEMA analysis');
GO

-- =====================================================================================
-- Q1: v_growth_decomposition
-- Descompone revenue en transacciones x qty media x precio medio, por tienda y categoria,
-- normalizado por dias operativos (para separar "crece el negocio" de "esta mas ocupado").
-- =====================================================================================
CREATE OR ALTER VIEW analysis.v_growth_decomposition AS
WITH store_days AS (
    -- dias operativos por tienda-mes: a nivel de tienda, no de categoria,
    -- para que el denominador no se reduzca si una categoria no vendio algun dia.
    SELECT
        f.store_id,
        d.year,
        d.month,
        COUNT(DISTINCT f.full_date) AS operating_days
    FROM core.fact_sale_line AS f
    INNER JOIN core.dim_date AS d ON d.full_date = f.full_date
    GROUP BY f.store_id, d.year, d.month
),
cat_month AS (
    SELECT
        f.store_id,
        p.product_category,
        d.year,
        d.month,
        MIN(d.month_name) AS month_name,
        COUNT(*) AS transactions,
        SUM(f.transaction_qty) AS units_sold,
        SUM(f.line_revenue) AS revenue
    FROM core.fact_sale_line AS f
    INNER JOIN core.dim_date AS d ON d.full_date = f.full_date
    INNER JOIN core.dim_product AS p ON p.product_id = f.product_id
    GROUP BY f.store_id, p.product_category, d.year, d.month
)
SELECT
    cm.store_id,
    s.store_location,
    cm.product_category,
    cm.year,
    cm.month,
    cm.month_name,
    sd.operating_days,
    cm.transactions,
    cm.units_sold,
    cm.revenue,
    CAST(cm.units_sold AS DECIMAL(18,4)) / NULLIF(cm.transactions, 0) AS avg_qty_per_transaction,
    CAST(cm.revenue AS DECIMAL(18,4)) / NULLIF(cm.units_sold, 0) AS avg_unit_price,
    CAST(cm.transactions AS DECIMAL(18,4)) / NULLIF(sd.operating_days, 0) AS transactions_per_day,
    CAST(cm.revenue AS DECIMAL(18,4)) / NULLIF(sd.operating_days, 0) AS revenue_per_day
FROM cat_month AS cm
INNER JOIN core.dim_store AS s ON s.store_id = cm.store_id
INNER JOIN store_days AS sd ON sd.store_id = cm.store_id AND sd.year = cm.year AND sd.month = cm.month;
GO

-- =====================================================================================
-- Q2: v_hourly_heatmap
-- Cuando se gana el dia: heatmap hora x dia-de-semana (todas las tiendas agregadas;
-- la comparacion entre tiendas es Q3). Incluye flag de ventana matutina (07-10h) y
-- participacion porcentual dentro de su dia-de-semana y sobre el total, para leer
-- el peso de la manana sin post-procesar en el cliente.
-- =====================================================================================
CREATE OR ALTER VIEW analysis.v_hourly_heatmap AS
WITH hourly AS (
    SELECT
        d.weekday_iso,
        d.weekday_name,
        t.hour,
        COUNT(*) AS transactions,
        SUM(f.transaction_qty) AS units_sold,
        SUM(f.line_revenue) AS revenue
    FROM core.fact_sale_line AS f
    INNER JOIN core.dim_date AS d ON d.full_date = f.full_date
    INNER JOIN core.dim_time AS t ON t.time_of_day = f.time_of_day
    GROUP BY d.weekday_iso, d.weekday_name, t.hour
)
SELECT
    weekday_iso,
    weekday_name,
    hour,
    CASE WHEN hour BETWEEN 7 AND 9 THEN 1 ELSE 0 END AS is_morning_window,
    transactions,
    units_sold,
    revenue,
    CAST(revenue AS DECIMAL(18,4)) * 100.0 / NULLIF(SUM(revenue) OVER (PARTITION BY weekday_iso), 0) AS pct_of_weekday_revenue,
    CAST(revenue AS DECIMAL(18,4)) * 100.0 / NULLIF(SUM(revenue) OVER (), 0) AS pct_of_total_revenue
FROM hourly;
GO

-- =====================================================================================
-- Q3: v_store_profile
-- Son las 3 tiendas el mismo negocio: mix de producto, ticket medio y curva horaria
-- por tienda, casi-mismo volumen. Grano heterogeneo controlado por metric_group,
-- pensado para alimentar 3 sub-charts del mismo capitulo del data-story.
-- =====================================================================================
CREATE OR ALTER VIEW analysis.v_store_profile AS
WITH store_totals AS (
    SELECT
        store_id,
        COUNT(*) AS transactions,
        SUM(transaction_qty) AS units_sold,
        SUM(line_revenue) AS revenue,
        COUNT(DISTINCT full_date) AS operating_days
    FROM core.fact_sale_line
    GROUP BY store_id
)
SELECT
    st.store_id,
    s.store_location,
    'summary' AS metric_group,
    CAST(NULL AS NVARCHAR(200)) AS dimension_key,
    CAST(NULL AS NVARCHAR(200)) AS dimension_label,
    st.transactions,
    st.units_sold,
    st.revenue,
    CAST(st.revenue AS DECIMAL(18,4)) / NULLIF(st.units_sold, 0) AS avg_price,
    CAST(100.0 AS DECIMAL(18,4)) AS revenue_share_pct,
    CAST(st.revenue AS DECIMAL(18,4)) / NULLIF(st.transactions, 0) AS avg_ticket,
    st.operating_days
FROM store_totals AS st
INNER JOIN core.dim_store AS s ON s.store_id = st.store_id

UNION ALL

SELECT
    f.store_id,
    s.store_location,
    'category_mix' AS metric_group,
    p.product_category AS dimension_key,
    p.product_category AS dimension_label,
    COUNT(*) AS transactions,
    SUM(f.transaction_qty) AS units_sold,
    SUM(f.line_revenue) AS revenue,
    CAST(SUM(f.line_revenue) AS DECIMAL(18,4)) / NULLIF(SUM(f.transaction_qty), 0) AS avg_price,
    CAST(SUM(f.line_revenue) AS DECIMAL(18,4)) * 100.0 / NULLIF(st.revenue, 0) AS revenue_share_pct,
    CAST(NULL AS DECIMAL(18,4)) AS avg_ticket,
    CAST(NULL AS INT) AS operating_days
FROM core.fact_sale_line AS f
INNER JOIN core.dim_product AS p ON p.product_id = f.product_id
INNER JOIN core.dim_store AS s ON s.store_id = f.store_id
INNER JOIN store_totals AS st ON st.store_id = f.store_id
GROUP BY f.store_id, s.store_location, p.product_category, st.revenue

UNION ALL

SELECT
    f.store_id,
    s.store_location,
    'hourly_curve' AS metric_group,
    CAST(t.hour AS NVARCHAR(200)) AS dimension_key,
    CAST(t.hour AS NVARCHAR(200)) + ':00' AS dimension_label,
    COUNT(*) AS transactions,
    SUM(f.transaction_qty) AS units_sold,
    SUM(f.line_revenue) AS revenue,
    CAST(SUM(f.line_revenue) AS DECIMAL(18,4)) / NULLIF(SUM(f.transaction_qty), 0) AS avg_price,
    CAST(SUM(f.line_revenue) AS DECIMAL(18,4)) * 100.0 / NULLIF(st.revenue, 0) AS revenue_share_pct,
    CAST(NULL AS DECIMAL(18,4)) AS avg_ticket,
    CAST(NULL AS INT) AS operating_days
FROM core.fact_sale_line AS f
INNER JOIN core.dim_time AS t ON t.time_of_day = f.time_of_day
INNER JOIN core.dim_store AS s ON s.store_id = f.store_id
INNER JOIN store_totals AS st ON st.store_id = f.store_id
GROUP BY f.store_id, s.store_location, t.hour, st.revenue;
GO

-- =====================================================================================
-- Q4: v_product_portfolio
-- Que productos pagan el alquiler: Pareto 80/20 por revenue + cuadrante volumen x precio.
-- Grano: producto.
-- =====================================================================================
CREATE OR ALTER VIEW analysis.v_product_portfolio AS
WITH product_agg AS (
    SELECT
        p.product_id,
        p.product_category,
        p.product_type,
        p.product_detail,
        COUNT(*) AS transactions,
        SUM(f.transaction_qty) AS units_sold,
        SUM(f.line_revenue) AS revenue
    FROM core.fact_sale_line AS f
    INNER JOIN core.dim_product AS p ON p.product_id = f.product_id
    GROUP BY p.product_id, p.product_category, p.product_type, p.product_detail
),
ranked AS (
    SELECT
        pa.*,
        CAST(pa.revenue AS DECIMAL(18,4)) / NULLIF(pa.units_sold, 0) AS avg_price,
        ROW_NUMBER() OVER (ORDER BY pa.revenue DESC) AS revenue_rank,
        SUM(pa.revenue) OVER (ORDER BY pa.revenue DESC ROWS UNBOUNDED PRECEDING) AS cumulative_revenue,
        SUM(pa.revenue) OVER () AS total_revenue,
        PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY pa.units_sold) OVER () AS median_units_sold,
        PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY CAST(pa.revenue AS DECIMAL(18,4)) / NULLIF(pa.units_sold, 0)) OVER () AS median_avg_price
    FROM product_agg AS pa
)
SELECT
    product_id,
    product_category,
    product_type,
    product_detail,
    transactions,
    units_sold,
    revenue,
    avg_price,
    revenue_rank,
    cumulative_revenue,
    CAST(cumulative_revenue AS DECIMAL(18,4)) * 100.0 / NULLIF(total_revenue, 0) AS cumulative_revenue_pct,
    CASE
        WHEN CAST(cumulative_revenue AS DECIMAL(18,4)) * 100.0 / NULLIF(total_revenue, 0) <= 80 THEN 'A'
        WHEN CAST(cumulative_revenue AS DECIMAL(18,4)) * 100.0 / NULLIF(total_revenue, 0) <= 95 THEN 'B'
        ELSE 'C'
    END AS pareto_class,
    CASE WHEN units_sold >= median_units_sold THEN 'High volume' ELSE 'Low volume' END AS volume_quadrant,
    CASE WHEN avg_price >= median_avg_price THEN 'High price' ELSE 'Low price' END AS price_quadrant,
    CASE WHEN units_sold >= median_units_sold THEN 'High volume' ELSE 'Low volume' END
        + ' / ' + CASE WHEN avg_price >= median_avg_price THEN 'high price' ELSE 'low price' END AS quadrant_label
FROM ranked;
GO

-- =====================================================================================
-- Q5: v_basket_proxy
-- Que se vende junto: attach rate Bakery <-> cafe mañanero.
-- Asuncion declarada: no existe un ticket real (transaction_id es 1:1 con fila).
-- Se usa store_id + full_date + time_of_day como proxy de "misma orden" (co-ocurrencia
-- exacta de timestamp en la misma tienda). 29.260 de 116.790 grupos timestamp tienen
-- mas de 1 linea, lo que hace el proxy util pero parcial: solo captura ordenes cuyas
-- lineas quedaron registradas con timestamp identico.
-- =====================================================================================
CREATE OR ALTER VIEW analysis.v_basket_proxy AS
WITH ticket_proxy AS (
    SELECT
        f.store_id,
        f.full_date,
        f.time_of_day,
        MAX(CASE WHEN p.product_category = 'Coffee' AND DATEPART(HOUR, f.time_of_day) BETWEEN 7 AND 9 THEN 1 ELSE 0 END) AS has_morning_coffee,
        MAX(CASE WHEN p.product_category = 'Bakery' THEN 1 ELSE 0 END) AS has_bakery
    FROM core.fact_sale_line AS f
    INNER JOIN core.dim_product AS p ON p.product_id = f.product_id
    GROUP BY f.store_id, f.full_date, f.time_of_day
    HAVING COUNT(*) > 1
),
segmented AS (
    SELECT
        CASE WHEN has_morning_coffee = 1 THEN 'morning_coffee' ELSE 'baseline_other' END AS segment,
        COUNT(*) AS total_tickets,
        SUM(has_bakery) AS tickets_with_bakery
    FROM ticket_proxy
    GROUP BY CASE WHEN has_morning_coffee = 1 THEN 'morning_coffee' ELSE 'baseline_other' END
),
rated AS (
    SELECT
        segment,
        total_tickets,
        tickets_with_bakery,
        CAST(tickets_with_bakery AS DECIMAL(18,4)) * 100.0 / NULLIF(total_tickets, 0) AS attach_rate_pct
    FROM segmented
)
SELECT
    r.segment,
    r.total_tickets,
    r.tickets_with_bakery,
    r.attach_rate_pct,
    m.attach_rate_pct / NULLIF(b.attach_rate_pct, 0) AS lift_vs_baseline
FROM rated AS r
CROSS JOIN (SELECT attach_rate_pct FROM rated WHERE segment = 'morning_coffee') AS m
CROSS JOIN (SELECT attach_rate_pct FROM rated WHERE segment = 'baseline_other') AS b;
GO
