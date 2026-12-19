import { edgePath } from '../utils/geometry.js';

// SVG flow diagram driven by a constants spec. Node ids match the engine's
// stage events, so the diagram lights up live as the pipeline runs.
const PipelineDiagram = ({ spec, activeNodeIds = [], completedNodeIds = [], selectedNodeId, onNodeClick, height }) => {
  const nodesById = Object.fromEntries(spec.nodes.map((n) => [n.id, n]));
  const activeSet = new Set(activeNodeIds);
  const completedSet = new Set(completedNodeIds);
  const width = Math.max(...spec.nodes.map((n) => n.x + n.w)) + 16;

  return (
    <div className="diagram-wrap">
      <svg
        className="diagram-svg"
        viewBox={`0 0 ${width} ${spec.height || 330}`}
        style={height ? { maxHeight: height } : undefined}
        role="img"
        aria-label="Guardrail pipeline diagram"
      >
        <defs>
          <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#334155" />
          </marker>
          <marker id="arrowhead-active" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#f59e0b" />
          </marker>
          <marker id="arrowhead-done" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#10b981" />
          </marker>
        </defs>

        {spec.edges.map((edge, i) => {
          const from = nodesById[edge.from];
          const to = nodesById[edge.to];
          if (!from || !to) return null;
          const { d, mid } = edgePath(from, to, {
            fromSide: edge.fromSide || 'right',
            toSide: edge.toSide || 'left',
            curve: edge.curve
          });
          const isActive = activeSet.has(edge.from) && activeSet.has(edge.to);
          const isDone = completedSet.has(edge.to) || (completedSet.has(edge.from) && activeSet.has(edge.to));
          return (
            <g
              key={`edge-${i}`}
              className={`diagram-edge ${edge.dashed ? 'dashed' : ''} ${isActive ? 'edge-active' : ''} ${isDone ? 'edge-done' : ''}`}
            >
              <path d={d} markerEnd={isActive ? 'url(#arrowhead-active)' : isDone ? 'url(#arrowhead-done)' : 'url(#arrowhead)'} />
              {edge.label && (
                <text className="edge-label" x={mid.x} y={mid.y - 5} textAnchor="middle">{edge.label}</text>
              )}
            </g>
          );
        })}

        {spec.nodes.map((node) => {
          const isActive = activeSet.has(node.id);
          const isDone = completedSet.has(node.id);
          const isSelected = selectedNodeId === node.id;
          const clickable = !!onNodeClick;
          const small = node.h <= 48;
          return (
            <g
              key={node.id}
              className={`diagram-node ${clickable ? 'clickable' : ''} ${isActive ? 'node-active' : ''} ${isDone && !isActive ? 'node-done' : ''} ${isSelected ? 'node-selected' : ''}`}
              data-type={node.type}
              onClick={clickable ? () => onNodeClick(node.id) : undefined}
            >
              <rect className="node-box" x={node.x} y={node.y} width={node.w} height={node.h} rx={8} />
              <text className="node-icon" x={node.x + 14} y={node.y + (small ? node.h / 2 + 4 : node.h / 2 - 8)}>{node.icon}</text>
              <text className="node-label" x={node.x + 36} y={node.y + (small ? node.h / 2 + 4 : node.h / 2 - 8)}>{node.label}</text>
              {!small && node.sub && <text className="node-sub" x={node.x + 36} y={node.y + node.h / 2 + 12}>{node.sub}</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export default PipelineDiagram;
