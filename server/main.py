from __future__ import annotations

import hashlib
import logging
import os
import re
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from uuid import UUID, uuid4

import psycopg
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from psycopg.types.json import Jsonb
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

logger = logging.getLogger(__name__)
SESSION_COOKIE = "ft_session"
SESSION_DAYS = 30
SESSION_SECONDS = SESSION_DAYS * 24 * 60 * 60
MAX_BODY_BYTES = 2 * 1024 * 1024
EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
PASSWORD_HASHER = PasswordHasher()
limiter = Limiter(key_func=get_remote_address)

app = FastAPI(title="Finance Tracker API")
app.state.limiter = limiter


def database_connection() -> psycopg.Connection:
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        raise HTTPException(
            status_code=503,
            detail="Database is not configured. Set DATABASE_URL and run the Alembic migration.",
        )
    return psycopg.connect(database_url)


def _string_field(body: dict[str, object], name: str) -> str:
    value = body.get(name)
    return value if isinstance(value, str) else ""


def _to_auth_user(row: tuple[Any, ...]) -> dict[str, str]:
    return {
        "id": str(row[0]),
        "firstName": str(row[1]),
        "lastName": str(row[2]),
        "email": str(row[3]),
    }


def _session_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _create_session(connection: psycopg.Connection, user_id: UUID) -> str:
    token = secrets.token_urlsafe(32)
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=SESSION_SECONDS)
    connection.execute(
        """
        INSERT INTO user_sessions (id, user_id, token_hash, expires_at)
        VALUES (%s, %s, %s, %s)
        """,
        (uuid4(), user_id, _session_hash(token), expires_at),
    )
    return token


def _set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=SESSION_COOKIE,
        value=token,
        max_age=SESSION_SECONDS,
        path="/",
        httponly=True,
        secure=os.environ.get("NODE_ENV") == "production",
        samesite="lax",
    )


def _clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        key=SESSION_COOKIE,
        path="/",
        httponly=True,
        secure=os.environ.get("NODE_ENV") == "production",
        samesite="lax",
    )


def _get_current_user(request: Request) -> tuple[Any, ...] | None:
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        return None

    with database_connection() as connection:
        row = connection.execute(
            """
            SELECT users.id, users.first_name, users.last_name, users.email
            FROM user_sessions
            JOIN users ON users.id = user_sessions.user_id
            WHERE user_sessions.token_hash = %s
              AND user_sessions.expires_at > now()
            """,
            (_session_hash(token),),
        ).fetchone()
    return row


@app.middleware("http")
async def api_middleware(request: Request, call_next: Any) -> Response:
    content_length = request.headers.get("content-length")
    if content_length:
        try:
            if int(content_length) > MAX_BODY_BYTES:
                return JSONResponse(
                    status_code=413,
                    content={"error": "Request is too large."},
                )
        except ValueError:
            pass

    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(HTTPException)
async def http_error_handler(_request: Request, error: HTTPException) -> JSONResponse:
    return JSONResponse(
        status_code=error.status_code,
        content={"error": error.detail},
        headers=error.headers,
    )


@app.exception_handler(RateLimitExceeded)
async def rate_limit_error_handler(
    _request: Request,
    _error: Exception,
) -> JSONResponse:
    return JSONResponse(
        status_code=429,
        content={"error": "Too many attempts. Please wait a few minutes and try again."},
    )


app.add_exception_handler(RateLimitExceeded, rate_limit_error_handler)


@app.exception_handler(Exception)
async def unexpected_error_handler(_request: Request, error: Exception) -> JSONResponse:
    logger.error(
        "API request failed",
        exc_info=(type(error), error, error.__traceback__),
    )
    return JSONResponse(
        status_code=500,
        content={"error": "The request could not be completed."},
    )


