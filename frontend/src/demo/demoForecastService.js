
import demoForecasts from "./demoForecasts.json";

import { getDemoData } from "./demoStorage";


function round(value) {

  return Number(value.toFixed(2));

}


export function getDemoModelInformation() {

  return {
    ...demoForecasts.model_info,
    is_precomputed: true
  };

}


export function generateDemoForecast(
  productId,
  forecastDays
) {

  const id = Number(productId);

  const days = Number(forecastDays);

  const data = getDemoData();

  const metadata = demoForecasts.model_info;


  if (!metadata.supported_horizons.includes(days)) {

    throw new Error(
      "Unsupported forecast period."
    );

  }


  const product = data.products.find(
    item =>
      item.id === id &&
      item.is_active
  );


  if (!product) {

    throw new Error(
      "Product not found."
    );

  }


  const savedForecast =
    demoForecasts.forecasts[String(id)];


  if (!savedForecast) {

    throw new Error(
      "Forecasting is unavailable for this product. " +
      "No supported historical sales data."
    );

  }


  if (savedForecast.sku !== product.sku) {

    throw new Error(
      "Historical product identity does not match."
    );

  }


  const horizon =
    savedForecast.horizons[String(days)];


  if (!horizon) {

    throw new Error(
      "Forecast period is unavailable."
    );

  }


  const currentStock = Number(
    product.quantity
  );

  const reorderLevel = Number(
    product.reorder_level
  );


  const totalDemand =
    horizon.daily_predictions.reduce(
      (total, row) =>
        total + row.predicted_demand,
      0
    );


  const averageDailyDemand =
    totalDemand / days;


  const recommendedRestock = Math.max(
    0,
    Math.ceil(
      totalDemand +
      reorderLevel -
      currentStock
    )
  );


  const projectedRemaining =
    currentStock - totalDemand;


  let estimatedStockoutDate = null;

  let cumulativeDemand = 0;


  const dailyForecasts =
    horizon.daily_predictions.map(row => {

      const predicted = row.predicted_demand;

      cumulativeDemand += predicted;

      const remainingStock =
        currentStock - cumulativeDemand;


      if (
        remainingStock <= 0 &&
        estimatedStockoutDate === null
      ) {

        estimatedStockoutDate = row.date;

      }


      return {

        date: row.date,

        predicted_demand: round(
          predicted
        ),

        cumulative_demand: round(
          cumulativeDemand
        ),

        projected_stock: round(
          Math.max(0, remainingStock)
        )

      };

    });


  let riskLevel;


  if (currentStock <= 0) {

    riskLevel = "Out of Stock";

  } else if (estimatedStockoutDate !== null) {

    riskLevel = "High";

  } else if (projectedRemaining <= reorderLevel) {

    riskLevel = "Medium";

  } else {

    riskLevel = "Low";

  }


  const recommendation =
    recommendedRestock > 0

      ? `Estimated additional inventory needed: ${
          recommendedRestock
        } units, including the desired ending stock buffer.`

      : "Current inventory is sufficient under this simulated forecast.";


  return {

    product_id: product.id,

    product_name: product.name,

    sku: product.sku,

    model_name: metadata.model_name,

    model_version: metadata.model_version,

    forecast_days: days,

    historical_records:
      savedForecast.historical_records,

    history_end:
      savedForecast.history_end,

    forecast_start:
      horizon.forecast_start,

    forecast_end:
      horizon.forecast_end,

    current_stock: currentStock,

    reorder_level: reorderLevel,

    predicted_total_demand: round(
      totalDemand
    ),

    average_daily_demand: round(
      averageDailyDemand
    ),

    recommended_restock:
      recommendedRestock,

    projected_remaining_stock: round(
      Math.max(0, projectedRemaining)
    ),

    estimated_stockout_date:
      estimatedStockoutDate,

    risk_level: riskLevel,

    recommendation,

    is_synthetic: true,

    is_precomputed: true,

    production_ready: false,

    disclaimer:
      "Demo forecast uses precomputed Random Forest " +
      "predictions based on synthetic historical sales. " +
      "Inventory recommendations are calculated using " +
      "your temporary sandbox inventory. " +
      "Not intended for real purchasing decisions.",

    daily_forecasts: dailyForecasts

  };

}
