import { useState } from 'react';
import { useMsal } from '@azure/msal-react';
import { Activity, Shield, BarChart3 } from 'lucide-react';
import { loginRequest } from '../../services/authConfig';
import { Button } from '../common/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../common/Card';

export function LoginPage() {
  const { instance } = useMsal();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await instance.loginPopup(loginRequest);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Activity className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">OTel Trace Inspector</CardTitle>
          <CardDescription>
            Analyze Application Insights traces with LLM-powered diagnostics
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-3 gap-4 text-center text-sm text-muted-foreground">
            <div className="flex flex-col items-center gap-2">
              <Activity className="h-5 w-5" />
              <span>Trace Analysis</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <Shield className="h-5 w-5" />
              <span>OTel Validation</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              <span>Diagnostics</span>
            </div>
          </div>

          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <Button
            className="w-full"
            size="lg"
            onClick={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? 'Signing in...' : 'Sign in with Microsoft'}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Sign in with your Azure AD credentials to access Application Insights data
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
