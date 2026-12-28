
import { useEffect, useState } from "react";

import {
  BrainCircuit,
  TrendingUp,
  Package,
  CalendarDays,
  Sparkles,
  Database,
  Info,
  AlertTriangle,
  RefreshCw,
  Download,
  ShoppingCart,
  Activity
} from "lucide-react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from "recharts";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";


export default function Forecast() {

  const { isDemo } = useAuth();

  const [products, setProducts] = useState([]);
  const [modelInfo, setModelInfo] = useState(null);

  const [productId, setProductId] = useState("");
  const [period, setPeriod] = useState("30");

  const [forecast, setForecast] = useState(null);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");


  useEffect(() => {

    async function loadData() {

      try {

        const [productRes, modelRes] =
          await Promise.all([
            api.get("/products"),
            api.get("/forecast/model-info")
          ]);

        setProducts(productRes.data);
        setModelInfo(modelRes.data);

      } catch {

        setError(
          "Unable to load forecasting resources."
        );

      } finally {

        setLoading(false);

      }
    }

    loadData();

  }, []);


  const selectedProduct = products.find(
    product => product.id === Number(productId)
  );


  const isSupported = modelInfo
    ?.supported_product_ids
    ?.includes(Number(productId));


  async function generateForecast() {

    if (!productId || !isSupported) return;

    setGenerating(true);
    setError("");
    setForecast(null);

    try {

      const response = await api.get(
        `/forecast/${productId}`,
        {
          params: {
            days: Number(period)
          }
        }
      );

      setForecast(response.data);

    } catch (err) {

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to generate forecast."
      );

    } finally {

      setGenerating(false);

    }
  }


  function formatDate(date) {

    if (!date) return "Not expected";

    return new Date(
      `${date}T00:00:00`
    ).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }


  function formatNumber(value) {

    return Number(value).toLocaleString(
      "en-US",
      {
        maximumFractionDigits: 2
      }
    );
  }


  function exportForecast() {

    if (!forecast) return;

    const headers = [
      "Date",
      "Predicted Demand",
      "Cumulative Demand",
      "Projected Stock",
      "Synthetic Data"
    ];

    const rows = forecast.daily_forecasts.map(
      row => [
        row.date,
        row.predicted_demand,
        row.cumulative_demand,
        row.projected_stock,
        "true"
      ].join(",")
    );

    const csv = [
      headers.join(","),
      ...rows
    ].join("\n");

    const blob = new Blob(
      ["\uFEFF", csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
      `forecast_product_${forecast.product_id}_${forecast.forecast_days}days.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }


  function StatCard({
    icon: Icon,
    color,
    label,
    value
  }) {

    return (

      <div className="stat-card">

        <div className={`stat-icon ${color}`}>
          <Icon size={24} />
        </div>

        <div className="stat-info">
          <p>{label}</p>
          <h2>{value}</h2>
        </div>

      </div>
    );
  }


  if (loading) {

    return (
      <div className="message">
        Loading forecasting resources...
      </div>
    );
  }


  return (

    <>

      <div className="page-header">

        <div>
          <h1>AI Demand Forecast</h1>
          <p>
            Predict demand and estimate future
            inventory requirements.
          </p>
        </div>

        <div className="forecast-badge">
          <Sparkles size={16} />
          ML Forecasting
        </div>

      </div>


      <div className="forecast-banner">

        <div className="forecast-banner-icon">
          <BrainCircuit size={32} />
        </div>

        <div>
          <h2>Intelligent Inventory Forecasting</h2>

          <p>
            {isDemo
              ? "Explore precomputed demand predictions from our trained Random Forest model with dynamic sandbox inventory recommendations."
              : "Generate product-specific demand forecasts using our trained Random Forest model."}
          </p>
        </div>

      </div>


      <div className="forecast-disclaimer">

        <Info size={21} />

        <div>

          <strong>
            {isDemo
              ? "Interactive Sandbox Forecast"
              : "Demonstration Mode"}
          </strong>

          <p>
            Forecasts use synthetic historical
            sales and current inventory.
            They are not intended for real
            purchasing decisions.
          </p>

        </div>

      </div>


      {error && (
        <div className="error-message">
          {error}
        </div>
      )}


      <div className="panel forecast-config">

        <h3>Forecast Configuration</h3>

        <div className="forecast-form">

          <div className="form-group">

            <label>Select Product</label>

            <select
              value={productId}
              disabled={generating}
              onChange={event => {
                setProductId(event.target.value);
                setForecast(null);
                setError("");
              }}
            >

              <option value="">
                Choose a product
              </option>

              {products.map(product => (

                <option
                  key={product.id}
                  value={product.id}
                >

                  {product.name} — {product.sku}

                  {!modelInfo?.supported_product_ids
                    ?.includes(product.id)
                    ? " (No history)"
                    : ""}

                </option>

              ))}

            </select>

          </div>


          <div className="form-group">

            <label>Forecast Period</label>

            <select
              value={period}
              disabled={generating}
              onChange={event => {
                setPeriod(event.target.value);
                setForecast(null);
                setError("");
              }}
            >

              {(modelInfo?.supported_horizons
                || [7, 14, 30, 60, 90])
                .map(days => (

                  <option
                    key={days}
                    value={days}
                  >
                    {days} Days
                  </option>

                ))}

            </select>

          </div>


          <button
            className="primary-button"
            onClick={generateForecast}
            disabled={
              !productId ||
              !isSupported ||
              generating
            }
          >

            {generating
              ? <RefreshCw size={18} />
              : <BrainCircuit size={18} />
            }

            {generating
              ? "Generating..."
              : "Generate Forecast"
            }

          </button>

        </div>


        {selectedProduct && (

          <p className="forecast-note">

            Current stock:
            {" "}{selectedProduct.quantity} units

            {" • "}

            Reorder level:
            {" "}{selectedProduct.reorder_level}

          </p>

        )}


        {productId && !isSupported && (

          <div className="forecast-disclaimer">

            <AlertTriangle size={20} />

            <p>
              This product does not have
              supported training history.
              Forecasting is unavailable.
            </p>

          </div>

        )}

      </div>


      {forecast ? (

        <>

          <div className="forecast-result-heading">

            <div>

              <h2>{forecast.product_name}</h2>

              <p>
                {formatDate(forecast.forecast_start)}
                {" – "}
                {formatDate(forecast.forecast_end)}
              </p>

            </div>

            <button
              className="secondary-button"
              onClick={exportForecast}
            >
              <Download size={17} />
              Export Forecast
            </button>

          </div>


          <div className="stats-grid">

            <StatCard
              icon={Package}
              color="blue"
              label="Current Stock"
              value={forecast.current_stock}
            />

            <StatCard
              icon={TrendingUp}
              color="purple"
              label="Predicted Total Demand"
              value={formatNumber(
                forecast.predicted_total_demand
              )}
            />

            <StatCard
              icon={Activity}
              color="teal"
              label="Average Daily Demand"
              value={formatNumber(
                forecast.average_daily_demand
              )}
            />

            <StatCard
              icon={ShoppingCart}
              color="orange"
              label="Estimated Restock"
              value={formatNumber(
                forecast.recommended_restock
              )}
            />

            <StatCard
              icon={Package}
              color="green"
              label="Projected Remaining Stock"
              value={formatNumber(
                forecast.projected_remaining_stock
              )}
            />

            <StatCard
              icon={CalendarDays}
              color="red"
              label="Estimated Stockout"
              value={formatDate(
                forecast.estimated_stockout_date
              )}
            />

          </div>


          <div className="forecast-chart-grid">

            <div className="panel">

              <h3>Predicted Daily Demand</h3>

              <ResponsiveContainer
                width="100%"
                height={320}
              >

                <LineChart
                  data={forecast.daily_forecasts}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e2e8f0"
                  />

                  <XAxis
                    dataKey="date"
                    tickFormatter={date =>
                      date.slice(5)
                    }
                    minTickGap={25}
                  />

                  <YAxis />

                  <Tooltip />

                  <Legend />

                  <Line
                    type="monotone"
                    dataKey="predicted_demand"
                    name="Predicted Demand"
                    stroke="#2563eb"
                    strokeWidth={3}
                    dot={false}
                  />

                </LineChart>

              </ResponsiveContainer>

            </div>


            <div className="panel">

              <h3>Projected Inventory Levels</h3>

              <ResponsiveContainer
                width="100%"
                height={320}
              >

                <AreaChart
                  data={forecast.daily_forecasts}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e2e8f0"
                  />

                  <XAxis
                    dataKey="date"
                    tickFormatter={date =>
                      date.slice(5)
                    }
                    minTickGap={25}
                  />

                  <YAxis />

                  <Tooltip />

                  <Legend />

                  <ReferenceLine
                    y={forecast.reorder_level}
                    stroke="#f59e0b"
                    strokeDasharray="5 5"
                    label="Reorder Level"
                  />

                  <Area
                    type="monotone"
                    dataKey="projected_stock"
                    name="Projected Stock"
                    stroke="#dc2626"
                    fill="#fee2e2"
                    strokeWidth={2}
                  />

                </AreaChart>

              </ResponsiveContainer>

            </div>

          </div>


          <div className="panel forecast-recommendation">

            <div className="recommendation-heading">

              <div>

                <BrainCircuit size={23} />

                <h3>AI Inventory Recommendations</h3>

              </div>

              <span className={`status ${
                forecast.risk_level === "Low"
                  ? "healthy"
                  : forecast.risk_level === "Medium"
                  ? "warning"
                  : "danger"
              }`}>

                {forecast.risk_level} Risk

              </span>

            </div>

            <p>{forecast.recommendation}</p>

            <div className="recommendation-details">

              <div>

                <span>Estimated Stockout</span>

                <strong>
                  {formatDate(
                    forecast.estimated_stockout_date
                  )}
                </strong>

              </div>

              <div>

                <span>Desired Ending Stock</span>

                <strong>
                  {forecast.reorder_level} units
                </strong>

              </div>

              <div>

                <span>Historical Records</span>

                <strong>
                  {formatNumber(
                    forecast.historical_records
                  )}
                </strong>

              </div>

            </div>

            <p className="forecast-note">
              {forecast.disclaimer}
            </p>

          </div>


          <div className="panel forecast-table">

            <h3>Daily Forecast Breakdown</h3>

            <div className="table-container">

              <table>

                <thead>

                  <tr>
                    <th>Date</th>
                    <th>Predicted Demand</th>
                    <th>Cumulative Demand</th>
                    <th>Projected Stock</th>
                    <th>Status</th>
                  </tr>

                </thead>

                <tbody>

                  {forecast.daily_forecasts.map(
                    row => (

                      <tr key={row.date}>

                        <td>
                          {formatDate(row.date)}
                        </td>

                        <td>
                          {row.predicted_demand.toFixed(2)}
                        </td>

                        <td>
                          {row.cumulative_demand.toFixed(2)}
                        </td>

                        <td>
                          {row.projected_stock.toFixed(2)}
                        </td>

                        <td>

                          <span className={`status ${
                            row.projected_stock <= 0
                              ? "danger"
                              : row.projected_stock
                                <= forecast.reorder_level
                              ? "warning"
                              : "healthy"
                          }`}>

                            {row.projected_stock <= 0
                              ? "Stockout"
                              : row.projected_stock
                                <= forecast.reorder_level
                              ? "Low Stock"
                              : "Healthy"}

                          </span>

                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

          </div>

        </>

      ) : (

        <div className="panel forecast-empty">

          <BrainCircuit size={52} />

          <h3>
            {generating
              ? "Generating Your Forecast"
              : "Ready to Predict Demand"}
          </h3>

          <p>
            {generating
              ? (
                  isDemo
                    ? "Calculating sandbox inventory recommendations."
                    : "The model is processing historical sales."
                )
              : "Select a supported product and forecast period to get started."}
          </p>

        </div>

      )}


      {modelInfo && (

        <div className="panel model-information">

          <h3>

            <Database size={20} />

            Machine Learning Model Information

          </h3>

          <div className="model-info-grid">

            <div>
              <span>Model</span>
              <strong>{modelInfo.model_name}</strong>
            </div>

            <div>
              <span>Version</span>
              <strong>{modelInfo.model_version}</strong>
            </div>

            <div>
              <span>Training Records</span>
              <strong>
                {formatNumber(modelInfo.training_records)}
              </strong>
            </div>

            <div>
              <span>Input Features</span>
              <strong>{modelInfo.feature_count}</strong>
            </div>

            <div>
              <span>Supported Products</span>
              <strong>{modelInfo.product_count}</strong>
            </div>

            <div>
              <span>Forecast Method</span>
              <strong>Recursive</strong>
            </div>

            <div>
              <span>Validation Average RMSE</span>
              <strong>
                {modelInfo.validation_average_rmse.toFixed(4)}
              </strong>
            </div>

            <div>
              <span>Historical Data Ends</span>
              <strong>
                {formatDate(modelInfo.training_end)}
              </strong>
            </div>

          </div>


          <h3>Experimental Test Performance</h3>

          <div className="table-container">

            <table>

              <thead>
                <tr>
                  <th>Model</th>
                  <th>Horizon</th>
                  <th>MAE</th>
                  <th>RMSE</th>
                  <th>R²</th>
                  <th>WAPE</th>
                  <th>Bias</th>
                </tr>
              </thead>

              <tbody>
                {modelInfo.experimental_test_results
                  ?.map(row => (
                    <tr key={`${row.Model}-${row.Horizon}`}>
                      <td>{row.Model}</td>
                      <td>{row.Horizon} Days</td>
                      <td>{row.MAE.toFixed(4)}</td>
                      <td>{row.RMSE.toFixed(4)}</td>
                      <td>{row.R2.toFixed(4)}</td>
                      <td>{row.WAPE.toFixed(2)}%</td>
                      <td>{row.Bias.toFixed(2)}%</td>
                    </tr>
                  ))}
              </tbody>

            </table>

          </div>

          <p className="forecast-note">

            {modelInfo.evaluation_note}

            {" "}All results are based on synthetic data.

          </p>

        </div>

      )}

    </>

  );
}
