/**
 * Geometry Utilities
 * Shared SVG layout math for pattern diagrams and the orchestration canvas:
 * node centers, rect boundary trimming and curved edge paths.
 */

export const DEFAULT_NODE_W = 140;
export const DEFAULT_NODE_H = 46;

export const nodeCenter = (node) => [
  node.x + (node.w || DEFAULT_NODE_W) / 2,
  node.y + (node.h || DEFAULT_NODE_H) / 2
];

export const trimToRect = (cx, cy, w, h, tx, ty) => {
  const dx = tx - cx;
  const dy = ty - cy;
  let t = 1;
  if (dx !== 0) t = Math.min(t, Math.abs(w / 2 / dx));
  if (dy !== 0) t = Math.min(t, Math.abs(h / 2 / dy));
  return [cx + dx * t, cy + dy * t];
};

export const edgeGeometry = (fromNode, toNode, curve = 0) => {
  const fw = fromNode.w || DEFAULT_NODE_W;
  const fh = fromNode.h || DEFAULT_NODE_H;
  const tw = toNode.w || DEFAULT_NODE_W;
  const th = toNode.h || DEFAULT_NODE_H;
  const [x1, y1] = nodeCenter(fromNode);
  const [x2, y2] = nodeCenter(toNode);
  const [px, py] = trimToRect(x1, y1, fw, fh, x2, y2);
  const [qx, qy] = trimToRect(x2, y2, tw, th, x1, y1);

  if (!curve) {
    return { path: `M ${px} ${py} L ${qx} ${qy}`, mid: [(px + qx) / 2, (py + qy) / 2] };
  }

  const mx = (px + qx) / 2;
  const my = (py + qy) / 2;
  const dx = qx - px;
  const dy = qy - py;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const cx = mx + nx * len * curve;
  const cy = my + ny * len * curve;
  return {
    path: `M ${px} ${py} Q ${cx} ${cy} ${qx} ${qy}`,
    mid: [(px + 2 * cx + qx) / 4, (py + 2 * cy + qy) / 4]
  };
};
