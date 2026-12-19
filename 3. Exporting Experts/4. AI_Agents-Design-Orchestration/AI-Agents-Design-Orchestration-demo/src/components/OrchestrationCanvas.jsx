/**
 * OrchestrationCanvas Component
 * Animated, responsive SVG view of the orchestrated team: agents as nodes
 * (with live active/done states and per-agent model badges), edges drawn
 * from the actual message flow, with the latest hand-offs pulsing.
 */

import { useMemo } from 'react';
import { edgeGeometry } from '../utils/geometry.js';

const CANVAS_W = 720;
const CANVAS_H = 300;

const USER_NODE = { id: 'user', x: 10, y: 8, w: 92, h: 40, name: '👤 User', role: 'goal' };
const ORCH_NODE = { id: 'orchestrator', x: 292, y: 8, w: 170, h: 58, name: '🎼 Orchestrator', role: 'plans & synthesizes' };

const computeLayout = (agents) => {
  const workers = (agents || []).filter((a) => a.id !== 'orchestrator');
  const nodes = { user: USER_NODE, orchestrator: ORCH_NODE };

  const count = workers.length;
  const w = 128;
  const h = 66;
  const y = 200;
  if (count === 0) return nodes;

  if (count === 1) {
    nodes[workers[0].id] = { id: workers[0].id, x: (CANVAS_W - w) / 2, y, w, h, ...workers[0] };
    return nodes;
  }

  const usable = CANVAS_W - 24 - w;
  const step = usable / (count - 1);
  workers.forEach((agent, i) => {
    nodes[agent.id] = { id: agent.id, x: 12 + Math.round(step * i), y, w, h, ...agent };
  });
  return nodes;
};

const topologyHintEdges = (agents) => {
  const workers = agents.filter((a) => a.id !== 'orchestrator').map((a) => a.id);
  return workers.map((id) => ({ from: 'orchestrator', to: id }));
};

const OrchestrationCanvas = ({ agents, agentStates, messages, topology, control }) => {
  const layout = useMemo(() => computeLayout(agents), [agents]);

  const flowEdges = useMemo(() => {
    const byPair = new Map();
    (messages || []).forEach((msg, idx) => {
      const key = `${msg.from}->${msg.to}`;
      byPair.set(key, { from: msg.from, to: msg.to, lastIdx: idx, kind: msg.kind });
    });
    return Array.from(byPair.values()).map((e) => ({ ...e, recent: e.lastIdx >= (messages || []).length - 6 }));
  }, [messages]);

  const hasFlow = flowEdges.length > 0;
  const hintEdges = useMemo(() => (hasFlow ? [] : topologyHintEdges(agents || [])), [hasFlow, agents]);

  const lastMessage = messages && messages.length > 0 ? messages[messages.length - 1] : null;

  return (
    <div className="canvas-wrap">
      <div className="row-between mb-8">
        <span className="badge badge-cyan">{topology} topology</span>
        <span className="badge badge-violet">{control} control</span>
        {lastMessage && (
          <span className="badge badge-muted">
            last: {lastMessage.from} → {lastMessage.to} ({lastMessage.kind})
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`} className="canvas-svg" role="img" aria-label="Orchestration canvas">
        <defs>
          <marker id="oc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#334155" />
          </marker>
          <marker id="oc-arrow-flow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#10b981" />
          </marker>
        </defs>

        {hintEdges.map((edge, idx) => {
          const from = layout[edge.from];
          const to = layout[edge.to];
          if (!from || !to) return null;
          const { path } = edgeGeometry(from, to, 0);
          return <path key={`hint-${idx}`} d={path} className="canvas-edge" markerEnd="url(#oc-arrow)" />;
        })}

        {flowEdges.map((edge, idx) => {
          const from = layout[edge.from];
          const to = layout[edge.to];
          if (!from || !to) return null;
          const curve = edge.from === edge.to ? 0.6 : 0;
          const { path, mid } = edgeGeometry(from, to, curve);
          return (
            <g key={`flow-${idx}`}>
              <path
                d={path}
                className={`canvas-edge ${edge.recent ? 'edge-flow' : 'edge-recent'}`}
                markerEnd={edge.recent ? 'url(#oc-arrow-flow)' : 'url(#oc-arrow)'}
              />
              {edge.recent && edge.kind && (
                <text x={mid[0]} y={mid[1] - 5} textAnchor="middle" className="diagram-edge-label">
                  {edge.kind}
                </text>
              )}
            </g>
          );
        })}

        {Object.values(layout).map((node) => {
          const state = node.id === 'user' ? '' : (agentStates?.[node.id] === 'active' ? 'agent-active' : agentStates?.[node.id] === 'done' ? 'agent-done' : '');
          const cx = node.x + (node.w || 128) / 2;
          return (
            <g key={node.id} className={`canvas-agent ${state}`}>
              <rect x={node.x} y={node.y} width={node.w || 128} height={node.h || 46} rx="10" />
              <text x={cx} y={node.y + 20} textAnchor="middle">{node.name}</text>
              <text x={cx} y={node.y + 34} textAnchor="middle" className="canvas-agent-role">{node.role}</text>
              {node.provider && (
                <text x={cx} y={node.y + 48} textAnchor="middle" className="canvas-agent-role">
                  {node.provider === 'simulation' ? 'mock' : node.provider}{node.model ? ` · ${node.model}` : ''}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export default OrchestrationCanvas;
