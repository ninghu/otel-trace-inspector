import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../services/api';
import type { AppInsightsInstance } from '../types';

export function useAppInsightsInstances() {
  return useQuery<AppInsightsInstance[]>({
    queryKey: ['appInsightsInstances'],
    queryFn: () => apiClient.getInstances(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useConnectToInstance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (instanceId: string) => apiClient.connectToInstance(instanceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['traces'] });
      queryClient.invalidateQueries({ queryKey: ['diagnostics'] });
    },
  });
}
