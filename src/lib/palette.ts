export const PALETTE: { name: string; value: string }[] = [
  { name: 'Красный', value: '#ff3b30' },
  { name: 'Оранжевый', value: '#ff9500' },
  { name: 'Жёлтый', value: '#ffd60a' },
  { name: 'Салатовый', value: '#7cf03a' },
  { name: 'Зелёный', value: '#1fbf5a' },
  { name: 'Бирюзовый', value: '#22d3ee' },
  { name: 'Синий', value: '#2f80ff' },
  { name: 'Фиолетовый', value: '#a855f7' },
  { name: 'Розовый', value: '#ff5fa2' },
  { name: 'Белый', value: '#ffffff' },
  { name: 'Чёрный', value: '#111111' },
];

export const ROLE_COLORS: Record<string, string> = {
  tank: '#2f80ff',
  dps: '#ff5fa2',
  healer: '#1fbf5a',
  ranged: '#ffd60a',
  support: '#a855f7',
};

export const ROLE_LABELS: Record<string, string> = {
  tank: 'Танк',
  dps: 'ДД',
  healer: 'Хил',
  ranged: 'Дальний ДД',
  support: 'Саппорт',
};

export const ROLE_ICONS: Record<string, string> = {
  tank: 'tank',
  dps: 'dps',
  healer: 'healer',
  ranged: 'ranged',
  support: 'support',
};

/** #rrggbb + alpha -> rgba() */
export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Тёмный или светлый текст поверх заданного цвета. */
export function contrastText(hex: string): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.6 ? '#101216' : '#ffffff';
}
