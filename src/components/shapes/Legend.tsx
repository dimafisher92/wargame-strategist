import { Circle, Group, Line, Rect, Text } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import type { Party, Role } from '../../types';
import { ROLE_COLORS, ROLE_LABELS, ROLE_ORDER, contrastText } from '../../lib/palette';

interface Props {
  x: number;
  y: number;
  parties: Party[];
  showRoles: boolean;
  showParties: boolean;
  scale: number;
  draggable: boolean;
  onDragEnd?: (x: number, y: number) => void;
}

const ROW = 30;
const WIDTH = 250;

export default function Legend({ x, y, parties, showRoles, showParties, scale, draggable, onDragEnd }: Props) {
  const usedRoles = new Set<Role>(parties.flatMap((p) => p.members.map((m) => m.role)));
  // пока состав не заполнен, показываем весь список классов как расшифровку цветов
  const roles = (usedRoles.size ? ROLE_ORDER.filter((r) => usedRoles.has(r)) : ROLE_ORDER) as readonly Role[];
  const roleRows = showRoles ? [...roles] : [];
  const partyRows = showParties ? parties : [];
  const height = 18 + roleRows.length * ROW + (partyRows.length ? 12 + partyRows.length * ROW : 0) + 12;

  const handleDragEnd = (e: KonvaEventObject<DragEvent>) => {
    onDragEnd?.(Math.round(e.target.x()), Math.round(e.target.y()));
  };

  if (!roleRows.length && !partyRows.length) return null;

  return (
    <Group x={x} y={y} scaleX={scale} scaleY={scale} draggable={draggable} onDragEnd={handleDragEnd} name="legend">
      <Rect
        width={WIDTH}
        height={height}
        fill="rgba(10,12,16,0.72)"
        cornerRadius={12}
        stroke="rgba(255,255,255,0.18)"
        strokeWidth={1.5}
        shadowColor="#000000"
        shadowBlur={12}
        shadowOpacity={0.5}
      />
      {roleRows.map((role, i) => (
        <Group key={role} y={14 + i * ROW} x={16}>
          <Line
            points={[0, 8, 40, 8]}
            stroke={ROLE_COLORS[role]}
            strokeWidth={7}
            lineCap="round"
          />
          <Text
            x={54}
            text={ROLE_LABELS[role]}
            fontSize={18}
            fontStyle="bold"
            fontFamily="Inter, Segoe UI, Roboto, sans-serif"
            fill="#ffffff"
          />
        </Group>
      ))}
      {partyRows.map((party, i) => {
        const rowY = 14 + roleRows.length * ROW + (roleRows.length ? 12 : 0) + i * ROW;
        const composition = party.members.length
          ? party.members.map((m) => ROLE_LABELS[m.role][0]).join('')
          : '';
        return (
          <Group key={party.id} y={rowY} x={16}>
            <Circle x={13} y={9} radius={13} fill={party.color} />
            <Text
              x={0}
              y={1}
              width={26}
              align="center"
              text={String(party.number)}
              fontSize={16}
              fontStyle="bold"
              fontFamily="Inter, Segoe UI, Roboto, sans-serif"
              fill={contrastText(party.color)}
            />
            <Text
              x={36}
              y={1}
              width={WIDTH - 60}
              text={composition ? `${party.name} · ${composition}` : party.name}
              fontSize={16}
              fontFamily="Inter, Segoe UI, Roboto, sans-serif"
              fill="#e7ecf5"
              ellipsis
              wrap="none"
            />
          </Group>
        );
      })}
    </Group>
  );
}
