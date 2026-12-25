
from backend.database import SessionLocal
from backend import crud


def test_database():
    db = SessionLocal()

    try:
        print("\n===== INVENTRA AI =====")

        print("\n--- PRODUCTS ---")

        products = crud.get_products(db)

        for product in products:
            print(
                f"{product.id} | "
                f"{product.name} | "
                f"${product.price:.2f} | "
                f"Stock: {product.quantity}"
            )

        print("\n--- CATEGORIES ---")

        for category in crud.get_categories(db):
            print(category.id, category.name)

        print("\n--- LOW STOCK ALERTS ---")

        for product in crud.get_low_stock(db):
            print(
                f"{product.name}: "
                f"{product.quantity} units remaining"
            )

        print("\n--- INVENTORY STATISTICS ---")

        statistics = crud.get_statistics(db)

        for key, value in statistics.items():
            print(f"{key}: {value}")

        print("\nDatabase read tests completed!")

    except Exception as error:
        db.rollback()
        print("Test failed:", error)
        raise

    finally:
        db.close()


if __name__ == "__main__":
    test_database()
