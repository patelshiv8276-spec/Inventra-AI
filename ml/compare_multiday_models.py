
from pathlib import Path

import json
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

from sklearn.linear_model import (
    LinearRegression,
    Ridge
)

from sklearn.ensemble import (
    RandomForestRegressor,
    GradientBoostingRegressor
)

from ml.feature_engineering import (
    FEATURE_COLUMNS,
    TARGET_COLUMN
)

from ml.train_models import (
    load_and_split_data,
    evaluate_model
)

from ml.forecast_engine import recursive_forecast


OUTPUT_DIR = Path("data/visualizations")

HORIZONS = [7, 14, 30, 60, 90]


def get_models():

    return {

        "Linear Regression": LinearRegression(),

        "Ridge Regression": Ridge(
            alpha=100
        ),

        "Random Forest": RandomForestRegressor(
            n_estimators=200,
            max_depth=5,
            min_samples_leaf=10,
            random_state=42,
            n_jobs=-1
        ),

        "Gradient Boosting": GradientBoostingRegressor(
            n_estimators=100,
            learning_rate=0.03,
            max_depth=2,
            random_state=42
        ),

        "Moving Average": None
    }


def evaluate_forecasts(
    model,
    history,
    evaluation_data,
    origin_date,
    model_name
):

    start_date = evaluation_data["date"].min()

    end_date = evaluation_data["date"].max()

    available_days = (
        end_date - start_date
    ).days + 1

    forecast_days = min(
        max(HORIZONS),
        available_days
    )

    historical_data = history[
        history["date"] < start_date
    ]

    predictions = []

    for product_id, group in (
        historical_data.groupby("product_id")
    ):

        forecast = recursive_forecast(
            model=model,
            history=group,
            forecast_days=forecast_days,
            origin_date=origin_date
        )

        predictions.append(forecast)

    predictions_df = pd.concat(
        predictions,
        ignore_index=True
    )

    actual = evaluation_data[
        [
            "date",
            "product_id",
            "quantity_sold"
        ]
    ]

    results = predictions_df.merge(
        actual,
        on=["date", "product_id"],
        how="inner",
        validate="one_to_one"
    )

    if len(results) != len(predictions_df):
        raise ValueError(
            "Forecast and actual records do not match."
        )

    results["forecast_day"] = (
        results["date"] - start_date
    ).dt.days + 1

    results["Model"] = model_name

    rows = []

    for horizon in HORIZONS:

        if horizon > forecast_days:
            continue

        subset = results[
            results["forecast_day"] <= horizon
        ]

        metrics = evaluate_model(
            subset["quantity_sold"],
            subset["predicted_demand"]
        )

        total_actual = subset[
            "quantity_sold"
        ].sum()

        total_predicted = subset[
            "predicted_demand"
        ].sum()

        bias = (
            (total_predicted - total_actual)
            / total_actual * 100
            if total_actual > 0
            else np.nan
        )

        rows.append({
            "Model": model_name,
            "Horizon": horizon,
            **metrics,
            "Bias": bias
        })

    return rows, results


def main():

    train, validation, test = (
        load_and_split_data()
    )

    history = pd.read_csv(
        "data/historical_sales.csv",
        parse_dates=["date"]
    )

    origin_date = history["date"].min()

    models = get_models()

    validation_rows = []

    print("\nMULTI-DAY VALIDATION")
    print("=" * 65)

    for name, model in models.items():

        print(f"\nEvaluating {name}...")

        if model is not None:

            model.fit(
                train[FEATURE_COLUMNS],
                train[TARGET_COLUMN]
            )

        rows, _ = evaluate_forecasts(
            model,
            history,
            validation,
            origin_date,
            name
        )

        validation_rows.extend(rows)

    validation_df = pd.DataFrame(
        validation_rows
    )

    print("\nVALIDATION RESULTS")
    print("=" * 85)

    print(
        validation_df.round(4)
        .to_string(index=False)
    )

    validation_df.to_csv(
        "data/multiday_validation.csv",
        index=False
    )

    # Select using average RMSE across horizons

    ranking = (
        validation_df.groupby("Model")
        .agg(
            Average_RMSE=("RMSE", "mean"),
            Average_MAE=("MAE", "mean"),
            Average_WAPE=("WAPE", "mean")
        )
        .sort_values("Average_RMSE")
        .reset_index()
    )

    print("\nMULTI-DAY MODEL RANKING")
    print("=" * 65)

    print(
        ranking.round(4)
        .to_string(index=False)
    )

    ranking.to_csv(
        "data/multiday_model_ranking.csv",
        index=False
    )

    best_name = ranking.iloc[0]["Model"]

    print("\nSELECTED FORECASTING MODEL")
    print("=" * 65)

    print("Model:", best_name)

    # Refit using training and validation

    development_data = pd.concat(
        [train, validation],
        ignore_index=True
    )

    final_model = models[best_name]

    if final_model is not None:

        final_model.fit(
            development_data[FEATURE_COLUMNS],
            development_data[TARGET_COLUMN]
        )

    # Evaluate selected model on test data

    test_rows, test_predictions = (
        evaluate_forecasts(
            final_model,
            history,
            test,
            origin_date,
            best_name
        )
    )

    if best_name != "Moving Average":

        baseline_rows, baseline_predictions = (
            evaluate_forecasts(
                None,
                history,
                test,
                origin_date,
                "Moving Average"
            )
        )

        test_rows.extend(baseline_rows)

        test_predictions = pd.concat(
            [
                test_predictions,
                baseline_predictions
            ],
            ignore_index=True
        )

    test_df = pd.DataFrame(test_rows)

    print("\nMULTI-DAY TEST RESULTS")
    print("=" * 85)

    print(
        test_df.round(4)
        .to_string(index=False)
    )

    test_df.to_csv(
        "data/final_multiday_test.csv",
        index=False
    )

    test_predictions.to_csv(
        "data/final_multiday_predictions.csv",
        index=False
    )

    # Save model selection information

    selection = {
        "selected_model": best_name,
        "selection_metric": "Average validation RMSE",
        "forecast_horizons": HORIZONS,
        "parameters": (
            final_model.get_params()
            if final_model is not None
            else {}
        ),
        "is_synthetic": True
    }

    with open(
        "data/selected_model.json",
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            selection,
            file,
            indent=4
        )

    # Visualization

    OUTPUT_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    plt.figure(figsize=(12, 6))

    for name, group in validation_df.groupby(
        "Model"
    ):

        plt.plot(
            group["Horizon"],
            group["RMSE"],
            marker="o",
            label=name
        )

    plt.title("Multi-Day Validation Model Comparison")
    plt.xlabel("Forecast Horizon (Days)")
    plt.ylabel("RMSE")
    plt.legend()
    plt.tight_layout()

    plt.savefig(
        OUTPUT_DIR / "multiday_model_comparison.png",
        dpi=150
    )

    plt.close()

    print("\nMulti-day model selection completed!")


if __name__ == "__main__":
    main()
