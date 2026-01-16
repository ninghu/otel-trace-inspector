from typing import Optional
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
import httpx
from functools import lru_cache

from .config import get_settings

security = HTTPBearer()


@lru_cache(maxsize=1)
def get_jwks_client():
    """Get Azure AD JWKS for token validation."""
    settings = get_settings()
    jwks_url = f"https://login.microsoftonline.com/{settings.azure_tenant_id}/discovery/v2.0/keys"
    response = httpx.get(jwks_url)
    response.raise_for_status()
    return response.json()


def get_signing_key(token: str) -> dict:
    """Get the signing key for the token."""
    jwks = get_jwks_client()
    unverified_header = jwt.get_unverified_header(token)

    for key in jwks.get("keys", []):
        if key["kid"] == unverified_header.get("kid"):
            return key

    raise HTTPException(status_code=401, detail="Unable to find signing key")


class TokenData:
    def __init__(self, sub: str, name: Optional[str], email: Optional[str], oid: str):
        self.sub = sub
        self.name = name
        self.email = email
        self.oid = oid  # Object ID in Azure AD


async def validate_token(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> TokenData:
    """Validate Azure AD JWT token."""
    settings = get_settings()
    token = credentials.credentials

    try:
        signing_key = get_signing_key(token)

        payload = jwt.decode(
            token,
            signing_key,
            algorithms=["RS256"],
            audience=settings.azure_client_id,
            issuer=f"https://login.microsoftonline.com/{settings.azure_tenant_id}/v2.0",
        )

        return TokenData(
            sub=payload.get("sub", ""),
            name=payload.get("name"),
            email=payload.get("preferred_username") or payload.get("email"),
            oid=payload.get("oid", ""),
        )

    except JWTError as e:
        raise HTTPException(
            status_code=401,
            detail=f"Invalid token: {str(e)}",
        )
