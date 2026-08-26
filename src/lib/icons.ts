/** Глифы иконок в системе координат 24x24. */
export interface GlyphPart {
  d: string;
  /** true — рисуем обводкой, иначе заливкой */
  stroke?: boolean;
  width?: number;
}

export interface IconDef {
  key: string;
  label: string;
  group: 'Роли' | 'Противник' | 'Тактика';
  parts: GlyphPart[];
}

export const ICONS: IconDef[] = [
  {
    key: 'tank',
    label: 'Танк',
    group: 'Роли',
    parts: [
      { d: 'M12 2.2 20 5.1v6.2c0 4.8-3.3 8.5-8 10.5-4.7-2-8-5.7-8-10.5V5.1L12 2.2Z' },
    ],
  },
  {
    key: 'spear',
    label: 'Копье',
    group: 'Роли',
    parts: [
      { d: 'M21.6 2.4 14.9 4.2l4.9 4.9 1.8-6.7Z' },
      { d: 'M18.4 5.6 4.4 19.6', stroke: true, width: 2.2 },
      { d: 'M12.6 7.6 16.4 11.4', stroke: true, width: 1.6 },
    ],
  },
  {
    key: 'mage',
    label: 'Маг',
    group: 'Роли',
    parts: [
      { d: 'M17.4 2.6a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6Z' },
      { d: 'M15.2 9.6 4.6 20.2', stroke: true, width: 2.2 },
      { d: 'M6.2 3.4v3.6M4.4 5.2h3.6', stroke: true, width: 1.6 },
    ],
  },
  {
    key: 'crossbow',
    label: 'Арба',
    group: 'Роли',
    parts: [
      { d: 'M6.4 4.2a9.6 9.6 0 0 1 0 15.6', stroke: true, width: 2.2 },
      { d: 'M6.4 4.2v15.6', stroke: true, width: 1.4 },
      { d: 'M6.4 12h11.2', stroke: true, width: 2.2 },
      { d: 'M21.4 12 16 9.2v5.6L21.4 12Z' },
    ],
  },
  {
    key: 'gsdagger',
    label: 'ГС\\даг',
    group: 'Роли',
    parts: [
      { d: 'M4.2 20.2 16.4 8', stroke: true, width: 3 },
      { d: 'M21.4 2.8 16 4.2l3.4 3.4 2-4.8Z' },
      { d: 'M13.6 6.4 17.6 10.4', stroke: true, width: 1.5 },
      { d: 'M19.8 20.2 10.4 10.8', stroke: true, width: 2 },
      { d: 'M6.6 6.6 8 10.6l2.6-2.6-4-1.4Z' },
      { d: 'M8.4 13.2 11.6 10', stroke: true, width: 1.4 },
    ],
  },
  {
    key: 'healer',
    label: 'Хил',
    group: 'Роли',
    parts: [
      { d: 'M9.5 2.2h5v5.3h5.3v5H14.5v5.3h-5v-5.3H4.2v-5h5.3V2.2Z' },
    ],
  },
  {
    key: 'enemy',
    label: 'Противник',
    group: 'Противник',
    parts: [
      {
        d: 'M12 1.8c-4.6 0-8.2 3.5-8.2 7.9 0 2.4 1.1 4.5 2.8 5.9v3.5c0 1.2 1 2.1 2.1 2.1h6.6c1.2 0 2.1-.9 2.1-2.1v-3.5c1.7-1.4 2.8-3.5 2.8-5.9 0-4.4-3.6-7.9-8.2-7.9Z',
      },
      { d: 'M9.2 8.2a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2Z', stroke: true, width: 0 },
      { d: 'M14.8 8.2a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2Z', stroke: true, width: 0 },
      { d: 'M10.4 16.6v4.4M13.6 16.6v4.4', stroke: true, width: 1.4 },
    ],
  },
  {
    key: 'boss',
    label: 'Босс / командир',
    group: 'Противник',
    parts: [
      { d: 'M2.6 7.4 7 11.6 12 3.2l5 8.4 4.4-4.2-1.6 12H4.2l-1.6-12Z' },
    ],
  },
  {
    key: 'pull',
    label: 'Точка стягивания',
    group: 'Тактика',
    parts: [
      { d: 'M12 9.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2Z' },
      { d: 'M12 1.8v4.4m0 0-2-2m2 2 2-2', stroke: true, width: 1.7 },
      { d: 'M12 22.2v-4.4m0 0-2 2m2-2 2 2', stroke: true, width: 1.7 },
      { d: 'M1.8 12h4.4m0 0-2-2m2 2-2 2', stroke: true, width: 1.7 },
      { d: 'M22.2 12h-4.4m0 0 2-2m-2 2 2 2', stroke: true, width: 1.7 },
    ],
  },
  {
    key: 'rally',
    label: 'Точка сбора',
    group: 'Тактика',
    parts: [
      { d: 'M4.6 3.4v17.4', stroke: true, width: 2.2 },
      { d: 'M6 4.2h13.4l-2.8 4.1 2.8 4.1H6V4.2Z' },
    ],
  },
  {
    key: 'ban',
    label: 'Не заходить',
    group: 'Тактика',
    parts: [{ d: 'M4.8 4.8 19.2 19.2M19.2 4.8 4.8 19.2', stroke: true, width: 2.8 }],
  },
  {
    key: 'portal',
    label: 'Портал',
    group: 'Тактика',
    parts: [
      { d: 'M12 2.4c3.2 0 5.8 4.3 5.8 9.6S15.2 21.6 12 21.6 6.2 17.3 6.2 12 8.8 2.4 12 2.4Z', stroke: true, width: 1.8 },
      { d: 'M12 6.6c1.6 0 2.9 2.4 2.9 5.4s-1.3 5.4-2.9 5.4S9.1 15 9.1 12s1.3-5.4 2.9-5.4Z', stroke: true, width: 1.6 },
    ],
  },
  {
    key: 'scout',
    label: 'Разведка',
    group: 'Тактика',
    parts: [
      { d: 'M1.6 12S5.4 5.4 12 5.4 22.4 12 22.4 12 18.6 18.6 12 18.6 1.6 12 1.6 12Z', stroke: true, width: 1.8 },
      { d: 'M12 9.2a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6Z' },
    ],
  },
  {
    key: 'group',
    label: 'Группа',
    group: 'Тактика',
    parts: [
      { d: 'M8 4.4a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4Z' },
      { d: 'M16.4 6a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2Z' },
      { d: 'M1.8 20.4c0-3.4 2.8-5.8 6.2-5.8s6.2 2.4 6.2 5.8H1.8Z' },
      { d: 'M15.4 14.8c3.4 0 6.8 1.6 6.8 5.6h-5.6c0-2.1-.6-4-1.2-5.6Z' },
    ],
  },
  {
    key: 'timer',
    label: 'Таймер / фаза',
    group: 'Тактика',
    parts: [
      { d: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Z', stroke: true, width: 1.9 },
      { d: 'M12 7.2V12l3.4 2.2', stroke: true, width: 1.9 },
    ],
  },
  {
    key: 'siege',
    label: 'Осадное орудие',
    group: 'Тактика',
    parts: [
      { d: 'M2.6 15.6h13.6l5.2-6.4 1.8 2.2-4.4 6.4v2.6H2.6v-4.8Z' },
      { d: 'M6.4 8.4a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z', stroke: true, width: 1.6 },
    ],
  },
  {
    key: 'flag',
    label: 'Флаг / цель',
    group: 'Тактика',
    parts: [
      { d: 'M5 2.6v18.8', stroke: true, width: 2.2 },
      { d: 'M6.6 3.4h12.8v9.4H6.6V3.4Z' },
    ],
  },
];

export const ICON_MAP: Record<string, IconDef> = Object.fromEntries(
  ICONS.map((i) => [i.key, i]),
);

/** Ключи из ранних версий планов — чтобы старые маркеры не терялись. */
const LEGACY_ICONS: Record<string, string> = {
  dps: 'gsdagger',
  ranged: 'crossbow',
  support: 'mage',
};

Object.entries(LEGACY_ICONS).forEach(([from, to]) => {
  ICON_MAP[from] = ICON_MAP[to];
});

export function iconLabel(key: string): string {
  return ICON_MAP[key]?.label ?? key;
}
