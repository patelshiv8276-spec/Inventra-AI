import pytest

from fastapi.testclient import TestClient

from backend.api import app

from backend.security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token
)

from jwt.exceptions import InvalidTokenError


client = TestClient(app)


def test_health_endpoint():

    response = client.get("/")

    assert response.status_code == 200


def test_password_hashing():

    password = "ExampleTestingPassword123!"

    hashed = hash_password(password)

    assert hashed != password

    assert verify_password(password, hashed)


def test_incorrect_password():

    hashed = hash_password("ExampleTestingPassword123!")

    assert not verify_password(
        "IncorrectPassword123!",
        hashed
    )


def test_password_hashes_are_unique():

    password = "ExampleTestingPassword123!"

    first_hash = hash_password(password)

    second_hash = hash_password(password)

    assert first_hash != second_hash


def test_valid_access_token():

    token = create_access_token(user_id=1)

    user_id = decode_access_token(token)

    assert user_id == 1


def test_invalid_access_token():

    with pytest.raises(InvalidTokenError):

        decode_access_token("invalid-token")


@pytest.mark.parametrize(
    "endpoint",
    [
        "/products",
        "/categories",
        "/sales",
        "/statistics",
        "/products/low-stock",
        "/forecast/model-info",
        "/transactions",
        "/activity-logs",
        "/users",
        "/auth/me"
    ]
)
def test_unauthenticated_access(endpoint):

    response = client.get(endpoint)

    assert response.status_code == 401


def test_invalid_token_access():

    response = client.get(
        "/products",
        headers={
            "Authorization": "Bearer invalid-token"
        }
    )

    assert response.status_code == 401