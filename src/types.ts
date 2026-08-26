export type Role = 'tank' | 'spear' | 'mage' | 'crossbow' | 'gsdagger' | 'healer';

export type ShapeType =
  | 'pen'
  | 'arrow'
  | 'line'
  | 'polygon'
  | 'rect'
  | 'ellipse'
  | 'text'
  | 'number'
  | 'icon';

export interface BaseShape {
  id: string;
  type: ShapeType;
  /** Позиция в системе координат картинки карты. */
  x: number;
  y: number;
  color: string;
  strokeWidth: number;
  opacity: number;
  /** Заливка (0 — без заливки), цветом shape.color. */
  fillOpacity: number;
  dash: boolean;
  animated: boolean;
  rotation: number;
}

export interface PolyShape extends BaseShape {
  type: 'pen' | 'arrow' | 'line' | 'polygon';
  /** Точки относительно x/y: [x1,y1,x2,y2,...] */
  points: number[];
  tension: number;
  /** Стрелка на конце (для arrow), на обоих концах — опция. */
  doubleHead?: boolean;
}

export interface RectShape extends BaseShape {
  type: 'rect';
  width: number;
  height: number;
  cornerRadius: number;
}

export interface EllipseShape extends BaseShape {
  type: 'ellipse';
  radiusX: number;
  radiusY: number;
}

export interface TextShape extends BaseShape {
  type: 'text';
  text: string;
  fontSize: number;
  background: boolean;
}

export interface NumberShape extends BaseShape {
  type: 'number';
  value: number;
  radius: number;
  partyId: string | null;
  label: string;
}

export interface IconShape extends BaseShape {
  type: 'icon';
  icon: string;
  size: number;
  label: string;
}

export type Shape =
  | PolyShape
  | RectShape
  | EllipseShape
  | TextShape
  | NumberShape
  | IconShape;

export interface PartyMember {
  id: string;
  role: Role;
  name: string;
}

export interface Party {
  id: string;
  number: number;
  name: string;
  color: string;
  members: PartyMember[];
  note: string;
}

export interface Scene {
  id: string;
  name: string;
  note: string;
  mapId: string | null;
  shapes: Shape[];
}

export interface Plan {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  parties: Party[];
  scenes: Scene[];
  activeSceneId: string;
  legend: {
    visible: boolean;
    x: number;
    y: number;
    showRoles: boolean;
    showParties: boolean;
  };
}

export interface MapAsset {
  id: string;
  name: string;
  /** data: URL или путь до файла в /maps */
  src: string;
  width: number;
  height: number;
  builtin: boolean;
  createdAt: number;
}

export type Tool =
  | 'select'
  | 'hand'
  | 'pen'
  | 'arrow'
  | 'curve'
  | 'line'
  | 'rect'
  | 'ellipse'
  | 'polygon'
  | 'text'
  | 'number'
  | 'icon'
  | 'erase';

export interface DrawStyle {
  color: string;
  strokeWidth: number;
  opacity: number;
  fillOpacity: number;
  dash: boolean;
  animated: boolean;
  fontSize: number;
  iconSize: number;
  numberRadius: number;
  icon: string;
  tension: number;
  /** Иконки классов красить в цвет класса из легенды. */
  iconRoleColor: boolean;
}
