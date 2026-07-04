import json

import pyodbc

SERVER = r"XTREMUS\DB001"
DATABASE = "coffee_shop_sales"
OUT_DIR = r"D:\Dev\Projects\coffee-shop-sales-analysis\docs\data"

VIEWS = {
    "growth_decomposition": "analysis.v_growth_decomposition",
    "hourly_heatmap": "analysis.v_hourly_heatmap",
    "store_profile": "analysis.v_store_profile",
    "product_portfolio": "analysis.v_product_portfolio",
    "basket_proxy": "analysis.v_basket_proxy",
}

conn_str = (
    f"DRIVER={{ODBC Driver 17 for SQL Server}};"
    f"SERVER={SERVER};DATABASE={DATABASE};Trusted_Connection=yes;"
)

conn = pyodbc.connect(conn_str)
cursor = conn.cursor()

for filename, view in VIEWS.items():
    query = f"SELECT * FROM {view} FOR JSON PATH, INCLUDE_NULL_VALUES"
    cursor.execute(query)

    # FOR JSON PATH results come back chunked across rows of a single nvarchar(max) column
    chunks = [row[0] for row in cursor.fetchall()]
    raw_json = "".join(chunks) if chunks else "[]"

    data = json.loads(raw_json)
    out_path = f"{OUT_DIR}\\{filename}.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)

    print(f"{filename}.json: {len(data)} rows")

conn.close()
