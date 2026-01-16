import { ReactNode, useEffect } from 'react';
import {
  MsalProvider,
  AuthenticatedTemplate,
  UnauthenticatedTemplate,
  useMsal,
} from '@azure/msal-react';
import { PublicClientApplication, EventType, EventMessage, AuthenticationResult } from '@azure/msal-browser';
import { msalConfig } from '../../services/authConfig';
import { apiClient } from '../../services/api';
import { LoginPage } from './LoginPage';

// Initialize MSAL instance
export const msalInstance = new PublicClientApplication(msalConfig);

// Set active account on load
const accounts = msalInstance.getAllAccounts();
if (accounts.length > 0) {
  msalInstance.setActiveAccount(accounts[0]);
}

// Handle redirect callback
msalInstance.addEventCallback((event: EventMessage) => {
  if (event.eventType === EventType.LOGIN_SUCCESS && event.payload) {
    const payload = event.payload as AuthenticationResult;
    msalInstance.setActiveAccount(payload.account);
  }
});

// Set MSAL instance in API client
apiClient.setMsalInstance(msalInstance);

interface AuthProviderProps {
  children: ReactNode;
}

function AuthContent({ children }: { children: ReactNode }) {
  const { instance } = useMsal();

  useEffect(() => {
    apiClient.setMsalInstance(instance);
  }, [instance]);

  return (
    <>
      <AuthenticatedTemplate>{children}</AuthenticatedTemplate>
      <UnauthenticatedTemplate>
        <LoginPage />
      </UnauthenticatedTemplate>
    </>
  );
}

export function AuthProvider({ children }: AuthProviderProps) {
  return (
    <MsalProvider instance={msalInstance}>
      <AuthContent>{children}</AuthContent>
    </MsalProvider>
  );
}
