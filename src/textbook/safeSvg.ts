const TAGS = new Set(['svg', 'g', 'line', 'path', 'circle', 'polygon', 'polyline', 'rect', 'text']);

/** 読み込んだファイル由来の図も表示するため、自前の図で使う要素だけを通す */
export function safeSvg(svg: unknown): string | undefined {
  if (typeof svg !== 'string' || !svg.startsWith('<svg')) return undefined;
  if (/\son[a-z]+\s*=|href|url\(|javascript:|<!/i.test(svg)) return undefined;
  for (const [, tag] of svg.matchAll(/<\/?\s*([^\s/>]+)/g)) {
    if (!TAGS.has(tag!)) return undefined;
  }
  return svg;
}
