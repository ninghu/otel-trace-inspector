// Application Insights Instance
export interface AppInsightsInstance {
  id: string;
  name: string;
  resourceGroup: string;
  subscriptionId: string;
  instrumentationKey?: string;
  connectionString?: string;
}

// Span Event
export interface SpanEvent {
  name: string;
  timestamp: string;
  attributes: Record<string, unknown>;
}

// Span
export interface Span {
  spanId: string;
  parentSpanId?: string;
  traceId: string;
  operationName: string;
  serviceName?: string;
  startTime: string;
  endTime: string;
  durationMs: number;
  status: 'ok' | 'error' | 'unset';
  statusMessage?: string;
  kind: 'internal' | 'server' | 'client' | 'producer' | 'consumer';
  attributes: Record<string, unknown>;
  events: SpanEvent[];
  // Computed for UI
  depth?: number;
  children?: Span[];
}

// Trace
export interface Trace {
  operationId: string;
  operationName: string;
  startTime: string;
  endTime: string;
  totalDurationMs: number;
  spanCount: number;
  status: 'ok' | 'error' | 'partial';
  serviceName?: string;
  spans?: Span[];
  rootSpan?: Span;
}

// Trace filters
export interface TraceFilters {
  timeRange: {
    start: string;
    end: string;
  };
  operationName?: string;
  minDurationMs?: number;
  maxDurationMs?: number;
  status?: 'ok' | 'error' | 'all';
  serviceName?: string;
}

// Diagnostic Issue
export interface DiagnosticIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  category: 'structural' | 'genai_convention' | 'naming' | 'performance' | 'other';
  message: string;
  spanId?: string;
  suggestion: string;
  details?: Record<string, unknown>;
}

// Trace Analysis Result
export interface TraceAnalysis {
  operationId: string;
  analyzedAt: string;
  issues: DiagnosticIssue[];
  summary: string;
  healthScore: number;
}

// Batch Diagnostics Result
export interface BatchDiagnostics {
  id: string;
  analyzedAt: string;
  analyzedCount: number;
  timeRange: {
    start: string;
    end: string;
  };
  issueSummary: {
    byCategory: Record<string, number>;
    bySeverity: Record<string, number>;
  };
  commonIssues: Array<{
    issue: string;
    count: number;
    category: string;
  }>;
  recommendations: string[];
  healthScore: number;
}

// Pagination
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// API Error
export interface ApiError {
  message: string;
  code: string;
  details?: Record<string, unknown>;
}
