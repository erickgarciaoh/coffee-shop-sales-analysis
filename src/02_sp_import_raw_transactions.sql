-- Fase 1: SP importador. Fuente canonica: data/raw/Coffee Shop Sales.xlsx
-- Carga via CSV intermedio (outputs/staging/coffee_shop_sales.csv, generado con
-- src/00_xlsx_to_csv.py) por incompatibilidad de OPENROWSET+ACE OLEDB
-- en esta instancia (Access Denied via DCOM). Sin comas embebidas en el dataset:
-- CSV plano, sin quoting, es seguro.
USE coffee_shop_sales;
GO

CREATE OR ALTER PROCEDURE raw.usp_import_transactions_raw
    @csv_path NVARCHAR(500) = 'D:\Dev\Projects\coffee-shop-sales-analysis\outputs\staging\coffee_shop_sales.csv'
AS
BEGIN
    SET NOCOUNT ON;

    TRUNCATE TABLE raw.transactions_raw;

    DECLARE @sql NVARCHAR(MAX) = N'
    BULK INSERT raw.transactions_raw
    FROM ''' + @csv_path + N'''
    WITH (
        FIRSTROW = 2,
        FORMAT = ''CSV'',
        CODEPAGE = ''65001'',
        FIELDTERMINATOR = '','',
        ROWTERMINATOR = ''0x0d0a'',
        TABLOCK
    );';

    EXEC sp_executesql @sql;

    SELECT COUNT(*) AS rows_loaded FROM raw.transactions_raw;
END
GO
