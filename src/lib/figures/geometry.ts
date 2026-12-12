// Small helpers for the diagrams. Angles are in turns, clockwise from the top.
// Coordinates are rounded so the server and the browser print the same markup.

const round = (n: number): number => Math.round(n * 10) / 10;

export const polar = (cx: number, cy: number, rx: number, turns: number, ry = rx) => ({
  x: round(cx + rx * Math.sin(turns * Math.PI * 2)),
  y: round(cy - ry * Math.cos(turns * Math.PI * 2)),
});

export const ring = (cx: number, cy: number, r: number, n: number) =>
  Array.from({ length: n }, (_, i) => polar(cx, cy, r, i / n));

/** A clockwise arc of an ellipse, as an SVG path. */
export const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number) => {
  const a = polar(cx, cy, rx, from, ry);
  const b = polar(cx, cy, rx, to, ry);
  return `M${a.x} ${a.y}A${rx} ${ry} 0 0 1 ${b.x} ${b.y}`;
};

/** The segment from a towards b, stopped `short` units before b. */
export const towards = (
  a: { x: number; y: number },
  b: { x: number; y: number },
  short: number,
  start = 0,
) => {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / d;
  const uy = (b.y - a.y) / d;
  return {
    x1: round(a.x + ux * start),
    y1: round(a.y + uy * start),
    x2: round(b.x - ux * short),
    y2: round(b.y - uy * short),
  };
};
