
from pathlib import Path
from functools import lru_cache
import json
import math

import joblib
import numpy as np
import pandas as pd

from ml.forecast_engine import recursive_forecast


BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = (
    BASE_DIR / "models" / "demand_forecast_model.pkl"
)

METADATA_PATH = (
    BASE_DIR / "models" / "model_metadata.json"
)

HISTORY_PATH = (
    BASE_DIR / "data" / "historical_sales.csv"
)


@lru_cache(maxsize=1)
def load_forecast_resources():

    for path in [
        MODEL_PATH,
        METADATA_PATH,
        HISTORY_PATH
    ]:

        if not path.exists():

            raise FileNotFoundError(
                f"Required forecasting file missing: {path.name}"
            )

    model = joblib.load(MODEL_PATH)

    with open(
        METADATA_PATH,
        "r",
        encoding="utf-8"
    ) as file:

        metadata = json.load(file)

    history = pd.read_csv(
        HISTORY_PATH,
        parse_dates=["date"]
    )

    return model, metadata, history


def get_model_information():

    _, metadata, _ = load_forecast_resources()

    return metadata


def generate_product_forecast(
    product,
    forecast_days
):

    model, metadata, history = (
        load_forecast_resources()
    )

    supported_horizons = metadata[
        "supported_horizons"
    ]

    if forecast_days not in supported_horizons:

        raise ValueError(
            f"Supported forecast periods: "
            f"{supported_horizons}"
        )

    if product.id not in metadata[
        "supported_product_ids"
    ]:

        raise ValueError(
            "Forecasting is unavailable for this product. "
            "The model has not been trained on its history."
        )

    product_history = history[
        history["product_id"] == product.id
    ].copy()

    minimum_days = metadata[
        "minimum_history_days"
    ]

    if len(product_history) < minimum_days:

        raise ValueError(
            "Insufficient historical sales data."
        )

    # Verify that the historical SKU matches
    # the current inventory product.

    if not product_history["sku"].eq(
        product.sku
    ).all():

        raise ValueError(
            "Historical product identity does not match."
        )

    forecast = recursive_forecast(
        model=model,
        history=product_history,
        forecast_days=forecast_days,
        origin_date=metadata["origin_date"]
    )

    if not np.isfinite(
        forecast["predicted_demand"]
    ).all():

        raise ValueError(
            "Forecast contains invalid predictions."
        )

    total_demand = float(
        forecast["predicted_demand"].sum()
    )

    average_daily_demand = float(
        forecast["predicted_demand"].mean()
    )

    current_stock = int(product.quantity)

    reorder_level = int(product.reorder_level)

    # Use the reorder level as a simple
    # desired ending inventory buffer.

    recommended_restock = max(
        0,
        math.ceil(
            total_demand
            + reorder_level
            - current_stock
        )
    )

    projected_remaining = (
        current_stock - total_demand
    )

    estimated_stockout_date = None

    cumulative_demand = 0.0

    daily_forecasts = []

    for row in forecast.itertuples(index=False):

        predicted = float(
            row.predicted_demand
        )

        cumulative_demand += predicted

        remaining_stock = (
            current_stock - cumulative_demand
        )

        if (
            remaining_stock <= 0
            and estimated_stockout_date is None
        ):

            estimated_stockout_date = str(
                row.date.date()
            )

        daily_forecasts.append({

            "date": str(row.date.date()),

            "predicted_demand": round(
                predicted, 2
            ),

            "cumulative_demand": round(
                cumulative_demand, 2
            ),

            "projected_stock": round(
                max(0, remaining_stock), 2
            )
        })

    if current_stock <= 0:

        risk_level = "Out of Stock"

    elif estimated_stockout_date is not None:

        risk_level = "High"

    elif projected_remaining <= reorder_level:

        risk_level = "Medium"

    else:

        risk_level = "Low"

    if recommended_restock > 0:

        recommendation = (
            f"Estimated additional inventory needed: "
            f"{recommended_restock} units, including "
            f"the desired ending stock buffer."
        )

    else:

        recommendation = (
            "Current inventory is sufficient "
            "under this simulated forecast."
        )

    return {

        "product_id": product.id,

        "product_name": product.name,

        "sku": product.sku,

        "model_name": metadata["model_name"],

        "model_version": metadata["model_version"],

        "forecast_days": forecast_days,

        "historical_records": len(
            product_history
        ),

        "history_end": str(
            product_history["date"].max().date()
        ),

        "forecast_start": str(
            forecast["date"].min().date()
        ),

        "forecast_end": str(
            forecast["date"].max().date()
        ),

        "current_stock": current_stock,

        "reorder_level": reorder_level,

        "predicted_total_demand": round(
            total_demand, 2
        ),

        "average_daily_demand": round(
            average_daily_demand, 2
        ),

        "recommended_restock": recommended_restock,

        "projected_remaining_stock": round(
            max(0, projected_remaining), 2
        ),

        "estimated_stockout_date": (
            estimated_stockout_date
        ),

        "risk_level": risk_level,

        "recommendation": recommendation,

        "is_synthetic": True,

        "production_ready": False,

        "disclaimer": (
            "Demonstration forecast based on synthetic "
            "historical sales. Not intended for real "
            "inventory purchasing decisions."
        ),

        "daily_forecasts": daily_forecasts
    }
