
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field, ConfigDict
from pydantic import EmailStr

class CategoryResponse(BaseModel):
    id: int
    name: str

    model_config = ConfigDict(from_attributes=True)


class ProductCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    sku: str = Field(min_length=1, max_length=50)
    category_id: int = Field(gt=0)
    price: Decimal = Field(
        ge=0, max_digits=12, decimal_places=2
    )
    quantity: int = Field(ge=0)
    reorder_level: int = Field(default=10, ge=0)


class ProductResponse(ProductCreate):
    id: int
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StockUpdate(BaseModel):
    quantity: int = Field(ge=0)


class SaleCreate(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0)


class SaleResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    unit_price: Decimal
    total_price: Decimal
    sale_date: datetime

    model_config = ConfigDict(from_attributes=True)


class StatisticsResponse(BaseModel):
    total_products: int
    total_quantity: int
    total_inventory_value: float
    total_revenue: float
    total_sales: int
    low_stock_products: int

class DailyForecastResponse(BaseModel):

    date: str

    predicted_demand: float

    cumulative_demand: float

    projected_stock: float


class ForecastResponse(BaseModel):

    product_id: int

    product_name: str

    sku: str

    model_name: str

    model_version: str

    forecast_days: int

    historical_records: int

    history_end: str

    forecast_start: str

    forecast_end: str

    current_stock: int

    reorder_level: int

    predicted_total_demand: float

    average_daily_demand: float

    recommended_restock: int

    projected_remaining_stock: float

    estimated_stockout_date: str | None

    risk_level: str

    recommendation: str

    is_synthetic: bool

    production_ready: bool

    disclaimer: str

    daily_forecasts: list[DailyForecastResponse]


class UserCreate(BaseModel):

    username: str = Field(
        min_length=3,
        max_length=50,
        pattern=r"^[a-zA-Z0-9_]+$"
    )

    email: EmailStr = Field(
        max_length=255
    )

    password: str = Field(
        min_length=12,
        max_length=128
    )


class UserResponse(BaseModel):

    id: int

    username: str

    email: EmailStr

    role: str

    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )

class TokenResponse(BaseModel):

    access_token: str

    token_type: str = "bearer"


class InventoryTransactionResponse(BaseModel):

    id: int

    product_id: int

    product_name: str

    user_id: int

    username: str

    transaction_type: str

    quantity_change: int

    previous_quantity: int

    new_quantity: int

    notes: str | None

    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


class ActivityLogResponse(BaseModel):

    id: int

    user_id: int

    username: str

    action: str

    entity_type: str | None

    entity_id: int | None

    description: str

    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )

