import { memo } from 'react';
import { Arrow, Circle, Ellipse, Group, Line, Path, Rect, Text } from 'react-konva';
import type Konva from 'konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import type { Party, Shape } from '../../types';
import { ICON_MAP } from '../../lib/icons';
import { contrastText, withAlpha } from '../../lib/palette';
import { TEXT_FONT, TEXT_LINE_HEIGHT, measureLabel } from '../../lib/measureText';

interface Props {
  shape: Shape;
  parties: Party[];
  draggable: boolean;
  listening: boolean;
  onSelect?: (e: KonvaEventObject<MouseEvent>) => void;
  onDragStart?: (e: KonvaEventObject<DragEvent>) => void;
  onDragMove?: (e: KonvaEventObject<DragEvent>) => void;
  onDragEnd?: (e: KonvaEventObject<DragEvent>) => void;
  onDblClick?: (e: KonvaEventObject<MouseEvent>) => void;
  onMouseEnter?: (e: KonvaEventObject<MouseEvent>) => void;
  register?: (id: string, node: Konva.Node | null) => void;
}

function dashFor(shape: Shape): number[] | undefined {
  if (!shape.dash && !shape.animated) return undefined;
  const w = Math.max(2, shape.strokeWidth);
  return [w * 2.2, w * 1.8];
}

