export type P2 = [number, number];
export const onCircle = (deg: number, r = 10): P2 => [
  r * Math.cos((deg * Math.PI) / 180),
  r * Math.sin((deg * Math.PI) / 180),
];
/** 角 ∠xvy（度） */
export function angle(x: number[], v: number[], y: number[]): number {
  const a = x.map((c, i) => c - v[i]!);
  const b = y.map((c, i) => c - v[i]!);
  const dot = a.reduce((s, c, i) => s + c * b[i]!, 0);
  return (Math.acos(dot / Math.hypot(...a) / Math.hypot(...b)) * 180) / Math.PI;
}
export function lineMeet(a: P2, b: P2, c: P2, d: P2): P2 {
  const [x1, y1] = a;
  const [x2, y2] = b;
  const [x3, y3] = c;
  const [x4, y4] = d;
  const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  const p = x1 * y2 - y1 * x2;
  const q = x3 * y4 - y3 * x4;
  return [(p * (x3 - x4) - (x1 - x2) * q) / den, (p * (y3 - y4) - (y1 - y2) * q) / den];
}
/** 2円の交点（y が正の側） */
export function circleMeet(c1: P2, r1: number, c2: P2, r2: number): P2 {
  const d = Math.hypot(c2[0] - c1[0], c2[1] - c1[1]);
  if (d > r1 + r2 || d < Math.abs(r1 - r2)) throw new Error('circles do not meet');
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const ux = (c2[0] - c1[0]) / d;
  const uy = (c2[1] - c1[1]) / d;
  return [c1[0] + a * ux - h * uy, c1[1] + a * uy + h * ux];
}
