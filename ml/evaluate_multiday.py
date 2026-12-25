
from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

from sklearn.linear_model import Ridge

from ml.feature_engineering import (
    FEATURE_COLUMNS,
    TARGET_COLUMN
)

from ml.train_models import (
    load_and_split_data,
    evaluate_model
)

from ml.forecast_engine import (
    recursive_forecast
)


HISTORICAL_PATH = Path(
    "data/historical_sales.csv"
)

OUTPUT_DIR = Path(
    "data/visualizations"
)


def main():

    train, validation, test = (
        load_and_split_data()
    )

    development_data = pd.concat(
        [train, validation],
        ignore_index=True
    )

    # Use previously selected model

    model = Ridge(alpha=10)

    model.fit(
        development_data[FEATURE_COLUMNS],
        development_data[TARGET_COLUMN]
    )

    history = pd.read_csv(
        HISTORICAL_PATH,
        parse_dates=["date"]
    )

    origin_date = history["date"].min()

    test_start = test["date"].min()

    test_end = test["date"].max()

    available_days = (
        test_end - test_start
    ).days + 1

    # No actual test-period sales are used
    # as inputs to the recursive forecasts

    history_before_test = history[
        history["date"] < test_start
    ].copy()

    model_predictions = []

    baseline_predictions = []

    print("\nMULTI-DAY FORECAST EVALUATION")
    print("=" * 65)

    print("Forecast start:", test_start.date())
    print("Forecast end:", test_end.date())
    print("Available test days:", available_days)

    for product_id, group in (
        history_before_test.groupby("product_id")
    ):

        print(
            "Forecasting:",
            group["product_name"].iloc[0]
        )

        predicted = recursive_forecast(
            model=model,
            history=group,
            forecast_days=available_days,
            origin_date=origin_date
        )

        baseline = recursive_forecast(
            model=None,
            history=group,
            forecast_days=available_days,
            origin_date=origin_date
        )

        model_predictions.append(predicted)

        baseline_predictions.append(baseline)

    forecast_df = pd.concat(
        model_predictions,
        ignore_index=True
    )

    baseline_df = pd.concat(
        baseline_predictions,
        ignore_index=True
    )

    actual = test[
        ["date", "product_id", "quantity_sold"]
    ].copy()

    results = forecast_df.merge(
        actual,
        on=["date", "product_id"],
        how="inner",
        validate="one_to_one"
    )

    results = results.merge(
        baseline_df[
            [
                "date",
                "product_id",
                "predicted_demand"
            ]
        ].rename(columns={
            "predicted_demand":
            "baseline_prediction"
        }),
        on=["date", "product_id"],
        how="inner",
        validate="one_to_one"
    )

    if len(results) != len(test):
        raise ValueError(
            "Forecast and test records do not match."
        )

    results["forecast_day"] = (
        results["date"] - test_start
    ).dt.days + 1

    # Evaluate different forecast horizons

    evaluation_rows = []

    horizons = [
        7, 14, 30, available_days
    ]

    horizons = sorted(set(
        day for day in horizons
        if day <= available_days
    ))

    for horizon in horizons:

        subset = results[
            results["forecast_day"] <= horizon
        ]

        y_true = subset["quantity_sold"]

        for name, column in [
            (
                "Ridge Regression",
                "predicted_demand"
            ),
            (
                "Moving Average",
                "baseline_prediction"
            )
        ]:

            metrics = evaluate_model(
                y_true,
                subset[column]
            )

            evaluation_rows.append({
                "Horizon": horizon,
                "Model": name,
                **metrics
            })

    evaluation_df = pd.DataFrame(
        evaluation_rows
    )

    print("\nFORECAST HORIZON COMPARISON")
    print("=" * 75)

    print(
        evaluation_df.round(4)
        .to_string(index=False)
    )

    evaluation_df.to_csv(
        "data/multiday_evaluation.csv",
        index=False
    )

    results.to_csv(
        "data/multiday_predictions.csv",
        index=False
    )

    # Total demand comparison

    total_actual = results[
        "quantity_sold"
    ].sum()

    total_predicted = results[
        "predicted_demand"
    ].sum()

    total_baseline = results[
        "baseline_prediction"
    ].sum()

    print("\nTOTAL DEMAND COMPARISON")
    print("=" * 65)

    print(
        f"Actual demand: {total_actual:,.0f}"
    )

    print(
        f"Ridge prediction: {total_predicted:,.2f}"
    )

    print(
        f"Baseline prediction: {total_baseline:,.2f}"
    )

    if total_actual > 0:

        total_error = (
            (total_predicted - total_actual)
            / total_actual * 100
        )

        print(
            f"Forecast bias: {total_error:.2f}%"
        )

    # Daily aggregate visualization

    daily = (
        results.groupby("date")[
            [
                "quantity_sold",
                "predicted_demand",
                "baseline_prediction"
            ]
        ]
        .sum()
        .reset_index()
    )

    OUTPUT_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    plt.figure(figsize=(14, 6))

    plt.plot(
        daily["date"],
        daily["quantity_sold"],
        label="Actual Demand"
    )

    plt.plot(
        daily["date"],
        daily["predicted_demand"],
        linestyle="--",
        label="Ridge Forecast"
    )

    plt.plot(
        daily["date"],
        daily["baseline_prediction"],
        linestyle=":",
        label="Moving Average"
    )

    plt.title("Recursive Multi-Day Demand Forecast")
    plt.xlabel("Date")
    plt.ylabel("Total Daily Units")
    plt.legend()
    plt.tight_layout()

    plt.savefig(
        OUTPUT_DIR / "multiday_forecast.png",
        dpi=150
    )

    plt.close()

    # RMSE by forecast horizon

    plt.figure(figsize=(10, 6))

    for name, group in evaluation_df.groupby(
        "Model"
    ):

        plt.plot(
            group["Horizon"],
            group["RMSE"],
            marker="o",
            label=name
        )

    plt.title("Forecast Error by Horizon")
    plt.xlabel("Forecast Days")
    plt.ylabel("RMSE")
    plt.legend()
    plt.tight_layout()

    plt.savefig(
        OUTPUT_DIR / "forecast_horizon_error.png",
        dpi=150
    )

    plt.close()

    print("\nMulti-day evaluation completed!")


if __name__ == "__main__":
    main()
