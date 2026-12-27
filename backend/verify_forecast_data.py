
import json
from pathlib import Path

import pandas as pd

from backend.database import SessionLocal
from backend.models import Product


ROOT_DIR = Path(__file__).resolve().parents[1]


def verify_forecast_data():

    metadata_path = (
        ROOT_DIR / "models" / "model_metadata.json"
    )

    history_path = (
        ROOT_DIR / "data" / "historical_sales.csv"
    )

    with open(metadata_path, encoding="utf-8") as file:
        metadata = json.load(file)

    history = pd.read_csv(history_path)

    supported_ids = metadata["supported_product_ids"]

    db = SessionLocal()

    passed = 0
    failed = 0

    try:

        print("\nInventra AI Forecast Compatibility")
        print("=" * 55)

        for product_id in supported_ids:

            product = db.get(Product, product_id)

            expected = history[
                history["product_id"] == product_id
            ]

            if product is None or expected.empty:

                print(f"FAIL: Product #{product_id} missing")

                failed += 1

                continue

            expected_skus = expected["sku"].unique()
            expected_categories = expected["category_id"].unique()

            valid = (
                len(expected_skus) == 1
                and len(expected_categories) == 1
                and product.sku == expected_skus[0]
                and product.category_id == expected_categories[0]
                and product.is_active
            )

            if valid:

                print(
                    f"PASS: #{product.id} "
                    f"{product.name} ({product.sku})"
                )

                passed += 1

            else:

                print(
                    f"FAIL: #{product_id} mapping mismatch "
                    "or inactive product"
                )

                failed += 1

        print("=" * 55)
        print("Supported products:", len(supported_ids))
        print("Passed:", passed)
        print("Failed:", failed)

        if failed:
            raise SystemExit(1)

        print("All forecast product mappings are compatible!")

    finally:
        db.close()


if __name__ == "__main__":
    verify_forecast_data()
