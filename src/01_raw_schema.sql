-- Fase 1: schema + tabla raw. Todo NVARCHAR; casteo real en Fase 3.
USE coffee_shop_sales;
GO

IF SCHEMA_ID('raw') IS NULL
    EXEC('CREATE SCHEMA raw');
GO

IF OBJECT_ID('raw.transactions_raw') IS NULL
BEGIN
    CREATE TABLE raw.transactions_raw (
        transaction_id      NVARCHAR(50),
        transaction_date    NVARCHAR(50),
        transaction_time    NVARCHAR(50),
        transaction_qty     NVARCHAR(50),
        store_id            NVARCHAR(50),
        store_location      NVARCHAR(100),
        product_id          NVARCHAR(50),
        unit_price          NVARCHAR(50),
        product_category    NVARCHAR(100),
        product_type        NVARCHAR(100),
        product_detail      NVARCHAR(200)
    );
END
GO
