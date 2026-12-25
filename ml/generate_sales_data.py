
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd

from backend.database import SessionLocal
from backend.models import Product


rng = np.random.default_rng(42)

OUTPUT_PATH = Path("data/historical_sales.csv")

END_DATE = pd.Timestamp(date.today()) - pd.Timedelta(days=1)
HISTORY_DAYS = 1095

START_DATE = END_DATE - pd.Timedelta(
    days=HISTORY_DAYS - 1
)


def generate_sales_data():

    db = SessionLocal()

    try:
        products = (
            db.query(Product)
            .filter(Product.is_active == True)
            .order_by(Product.id)
            .all()
        )

        records = []

        dates = pd.date_range(
            start=START_DATE,
            end=END_DATE,
            freq="D"
        )

        for product in products:

            base_demand = rng.uniform(1, 12)

            for day in dates:

                day_of_week = day.day_of_week
                month = day.month

                # Weekly demand pattern
                weekly_factor = (
                    1.25 if day_of_week >= 5 else 1.0
                )

                # Seasonal demand pattern
                seasonal_factor = (
                    1 + 0.20 * np.sin(
                        2 * np.pi * (month - 1) / 12
                    )
                )

                # Holiday demand increase
                holiday_factor = (
                    1.50 if month in [11, 12] else 1.0
                )

                # Gradual demand trend
                elapsed_days = (day - START_DATE).days

                trend_factor = (
                    1 + 0.0005 * elapsed_days
                )

                # Expected daily demand
                expected_demand = (
                    base_demand
                    * weekly_factor
                    * seasonal_factor
                    * holiday_factor
                    * trend_factor
                )

                # Random daily sales variation
                quantity_sold = int(
                    rng.poisson(expected_demand)
                )

                # Occasional days without sales
                if rng.random() < 0.05:
                    quantity_sold = 0

                unit_price = float(product.price)

                records.append({
                    "date": day.strftime("%Y-%m-%d"),
                    "product_id": product.id,
                    "product_name": product.name,
                    "sku": product.sku,
                    "category_id": product.category_id,
                    "unit_price": unit_price,
                    "quantity_sold": quantity_sold,
                    "revenue": round(
                        quantity_sold * unit_price, 2
                    ),
                    "is_synthetic": True
                })

        if not records:
            print("No active products found.")
            return

        df = pd.DataFrame(records)

        OUTPUT_PATH.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        df.to_csv(OUTPUT_PATH, index=False)

        print("\nHistorical Sales Data Generated")
        print("=" * 45)

        print(f"Products: {len(products)}")
        print(f"Start Date: {START_DATE.date()}")
        print(f"End Date: {END_DATE.date()}")
        print(f"Total Records: {len(df):,}")
        print(f"Total Units Sold: {df['quantity_sold'].sum():,}")
        print(f"Total Revenue: ${df['revenue'].sum():,.2f}")
        print(f"Dataset Shape: {df.shape}")
        print(f"Saved To: {OUTPUT_PATH}")

        print("\nFirst Five Records:")
        print(df.head().to_string(index=False))

    finally:
        db.close()


if __name__ == "__main__":
    generate_sales_data()
