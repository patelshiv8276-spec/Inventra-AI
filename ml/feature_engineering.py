
from pathlib import Path

import pandas as pd


INPUT_PATH = Path("data/historical_sales.csv")
OUTPUT_PATH = Path("data/processed_sales.csv")


FEATURE_COLUMNS = [
    "product_id",
    "category_id",
    "unit_price",
    "day_of_week",
    "month",
    "day_of_month",
    "is_weekend",
    "is_holiday_season",
    "days_elapsed",
    "lag_1",
    "lag_7",
    "lag_14",
    "lag_30",
    "rolling_mean_7",
    "rolling_mean_14",
    "rolling_mean_30",
    "rolling_std_7"
]

TARGET_COLUMN = "quantity_sold"


def create_features(df):

    df = df.copy()

    df["date"] = pd.to_datetime(df["date"])

    df = df.sort_values(
        ["product_id", "date"]
    ).reset_index(drop=True)

    # Calendar features

    df["day_of_week"] = df["date"].dt.day_of_week

    df["month"] = df["date"].dt.month

    df["day_of_month"] = df["date"].dt.day

    df["is_weekend"] = (
        df["day_of_week"] >= 5
    ).astype(int)

    df["is_holiday_season"] = (
        df["month"].isin([11, 12])
    ).astype(int)

    df["days_elapsed"] = (
        df["date"] - df["date"].min()
    ).dt.days

    # Group sales by individual product

    grouped_sales = df.groupby(
        "product_id"
    )["quantity_sold"]

    # Lag features

    for lag in [1, 7, 14, 30]:

        df[f"lag_{lag}"] = (
            grouped_sales.shift(lag)
        )

    # Rolling average features

    for window in [7, 14, 30]:

        df[f"rolling_mean_{window}"] = (
            grouped_sales.transform(
                lambda sales: sales.shift(1)
                .rolling(window=window)
                .mean()
            )
        )

    # Rolling standard deviation

    df["rolling_std_7"] = (
        grouped_sales.transform(
            lambda sales: sales.shift(1)
            .rolling(window=7)
            .std()
        )
    )

    return df


def main():

    df = pd.read_csv(
        INPUT_PATH,
        parse_dates=["date"]
    )

    original_records = len(df)

    print("\nFEATURE ENGINEERING")
    print("=" * 50)

    print("Original dataset:", df.shape)

    df = create_features(df)

    print("\nMissing Feature Values:")

    print(
        df[FEATURE_COLUMNS]
        .isnull()
        .sum()
    )

    # Remove initial records without sufficient history

    df = df.dropna(
        subset=FEATURE_COLUMNS + [TARGET_COLUMN]
    ).reset_index(drop=True)

    removed_records = original_records - len(df)

    # Save processed dataset

    OUTPUT_PATH.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    df.to_csv(OUTPUT_PATH, index=False)

    print("\nPROCESSED DATASET")
    print("=" * 50)

    print("Final dataset shape:", df.shape)
    print("Original records:", original_records)
    print("Removed records:", removed_records)
    print("Remaining records:", len(df))
    print("Number of features:", len(FEATURE_COLUMNS))
    print("Target column:", TARGET_COLUMN)

    print("\nDate Range:")
    print("Start:", df["date"].min())
    print("End:", df["date"].max())

    print("\nMissing values remaining:")

    print(
        df[FEATURE_COLUMNS + [TARGET_COLUMN]]
        .isnull()
        .sum()
        .sum()
    )

    print("\nFEATURE PREVIEW")

    preview_columns = [
        "date",
        "product_name",
        "quantity_sold",
        "lag_1",
        "lag_7",
        "lag_30",
        "rolling_mean_7",
        "rolling_mean_30"
    ]

    print(
        df[preview_columns]
        .head(10)
        .round({
            "lag_1": 2,
            "lag_7": 2,
            "lag_30": 2,
            "rolling_mean_7": 2,
            "rolling_mean_30": 2
        })
        .to_string(index=False)
    )

    print("\nFeature engineering completed!")
    print(f"Saved to: {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
