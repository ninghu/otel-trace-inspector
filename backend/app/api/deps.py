from fastapi import Depends

from ..core import validate_token, TokenData
from ..services import get_app_insights_service, AppInsightsService


async def get_current_user(token_data: TokenData = Depends(validate_token)) -> TokenData:
    """Get the current authenticated user."""
    return token_data


async def get_insights_service(
    user: TokenData = Depends(get_current_user),
) -> AppInsightsService:
    """Get Application Insights service for the current user."""
    return get_app_insights_service()
