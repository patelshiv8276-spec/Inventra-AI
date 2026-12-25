
from pathlib import Path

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

from sklearn.model_selection import (
    GridSearchCV,
    TimeSeriesSplit
)

from ml.feature_engineering import (
    FEATURE_COLUMNS,
    TARGET_COLUMN
)

from ml.train_models import (
    load_and_split_data,
    evaluate_model
)


OUTPUT_DIR = Path("data/visualizations")


def create_date_folds(df):

    dates = np.sort(df["date"].unique())

    splitter = TimeSeriesSplit(n_splits=4)

    folds = []

    for train_dates, val_dates in splitter.split(dates):

        train_indices = np.flatnonzero(
            df["date"].isin(dates[train_dates])
        )

        val_indices = np.flatnonzero(
            df["date"].isin(dates[val_dates])
        )

        folds.append(
            (train_indices, val_indices)
        )

    return folds


def main():

    train, validation, test = (
        load_and_split_data()
    )

    train = train.reset_index(drop=True)

    X_train = train[FEATURE_COLUMNS]
    y_train = train[TARGET_COLUMN]

    X_val = validation[FEATURE_COLUMNS]
    y_val = validation[TARGET_COLUMN]

    folds = create_date_folds(train)

    configurations = {

        "Linear Regression": (
            LinearRegression(),
            {}
        ),

        "Ridge Regression": (
            Ridge(),
            {
                "alpha": [0.1, 1, 10, 50, 100]
            }
        ),

        "Random Forest": (
            RandomForestRegressor(
                random_state=42,
                n_jobs=1
            ),
            {
                "n_estimators": [100, 200],
                "max_depth": [5, 10, 15],
                "min_samples_leaf": [3, 5, 10]
            }
        ),

        "Gradient Boosting": (
            GradientBoostingRegressor(
                random_state=42
            ),
            {
                "n_estimators": [100, 200],
                "learning_rate": [0.03, 0.1],
                "max_depth": [2, 3, 4]
            }
        )
    }

    results = []
    trained_models = {}

    print("\nMODEL OPTIMIZATION")
    print("=" * 60)

    baseline_metrics = evaluate_model(
        y_val,
        validation["rolling_mean_7"].to_numpy()
    )

    results.append({
        "Model": "7-Day Moving Average",
        "CV_RMSE": np.nan,
        **baseline_metrics
    })

    for name, (model, params) in configurations.items():

        print(f"\nOptimizing {name}...")

        search = GridSearchCV(
            estimator=model,
            param_grid=params,
            cv=folds,
            scoring="neg_root_mean_squared_error",
            n_jobs=-1,
            refit=True
        )

        search.fit(X_train, y_train)

        best_model = search.best_estimator_

        trained_models[name] = best_model

        predictions = best_model.predict(X_val)

        metrics = evaluate_model(
            y_val,
            predictions
        )

        results.append({
            "Model": name,
            "CV_RMSE": -search.best_score_,
            **metrics
        })

        print("Best parameters:", search.best_params_)

        print(
            f"CV RMSE: {-search.best_score_:.4f}"
        )

        print(f"Validation MAE: {metrics['MAE']:.4f}")
        print(f"Validation RMSE: {metrics['RMSE']:.4f}")
        print(f"Validation R2: {metrics['R2']:.4f}")
        print(f"Validation WAPE: {metrics['WAPE']:.2f}%")

    results_df = pd.DataFrame(results)

    results_df = results_df.sort_values(
        "RMSE"
    ).reset_index(drop=True)

    print("\nOPTIMIZED MODEL COMPARISON")
    print("=" * 75)

    print(
        results_df.round(4)
        .to_string(index=False)
    )

    results_df.to_csv(
        "data/optimized_model_comparison.csv",
        index=False
    )

    best_name = results_df.iloc[0]["Model"]

    print("\nSELECTED MODEL")
    print("=" * 60)

    print("Best model:", best_name)

    # Combine training and validation data
    # after model selection

    development_data = pd.concat(
        [train, validation],
        ignore_index=True
    )

    X_test = test[FEATURE_COLUMNS]
    y_test = test[TARGET_COLUMN]

    if best_name == "7-Day Moving Average":

        test_predictions = (
            test["rolling_mean_7"].to_numpy()
        )

    else:

        final_model = trained_models[best_name]

        final_model.fit(
            development_data[FEATURE_COLUMNS],
            development_data[TARGET_COLUMN]
        )

        test_predictions = final_model.predict(
            X_test
        )

    test_predictions = np.maximum(
        test_predictions, 0
    )

    test_metrics = evaluate_model(
        y_test,
        test_predictions
    )

    baseline_test_metrics = evaluate_model(
        y_test,
        test["rolling_mean_7"].to_numpy()
    )

    print("\nFINAL ONE-DAY-AHEAD TEST RESULTS")
    print("=" * 60)

    test_results = pd.DataFrame([
        {
            "Model": best_name,
            **test_metrics
        },
        {
            "Model": "Baseline",
            **baseline_test_metrics
        }
    ])

    print(
        test_results.round(4)
        .to_string(index=False)
    )

    test_results.to_csv(
        "data/final_test_results.csv",
        index=False
    )

    # Save predictions

    predictions_df = test[
        [
            "date",
            "product_id",
            "product_name",
            "quantity_sold"
        ]
    ].copy()

    predictions_df["predicted_demand"] = (
        test_predictions
    )

    predictions_df["absolute_error"] = np.abs(
        predictions_df["quantity_sold"]
        - predictions_df["predicted_demand"]
    )

    predictions_df.to_csv(
        "data/test_predictions.csv",
        index=False
    )

    # Product-level evaluation

    product_results = []

    for product_id, group in predictions_df.groupby(
        "product_id"
    ):

        metrics = evaluate_model(
            group["quantity_sold"],
            group["predicted_demand"]
        )

        product_results.append({
            "Product ID": product_id,
            "Product": group["product_name"].iloc[0],
            **metrics
        })

    product_results_df = pd.DataFrame(
        product_results
    ).sort_values("MAE")

    print("\nPRODUCT-LEVEL TEST PERFORMANCE")
    print("=" * 75)

    print(
        product_results_df.round(4)
        .to_string(index=False)
    )

    product_results_df.to_csv(
        "data/product_test_results.csv",
        index=False
    )

    # Aggregate actual vs predicted demand

    daily_results = (
        predictions_df.groupby("date")[
            ["quantity_sold", "predicted_demand"]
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
        daily_results["date"],
        daily_results["quantity_sold"],
        label="Actual Demand"
    )

    plt.plot(
        daily_results["date"],
        daily_results["predicted_demand"],
        linestyle="--",
        label="Predicted Demand"
    )

    plt.title("Actual vs Predicted Daily Demand")
    plt.xlabel("Date")
    plt.ylabel("Units Sold")
    plt.legend()
    plt.tight_layout()

    plt.savefig(
        OUTPUT_DIR / "actual_vs_predicted.png",
        dpi=150
    )

    plt.close()

    # Residual distribution

    residuals = (
        predictions_df["quantity_sold"]
        - predictions_df["predicted_demand"]
    )

    plt.figure(figsize=(10, 6))

    plt.hist(
        residuals,
        bins=30,
        edgecolor="black"
    )

    plt.axvline(
        0,
        linestyle="--",
        color="red"
    )

    plt.title("Forecast Residual Distribution")
    plt.xlabel("Actual - Predicted Demand")
    plt.ylabel("Frequency")
    plt.tight_layout()

    plt.savefig(
        OUTPUT_DIR / "forecast_residuals.png",
        dpi=150
    )

    plt.close()

    print("\nModel optimization completed!")


if __name__ == "__main__":
    main()
