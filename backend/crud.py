
from decimal import Decimal

from sqlalchemy import func
from backend.models import Product, Category, Sale
from sqlalchemy import func
from backend.models import User
from backend.models import InventoryTransaction
from backend.models import ActivityLog
from backend.security import hash_password
from backend.security import verify_password

# Get all active products
def get_products(db):
    return (
        db.query(Product)
        .filter(Product.is_active == True)
        .order_by(Product.id)
        .all()
    )


# Get a single product
def get_product(db, product_id):
    return db.query(Product).filter_by(
        id=product_id,
        is_active=True
    ).first()


# Get all categories
def get_categories(db):
    return db.query(Category).order_by(Category.name).all()


# Add a product
def create_product(
    db, name, sku, category_id,
    price, quantity, user_id,
    reorder_level=10
):
    name = name.strip()
    sku = sku.strip()

    if not name or not sku:
        raise ValueError("Name and SKU are required.")

    if price < 0 or quantity < 0 or reorder_level < 0:
        raise ValueError("Values cannot be negative.")

    if db.query(Product).filter_by(sku=sku).first():
        raise ValueError("SKU already exists.")

    if not db.get(Category, category_id):
        raise ValueError("Category not found.")

    product = Product(
        name=name,
        sku=sku,
        category_id=category_id,
        price=Decimal(str(price)),
        quantity=quantity,
        reorder_level=reorder_level
    )

    try:

        db.add(product)

        db.flush()

        create_inventory_transaction(

            db=db,

            product_id=product.id,

            user_id=user_id,

            transaction_type="INITIAL",

            previous_quantity=0,

            new_quantity=product.quantity,

            notes="Initial product inventory"
        )

        create_activity_log(

            db=db,

            user_id=user_id,

            action="CREATE_PRODUCT",

            description=f"Created product #{product.id}.",

            entity_type="PRODUCT",

            entity_id=product.id

        )

        db.commit()

        db.refresh(product)

    except Exception:

        db.rollback()

        raise

    return product


# Search products
def search_products(db, keyword):
    return db.query(Product).filter(
        Product.is_active == True,
        Product.name.ilike(f"%{keyword}%")
    ).all()


# Update stock
def update_stock(
    db,
    product_id,
    quantity,
    user_id
):

    if quantity < 0:

        raise ValueError(
            "Stock quantity cannot be negative."
        )

    product = db.query(Product).filter(

        Product.id == product_id,

        Product.is_active == True

    ).with_for_update().first()


    if product is None:

        raise ValueError("Product not found.")


    previous_quantity = product.quantity


    if quantity == previous_quantity:

        return product


    transaction_type = (

        "RESTOCK"

        if quantity > previous_quantity

        else "ADJUSTMENT"

    )


    try:

        product.quantity = quantity

        create_inventory_transaction(

            db=db,

            product_id=product.id,

            user_id=user_id,

            transaction_type=transaction_type,

            previous_quantity=previous_quantity,

            new_quantity=quantity,

            notes="Manual inventory update"
        )

        create_activity_log(

            db=db,

            user_id=user_id,

            action="UPDATE_STOCK",

            description=(
                f"Updated product #{product.id} stock "
                f"from {previous_quantity} to {quantity}."
            ),

            entity_type="PRODUCT",

            entity_id=product.id

        )

        db.commit()

        db.refresh(product)

        return product

    except Exception:

        db.rollback()

        raise


# Archive a product
def delete_product(
    db,
    product_id,
    user_id
):

    product = db.query(Product).filter(

        Product.id == product_id,

        Product.is_active == True

    ).with_for_update().first()


    if product is None:

        raise ValueError("Product not found.")


    try:

        product.is_active = False


        create_activity_log(

            db=db,

            user_id=user_id,

            action="ARCHIVE_PRODUCT",

            description=(
                f"Archived product #{product.id}."
            ),

            entity_type="PRODUCT",

            entity_id=product.id

        )


        db.commit()

        return product

    except Exception:

        db.rollback()

        raise


# Record a sale
def record_sale(
    db,
    product_id,
    quantity,
    user_id
):

    if quantity <= 0:

        raise ValueError(
            "Sale quantity must be positive."
        )


    product = db.query(Product).filter(

        Product.id == product_id,

        Product.is_active == True

    ).with_for_update().first()


    if product is None:

        raise ValueError("Product not found.")


    if product.quantity < quantity:

        raise ValueError("Insufficient stock.")


    previous_quantity = product.quantity


    try:

        unit_price = product.price

        total_price = unit_price * quantity


        sale = Sale(

            product_id=product.id,

            quantity=quantity,

            unit_price=unit_price,

            total_price=total_price

        )

        db.add(sale)

        db.flush()


        product.quantity -= quantity


        create_inventory_transaction(

            db=db,

            product_id=product.id,

            user_id=user_id,

            transaction_type="SALE",

            previous_quantity=previous_quantity,

            new_quantity=product.quantity,

            notes=f"Sale #{sale.id}"
        )

        create_activity_log(

            db=db,

            user_id=user_id,

            action="RECORD_SALE",

            description=(
                f"Recorded sale #{sale.id}: "
                f"{quantity} units of product #{product.id}."
            ),

            entity_type="SALE",

            entity_id=sale.id

        )

        db.commit()

        db.refresh(sale)

        return sale


    except Exception:

        db.rollback()

        raise


# Get sales history
def get_sales(db):
    return db.query(Sale).order_by(
        Sale.sale_date.desc()
    ).all()


