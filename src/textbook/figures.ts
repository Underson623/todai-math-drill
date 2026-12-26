/** インライン SVG の図。線と文字は currentColor だけを使う（明暗テーマ・白黒印刷で共通） */

export type Pt = [number, number];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const n2 = (v: number) => Math.round(v * 100) / 100;

export interface GeomSpec {
  points: Record<string, Pt>;
  /** 'AB' のように点名2つ、または [点名, 点名] */
  segments?: (string | [string, string])[];
  dashed?: (string | [string, string])[];
  circles?: { c: string; r: number }[];
  /** 立体の底面。手前の半分は実線、奥の半分は破線 */
  ellipses?: { c: string; rx: number; ry: number }[];
  /** 斜線で塗る多角形（点名の列） */
  shade?: string[][];
  /** 直角記号 [頂点, 腕1, 腕2] */
  right?: [string, string, string][];
  /** 線分の中点付近に書く長さなど */
  lengths?: [string, string, string][];
  /** 点名を表示しない点 */
  hidden?: string[];
  /** 自由な位置のラベル */
  texts?: { at: Pt; text: string }[];
  width?: number;
  alt: string;
}

const pair = (s: string | [string, string]): [string, string] =>
  typeof s === 'string' ? [s[0]!, s[1]!] : s;

