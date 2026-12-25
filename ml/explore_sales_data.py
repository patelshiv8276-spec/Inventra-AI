
from pathlib import Path

import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns


DATA_PATH = Path("data/historical_sales.csv")
OUTPUT_DIR = Path("data/visualizations")

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

sns.set_theme(style="whitegrid")

df = pd.read_csv(DATA_PATH, parse_dates=["date"])


# 1. Dataset overview

print("\nDATASET OVERVIEW")
print("=" * 50)

print("Dataset shape:", df.shape)
print("Unique products:", df["product_id"].nunique())
print("Unique dates:", df["date"].nunique())
print("Duplicate rows:", df.duplicated().sum())

print("\nMissing Values:")
print(df.isnull().sum())

print("\nSales Statistics:")
print(df["quantity_sold"].describe())

print("\nNegative quantities:",
      (df["quantity_sold"] < 0).sum())

print("Duplicate product-date records:",
      df.duplicated(["product_id", "date"]).sum())

print("Zero-sales records:",
      (df["quantity_sold"] == 0).sum())


# 2. Create time-based columns

df["month"] = df["date"].dt.to_period("M")
df["day_of_week"] = df["date"].dt.day_name()


# 3. Daily sales trend

daily_sales = (
    df.groupby("date")["quantity_sold"]
    .sum()
    .reset_index()
)

daily_sales["rolling_average"] = (
    daily_sales["quantity_sold"]
    .rolling(7)
    .mean()
)

plt.figure(figsize=(14, 6))

plt.plot(
    daily_sales["date"],
    daily_sales["quantity_sold"],
    alpha=0.4,
    label="Daily Sales"
)

plt.plot(
    daily_sales["date"],
    daily_sales["rolling_average"],
    linewidth=2,
    label="7-Day Moving Average"
)

plt.title("Daily Sales Demand Trend")
plt.xlabel("Date")
plt.ylabel("Units Sold")
plt.legend()
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "daily_sales_trend.png",
    dpi=150
)

plt.close()


# 4. Monthly average daily demand

monthly_sales = (
    daily_sales.assign(
        month=daily_sales["date"].dt.to_period("M")
    )
    .groupby("month")["quantity_sold"]
    .mean()
    .reset_index()
)

monthly_sales["month"] = (
    monthly_sales["month"].astype(str)
)

plt.figure(figsize=(13, 6))

sns.barplot(
    data=monthly_sales,
    x="month",
    y="quantity_sold",
    color="steelblue"
)

plt.title("Average Daily Demand by Month")
plt.xlabel("Month")
plt.ylabel("Average Daily Units Sold")
plt.xticks(rotation=45)
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "monthly_demand.png",
    dpi=150
)

plt.close()


# 5. Best-selling products

product_sales = (
    df.groupby("product_name")["quantity_sold"]
    .sum()
    .sort_values(ascending=False)
    .reset_index()
)

plt.figure(figsize=(12, 7))

sns.barplot(
    data=product_sales,
    x="quantity_sold",
    y="product_name",
    color="teal"
)

plt.title("Total Demand by Product")
plt.xlabel("Units Sold")
plt.ylabel("Product")
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "product_demand.png",
    dpi=150
)

plt.close()


# 6. Weekly demand patterns

day_order = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
]

weekly_sales = (
    df.groupby("day_of_week")["quantity_sold"]
    .mean()
    .reindex(day_order)
    .reset_index()
)

plt.figure(figsize=(10, 6))

sns.barplot(
    data=weekly_sales,
    x="day_of_week",
    y="quantity_sold",
    color="royalblue"
)

plt.title("Average Demand by Day of Week")
plt.xlabel("Day")
plt.ylabel("Average Units Sold per Product")
plt.xticks(rotation=30)
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "weekly_demand.png",
    dpi=150
)

plt.close()


# 7. Demand distribution

plt.figure(figsize=(10, 6))

sns.histplot(
    data=df,
    x="quantity_sold",
    bins=30,
    kde=True
)

plt.title("Daily Product Demand Distribution")
plt.xlabel("Units Sold")
plt.ylabel("Frequency")
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "demand_distribution.png",
    dpi=150
)

plt.close()


# 8. Product revenue analysis

product_revenue = (
    df.groupby("product_name")["revenue"]
    .sum()
    .sort_values(ascending=False)
    .reset_index()
)

plt.figure(figsize=(12, 7))

sns.barplot(
    data=product_revenue,
    x="revenue",
    y="product_name",
    color="seagreen"
)

plt.title("Simulated Revenue by Product")
plt.xlabel("Revenue ($)")
plt.ylabel("Product")
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "product_revenue.png",
    dpi=150
)

plt.close()


# 9. Print analysis results

print("\nTOP 5 BEST-SELLING PRODUCTS")
print("=" * 50)
print(product_sales.head().to_string(index=False))

print("\nTOP 5 PRODUCTS BY REVENUE")
print("=" * 50)
print(product_revenue.head().to_string(index=False))

print("\nAVERAGE WEEKLY DEMAND")
print("=" * 50)
print(weekly_sales.to_string(index=False))

print("\nMONTHLY AVERAGE DAILY DEMAND")
print("=" * 50)
print(monthly_sales.to_string(index=False))

print("\nEDA completed successfully!")
print(f"Visualizations saved to: {OUTPUT_DIR}")
