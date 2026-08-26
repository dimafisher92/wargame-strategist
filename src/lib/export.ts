import { stageRef } from './stageRef';

export interface ExportOptions {
  format: 'png' | 'jpeg';
  scale: number;
  title: string;
  subtitle: string;
  note: string;
  showTitle: boolean;
  showNote: boolean;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  text.split('\n').forEach((paragraph) => {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push('');
      return;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width > maxWidth) {
        lines.push(current);
        current = words[i];
      } else {
        current = candidate;
      }
    }
    lines.push(current);
  });
  return lines;
}

/** Снимок карты вместе с рисунками в исходном разрешении карты. */
export async function renderBoard(scale: number): Promise<HTMLCanvasElement> {
  const stage = stageRef.stage;
  if (!stage) throw new Error('Холст ещё не готов');
  const { board, view } = stageRef;
  const ui = stageRef.uiLayer;
  const uiVisible = ui?.visible() ?? false;
  ui?.visible(false);
  stage.scale({ x: 1, y: 1 });
  stage.position({ x: 0, y: 0 });
  stage.draw();
  const canvas = stage.toCanvas({
    x: 0,
    y: 0,
    width: board.width,
    height: board.height,
    pixelRatio: scale,
  }) as HTMLCanvasElement;
  stage.scale({ x: view.scale, y: view.scale });
  stage.position({ x: view.x, y: view.y });
  if (ui) ui.visible(uiVisible);
  stage.draw();
  return canvas;
}

export async function renderExport(options: ExportOptions): Promise<HTMLCanvasElement> {
  const board = await renderBoard(options.scale);
  const hasTitle = options.showTitle && Boolean(options.title || options.subtitle);
  const hasNote = options.showNote && Boolean(options.note.trim());
  if (!hasTitle && !hasNote) return board;

  const unit = Math.max(1, board.width / 1400);
  const pad = 28 * unit;
  const titleSize = 40 * unit;
  const subSize = 26 * unit;
  const noteSize = 24 * unit;

  const measure = document.createElement('canvas').getContext('2d');
  if (!measure) return board;
  measure.font = `${noteSize}px Inter, Segoe UI, Roboto, sans-serif`;
  const noteLines = hasNote ? wrapLines(measure, options.note.trim(), board.width - pad * 2) : [];

  const headerHeight = hasTitle ? pad * 1.6 + titleSize + (options.subtitle ? subSize * 1.3 : 0) : 0;
  const footerHeight = hasNote ? pad * 1.4 + noteLines.length * noteSize * 1.4 : 0;

  const out = document.createElement('canvas');
  out.width = board.width;
  out.height = board.height + headerHeight + footerHeight;
  const ctx = out.getContext('2d');
  if (!ctx) return board;

  ctx.fillStyle = '#0b0e13';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(board, 0, headerHeight);

  if (hasTitle) {
    ctx.fillStyle = '#f2f5fb';
    ctx.textBaseline = 'top';
    ctx.font = `bold ${titleSize}px Inter, Segoe UI, Roboto, sans-serif`;
    ctx.fillText(options.title, pad, pad * 0.7);
    if (options.subtitle) {
      ctx.fillStyle = '#8fa0bd';
      ctx.font = `${subSize}px Inter, Segoe UI, Roboto, sans-serif`;
      ctx.fillText(options.subtitle, pad, pad * 0.7 + titleSize * 1.15);
    }
  }

  if (hasNote) {
    ctx.fillStyle = '#dce4f2';
    ctx.textBaseline = 'top';
    ctx.font = `${noteSize}px Inter, Segoe UI, Roboto, sans-serif`;
    noteLines.forEach((line, i) => {
      ctx.fillText(line, pad, headerHeight + board.height + pad * 0.7 + i * noteSize * 1.4);
    });
  }

  return out;
}

export function canvasToBlob(canvas: HTMLCanvasElement, format: 'png' | 'jpeg'): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Не удалось создать изображение'))),
      format === 'png' ? 'image/png' : 'image/jpeg',
      format === 'png' ? undefined : 0.92,
    );
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function copyCanvasToClipboard(canvas: HTMLCanvasElement): Promise<void> {
  const blob = await canvasToBlob(canvas, 'png');
  const anyWindow = window as unknown as { ClipboardItem?: typeof ClipboardItem };
  if (!navigator.clipboard || !anyWindow.ClipboardItem) {
    throw new Error('Браузер не поддерживает копирование картинки в буфер');
  }
  await navigator.clipboard.write([new anyWindow.ClipboardItem({ 'image/png': blob })]);
}

const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
  х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

/** Браузеры теряют не-ASCII имена файлов, поэтому кириллицу транслитерируем. */
export function safeFileName(name: string): string {
  const translit = name
    .trim()
    .toLowerCase()
    .split('')
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join('');
  return (
    translit
      .replace(/[^a-z0-9._-]+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 80) || 'plan'
  );
}
