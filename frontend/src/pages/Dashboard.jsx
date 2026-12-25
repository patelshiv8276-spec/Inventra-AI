
import { useEffect, useState } from "react";
import {
  Package,
  Boxes,
  DollarSign,
  ShoppingCart,
  AlertTriangle,
  Wallet,
  RefreshCw,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import api from "../services/api";

const COLORS = [
  "#2563eb",
  "#14b8a6",
  "#8b5cf6",
  "#f59e0b",
  "#ec4899",
];

const currency = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>
        <Icon size={24} />
      </div>
      <p>{title}</p>
      <h2>{value}</h2>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const [statsRes, productsRes, categoriesRes, alertsRes] =
        await Promise.all([
          api.get("/statistics"),
          api.get("/products"),
          api.get("/categories"),
          api.get("/products/low-stock"),
        ]);

      setStats(statsRes.data);
      setProducts(productsRes.data);
      setCategories(categoriesRes.data);
      setLowStock(alertsRes.data);
    } catch (err) {
      console.error(err);
      setError("Unable to connect to the backend server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return <div className="message">Loading dashboard...</div>;
  }

  if (error) {
    return (
      <div className="message">
        <p>{error}</p>
        <button className="primary-button" onClick={loadDashboard}>
          Retry
        </button>
      </div>
    );
  }

  const categoryData = categories.map((category) => ({
    name: category.name,
    stock: products
      .filter((p) => p.category_id === category.id)
      .reduce((sum, p) => sum + p.quantity, 0),
  }));

  const stockStatus = [
    {
      name: "Healthy",
      value: products.filter(
        (p) => p.quantity > p.reorder_level
      ).length,
    },
    {
      name: "Low Stock",
      value: products.filter(
        (p) => p.quantity > 0 &&
          p.quantity <= p.reorder_level
      ).length,
    },
    {
      name: "Out of Stock",
      value: products.filter((p) => p.quantity === 0).length,
    },
  ];

  return (
    <div className="dashboard">
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Monitor your inventory and business performance.</p>
        </div>

        <button className="primary-button" onClick={loadDashboard}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </header>

      <div className="stats-grid">
        <StatCard
          title="Total Products"
          value={stats.total_products}
          icon={Package}
          color="blue"
        />
        <StatCard
          title="Total Stock"
          value={stats.total_quantity}
          icon={Boxes}
          color="purple"
        />
        <StatCard
          title="Inventory Value"
          value={currency(stats.total_inventory_value)}
          icon={Wallet}
          color="green"
        />
        <StatCard
          title="Total Revenue"
          value={currency(stats.total_revenue)}
          icon={DollarSign}
          color="teal"
        />
        <StatCard
          title="Sales Transactions"
          value={stats.total_sales}
          icon={ShoppingCart}
          color="blue"
        />
        <StatCard
          title="Low Stock Alerts"
          value={stats.low_stock_products}
          icon={AlertTriangle}
          color="orange"
        />
      </div>

      <div className="charts-grid">
        <section className="panel">
          <h3>Inventory by Category</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" fontSize={11} interval={0} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar
                dataKey="stock"
                name="Stock Units"
                fill="#2563eb"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="panel">
          <h3>Stock Status</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={stockStatus}
                dataKey="value"
                nameKey="name"
                innerRadius={65}
                outerRadius={100}
                paddingAngle={4}
              >
                {stockStatus.map((entry, index) => (
                  <Cell
                    key={entry.name}
                    fill={["#16a34a", "#f59e0b", "#ef4444"][index]}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </section>
      </div>

      <section className="panel">
        <h3>Low Stock Alerts</h3>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Current Stock</th>
                <th>Reorder Level</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {lowStock.map((product) => (
                <tr key={product.id}>
                  <td>{product.name}</td>
                  <td>{product.sku}</td>
                  <td>{product.quantity}</td>
                  <td>{product.reorder_level}</td>
                  <td>
                    <span className={
                      product.quantity === 0
                        ? "status danger"
                        : "status warning"
                    }>
                      {product.quantity === 0
                        ? "Out of Stock"
                        : "Low Stock"}
                    </span>
                  </td>
                </tr>
              ))}
              {lowStock.length === 0 && (
                <tr>
                  <td colSpan={5}>No low-stock products.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
