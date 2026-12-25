
from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

from sklearn.linear_model import LinearRegression
from sklearn.ensemble import (
    RandomForestRegressor,
    GradientBoostingRegressor
)
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score
)

from ml.feature_engineering import (
    FEATURE_COLUMNS,
    TARGET_COLUMN
)


DATA_PATH = Path("data/processed_sales.csv")
OUTPUT_DIR = Path("data/visualizations")

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def load_and_split_data():

    df = pd.read_csv(
        DATA_PATH,
        parse_dates=["date"]
    )

    df = df.sort_values(
        ["date", "product_id"]
    ).reset_index(drop=True)

    unique_dates = np.sort(
        df["date"].unique()
    )

    train_end = int(len(unique_dates) * 0.70)

    validation_end = int(
        len(unique_dates) * 0.85
    )

    train_cutoff = unique_dates[train_end]

    validation_cutoff = unique_dates[
        validation_end
    ]

    train = df[
        df["date"] < train_cutoff
    ].copy()

    validation = df[
        (df["date"] >= train_cutoff)
        & (df["date"] < validation_cutoff)
    ].copy()

    test = df[
        df["date"] >= validation_cutoff
    ].copy()

    return train, validation, test


def evaluate_model(y_true, y_pred):

    y_pred = np.maximum(y_pred, 0)

    mae = mean_absolute_error(
        y_true, y_pred
    )

    rmse = np.sqrt(
        mean_squared_error(y_true, y_pred)
    )

    r2 = r2_score(y_true, y_pred)

    total_actual = np.abs(y_true).sum()

    wape = (
        np.abs(y_true - y_pred).sum()
        / total_actual * 100
        if total_actual > 0
        else np.nan
    )

    return {
        "MAE": mae,
        "RMSE": rmse,
        "R2": r2,
        "WAPE": wape
    }


def main():

    train, validation, test = (
        load_and_split_data()
    )

    print("\nCHRONOLOGICAL DATA SPLIT")
    print("=" * 55)

    for name, dataset in [
        ("Training", train),
        ("Validation", validation),
        ("Testing", test)
    ]:

        print(f"\n{name} Dataset")

        print("Records:", len(dataset))

        print(
            "Start Date:",
            dataset["date"].min().date()
        )

        print(
            "End Date:",
            dataset["date"].max().date()
        )

    X_train = train[FEATURE_COLUMNS]
    y_train = train[TARGET_COLUMN]

    X_val = validation[FEATURE_COLUMNS]
    y_val = validation[TARGET_COLUMN]

    print("\nTraining features:", X_train.shape)
    print("Validation features:", X_val.shape)

    models = {

        "Linear Regression": LinearRegression(),

        "Random Forest": RandomForestRegressor(
            n_estimators=200,
            max_depth=15,
            min_samples_leaf=3,
            random_state=42,
            n_jobs=-1
        ),

        "Gradient Boosting": GradientBoostingRegressor(
            n_estimators=200,
            learning_rate=0.05,
            max_depth=4,
            random_state=42
        )
    }

    results = []

    # Baseline model

    baseline_predictions = (
        validation["rolling_mean_7"].to_numpy()
    )

    baseline_metrics = evaluate_model(
        y_val,
        baseline_predictions
    )

    results.append({
        "Model": "7-Day Moving Average",
        **baseline_metrics
    })

    print("\nTRAINING MODELS")
    print("=" * 55)

    for name, model in models.items():

        print(f"\nTraining {name}...")

        model.fit(X_train, y_train)

        predictions = model.predict(X_val)

        metrics = evaluate_model(
            y_val,
            predictions
        )

        results.append({
            "Model": name,
            **metrics
        })

        print(f"MAE:  {metrics['MAE']:.4f}")
        print(f"RMSE: {metrics['RMSE']:.4f}")
        print(f"R2:   {metrics['R2']:.4f}")
        print(f"WAPE: {metrics['WAPE']:.2f}%")

    results_df = pd.DataFrame(results)

    results_df = results_df.sort_values(
        "RMSE"
    ).reset_index(drop=True)

    print("\nVALIDATION MODEL COMPARISON")
    print("=" * 65)

    print(
        results_df.round(4)
        .to_string(index=False)
    )

    best_model = results_df.iloc[0]

    print("\nBEST VALIDATION MODEL")
    print("=" * 55)

    print("Model:", best_model["Model"])
    print(f"MAE: {best_model['MAE']:.4f}")
    print(f"RMSE: {best_model['RMSE']:.4f}")
    print(f"R2: {best_model['R2']:.4f}")
    print(f"WAPE: {best_model['WAPE']:.2f}%")

    results_df.to_csv(
        "data/model_comparison.csv",
        index=False
    )

    # Model comparison visualization

    plt.figure(figsize=(11, 6))

    plt.barh(
        results_df["Model"],
        results_df["RMSE"],
        color="steelblue"
    )

    plt.gca().invert_yaxis()

    plt.title("Demand Forecasting Model Comparison")
    plt.xlabel("Validation RMSE (Lower is Better)")
    plt.ylabel("Model")
    plt.tight_layout()

    plt.savefig(
        OUTPUT_DIR / "model_comparison.png",
        dpi=150
    )

    plt.close()

    # Random Forest feature importance

    forest = models["Random Forest"]

    importance_df = pd.DataFrame({
        "Feature": FEATURE_COLUMNS,
        "Importance": forest.feature_importances_
    })

    importance_df = importance_df.sort_values(
        "Importance",
        ascending=False
    )

    print("\nRANDOM FOREST FEATURE IMPORTANCE")
    print("=" * 55)

    print(
        importance_df.head(10)
        .round(4)
        .to_string(index=False)
    )

    importance_df.to_csv(
        "data/feature_importance.csv",
        index=False
    )

    top_features = importance_df.head(10)

    plt.figure(figsize=(11, 6))

    plt.barh(
        top_features["Feature"],
        top_features["Importance"],
        color="teal"
    )

    plt.gca().invert_yaxis()

    plt.title("Top 10 Random Forest Features")
    plt.xlabel("Feature Importance")
    plt.tight_layout()

    plt.savefig(
        OUTPUT_DIR / "feature_importance.png",
        dpi=150
    )

    plt.close()

    print("\nModel training completed successfully!")

    print(
        "Test dataset reserved for final evaluation."
    )


if __name__ == "__main__":
    main()
