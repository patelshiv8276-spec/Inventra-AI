
import { useEffect, useState } from "react";
import {
  Download,
  DollarSign,
  Package,
  ShoppingCart,
  RefreshCw,
} from "lucide-react";

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import api from "../services/api";

const currency = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);

function downloadCSV(filename, headers, rows) {
  const escape = (value) => {
    let text = String(value ?? "");

    if (/^[=+\-@\t\r\n]/.test(text)) {
      text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  };

  const csv = [headers, ...rows]
    .map((row) => row.map(escape).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Reports() {
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [categories, setCategories] = useState([]);
  const [period, setPeriod] = useState(() => {
  const preferences = JSON.parse(
    localStorage.getItem("inventra_settings") || "{}"
  );

  return preferences.defaultReportPeriod || "all";
});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReports() {
    setLoading(true);
    setError("");

    try {
      const [productRes, salesRes, categoryRes] =
        await Promise.all([
          api.get("/products"),
          api.get("/sales"),
          api.get("/categories"),
        ]);

      setProducts(productRes.data);
      setSales(salesRes.data);
      setCategories(categoryRes.data);
    } catch {
      setError("Unable to load reports.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  function getProductName(id) {
    return (
      products.find((p) => p.id === id)?.name ||
      `Archived Product #${id}`
    );
  }

  function getCategoryName(id) {
    return (
      categories.find((c) => c.id === id)?.name ||
      "Unknown"
    );
  }

  const filteredSales = sales.filter((sale) => {
    if (period === "all") return true;

    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(
      cutoff.getDate() - Number(period) + 1
    );

    return new Date(sale.sale_date) >= cutoff;
  });

  const totalRevenue = filteredSales.reduce(
    (sum, sale) => sum + Number(sale.total_price),
    0
  );

  const totalUnitsSold = filteredSales.reduce(
    (sum, sale) => sum + sale.quantity,
    0
  );

  const inventoryValue = products.reduce(
    (sum, product) =>
      sum + Number(product.price) * product.quantity,
    0
  );

  const dailyRevenue = {};

  filteredSales.forEach((sale) => {
    const date = new Date(sale.sale_date);
    const day = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");

    dailyRevenue[day] =
      (dailyRevenue[day] || 0) +
      Number(sale.total_price);
  });

  const revenueData = Object.entries(dailyRevenue)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, revenue]) => ({
      date,
      revenue: Number(revenue.toFixed(2)),
    }));

  const categoryData = categories.map((category) => ({
    name: category.name,
    value: Number(
      products
        .filter((p) => p.category_id === category.id)
        .reduce(
          (sum, p) =>
            sum + Number(p.price) * p.quantity,
          0
        )
        .toFixed(2)
    ),
  }));

  const productSales = {};

  filteredSales.forEach((sale) => {
    if (!productSales[sale.product_id]) {
      productSales[sale.product_id] = {
        id: sale.product_id,
        name: getProductName(sale.product_id),
        quantity: 0,
        revenue: 0,
      };
    }

    productSales[sale.product_id].quantity +=
      sale.quantity;

    productSales[sale.product_id].revenue +=
      Number(sale.total_price);
  });

  const topProducts = Object.values(productSales)
    .sort(
      (a, b) =>
        b.quantity - a.quantity ||
        b.revenue - a.revenue
    )
    .slice(0, 10);

  function exportInventory() {
    downloadCSV(
      "inventra_inventory_report.csv",
      [
        "Product ID",
        "Product",
        "SKU",
        "Category",
        "Price",
        "Quantity",
        "Inventory Value",
        "Reorder Level",
      ],
      products.map((p) => [
        p.id,
        p.name,
        p.sku,
        getCategoryName(p.category_id),
        Number(p.price).toFixed(2),
        p.quantity,
        (Number(p.price) * p.quantity).toFixed(2),
        p.reorder_level,
      ])
    );
  }

  function exportSales() {
    downloadCSV(
      "inventra_sales_report.csv",
      [
        "Sale ID",
        "Product",
        "Quantity",
        "Unit Price",
        "Total Price",
        "Sale Date",
      ],
      filteredSales.map((sale) => [
        sale.id,
        getProductName(sale.product_id),
        sale.quantity,
        Number(sale.unit_price).toFixed(2),
        Number(sale.total_price).toFixed(2),
        sale.sale_date,
      ])
    );
  }

  if (loading) {
    return <div className="message">Loading reports...</div>;
  }

  if (error) {
    return (
      <div className="message">
        <p>{error}</p>
        <button
          className="primary-button"
          onClick={loadReports}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Reports & Analytics</h1>
          <p>
            Analyze inventory value and sales performance.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={loadReports}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </header>

      <div className="report-toolbar">
        <select
          className="filter-select"
          value={period}
          onChange={(event) =>
            setPeriod(event.target.value)
          }
        >
          <option value="all">All Time</option>
          <option value="7">Last 7 Days</option>
          <option value="30">Last 30 Days</option>
          <option value="90">Last 90 Days</option>
        </select>

        <div className="export-buttons">
          <button
            className="secondary-button"
            onClick={exportInventory}
          >
            <Download size={17} />
            Export Inventory
          </button>

          <button
            className="primary-button"
            onClick={exportSales}
          >
            <Download size={17} />
            Export Sales
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon green">
            <DollarSign size={24} />
          </div>
          <p>Sales Revenue</p>
          <h2>{currency(totalRevenue)}</h2>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">
            <ShoppingCart size={24} />
          </div>
          <p>Units Sold</p>
          <h2>{totalUnitsSold}</h2>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple">
            <Package size={24} />
          </div>
          <p>Current Inventory Value</p>
          <h2>{currency(inventoryValue)}</h2>
        </div>
      </div>

      <div className="charts-grid">
        <section className="panel">
          <h3>Revenue Over Time</h3>

          {revenueData.length === 0 ? (
            <div className="empty-state">
              No sales in this period.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" fontSize={11} />
                <YAxis />
                <Tooltip
                  formatter={(value) => currency(value)}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#2563eb"
                  strokeWidth={3}
                  dot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </section>

        <section className="panel">
          <h3>Inventory Value by Category</h3>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                fontSize={10}
                interval={0}
              />
              <YAxis />
              <Tooltip
                formatter={(value) => currency(value)}
              />
              <Bar
                dataKey="value"
                name="Inventory Value"
                fill="#14b8a6"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>

      <section className="panel">
        <h3>Top Selling Products</h3>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Product</th>
                <th>Units Sold</th>
                <th>Revenue</th>
              </tr>
            </thead>

            <tbody>
              {topProducts.map((product, index) => (
                <tr key={product.id}>
                  <td>
                    <span className="rank-number">
                      {index + 1}
                    </span>
                  </td>
                  <td>{product.name}</td>
                  <td>{product.quantity}</td>
                  <td>
                    <strong>
                      {currency(product.revenue)}
                    </strong>
                  </td>
                </tr>
              ))}

              {topProducts.length === 0 && (
                <tr>
                  <td colSpan={4} className="empty-state">
                    No sales data available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
