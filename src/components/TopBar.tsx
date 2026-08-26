import { useStore } from '../store';
import { ToolIcon } from './ui/Glyph';

interface Props {
  onOpenMaps: () => void;
  onOpenExport: () => void;
  onOpenPlans: () => void;
}

export default function TopBar({ onOpenMaps, onOpenExport, onOpenPlans }: Props) {
  const plan = useStore((s) => s.plan);
  const maps = useStore((s) => s.maps);
  const setPlanField = useStore((s) => s.setPlanField);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const past = useStore((s) => s.past.length);
  const future = useStore((s) => s.future.length);
  const clearScene = useStore((s) => s.clearScene);

  const scene = plan.scenes.find((s) => s.id === plan.activeSceneId) ?? plan.scenes[0];
  const map = maps.find((m) => m.id === scene.mapId);

  return (
    <header className="top-bar">
      <div className="brand">
        <span className="brand-mark">TL</span>
        <div>
          <b>Wargame Strategist</b>
          <small>Throne and Liberty</small>
        </div>
      </div>

      <input
        className="plan-title"
        value={plan.name}
        onChange={(e) => setPlanField({ name: e.target.value })}
        aria-label="Название плана"
      />

      <div className="top-actions">
        <button type="button" onClick={onOpenPlans} title="Список планов">
          <ToolIcon name="folder" size={16} /> Планы
        </button>
        <button type="button" onClick={onOpenMaps} title="Выбрать карту">
          <ToolIcon name="image" size={16} /> {map ? map.name : 'Карта'}
        </button>
        <span className="divider" />
        <button type="button" onClick={undo} disabled={!past} title="Отменить (Ctrl+Z)">
          <ToolIcon name="undo" size={16} />
        </button>
        <button type="button" onClick={redo} disabled={!future} title="Повторить (Ctrl+Y)">
          <ToolIcon name="redo" size={16} />
        </button>
        <button
          type="button"
          title="Очистить текущий шаг"
          onClick={() => {
            if (confirm('Удалить все рисунки на текущем шаге?')) clearScene();
          }}
        >
          <ToolIcon name="trash" size={16} />
        </button>
        <span className="divider" />
        <button type="button" className="primary" onClick={onOpenExport} title="Экспорт в PNG/JPEG">
          <ToolIcon name="download" size={16} /> Экспорт
        </button>
      </div>
    </header>
  );
}
