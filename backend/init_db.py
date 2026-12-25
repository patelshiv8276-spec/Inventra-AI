from sqlalchemy import text

from backend.database import engine, Base
from backend import models


def initialize_database():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        print("PostgreSQL connection successful!")

        Base.metadata.create_all(bind=engine)

        print("Database tables created successfully!")
        print("Inventra AI database is ready!")

    except Exception as error:
        print("Database initialization failed:")
        print(error)
        raise


if __name__ == "__main__":
    initialize_database()