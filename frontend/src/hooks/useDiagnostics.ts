import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../services/api';
import type { BatchDiagnostics, TraceFilters } from '../types';

interface BatchDiagnosticsParams {
  instanceId: string;
  timeRange: { start: string; end: string };
  filters?: Partial<TraceFilters>;
  sampleSize?: number;
}

export function useDiagnosticsSummary() {
  return useQuery<BatchDiagnostics | null>({
    queryKey: ['diagnostics', 'summary'],
    queryFn: () => apiClient.getDiagnosticsSummary(),
  });
}

export function useRunBatchDiagnostics() {
  const queryClient = useQueryClient();

  return useMutation<BatchDiagnostics, Error, BatchDiagnosticsParams>({
    mutationFn: (params) => apiClient.runBatchDiagnostics(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['diagnostics'] });
    },
  });
}
