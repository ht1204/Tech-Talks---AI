// SVG edge geometry: trim bezier edges to node rectangles.

const rectAnchor = (node, side) => {
  const { x, y, w, h } = node;
  switch (side) {
    case 'left': return { x, y: y + h / 2 };
    case 'right': return { x: x + w, y: y + h / 2 };
    case 'top': return { x: x + w / 2, y };
    case 'bottom': return { x: x + w / 2, y: y + h };
    default: return { x: x + w / 2, y: y + h / 2 };
  }
};

// Straight-ish horizontal/vertical connector between two nodes with a slight curve.
export const edgePath = (fromNode, toNode, { fromSide = 'right', toSide = 'left', curve = 0 } = {}) => {
  const a = rectAnchor(fromNode, fromSide);
  const b = rectAnchor(toNode, toSide);

  const horizontal = fromSide === 'right' || fromSide === 'left';
  const dx = b.x - a.x;
  const dy = b.y - a.y;

  let c1;
  let c2;
  if (horizontal) {
    const bend = dx * (curve || 0.5);
    c1 = { x: a.x + bend, y: a.y + dy * (curve || 0.15) };
    c2 = { x: b.x - bend, y: b.y - dy * (curve || 0.15) };
  } else {
    const bend = dy * (curve || 0.5);
    c1 = { x: a.x + dx * (curve || 0.15), y: a.y + bend };
    c2 = { x: b.x - dx * (curve || 0.15), y: b.y - bend };
  }

  const d = `M ${a.x} ${a.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${b.x} ${b.y}`;
  const mid = {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2
  };
  return { d, mid };
};
