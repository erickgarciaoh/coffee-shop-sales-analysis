-- Fase 3: esquema core (estrella ligera). Cast real vive en core.usp_transform_core.
USE coffee_shop_sales;
GO

IF SCHEMA_ID('core') IS NULL
    EXEC('CREATE SCHEMA core');
GO

IF OBJECT_ID('core.dim_date') IS NULL
BEGIN
    CREATE TABLE core.dim_date (
        full_date       DATE NOT NULL PRIMARY KEY,
        year            SMALLINT NOT NULL,
        month           TINYINT NOT NULL,
        month_name      VARCHAR(10) NOT NULL,
        day             TINYINT NOT NULL,
        day_of_year     SMALLINT NOT NULL,
        weekday_iso     TINYINT NOT NULL,   -- 1=lunes .. 7=domingo, independiente de @@DATEFIRST
        weekday_name    VARCHAR(10) NOT NULL,
        is_weekend      BIT NOT NULL
    );
END
GO

IF OBJECT_ID('core.dim_time') IS NULL
BEGIN
    CREATE TABLE core.dim_time (
        time_of_day     TIME(0) NOT NULL PRIMARY KEY,
        hour            TINYINT NOT NULL,
        minute          TINYINT NOT NULL,
        second          TINYINT NOT NULL
    );
END
GO

IF OBJECT_ID('core.dim_store') IS NULL
BEGIN
    CREATE TABLE core.dim_store (
        store_id        SMALLINT NOT NULL PRIMARY KEY,
        store_location  NVARCHAR(200) NOT NULL
    );
END
GO

IF OBJECT_ID('core.dim_product') IS NULL
BEGIN
    CREATE TABLE core.dim_product (
        product_id          SMALLINT NOT NULL PRIMARY KEY,
        product_category    NVARCHAR(200) NOT NULL,
        product_type        NVARCHAR(200) NOT NULL,
        product_detail      NVARCHAR(400) NOT NULL,
        modal_unit_price    DECIMAL(10,2) NOT NULL  -- precio mas frecuente; referencia, no base de revenue
    );
END
GO

IF OBJECT_ID('core.fact_sale_line') IS NULL
BEGIN
    CREATE TABLE core.fact_sale_line (
        transaction_id   INT NOT NULL PRIMARY KEY,
        full_date        DATE NOT NULL REFERENCES core.dim_date(full_date),
        time_of_day      TIME(0) NOT NULL REFERENCES core.dim_time(time_of_day),
        store_id         SMALLINT NOT NULL REFERENCES core.dim_store(store_id),
        product_id       SMALLINT NOT NULL REFERENCES core.dim_product(product_id),
        transaction_qty  SMALLINT NOT NULL,
        unit_price       DECIMAL(10,2) NOT NULL,
        line_revenue     AS (CAST(transaction_qty AS DECIMAL(10,2)) * unit_price) PERSISTED
    );
END
GO
