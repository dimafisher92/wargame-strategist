import { useEffect, useState } from 'react';
import { useStore } from '../store';
import Modal from './ui/Modal';
import {
  canvasToBlob,
  copyCanvasToClipboard,
  downloadBlob,
  renderExport,
  safeFileName,
  type ExportOptions,
  type PartyLine,
} from '../lib/export';
import { ROLE_LABELS } from '../lib/palette';

interface Props {
  onClose: () => void;
}

export default function ExportDialog({ onClose }: Props) {
  const plan = useStore((s) => s.plan);
  const setActiveScene = useStore((s) => s.setActiveScene);
  const setSelection = useStore((s) => s.setSelection);
  const scene = plan.scenes.find((s) => s.id === plan.activeSceneId) ?? plan.scenes[0];

  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [scale, setScale] = useState(1);
  const [showTitle, setShowTitle] = useState(true);
  const [showNote, setShowNote] = useState(true);
  const [showParties, setShowParties] = useState(true);
  const [includeDescription, setIncludeDescription] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const noteFor = (sceneNote: string) =>
    [includeDescription ? plan.description.trim() : '', sceneNote.trim()].filter(Boolean).join('\n');

  const partyLines: PartyLine[] = plan.parties.map((party) => ({
    number: party.number,
    name: party.name,
    color: party.color,
    composition: party.members.map((m) => ROLE_LABELS[m.role] ?? m.role).join(' · '),
    note: party.note,
  }));

  const hasPartyNotes = partyLines.some((p) => p.note.trim() || p.composition);

  const optionsFor = (target = scene, exportScale = scale): ExportOptions => ({
    format,
    scale: exportScale,
    title: plan.name,
    subtitle: target.name,
    note: noteFor(target.note),
    showTitle,
    showNote,
    showParties,
    parties: partyLines,
  });

  useEffect(() => {
    setSelection([]);
  }, [setSelection]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const canvas = await renderExport(optionsFor(scene, 0.5));
        if (!cancelled) setPreview(canvas.toDataURL('image/png'));
      } catch {
        if (!cancelled) setPreview(null);
      }
    }, 60);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showTitle, showNote, showParties, includeDescription, plan, scene.id]);

  const handleDownload = async () => {
    setBusy(true);
    try {
      const canvas = await renderExport(optionsFor());
      const blob = await canvasToBlob(canvas, format);
      downloadBlob(blob, `${safeFileName(plan.name)}_${safeFileName(scene.name)}.${format === 'png' ? 'png' : 'jpg'}`);
      setStatus('Файл сохранён');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Ошибка экспорта');
    }
    setBusy(false);
  };

  const handleCopy = async () => {
    setBusy(true);
    try {
      const canvas = await renderExport(optionsFor());
      await copyCanvasToClipboard(canvas);
      setStatus('Картинка скопирована — вставьте в Discord (Ctrl+V)');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Не удалось скопировать');
    }
    setBusy(false);
  };

  const handleExportAll = async () => {
    setBusy(true);
    const current = plan.activeSceneId;
    try {
      for (let i = 0; i < plan.scenes.length; i += 1) {
        const target = plan.scenes[i];
        setActiveScene(target.id);
        await new Promise((r) => setTimeout(r, 600));
        const canvas = await renderExport(optionsFor(target));
        const blob = await canvasToBlob(canvas, format);
        downloadBlob(
          blob,
          `${safeFileName(plan.name)}_${String(i + 1).padStart(2, '0')}_${safeFileName(target.name)}.${
            format === 'png' ? 'png' : 'jpg'
          }`,
        );
      }
      setStatus(`Сохранено шагов: ${plan.scenes.length}`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Ошибка экспорта');
    }
    setActiveScene(current);
    setBusy(false);
  };

  return (
    <Modal
      title="Экспорт картинки"
      onClose={onClose}
      wide
      footer={
        <>
          <span className="muted">{status}</span>
          <div className="row-btns">
            <button type="button" onClick={handleExportAll} disabled={busy}>
              Все шаги
            </button>
            <button type="button" onClick={handleCopy} disabled={busy}>
              Копировать в буфер
            </button>
            <button type="button" className="primary" onClick={handleDownload} disabled={busy}>
              Скачать {format === 'png' ? 'PNG' : 'JPEG'}
            </button>
          </div>
        </>
      }
    >
      <div className="export-layout">
        <div className="export-preview">
          {preview ? <img src={preview} alt="Предпросмотр" /> : <p className="muted">Готовим предпросмотр…</p>}
        </div>
        <div className="export-options">
          <label className="field">
            <span>Формат</span>
            <select value={format} onChange={(e) => setFormat(e.target.value as 'png' | 'jpeg')}>
              <option value="png">PNG (без потерь)</option>
              <option value="jpeg">JPEG (легче весит)</option>
            </select>
          </label>
          <label className="field">
            <span>Масштаб</span>
            <select value={scale} onChange={(e) => setScale(Number(e.target.value))}>
              <option value={1}>1× — размер карты</option>
              <option value={1.5}>1.5×</option>
              <option value={2}>2× — для крупных деталей</option>
            </select>
          </label>
          <label className="check">
            <input type="checkbox" checked={showTitle} onChange={(e) => setShowTitle(e.target.checked)} />
            Заголовок (название плана и шага)
          </label>
          <label className="check">
            <input type="checkbox" checked={showNote} onChange={(e) => setShowNote(e.target.checked)} />
            Заметка к шагу снизу
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={includeDescription}
              onChange={(e) => setIncludeDescription(e.target.checked)}
            />
            Добавить общее описание оргейма
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={showParties}
              disabled={!hasPartyNotes}
              onChange={(e) => setShowParties(e.target.checked)}
            />
            Задачи пати списком
          </label>
          {!hasPartyNotes && (
            <p className="muted">
              Задачи пати пока не заполнены — впишите их на вкладке «Пати», и они появятся под картой.
            </p>
          )}
          <p className="muted">
            Список задач кладётся под карту в две колонки и сам ужимается, если пати много, —
            карта в кадре не уменьшается.
          </p>
          <p className="muted">
            Анимация стрелок в картинку не переносится — экспортируется текущий кадр с пунктиром.
          </p>
        </div>
      </div>
    </Modal>
  );
}
