import { useStore } from '../store';
import type { Role } from '../types';
import { PARTY_COLORS } from '../lib/defaults';
import { ROLE_LABELS } from '../lib/palette';
import { IconGlyph, ToolIcon } from './ui/Glyph';

const ROLES: Role[] = ['tank', 'spear', 'mage', 'crossbow', 'gsdagger', 'healer'];

export default function PartiesPanel() {
  const parties = useStore((s) => s.plan.parties);
  const addParty = useStore((s) => s.addParty);
  const updateParty = useStore((s) => s.updateParty);
  const removeParty = useStore((s) => s.removeParty);
  const addMember = useStore((s) => s.addMember);
  const updateMember = useStore((s) => s.updateMember);
  const removeMember = useStore((s) => s.removeMember);
  const activePartyId = useStore((s) => s.activePartyId);
  const setActivePartyId = useStore((s) => s.setActivePartyId);
  const legend = useStore((s) => s.plan.legend);
  const setLegend = useStore((s) => s.setLegend);

  return (
    <div className="panel-body">
      <p className="muted">
        Пати задают цвет и номер маркеров на карте. Выберите пати, затем инструмент «Номер» — клик
        по карте поставит нужную цифру.
      </p>

      <div className="panel-section">
        <h3>Легенда на карте</h3>
        <label className="check">
          <input
            type="checkbox"
            checked={legend.visible}
            onChange={(e) => setLegend({ visible: e.target.checked })}
          />
          Показывать легенду
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={legend.showRoles}
            onChange={(e) => setLegend({ showRoles: e.target.checked })}
          />
          Классы (Танк / Копье / Маг …)
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={legend.showParties}
            onChange={(e) => setLegend({ showParties: e.target.checked })}
          />
          Список пати
        </label>
      </div>

      {parties.map((party) => (
        <div
          key={party.id}
          className={`party-card ${activePartyId === party.id ? 'active' : ''}`}
          style={{ borderLeftColor: party.color }}
          onClick={() => setActivePartyId(party.id)}
        >
          <div className="party-head">
            <input
              className="party-number"
              type="number"
              min={1}
              max={99}
              value={party.number}
              onChange={(e) => updateParty(party.id, { number: Number(e.target.value) })}
            />
            <input
              className="party-name"
              type="text"
              value={party.name}
              onChange={(e) => updateParty(party.id, { name: e.target.value })}
            />
            <button
              type="button"
              className="icon-btn danger"
              title="Удалить пати"
              onClick={() => removeParty(party.id)}
            >
              <ToolIcon name="trash" size={16} />
            </button>
          </div>

          <div className="color-row">
            {PARTY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`swatch sm ${party.color === c ? 'active' : ''}`}
                style={{ background: c }}
                onClick={() => updateParty(party.id, { color: c })}
              />
            ))}
          </div>

          <div className="members">
            {party.members.map((member) => (
              <div className="member-row" key={member.id}>
                <span className="role-icon" title={ROLE_LABELS[member.role]}>
                  <IconGlyph name={member.role} size={16} />
                </span>
                <select
                  value={member.role}
                  onChange={(e) => updateMember(party.id, member.id, { role: e.target.value as Role })}
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="ник / класс"
                  value={member.name}
                  onChange={(e) => updateMember(party.id, member.id, { name: e.target.value })}
                />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => removeMember(party.id, member.id)}
                  title="Убрать"
                >
                  ✕
                </button>
              </div>
            ))}
            <button type="button" className="link-btn" onClick={() => addMember(party.id)}>
              + игрок
            </button>
          </div>

          <textarea
            className="text-input"
            rows={2}
            placeholder="задача пати: например, держим восточный вход"
            value={party.note}
            onChange={(e) => updateParty(party.id, { note: e.target.value })}
          />
        </div>
      ))}

      <button type="button" className="wide-btn" onClick={addParty}>
        <ToolIcon name="plus" size={16} /> Добавить пати
      </button>
    </div>
  );
}
