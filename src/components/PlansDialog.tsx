import { useRef } from 'react';
import { useStore } from '../store';
import type { Plan } from '../types';
import Modal from './ui/Modal';
import { downloadBlob, safeFileName } from '../lib/export';

interface Props {
  onClose: () => void;
}

export default function PlansDialog({ onClose }: Props) {
  const plan = useStore((s) => s.plan);
  const planList = useStore((s) => s.planList);
  const newPlan = useStore((s) => s.newPlan);
  const openPlan = useStore((s) => s.openPlan);
  const deletePlan = useStore((s) => s.deletePlan);
  const duplicatePlan = useStore((s) => s.duplicatePlan);
  const importPlan = useStore((s) => s.importPlan);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `${safeFileName(plan.name)}.json`);
  };

  const importJson = async (file: File) => {
    try {
      const data = JSON.parse(await file.text()) as Plan;
      if (!data.scenes) throw new Error('Файл не похож на план');
      importPlan(data);
      onClose();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Не удалось прочитать файл');
    }
  };

  return (
    <Modal
      title="Планы"
      onClose={onClose}
      footer={
        <>
          <div className="row-btns">
            <button type="button" onClick={exportJson}>Выгрузить JSON</button>
            <button type="button" onClick={() => fileRef.current?.click()}>Загрузить JSON</button>
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => {
              newPlan();
              onClose();
            }}
          >
            Новый план
          </button>
        </>
      }
    >
      <input
        ref={fileRef}
        type="file"
        accept="application/json"
        hidden
        onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])}
      />
      <p className="muted">
        Планы хранятся в этом браузере. Чтобы передать план другому офицеру — выгрузите JSON.
      </p>
      <ul className="plan-list">
        {planList.map((item) => (
          <li key={item.id} className={item.id === plan.id ? 'active' : ''}>
            <button
              type="button"
              className="plan-open"
              onClick={() => {
                openPlan(item.id);
                onClose();
              }}
            >
              <b>{item.name}</b>
              <small>{new Date(item.updatedAt).toLocaleString('ru-RU')}</small>
            </button>
            <button
              type="button"
              className="icon-btn danger"
              title="Удалить план"
              onClick={() => {
                if (confirm(`Удалить план «${item.name}»?`)) deletePlan(item.id);
              }}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="wide-btn" onClick={duplicatePlan}>
        Дублировать текущий план
      </button>
    </Modal>
  );
}
