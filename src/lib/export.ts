import { stageRef } from './stageRef';

export interface PartyLine {
  number: number;
  name: string;
  color: string;
  composition: string;
  note: string;
}

export interface ExportOptions {
  format: 'png' | 'jpeg';
  scale: number;
  title: string;
  subtitle: string;
  note: string;
  showTitle: boolean;
  showNote: boolean;
  showParties: boolean;
  parties: PartyLine[];
}

const FONT = 'Inter, Segoe UI, Roboto, sans-serif';
/** Блок с задачами пати не должен занимать больше этой доли высоты карты. */
const PARTY_BLOCK_MAX_RATIO = 0.32;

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

interface PartyItem {
  party: PartyLine;
  lines: string[];
  height: number;
}

interface PartyLayout {
  scale: number;
  columns: PartyItem[][];
  columnWidth: number;
  gap: number;
  indent: number;
  nameSize: number;
  noteSize: number;
  rowGap: number;
  height: number;
}

/** Раскладка списка задач: одна или две колонки, высота считается заранее. */
function layoutParties(
  ctx: CanvasRenderingContext2D,
  parties: PartyLine[],
  contentWidth: number,
  unit: number,
  scale: number,
): PartyLayout {
  const nameSize = 26 * unit * scale;
  const noteSize = 23 * unit * scale;
  const rowGap = 16 * unit * scale;
  const gap = 40 * unit * scale;
  const designWidth = contentWidth / unit;
  const cols = designWidth > 1150 && parties.length > 5 ? 3 : designWidth > 820 && parties.length > 2 ? 2 : 1;
  const columnWidth = (contentWidth - gap * (cols - 1)) / cols;
  const indent = 44 * unit * scale;

  ctx.font = `${noteSize}px ${FONT}`;
  const items: PartyItem[] = parties.map((party) => {
    const lines = party.note.trim() ? wrapLines(ctx, party.note.trim(), columnWidth - indent) : [];
    return {
      party,
      lines,
      height: nameSize * 1.3 + lines.length * noteSize * 1.35 + rowGap,
    };
  });

  const total = items.reduce((sum, item) => sum + item.height, 0);
  const columns: PartyItem[][] = Array.from({ length: cols }, () => []);
  let filled = 0;
  let current = 0;
  items.forEach((item) => {
    if (current < cols - 1 && filled >= (total / cols) * (current + 1)) current += 1;
    columns[current].push(item);
    filled += item.height;
  });

  const height = Math.max(...columns.map((col) => col.reduce((sum, i) => sum + i.height, 0)), 0);
  return { scale, columns, columnWidth, gap, indent, nameSize, noteSize, rowGap, height };
}

/** Подбирает масштаб текста так, чтобы список не задавил карту по высоте. */
function fitPartyLayout(
  ctx: CanvasRenderingContext2D,
  parties: PartyLine[],
  contentWidth: number,
  unit: number,
  maxHeight: number,
): PartyLayout {
  let scale = 1;
  let layout = layoutParties(ctx, parties, contentWidth, unit, scale);
  for (let i = 0; i < 5 && layout.height > maxHeight && scale > 0.56; i += 1) {
    scale = Math.max(0.55, scale * Math.sqrt(maxHeight / layout.height));
    layout = layoutParties(ctx, parties, contentWidth, unit, scale);
  }
  return layout;
}

