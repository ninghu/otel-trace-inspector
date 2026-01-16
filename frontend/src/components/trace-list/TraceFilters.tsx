import { useState, useEffect } from 'react';
import { Search, Calendar, Clock } from 'lucide-react';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import type { TraceFilters as TraceFiltersType } from '../../types';

interface TraceFiltersProps {
  filters: TraceFiltersType;
  onFiltersChange: (filters: TraceFiltersType) => void;
}

export function TraceFilters({ filters, onFiltersChange }: TraceFiltersProps) {
  const [localFilters, setLocalFilters] = useState(filters);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleApply = () => {
    onFiltersChange(localFilters);
  };

  const handleQuickTimeRange = (hours: number) => {
    const end = new Date();
    const start = new Date(end.getTime() - hours * 60 * 60 * 1000);
    const newFilters = {
      ...localFilters,
      timeRange: {
        start: start.toISOString(),
        end: end.toISOString(),
      },
    };
    setLocalFilters(newFilters);
    onFiltersChange(newFilters);
  };

  return (
    <div className="space-y-4 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[200px]">
          <label className="text-sm font-medium text-muted-foreground mb-1 block">
            <Search className="inline h-4 w-4 mr-1" />
            Operation Name
          </label>
          <Input
            placeholder="Filter by operation name..."
            value={localFilters.operationName || ''}
            onChange={(e) =>
              setLocalFilters({ ...localFilters, operationName: e.target.value || undefined })
            }
          />
        </div>

        <div className="w-[150px]">
          <label className="text-sm font-medium text-muted-foreground mb-1 block">
            <Clock className="inline h-4 w-4 mr-1" />
            Min Duration (ms)
          </label>
          <Input
            type="number"
            placeholder="0"
            value={localFilters.minDurationMs || ''}
            onChange={(e) =>
              setLocalFilters({
                ...localFilters,
                minDurationMs: e.target.value ? Number(e.target.value) : undefined,
              })
            }
          />
        </div>

        <div className="w-[120px]">
          <label className="text-sm font-medium text-muted-foreground mb-1 block">Status</label>
          <Select
            value={localFilters.status || 'all'}
            onChange={(e) =>
              setLocalFilters({
                ...localFilters,
                status: e.target.value as 'ok' | 'error' | 'all' | undefined,
              })
            }
          >
            <option value="all">All</option>
            <option value="ok">Success</option>
            <option value="error">Error</option>
          </Select>
        </div>

        <Button onClick={handleApply}>Apply</Button>
      </div>

      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Quick ranges:</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => handleQuickTimeRange(1)}>
            1h
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleQuickTimeRange(6)}>
            6h
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleQuickTimeRange(24)}>
            24h
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleQuickTimeRange(72)}>
            3d
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleQuickTimeRange(168)}>
            7d
          </Button>
        </div>
      </div>
    </div>
  );
}
