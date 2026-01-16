import { useCallback, useMemo } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { formatDuration, getSpanTypeColor } from '../../lib/utils';
import type { Span } from '../../types';

interface SpanHierarchyProps {
  spans: Span[];
  selectedSpanId?: string;
  onSpanSelect: (spanId: string) => void;
}

interface SpanNodeData {
  label: string;
  duration: string;
  kind: string;
  status: string;
  spanId: string;
}

function SpanNode({ data, selected }: { data: SpanNodeData; selected: boolean }) {
  const borderColor = getSpanTypeColor(data.kind);
  const isError = data.status === 'error';

  return (
    <div
      className={`px-3 py-2 rounded-lg border-2 bg-white shadow-sm min-w-[150px] ${
        selected ? 'ring-2 ring-primary' : ''
      }`}
      style={{ borderColor: isError ? '#ef4444' : borderColor }}
    >
      <div className="text-sm font-medium truncate max-w-[200px]">{data.label}</div>
      <div className="flex items-center gap-2 mt-1">
        <span className="text-xs text-muted-foreground">{data.duration}</span>
        <span
          className="text-xs px-1.5 py-0.5 rounded"
          style={{ backgroundColor: `${borderColor}20`, color: borderColor }}
        >
          {data.kind}
        </span>
      </div>
    </div>
  );
}

const nodeTypes = {
  span: SpanNode,
};

export function SpanHierarchy({ spans, selectedSpanId, onSpanSelect }: SpanHierarchyProps) {
  const { nodes: initialNodes, edges: initialEdges } = useMemo(() => {
    const nodes: Node<SpanNodeData>[] = [];
    const edges: Edge[] = [];
    const spanMap = new Map<string, Span>();
    const childrenMap = new Map<string, Span[]>();

    // Build span relationships
    spans.forEach((span) => {
      spanMap.set(span.spanId, span);
      if (span.parentSpanId) {
        const children = childrenMap.get(span.parentSpanId) || [];
        children.push(span);
        childrenMap.set(span.parentSpanId, children);
      }
    });

    // Find root spans
    const rootSpans = spans.filter((span) => !span.parentSpanId || !spanMap.has(span.parentSpanId));

    // Position nodes in a tree layout
    let yOffset = 0;
    const processSpan = (span: Span, x: number, depth: number) => {
      const y = yOffset;
      yOffset += 80;

      nodes.push({
        id: span.spanId,
        type: 'span',
        position: { x: depth * 250, y },
        data: {
          label: span.operationName,
          duration: formatDuration(span.durationMs),
          kind: span.kind,
          status: span.status,
          spanId: span.spanId,
        },
        selected: span.spanId === selectedSpanId,
      });

      if (span.parentSpanId && spanMap.has(span.parentSpanId)) {
        edges.push({
          id: `${span.parentSpanId}-${span.spanId}`,
          source: span.parentSpanId,
          target: span.spanId,
          type: 'smoothstep',
        });
      }

      const children = childrenMap.get(span.spanId) || [];
      children
        .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
        .forEach((child) => processSpan(child, x, depth + 1));
    };

    rootSpans
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
      .forEach((root, i) => processSpan(root, i * 300, 0));

    return { nodes, edges };
  }, [spans, selectedSpanId]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      onSpanSelect(node.id);
      setNodes((nds) =>
        nds.map((n) => ({
          ...n,
          selected: n.id === node.id,
        }))
      );
    },
    [onSpanSelect, setNodes]
  );

  if (spans.length === 0) {
    return (
      <div className="h-[400px] flex items-center justify-center text-muted-foreground">
        No spans to display
      </div>
    );
  }

  return (
    <div className="h-[500px] border rounded-lg">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-left"
      >
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  );
}
