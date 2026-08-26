import { useStore } from '../store';
import type { Shape } from '../types';
import { ICONS } from '../lib/icons';
import { PALETTE } from '../lib/palette';
import { IconGlyph } from './ui/Glyph';

const TYPE_LABELS: Record<Shape['type'], string> = {
  pen: 'Кисть',
  arrow: 'Стрелка',
  line: 'Линия',
  polygon: 'Многоугольник',
  rect: 'Прямоугольник',
  ellipse: 'Овал',
  text: 'Текст',
  number: 'Номер пати',
  icon: 'Иконка',
};

export default function PropertiesPanel() {
  const plan = useStore((s) => s.plan);
  const selectedIds = useStore((s) => s.selectedIds);
  const updateSelected = useStore((s) => s.updateSelected);
  const updateShape = useStore((s) => s.updateShape);
  const removeShapes = useStore((s) => s.removeShapes);
  const duplicateSelected = useStore((s) => s.duplicateSelected);
  const reorderSelected = useStore((s) => s.reorderSelected);
  const setEditingText = useStore((s) => s.setEditingText);

  const scene = plan.scenes.find((s) => s.id === plan.activeSceneId) ?? plan.scenes[0];
  const selected = scene.shapes.filter((s) => selectedIds.includes(s.id));
  const single = selected.length === 1 ? selected[0] : null;

  if (!selected.length) {
    return (
      <div className="panel-body">
        <p className="muted">
          Выберите фигуру на карте, чтобы поменять её параметры. Рамкой можно выделить сразу
          несколько объектов, Shift — добавить к выделению.
        </p>
        <h3>Горячие клавиши</h3>
        <ul className="hotkeys">
          <li><b>V</b> выделение · <b>H</b> панорама (или пробел)</li>
          <li><b>A</b> стрелка · <b>C</b> ломаная стрелка · <b>P</b> кисть</li>
          <li><b>R</b> прямоугольник · <b>E</b> овал · <b>G</b> многоугольник</li>
          <li><b>N</b> номер пати · <b>I</b> иконка · <b>T</b> текст</li>
          <li><b>Ctrl+Z / Ctrl+Y</b> отмена и повтор</li>
          <li><b>Ctrl+D</b> дублировать · <b>Delete</b> удалить</li>
          <li><b>Ctrl+V</b> вставить скриншот карты из буфера</li>
          <li><b>Esc</b> снять выделение</li>
        </ul>
        <p className="muted">Клавиши привязаны к физическим кнопкам — работают и в русской раскладке.</p>
      </div>
    );
  }

  return (
    <div className="panel-body">
      <div className="prop-head">
        <b>{single ? TYPE_LABELS[single.type] : `Выбрано: ${selected.length}`}</b>
        <div className="row-btns">
          <button type="button" onClick={duplicateSelected} title="Дублировать (Ctrl+D)">Копия</button>
          <button type="button" className="danger" onClick={() => removeShapes(selectedIds)} title="Удалить (Delete)">
            Удалить
          </button>
        </div>
      </div>

      <div className="panel-section">
        <h3>Цвет</h3>
        <div className="swatches">
          {PALETTE.map((c) => (
            <button
              key={c.value}
              type="button"
              title={c.name}
              className={`swatch ${single?.color === c.value ? 'active' : ''}`}
              style={{ background: c.value }}
              onClick={() => updateSelected({ color: c.value } as Partial<Shape>)}
            />
          ))}
          <label className="swatch custom" title="Свой цвет">
            <input
              type="color"
              value={single?.color ?? '#ff3b30'}
              onChange={(e) => updateSelected({ color: e.target.value } as Partial<Shape>)}
            />
          </label>
        </div>
      </div>

      <div className="panel-section">
        <label className="range-row">
          <span>Толщина</span>
          <input
            type="range"
            min={1}
            max={30}
            value={single?.strokeWidth ?? 6}
            onChange={(e) => updateSelected({ strokeWidth: Number(e.target.value) } as Partial<Shape>)}
          />
          <b>{single?.strokeWidth ?? '—'}</b>
        </label>
        <label className="range-row">
          <span>Прозрачн.</span>
          <input
            type="range"
            min={10}
            max={100}
            value={Math.round((single?.opacity ?? 1) * 100)}
            onChange={(e) => updateSelected({ opacity: Number(e.target.value) / 100 } as Partial<Shape>)}
          />
          <b>{Math.round((single?.opacity ?? 1) * 100)}%</b>
        </label>
        <label className="range-row">
          <span>Заливка</span>
          <input
            type="range"
            min={0}
            max={90}
            value={Math.round((single?.fillOpacity ?? 0) * 100)}
            onChange={(e) => updateSelected({ fillOpacity: Number(e.target.value) / 100 } as Partial<Shape>)}
          />
          <b>{Math.round((single?.fillOpacity ?? 0) * 100)}%</b>
        </label>
        <label className="range-row">
          <span>Поворот</span>
          <input
            type="range"
            min={-180}
            max={180}
            value={Math.round(single?.rotation ?? 0)}
            onChange={(e) => updateSelected({ rotation: Number(e.target.value) } as Partial<Shape>)}
          />
          <b>{Math.round(single?.rotation ?? 0)}°</b>
        </label>
        <div className="toggle-row">
          <label className="check">
            <input
              type="checkbox"
              checked={single?.dash ?? false}
              onChange={(e) => updateSelected({ dash: e.target.checked } as Partial<Shape>)}
            />
            Пунктир
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={single?.animated ?? false}
              onChange={(e) => updateSelected({ animated: e.target.checked } as Partial<Shape>)}
            />
            Анимация
          </label>
        </div>
      </div>

      {single?.type === 'arrow' && (
        <div className="panel-section">
          <h3>Стрелка</h3>
          <label className="check">
            <input
              type="checkbox"
              checked={Boolean(single.doubleHead)}
              onChange={(e) => updateShape(single.id, { doubleHead: e.target.checked } as Partial<Shape>)}
            />
            Наконечники с двух сторон
          </label>
          <label className="range-row">
            <span>Кривизна</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(single.tension * 100)}
              onChange={(e) => updateShape(single.id, { tension: Number(e.target.value) / 100 } as Partial<Shape>)}
            />
            <b>{Math.round(single.tension * 100)}%</b>
          </label>
        </div>
      )}

      {single?.type === 'text' && (
        <div className="panel-section">
          <h3>Текст</h3>
          <textarea
            className="text-input"
            rows={3}
            value={single.text}
            onChange={(e) => updateShape(single.id, { text: e.target.value } as Partial<Shape>, false)}
          />
          <label className="range-row">
            <span>Кегль</span>
            <input
              type="range"
              min={12}
              max={140}
              value={single.fontSize}
              onChange={(e) => updateShape(single.id, { fontSize: Number(e.target.value) } as Partial<Shape>)}
            />
            <b>{single.fontSize}</b>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={single.background}
              onChange={(e) => updateShape(single.id, { background: e.target.checked } as Partial<Shape>)}
            />
            Подложка
          </label>
          <button type="button" onClick={() => setEditingText(single.id)}>Редактировать на карте</button>
        </div>
      )}

      {single?.type === 'number' && (
        <div className="panel-section">
          <h3>Номер</h3>
          <label className="field">
            <span>Значение</span>
            <input
              type="number"
              min={1}
              max={99}
              value={single.value}
              onChange={(e) => updateShape(single.id, { value: Number(e.target.value) } as Partial<Shape>, false)}
            />
          </label>
          <label className="field">
            <span>Пати</span>
            <select
              value={single.partyId ?? ''}
              onChange={(e) => {
                const party = plan.parties.find((p) => p.id === e.target.value);
                updateShape(single.id, {
                  partyId: party?.id ?? null,
                  value: party ? party.number : single.value,
                } as Partial<Shape>);
              }}
            >
              <option value="">— без привязки —</option>
              {plan.parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.number} · {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Подпись</span>
            <input
              type="text"
              value={single.label}
              placeholder="например: держим мост"
              onChange={(e) => updateShape(single.id, { label: e.target.value } as Partial<Shape>, false)}
            />
          </label>
          <label className="range-row">
            <span>Размер</span>
            <input
              type="range"
              min={12}
              max={90}
              value={single.radius}
              onChange={(e) => updateShape(single.id, { radius: Number(e.target.value) } as Partial<Shape>)}
            />
            <b>{single.radius}</b>
          </label>
        </div>
      )}

      {single?.type === 'icon' && (
        <div className="panel-section">
          <h3>Иконка</h3>
          <div className="icon-grid">
            {ICONS.map((icon) => (
              <button
                key={icon.key}
                type="button"
                className={`icon-btn-lg ${single.icon === icon.key ? 'active' : ''}`}
                title={icon.label}
                onClick={() => updateShape(single.id, { icon: icon.key } as Partial<Shape>)}
              >
                <IconGlyph name={icon.key} size={22} />
              </button>
            ))}
          </div>
          <label className="field">
            <span>Подпись</span>
            <input
              type="text"
              value={single.label}
              placeholder="например: пулл сюда"
              onChange={(e) => updateShape(single.id, { label: e.target.value } as Partial<Shape>, false)}
            />
          </label>
          <label className="range-row">
            <span>Размер</span>
            <input
              type="range"
              min={18}
              max={140}
              value={single.size}
              onChange={(e) => updateShape(single.id, { size: Number(e.target.value) } as Partial<Shape>)}
            />
            <b>{single.size}</b>
          </label>
        </div>
      )}

      <div className="panel-section">
        <h3>Порядок</h3>
        <div className="row-btns">
          <button type="button" onClick={() => reorderSelected('front')}>На передний</button>
          <button type="button" onClick={() => reorderSelected('forward')}>Выше</button>
          <button type="button" onClick={() => reorderSelected('backward')}>Ниже</button>
          <button type="button" onClick={() => reorderSelected('back')}>На задний</button>
        </div>
      </div>
    </div>
  );
}
