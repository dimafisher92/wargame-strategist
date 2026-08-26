import { useStore } from '../store';
import { ToolIcon } from './ui/Glyph';

export default function ScenesBar() {
  const plan = useStore((s) => s.plan);
  const setActiveScene = useStore((s) => s.setActiveScene);
  const addScene = useStore((s) => s.addScene);
  const duplicateScene = useStore((s) => s.duplicateScene);
  const removeScene = useStore((s) => s.removeScene);
  const moveScene = useStore((s) => s.moveScene);

  return (
    <div className="scenes-bar">
      <span className="scenes-label">Шаги</span>
      <div className="scenes-list">
        {plan.scenes.map((scene, i) => (
          <div
            key={scene.id}
            className={`scene-chip ${scene.id === plan.activeSceneId ? 'active' : ''}`}
            onClick={() => setActiveScene(scene.id)}
          >
            <span className="scene-index">{i + 1}</span>
            <span className="scene-name">{scene.name}</span>
            <span className="scene-actions">
              <button type="button" title="Влево" onClick={(e) => { e.stopPropagation(); moveScene(scene.id, -1); }}>←</button>
              <button type="button" title="Вправо" onClick={(e) => { e.stopPropagation(); moveScene(scene.id, 1); }}>→</button>
              <button type="button" title="Дублировать" onClick={(e) => { e.stopPropagation(); duplicateScene(scene.id); }}>⧉</button>
              {plan.scenes.length > 1 && (
                <button
                  type="button"
                  title="Удалить шаг"
                  className="danger"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Удалить шаг «${scene.name}»?`)) removeScene(scene.id);
                  }}
                >
                  ✕
                </button>
              )}
            </span>
          </div>
        ))}
      </div>
      <button type="button" className="wide-btn compact" onClick={addScene}>
        <ToolIcon name="plus" size={14} /> Шаг
      </button>
    </div>
  );
}
