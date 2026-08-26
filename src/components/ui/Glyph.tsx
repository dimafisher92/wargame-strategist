import { ICON_MAP } from '../../lib/icons';

export function IconGlyph({ name, size = 20 }: { name: string; size?: number }) {
  const def = ICON_MAP[name];
  if (!def) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {def.parts.map((part, i) => (
        <path
          key={i}
          d={part.d}
          fill={part.stroke ? 'none' : 'currentColor'}
          stroke={part.stroke ? 'currentColor' : 'none'}
          strokeWidth={part.stroke ? (part.width ?? 1.6) : 0}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

const TOOL_PATHS: Record<string, { d: string; stroke?: boolean; width?: number }[]> = {
  select: [{ d: 'M5 2.4 19.2 11.4l-6.6 1.5-2.9 6.6L5 2.4Z' }],
  hand: [
    { d: 'M12 2.6 9.4 5.6h5.2L12 2.6ZM12 21.4l2.6-3H9.4l2.6 3ZM2.6 12l3-2.6v5.2L2.6 12ZM21.4 12l-3 2.6V9.4l3 2.6Z' },
    { d: 'M11 6h2v12h-2zM6 11h12v2H6z' },
  ],
  pen: [{ d: 'M2.8 21.2l4-1L20.2 6.8a2 2 0 0 0 0-2.9l-1.1-1.1a2 2 0 0 0-2.9 0L2.8 16.2l0 5Z' }],
  arrow: [{ d: 'M3.2 20.8 20.8 3.2M20.8 3.2h-7.4M20.8 3.2v7.4', stroke: true, width: 2 }],
  curve: [{ d: 'M2.8 19.6c7 0 4.4-14 16.6-14M19.4 5.6l-4-2.8M19.4 5.6l-4 2.8', stroke: true, width: 2 }],
  line: [{ d: 'M3.6 20.4 20.4 3.6', stroke: true, width: 2 }],
  rect: [{ d: 'M3.6 5.6h16.8v12.8H3.6z', stroke: true, width: 2 }],
  ellipse: [{ d: 'M12 5.4c4.8 0 8.6 2.9 8.6 6.6s-3.8 6.6-8.6 6.6S3.4 15.7 3.4 12 7.2 5.4 12 5.4Z', stroke: true, width: 2 }],
  polygon: [{ d: 'M12 3 20.8 9.4 17.4 20H6.6L3.2 9.4 12 3Z', stroke: true, width: 2 }],
  text: [{ d: 'M4.4 5.6h15.2M12 5.6v12.8M9 18.4h6', stroke: true, width: 2 }],
  number: [
    { d: 'M12 3.2a8.8 8.8 0 1 1 0 17.6 8.8 8.8 0 0 1 0-17.6Z', stroke: true, width: 2 },
    { d: 'M10.4 9.4 12.8 8v8', stroke: true, width: 2 },
  ],
  icon: [{ d: 'M12 2.6 19.4 5.3v5.9c0 4.6-3.1 8.1-7.4 9.9-4.3-1.8-7.4-5.3-7.4-9.9V5.3L12 2.6Z' }],
  erase: [
    { d: 'M6.6 21h10.8', stroke: true, width: 2 },
    { d: 'M4.4 16.6 12 9l5 5-7.6 7.6H6.9l-2.5-2.5ZM12 9l4.2-4.2a2 2 0 0 1 2.8 0l2 2a2 2 0 0 1 0 2.8L17 14', stroke: true, width: 2 },
  ],
  undo: [{ d: 'M8 7H15.5a5.5 5.5 0 0 1 0 11H9M8 7l3.5-3.5M8 7l3.5 3.5', stroke: true, width: 2 }],
  redo: [{ d: 'M16 7H8.5a5.5 5.5 0 0 0 0 11H15M16 7l-3.5-3.5M16 7l-3.5 3.5', stroke: true, width: 2 }],
  image: [
    { d: 'M3.4 4.6h17.2v14.8H3.4z', stroke: true, width: 1.8 },
    { d: 'M3.6 16.6 9 11l4.4 4.2 3-2.6 4 4', stroke: true, width: 1.8 },
    { d: 'M8.4 7.6a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2Z' },
  ],
  download: [{ d: 'M12 3.4v11.4M12 14.8 7.6 10.4M12 14.8l4.4-4.4M4 19.6h16', stroke: true, width: 2 }],
  copy: [
    { d: 'M8.6 3.6h11.8v11.8H8.6z', stroke: true, width: 1.8 },
    { d: 'M15.4 20.4H3.6V8.6', stroke: true, width: 1.8 },
  ],
  plus: [{ d: 'M12 4.6v14.8M4.6 12h14.8', stroke: true, width: 2.2 }],
  trash: [
    { d: 'M4.6 6.6h14.8M9.4 6.6V4.4h5.2v2.2M6.6 6.6l1 13.2h8.8l1-13.2', stroke: true, width: 1.8 },
  ],
  layers: [{ d: 'M12 3 21 8l-9 5-9-5 9-5ZM3.4 13 12 17.8 20.6 13', stroke: true, width: 1.8 }],
  folder: [{ d: 'M3.4 6.4h6l2 2.4h9.2v11H3.4z', stroke: true, width: 1.8 }],
};

export function ToolIcon({ name, size = 20 }: { name: string; size?: number }) {
  const parts = TOOL_PATHS[name];
  if (!parts) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {parts.map((part, i) => (
        <path
          key={i}
          d={part.d}
          fill={part.stroke ? 'none' : 'currentColor'}
          stroke={part.stroke ? 'currentColor' : 'none'}
          strokeWidth={part.stroke ? (part.width ?? 1.8) : 0}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