# Get low-stock products
def get_low_stock(db):
    return db.query(Product).filter(
        Product.is_active == True,
        Product.quantity <= Product.reorder_level
    ).all()


# Calculate dashboard statistics
def get_statistics(db):
    active_products = db.query(Product).filter(
        Product.is_active == True
    )

    total_products = active_products.count()

    total_quantity = active_products.with_entities(
        func.sum(Product.quantity)
    ).scalar() or 0

    total_value = active_products.with_entities(
        func.sum(Product.price * Product.quantity)
    ).scalar() or 0

    total_revenue = db.query(
        func.sum(Sale.total_price)
    ).scalar() or 0

    total_sales = db.query(Sale).count()

    return {
        "total_products": total_products,
        "total_quantity": total_quantity,
        "total_inventory_value": float(total_value),
        "total_revenue": float(total_revenue),
        "total_sales": total_sales,
        "low_stock_products": len(get_low_stock(db))
    }

def get_user_by_username(db, username):

    return db.query(User).filter(
        func.lower(User.username)
        == username.lower()
    ).first()


def get_user_by_email(db, email):

    return db.query(User).filter(
        func.lower(User.email)
        == email.lower()
    ).first()


def get_user_by_id(db, user_id):

    return db.query(User).filter(
        User.id == user_id
    ).first()


def create_user(
    db,
    username,
    email,
    password,
    created_by_user_id=None
):

    username = username.strip().lower()

    email = str(email).strip().lower()

    if get_user_by_username(db, username):

        raise ValueError(
            "Username is already registered."
        )

    if get_user_by_email(db, email):

        raise ValueError(
            "Email is already registered."
        )

    user = User(

        username=username,

        email=email,

        password_hash=hash_password(password),

        role="staff"
    )

    try:

        db.add(user)

        db.flush()


        if created_by_user_id is not None:

            create_activity_log(

                db=db,

                user_id=created_by_user_id,

                action="CREATE_USER",

                description=(
                    f"Created staff account #{user.id}."
                ),

                entity_type="USER",

                entity_id=user.id

            )


        db.commit()

        db.refresh(user)

    except Exception:

        db.rollback()

        raise

    return user

# Used to reduce timing differences when
# an account does not exist.

DUMMY_PASSWORD_HASH = hash_password(
    "InventraDummyPasswordNotForLogin"
)


def authenticate_user(
    db,
    username,
    password
):

    user = get_user_by_username(
        db,
        username.strip().lower()
    )

    if user is None:

        verify_password(
            password,
            DUMMY_PASSWORD_HASH
        )

        return None

    if not verify_password(
        password,
        user.password_hash
    ):

        return None

    return user


def get_users(db):

    return db.query(User).order_by(
        User.id
    ).all()


def create_inventory_transaction(
    db,
    product_id,
    user_id,
    transaction_type,
    previous_quantity,
    new_quantity,
    notes=None
):

    transaction = InventoryTransaction(

        product_id=product_id,

        user_id=user_id,

        transaction_type=transaction_type,

        quantity_change=(
            new_quantity - previous_quantity
        ),

        previous_quantity=previous_quantity,

        new_quantity=new_quantity,

        notes=notes
    )

    db.add(transaction)

    return transaction


def get_inventory_transactions(
    db,
    product_id=None,
    transaction_type=None,
    limit=100,
    offset=0
):

    query = db.query(

        InventoryTransaction,

        Product.name.label("product_name"),

        User.username.label("username")

    ).join(

        Product,

        InventoryTransaction.product_id == Product.id

    ).join(

        User,

        InventoryTransaction.user_id == User.id

    )

    if product_id is not None:

        query = query.filter(
            InventoryTransaction.product_id == product_id
        )

    if transaction_type:

        query = query.filter(
            InventoryTransaction.transaction_type
            == transaction_type
        )

    rows = query.order_by(

        InventoryTransaction.created_at.desc(),

        InventoryTransaction.id.desc()

    ).offset(offset).limit(limit).all()


    return [

        {
            "id": transaction.id,

            "product_id": transaction.product_id,

            "product_name": product_name,

            "user_id": transaction.user_id,

            "username": username,

            "transaction_type":
                transaction.transaction_type,

            "quantity_change":
                transaction.quantity_change,

            "previous_quantity":
                transaction.previous_quantity,

            "new_quantity":
                transaction.new_quantity,

            "notes": transaction.notes,

            "created_at": transaction.created_at
        }

        for transaction, product_name, username in rows

    ]


def create_activity_log(
    db,
    user_id,
    action,
    description,
    entity_type=None,
    entity_id=None
):

    activity = ActivityLog(

        user_id=user_id,

        action=action,

        entity_type=entity_type,

        entity_id=entity_id,

        description=description

    )

    db.add(activity)

    return activity


def get_activity_logs(
    db,
    action=None,
    user_id=None,
    limit=100,
    offset=0
):

    query = db.query(

        ActivityLog,

        User.username.label("username")

    ).join(

        User,

        ActivityLog.user_id == User.id

    )


    if action:

        query = query.filter(
            ActivityLog.action == action
        )


    if user_id is not None:

        query = query.filter(
            ActivityLog.user_id == user_id
        )


    rows = query.order_by(

        ActivityLog.created_at.desc(),

        ActivityLog.id.desc()

    ).offset(offset).limit(limit).all()


    return [

        {
            "id": activity.id,

            "user_id": activity.user_id,

            "username": username,

            "action": activity.action,

            "entity_type": activity.entity_type,

            "entity_id": activity.entity_id,

            "description": activity.description,

            "created_at": activity.created_at
        }

        for activity, username in rows

    ]
