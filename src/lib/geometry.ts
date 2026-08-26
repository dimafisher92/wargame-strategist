import type { Shape } from '../types';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function normalizeBox(x1: number, y1: number, x2: number, y2: number): Box {
  return {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    width: Math.abs(x2 - x1),
    height: Math.abs(y2 - y1),
  };
}

export function boxesIntersect(a: Box, b: Box): boolean {
  return !(a.x > b.x + b.width || a.x + a.width < b.x || a.y > b.y + b.height || a.y + a.height < b.y);
}

/** Приблизительная рамка фигуры в координатах карты — для рамочного выделения. */
export function shapeBox(shape: Shape): Box {
  switch (shape.type) {
    case 'rect':
      return { x: shape.x, y: shape.y, width: shape.width, height: shape.height };
    case 'ellipse':
      return {
        x: shape.x - shape.radiusX,
        y: shape.y - shape.radiusY,
        width: shape.radiusX * 2,
        height: shape.radiusY * 2,
      };
    case 'text':
      return {
        x: shape.x,
        y: shape.y,
        width: Math.max(40, shape.text.length * shape.fontSize * 0.55),
        height: shape.fontSize * 1.4,
      };
    case 'number':
      return {
        x: shape.x - shape.radius,
        y: shape.y - shape.radius,
        width: shape.radius * 2,
        height: shape.radius * 2,
      };
    case 'icon':
      return {
        x: shape.x - shape.size / 2,
        y: shape.y - shape.size / 2,
        width: shape.size,
        height: shape.size,
      };
    default: {
      const xs = shape.points.filter((_, i) => i % 2 === 0);
      const ys = shape.points.filter((_, i) => i % 2 === 1);
      const minX = Math.min(...xs, 0);
      const maxX = Math.max(...xs, 0);
      const minY = Math.min(...ys, 0);
      const maxY = Math.max(...ys, 0);
      return { x: shape.x + minX, y: shape.y + minY, width: maxX - minX, height: maxY - minY };
    }
  }
}

export function isPoly(shape: Shape): shape is Extract<Shape, { points: number[] }> {
  return shape.type === 'pen' || shape.type === 'arrow' || shape.type === 'line' || shape.type === 'polygon';
}
