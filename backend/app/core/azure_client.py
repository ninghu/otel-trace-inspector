from typing import Optional
from azure.identity import ClientSecretCredential, DefaultAzureCredential
from azure.monitor.query import LogsQueryClient
from azure.mgmt.resource import ResourceManagementClient

from .config import get_settings


class AzureClient:
    _instance: Optional["AzureClient"] = None
    _credential = None
    _logs_client: Optional[LogsQueryClient] = None
    _resource_client: Optional[ResourceManagementClient] = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def _get_credential(self):
        if self._credential is None:
            settings = get_settings()
            if settings.azure_client_secret:
                self._credential = ClientSecretCredential(
                    tenant_id=settings.azure_tenant_id,
                    client_id=settings.azure_client_id,
                    client_secret=settings.azure_client_secret,
                )
            else:
                self._credential = DefaultAzureCredential()
        return self._credential

    def get_logs_client(self) -> LogsQueryClient:
        if self._logs_client is None:
            self._logs_client = LogsQueryClient(self._get_credential())
        return self._logs_client

    def get_resource_client(self, subscription_id: str) -> ResourceManagementClient:
        return ResourceManagementClient(self._get_credential(), subscription_id)


def get_azure_client() -> AzureClient:
    return AzureClient()
