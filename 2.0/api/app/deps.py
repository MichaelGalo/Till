from fastapi import Header, HTTPException, status
from app.config import settings


async def get_current_user(x_api_key: str | None = Header(default=None)) -> str:
    """Auth stub: resolves to the default personal user.

    When real auth is added, replace this with JWT verification and
    return the actual user_id from the token claims.
    """
    if x_api_key is not None and x_api_key != settings.api_key:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid API key")
    return settings.default_user_id