function drawParties(
  ctx: CanvasRenderingContext2D,
  layout: PartyLayout,
  x: number,
  y: number,
  unit: number,
) {
  const { columns, columnWidth, gap, indent, nameSize, noteSize, rowGap } = layout;
  ctx.textBaseline = 'top';
  columns.forEach((column, colIndex) => {
    let cursor = y;
    const colX = x + colIndex * (columnWidth + gap);
    column.forEach(({ party, lines }) => {
      const radius = nameSize * 0.62;
      ctx.beginPath();
      ctx.fillStyle = party.color;
      ctx.arc(colX + radius, cursor + radius * 0.95, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = contrastOn(party.color);
      ctx.font = `bold ${radius * 1.15}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(party.number), colX + radius, cursor + radius * 0.35);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#f2f5fb';
      ctx.font = `bold ${nameSize}px ${FONT}`;
      ctx.fillText(party.name, colX + indent, cursor);
      if (party.composition) {
        const nameWidth = ctx.measureText(`${party.name} `).width;
        ctx.fillStyle = '#8fa0bd';
        ctx.font = `${nameSize * 0.85}px ${FONT}`;
        ctx.fillText(`· ${party.composition}`, colX + indent + nameWidth, cursor + nameSize * 0.12);
      }

      ctx.fillStyle = '#dce4f2';
      ctx.font = `${noteSize}px ${FONT}`;
      lines.forEach((line, i) => {
        ctx.fillText(line, colX + indent, cursor + nameSize * 1.3 + i * noteSize * 1.35);
      });

      cursor += nameSize * 1.3 + lines.length * noteSize * 1.35 + rowGap;
    });
  });
  ctx.textAlign = 'left';
  void unit;
}

function contrastOn(hex: string): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6 ? '#101216' : '#ffffff';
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
  const parties = options.showParties
    ? options.parties.filter((p) => p.note.trim() || p.composition)
    : [];
  const hasTitle = options.showTitle && Boolean(options.title || options.subtitle);
  const hasNote = options.showNote && Boolean(options.note.trim());
  const hasParties = parties.length > 0;
  if (!hasTitle && !hasNote && !hasParties) return board;

  // размеры текста считаем от натуральной ширины карты, иначе при экспорте 0.5x/2x
  // подписи «плавают» относительно карты
  const natural = board.width / (options.scale || 1);
  const unit = Math.max(0.6, natural / 1400) * (options.scale || 1);
  const pad = 28 * unit;
  const titleSize = 40 * unit;
  const subSize = 26 * unit;
  const noteSize = 24 * unit;
  const contentWidth = board.width - pad * 2;

  const measure = document.createElement('canvas').getContext('2d');
  if (!measure) return board;

  measure.font = `${noteSize}px ${FONT}`;
  const noteLines = hasNote ? wrapLines(measure, options.note.trim(), contentWidth) : [];

  const partyLayout = hasParties
    ? fitPartyLayout(measure, parties, contentWidth, unit, board.height * PARTY_BLOCK_MAX_RATIO)
    : null;

  const headerHeight = hasTitle ? pad * 1.6 + titleSize + (options.subtitle ? subSize * 1.3 : 0) : 0;
  const noteHeight = hasNote ? pad * 1.4 + noteLines.length * noteSize * 1.4 : 0;
  const partyHeight = partyLayout ? pad * 1.5 + partyLayout.height : 0;
  const footerHeight = noteHeight + partyHeight + (noteHeight || partyHeight ? pad * 0.4 : 0);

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
    ctx.font = `bold ${titleSize}px ${FONT}`;
    ctx.fillText(options.title, pad, pad * 0.7);
    if (options.subtitle) {
      ctx.fillStyle = '#8fa0bd';
      ctx.font = `${subSize}px ${FONT}`;
      ctx.fillText(options.subtitle, pad, pad * 0.7 + titleSize * 1.15);
    }
  }

  let cursorY = headerHeight + board.height + pad * 0.7;

  if (hasNote) {
    ctx.fillStyle = '#dce4f2';
    ctx.textBaseline = 'top';
    ctx.font = `${noteSize}px ${FONT}`;
    noteLines.forEach((line, i) => {
      ctx.fillText(line, pad, cursorY + i * noteSize * 1.4);
    });
    cursorY += noteLines.length * noteSize * 1.4 + pad * 0.7;
  }

  if (partyLayout) {
    if (hasNote) {
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = Math.max(1, unit);
      ctx.beginPath();
      ctx.moveTo(pad, cursorY);
      ctx.lineTo(board.width - pad, cursorY);
      ctx.stroke();
      cursorY += pad * 0.7;
    }
    drawParties(ctx, partyLayout, pad, cursorY, unit);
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
