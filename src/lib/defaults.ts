import type { DrawStyle, Party, Plan, Scene } from '../types';
import { uid } from './id';
import { PALETTE } from './palette';

export const PARTY_COLORS = [
  '#ff3b30',
  '#ff9500',
  '#ffd60a',
  '#7cf03a',
  '#22d3ee',
  '#2f80ff',
  '#a855f7',
  '#ff5fa2',
];

export function createParty(number: number): Party {
  return {
    id: uid('party'),
    number,
    name: `Пати ${number}`,
    color: PARTY_COLORS[(number - 1) % PARTY_COLORS.length],
    members: [],
    note: '',
  };
}

export function createScene(name: string, mapId: string | null = null): Scene {
  return { id: uid('scene'), name, note: '', mapId, shapes: [] };
}

export function createPlan(name = 'Новый план'): Plan {
  const scene = createScene('Шаг 1');
  return {
    id: uid('plan'),
    name,
    description: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    parties: [1, 2, 3, 4].map(createParty),
    scenes: [scene],
    activeSceneId: scene.id,
    legend: { visible: true, x: 24, y: 24, showRoles: true, showParties: true },
  };
}

export const DEFAULT_STYLE: DrawStyle = {
  color: PALETTE[0].value,
  strokeWidth: 7,
  opacity: 1,
  fillOpacity: 0,
  dash: false,
  animated: false,
  fontSize: 34,
  iconSize: 46,
  numberRadius: 26,
  icon: 'tank',
  tension: 0.4,
  iconRoleColor: true,
};
