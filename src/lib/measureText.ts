export const TEXT_FONT = 'Inter, Segoe UI, Roboto, sans-serif';
export const TEXT_LINE_HEIGHT = 1.2;

interface Metrics {
  width: number;
  height: number;
  lines: string[];
}

let ctx: CanvasRenderingContext2D | null = null;
const cache = new Map<string, Metrics>();

function context(): CanvasRenderingContext2D | null {
  if (!ctx) ctx = document.createElement('canvas').getContext('2d');
  return ctx;
}

/** Реальные размеры подписи тем же шрифтом, каким она рисуется на холсте. */
export function measureLabel(text: string, fontSize: number, bold = true): Metrics {
  const lines = (text || '').split('\n');
  const key = `${bold ? 'b' : 'n'}|${fontSize}|${text}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const c = context();
  let width = fontSize * 2;
  if (c) {
    c.font = `${bold ? 'bold ' : ''}${fontSize}px ${TEXT_FONT}`;
    width = Math.max(...lines.map((line) => c.measureText(line).width), 0);
  }
  const metrics: Metrics = {
    width,
    height: lines.length * fontSize * TEXT_LINE_HEIGHT,
    lines,
  };
  cache.set(key, metrics);
  return metrics;
}

/**
 * Веб-шрифт подгружается позже первой отрисовки, поэтому замеры нужно сбросить,
 * иначе подложка останется рассчитанной по запасному шрифту.
 */
export function onFontsReady(cb: () => void): () => void {
  let alive = true;
  document.fonts?.ready.then(() => {
    cache.clear();
    if (alive) cb();
  });
  return () => {
    alive = false;
  };
}
