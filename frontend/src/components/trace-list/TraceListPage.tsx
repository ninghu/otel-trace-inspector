import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useTraces } from '../../hooks/useTraces';
import { TraceFilters } from './TraceFilters';
import { TraceTable } from './TraceTable';
import { Button } from '../common/Button';
import type { TraceFilters as TraceFiltersType } from '../../types';

const getDefaultFilters = (): TraceFiltersType => {
  const end = new Date();
  const start = new Date(end.getTime() - 24 * 60 * 60 * 1000); // Last 24 hours
  return {
    timeRange: {
      start: start.toISOString(),
      end: end.toISOString(),
    },
    status: 'all',
  };
};

export function TraceListPage() {
  const [filters, setFilters] = useState<TraceFiltersType>(getDefaultFilters());
  const [page, setPage] = useState(1);

  const { data, isLoading, refetch, isFetching } = useTraces(filters, page);

  const handleFiltersChange = (newFilters: TraceFiltersType) => {
    setFilters(newFilters);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Traces</h1>
          <p className="text-muted-foreground">
            View and analyze distributed traces from Application Insights
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <TraceFilters filters={filters} onFiltersChange={handleFiltersChange} />

      <TraceTable traces={data?.items || []} isLoading={isLoading} />

      {data && data.total > 0 && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            Showing {data.items.length} of {data.total} traces
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!data.hasMore}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
