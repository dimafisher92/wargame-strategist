import { useStore } from '../store';
import type { Tool } from '../types';
import { PALETTE } from '../lib/palette';
import { ICONS } from '../lib/icons';
import { IconGlyph, ToolIcon } from './ui/Glyph';

const TOOLS: { tool: Tool; label: string; hotkey: string }[] = [
  { tool: 'select', label: 'Выделение', hotkey: 'V' },
  { tool: 'hand', label: 'Панорама', hotkey: 'H' },
  { tool: 'pen', label: 'Кисть', hotkey: 'P' },
  { tool: 'arrow', label: 'Стрелка', hotkey: 'A' },
  { tool: 'curve', label: 'Ломаная стрелка', hotkey: 'C' },
  { tool: 'line', label: 'Линия', hotkey: 'L' },
  { tool: 'rect', label: 'Прямоугольник', hotkey: 'R' },
  { tool: 'ellipse', label: 'Овал', hotkey: 'E' },
  { tool: 'polygon', label: 'Многоугольник', hotkey: 'G' },
  { tool: 'text', label: 'Текст', hotkey: 'T' },
  { tool: 'number', label: 'Номер пати', hotkey: 'N' },
  { tool: 'icon', label: 'Иконка', hotkey: 'I' },
  { tool: 'erase', label: 'Ластик', hotkey: 'D' },
];

