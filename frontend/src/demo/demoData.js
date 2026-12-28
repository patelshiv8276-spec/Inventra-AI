
export const demoCategories = [
  { id: 1, name: "Electronics" },
  { id: 2, name: "Accessories" },
  { id: 3, name: "Office Supplies" },
  { id: 4, name: "Home Appliances" },
  { id: 5, name: "Networking" },
];

const productRows = [
  [1, "Wireless Mouse", "ELE-001", 1, 25.99, 50],
  [2, "Mechanical Keyboard", "ELE-002", 1, 79.99, 30],
  [3, "USB-C Cable", "ACC-001", 2, 9.99, 100],
  [4, "Laptop Stand", "ACC-002", 2, 35.99, 25],
  [5, "Monitor", "ELE-003", 1, 199.99, 15],
  [6, "Webcam", "ELE-004", 1, 49.99, 8],
  [7, "Notebook", "OFF-001", 3, 4.99, 200],
  [8, "Desk Lamp", "HOM-001", 4, 29.99, 5],
  [9, "Wi-Fi Router", "NET-001", 5, 89.99, 12],
  [10, "Ethernet Cable", "NET-002", 5, 12.99, 0],
  [11, "Headphones", "ELE-005", 1, 59.99, 40],
  [12, "USB Hub", "ACC-003", 2, 24.99, 35],
  [14, "Gaming Mouse", "TEST-001", 1, 39.99, 50],
  [15, "Bluetooth Speaker", "ELE-006", 1, 49.99, 25],
];

export const demoProducts = productRows.map(
  ([id, name, sku, category_id, price, quantity]) => ({
    id,
    name,
    sku,
    category_id,
    price,
    quantity,
    reorder_level: 10,
    is_active: true,
    created_at: new Date().toISOString(),
    category: demoCategories.find(
      (category) => category.id === category_id
    ),
  })
);

export const demoUser = {
  id: -1,
  username: "demo_visitor",
  role: "demo",
};

export function createDemoData() {
  return {
    categories: structuredClone(demoCategories),
    products: structuredClone(demoProducts),
    sales: [],
    transactions: [],
    activityLogs: [],
  };
}
