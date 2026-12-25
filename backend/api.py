import os
from dotenv import load_dotenv
from typing import Literal

from fastapi import FastAPI, Depends, HTTPException
from fastapi import Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from backend.database import get_db
from backend import crud, schemas
from backend.forecast_service import (
    generate_product_forecast,
    get_model_information
)

from backend.schemas import ForecastResponse, ProductResponse
from backend.schemas import InventoryTransactionResponse
from backend.schemas import ActivityLogResponse
from backend.schemas import (
    UserCreate,
    UserResponse
)

from sqlalchemy.exc import IntegrityError
from fastapi.security import OAuth2PasswordRequestForm

from backend.security import create_access_token

from backend.auth import get_current_user
from backend.auth import require_admin, require_staff_or_admin

from backend.schemas import TokenResponse

app = FastAPI(
    title="Inventra AI",
    description="Intelligent Inventory Management API",
    version="1.0.0"
)


load_dotenv()

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.get("/")
def home():
    return {
        "application": "Inventra AI",
        "version": "1.0.0",
        "status": "Running"
    }


# Categories
@app.get(
    "/categories",
    response_model=list[schemas.CategoryResponse],
    dependencies=[Depends(require_staff_or_admin)]
)
def list_categories(db: Session = Depends(get_db)):
    return crud.get_categories(db)


# All products
@app.get(
    "/products",
    response_model=list[schemas.ProductResponse],
    dependencies=[Depends(get_current_user)]
)
def list_products(db: Session = Depends(get_db)):
    return crud.get_products(db)


# Search products
@app.get(
    "/products/search",
    response_model=list[schemas.ProductResponse]
)
def search_products(
    keyword: str,
    db: Session = Depends(get_db)
):
    return crud.search_products(db, keyword)


# Low-stock products
@app.get(
    "/products/low-stock",
    response_model=list[schemas.ProductResponse],
    dependencies=[Depends(require_staff_or_admin)]
)
def low_stock(db: Session = Depends(get_db)):
    return crud.get_low_stock(db)


# Get a single product
@app.get(
    "/products/{product_id}",
    response_model=schemas.ProductResponse
)
def get_product(
    product_id: int,
    db: Session = Depends(get_db)
):
    product = crud.get_product(db, product_id)

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found."
        )

    return product


# Add product
@app.post(
    "/products",
    response_model=ProductResponse,
    status_code=201,
    dependencies=[Depends(require_admin)]
)
def add_product(
    product: schemas.ProductCreate,
    current_user=Depends(require_admin),
    db: Session = Depends(get_db)
):
    try:
        return crud.create_product(
            db,
            user_id=current_user.id,
            **product.model_dump()
        )

    except ValueError as error:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Product conflicts with existing data."
        )


# Update stock
@app.patch(
    "/products/{product_id}/stock",
    response_model=schemas.ProductResponse
)
def update_stock(
    product_id: int,
    stock: schemas.StockUpdate,
    current_user=Depends(require_staff_or_admin),
    db: Session = Depends(get_db)
):
    try:
        return crud.update_stock(
            db,
            product_id,
            stock.quantity,
            user_id=current_user.id
        )

    except ValueError as error:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# Archive product
@app.delete(
    "/products/{product_id}",
    dependencies=[Depends(require_admin)]
)
def delete_product(
    product_id: int,
    current_user=Depends(require_admin),
    db: Session = Depends(get_db)
):
    try:
        crud.delete_product(

            db=db,

            product_id=product_id,

            user_id=current_user.id

        )

        return {
            "message": "Product archived successfully."
        }

    except ValueError as error:
        db.rollback()
        raise HTTPException(
            status_code=404,
            detail=str(error)
        )


