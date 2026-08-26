import { useStore } from '../store';

export default function NotesPanel() {
  const plan = useStore((s) => s.plan);
  const setPlanField = useStore((s) => s.setPlanField);
  const setSceneNote = useStore((s) => s.setSceneNote);
  const renameScene = useStore((s) => s.renameScene);

  const scene = plan.scenes.find((s) => s.id === plan.activeSceneId) ?? plan.scenes[0];

  return (
    <div className="panel-body">
      <div className="panel-section">
        <h3>План</h3>
        <label className="field">
          <span>Название</span>
          <input
            type="text"
            value={plan.name}
            onChange={(e) => setPlanField({ name: e.target.value })}
          />
        </label>
        <label className="field">
          <span>Описание оргейма</span>
          <textarea
            className="text-input"
            rows={6}
            placeholder="Общая идея: кто танкует, куда стягиваем, когда идёт размен..."
            value={plan.description}
            onChange={(e) => setPlanField({ description: e.target.value })}
          />
        </label>
      </div>

      <div className="panel-section">
        <h3>Шаг: {scene.name}</h3>
        <label className="field">
          <span>Название шага</span>
          <input
            type="text"
            value={scene.name}
            onChange={(e) => renameScene(scene.id, e.target.value)}
          />
        </label>
        <label className="field">
          <span>Заметка к шагу</span>
          <textarea
            className="text-input"
            rows={8}
            placeholder="1 пати заходит с моста, 2 держит портал, хилы за стеной..."
            value={scene.note}
            onChange={(e) => setSceneNote(scene.id, e.target.value)}
          />
        </label>
        <p className="muted">Заметку можно добавить прямо в экспортируемую картинку.</p>
      </div>
    </div>
  );
}