function ShapeNode({
  shape,
  parties,
  draggable,
  listening,
  onSelect,
  onDragStart,
  onDragMove,
  onDragEnd,
  onDblClick,
  onMouseEnter,
  register,
}: Props) {
  // анимация пунктира есть только у линейных фигур — группы (номера, иконки) её не поддерживают
  const strokeShape =
    shape.type === 'pen' ||
    shape.type === 'arrow' ||
    shape.type === 'line' ||
    shape.type === 'polygon' ||
    shape.type === 'rect' ||
    shape.type === 'ellipse';
  const animatedName = shape.animated && strokeShape ? 'dash-anim' : '';
  const common = {
    id: shape.id,
    name: `shape ${animatedName}`,
    x: shape.x,
    y: shape.y,
    rotation: shape.rotation,
    opacity: shape.opacity,
    draggable,
    listening,
    perfectDrawEnabled: false,
    onMouseDown: onSelect,
    onDragStart,
    onDragMove,
    onDragEnd,
    onDblClick,
    onMouseEnter,
    ref: (node: Konva.Node | null) => register?.(shape.id, node),
  };

  const strokeCommon = {
    stroke: shape.color,
    strokeWidth: shape.strokeWidth,
    dash: dashFor(shape),
    dashEnabled: Boolean(dashFor(shape)),
    lineCap: 'round' as const,
    lineJoin: 'round' as const,
    shadowColor: '#000000',
    shadowBlur: 6,
    shadowOpacity: 0.45,
    shadowForStrokeEnabled: true,
    perfectDrawEnabled: false,
    hitStrokeWidth: Math.max(20, shape.strokeWidth * 2),
  };

  switch (shape.type) {
    case 'pen':
      return <Line {...common} {...strokeCommon} points={shape.points} tension={0.35} bezier={false} />;

    case 'line':
      return <Line {...common} {...strokeCommon} points={shape.points} tension={shape.tension} />;

    case 'arrow':
      return (
        <Arrow
          {...common}
          {...strokeCommon}
          points={shape.points}
          tension={shape.tension}
          fill={shape.color}
          pointerLength={Math.max(12, shape.strokeWidth * 2.6)}
          pointerWidth={Math.max(12, shape.strokeWidth * 2.4)}
          pointerAtBeginning={shape.doubleHead}
        />
      );

    case 'polygon':
      return (
        <Line
          {...common}
          {...strokeCommon}
          points={shape.points}
          closed
          tension={shape.tension}
          fill={shape.fillOpacity > 0 ? withAlpha(shape.color, shape.fillOpacity) : undefined}
        />
      );

    case 'rect':
      return (
        <Rect
          {...common}
          {...strokeCommon}
          width={shape.width}
          height={shape.height}
          cornerRadius={shape.cornerRadius}
          fill={shape.fillOpacity > 0 ? withAlpha(shape.color, shape.fillOpacity) : undefined}
        />
      );

    case 'ellipse':
      return (
        <Ellipse
          {...common}
          {...strokeCommon}
          radiusX={shape.radiusX}
          radiusY={shape.radiusY}
          fill={shape.fillOpacity > 0 ? withAlpha(shape.color, shape.fillOpacity) : undefined}
        />
      );

    case 'text': {
      const label = shape.text || 'Текст';
      const metrics = measureLabel(label, shape.fontSize);
      const padX = shape.fontSize * 0.32;
      const padY = shape.fontSize * 0.22;
      return (
        <Group {...common}>
          {shape.background && (
            <Rect
              x={-padX}
              y={-padY}
              width={metrics.width + padX * 2}
              height={metrics.height + padY * 2}
              fill="rgba(8,10,14,0.66)"
              cornerRadius={shape.fontSize * 0.24}
            />
          )}
          <Text
            text={label}
            fontSize={shape.fontSize}
            lineHeight={TEXT_LINE_HEIGHT}
            fontStyle="bold"
            fontFamily={TEXT_FONT}
            fill={shape.color}
            shadowColor="#000000"
            shadowBlur={6}
            shadowOpacity={0.7}
          />
        </Group>
      );
    }

    case 'number': {
      const party = parties.find((p) => p.id === shape.partyId);
      const color = party?.color ?? shape.color;
      return (
        <Group {...common}>
          <Circle
            radius={shape.radius}
            fill={shape.fillOpacity > 0 ? withAlpha(color, shape.fillOpacity) : 'rgba(10,12,16,0.72)'}
            stroke={color}
            strokeWidth={Math.max(3, shape.strokeWidth * 0.7)}
            shadowColor="#000000"
            shadowBlur={8}
            shadowOpacity={0.6}
          />
          <Text
            text={String(shape.value)}
            fontSize={shape.radius * 1.15}
            fontStyle="bold"
            fontFamily="Inter, Segoe UI, Roboto, sans-serif"
            fill={shape.fillOpacity > 0.55 ? contrastText(color) : color}
            width={shape.radius * 3}
            offsetX={shape.radius * 1.5}
            offsetY={shape.radius * 0.6}
            align="center"
          />
          {shape.label && (
            <Text
              text={shape.label}
              fontSize={shape.radius * 0.62}
              fontStyle="bold"
              fontFamily="Inter, Segoe UI, Roboto, sans-serif"
              fill="#ffffff"
              width={shape.radius * 6}
              offsetX={shape.radius * 3}
              y={shape.radius + 6}
              align="center"
              shadowColor="#000000"
              shadowBlur={6}
              shadowOpacity={0.9}
            />
          )}
        </Group>
      );
    }

    case 'icon': {
      const def = ICON_MAP[shape.icon] ?? ICON_MAP.tank;
      const glyphScale = (shape.size * 0.58) / 24;
      const glyphOffset = (shape.size * 0.58) / 2;
      const glyphColor = contrastText(shape.color);
      return (
        <Group {...common}>
          <Circle
            radius={shape.size / 2}
            fill={withAlpha(shape.color, shape.fillOpacity > 0 ? shape.fillOpacity : 0.95)}
            stroke="rgba(8,10,14,0.85)"
            strokeWidth={Math.max(2, shape.size * 0.06)}
            shadowColor="#000000"
            shadowBlur={8}
            shadowOpacity={0.55}
          />
          <Group x={-glyphOffset} y={-glyphOffset} scaleX={glyphScale} scaleY={glyphScale}>
            {def.parts.map((part, i) => (
              <Path
                key={i}
                data={part.d}
                fill={part.stroke ? undefined : glyphColor}
                stroke={part.stroke ? glyphColor : undefined}
                strokeWidth={part.stroke ? (part.width ?? 1.6) : 0}
                lineCap="round"
                lineJoin="round"
              />
            ))}
          </Group>
          {shape.label && (
            <Text
              text={shape.label}
              fontSize={shape.size * 0.34}
              fontStyle="bold"
              fontFamily="Inter, Segoe UI, Roboto, sans-serif"
              fill="#ffffff"
              width={shape.size * 5}
              offsetX={shape.size * 2.5}
              y={shape.size / 2 + 4}
              align="center"
              shadowColor="#000000"
              shadowBlur={6}
              shadowOpacity={0.9}
            />
          )}
        </Group>
      );
    }

    default:
      return null;
  }
}

/** Фигуры перерисовываются только при своих изменениях — иначе каждый кадр
 * рисования пересобирал бы всю сцену. */
export default memo(ShapeNode);
