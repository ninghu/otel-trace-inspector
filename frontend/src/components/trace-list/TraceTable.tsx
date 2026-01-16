import { useNavigate } from 'react-router-dom';
import { ChevronRight, AlertCircle, CheckCircle } from 'lucide-react';
import { Badge } from '../common/Badge';
import { formatDuration, formatTimeAgo } from '../../lib/utils';
import type { Trace } from '../../types';

interface TraceTableProps {
  traces: Trace[];
  isLoading?: boolean;
}

export function TraceTable({ traces, isLoading }: TraceTableProps) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="rounded-lg border">
        <div className="p-8 text-center text-muted-foreground">Loading traces...</div>
      </div>
    );
  }

  if (traces.length === 0) {
    return (
      <div className="rounded-lg border">
        <div className="p-8 text-center text-muted-foreground">
          No traces found. Try adjusting your filters.
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b bg-muted/50">
            <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
              Status
            </th>
            <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
              Operation
            </th>
            <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
              Duration
            </th>
            <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
              Spans
            </th>
            <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Time</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground"></th>
          </tr>
        </thead>
        <tbody>
          {traces.map((trace) => (
            <tr
              key={trace.operationId}
              className="border-b hover:bg-muted/50 cursor-pointer transition-colors"
              onClick={() => navigate(`/traces/${trace.operationId}`)}
            >
              <td className="px-4 py-3">
                {trace.status === 'ok' ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : trace.status === 'error' ? (
                  <AlertCircle className="h-5 w-5 text-red-600" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-yellow-600" />
                )}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-col">
                  <span className="font-medium text-sm">{trace.operationName}</span>
                  {trace.serviceName && (
                    <span className="text-xs text-muted-foreground">{trace.serviceName}</span>
                  )}
                </div>
              </td>
              <td className="px-4 py-3">
                <Badge
                  variant={
                    trace.totalDurationMs > 5000
                      ? 'destructive'
                      : trace.totalDurationMs > 1000
                      ? 'warning'
                      : 'secondary'
                  }
                >
                  {formatDuration(trace.totalDurationMs)}
                </Badge>
              </td>
              <td className="px-4 py-3">
                <span className="text-sm text-muted-foreground">{trace.spanCount}</span>
              </td>
              <td className="px-4 py-3">
                <span className="text-sm text-muted-foreground">
                  {formatTimeAgo(trace.startTime)}
                </span>
              </td>
              <td className="px-4 py-3">
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
