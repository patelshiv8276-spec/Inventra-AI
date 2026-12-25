
from pathlib import Path
from datetime import datetime, timezone

import json
import joblib
import numpy as np
import pandas as pd
import sklearn

from ml.feature_engineering import (
    FEATURE_COLUMNS,
    TARGET_COLUMN
)

from ml.compare_multiday_models import get_models

from ml.forecast_engine import recursive_forecast


DATA_DIR = Path("data")
MODEL_DIR = Path("models")

MODEL_PATH = MODEL_DIR / "demand_forecast_model.pkl"

METADATA_PATH = MODEL_DIR / "model_metadata.json"


def main():

    MODEL_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    print("\nMODEL SERIALIZATION")
    print("=" * 60)

    # Load model selection results

    with open(
        DATA_DIR / "selected_model.json",
        "r",
        encoding="utf-8"
    ) as file:

        selection = json.load(file)

    selected_name = selection["selected_model"]

    print("Selected model:", selected_name)

    models = get_models()

    if selected_name not in models:

        raise ValueError(
            "Selected model is not supported."
        )

    model = models[selected_name]

    if model is not None:

        model.set_params(
            **selection["parameters"]
        )

    # Load complete processed dataset

    df = pd.read_csv(
        DATA_DIR / "processed_sales.csv",
        parse_dates=["date"]
    )

    history = pd.read_csv(
        DATA_DIR / "historical_sales.csv",
        parse_dates=["date"]
    )

    X = df[FEATURE_COLUMNS]

    y = df[TARGET_COLUMN]

    origin_date = history["date"].min()

    print("\nFINAL TRAINING DATA")
    print("=" * 60)

    print("Training records:", len(df))

    print("Input features:", len(FEATURE_COLUMNS))

    print(
        "Products:",
        df["product_id"].nunique()
    )

    print(
        "Historical start:",
        origin_date.date()
    )

    print(
        "Historical end:",
        history["date"].max().date()
    )

    # Train final deployment model

    print("\nTraining final deployment model...")

    if model is not None:

        model.fit(X, y)

    # Save trained model

    joblib.dump(
        model,
        MODEL_PATH,
        compress=3
    )

    print("Model saved:", MODEL_PATH)

    # Load evaluation results

    evaluation = pd.read_csv(
        DATA_DIR / "final_multiday_test.csv"
    )

    selected_results = evaluation[
        evaluation["Model"] == selected_name
    ]

    ranking = pd.read_csv(
        DATA_DIR / "multiday_model_ranking.csv"
    )

    selected_ranking = ranking[
        ranking["Model"] == selected_name
    ].iloc[0]

    # Create metadata

    metadata = {

        "project_name": "Inventra AI",

        "model_version": "1.0.0",

        "model_name": selected_name,

        "created_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "parameters": selection["parameters"],

        "feature_columns": FEATURE_COLUMNS,

        "target_column": TARGET_COLUMN,

        "feature_count": len(FEATURE_COLUMNS),

        "training_records": len(df),

        "historical_records": len(history),

        "product_count": int(
            df["product_id"].nunique()
        ),

        "supported_product_ids": [
            int(product_id)
            for product_id in sorted(
                df["product_id"].unique()
            )
        ],

        "origin_date": str(
            origin_date.date()
        ),

        "training_start": str(
            df["date"].min().date()
        ),

        "training_end": str(
            df["date"].max().date()
        ),

        "supported_horizons": [
            7, 14, 30, 60, 90
        ],

        "minimum_history_days": 30,

        "forecast_method": "recursive",

        "is_synthetic": True,

        "production_ready": False,

        "validation_average_rmse": float(
            selected_ranking["Average_RMSE"]
        ),

        "validation_average_mae": float(
            selected_ranking["Average_MAE"]
        ),

        "validation_average_wape": float(
            selected_ranking["Average_WAPE"]
        ),

        "experimental_test_results": (
            selected_results.to_dict(
                orient="records"
            )
        ),

        "evaluation_note": (
            "Metrics belong to the experimental "
            "held-out evaluation model, not the "
            "final model refitted on all data."
        ),

        "library_versions": {

            "scikit_learn": sklearn.__version__,

            "pandas": pd.__version__,

            "numpy": np.__version__,

            "joblib": joblib.__version__
        }
    }

    with open(
        METADATA_PATH,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            metadata,
            file,
            indent=4,
            allow_nan=False
        )

    print("Metadata saved:", METADATA_PATH)

    # Verify saved model

    print("\nMODEL VERIFICATION")
    print("=" * 60)

    loaded_model = joblib.load(
        MODEL_PATH
    )

    if loaded_model is not None:

        original_predictions = model.predict(
            X.head(10)
        )

        loaded_predictions = loaded_model.predict(
            X.head(10)
        )

        if not np.allclose(
            original_predictions,
            loaded_predictions
        ):

            raise ValueError(
                "Saved model verification failed."
            )

    print("Model loading: SUCCESS")

    print("Prediction verification: PASSED")

    # Generate a sample 30-day forecast

    sample_product_id = int(
        df["product_id"].iloc[0]
    )

    sample_history = history[
        history["product_id"] == sample_product_id
    ].copy()

    forecast = recursive_forecast(
        model=loaded_model,
        history=sample_history,
        forecast_days=30,
        origin_date=origin_date
    )

    if not np.isfinite(
        forecast["predicted_demand"]
    ).all():

        raise ValueError(
            "Forecast contains invalid values."
        )

    print("\nSAMPLE 30-DAY FORECAST")
    print("=" * 60)

    print(
        "Product:",
        sample_history["product_name"].iloc[0]
    )

    print(
        "Forecast start:",
        forecast["date"].min().date()
    )

    print(
        "Forecast end:",
        forecast["date"].max().date()
    )

    print(
        f"Predicted total demand: "
        f"{forecast['predicted_demand'].sum():.2f}"
    )

    print(
        f"Average daily demand: "
        f"{forecast['predicted_demand'].mean():.2f}"
    )

    preview = forecast.head(7).copy()

    preview["predicted_demand"] = (
        preview["predicted_demand"].round(2)
    )

    print("\nFirst seven forecast days:")

    print(
        preview.to_string(index=False)
    )

    forecast.to_csv(
        DATA_DIR / "sample_future_forecast.csv",
        index=False
    )

    # Display artifact sizes

    print("\nSAVED ARTIFACTS")
    print("=" * 60)

    for path in [
        MODEL_PATH,
        METADATA_PATH
    ]:

        size_mb = (
            path.stat().st_size
            / (1024 * 1024)
        )

        print(
            f"{path.name}: {size_mb:.4f} MB"
        )

    print("\nModel serialization completed!")

    print("Model is ready for FastAPI integration.")


if __name__ == "__main__":
    main()
