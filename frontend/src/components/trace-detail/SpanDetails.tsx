import { Badge } from '../common/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card';
import { formatDuration, formatDateTime, getSpanTypeColor } from '../../lib/utils';
import type { Span } from '../../types';

interface SpanDetailsProps {
  span: Span | null;
}

export function SpanDetails({ span }: SpanDetailsProps) {
  if (!span) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground text-center">Select a span to view details</p>
        </CardContent>
      </Card>
    );
  }

  const genAiAttributes = Object.entries(span.attributes).filter(([key]) =>
    key.startsWith('gen_ai.')
  );
  const otherAttributes = Object.entries(span.attributes).filter(
    ([key]) => !key.startsWith('gen_ai.')
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{span.operationName}</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {span.serviceName || 'Unknown service'}
            </p>
          </div>
          <div className="flex gap-2">
            <Badge
              variant={span.status === 'ok' ? 'success' : span.status === 'error' ? 'destructive' : 'secondary'}
            >
              {span.status}
            </Badge>
            <Badge
              style={{
                backgroundColor: `${getSpanTypeColor(span.kind)}20`,
                color: getSpanTypeColor(span.kind),
              }}
            >
              {span.kind}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Duration</span>
            <p className="font-medium">{formatDuration(span.durationMs)}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Start Time</span>
            <p className="font-medium">{formatDateTime(span.startTime)}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Span ID</span>
            <p className="font-mono text-xs">{span.spanId}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Parent Span ID</span>
            <p className="font-mono text-xs">{span.parentSpanId || 'None (root)'}</p>
          </div>
        </div>

        {span.statusMessage && (
          <div>
            <span className="text-sm text-muted-foreground">Status Message</span>
            <p className="text-sm mt-1 p-2 bg-destructive/10 rounded text-destructive">
              {span.statusMessage}
            </p>
          </div>
        )}

        {genAiAttributes.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
              <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded text-xs">
                GenAI
              </span>
              Attributes
            </h4>
            <div className="space-y-1">
              {genAiAttributes.map(([key, value]) => (
                <div key={key} className="flex text-sm">
                  <span className="text-muted-foreground min-w-[180px]">{key}</span>
                  <span className="font-mono text-xs break-all">
                    {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {otherAttributes.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-2">Attributes</h4>
            <div className="space-y-1 max-h-[200px] overflow-y-auto">
              {otherAttributes.map(([key, value]) => (
                <div key={key} className="flex text-sm">
                  <span className="text-muted-foreground min-w-[180px]">{key}</span>
                  <span className="font-mono text-xs break-all">
                    {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {span.events.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-2">Events ({span.events.length})</h4>
            <div className="space-y-2 max-h-[200px] overflow-y-auto">
              {span.events.map((event, i) => (
                <div key={i} className="p-2 bg-muted rounded text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium">{event.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(event.timestamp)}
                    </span>
                  </div>
                  {Object.keys(event.attributes).length > 0 && (
                    <pre className="text-xs mt-1 overflow-x-auto">
                      {JSON.stringify(event.attributes, null, 2)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
