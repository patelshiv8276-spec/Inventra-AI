
from pathlib import Path
import json

import numpy as np

from backend.forecast_service import (
    load_forecast_resources
)

from ml.forecast_engine import recursive_forecast


BASE_DIR = Path(__file__).resolve().parent.parent

OUTPUT_PATH = (
    BASE_DIR
    / "frontend"
    / "src"
    / "demo"
    / "demoForecasts.json"
)


def export_demo_forecasts():

    print("=" * 60)
    print("INVENTRA AI - DEMO FORECAST EXPORT")
    print("=" * 60)

    model, metadata, history = (
        load_forecast_resources()
    )

    product_ids = metadata[
        "supported_product_ids"
    ]

    horizons = metadata[
        "supported_horizons"
    ]

    output = {
        "model_info": metadata,
        "forecasts": {}
    }

    total_forecasts = 0
    total_predictions = 0

    for product_id in product_ids:

        product_history = history[
            history["product_id"] == product_id
        ].copy()

        if len(product_history) < metadata[
            "minimum_history_days"
        ]:

            raise ValueError(
                f"Insufficient history for product {product_id}"
            )

        skus = product_history["sku"].unique()

        if len(skus) != 1:

            raise ValueError(
                f"Inconsistent SKU for product {product_id}"
            )

        sku = str(skus[0])

        print(
            f"\nExporting product {product_id}: {sku}"
        )

        product_output = {
            "product_id": int(product_id),
            "sku": sku,
            "historical_records": len(product_history),
            "history_end": str(
                product_history["date"].max().date()
            ),
            "horizons": {}
        }

        for days in horizons:

            forecast = recursive_forecast(
                model=model,
                history=product_history,
                forecast_days=days,
                origin_date=metadata["origin_date"]
            )

            if len(forecast) != days:

                raise ValueError(
                    "Unexpected forecast length."
                )

            predictions = forecast[
                "predicted_demand"
            ]

            if (
                not np.isfinite(predictions).all()
                or (predictions < 0).any()
            ):

                raise ValueError(
                    "Invalid forecast predictions."
                )

            daily_predictions = [
                {
                    "date": str(row.date.date()),
                    "predicted_demand": float(
                        row.predicted_demand
                    )
                }
                for row in forecast.itertuples(
                    index=False
                )
            ]

            product_output["horizons"][str(days)] = {

                "forecast_days": int(days),

                "forecast_start": str(
                    forecast["date"].min().date()
                ),

                "forecast_end": str(
                    forecast["date"].max().date()
                ),

                "daily_predictions": daily_predictions
            }

            total_forecasts += 1
            total_predictions += len(daily_predictions)

            print(
                f"  {days:>2}-day forecast: SUCCESS"
            )

        output["forecasts"][str(product_id)] = (
            product_output
        )

    OUTPUT_PATH.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    with open(
        OUTPUT_PATH,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            output,
            file,
            indent=2,
            allow_nan=False
        )

    file_size = OUTPUT_PATH.stat().st_size / 1024

    print("\n" + "=" * 60)
    print("EXPORT SUMMARY")
    print("=" * 60)

    print(f"Model: {metadata['model_name']}")
    print(f"Products: {len(product_ids)}")
    print(f"Forecast horizons: {len(horizons)}")
    print(f"Total forecasts: {total_forecasts}")
    print(f"Daily predictions: {total_predictions}")
    print(f"File size: {file_size:.2f} KB")
    print(f"Output: {OUTPUT_PATH}")
    print("\nDemo forecast export completed successfully.")


if __name__ == "__main__":

    export_demo_forecasts()
