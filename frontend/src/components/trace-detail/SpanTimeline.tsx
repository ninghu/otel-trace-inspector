import { useRef, useEffect, useMemo } from 'react';
import * as d3 from 'd3';
import { formatDuration, getSpanTypeColor } from '../../lib/utils';
import type { Span } from '../../types';

interface SpanTimelineProps {
  spans: Span[];
  selectedSpanId?: string;
  onSpanSelect: (spanId: string) => void;
}

export function SpanTimeline({ spans, selectedSpanId, onSpanSelect }: SpanTimelineProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const sortedSpans = useMemo(() => {
    return [...spans].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );
  }, [spans]);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || sortedSpans.length === 0) return;

    const container = containerRef.current;
    const margin = { top: 20, right: 30, bottom: 30, left: 200 };
    const width = container.clientWidth - margin.left - margin.right;
    const barHeight = 24;
    const barGap = 4;
    const height = sortedSpans.length * (barHeight + barGap) + margin.top + margin.bottom;

    // Clear previous content
    d3.select(svgRef.current).selectAll('*').remove();

    const svg = d3
      .select(svgRef.current)
      .attr('width', width + margin.left + margin.right)
      .attr('height', height);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Calculate time range
    const traceStart = d3.min(sortedSpans, (d) => new Date(d.startTime).getTime()) || 0;
    const traceEnd =
      d3.max(sortedSpans, (d) => new Date(d.startTime).getTime() + d.durationMs) || 0;

    // X scale (time)
    const x = d3.scaleLinear().domain([0, traceEnd - traceStart]).range([0, width]);

    // X axis
    g.append('g')
      .attr('transform', `translate(0,${sortedSpans.length * (barHeight + barGap)})`)
      .call(
        d3
          .axisBottom(x)
          .ticks(5)
          .tickFormat((d) => formatDuration(d as number))
      )
      .selectAll('text')
      .style('font-size', '10px');

    // Bars
    const bars = g.selectAll('.span-bar').data(sortedSpans);

    const barGroups = bars
      .enter()
      .append('g')
      .attr('class', 'span-bar')
      .attr('transform', (_, i) => `translate(0,${i * (barHeight + barGap)})`)
      .style('cursor', 'pointer')
      .on('click', (_, d) => onSpanSelect(d.spanId));

    // Background for selection
    barGroups
      .append('rect')
      .attr('x', -margin.left)
      .attr('y', 0)
      .attr('width', width + margin.left)
      .attr('height', barHeight)
      .attr('fill', (d) => (d.spanId === selectedSpanId ? '#e0e7ff' : 'transparent'));

    // Span name labels
    barGroups
      .append('text')
      .attr('x', -10)
      .attr('y', barHeight / 2)
      .attr('dy', '0.35em')
      .attr('text-anchor', 'end')
      .style('font-size', '11px')
      .style('fill', '#374151')
      .text((d) => {
        const name = d.operationName;
        return name.length > 25 ? name.substring(0, 22) + '...' : name;
      });

    // Duration bars
    barGroups
      .append('rect')
      .attr('x', (d) => x(new Date(d.startTime).getTime() - traceStart))
      .attr('y', 2)
      .attr('width', (d) => Math.max(2, x(d.durationMs) - x(0)))
      .attr('height', barHeight - 4)
      .attr('rx', 3)
      .attr('fill', (d) => (d.status === 'error' ? '#ef4444' : getSpanTypeColor(d.kind)))
      .attr('opacity', (d) => (d.spanId === selectedSpanId ? 1 : 0.8));

    // Duration labels on bars
    barGroups
      .append('text')
      .attr('x', (d) => x(new Date(d.startTime).getTime() - traceStart) + 4)
      .attr('y', barHeight / 2)
      .attr('dy', '0.35em')
      .style('font-size', '10px')
      .style('fill', 'white')
      .style('font-weight', '500')
      .text((d) => (x(d.durationMs) - x(0) > 40 ? formatDuration(d.durationMs) : ''));

    // Tooltips
    barGroups
      .append('title')
      .text((d) => `${d.operationName}\nDuration: ${formatDuration(d.durationMs)}\nKind: ${d.kind}`);
  }, [sortedSpans, selectedSpanId, onSpanSelect]);

  if (spans.length === 0) {
    return (
      <div className="h-[200px] flex items-center justify-center text-muted-foreground">
        No spans to display
      </div>
    );
  }

  return (
    <div ref={containerRef} className="w-full overflow-x-auto border rounded-lg bg-white p-4">
      <svg ref={svgRef}></svg>
    </div>
  );
}
