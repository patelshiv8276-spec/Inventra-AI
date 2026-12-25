
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  PackageX,
  PackagePlus,
  RefreshCw,
  CheckCircle,
  X,
} from "lucide-react";

import api from "../services/api";

export default function Alerts() {
  const [products, setProducts] = useState([]);
  const [filter, setFilter] = useState("all");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(20);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadAlerts() {
    setLoading(true);

    try {
      const response = await api.get("/products/low-stock");
      setProducts(response.data);
    } catch {
      setError("Unable to load stock alerts.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAlerts();
  }, []);

  const outOfStock = products.filter(
    (product) => product.quantity === 0
  );

  const lowStock = products.filter(
    (product) => product.quantity > 0
  );

  const filteredProducts = products
    .filter((product) => {
      if (filter === "out") return product.quantity === 0;
      if (filter === "low") return product.quantity > 0;
      return true;
    })
    .sort((a, b) => a.quantity - b.quantity);

  function openRestock(product) {
    setSelectedProduct(product);
    setQuantity(Math.max(20, product.reorder_level + 1));
    setError("");
    setSuccess("");
  }

  async function restockProduct(event) {
    event.preventDefault();
    setError("");

    if (
      !Number.isInteger(Number(quantity)) ||
      Number(quantity) <= selectedProduct.quantity
    ) {
      setError("Enter a quantity greater than current stock.");
      return;
    }

    setSaving(true);

    try {
      await api.patch(
        `/products/${selectedProduct.id}/stock`,
        { quantity: Number(quantity) }
      );

      setSuccess(
        `${selectedProduct.name} restocked successfully.`
      );

      setSelectedProduct(null);
      await loadAlerts();
    } catch {
      setError("Unable to restock product.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Stock Alerts</h1>
          <p>Monitor inventory shortages and restock products.</p>
        </div>

        <button
          className="primary-button"
          onClick={loadAlerts}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </header>

      {success && (
        <div className="success-message">{success}</div>
      )}

      {error && !selectedProduct && (
        <div className="error-message">{error}</div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon orange">
            <AlertTriangle size={24} />
          </div>
          <p>Total Alerts</p>
          <h2>{products.length}</h2>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">
            <PackagePlus size={24} />
          </div>
          <p>Low Stock</p>
          <h2>{lowStock.length}</h2>
        </div>

        <div className="stat-card">
          <div className="stat-icon red">
            <PackageX size={24} />
          </div>
          <p>Out of Stock</p>
          <h2>{outOfStock.length}</h2>
        </div>
      </div>

      <section className="panel">
        <h3>Inventory Requiring Attention</h3>

        <div className="product-toolbar">
          <select
            className="filter-select"
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value)
            }
          >
            <option value="all">All Alerts</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Current Stock</th>
                <th>Reorder Level</th>
                <th>Priority</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id}>
                  <td>
                    <strong>{product.name}</strong>
                  </td>

                  <td>{product.sku}</td>
                  <td>{product.quantity}</td>
                  <td>{product.reorder_level}</td>

                  <td>
                    <span
                      className={
                        product.quantity === 0
                          ? "status danger"
                          : "status warning"
                      }
                    >
                      {product.quantity === 0
                        ? "Critical"
                        : "Low Stock"}
                    </span>
                  </td>

                  <td>
                    <button
                      className="secondary-button"
                      onClick={() => openRestock(product)}
                    >
                      <PackagePlus size={16} />
                      Restock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredProducts.length === 0 && (
            <div className="alerts-empty">
              <CheckCircle size={40} />
              <h3>
                {loading
                  ? "Loading alerts..."
                  : error
                    ? "Unable to verify stock"
                    : "No stock alerts"}
              </h3>
              <p>
                {loading || error
                  ? ""
                  : "No products require attention in this view."}
              </p>
            </div>
          )}
        </div>
      </section>

      {selectedProduct && (
        <div className="modal-overlay">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="restock-title"
          >
            <div className="modal-header">
              <h2 id="restock-title">Restock Product</h2>

              <button
                className="icon-button"
                aria-label="Close"
                disabled={saving}
                onClick={() => setSelectedProduct(null)}
              >
                <X size={22} />
              </button>
            </div>

            {error && (
              <div className="error-message">{error}</div>
            )}

            <div className="sale-product-info">
              <p>Product: {selectedProduct.name}</p>
              <p>Current stock: {selectedProduct.quantity}</p>
              <p>Reorder level: {selectedProduct.reorder_level}</p>
            </div>

            <form onSubmit={restockProduct}>
              <div className="form-group">
                <label htmlFor="new-stock">
                  New Total Stock Quantity
                </label>

                <input
                  id="new-stock"
                  type="number"
                  min={selectedProduct.quantity + 1}
                  step="1"
                  value={quantity}
                  onChange={(event) =>
                    setQuantity(event.target.value)
                  }
                  required
                />
              </div>

              <div className="sale-summary">
                <span>Units Added</span>
                <h2>
                  {Math.max(
                    0,
                    Number(quantity) - selectedProduct.quantity
                  )}
                </h2>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  disabled={saving}
                  onClick={() => setSelectedProduct(null)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving ? "Restocking..." : "Confirm Restock"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
