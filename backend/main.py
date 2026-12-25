
inventory = [
    {
        "id": 1,
        "name": "Wireless Mouse",
        "category": "Electronics",
        "price": 25.99,
        "quantity": 50
    },
    {
        "id": 2,
        "name": "Keyboard",
        "category": "Electronics",
        "price": 49.99,
        "quantity": 30
    },
    {
        "id": 3,
        "name": "USB-C Cable",
        "category": "Accessories",
        "price": 9.99,
        "quantity": 100
    }
]

next_id = 4


# Display all products
def view_products():
    if not inventory:
        print("Inventory is empty.")
        return

    for product in inventory:
        print("------------------------------")
        print("ID:", product["id"])
        print("Name:", product["name"])
        print("Category:", product["category"])
        print(f"Price: ${product['price']:.2f}")
        print("Quantity:", product["quantity"])


# Add a new product
def add_product():
    global next_id

    name = input("Enter product name: ").strip()
    category = input("Enter category: ").strip()
    price = float(input("Enter price: "))
    quantity = int(input("Enter quantity: "))

    if not name or not category or price < 0 or quantity < 0:
        print("Invalid product information.")
        return

    product = {
        "id": next_id,
        "name": name,
        "category": category,
        "price": price,
        "quantity": quantity
    }

    inventory.append(product)
    next_id += 1
    print("Product added successfully!")


# Search products
def search_product():
    name = input("Enter product name: ").lower()
    found = False

    for product in inventory:
        if name in product["name"].lower():
            print(product)
            found = True

    if not found:
        print("Product not found.")


# Update stock quantity
def update_stock():
    product_id = int(input("Enter product ID: "))

    for product in inventory:
        if product["id"] == product_id:
            quantity = int(input("Enter new quantity: "))

            if quantity < 0:
                print("Quantity cannot be negative.")
                return

            product["quantity"] = quantity
            print("Stock updated successfully!")
            return

    print("Product not found.")


# Delete a product
def delete_product():
    product_id = int(input("Enter product ID: "))

    for product in inventory:
        if product["id"] == product_id:
            inventory.remove(product)
            print("Product deleted successfully!")
            return

    print("Product not found.")


# Record a sale
def record_sale():
    product_id = int(input("Enter product ID: "))

    for product in inventory:
        if product["id"] == product_id:
            quantity = int(input("Enter quantity sold: "))

            if quantity <= 0:
                print("Quantity must be positive.")
            elif quantity > product["quantity"]:
                print("Insufficient stock.")
            else:
                product["quantity"] -= quantity
                revenue = quantity * product["price"]

                print("Sale recorded successfully!")
                print(f"Sale revenue: ${revenue:.2f}")

            return

    print("Product not found.")


# Display inventory statistics
def inventory_statistics():
    total_products = len(inventory)
    total_quantity = 0
    total_value = 0

    for product in inventory:
        total_quantity += product["quantity"]
        total_value += product["price"] * product["quantity"]

    print("\nInventory Statistics")
    print("------------------------------")
    print("Total Products:", total_products)
    print("Total Stock Quantity:", total_quantity)
    print(f"Total Inventory Value: ${total_value:.2f}")


# Display low-stock products
def low_stock_alerts():
    found = False

    for product in inventory:
        if product["quantity"] <= 10:
            print(f"LOW STOCK: {product['name']} - "
                  f"{product['quantity']} units remaining")
            found = True

    if not found:
        print("All products have sufficient stock.")


# Main application menu
def main():
    while True:
        print("\n====== INVENTRA AI ======")
        print("1. View Products")
        print("2. Add Product")
        print("3. Search Product")
        print("4. Update Stock")
        print("5. Delete Product")
        print("6. Record Sale")
        print("7. Inventory Statistics")
        print("8. Low Stock Alerts")
        print("9. Exit")

        choice = input("Enter your choice: ")

        try:
            if choice == "1":
                view_products()
            elif choice == "2":
                add_product()
            elif choice == "3":
                search_product()
            elif choice == "4":
                update_stock()
            elif choice == "5":
                delete_product()
            elif choice == "6":
                record_sale()
            elif choice == "7":
                inventory_statistics()
            elif choice == "8":
                low_stock_alerts()
            elif choice == "9":
                print("Thank you for using Inventra AI!")
                break
            else:
                print("Invalid choice. Try again.")
        except ValueError:
            print("Invalid input. Please enter a valid number.")


if __name__ == "__main__":
    main()
