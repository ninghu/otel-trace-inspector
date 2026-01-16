from typing import List
from fastapi import APIRouter, Depends, HTTPException

from ..deps import get_insights_service, get_current_user
from ...core import TokenData
from ...services import AppInsightsService
from ...models import AppInsightsInstance

router = APIRouter(prefix="/insights", tags=["insights"])


@router.get("/instances", response_model=List[AppInsightsInstance])
async def list_instances(
    user: TokenData = Depends(get_current_user),
    service: AppInsightsService = Depends(get_insights_service),
):
    """List all Application Insights instances the user has access to."""
    # In a production app, you would get the user's subscriptions from Azure
    # For now, we'll use a placeholder
    # This would typically use Azure Resource Graph to query across all subscriptions
    try:
        # Placeholder - in production, get subscription IDs from user's Azure AD token
        subscription_ids = []  # Would be populated from Azure
        instances = await service.list_instances(subscription_ids)
        return instances
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{instance_id}/connect")
async def connect_to_instance(
    instance_id: str,
    user: TokenData = Depends(get_current_user),
    service: AppInsightsService = Depends(get_insights_service),
):
    """Connect to an Application Insights instance."""
    try:
        # In production, fetch instance details and workspace ID from Azure
        # For now, we'll just store the instance ID
        instance = AppInsightsInstance(
            id=instance_id,
            name="Connected Instance",
            resourceGroup="",
            subscriptionId="",
        )
        # The workspace_id would be fetched from the App Insights resource
        workspace_id = ""  # Placeholder
        service.set_instance(instance, workspace_id)
        return {"connected": True, "instance_id": instance_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
