import { useRef, useEffect } from 'react';
import * as d3 from 'd3';

interface IssueDistributionChartProps {
  byCategory: Record<string, number>;
  bySeverity: Record<string, number>;
}

const categoryColors: Record<string, string> = {
  structural: '#3b82f6',
  genai_convention: '#8b5cf6',
  naming: '#10b981',
  performance: '#f59e0b',
  other: '#6b7280',
};

const severityColors: Record<string, string> = {
  error: '#ef4444',
  warning: '#f59e0b',
  info: '#3b82f6',
};

export function IssueDistributionChart({ byCategory, bySeverity }: IssueDistributionChartProps) {
  const categoryRef = useRef<SVGSVGElement>(null);
  const severityRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!categoryRef.current) return;

    const data = Object.entries(byCategory).map(([name, value]) => ({ name, value }));
    if (data.length === 0) return;

    const width = 200;
    const height = 200;
    const radius = Math.min(width, height) / 2;

    d3.select(categoryRef.current).selectAll('*').remove();

    const svg = d3
      .select(categoryRef.current)
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${width / 2},${height / 2})`);

    const pie = d3.pie<{ name: string; value: number }>().value((d) => d.value);
    const arc = d3.arc<d3.PieArcDatum<{ name: string; value: number }>>()
      .innerRadius(radius * 0.5)
      .outerRadius(radius * 0.9);

    svg
      .selectAll('path')
      .data(pie(data))
      .enter()
      .append('path')
      .attr('d', arc)
      .attr('fill', (d) => categoryColors[d.data.name] || '#6b7280')
      .attr('stroke', 'white')
      .attr('stroke-width', 2)
      .append('title')
      .text((d) => `${d.data.name}: ${d.data.value}`);
  }, [byCategory]);

  useEffect(() => {
    if (!severityRef.current) return;

    const data = Object.entries(bySeverity).map(([name, value]) => ({ name, value }));
    if (data.length === 0) return;

    const width = 200;
    const height = 200;
    const radius = Math.min(width, height) / 2;

    d3.select(severityRef.current).selectAll('*').remove();

    const svg = d3
      .select(severityRef.current)
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${width / 2},${height / 2})`);

    const pie = d3.pie<{ name: string; value: number }>().value((d) => d.value);
    const arc = d3.arc<d3.PieArcDatum<{ name: string; value: number }>>()
      .innerRadius(radius * 0.5)
      .outerRadius(radius * 0.9);

    svg
      .selectAll('path')
      .data(pie(data))
      .enter()
      .append('path')
      .attr('d', arc)
      .attr('fill', (d) => severityColors[d.data.name] || '#6b7280')
      .attr('stroke', 'white')
      .attr('stroke-width', 2)
      .append('title')
      .text((d) => `${d.data.name}: ${d.data.value}`);
  }, [bySeverity]);

  const categoryData = Object.entries(byCategory);
  const severityData = Object.entries(bySeverity);

  if (categoryData.length === 0 && severityData.length === 0) {
    return <p className="text-muted-foreground text-center py-8">No data to display</p>;
  }

  return (
    <div className="flex justify-around">
      <div className="text-center">
        <svg ref={categoryRef}></svg>
        <p className="text-sm font-medium mt-2">By Category</p>
        <div className="flex flex-wrap gap-2 justify-center mt-2">
          {categoryData.map(([name, value]) => (
            <div key={name} className="flex items-center gap-1 text-xs">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: categoryColors[name] || '#6b7280' }}
              />
              <span>{name.replace('_', ' ')}: {value}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="text-center">
        <svg ref={severityRef}></svg>
        <p className="text-sm font-medium mt-2">By Severity</p>
        <div className="flex flex-wrap gap-2 justify-center mt-2">
          {severityData.map(([name, value]) => (
            <div key={name} className="flex items-center gap-1 text-xs">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: severityColors[name] || '#6b7280' }}
              />
              <span>{name}: {value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
