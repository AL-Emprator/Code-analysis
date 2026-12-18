"""Run from /app: uv run --with pytest pytest -q tests/test_local_auth.py"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import app


@pytest.fixture
def client():
    engine = create_engine(
        "sqlite+pysqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override_db():
        db = factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_db
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


VALID = {"email": "alice@example.test", "password": "Secure-Password-12345"}


def test_registration_sets_session_and_me(client):
    response = client.post("/api/auth/register", json=VALID)
    assert response.status_code == 201
    assert "session_id" in client.cookies
    assert "httponly" in response.headers["set-cookie"].lower()
    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert me.json()["user"]["email"] == VALID["email"]


def test_duplicate_registration_returns_conflict(client):
    assert client.post("/api/auth/register", json=VALID).status_code == 201
    assert client.post("/api/auth/register", json=VALID).status_code == 409


def test_wrong_password_is_rejected(client):
    client.post("/api/auth/register", json=VALID)
    client.cookies.clear()
    response = client.post("/api/auth/login", json={**VALID, "password": "Incorrect-password"})
    assert response.status_code == 401
    assert "session_id" not in client.cookies


def test_valid_login_sets_new_session(client):
    client.post("/api/auth/register", json=VALID)
    client.cookies.clear()
    assert client.post("/api/auth/login", json=VALID).status_code == 200
    assert client.get("/api/auth/me").status_code == 200


def test_short_password_is_rejected(client):
    assert client.post("/api/auth/register", json={**VALID, "password": "short"}).status_code == 422


def test_local_account_cannot_list_github_repositories_without_oauth(client):
    client.post("/api/auth/register", json=VALID)
    assert client.get("/api/github/repositories").status_code == 400


def test_registration_rejects_cross_origin(client):
    response = client.post("/api/auth/register", json=VALID, headers={"Origin": "https://evil.example"})
    assert response.status_code == 403
