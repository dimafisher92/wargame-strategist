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
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [applyAll, setApplyAll] = useState(false);

  const scene = plan.scenes.find((s) => s.id === plan.activeSceneId) ?? plan.scenes[0];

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
        {maps.map((map) => (
          <div key={map.id} className={`map-card ${scene.mapId === map.id ? 'active' : ''}`}>
            <button type="button" className="map-thumb" onClick={() => apply(map.id)}>
              <img src={map.src} alt={map.name} loading="lazy" />
            </button>
            <div className="map-meta">
              <span title={map.name}>{map.name}</span>
              <small>{map.width}×{map.height}</small>
            </div>
            {!map.builtin && (
              <button
                type="button"
                className="map-del"
                title="Удалить карту"
                onClick={() => {
                  if (confirm(`Удалить карту «${map.name}» из библиотеки?`)) removeMap(map.id);
                }}
              >
                ✕
              </button>
            )}
          </div>
        ))}
        {!maps.length && <p className="muted">Библиотека пуста — загрузите первый скриншот карты.</p>}
      </div>
    </Modal>
  );
}
