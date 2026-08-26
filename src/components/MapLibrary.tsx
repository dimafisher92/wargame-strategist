import { useRef, useState } from 'react';
import { useStore } from '../store';
import Modal from './ui/Modal';

interface Props {
  onClose: () => void;
}

export default function MapLibrary({ onClose }: Props) {
  const maps = useStore((s) => s.maps);
  const plan = useStore((s) => s.plan);
  const setSceneMap = useStore((s) => s.setSceneMap);
  const addMapFromFile = useStore((s) => s.addMapFromFile);
  const removeMap = useStore((s) => s.removeMap);
  const renameMap = useStore((s) => s.renameMap);
  const hiddenMapIds = useStore((s) => s.hiddenMapIds);
  const hideMap = useStore((s) => s.hideMap);
  const restoreMap = useStore((s) => s.restoreMap);
  const restoreAllMaps = useStore((s) => s.restoreAllMaps);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [applyAll, setApplyAll] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  const scene = plan.scenes.find((s) => s.id === plan.activeSceneId) ?? plan.scenes[0];
  const hidden = new Set(hiddenMapIds);
  const visibleMaps = showHidden ? maps.filter((m) => hidden.has(m.id)) : maps.filter((m) => !hidden.has(m.id));

  const startRename = (id: string, name: string) => {
    setRenamingId(id);
    setDraftName(name);
  };

  const commitRename = async () => {
    if (!renamingId) return;
    const id = renamingId;
    const name = draftName;
    setRenamingId(null);
    await renameMap(id, name);
  };

  /** Встроенные карты лежат в репозитории — их скрываем, загруженные удаляем совсем. */
  const removeOrHide = async (map: (typeof maps)[number]) => {
    if (map.builtin) {
      if (!confirm(`Убрать карту «${map.name}» из списка? Её можно вернуть кнопкой «Скрытые».`)) return;
      hideMap(map.id);
      if (scene.mapId === map.id) setSceneMap(scene.id, null);
      return;
    }
    if (!confirm(`Удалить карту «${map.name}»? Она пропадёт из всех планов.`)) return;
    await removeMap(map.id);
  };

  const apply = (mapId: string | null) => {
    if (applyAll) plan.scenes.forEach((s) => setSceneMap(s.id, mapId));
    else setSceneMap(scene.id, mapId);
  };

  const upload = async (files: FileList | File[]) => {
    setBusy(true);
    let last: string | null = null;
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const map = await addMapFromFile(file, file.name.replace(/\.[^.]+$/, ''));
      if (map) last = map.id;
    }
    setBusy(false);
    if (last) apply(last);
  };

  return (
    <Modal
      title="Карты"
      onClose={onClose}
      wide
      footer={
        <>
          <label className="check">
            <input type="checkbox" checked={applyAll} onChange={(e) => setApplyAll(e.target.checked)} />
            Применять ко всем шагам плана
          </label>
          <div className="row-btns">
            {hiddenMapIds.length > 0 && (
              <button type="button" onClick={() => setShowHidden((v) => !v)}>
                {showHidden ? 'К библиотеке' : `Скрытые (${hiddenMapIds.length})`}
              </button>
            )}
            {showHidden && hiddenMapIds.length > 0 && (
              <button type="button" onClick={() => { restoreAllMaps(); setShowHidden(false); }}>
                Вернуть все
              </button>
            )}
            <button type="button" onClick={() => apply(null)}>Без карты</button>
            <button type="button" className="primary" onClick={() => fileRef.current?.click()} disabled={busy}>
              {busy ? 'Загрузка…' : 'Загрузить картинку'}
            </button>
          </div>
        </>
      }
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => e.target.files && upload(e.target.files)}
      />

      {showHidden && (
        <p className="muted">
          Скрытые карты. Нажмите на карту или «↩», чтобы вернуть её в библиотеку.
        </p>
      )}

      <div
        className={`dropzone ${dragOver ? 'over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
        }}
      >
        Перетащите сюда скриншот карты, или нажмите Ctrl+V, чтобы вставить из буфера обмена.
      </div>

      <div className="map-grid">
        {visibleMaps.map((map) => (
          <div key={map.id} className={`map-card ${scene.mapId === map.id ? 'active' : ''}`}>
            <button
              type="button"
              className="map-thumb"
              onClick={() => (showHidden ? restoreMap(map.id) : apply(map.id))}
            >
              <img src={map.src} alt={map.name} loading="lazy" />
            </button>
            <div className="map-meta">
              {renamingId === map.id ? (
                <input
                  className="map-rename"
                  autoFocus
                  value={draftName}
                  placeholder={map.builtin ? 'пусто — вернуть исходное' : 'название карты'}
                  onChange={(e) => setDraftName(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(e) => {
                    // Esc отменяет переименование, а не закрывает всё окно карт
                    e.stopPropagation();
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      (e.target as HTMLInputElement).blur();
                    }
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      setRenamingId(null);
                    }
                  }}
                />
              ) : (
                <button
                  type="button"
                  className="map-name"
                  title={`${map.name} — нажмите, чтобы переименовать`}
                  onClick={() => startRename(map.id, map.name)}
                >
                  {map.name}
                </button>
              )}
              <small>{map.width}×{map.height}</small>
            </div>
            {showHidden ? (
              <button type="button" className="map-del restore" title="Вернуть в библиотеку" onClick={() => restoreMap(map.id)}>
                ↩
              </button>
            ) : (
              <button
                type="button"
                className="map-del"
                title={map.builtin ? 'Убрать из списка' : 'Удалить карту'}
                onClick={() => removeOrHide(map)}
              >
                ✕
              </button>
            )}
          </div>
        ))}
        {!visibleMaps.length && (
          <p className="muted">
            {showHidden ? 'Скрытых карт нет.' : 'Библиотека пуста — загрузите первый скриншот карты.'}
          </p>
        )}
      </div>
    </Modal>
  );
}
