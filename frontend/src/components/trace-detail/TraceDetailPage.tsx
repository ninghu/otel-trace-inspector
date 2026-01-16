import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, GitBranch, Clock } from 'lucide-react';
import { useTrace } from '../../hooks/useTraces';
import { SpanHierarchy } from './SpanHierarchy';
import { SpanTimeline } from './SpanTimeline';
import { SpanDetails } from './SpanDetails';
import { TraceAnalysisPanel } from './TraceAnalysisPanel';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { PageLoading } from '../common/Loading';
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card';
import { formatDuration, formatDateTime } from '../../lib/utils';

type ViewMode = 'hierarchy' | 'timeline';

export function TraceDetailPage() {
  const { operationId } = useParams<{ operationId: string }>();
  const navigate = useNavigate();
  const { data: trace, isLoading, error } = useTrace(operationId || null);
  const [selectedSpanId, setSelectedSpanId] = useState<string | undefined>();
  const [viewMode, setViewMode] = useState<ViewMode>('timeline');

  const selectedSpan = useMemo(() => {
    if (!trace?.spans || !selectedSpanId) return null;
    return trace.spans.find((s) => s.spanId === selectedSpanId) || null;
  }, [trace?.spans, selectedSpanId]);

  if (isLoading) {
    return <PageLoading />;
  }

  if (error || !trace) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh]">
        <p className="text-muted-foreground mb-4">
          {error ? 'Failed to load trace' : 'Trace not found'}
        </p>
        <Button variant="outline" onClick={() => navigate('/traces')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Traces
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/traces')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{trace.operationName}</h1>
            <p className="text-muted-foreground text-sm">
              {trace.serviceName || 'Unknown service'} • {formatDateTime(trace.startTime)}
            </p>
          </div>
        </div>
        <Badge
          variant={
            trace.status === 'ok'
              ? 'success'
              : trace.status === 'error'
              ? 'destructive'
              : 'warning'
          }
          className="text-sm"
        >
          {trace.status}
        </Badge>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Clock className="h-4 w-4" />
              <span className="text-sm">Duration</span>
            </div>
            <p className="text-xl font-bold">{formatDuration(trace.totalDurationMs)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <GitBranch className="h-4 w-4" />
              <span className="text-sm">Spans</span>
            </div>
            <p className="text-xl font-bold">{trace.spanCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-muted-foreground text-sm mb-1">Operation ID</div>
            <p className="font-mono text-xs truncate">{trace.operationId}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-muted-foreground text-sm mb-1">Trace ID</div>
            <p className="font-mono text-xs truncate">
              {trace.spans?.[0]?.traceId || 'Unknown'}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Span Visualization</CardTitle>
                <div className="flex gap-2">
                  <Button
                    variant={viewMode === 'timeline' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('timeline')}
                  >
                    Timeline
                  </Button>
                  <Button
                    variant={viewMode === 'hierarchy' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('hierarchy')}
                  >
                    Hierarchy
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {viewMode === 'timeline' ? (
                <SpanTimeline
                  spans={trace.spans || []}
                  selectedSpanId={selectedSpanId}
                  onSpanSelect={setSelectedSpanId}
                />
              ) : (
                <SpanHierarchy
                  spans={trace.spans || []}
                  selectedSpanId={selectedSpanId}
                  onSpanSelect={setSelectedSpanId}
                />
              )}
            </CardContent>
          </Card>

          <TraceAnalysisPanel
            operationId={trace.operationId}
            onSpanSelect={setSelectedSpanId}
          />
        </div>

        <div>
          <SpanDetails span={selectedSpan} />
        </div>
      </div>
    </div>
  );
}
