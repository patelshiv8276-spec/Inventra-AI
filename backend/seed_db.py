
from decimal import Decimal

from backend.database import SessionLocal
from backend.models import Category, Product


def seed_database():
    db = SessionLocal()

    try:
        categories = [
            "Electronics",
            "Accessories",
            "Office Supplies",
            "Home Appliances",
            "Networking"
        ]

        category_map = {}

        for name in categories:
            category = db.query(Category).filter_by(
                name=name
            ).first()

            if not category:
                category = Category(name=name)
                db.add(category)
                db.flush()

            category_map[name] = category.id

        products = [
            ("Wireless Mouse", "ELE-001", "Electronics", "25.99", 50),
            ("Mechanical Keyboard", "ELE-002", "Electronics", "79.99", 30),
            ("USB-C Cable", "ACC-001", "Accessories", "9.99", 100),
            ("Laptop Stand", "ACC-002", "Accessories", "35.99", 25),
            ("Monitor", "ELE-003", "Electronics", "199.99", 15),
            ("Webcam", "ELE-004", "Electronics", "49.99", 8),
            ("Notebook", "OFF-001", "Office Supplies", "4.99", 200),
            ("Desk Lamp", "HOM-001", "Home Appliances", "29.99", 5),
            ("Wi-Fi Router", "NET-001", "Networking", "89.99", 12),
            ("Ethernet Cable", "NET-002", "Networking", "12.99", 0),
            ("Headphones", "ELE-005", "Electronics", "59.99", 40),
            ("USB Hub", "ACC-003", "Accessories", "24.99", 35)
        ]

        for name, sku, category, price, quantity in products:
            existing = db.query(Product).filter_by(
                sku=sku
            ).first()

            if not existing:
                product = Product(
                    name=name,
                    sku=sku,
                    category_id=category_map[category],
                    price=Decimal(price),
                    quantity=quantity,
                    reorder_level=10
                )

                db.add(product)

        db.commit()

        print("Database seeded successfully!")
        print("Total categories:", db.query(Category).count())
        print("Total products:", db.query(Product).count())

    except Exception as error:
        db.rollback()
        print("Error:", error)
        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
