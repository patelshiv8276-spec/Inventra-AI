
import { useEffect, useState } from "react";
import {
  Plus,
  ShoppingCart,
  DollarSign,
  Package,
  Search,
  X,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";

const currency = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadSales() {
    setLoading(true);

    try {
      const [salesRes, productsRes] = await Promise.all([
        api.get("/sales"),
        api.get("/products"),
      ]);

      setSales(salesRes.data);
      setProducts(productsRes.data);
    } catch {
      setError("Unable to load sales data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSales();
  }, []);

  const selectedProduct = products.find(
    (product) => product.id === Number(productId)
  );

  const totalPrice = selectedProduct
    ? Number(selectedProduct.price) * Number(quantity)
    : 0;

  const totalRevenue = sales.reduce(
    (sum, sale) => sum + Number(sale.total_price),
    0
  );

  const totalUnitsSold = sales.reduce(
    (sum, sale) => sum + sale.quantity,
    0
  );

  function getProductName(id) {
    return (
      products.find((product) => product.id === id)?.name ||
      `Archived Product #${id}`
    );
  }

  const filteredSales = sales.filter((sale) =>
    getProductName(sale.product_id)
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function openSaleModal() {
    setProductId("");
    setQuantity(1);
    setError("");
    setSuccess("");
    setShowModal(true);
  }

  async function recordSale(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedProduct) {
      setError("Please select a product.");
      return;
    }

    if (
      !Number.isInteger(Number(quantity)) ||
      Number(quantity) <= 0
    ) {
      setError("Enter a valid quantity.");
      return;
    }

    if (Number(quantity) > selectedProduct.quantity) {
      setError("Insufficient stock.");
      return;
    }

    setSaving(true);

    try {
      await api.post("/sales", {
        product_id: Number(productId),
        quantity: Number(quantity),
      });

      setSuccess("Sale recorded successfully.");
      setShowModal(false);

      await loadSales();
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to record sale."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Sales Management</h1>
          <p>Record sales and monitor transaction history.</p>
        </div>

        <button
          className="primary-button"
          onClick={openSaleModal}
        >
          <Plus size={18} />
          Record Sale
        </button>
      </header>

      {success && (
        <div className="success-message">{success}</div>
      )}

      {error && !showModal && (
        <div className="error-message">{error}</div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon green">
            <DollarSign size={24} />
          </div>
          <p>Total Revenue</p>
          <h2>{currency(totalRevenue)}</h2>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">
            <ShoppingCart size={24} />
          </div>
          <p>Total Transactions</p>
          <h2>{sales.length}</h2>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple">
            <Package size={24} />
          </div>
          <p>Units Sold</p>
          <h2>{totalUnitsSold}</h2>
        </div>
      </div>

      <section className="panel">
        <h3>Transaction History</h3>

        <div className="product-toolbar">
          <div className="search-box">
            <Search size={18} />
            <input
              placeholder="Search transactions by product..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <button
            className="secondary-button"
            onClick={loadSales}
            aria-label="Refresh sales"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Sale ID</th>
                <th>Product</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Total Price</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredSales.map((sale) => (
                <tr key={sale.id}>
                  <td>
                    #{String(sale.id).padStart(4, "0")}
                  </td>
                  <td>{getProductName(sale.product_id)}</td>
                  <td>{sale.quantity}</td>
                  <td>{currency(sale.unit_price)}</td>
                  <td>
                    <strong>
                      {currency(sale.total_price)}
                    </strong>
                  </td>
                  <td>
                    {new Date(sale.sale_date).toLocaleString()}
                  </td>
                  <td>
                    <span className="status healthy">
                      Completed
                    </span>
                  </td>
                </tr>
              ))}

              {filteredSales.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-state">
                    {loading
                      ? "Loading transactions..."
                      : "No transactions found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showModal && (
        <div className="modal-overlay">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sale-title"
          >
            <div className="modal-header">
              <h2 id="sale-title">Record Sale</h2>

              <button
                className="icon-button"
                aria-label="Close"
                disabled={saving}
                onClick={() => setShowModal(false)}
              >
                <X size={22} />
              </button>
            </div>

            {error && (
              <div className="error-message">{error}</div>
            )}

            <form onSubmit={recordSale}>
              <div className="form-group">
                <label>Select Product</label>

                <select
                  value={productId}
                  onChange={(event) => {
                    setProductId(event.target.value);
                    setQuantity(1);
                  }}
                  required
                >
                  <option value="">Choose a product</option>

                  {products
                    .filter((product) => product.quantity > 0)
                    .map((product) => (
                      <option
                        key={product.id}
                        value={product.id}
                      >
                        {product.name} —{" "}
                        {currency(product.price)}
                      </option>
                    ))}
                </select>
              </div>

              {selectedProduct && (
                <div className="sale-product-info">
                  <p>SKU: {selectedProduct.sku}</p>
                  <p>
                    Available stock: {selectedProduct.quantity}
                  </p>
                  <p>
                    Unit price: {currency(selectedProduct.price)}
                  </p>
                </div>
              )}

              <div className="form-group">
                <label>Quantity</label>

                <input
                  type="number"
                  min="1"
                  step="1"
                  max={selectedProduct?.quantity}
                  value={quantity}
                  onChange={(event) =>
                    setQuantity(event.target.value)
                  }
                  required
                />
              </div>

              <div className="sale-summary">
                <span>Total Amount</span>
                <h2>{currency(totalPrice)}</h2>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  disabled={saving}
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving || !selectedProduct}
                >
                  {saving ? "Recording..." : "Confirm Sale"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