/** 数学座標（y 上向き）の点から図形を描く */
export function geom(spec: GeomSpec): string {
  const pts = spec.points;
  const at = (name: string): Pt => {
    const p = pts[name];
    if (!p) throw new Error(`unknown point ${name}`);
    return p;
  };
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [x, y] of Object.values(pts)) {
    xs.push(x);
    ys.push(y);
  }
  for (const c of spec.circles ?? []) {
    const [x, y] = at(c.c);
    xs.push(x - c.r, x + c.r);
    ys.push(y - c.r, y + c.r);
  }
  for (const e of spec.ellipses ?? []) {
    const [x, y] = at(e.c);
    xs.push(x - e.rx, x + e.rx);
    ys.push(y - e.ry, y + e.ry);
  }
  const minX = Math.min(...xs);
  const maxY = Math.max(...ys);
  const spanX = Math.max(...xs) - minX || 1;
  const spanY = maxY - Math.min(...ys) || 1;
  const width = spec.width ?? 240;
  const pad = 22;
  const scale = Math.min((width - pad * 2) / spanX, 170 / spanY);
  const height = n2(spanY * scale + pad * 2);
  const offX = (width - spanX * scale) / 2;
  const sx = (p: Pt) => n2(offX + (p[0] - minX) * scale);
  const sy = (p: Pt) => n2(pad + (maxY - p[1]) * scale);
  const names = Object.keys(pts);
  const cx = names.reduce((s, k) => s + sx(at(k)), 0) / names.length;
  const cy = names.reduce((s, k) => s + sy(at(k)), 0) / names.length;

  const out: string[] = [];
  const line = (s: string | [string, string], dash: boolean) => {
    const [a, b] = pair(s);
    out.push(
      `<line x1="${sx(at(a))}" y1="${sy(at(a))}" x2="${sx(at(b))}" y2="${sy(at(b))}" stroke="currentColor" stroke-width="1.4"${dash ? ' stroke-dasharray="4 3"' : ''}/>`,
    );
  };
  for (const poly of spec.shade ?? []) {
    const d = poly.map((k) => `${sx(at(k))},${sy(at(k))}`);
    out.push(`<polygon points="${d.join(' ')}" fill="currentColor" fill-opacity="0.14"/>`);
  }
  for (const c of spec.circles ?? []) {
    out.push(
      `<circle cx="${sx(at(c.c))}" cy="${sy(at(c.c))}" r="${n2(c.r * scale)}" fill="none" stroke="currentColor" stroke-width="1.4"/>`,
    );
  }
  for (const e of spec.ellipses ?? []) {
    const x = sx(at(e.c));
    const y = sy(at(e.c));
    const rx = n2(e.rx * scale);
    const ry = n2(e.ry * scale);
    const half = (sweep: 0 | 1, dash: boolean) =>
      out.push(
        `<path d="M${n2(x - rx)} ${y} A${rx} ${ry} 0 0 ${sweep} ${n2(x + rx)} ${y}" fill="none" stroke="currentColor" stroke-width="1.4"${dash ? ' stroke-dasharray="4 3"' : ''}/>`,
      );
    half(0, false);
    half(1, true);
  }
  for (const s of spec.segments ?? []) line(s, false);
  for (const s of spec.dashed ?? []) line(s, true);
  for (const [v, a, b] of spec.right ?? []) {
    const unit = (to: string): Pt => {
      const dx = sx(at(to)) - sx(at(v));
      const dy = sy(at(to)) - sy(at(v));
      const len = Math.hypot(dx, dy) || 1;
      return [(dx / len) * 8, (dy / len) * 8];
    };
    const u = unit(a);
    const w = unit(b);
    const x = sx(at(v));
    const y = sy(at(v));
    out.push(
      `<path d="M${n2(x + u[0])} ${n2(y + u[1])} L${n2(x + u[0] + w[0])} ${n2(y + u[1] + w[1])} L${n2(x + w[0])} ${n2(y + w[1])}" fill="none" stroke="currentColor" stroke-width="1"/>`,
    );
  }
  const label = (x: number, y: number, text: string, bold = false) =>
    out.push(
      `<text x="${n2(x)}" y="${n2(y)}" text-anchor="middle" dominant-baseline="central" font-size="11"${bold ? ' font-weight="700"' : ''} fill="currentColor">${esc(text)}</text>`,
    );
  for (const [a, b, text] of spec.lengths ?? []) {
    const mx = (sx(at(a)) + sx(at(b))) / 2;
    const my = (sy(at(a)) + sy(at(b))) / 2;
    let nx = -(sy(at(b)) - sy(at(a)));
    let ny = sx(at(b)) - sx(at(a));
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    if (nx * (mx - cx) + ny * (my - cy) < 0) {
      nx = -nx;
      ny = -ny;
    }
    const off = 8 + Math.abs(nx) * text.length * 2.6;
    label(mx + nx * off, my + ny * off, text);
  }
  const hidden = new Set(spec.hidden ?? []);
  const edges = [...(spec.segments ?? []), ...(spec.dashed ?? [])].map((s) => {
    const [a, b] = pair(s);
    return [sx(at(a)), sy(at(a)), sx(at(b)), sy(at(b))] as const;
  });
  const placed: Pt[] = [];
  /** 点名を (x, y) に置いたときの、線・円・ほかの点や点名までの余白 */
  const room = (x: number, y: number, own: string) => {
    let d = Infinity;
    for (const [x1, y1, x2, y2] of edges) {
      const len = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1;
      const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / len));
      d = Math.min(d, Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1)));
    }
    for (const c of spec.circles ?? []) {
      d = Math.min(d, Math.abs(Math.hypot(x - sx(at(c.c)), y - sy(at(c.c))) - c.r * scale));
    }
    for (const name of names) {
      if (name !== own && !hidden.has(name)) d = Math.min(d, Math.hypot(x - sx(at(name)), y - sy(at(name))) - 2);
    }
    for (const [px, py] of placed) d = Math.min(d, Math.hypot(x - px, y - py) - 3);
    return d;
  };
  for (const name of names) {
    if (hidden.has(name)) continue;
    const x = sx(at(name));
    const y = sy(at(name));
    const outward = Math.hypot(x - cx, y - cy) < 1 ? -Math.PI / 4 : Math.atan2(y - cy, x - cx);
    const spot = (angle: number, r: number): Pt => [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
    // 図の中心から外向きが基本。線に近いときは、まわりで余白の大きい向きへ移す
    let best = spot(outward, 11);
    if (room(best[0], best[1], name) < 6.5) {
      let score = -Infinity;
      for (const r of [11, 13]) {
        for (let k = -11; k <= 12; k += 1) {
          const p = spot(outward + (k * Math.PI) / 12, r);
          const value = Math.min(room(p[0], p[1], name), 8) - Math.abs(k) * 0.04 - (r - 11) * 0.2;
          if (value > score) [score, best] = [value, p];
        }
      }
    }
    placed.push(best);
    out.push(`<circle cx="${x}" cy="${y}" r="1.8" fill="currentColor"/>`);
    label(best[0], best[1], name, true);
  }
  for (const t of spec.texts ?? []) label(sx(t.at), sy(t.at), t.text);
  return svg(width, height, spec.alt, out.join(''));
}

