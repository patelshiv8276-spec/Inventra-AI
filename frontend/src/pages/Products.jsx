
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Package,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const emptyForm = {
  name: "",
  sku: "",
  category_id: "",
  price: "",
  quantity: "",
  reorder_level: 10,
};

export default function Products() {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";
  const isDemo = user?.role === "demo";

  const canManageProducts = isAdmin || isDemo;

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadProducts() {
    setLoading(true);

    try {
      const [productRes, categoryRes] = await Promise.all([
        api.get("/products"),
        api.get("/categories"),
      ]);

      setProducts(productRes.data);
      setCategories(categoryRes.data);
    } catch {
      setError("Unable to load inventory.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  function openAddModal() {
    setEditingProduct(null);
    const preferences = JSON.parse(
  localStorage.getItem("inventra_settings") || "{}"
);

setForm({
  ...emptyForm,
  reorder_level: preferences.defaultReorderLevel ?? 10,
});
    setError("");
    setShowModal(true);
  }

  function openEditModal(product) {
    setEditingProduct(product);
    setForm({ ...product });
    setError("");
    setShowModal(true);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      if (editingProduct) {
        await api.patch(
          `/products/${editingProduct.id}/stock`,
          {
            quantity: Number(form.quantity),
          }
        );

        setSuccess(
          isDemo
            ? "Demo stock updated. Changes are temporary."
            : "Stock updated successfully."
        );
      } else {
        await api.post("/products", {
          name: form.name.trim(),
          sku: form.sku.trim(),
          category_id: Number(form.category_id),
          price: Number(form.price),
          quantity: Number(form.quantity),
          reorder_level: Number(form.reorder_level),
        });

        setSuccess(
          isDemo
            ? "Demo product added. Changes are temporary."
            : "Product added successfully."
        );
      }

      setShowModal(false);
      await loadProducts();
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to save product. Check your inputs."
      );
    } finally {
      setSaving(false);
    }
  }

  async function archiveProduct(product) {
    const confirmed = window.confirm(
      `Are you sure you want to archive ${product.name}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`/products/${product.id}`);
      setSuccess(
        isDemo
          ? "Demo product archived. Changes are temporary."
          : "Product archived successfully."
      );
      await loadProducts();
    } catch {
      setError("Unable to archive product.");
    }
  }

  const filteredProducts = products.filter((product) => {
    const keyword = search.toLowerCase();

    const matchesSearch =
      product.name.toLowerCase().includes(keyword) ||
      product.sku.toLowerCase().includes(keyword);

    const matchesCategory =
      categoryFilter === "" ||
      product.category_id === Number(categoryFilter);

    return matchesSearch && matchesCategory;
  });

  function getCategoryName(id) {
    return (
      categories.find((category) => category.id === id)?.name ||
      "Unknown"
    );
  }

  function getStatus(product) {
    if (product.quantity === 0) {
      return <span className="status danger">Out of Stock</span>;
    }

    if (product.quantity <= product.reorder_level) {
      return <span className="status warning">Low Stock</span>;
    }

    return <span className="status healthy">In Stock</span>;
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Products</h1>
          <p>Manage and monitor your product inventory.</p>
        </div>

        {canManageProducts && (
          <button className="primary-button" onClick={openAddModal}>
            <Plus size={18} />
            Add Product
          </button>
        )}
      </header>

      {success && (
        <div className="success-message">{success}</div>
      )}

      {error && !showModal && (
        <div className="error-message">{error}</div>
      )}

      <section className="panel">
        <div className="product-toolbar">
          <div className="search-box">
            <Search size={18} />
            <input
              placeholder="Search products or SKU..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            className="filter-select"
            value={categoryFilter}
            onChange={(event) =>
              setCategoryFilter(event.target.value)
            }
          >
            <option value="">All Categories</option>

            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <button
            className="secondary-button"
            onClick={loadProducts}
            aria-label="Refresh products"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        <p className="result-count">
          Showing {filteredProducts.length} of {products.length} products
        </p>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="product-name">
                      <div className="product-icon">
                        <Package size={18} />
                      </div>
                      {product.name}
                    </div>
                  </td>

                  <td>{product.sku}</td>
                  <td>{getCategoryName(product.category_id)}</td>
                  <td>${Number(product.price).toFixed(2)}</td>
                  <td>{product.quantity}</td>
                  <td>{getStatus(product)}</td>

                  <td>
                    <div className="action-buttons">
                      <button
                        className="icon-button edit-button"
                        title="Update stock"
                        aria-label={`Update stock for ${product.name}`}
                        onClick={() => openEditModal(product)}
                      >
                        <Pencil size={16} />
                      </button>

                      {canManageProducts && (
                        <button
                          className="icon-button delete-button"
                          title="Archive product"
                          aria-label={`Archive ${product.name}`}
                          onClick={() => archiveProduct(product)}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-state">
                    {loading
                      ? "Loading products..."
                      : "No products found."}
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
            aria-labelledby="product-modal-title"
          >
            <div className="modal-header">
              <h2 id="product-modal-title">
                {editingProduct ? "Update Stock" : "Add Product"}
              </h2>

              <button
                className="icon-button"
                aria-label="Close"
                onClick={() => setShowModal(false)}
                disabled={saving}
              >
                <X size={22} />
              </button>
            </div>

            {error && (
              <div className="error-message">{error}</div>
            )}

            <form onSubmit={handleSubmit}>
              {!editingProduct && (
                <>
                  <div className="form-group">
                    <label>Product Name</label>
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      required
                      maxLength={200}
                    />
                  </div>

                  <div className="form-group">
                    <label>SKU</label>
                    <input
                      name="sku"
                      value={form.sku}
                      onChange={handleChange}
                      required
                      maxLength={50}
                    />
                  </div>

                  <div className="form-group">
                    <label>Category</label>
                    <select
                      name="category_id"
                      value={form.category_id}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select category</option>

                      {categories.map((category) => (
                        <option
                          key={category.id}
                          value={category.id}
                        >
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Price ($)</label>
                    <input
                      type="number"
                      name="price"
                      min="0"
                      step="0.01"
                      value={form.price}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </>
              )}

              {editingProduct && (
                <p className="editing-name">
                  Product: {editingProduct.name}
                </p>
              )}

              <div className="form-group">
                <label>Stock Quantity</label>
                <input
                  type="number"
                  name="quantity"
                  min="0"
                  step="1"
                  value={form.quantity}
                  onChange={handleChange}
                  required
                />
              </div>

              {!editingProduct && (
                <div className="form-group">
                  <label>Reorder Level</label>
                  <input
                    type="number"
                    name="reorder_level"
                    min="0"
                    step="1"
                    value={form.reorder_level}
                    onChange={handleChange}
                    required
                  />
                </div>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Update Stock"
                      : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