# Record sale
@app.post(
    "/sales",
    response_model=schemas.SaleResponse,
    status_code=201
)
def record_sale(
    sale: schemas.SaleCreate,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        return crud.record_sale(
            db,
            sale.product_id,
            sale.quantity,
            current_user.id
        )

    except ValueError as error:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# Sales history
@app.get(
    "/sales",
    response_model=list[schemas.SaleResponse],
    dependencies=[Depends(require_staff_or_admin)]
)
def list_sales(db: Session = Depends(get_db)):
    return crud.get_sales(db)


# Dashboard statistics
@app.get(
    "/statistics",
    response_model=schemas.StatisticsResponse,
    dependencies=[Depends(require_staff_or_admin)]
)
def statistics(db: Session = Depends(get_db)):
    return crud.get_statistics(db)

@app.get(
    "/forecast/model-info",
    dependencies=[Depends(require_staff_or_admin)]
)
def forecast_model_info():

    try:

        return get_model_information()

    except FileNotFoundError as error:

        raise HTTPException(
            status_code=503,
            detail=str(error)
        )


@app.get(
    "/forecast/{product_id}",
    response_model=ForecastResponse,
    dependencies=[Depends(get_current_user)]
)
def forecast_product(
    product_id: int,
    days: int = 30,
    db: Session = Depends(get_db)
):

    product = crud.get_product(
        db,
        product_id
    )

    if product is None:

        raise HTTPException(
            status_code=404,
            detail="Product not found."
        )

    try:

        return generate_product_forecast(
            product=product,
            forecast_days=days
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except FileNotFoundError as error:

        raise HTTPException(
            status_code=503,
            detail=str(error)
        )

@app.post(
    "/auth/register",
    response_model=UserResponse,
    status_code=201
)
def register_user(
    user: UserCreate,
    db: Session = Depends(get_db)
):

    if os.getenv(
        "ALLOW_PUBLIC_REGISTRATION",
        "false"
    ).lower() != "true":

        raise HTTPException(
            status_code=403,
            detail="Public registration is disabled. Contact your administrator."
        )

    try:

        return crud.create_user(
            db=db,
            username=user.username,
            email=user.email,
            password=user.password
        )

    except ValueError as error:

        db.rollback()

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Username or email already exists."
        )

@app.post(
    "/auth/login",
    response_model=TokenResponse
)
def login_user(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):

    user = crud.authenticate_user(

        db=db,

        username=form_data.username,

        password=form_data.password
    )

    if user is None:

        raise HTTPException(

            status_code=401,

            detail="Incorrect username or password.",

            headers={
                "WWW-Authenticate": "Bearer"
            }
        )

    access_token = create_access_token(
        user_id=user.id
    )

    try:

        crud.create_activity_log(

            db=db,

            user_id=user.id,

            action="LOGIN",

            description="User signed in successfully.",

            entity_type="USER",

            entity_id=user.id

        )

        db.commit()

    except Exception:

        db.rollback()

        raise

    return {

        "access_token": access_token,

        "token_type": "bearer"
    }


@app.get(
    "/auth/me",
    response_model=UserResponse
)
def get_user_profile(
    current_user=Depends(get_current_user)
):

    return current_user


@app.get(
    "/users",
    response_model=list[UserResponse],
    dependencies=[Depends(require_admin)]
)
def list_users(
    db: Session = Depends(get_db)
):

    return crud.get_users(db)


@app.post(
    "/users",
    response_model=UserResponse,
    status_code=201,
    dependencies=[Depends(require_admin)]
)
def create_staff_account(
    user: UserCreate,
    current_user=Depends(require_admin),
    db: Session = Depends(get_db)
):

    try:

        return crud.create_user(

            db=db,

            username=user.username,

            email=user.email,

            password=user.password,

            created_by_user_id=current_user.id

        )

    except ValueError as error:

        db.rollback()

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Username or email already exists."
        )


@app.get(
    "/transactions",
    response_model=list[InventoryTransactionResponse],
    dependencies=[Depends(require_admin)]
)
def list_inventory_transactions(

    product_id: int | None = Query(
        default=None,
        gt=0
    ),

    transaction_type: Literal[
        "INITIAL",
        "RESTOCK",
        "ADJUSTMENT",
        "SALE"
    ] | None = None,

    limit: int = Query(
        default=100,
        ge=1,
        le=500
    ),

    offset: int = Query(
        default=0,
        ge=0
    ),

    db: Session = Depends(get_db)

):

    return crud.get_inventory_transactions(

        db=db,

        product_id=product_id,

        transaction_type=transaction_type,

        limit=limit,

        offset=offset

    )


@app.get(
    "/activity-logs",
    response_model=list[ActivityLogResponse],
    dependencies=[Depends(require_admin)]
)
def list_activity_logs(

    action: Literal[
        "LOGIN",
        "CREATE_PRODUCT",
        "ARCHIVE_PRODUCT",
        "UPDATE_STOCK",
        "RECORD_SALE",
        "CREATE_USER"
    ] | None = None,

    user_id: int | None = Query(
        default=None,
        gt=0
    ),

    limit: int = Query(
        default=100,
        ge=1,
        le=500
    ),

    offset: int = Query(
        default=0,
        ge=0
    ),

    db: Session = Depends(get_db)

):

    return crud.get_activity_logs(

        db=db,

        action=action,

        user_id=user_id,

        limit=limit,

        offset=offset

    )