@app.post("/api/auth/signup", status_code=201)
@limiter.limit("10/15 minutes")
def signup(
    request: Request,
    response: Response,
    body: dict[str, object],
) -> dict[str, dict[str, str]]:
    first_name = _string_field(body, "firstName").strip()
    last_name = _string_field(body, "lastName").strip()
    email = _string_field(body, "email").strip().lower()
    password = _string_field(body, "password")

    if not first_name or len(first_name) > 80 or not last_name or len(last_name) > 80:
        raise HTTPException(
            status_code=400,
            detail="Enter a first and last name, each no longer than 80 characters.",
        )
    if len(email) > 254 or not EMAIL_PATTERN.fullmatch(email):
        raise HTTPException(status_code=400, detail="Enter a valid email address.")
    if len(password) < 10 or len(password) > 128:
        raise HTTPException(
            status_code=400,
            detail="Use a password between 10 and 128 characters.",
        )

    password_hash = PASSWORD_HASHER.hash(password)
    try:
        with database_connection() as connection:
            user = connection.execute(
                """
                INSERT INTO users (id, first_name, last_name, email, password_hash)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id, first_name, last_name, email
                """,
                (uuid4(), first_name, last_name, email, password_hash),
            ).fetchone()
            if user is None:
                raise RuntimeError("Signup did not return the inserted user.")
            token = _create_session(connection, user[0])
    except psycopg.errors.UniqueViolation as error:
        raise HTTPException(
            status_code=409,
            detail="An account with that email already exists.",
        ) from error

    _set_session_cookie(response, token)
    return {"user": _to_auth_user(user)}


@app.post("/api/auth/login")
@limiter.limit("10/15 minutes")
def login(
    request: Request,
    response: Response,
    body: dict[str, object],
) -> dict[str, dict[str, str]]:
    email = _string_field(body, "email").strip().lower()
    password = _string_field(body, "password")
    if not email or not password:
        raise HTTPException(status_code=400, detail="Enter your email and password.")

    with database_connection() as connection:
        user = connection.execute(
            """
            SELECT id, first_name, last_name, email, password_hash
            FROM users
            WHERE email = %s
            """,
            (email,),
        ).fetchone()

    is_valid_password = False
    if user:
        try:
            is_valid_password = PASSWORD_HASHER.verify(user[4], password)
        except (VerificationError, ValueError):
            is_valid_password = False
    if not user or not is_valid_password:
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")

    with database_connection() as connection:
        connection.execute("DELETE FROM user_sessions WHERE expires_at <= now()")
        token = _create_session(connection, user[0])

    _set_session_cookie(response, token)
    return {"user": _to_auth_user(user)}


@app.get("/api/auth/me")
def current_user(request: Request) -> dict[str, dict[str, str]]:
    user = _get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="You are not signed in.")
    return {"user": _to_auth_user(user)}


@app.post("/api/auth/logout", status_code=204)
def logout(request: Request, response: Response) -> Response:
    token = request.cookies.get(SESSION_COOKIE)
    _clear_session_cookie(response)
    if token:
        with database_connection() as connection:
            connection.execute(
                "DELETE FROM user_sessions WHERE token_hash = %s",
                (_session_hash(token),),
            )
    response.status_code = 204
    return response


@app.get("/api/finance-data")
def get_finance_data(request: Request) -> dict[str, object | None]:
    user = _get_current_user(request)
    if not user:
        raise HTTPException(
            status_code=401,
            detail="Your session has expired. Please sign in again.",
        )

    with database_connection() as connection:
        row = connection.execute(
            "SELECT data FROM user_finance_data WHERE user_id = %s",
            (user[0],),
        ).fetchone()
    return {"data": row[0] if row else None}


@app.put("/api/finance-data", status_code=204)
def put_finance_data(request: Request, body: dict[str, object]) -> Response:
    user = _get_current_user(request)
    if not user:
        raise HTTPException(
            status_code=401,
            detail="Your session has expired. Please sign in again.",
        )

    data = body.get("data")
    if not isinstance(data, dict):
        raise HTTPException(status_code=400, detail="Finance data must be a JSON object.")

    with database_connection() as connection:
        connection.execute(
            """
            INSERT INTO user_finance_data (user_id, data, updated_at)
            VALUES (%s, %s, now())
            ON CONFLICT (user_id)
            DO UPDATE SET data = EXCLUDED.data, updated_at = now()
            """,
            (user[0], Jsonb(data)),
        )
    return Response(status_code=204)
