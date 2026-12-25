
from getpass import getpass

from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError

from backend.database import SessionLocal
from backend.models import User
from backend.security import hash_password
from backend.schemas import UserCreate
from backend import crud


def create_admin():

    db = SessionLocal()

    try:

        print("=" * 45)
        print("Inventra AI - Create Administrator")
        print("=" * 45)

        username = input("Username: ").strip().lower()
        email = input("Email: ").strip().lower()

        password = getpass("Password: ")
        confirm_password = getpass("Confirm password: ")

        if password != confirm_password:

            print("Passwords do not match.")
            return

        try:

            data = UserCreate(
                username=username,
                email=email,
                password=password
            )

        except ValidationError:

            print("Invalid username, email or password.")
            print("Password must contain at least 12 characters.")
            return

        if crud.get_user_by_username(db, data.username):

            print("Username already exists.")
            return

        if crud.get_user_by_email(db, str(data.email)):

            print("Email already exists.")
            return

        admin = User(
            username=data.username,
            email=str(data.email),
            password_hash=hash_password(data.password),
            role="admin"
        )

        db.add(admin)
        db.commit()
        db.refresh(admin)

        print("\nAdministrator created successfully!")
        print(f"User ID: {admin.id}")
        print(f"Username: {admin.username}")
        print(f"Role: {admin.role}")

    except IntegrityError:

        db.rollback()
        print("Username or email already exists.")

    except Exception as error:

        db.rollback()
        print(f"Creation failed: {type(error).__name__}")

    finally:

        db.close()


if __name__ == "__main__":

    create_admin()
