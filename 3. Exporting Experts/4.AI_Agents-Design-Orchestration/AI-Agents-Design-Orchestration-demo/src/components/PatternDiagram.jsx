/**
 * PatternDiagram Component
 * Renders a pattern's SVG flow diagram with live node states:
 * active nodes glow emerald, completed nodes settle to teal.
 */

import { edgeGeometry } from '../utils/geometry.js';

const NODE_W = 140;
const NODE_H = 46;

const TYPE_ICONS = {
  io: '💬',
  agent: '🤖',
  llm: '🧠',
  tools: '🛠️',
  gate: '🚦',
  router: '🔀',
  join: '🔗'
};

const PatternDiagram = ({ spec, activeNodeIds, completedNodeIds }) => {
  if (!spec) return null;

  const active = activeNodeIds || new Set();
  const completed = completedNodeIds || new Set();
  const nodesById = Object.fromEntries(spec.nodes.map((n) => [n.id, n]));

  const nodeState = (id) => {
    if (active.has(id)) return 'node-active';
    if (completed.has(id)) return 'node-done';
    return '';
  };

  const edgeState = (edge) => {
    const fromDone = completed.has(edge.from);
    const toDone = completed.has(edge.to);
    const toActive = active.has(edge.to);
    if (fromDone && toDone) return 'edge-done';
    if (toActive && (fromDone || active.has(edge.from) || completed.has(edge.from))) return 'edge-active';
    return '';
  };

  return (
    <div className="diagram-wrap">
      <svg
        viewBox={`0 0 ${spec.width} ${spec.height}`}
        className="diagram-svg"
        role="img"
        aria-label="Pattern flow diagram"
      >
        <defs>
          <marker id="pd-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#334155" />
          </marker>
          <marker id="pd-arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#10b981" />
          </marker>
          <marker id="pd-arrow-done" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#0d9488" />
          </marker>
        </defs>

        {spec.edges.map((edge, idx) => {
          const from = nodesById[edge.from];
          const to = nodesById[edge.to];
          if (!from || !to) return null;
          const { path, mid } = edgeGeometry(from, to, edge.curve || 0);
          const state = edgeState(edge);
          const markerId = state === 'edge-active' ? 'pd-arrow-active' : state === 'edge-done' ? 'pd-arrow-done' : 'pd-arrow';
          return (
            <g key={`edge-${idx}`}>
              <path
                d={path}
                className={`diagram-edge ${edge.dashed ? 'dashed' : ''} ${state}`}
                markerEnd={`url(#${markerId})`}
              />
              {edge.label && (
                <text x={mid[0]} y={mid[1] - 4} textAnchor="middle" className="diagram-edge-label">
                  {edge.label}
                </text>
              )}
            </g>
          );
        })}

        {spec.nodes.map((node) => {
          const w = node.w || NODE_W;
          const h = node.h || NODE_H;
          const cx = node.x + w / 2;
          const cy = node.y + h / 2;
          const state = nodeState(node.id);
          return (
            <g key={node.id} className={`diagram-node ${state}`} data-type={node.type}>
              <rect x={node.x} y={node.y} width={w} height={h} rx="9" />
              {state === 'node-active' && (
                <circle cx={cx} cy={cy} r="4" className="pulse-dot" />
              )}
              <text x={cx} y={node.sub ? cy - 4 : cy + 4} textAnchor="middle">
                {TYPE_ICONS[node.type] || ''} {node.label}
              </text>
              {node.sub && (
                <text x={cx} y={cy + 12} textAnchor="middle" className="diagram-node-sub">
                  {node.sub}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export default PatternDiagram;
