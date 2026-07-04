import pandas as pd

src = r"D:\Dev\Projects\coffee-shop-sales-analysis\data\raw\Coffee Shop Sales.xlsx"
dst = r"D:\Dev\Projects\coffee-shop-sales-analysis\outputs\staging\coffee_shop_sales.csv"

df = pd.read_excel(src, sheet_name="Transactions")

df["transaction_date"] = df["transaction_date"].dt.strftime("%Y-%m-%d")
df["transaction_time"] = df["transaction_time"].apply(lambda t: t.strftime("%H:%M:%S"))
df["unit_price"] = df["unit_price"].map(lambda x: f"{x:.2f}")

df.to_csv(dst, index=False, encoding="utf-8-sig")
print(f"rows written: {len(df)}")
