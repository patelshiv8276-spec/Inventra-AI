import pytest

from pydantic import ValidationError

from backend.schemas import (
    ProductCreate,
    StockUpdate,
    SaleCreate,
    UserCreate
)


def valid_product_data():

    return {
        "name": "Testing Product",
        "sku": "TEST-999",
        "category_id": 1,
        "price": 25.99,
        "quantity": 50,
        "reorder_level": 10
    }


def test_valid_product():

    product = ProductCreate(
        **valid_product_data()
    )

    assert product.quantity == 50

    assert product.name == "Testing Product"


@pytest.mark.parametrize(
    "field,value",
    [
        ("price", -10),
        ("quantity", -5),
        ("reorder_level", -1),
        ("category_id", 0),
        ("name", ""),
        ("sku", "")
    ]
)
def test_invalid_product(field, value):

    data = valid_product_data()

    data[field] = value

    with pytest.raises(ValidationError):

        ProductCreate(**data)


def test_valid_stock_update():

    stock = StockUpdate(quantity=100)

    assert stock.quantity == 100


def test_negative_stock():

    with pytest.raises(ValidationError):

        StockUpdate(quantity=-10)


def test_zero_stock_allowed():

    stock = StockUpdate(quantity=0)

    assert stock.quantity == 0


def test_valid_sale():

    sale = SaleCreate(
        product_id=1,
        quantity=5
    )

    assert sale.quantity == 5


@pytest.mark.parametrize(
    "quantity",
    [0, -1, -10]
)
def test_invalid_sale_quantity(quantity):

    with pytest.raises(ValidationError):

        SaleCreate(
            product_id=1,
            quantity=quantity
        )


def test_invalid_sale_product():

    with pytest.raises(ValidationError):

        SaleCreate(
            product_id=0,
            quantity=5
        )


def test_valid_user():

    user = UserCreate(
        username="testing_user",
        email="testing@example.com",
        password="ExamplePassword123!"
    )

    assert user.username == "testing_user"


def test_invalid_email():

    with pytest.raises(ValidationError):

        UserCreate(
            username="testing_user",
            email="invalid-email",
            password="ExamplePassword123!"
        )


def test_short_password():

    with pytest.raises(ValidationError):

        UserCreate(
            username="testing_user",
            email="testing@example.com",
            password="123"
        )


def test_invalid_username():

    with pytest.raises(ValidationError):

        UserCreate(
            username="invalid user!",
            email="testing@example.com",
            password="ExamplePassword123!"
        )