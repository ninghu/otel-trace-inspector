import { useState } from 'react';
import {
  BarChart3,
  Activity,
  AlertTriangle,
  TrendingUp,
  Play,
  Loader2,
} from 'lucide-react';
import { useAppInsightsInstances, useConnectToInstance } from '../../hooks/useAppInsights';
import { useDiagnosticsSummary, useRunBatchDiagnostics } from '../../hooks/useDiagnostics';
import { Button } from '../common/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../common/Card';
import { Select } from '../common/Select';
import { Badge } from '../common/Badge';
import { cn } from '../../lib/utils';
import { IssueDistributionChart } from './IssueDistributionChart';
import { RecommendationsPanel } from './RecommendationsPanel';

export function DashboardPage() {
  const [selectedInstance, setSelectedInstance] = useState<string>('');
  const [timeRangeHours, setTimeRangeHours] = useState(24);

  const { data: instances, isLoading: loadingInstances } = useAppInsightsInstances();
  const { mutate: connectInstance } = useConnectToInstance();
  const { data: summary, isLoading: loadingSummary } = useDiagnosticsSummary();
  const { mutate: runDiagnostics, isPending: runningDiagnostics } = useRunBatchDiagnostics();

  const handleInstanceChange = (instanceId: string) => {
    setSelectedInstance(instanceId);
    if (instanceId) {
      connectInstance(instanceId);
    }
  };

  const handleRunDiagnostics = () => {
    if (!selectedInstance) return;

    const end = new Date();
    const start = new Date(end.getTime() - timeRangeHours * 60 * 60 * 1000);

    runDiagnostics({
      instanceId: selectedInstance,
      timeRange: {
        start: start.toISOString(),
        end: end.toISOString(),
      },
      sampleSize: 100,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Diagnostics Dashboard</h1>
          <p className="text-muted-foreground">
            Run batch analysis and view aggregated trace diagnostics
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Configuration</CardTitle>
          <CardDescription>Select an Application Insights instance and time range</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium text-muted-foreground mb-1 block">
                Application Insights Instance
              </label>
              <Select
                value={selectedInstance}
                onChange={(e) => handleInstanceChange(e.target.value)}
                disabled={loadingInstances}
              >
                <option value="">Select an instance...</option>
                {instances?.map((instance) => (
                  <option key={instance.id} value={instance.id}>
                    {instance.name} ({instance.resourceGroup})
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-[150px]">
              <label className="text-sm font-medium text-muted-foreground mb-1 block">
                Time Range
              </label>
              <Select
                value={timeRangeHours.toString()}
                onChange={(e) => setTimeRangeHours(Number(e.target.value))}
              >
                <option value="1">Last 1 hour</option>
                <option value="6">Last 6 hours</option>
                <option value="24">Last 24 hours</option>
                <option value="72">Last 3 days</option>
                <option value="168">Last 7 days</option>
              </Select>
            </div>
            <Button
              onClick={handleRunDiagnostics}
              disabled={!selectedInstance || runningDiagnostics}
            >
              {runningDiagnostics ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Run Diagnostics
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {loadingSummary ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : summary ? (
        <>
          <div className="grid grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Activity className="h-4 w-4" />
                  <span className="text-sm">Traces Analyzed</span>
                </div>
                <p className="text-2xl font-bold">{summary.analyzedCount}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="text-sm">Total Issues</span>
                </div>
                <p className="text-2xl font-bold">
                  {Object.values(summary.issueSummary.bySeverity).reduce((a, b) => a + b, 0)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <TrendingUp className="h-4 w-4" />
                  <span className="text-sm">Health Score</span>
                </div>
                <p
                  className={cn(
                    'text-2xl font-bold',
                    summary.healthScore >= 80
                      ? 'text-green-600'
                      : summary.healthScore >= 50
                      ? 'text-yellow-600'
                      : 'text-red-600'
                  )}
                >
                  {summary.healthScore}%
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <BarChart3 className="h-4 w-4" />
                  <span className="text-sm">Issue Categories</span>
                </div>
                <p className="text-2xl font-bold">
                  {Object.keys(summary.issueSummary.byCategory).length}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Issue Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <IssueDistributionChart
                  byCategory={summary.issueSummary.byCategory}
                  bySeverity={summary.issueSummary.bySeverity}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Common Issues</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {summary.commonIssues.slice(0, 5).map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-2 bg-muted rounded"
                    >
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{item.category}</Badge>
                        <span className="text-sm">{item.issue}</span>
                      </div>
                      <Badge variant="secondary">{item.count}x</Badge>
                    </div>
                  ))}
                  {summary.commonIssues.length === 0 && (
                    <p className="text-muted-foreground text-center py-4">No issues found</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <RecommendationsPanel recommendations={summary.recommendations} />
        </>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              Select an Application Insights instance and run diagnostics to see results
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
