"""PBKDF2-HMAC-SHA256 with a random per-user salt.

For production, migrate to a vetted Argon2id library, add rate limiting,
account recovery and email verification.
"""
import base64
import hashlib
import hmac
import secrets

ITERATIONS = 600_000
ALGORITHM = "pbkdf2_sha256"


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, ITERATIONS)
    return "$".join([
        ALGORITHM,
        str(ITERATIONS),
        base64.b64encode(salt).decode("ascii"),
        base64.b64encode(digest).decode("ascii"),
    ])


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algo, iterations_text, salt_text, digest_text = stored_hash.split("$")
        if algo != ALGORITHM:
            return False
        iterations = int(iterations_text)
        if not (1 <= iterations <= 2_000_000):
            return False
        salt = base64.b64decode(salt_text, validate=True)
        expected = base64.b64decode(digest_text, validate=True)
        if len(salt) != 16 or len(expected) != 32:
            return False
        digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
        return hmac.compare_digest(digest, expected)
    except (ValueError, TypeError):
        return False