export default function ToolPanel() {
  const tool = useStore((s) => s.tool);
  const setTool = useStore((s) => s.setTool);
  const style = useStore((s) => s.style);
  const setStyle = useStore((s) => s.setStyle);
  const parties = useStore((s) => s.plan.parties);
  const activePartyId = useStore((s) => s.activePartyId);
  const setActivePartyId = useStore((s) => s.setActivePartyId);
  const selectedIds = useStore((s) => s.selectedIds);
  const playAnimation = useStore((s) => s.playAnimation);
  const setPlayAnimation = useStore((s) => s.setPlayAnimation);
  const updateSelected = useStore((s) => s.updateSelected);

  /** Стиль применяем и к выбранным фигурам — так удобнее править готовый план. */
  const applyStyle = (patch: Parameters<typeof setStyle>[0]) => {
    setStyle(patch);
    if (selectedIds.length) {
      const shapePatch: Record<string, unknown> = {};
      if (patch.color !== undefined) shapePatch.color = patch.color;
      if (patch.strokeWidth !== undefined) shapePatch.strokeWidth = patch.strokeWidth;
      if (patch.opacity !== undefined) shapePatch.opacity = patch.opacity;
      if (patch.fillOpacity !== undefined) shapePatch.fillOpacity = patch.fillOpacity;
      if (patch.dash !== undefined) shapePatch.dash = patch.dash;
      if (patch.animated !== undefined) shapePatch.animated = patch.animated;
      if (Object.keys(shapePatch).length) updateSelected(shapePatch);
    }
  };

  return (
    <aside className="tool-panel">
      <div className="tool-grid">
        {TOOLS.map((t) => (
          <button
            key={t.tool}
            type="button"
            className={`tool-btn ${tool === t.tool ? 'active' : ''}`}
            title={`${t.label} (${t.hotkey})`}
            onClick={() => setTool(t.tool)}
          >
            <ToolIcon name={t.tool} />
          </button>
        ))}
      </div>

      <div className="panel-section">
        <h3>Цвет</h3>
        <div className="swatches">
          {PALETTE.map((c) => (
            <button
              key={c.value}
              type="button"
              title={c.name}
              className={`swatch ${style.color === c.value ? 'active' : ''}`}
              style={{ background: c.value }}
              onClick={() => applyStyle({ color: c.value })}
            />
          ))}
          <label className="swatch custom" title="Свой цвет">
            <input
              type="color"
              value={style.color}
              onChange={(e) => applyStyle({ color: e.target.value })}
            />
          </label>
        </div>
      </div>

      <div className="panel-section">
        <h3>Линия</h3>
        <label className="range-row">
          <span>Толщина</span>
          <input
            type="range"
            min={1}
            max={30}
            value={style.strokeWidth}
            onChange={(e) => applyStyle({ strokeWidth: Number(e.target.value) })}
          />
          <b>{style.strokeWidth}</b>
        </label>
        <label className="range-row">
          <span>Прозрачн.</span>
          <input
            type="range"
            min={10}
            max={100}
            value={Math.round(style.opacity * 100)}
            onChange={(e) => applyStyle({ opacity: Number(e.target.value) / 100 })}
          />
          <b>{Math.round(style.opacity * 100)}%</b>
        </label>
        <label className="range-row">
          <span>Заливка</span>
          <input
            type="range"
            min={0}
            max={90}
            value={Math.round(style.fillOpacity * 100)}
            onChange={(e) => applyStyle({ fillOpacity: Number(e.target.value) / 100 })}
          />
          <b>{Math.round(style.fillOpacity * 100)}%</b>
        </label>
        <div className="toggle-row">
          <label className="check">
            <input
              type="checkbox"
              checked={style.dash}
              onChange={(e) => applyStyle({ dash: e.target.checked })}
            />
            Пунктир
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={style.animated}
              onChange={(e) => applyStyle({ animated: e.target.checked })}
            />
            Анимация
          </label>
        </div>
        <label className="check" title="Не влияет на экспорт: выключите, если ноутбук греется">
          <input
            type="checkbox"
            checked={playAnimation}
            onChange={(e) => setPlayAnimation(e.target.checked)}
          />
          Проигрывать анимацию
        </label>
      </div>

      {tool === 'number' && (
        <div className="panel-section">
          <h3>Пати для номера</h3>
          <div className="party-chips">
            <button
              type="button"
              className={`party-chip ${!activePartyId ? 'active' : ''}`}
              onClick={() => setActivePartyId(null)}
            >
              авто
            </button>
            {parties.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`party-chip ${activePartyId === p.id ? 'active' : ''}`}
                style={{ borderColor: p.color, color: p.color }}
                onClick={() => setActivePartyId(p.id)}
                title={p.name}
              >
                {p.number}
              </button>
            ))}
          </div>
          <label className="range-row">
            <span>Размер</span>
            <input
              type="range"
              min={12}
              max={80}
              value={style.numberRadius}
              onChange={(e) => setStyle({ numberRadius: Number(e.target.value) })}
            />
            <b>{style.numberRadius}</b>
          </label>
        </div>
      )}

      {tool === 'icon' && (
        <div className="panel-section">
          <h3>Иконка</h3>
          <div className="icon-grid">
            {ICONS.map((icon) => (
              <button
                key={icon.key}
                type="button"
                className={`icon-btn-lg ${style.icon === icon.key ? 'active' : ''}`}
                title={icon.label}
                onClick={() => setStyle({ icon: icon.key })}
              >
                <IconGlyph name={icon.key} size={22} />
              </button>
            ))}
          </div>
          <label className="range-row">
            <span>Размер</span>
            <input
              type="range"
              min={18}
              max={120}
              value={style.iconSize}
              onChange={(e) => setStyle({ iconSize: Number(e.target.value) })}
            />
            <b>{style.iconSize}</b>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={style.iconRoleColor}
              onChange={(e) => setStyle({ iconRoleColor: e.target.checked })}
            />
            Цвет по классу
          </label>
        </div>
      )}

      {tool === 'text' && (
        <div className="panel-section">
          <h3>Текст</h3>
          <label className="range-row">
            <span>Кегль</span>
            <input
              type="range"
              min={12}
              max={120}
              value={style.fontSize}
              onChange={(e) => setStyle({ fontSize: Number(e.target.value) })}
            />
            <b>{style.fontSize}</b>
          </label>
        </div>
      )}

      {(tool === 'curve' || tool === 'polygon') && (
        <div className="panel-section">
          <h3>Сглаживание</h3>
          <label className="range-row">
            <span>Кривизна</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(style.tension * 100)}
              onChange={(e) => setStyle({ tension: Number(e.target.value) / 100 })}
            />
            <b>{Math.round(style.tension * 100)}%</b>
          </label>
        </div>
      )}
    </aside>
  );
}
