
import numpy as np
import pandas as pd

from ml.feature_engineering import FEATURE_COLUMNS


def recursive_forecast(
    model,
    history,
    forecast_days,
    origin_date
):

    history = history.copy()

    history["date"] = pd.to_datetime(
        history["date"]
    )

    history = history.sort_values(
        "date"
    ).reset_index(drop=True)

    if history["product_id"].nunique() != 1:
        raise ValueError(
            "History must contain exactly one product."
        )

    if len(history) < 30:
        raise ValueError(
            "At least 30 days of history are required."
        )

    if forecast_days <= 0:
        raise ValueError(
            "Forecast days must be positive."
        )

    expected_dates = pd.date_range(
        history["date"].min(),
        history["date"].max(),
        freq="D"
    )

    if not pd.DatetimeIndex(
        history["date"]
    ).equals(expected_dates):
        raise ValueError(
            "History must contain consecutive daily records."
        )

    origin_date = pd.Timestamp(origin_date)

    last_record = history.iloc[-1]

    product_id = int(
        last_record["product_id"]
    )

    category_id = int(
        last_record["category_id"]
    )

    unit_price = float(
        last_record["unit_price"]
    )

    product_name = last_record["product_name"]

    quantities = (
        history["quantity_sold"]
        .astype(float)
        .tolist()
    )

    last_date = history["date"].max()

    predictions = []

    for step in range(1, forecast_days + 1):

        forecast_date = (
            last_date
            + pd.Timedelta(days=step)
        )

        day_of_week = forecast_date.day_of_week

        features = {
            "product_id": product_id,
            "category_id": category_id,
            "unit_price": unit_price,
            "day_of_week": day_of_week,
            "month": forecast_date.month,
            "day_of_month": forecast_date.day,

            "is_weekend": int(
                day_of_week >= 5
            ),

            "is_holiday_season": int(
                forecast_date.month in [11, 12]
            ),

            "days_elapsed": (
                forecast_date - origin_date
            ).days,

            "lag_1": quantities[-1],
            "lag_7": quantities[-7],
            "lag_14": quantities[-14],
            "lag_30": quantities[-30],

            "rolling_mean_7": np.mean(
                quantities[-7:]
            ),

            "rolling_mean_14": np.mean(
                quantities[-14:]
            ),

            "rolling_mean_30": np.mean(
                quantities[-30:]
            ),

            "rolling_std_7": np.std(
                quantities[-7:],
                ddof=1
            )
        }

        X = pd.DataFrame(
            [features],
            columns=FEATURE_COLUMNS
        )

        if model is None:

            # Moving-average baseline

            prediction = features[
                "rolling_mean_7"
            ]

        else:

            prediction = float(
                model.predict(X)[0]
            )

        prediction = max(0.0, prediction)

        # Feed prediction into future history

        quantities.append(prediction)

        predictions.append({
            "date": forecast_date,
            "product_id": product_id,
            "product_name": product_name,
            "predicted_demand": prediction
        })

    return pd.DataFrame(predictions)