/** 文字の横幅の見積もり。全角は 1 文字分、英数記号は 0.62 文字分 */
export const textWidth = (text: string, size: number) =>
  [...text].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 1 : 0.62), 0) * size;

/** 図からはみ出すラベルがあれば、切れないように表示範囲を広げる */
function svg(w: number, h: number, alt: string, body: string): string {
  let left = 0;
  let right = w;
  for (const m of body.matchAll(/<text x="([-\d.]+)" y="[-\d.]+"([^>]*)>([^<]*)<\/text>/g)) {
    const x = Number(m[1]);
    const size = Number(/font-size="(\d+)"/.exec(m[2]!)?.[1] ?? 11);
    const anchor = /text-anchor="(\w+)"/.exec(m[2]!)?.[1] ?? 'start';
    const width = textWidth(m[3]!, size);
    const start = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
    left = Math.min(left, Math.floor(start - 2));
    right = Math.max(right, Math.ceil(start + width + 2));
  }
  const total = right - left;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} 0 ${total} ${h}" width="${total}" height="${h}" role="img" aria-label="${esc(alt)}">${body}</svg>`;
}

export interface PlotSpec {
  x: [number, number];
  y: [number, number];
  /** y = a x² （from〜to は実線で描く範囲） */
  parabolas?: { a: number; from?: number; to?: number; label?: string }[];
  lines?: { m: number; n: number; label?: string; dashed?: boolean }[];
  /** place はラベルを置く向き。省くと右上（右端では左上） */
  points?: { at: Pt; label?: string; place?: 'ne' | 'nw' | 'se' | 'sw' | 's' | 'w' }[];
  /** 斜線で塗る多角形 */
  shade?: Pt[];
  /** 破線の長方形（変域の箱） */
  box?: [number, number, number, number];
  /** 原点の O を右下に置く（左下を直線が通る図） */
  originRight?: boolean;
  alt: string;
}

/** 座標平面。x と y の縮尺は別々に決める */
export function plot(spec: PlotSpec): string {
  const W = 240;
  const H = 180;
  const pad = 14;
  const [x0, x1] = spec.x;
  const [y0, y1] = spec.y;
  const sx = (x: number) => n2(pad + ((x - x0) / (x1 - x0)) * (W - pad * 2));
  const sy = (y: number) => n2(H - pad - ((y - y0) / (y1 - y0)) * (H - pad * 2));
  const out: string[] = [];
  const text = (x: number, y: number, t: string, anchor = 'start') =>
    out.push(
      `<text x="${n2(x)}" y="${n2(y)}" text-anchor="${anchor}" font-size="10" fill="currentColor">${esc(t)}</text>`,
    );
  const path = (d: string, width: number, dash?: string) =>
    out.push(
      `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`,
    );
  if (spec.shade) {
    out.push(
      `<polygon points="${spec.shade.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')}" fill="currentColor" fill-opacity="0.14"/>`,
    );
  }
  path(`M${pad - 8} ${sy(0)} H${W - 8}`, 0.9);
  path(`M${sx(0)} ${H - pad + 8} V8`, 0.9);
  path(`M${W - 13} ${sy(0) - 3} L${W - 8} ${sy(0)} L${W - 13} ${sy(0) + 3}`, 0.9);
  path(`M${sx(0) - 3} 13 L${sx(0)} 8 L${sx(0) + 3} 13`, 0.9);
  text(W - 9, sy(0) - 5, 'x');
  text(sx(0) + 6, 13, 'y');
  text(sx(0) + (spec.originRight ? 4 : -4), sy(0) + 11, 'O', spec.originRight ? 'start' : 'end');
  if (spec.box) {
    const [bx0, bx1, by0, by1] = spec.box;
    path(`M${sx(bx0)} ${sy(by0)} H${sx(bx1)} V${sy(by1)} H${sx(bx0)} Z`, 0.9, '4 3');
  }
  const curve = (a: number, from: number, to: number) => {
    const d: string[] = [];
    for (let i = 0; i <= 48; i += 1) {
      const x = from + ((to - from) * i) / 48;
      const y = a * x * x;
      if (y < y0 - 1e-9 || y > y1 + 1e-9) continue;
      d.push(`${d.length === 0 ? 'M' : 'L'}${sx(x)} ${sy(y)}`);
    }
    return d.join(' ');
  };
  for (const p of spec.parabolas ?? []) {
    const reach = Math.sqrt(Math.max(0, (p.a > 0 ? y1 : y0) / p.a));
    const lo = Math.max(x0, -reach);
    const hi = Math.min(x1, reach);
    if (p.from !== undefined && p.to !== undefined) {
      path(curve(p.a, lo, hi), 1, '2.5 2.5');
      path(curve(p.a, p.from, p.to), 2.2);
    } else {
      path(curve(p.a, lo, hi), 1.6);
    }
    if (p.label) text(sx(hi) - 2, sy(p.a * hi * hi) + (p.a > 0 ? 10 : -4), p.label, 'end');
  }
  for (const l of spec.lines ?? []) {
    let lo = x0;
    let hi = x1;
    if (l.m !== 0) {
      const a = (y0 - l.n) / l.m;
      const b = (y1 - l.n) / l.m;
      lo = Math.max(lo, Math.min(a, b));
      hi = Math.min(hi, Math.max(a, b));
    }
    path(`M${sx(lo)} ${sy(l.m * lo + l.n)} L${sx(hi)} ${sy(l.m * hi + l.n)}`, 1.4, l.dashed ? '5 3' : undefined);
    if (l.label) text(sx(hi) - 2, sy(l.m * hi + l.n) + (l.m >= 0 ? 10 : -4), l.label, 'end');
  }
  for (const p of spec.points ?? []) {
    const [x, y] = p.at;
    out.push(`<circle cx="${sx(x)}" cy="${sy(y)}" r="2.8" fill="currentColor"/>`);
    if (p.label) {
      const place = p.place ?? (sx(x) < W * 0.72 ? 'ne' : 'nw');
      const dx = place === 's' ? 0 : place === 'w' ? -7 : place.endsWith('e') ? 5 : -5;
      const dy = place.startsWith('n') ? -5 : place === 'w' ? 1 : 13;
      text(sx(x) + dx, sy(y) + dy, p.label, place === 's' ? 'middle' : dx > 0 ? 'start' : 'end');
    }
  }
  return svg(W, H, spec.alt, out.join(''));
}

