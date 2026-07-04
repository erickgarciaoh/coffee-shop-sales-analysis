-- Fase 3: SP de transformacion. Castea raw.transactions_raw y puebla el modelo core
-- (estrella ligera: fact_sale_line + dim_date/dim_time/dim_store/dim_product).
-- Dataset limpio de fabrica (ver data/raw/QUALITY.md): cast directo, sin filtros de fila.
USE coffee_shop_sales;
GO

CREATE OR ALTER PROCEDURE core.usp_transform_core
AS
BEGIN
    SET NOCOUNT ON;

    -- fact primero (TRUNCATE; nada lo referencia). Los dims usan DELETE:
    -- TRUNCATE lo bloquea el FK de fact_sale_line aunque este vacio.
    TRUNCATE TABLE core.fact_sale_line;
    DELETE FROM core.dim_product;
    DELETE FROM core.dim_store;
    DELETE FROM core.dim_time;
    DELETE FROM core.dim_date;

    -- dim_date: calendario completo del rango presente en raw (181 dias, sin huecos)
    ;WITH bounds AS (
        SELECT
            MIN(TRY_CONVERT(date, transaction_date, 23)) AS min_date,
            MAX(TRY_CONVERT(date, transaction_date, 23)) AS max_date
        FROM raw.transactions_raw
    ),
    calendar AS (
        SELECT min_date AS full_date FROM bounds
        UNION ALL
        SELECT DATEADD(DAY, 1, c.full_date)
        FROM calendar AS c
        CROSS JOIN bounds
        WHERE DATEADD(DAY, 1, c.full_date) <= bounds.max_date
    )
    INSERT INTO core.dim_date (full_date, year, month, month_name, day, day_of_year, weekday_iso, weekday_name, is_weekend)
    SELECT
        full_date,
        YEAR(full_date),
        MONTH(full_date),
        DATENAME(MONTH, full_date),
        DAY(full_date),
        DATEPART(DAYOFYEAR, full_date),
        ((DATEPART(WEEKDAY, full_date) + @@DATEFIRST - 2) % 7) + 1,
        DATENAME(WEEKDAY, full_date),
        CASE WHEN ((DATEPART(WEEKDAY, full_date) + @@DATEFIRST - 2) % 7) + 1 IN (6, 7) THEN 1 ELSE 0 END
    FROM calendar
    OPTION (MAXRECURSION 366);

    -- dim_time: horas-de-dia distintas presentes en raw (se repiten entre dias)
    INSERT INTO core.dim_time (time_of_day, hour, minute, second)
    SELECT DISTINCT
        t.time_of_day,
        DATEPART(HOUR, t.time_of_day),
        DATEPART(MINUTE, t.time_of_day),
        DATEPART(SECOND, t.time_of_day)
    FROM (
        SELECT TRY_CONVERT(time(0), transaction_time, 108) AS time_of_day
        FROM raw.transactions_raw
    ) AS t;

    -- dim_store
    INSERT INTO core.dim_store (store_id, store_location)
    SELECT DISTINCT
        TRY_CONVERT(SMALLINT, store_id),
        store_location
    FROM raw.transactions_raw;

    -- dim_product: jerarquia + precio modal (mas frecuente; empate -> precio mas bajo)
    ;WITH price_freq AS (
        SELECT
            TRY_CONVERT(SMALLINT, product_id) AS product_id,
            product_category,
            product_type,
            product_detail,
            TRY_CONVERT(DECIMAL(10,2), unit_price) AS unit_price,
            COUNT(*) AS n,
            ROW_NUMBER() OVER (
                PARTITION BY TRY_CONVERT(SMALLINT, product_id)
                ORDER BY COUNT(*) DESC, TRY_CONVERT(DECIMAL(10,2), unit_price) ASC
            ) AS rn
        FROM raw.transactions_raw
        GROUP BY TRY_CONVERT(SMALLINT, product_id), product_category, product_type, product_detail, TRY_CONVERT(DECIMAL(10,2), unit_price)
    )
    INSERT INTO core.dim_product (product_id, product_category, product_type, product_detail, modal_unit_price)
    SELECT product_id, product_category, product_type, product_detail, unit_price
    FROM price_freq
    WHERE rn = 1;

    -- fact_sale_line: grano = linea de transaccion (1 fila = 1 producto vendido)
    INSERT INTO core.fact_sale_line (transaction_id, full_date, time_of_day, store_id, product_id, transaction_qty, unit_price)
    SELECT
        TRY_CONVERT(INT, transaction_id),
        TRY_CONVERT(date, transaction_date, 23),
        TRY_CONVERT(time(0), transaction_time, 108),
        TRY_CONVERT(SMALLINT, store_id),
        TRY_CONVERT(SMALLINT, product_id),
        TRY_CONVERT(SMALLINT, transaction_qty),
        TRY_CONVERT(DECIMAL(10,2), unit_price)
    FROM raw.transactions_raw;

    SELECT
        (SELECT COUNT(*) FROM raw.transactions_raw)   AS raw_rows,
        (SELECT COUNT(*) FROM core.fact_sale_line)    AS fact_rows,
        (SELECT COUNT(*) FROM core.dim_date)          AS dim_date_rows,
        (SELECT COUNT(*) FROM core.dim_time)          AS dim_time_rows,
        (SELECT COUNT(*) FROM core.dim_store)         AS dim_store_rows,
        (SELECT COUNT(*) FROM core.dim_product)       AS dim_product_rows;
END
GO
