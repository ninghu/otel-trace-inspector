import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '../services/api';
import type { TraceFilters, Trace, TraceAnalysis, PaginatedResponse } from '../types';

export function useTraces(filters: TraceFilters, page = 1, pageSize = 50) {
  return useQuery<PaginatedResponse<Trace>>({
    queryKey: ['traces', filters, page, pageSize],
    queryFn: () => apiClient.getTraces(filters, page, pageSize),
    enabled: !!filters.timeRange.start && !!filters.timeRange.end,
  });
}

export function useTrace(operationId: string | null) {
  return useQuery<Trace>({
    queryKey: ['trace', operationId],
    queryFn: () => apiClient.getTrace(operationId!),
    enabled: !!operationId,
  });
}

export function useAnalyzeTrace() {
  return useMutation<TraceAnalysis, Error, string>({
    mutationFn: (operationId: string) => apiClient.analyzeTrace(operationId),
  });
}
