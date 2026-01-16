import { useState } from 'react';
import { Sparkles, AlertTriangle, AlertCircle, Info, Loader2 } from 'lucide-react';
import { useAnalyzeTrace } from '../../hooks/useTraces';
import { Button } from '../common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card';
import { Badge } from '../common/Badge';
import { cn, getSeverityColor } from '../../lib/utils';
import type { TraceAnalysis, DiagnosticIssue } from '../../types';

interface TraceAnalysisPanelProps {
  operationId: string;
  onSpanSelect?: (spanId: string) => void;
}

function IssueIcon({ severity }: { severity: DiagnosticIssue['severity'] }) {
  switch (severity) {
    case 'error':
      return <AlertCircle className="h-4 w-4" />;
    case 'warning':
      return <AlertTriangle className="h-4 w-4" />;
    default:
      return <Info className="h-4 w-4" />;
  }
}

function IssueCard({
  issue,
  onSpanClick,
}: {
  issue: DiagnosticIssue;
  onSpanClick?: (spanId: string) => void;
}) {
  return (
    <div className={cn('p-3 rounded-lg border', getSeverityColor(issue.severity))}>
      <div className="flex items-start gap-2">
        <IssueIcon severity={issue.severity} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-xs">
              {issue.category.replace('_', ' ')}
            </Badge>
            {issue.spanId && onSpanClick && (
              <button
                className="text-xs text-primary hover:underline"
                onClick={() => onSpanClick(issue.spanId!)}
              >
                View span
              </button>
            )}
          </div>
          <p className="text-sm font-medium">{issue.message}</p>
          {issue.suggestion && (
            <p className="text-xs mt-1 opacity-80">
              <strong>Suggestion:</strong> {issue.suggestion}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function TraceAnalysisPanel({ operationId, onSpanSelect }: TraceAnalysisPanelProps) {
  const [analysis, setAnalysis] = useState<TraceAnalysis | null>(null);
  const { mutate: analyze, isPending } = useAnalyzeTrace();

  const handleAnalyze = () => {
    analyze(operationId, {
      onSuccess: (data) => setAnalysis(data),
    });
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Analysis
          </CardTitle>
          <Button
            size="sm"
            onClick={handleAnalyze}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : analysis ? (
              'Re-analyze'
            ) : (
              'Analyze Trace'
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {!analysis && !isPending && (
          <p className="text-muted-foreground text-sm text-center py-4">
            Click "Analyze Trace" to run LLM-powered diagnostics on this trace
          </p>
        )}

        {isPending && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Analyzing trace with AI...</span>
          </div>
        )}

        {analysis && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div>
                  <span className="text-sm text-muted-foreground">Health Score</span>
                  <p
                    className={cn(
                      'text-2xl font-bold',
                      analysis.healthScore >= 80
                        ? 'text-green-600'
                        : analysis.healthScore >= 50
                        ? 'text-yellow-600'
                        : 'text-red-600'
                    )}
                  >
                    {analysis.healthScore}%
                  </p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">Issues Found</span>
                  <p className="text-2xl font-bold">{analysis.issues.length}</p>
                </div>
              </div>
            </div>

            {analysis.summary && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm">{analysis.summary}</p>
              </div>
            )}

            {analysis.issues.length > 0 ? (
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {analysis.issues.map((issue) => (
                  <IssueCard key={issue.id} issue={issue} onSpanClick={onSpanSelect} />
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-green-600">
                <p className="font-medium">No issues detected!</p>
                <p className="text-sm text-muted-foreground">This trace looks healthy.</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
