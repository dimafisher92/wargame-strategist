import Konva from 'konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Circle, Group, Image as KonvaImage, Layer, Rect, Stage, Transformer } from 'react-konva';
import { useStore } from '../store';
import type { Shape } from '../types';
import { boxesIntersect, isPoly, normalizeBox, shapeBox } from '../lib/geometry';
import { uid } from '../lib/id';
import { loadImage } from '../lib/image';
import { ROLE_COLORS } from '../lib/palette';
import { stageRef } from '../lib/stageRef';
import { TEXT_FONT, TEXT_LINE_HEIGHT, measureLabel, onFontsReady } from '../lib/measureText';
import ShapeNode from './shapes/ShapeNode';
import Legend from './shapes/Legend';

interface Point {
  x: number;
  y: number;
}

const CLICK_TOOLS = new Set(['curve', 'polygon']);

export default function MapCanvas() {
  const plan = useStore((s) => s.plan);
  const maps = useStore((s) => s.maps);
  const tool = useStore((s) => s.tool);
  const style = useStore((s) => s.style);
  const selectedIds = useStore((s) => s.selectedIds);
  const editingTextId = useStore((s) => s.editingTextId);
  const activePartyId = useStore((s) => s.activePartyId);
  const setSelection = useStore((s) => s.setSelection);
  const toggleSelection = useStore((s) => s.toggleSelection);
  const addShape = useStore((s) => s.addShape);
  const updateShape = useStore((s) => s.updateShape);
  const removeShapes = useStore((s) => s.removeShapes);
  const setEditingText = useStore((s) => s.setEditingText);
  const setLegend = useStore((s) => s.setLegend);
  const pushHistory = useStore((s) => s.pushHistory);
  const setTool = useStore((s) => s.setTool);
  const playAnimation = useStore((s) => s.playAnimation);

  const scene = useMemo(
    () => plan.scenes.find((s) => s.id === plan.activeSceneId) ?? plan.scenes[0],
    [plan],
  );
  /** Свежие значения для обработчиков, которые создаются один раз. */
  const liveRef = useRef({ tool, selectedIds, shapes: scene.shapes });
  liveRef.current = { tool, selectedIds, shapes: scene.shapes };
  const map = useMemo(() => maps.find((m) => m.id === scene.mapId) ?? null, [maps, scene.mapId]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageNodeRef = useRef<Konva.Stage | null>(null);
  const mapLayerRef = useRef<Konva.Layer | null>(null);
  const contentLayerRef = useRef<Konva.Layer | null>(null);
  const animLayerRef = useRef<Konva.Layer | null>(null);
  const uiLayerRef = useRef<Konva.Layer | null>(null);
  const trRef = useRef<Konva.Transformer | null>(null);
  const nodeRefs = useRef(new Map<string, Konva.Node>());
  const dragStart = useRef<{ id: string; positions: Map<string, Point>; origin: Point } | null>(null);
  const drawOrigin = useRef<Point | null>(null);
  const eraseAtRef = useRef<(e: KonvaEventObject<MouseEvent>) => void>(() => {});
  const userZoomed = useRef(false);

  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [size, setSize] = useState({ width: 800, height: 600 });
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const [draft, setDraft] = useState<Shape | null>(null);
  const [polyPoints, setPolyPoints] = useState<number[] | null>(null);
  const [hoverPoint, setHoverPoint] = useState<Point | null>(null);
  const [marquee, setMarquee] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [spacePan, setSpacePan] = useState(false);
  const [pendingText, setPendingText] = useState<Point | null>(null);
  const [editorValue, setEditorValue] = useState('');
  const [, setFontTick] = useState(0);
  const textMountedAt = useRef(0);

  const board = useMemo(
    () => ({ width: map?.width ?? 1600, height: map?.height ?? 900 }),
    [map],
  );

  /* ---------- загрузка карты ---------- */
  useEffect(() => {
    let cancelled = false;
    if (!map) {
      setImage(null);
      return;
    }
    loadImage(map.src)
      .then((img) => {
        if (!cancelled) setImage(img);
      })
      .catch(() => {
        if (!cancelled) setImage(null);
      });
    return () => {
      cancelled = true;
    };
  }, [map]);

  /* ---------- размеры контейнера ---------- */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setSize({ width: el.clientWidth, height: el.clientHeight });
    });
    ro.observe(el);
    setSize({ width: el.clientWidth, height: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const fitToScreen = useCallback(() => {
    if (!size.width || !size.height) return;
    const scale = Math.min(size.width / board.width, size.height / board.height) * 0.96;
    setView({
      scale,
      x: (size.width - board.width * scale) / 2,
      y: (size.height - board.height * scale) / 2,
    });
    userZoomed.current = false;
  }, [board.height, board.width, size.height, size.width]);

  useEffect(() => {
    userZoomed.current = false;
    fitToScreen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.width, board.height, scene.id]);

  useEffect(() => {
    if (!userZoomed.current) fitToScreen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height]);

  /* ---------- анимация пунктира ---------- */
  /**
   * Анимированные фигуры живут на своём слое: перерисовка кадра не трогает
   * статичные номера, иконки и подписи — они рисуются один раз.
   */
  const [staticShapes, animatedShapes] = useMemo(() => {
    const stat: Shape[] = [];
    const anim: Shape[] = [];
    scene.shapes.forEach((shape) => (shape.animated ? anim : stat).push(shape));
    return [stat, anim];
  }, [scene.shapes]);
  const hasAnimated = animatedShapes.length > 0;

  useEffect(() => {
    const layer = animLayerRef.current;
    // без анимированных фигур цикл не запускаем — иначе Konva перерисовывает слой вхолостую
    if (!layer || !hasAnimated || !playAnimation) return;

    // каждый кадр — это полная перерисовка слоя, поэтому держим 20 к/с:
    // для «бегущего» пунктира этого достаточно, а нагрузка втрое меньше 60 к/с
    const FRAME_MS = 50;
    let last = -FRAME_MS;
    const anim = new Konva.Animation((frame) => {
      if (!frame) return false;
      if (frame.time - last < FRAME_MS) return false;
      last = frame.time;
      const offset = -(frame.time / 1000) * 55;
      layer.find('.dash-anim').forEach((node) => {
        const shape = node as Konva.Shape;
        if (typeof shape.dashOffset === 'function') shape.dashOffset(offset);
      });
      return true;
    }, layer);

    // на скрытой вкладке и в неактивном окне анимацию останавливаем совсем
    const sync = () => {
      if (document.hidden || !document.hasFocus()) anim.stop();
      else anim.start();
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('focus', sync);
    window.addEventListener('blur', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('focus', sync);
      window.removeEventListener('blur', sync);
      anim.stop();
    };
  }, [hasAnimated, playAnimation, scene.id]);

  /* ---------- веб-шрифт грузится позже первой отрисовки ---------- */
  useEffect(() => onFontsReady(() => setFontTick((t) => t + 1)), []);

  /* ---------- регистрация сцены для экспорта ---------- */
  useEffect(() => {
    stageRef.stage = stageNodeRef.current;
    stageRef.uiLayer = uiLayerRef.current;
    stageRef.board = board;
    stageRef.view = view;
  }, [board, view]);

  /* ---------- трансформер ---------- */
  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    if (tool !== 'select' || selectedIds.length !== 1 || editingTextId) {
      tr.nodes([]);
      return;
    }
    const node = nodeRefs.current.get(selectedIds[0]);
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [selectedIds, tool, editingTextId, scene.shapes]);

  /* ---------- клавиатура для режимов с кликами ---------- */
  const finishPolyRef = useRef<() => void>(() => {});
  const polyPointsRef = useRef<number[] | null>(null);
  polyPointsRef.current = polyPoints;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTypingTarget(e.target)) setSpacePan(true);
      if (e.key === 'Enter' && polyPointsRef.current) finishPolyRef.current();
      if (e.key === 'Escape') {
        setPolyPoints(null);
        setDraft(null);
        setMarquee(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePan(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const relPos = (): Point | null => {
    const stage = stageNodeRef.current;
    const pos = stage?.getRelativePointerPosition();
    return pos ? { x: pos.x, y: pos.y } : null;
  };

  const baseProps = () => ({
    id: uid('shape'),
    color: style.color,
    strokeWidth: style.strokeWidth,
    opacity: style.opacity,
    fillOpacity: style.fillOpacity,
    dash: style.dash,
    animated: style.animated,
    rotation: 0,
  });

  /* ---------- рисование ---------- */
  const handleStageMouseDown = (e: KonvaEventObject<MouseEvent>) => {
    const stage = stageNodeRef.current;
    if (!stage) return;
    // холст не забирает фокус сам — иначе Ctrl+Z уходил бы в поле, где до этого печатали
    const active = document.activeElement as HTMLElement | null;
    if (active && active !== document.body && isTypingTarget(active)) active.blur();
    if (e.evt.button === 1 || spacePan || tool === 'hand') return;
    const pos = relPos();
    if (!pos) return;
    const onEmpty = e.target === stage || e.target.name() === 'board';

    if (tool === 'select') {
      if (onEmpty) {
        if (!e.evt.shiftKey) setSelection([]);
        setMarquee({ x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y });
      }
      return;
    }

    if (tool === 'erase') {
      eraseAt(e);
      return;
    }

    if (CLICK_TOOLS.has(tool)) {
      const points = polyPoints ? [...polyPoints, pos.x, pos.y] : [pos.x, pos.y];
      setPolyPoints(points);
      return;
    }

    drawOrigin.current = pos;
    const base = baseProps();
    switch (tool) {
      case 'pen':
        setDraft({ ...base, type: 'pen', x: pos.x, y: pos.y, points: [0, 0], tension: 0.35 });
        break;
      case 'line':
        setDraft({ ...base, type: 'line', x: pos.x, y: pos.y, points: [0, 0, 0, 0], tension: 0 });
        break;
      case 'arrow':
        setDraft({ ...base, type: 'arrow', x: pos.x, y: pos.y, points: [0, 0, 0, 0], tension: 0 });
        break;
      case 'rect':
        setDraft({ ...base, type: 'rect', x: pos.x, y: pos.y, width: 0, height: 0, cornerRadius: 6 });
        break;
      case 'ellipse':
        setDraft({ ...base, type: 'ellipse', x: pos.x, y: pos.y, radiusX: 0, radiusY: 0 });
        break;
      case 'text':
        setPendingText(pos);
        break;
      case 'number': {
        const party = plan.parties.find((p) => p.id === activePartyId) ?? null;
        const used = scene.shapes.filter((s) => s.type === 'number').length;
        const shape: Shape = {
          ...base,
          type: 'number',
          x: pos.x,
          y: pos.y,
          value: party ? party.number : used + 1,
          radius: style.numberRadius,
          partyId: party?.id ?? null,
          label: '',
          color: party?.color ?? style.color,
        };
        addShape(shape);
        setSelection([shape.id]);
        break;
      }
      case 'icon': {
        const roleColor = style.iconRoleColor ? ROLE_COLORS[style.icon] : undefined;
        const shape: Shape = {
          ...base,
          type: 'icon',
          x: pos.x,
          y: pos.y,
          icon: style.icon,
          size: style.iconSize,
          label: '',
          color: roleColor ?? base.color,
        };
        addShape(shape);
        setSelection([shape.id]);
        break;
      }
      default:
        break;
    }
  };

  const handleStageMouseMove = (e: KonvaEventObject<MouseEvent>) => {
    const pos = relPos();
    if (!pos) return;
    if (polyPoints) setHoverPoint(pos);
    if (marquee) {
      setMarquee({ ...marquee, x2: pos.x, y2: pos.y });
      return;
    }
    if (tool === 'erase' && e.evt.buttons === 1) {
      eraseAt(e);
      return;
    }
    if (!draft || !drawOrigin.current) return;
    const origin = drawOrigin.current;
    const dx = pos.x - origin.x;
    const dy = pos.y - origin.y;

    setDraft((prev) => {
      if (!prev) return prev;
      switch (prev.type) {
        case 'pen': {
          const pts = prev.points;
          const lastX = pts[pts.length - 2];
          const lastY = pts[pts.length - 1];
          if (Math.hypot(dx - lastX, dy - lastY) < 3) return prev;
          return { ...prev, points: [...pts, dx, dy] };
        }
        case 'line':
        case 'arrow': {
          const shift = e.evt.shiftKey;
          let ex = dx;
          let ey = dy;
          if (shift) {
            if (Math.abs(dx) > Math.abs(dy)) ey = 0;
            else ex = 0;
          }
          return { ...prev, points: [0, 0, ex, ey] };
        }
        case 'rect': {
          const box = normalizeBox(origin.x, origin.y, pos.x, pos.y);
          return { ...prev, x: box.x, y: box.y, width: box.width, height: box.height };
        }
        case 'ellipse': {
          const box = normalizeBox(origin.x, origin.y, pos.x, pos.y);
          return {
            ...prev,
            x: box.x + box.width / 2,
            y: box.y + box.height / 2,
            radiusX: box.width / 2,
            radiusY: box.height / 2,
          };
        }
        default:
          return prev;
      }
    });
  };

  const handleStageMouseUp = () => {
    if (pendingText) {
      const shape: Shape = {
        ...baseProps(),
        type: 'text',
        x: pendingText.x,
        y: pendingText.y,
        text: '',
        fontSize: style.fontSize,
        background: true,
      };
      addShape(shape);
      setSelection([shape.id]);
      setEditingText(shape.id);
      setTool('select');
      setPendingText(null);
      return;
    }
    if (marquee) {
      const box = normalizeBox(marquee.x1, marquee.y1, marquee.x2, marquee.y2);
      if (box.width > 4 && box.height > 4) {
        const hits = scene.shapes.filter((s) => boxesIntersect(box, shapeBox(s))).map((s) => s.id);
        setSelection(hits);
      }
      setMarquee(null);
      return;
    }
    if (!draft) return;
    const keep = isMeaningful(draft);
    if (keep) addShape(draft);
    setDraft(null);
    drawOrigin.current = null;
  };

  const finishPoly = (points = polyPoints) => {
    if (!points || points.length < 4) {
      setPolyPoints(null);
      return;
    }
    // двойной клик добавляет точку поверх предыдущей — убираем дубли
    const cleaned = [...points];
    while (
      cleaned.length > 4 &&
      Math.hypot(
        cleaned[cleaned.length - 2] - cleaned[cleaned.length - 4],
        cleaned[cleaned.length - 1] - cleaned[cleaned.length - 3],
      ) < 4
    ) {
      cleaned.splice(cleaned.length - 2, 2);
    }
    const originX = cleaned[0];
    const originY = cleaned[1];
    const rel: number[] = [];
    for (let i = 0; i < cleaned.length; i += 2) {
      rel.push(cleaned[i] - originX, cleaned[i + 1] - originY);
    }
    const base = baseProps();
    const shape: Shape =
      tool === 'polygon'
        ? { ...base, type: 'polygon', x: originX, y: originY, points: rel, tension: 0 }
        : { ...base, type: 'arrow', x: originX, y: originY, points: rel, tension: style.tension };
    addShape(shape);
    setPolyPoints(null);
    setHoverPoint(null);
  };

  finishPolyRef.current = () => finishPoly();
  eraseAtRef.current = (e: KonvaEventObject<MouseEvent>) => eraseAt(e);

  const eraseAt = (e: KonvaEventObject<MouseEvent>) => {
    const node = e.target.findAncestor('.shape', true) as Konva.Node | undefined;
    const id = node?.id();
    if (id) removeShapes([id]);
  };

  /* ---------- перетаскивание фигур ---------- */
  const shapeIdOf = (e: KonvaEventObject<unknown>): string => {
    const node = e.target.findAncestor('.shape', true) as Konva.Node | undefined;
    return node?.id() ?? '';
  };

  const handleShapeDragStart = useCallback(
    (e: KonvaEventObject<DragEvent>) => {
      const id = (e.target.findAncestor('.shape', true) as Konva.Node | undefined)?.id() ?? '';
      if (!id) return;
      pushHistory();
      const selected = liveRef.current.selectedIds;
      const ids = selected.includes(id) ? selected : [id];
      if (!selected.includes(id)) setSelection([id]);
      const positions = new Map<string, Point>();
      ids.forEach((sid) => {
        const node = nodeRefs.current.get(sid);
        if (node) positions.set(sid, { x: node.x(), y: node.y() });
      });
      dragStart.current = { id, positions, origin: positions.get(id) ?? { x: 0, y: 0 } };
    },
    [pushHistory, setSelection],
  );

  const handleShapeDragMove = useCallback(() => {
    const info = dragStart.current;
    const node = info && nodeRefs.current.get(info.id);
    if (!info || !node) return;
    const dx = node.x() - info.origin.x;
    const dy = node.y() - info.origin.y;
    info.positions.forEach((pos, sid) => {
      if (sid === info.id) return;
      nodeRefs.current.get(sid)?.position({ x: pos.x + dx, y: pos.y + dy });
    });
  }, []);

  const handleShapeDragEnd = useCallback(() => {
    const info = dragStart.current;
    const node = info && nodeRefs.current.get(info.id);
    if (!info || !node) return;
    const dx = node.x() - info.origin.x;
    const dy = node.y() - info.origin.y;
    info.positions.forEach((pos, sid) => {
      updateShape(sid, { x: pos.x + dx, y: pos.y + dy }, false);
    });
    dragStart.current = null;
  }, [updateShape]);

  const handleShapeSelect = useCallback(
    (e: KonvaEventObject<MouseEvent>) => {
      const { tool: currentTool, selectedIds: selected } = liveRef.current;
      if (currentTool === 'erase') {
        eraseAtRef.current(e);
        return;
      }
      if (currentTool !== 'select') return;
      const id = shapeIdOf(e);
      if (!id) return;
      e.cancelBubble = true;
      if (e.evt.shiftKey) toggleSelection(id);
      else if (!selected.includes(id)) setSelection([id]);
    },
    [setSelection, toggleSelection],
  );

  const handleShapeDblClick = useCallback(
    (e: KonvaEventObject<MouseEvent>) => {
      const id = shapeIdOf(e);
      const shape = liveRef.current.shapes.find((s) => s.id === id);
      if (shape?.type === 'text') setEditingText(id);
    },
    [setEditingText],
  );

  const handleTransformEnd = () => {
    const id = selectedIds[0];
    const node = nodeRefs.current.get(id);
    const shape = scene.shapes.find((s) => s.id === id);
    if (!node || !shape) return;
    const sx = node.scaleX();
    const sy = node.scaleY();
    node.scaleX(1);
    node.scaleY(1);
    const patch: Record<string, unknown> = {
      x: node.x(),
      y: node.y(),
      rotation: node.rotation(),
    };
    if (shape.type === 'rect') {
      patch.width = Math.max(6, shape.width * sx);
      patch.height = Math.max(6, shape.height * sy);
    } else if (shape.type === 'ellipse') {
      patch.radiusX = Math.max(4, shape.radiusX * sx);
      patch.radiusY = Math.max(4, shape.radiusY * sy);
    } else if (shape.type === 'text') {
      patch.fontSize = Math.max(8, shape.fontSize * ((Math.abs(sx) + Math.abs(sy)) / 2));
    } else if (shape.type === 'icon') {
      patch.size = Math.max(12, shape.size * ((Math.abs(sx) + Math.abs(sy)) / 2));
    } else if (shape.type === 'number') {
      patch.radius = Math.max(10, shape.radius * ((Math.abs(sx) + Math.abs(sy)) / 2));
    } else if (isPoly(shape)) {
      patch.points = shape.points.map((v, i) => (i % 2 === 0 ? v * sx : v * sy));
      patch.strokeWidth = shape.strokeWidth;
    }
    updateShape(id, patch as Partial<Shape>, false);
  };

  /* ---------- зум ---------- */
  const handleWheel = (e: KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const stage = stageNodeRef.current;
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const oldScale = view.scale;
    const direction = e.evt.deltaY > 0 ? -1 : 1;
    const factor = 1.12;
    const newScale = Math.min(8, Math.max(0.05, direction > 0 ? oldScale * factor : oldScale / factor));
    const mousePoint = {
      x: (pointer.x - view.x) / oldScale,
      y: (pointer.y - view.y) / oldScale,
    };
    userZoomed.current = true;
    setView({
      scale: newScale,
      x: pointer.x - mousePoint.x * newScale,
      y: pointer.y - mousePoint.y * newScale,
    });
  };

  const panning = tool === 'hand' || spacePan;
  const interactive = tool === 'select' || tool === 'erase';
  const selectedShape = selectedIds.length === 1 ? scene.shapes.find((s) => s.id === selectedIds[0]) : undefined;
  const editingShape = editingTextId ? scene.shapes.find((s) => s.id === editingTextId) : undefined;

  useEffect(() => {
    const shape = editingTextId ? scene.shapes.find((s) => s.id === editingTextId) : undefined;
    setEditorValue(shape?.type === 'text' ? shape.text : '');
    // значение подхватываем только при смене редактируемой фигуры
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingTextId]);

  const registerNode = useCallback((id: string, node: Konva.Node | null) => {
    if (node) nodeRefs.current.set(id, node);
    else nodeRefs.current.delete(id);
  }, []);

  return (
    <div
      className={`canvas-host ${panning ? 'is-panning' : ''} tool-${tool}`}
      ref={containerRef}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Stage
        width={size.width}
        height={size.height}
        scaleX={view.scale}
        scaleY={view.scale}
        x={view.x}
        y={view.y}
        draggable={panning}
        onDragEnd={(e) => {
          if (e.target === stageNodeRef.current) {
            userZoomed.current = true;
            setView((v) => ({ ...v, x: e.target.x(), y: e.target.y() }));
          }
        }}
        onWheel={handleWheel}
        onMouseDown={handleStageMouseDown}
        onMouseMove={handleStageMouseMove}
        onMouseUp={handleStageMouseUp}
        onDblClick={() => {
          // Konva считает двойным любые два клика подряд — завершаем только клик по той же точке
          if (!polyPoints || polyPoints.length < 4) return;
          const dx = polyPoints[polyPoints.length - 2] - polyPoints[polyPoints.length - 4];
          const dy = polyPoints[polyPoints.length - 1] - polyPoints[polyPoints.length - 3];
          if (Math.hypot(dx, dy) < 14 / view.scale) finishPoly();
        }}
        ref={(node) => {
          stageNodeRef.current = node;
          stageRef.stage = node;
        }}
      >
        <Layer listening={false} ref={(node) => { mapLayerRef.current = node; }}>
          <Rect name="board" width={board.width} height={board.height} fill="#0d1016" />
          {image && (
            <KonvaImage image={image} width={board.width} height={board.height} />
          )}
        </Layer>

        <Layer
          ref={(node) => {
            contentLayerRef.current = node;
          }}
        >
          {staticShapes.map((shape) => (
            <ShapeNode
              key={shape.id}
              shape={shape}
              parties={plan.parties}
              draggable={tool === 'select'}
              listening={interactive && !panning}
              register={registerNode}
              onSelect={handleShapeSelect}
              onDragStart={handleShapeDragStart}
              onDragMove={handleShapeDragMove}
              onDragEnd={handleShapeDragEnd}
              onDblClick={handleShapeDblClick}
            />
          ))}
          {plan.legend.visible && (
            <Legend
              x={plan.legend.x}
              y={plan.legend.y}
              parties={plan.parties}
              showRoles={plan.legend.showRoles}
              showParties={plan.legend.showParties}
              scale={Math.max(1, board.width / 1200)}
              draggable={tool === 'select'}
              onDragEnd={(x, y) => setLegend({ x, y })}
            />
          )}
        </Layer>

        <Layer ref={(node) => { animLayerRef.current = node; }}>
          {animatedShapes.map((shape) => (
            <ShapeNode
              key={shape.id}
              shape={shape}
              parties={plan.parties}
              draggable={tool === 'select'}
              listening={interactive && !panning}
              register={registerNode}
              onSelect={handleShapeSelect}
              onDragStart={handleShapeDragStart}
              onDragMove={handleShapeDragMove}
              onDragEnd={handleShapeDragEnd}
              onDblClick={handleShapeDblClick}
            />
          ))}
        </Layer>

        <Layer
          ref={(node) => {
            uiLayerRef.current = node;
            stageRef.uiLayer = node;
          }}
        >
          {draft && (
            <ShapeNode shape={draft} parties={plan.parties} draggable={false} listening={false} />
          )}
          {polyPoints && (
            <ShapeNode
              shape={{
                ...baseProps(),
                id: 'poly-draft',
                type: tool === 'polygon' ? 'polygon' : 'arrow',
                x: polyPoints[0],
                y: polyPoints[1],
                points: buildPreviewPoints(polyPoints, hoverPoint),
                tension: tool === 'polygon' ? 0 : style.tension,
              }}
              parties={plan.parties}
              draggable={false}
              listening={false}
            />
          )}
          <Rect
            x={0}
            y={0}
            width={board.width}
            height={board.height}
            stroke="rgba(120,150,200,0.35)"
            strokeWidth={1.5 / view.scale}
            dash={[8 / view.scale, 6 / view.scale]}
            listening={false}
          />
          {marquee && (
            <Rect
              x={Math.min(marquee.x1, marquee.x2)}
              y={Math.min(marquee.y1, marquee.y2)}
              width={Math.abs(marquee.x2 - marquee.x1)}
              height={Math.abs(marquee.y2 - marquee.y1)}
              fill="rgba(47,128,255,0.16)"
              stroke="#2f80ff"
              strokeWidth={1 / view.scale}
            />
          )}
          <Transformer
            ref={(node) => {
              trRef.current = node;
            }}
            rotateEnabled
            keepRatio={false}
            borderStroke="#2f80ff"
            anchorStroke="#2f80ff"
            anchorFill="#0f1218"
            anchorSize={9 / view.scale}
            borderStrokeWidth={1.5 / view.scale}
            anchorStrokeWidth={1.5 / view.scale}
            rotateAnchorOffset={26 / view.scale}
            onTransformEnd={handleTransformEnd}
          />
          {tool === 'select' && selectedShape && isPoly(selectedShape) && selectedShape.points.length <= 40 && (
            <Group>
              {selectedShape.points.map((_, i) =>
                i % 2 === 0 ? (
                  <Circle
                    key={i}
                    x={selectedShape.x + selectedShape.points[i]}
                    y={selectedShape.y + selectedShape.points[i + 1]}
                    radius={7 / view.scale}
                    fill="#0f1218"
                    stroke="#2f80ff"
                    strokeWidth={2 / view.scale}
                    draggable
                    onDragStart={() => pushHistory()}
                    onDragMove={(e) => {
                      const pts = [...selectedShape.points];
                      pts[i] = e.target.x() - selectedShape.x;
                      pts[i + 1] = e.target.y() - selectedShape.y;
                      updateShape(selectedShape.id, { points: pts } as Partial<Shape>, false);
                    }}
                  />
                ) : null,
              )}
            </Group>
          )}
        </Layer>
      </Stage>

      {editingShape && editingShape.type === 'text' && (() => {
        // поле ввода повторяет размер будущей подписи, а не размер textarea по умолчанию
        const metrics = measureLabel(editorValue || 'Текст', editingShape.fontSize);
        const padX = editingShape.fontSize * 0.32;
        const padY = editingShape.fontSize * 0.22;
        const left = (editingShape.x - padX) * view.scale + view.x;
        const top = (editingShape.y - padY) * view.scale + view.y;
        return (
          <textarea
            className="text-editor"
            autoFocus
            spellCheck={false}
            ref={(node) => {
              if (node) {
                textMountedAt.current = Date.now();
                requestAnimationFrame(() => node.focus());
              }
            }}
            value={editorValue}
            onChange={(e) => setEditorValue(e.target.value)}
            style={{
              left,
              top,
              width: (metrics.width + padX * 2) * view.scale + 4,
              height: (metrics.height + padY * 2) * view.scale + 4,
              maxWidth: Math.max(80, size.width - left - 12),
              maxHeight: Math.max(40, size.height - top - 12),
              padding: `${padY * view.scale}px ${padX * view.scale}px`,
              fontSize: editingShape.fontSize * view.scale,
              lineHeight: TEXT_LINE_HEIGHT,
              fontFamily: TEXT_FONT,
              color: editingShape.color,
            }}
            onBlur={(e) => {
              // Konva забирает фокус на себя сразу после клика — не даём закрыть редактор
              if (Date.now() - textMountedAt.current < 300) {
                const node = e.target;
                requestAnimationFrame(() => node.focus());
                return;
              }
              const value = editorValue.trim();
              if (!value) removeShapes([editingShape.id]);
              else updateShape(editingShape.id, { text: value } as Partial<Shape>);
              setEditingText(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
                e.preventDefault();
                (e.target as HTMLTextAreaElement).blur();
              }
              e.stopPropagation();
            }}
          />
        );
      })()}

      {!map && (
        <div className="canvas-empty">
          <p>Карта не выбрана — рисовать можно и на пустом поле.</p>
          <p className="muted">Загрузите скриншот карты через «Карта» на верхней панели (или Ctrl+V).</p>
        </div>
      )}

      <div className="zoom-bar">
        <button type="button" onClick={() => { userZoomed.current = true; setView((v) => ({ ...v, scale: Math.min(8, v.scale * 1.2) })); }}>+</button>
        <span>{Math.round(view.scale * 100)}%</span>
        <button type="button" onClick={() => { userZoomed.current = true; setView((v) => ({ ...v, scale: Math.max(0.05, v.scale / 1.2) })); }}>−</button>
        <button type="button" onClick={fitToScreen}>По размеру</button>
      </div>

      {polyPoints && (
        <div className="hint-bar">Кликайте, чтобы добавить точки · Enter или двойной клик — закончить · Esc — отменить</div>
      )}
    </div>
  );
}

function buildPreviewPoints(points: number[], hover: Point | null): number[] {
  const originX = points[0];
  const originY = points[1];
  const rel: number[] = [];
  for (let i = 0; i < points.length; i += 2) {
    rel.push(points[i] - originX, points[i + 1] - originY);
  }
  if (hover) rel.push(hover.x - originX, hover.y - originY);
  if (rel.length < 4) rel.push(rel[0], rel[1]);
  return rel;
}

function isMeaningful(shape: Shape): boolean {
  switch (shape.type) {
    case 'pen':
      return shape.points.length >= 6;
    case 'line':
    case 'arrow':
      return Math.hypot(shape.points[2], shape.points[3]) > 8;
    case 'rect':
      return shape.width > 6 && shape.height > 6;
    case 'ellipse':
      return shape.radiusX > 4 && shape.radiusY > 4;
    default:
      return true;
  }
}

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  if (el.isContentEditable || el.tagName === 'TEXTAREA') return true;
  if (el.tagName === 'INPUT') {
    // ползунки и чекбоксы текст не вводят — пробел должен работать как панорама
    const type = (el as HTMLInputElement).type;
    return !['range', 'checkbox', 'radio', 'color', 'button', 'submit', 'reset', 'file'].includes(type);
  }
  return false;
}