/** 帯グラフ（割合）。parts の比で区切る */
export function tape(rows: { label: string; parts: { size: number; text: string; shade?: boolean }[] }[], alt: string): string {
  const W = 240;
  const out: string[] = [];
  const total = Math.max(...rows.map((r) => r.parts.reduce((s, p) => s + p.size, 0)));
  rows.forEach((row, i) => {
    const y = 16 + i * 40;
    let x = 4;
    out.push(`<text x="4" y="${y - 4}" font-size="10" fill="currentColor">${esc(row.label)}</text>`);
    for (const p of row.parts) {
      const w = (p.size / total) * (W - 8);
      out.push(
        `<rect x="${n2(x)}" y="${y}" width="${n2(w)}" height="20" fill="currentColor" fill-opacity="${p.shade ? 0.18 : 0}" stroke="currentColor" stroke-width="1.2"/>`,
        `<text x="${n2(x + w / 2)}" y="${y + 14}" text-anchor="middle" font-size="10" fill="currentColor">${esc(p.text)}</text>`,
      );
      x += w;
    }
  });
  return svg(W, rows.length * 40 + 2, alt, out.join(''));
}

/** マス目（さいころの表など）。mark が真のマスを塗る */
export function grid(n: number, mark: (i: number, j: number) => boolean, alt: string): string {
  const s = 22;
  const W = s * (n + 1);
  const out: string[] = [];
  for (let i = 0; i <= n; i += 1) {
    for (let j = 0; j <= n; j += 1) {
      const head = i === 0 || j === 0;
      const hit = !head && mark(i, j);
      out.push(
        `<rect x="${j * s}" y="${i * s}" width="${s}" height="${s}" fill="currentColor" fill-opacity="${hit ? 0.22 : 0}" stroke="currentColor" stroke-width="0.8"/>`,
      );
      const t = head ? (i + j === 0 ? '' : String(i + j)) : hit ? '○' : '';
      if (t) {
        out.push(
          `<text x="${j * s + s / 2}" y="${i * s + 15}" text-anchor="middle" font-size="11"${head ? ' font-weight="700"' : ''} fill="currentColor">${t}</text>`,
        );
      }
    }
  }
  return svg(W + 1, W + 1, alt, out.join(''));
}
