
import {
  getDemoData,
  saveDemoData,
} from "./demoStorage";

function nextId(items) {
  return Math.max(0, ...items.map((item) => item.id)) + 1;
}

function findProduct(data, productId) {
  const product = data.products.find(
    (item) => item.id === Number(productId) && item.is_active
  );

  if (!product) {
    throw new Error("Product not found.");
  }

  return product;
}

// Retrieve categories
export function getCategories() {
  return getDemoData().categories;
}

// Retrieve active products
export function getProducts() {
  return getDemoData().products.filter(
    (product) => product.is_active
  );
}

// Add a temporary product
export function addProduct(payload) {
  const data = getDemoData();

  const name = String(payload.name ?? "").trim();
  const sku = String(payload.sku ?? "").trim();
  const price = Number(payload.price);
  const quantity = Number(payload.quantity);
  const reorderLevel = Number(payload.reorder_level ?? 10);

  if (!name || !sku) {
    throw new Error("Product name and SKU are required.");
  }

  if (
    data.products.some(
      (product) => product.sku.toLowerCase() === sku.toLowerCase()
    )
  ) {
    throw new Error("SKU already exists.");
  }

  if (
    !Number.isFinite(price) ||
    price <= 0 ||
    !Number.isInteger(quantity) ||
    quantity < 0 ||
    !Number.isInteger(reorderLevel) ||
    reorderLevel < 0
  ) {
    throw new Error("Invalid product details.");
  }

  const category = data.categories.find(
    (item) => item.id === Number(payload.category_id)
  );

  if (!category) {
    throw new Error("Invalid category.");
  }

  const product = {
    id: nextId(data.products),
    name,
    sku,
    category_id: category.id,
    category,
    price,
    quantity,
    reorder_level: reorderLevel,
    is_active: true,
    created_at: new Date().toISOString(),
  };

  data.products.push(product);
  saveDemoData(data);

  return product;
}

// Update temporary stock
export function updateStock(productId, quantity) {
  const data = getDemoData();
  const product = findProduct(data, productId);
  const newQuantity = Number(quantity);

  if (!Number.isInteger(newQuantity) || newQuantity < 0) {
    throw new Error("Invalid stock quantity.");
  }

  product.quantity = newQuantity;

  saveDemoData(data);

  return product;
}

// Archive a temporary product
export function archiveProduct(productId) {
  const data = getDemoData();
  const product = findProduct(data, productId);

  product.is_active = false;

  saveDemoData(data);

  return product;
}

// Retrieve temporary sales
export function getSales() {
  return getDemoData().sales;
}

// Record a temporary sale
export function recordSale(payload) {
  const data = getDemoData();

  const product = findProduct(data, payload.product_id);
  const quantity = Number(payload.quantity);

  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("Invalid sale quantity.");
  }

  if (quantity > product.quantity) {
    throw new Error("Insufficient stock.");
  }

  const sale = {
    id: nextId(data.sales),
    product_id: product.id,
    quantity,
    unit_price: product.price,
    total_price: Number(
      (product.price * quantity).toFixed(2)
    ),
    sale_date: new Date().toISOString(),
  };

  product.quantity -= quantity;
  data.sales.push(sale);

  saveDemoData(data);

  return sale;
}

// Retrieve low-stock products
export function getLowStockProducts() {
  return getProducts().filter(
    (product) => product.quantity <= product.reorder_level
  );
}

// Calculate dashboard statistics
export function getStatistics() {
  const products = getProducts();
  const sales = getSales();

  return {
    total_products: products.length,

    total_quantity: products.reduce(
      (sum, product) => sum + product.quantity,
      0
    ),

    total_inventory_value: Number(
      products.reduce(
        (sum, product) =>
          sum + product.price * product.quantity,
        0
      ).toFixed(2)
    ),

    total_revenue: Number(
      sales.reduce(
        (sum, sale) => sum + sale.total_price,
        0
      ).toFixed(2)
    ),

    total_sales: sales.length,

    low_stock_products: products.filter(
      (product) => product.quantity <= product.reorder_level
    ).length,
  };
}
