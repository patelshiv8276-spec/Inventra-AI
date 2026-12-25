
import jwt

from fastapi import (
    Depends,
    HTTPException,
    status
)

from fastapi.security import OAuth2PasswordBearer

from sqlalchemy.orm import Session

from backend.database import get_db

from backend import crud

from backend.security import decode_access_token


oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/auth/login"
)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):

    credentials_exception = HTTPException(

        status_code=status.HTTP_401_UNAUTHORIZED,

        detail="Invalid or expired access token.",

        headers={
            "WWW-Authenticate": "Bearer"
        }
    )

    try:

        user_id = decode_access_token(token)

    except jwt.InvalidTokenError:

        raise credentials_exception

    user = crud.get_user_by_id(
        db,
        user_id
    )

    if user is None:

        raise credentials_exception

    return user

def require_roles(*allowed_roles):

    def role_checker(
        current_user=Depends(get_current_user)
    ):

        if current_user.role not in allowed_roles:

            raise HTTPException(
                status_code=403,
                detail="You do not have permission to perform this action."
            )

        return current_user

    return role_checker


require_admin = require_roles("admin")

require_staff_or_admin = require_roles(
    "staff",
    "admin"
)
