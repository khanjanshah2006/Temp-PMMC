"""Checks that a login is real. services/people.py decides who may come in."""
import jwt
from fastapi import HTTPException

from app.core import config

ISSUER = f"{config.SUPABASE_URL}/auth/v1"

# Supabase's public keys. They only check logins and cannot create them.
# Kept for a day; a login signed with a new key fetches them again at once.
keys = jwt.PyJWKClient(f"{ISSUER}/.well-known/jwks.json", timeout=5, lifespan=86400)


def google_email(token: str) -> str:
    try:
        claims = jwt.decode(
            token,
            keys.get_signing_key_from_jwt(token).key,
            algorithms=["ES256", "RS256"],
            audience="authenticated",
            issuer=ISSUER,
            leeway=30,
            options={"require": ["exp"]},
        )
    except jwt.PyJWKClientConnectionError:
        raise HTTPException(503, "Can't check logins right now")
    except jwt.PyJWTError:
        raise HTTPException(401, "Log in again")
    if claims.get("app_metadata", {}).get("provider") != "google":
        raise HTTPException(403, "Log in with Google")
    return claims["email"].lower()
