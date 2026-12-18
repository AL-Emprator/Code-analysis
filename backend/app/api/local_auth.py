"""Email/password authentication in addition to the existing GitHub OAuth routes.

Requires LocalCredential to be imported before Base.metadata.create_all().
"""
import secrets
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.models.local_credential import LocalCredential
from app.models.user import User
from app.services.password_service import hash_password, verify_password
from app.services.session_service import create_user_session

router = APIRouter(prefix="/api/auth", tags=["auth"])


class Credentials(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=1, max_length=1024)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        email = value.strip().lower()
        # Lightweight validation; production should additionally verify email ownership.
        if email.count("@") != 1:
            raise ValueError("Ungültige E-Mail-Adresse.")
        local, domain = email.split("@", 1)
        if not local or "." not in domain or domain.startswith(".") or domain.endswith("."):
            raise ValueError("Ungültige E-Mail-Adresse.")
        return email


def check_origin(request: Request) -> None:
    """Reject explicit cross-site POST requests using an Origin header."""
    origin = request.headers.get("origin")
    allowed = settings.frontend_url.rstrip("/")
    if origin and origin.rstrip("/") != allowed:
        raise HTTPException(status_code=403, detail="Ungültiger Request-Ursprung.")


def set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key="session_id",
        value=token,
        httponly=True,
        secure=settings.frontend_url.startswith("https://"),
        samesite="lax",
        max_age=7 * 24 * 60 * 60,
        path="/",
    )


def user_response(user: User) -> dict:
    return {
        "authenticated": True,
        "user": {
            "id": user.id,
            "email": user.email,
            "githubLogin": user.github_login,
            "name": user.name,
            "avatarUrl": user.avatar_url,
        },
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_user(
    payload: Credentials,
    response: Response,
    request: Request,
    database: Session = Depends(get_db),
):
    check_origin(request)
    if len(payload.password) < 12:
        raise HTTPException(status_code=422, detail="Passwort muss mindestens 12 Zeichen haben.")
    if len(payload.password.encode("utf-8")) > 1024:
        raise HTTPException(status_code=422, detail="Passwort ist zu lang.")

    if database.scalar(select(User.id).where(User.email == payload.email)) is not None:
        raise HTTPException(status_code=409, detail="E-Mail-Adresse ist bereits registriert.")

    # User's existing schema requires GitHub ID/login. Use reserved, non-GitHub
    # identifiers for local accounts; this avoids altering legacy SQLite columns.
    uid = uuid4().hex
    user = User(
        github_id=f"local:{uid}",
        github_login=f"local_{uid[:16]}",
        email=payload.email,
        github_access_token=None,
    )
    credential = LocalCredential(user=user, password_hash=hash_password(payload.password))
    try:
        database.add(user)
        database.add(credential)
        database.commit()
        database.refresh(user)
    except IntegrityError:
        database.rollback()
        raise HTTPException(status_code=409, detail="E-Mail-Adresse ist bereits registriert.")

    token, _ = create_user_session(database=database, user_id=user.id)
    set_session_cookie(response, token)
    return user_response(user)


@router.post("/login")
def login_user(
    payload: Credentials,
    response: Response,
    request: Request,
    database: Session = Depends(get_db),
):
    check_origin(request)
    user = database.scalar(select(User).where(User.email == payload.email))
    credential = (
        database.get(LocalCredential, user.id) if user is not None else None
    )
    if credential is None or not verify_password(payload.password, credential.password_hash):
        raise HTTPException(status_code=401, detail="E-Mail oder Passwort ist falsch.")

    token, _ = create_user_session(database=database, user_id=user.id)
    set_session_cookie(response, token)
    return user_response(user)
