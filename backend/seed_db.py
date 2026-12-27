
from decimal import Decimal

from sqlalchemy import text

from backend.database import SessionLocal
from backend.models import Category, Product


def seed_database():
    db = SessionLocal()

    try:
        categories = [
            (1, "Electronics"),
            (2, "Accessories"),
            (3, "Office Supplies"),
            (4, "Home Appliances"),
            (5, "Networking")
        ]

        for category_id, name in categories:

            existing = db.get(Category, category_id)

            existing_name = db.query(Category).filter_by(
                name=name
            ).first()

            if existing and existing.name != name:
                raise ValueError(
                    f"Category ID conflict: {category_id}"
                )

            if existing_name and existing_name.id != category_id:
                raise ValueError(
                    f"Category name conflict: {name}"
                )

            if not existing:
                db.add(
                    Category(
                        id=category_id,
                        name=name
                    )
                )

        db.flush()

        products = [
            (1, "Wireless Mouse", "ELE-001", 1, "25.99", 50),
            (2, "Mechanical Keyboard", "ELE-002", 1, "79.99", 30),
            (3, "USB-C Cable", "ACC-001", 2, "9.99", 100),
            (4, "Laptop Stand", "ACC-002", 2, "35.99", 25),
            (5, "Monitor", "ELE-003", 1, "199.99", 15),
            (6, "Webcam", "ELE-004", 1, "49.99", 8),
            (7, "Notebook", "OFF-001", 3, "4.99", 200),
            (8, "Desk Lamp", "HOM-001", 4, "29.99", 5),
            (9, "Wi-Fi Router", "NET-001", 5, "89.99", 12),
            (10, "Ethernet Cable", "NET-002", 5, "12.99", 0),
            (11, "Headphones", "ELE-005", 1, "59.99", 40),
            (12, "USB Hub", "ACC-003", 2, "24.99", 35),
            (14, "Gaming Mouse", "TEST-001", 1, "39.99", 50),
            (15, "Bluetooth Speaker", "ELE-006", 1, "49.99", 25)
        ]

        added_products = 0

        for product_id, name, sku, category_id, price, quantity in products:

            existing = db.get(Product, product_id)

            existing_sku = db.query(Product).filter_by(
                sku=sku
            ).first()

            if existing and existing.sku != sku:
                raise ValueError(
                    f"Product ID conflict: {product_id}"
                )

            if existing_sku and existing_sku.id != product_id:
                raise ValueError(
                    f"Product SKU conflict: {sku}"
                )

            if existing and existing.category_id != category_id:
                raise ValueError(
                    f"Product category conflict: {sku}"
                )

            if not existing:

                product = Product(
                    id=product_id,
                    name=name,
                    sku=sku,
                    category_id=category_id,
                    price=Decimal(price),
                    quantity=quantity,
                    reorder_level=10,
                    is_active=True
                )

                db.add(product)

                added_products += 1

        db.flush()

        # Synchronize PostgreSQL ID sequences.
        for table in ["categories", "products"]:

            db.execute(
                text(
                    f"""
                    SELECT setval(
                        pg_get_serial_sequence('{table}', 'id'),
                        COALESCE(
                            (SELECT MAX(id) FROM {table}),
                            1
                        ),
                        true
                    )
                    """
                )
            )

        db.commit()

        print("Database seeded successfully!")
        print("New products added:", added_products)

        print(
            "Total categories:",
            db.query(Category).count()
        )

        print(
            "Total products:",
            db.query(Product).count()
        )

        print(
            "Active products:",
            db.query(Product).filter_by(
                is_active=True
            ).count()
        )

        print("Product and category mappings verified!")
        print("PostgreSQL ID sequences synchronized!")

    except Exception as error:

        db.rollback()

        print("Error:", error)

        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
