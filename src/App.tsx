import { useEffect, useState } from 'react';
import MapCanvas from './components/MapCanvas';
import ToolPanel from './components/ToolPanel';
import TopBar from './components/TopBar';
import ScenesBar from './components/ScenesBar';
import PropertiesPanel from './components/PropertiesPanel';
import PartiesPanel from './components/PartiesPanel';
import NotesPanel from './components/NotesPanel';
import MapLibrary from './components/MapLibrary';
import ExportDialog from './components/ExportDialog';
import PlansDialog from './components/PlansDialog';
import { useStore } from './store';
import type { Tool } from './types';

type Panel = 'props' | 'parties' | 'notes';

/** Ключи — физические коды клавиш, чтобы горячие клавиши работали в любой раскладке. */
const HOTKEYS: Record<string, Tool> = {
  KeyV: 'select',
  KeyH: 'hand',
  KeyP: 'pen',
  KeyA: 'arrow',
  KeyC: 'curve',
  KeyL: 'line',
  KeyR: 'rect',
  KeyE: 'ellipse',
  KeyG: 'polygon',
  KeyT: 'text',
  KeyN: 'number',
  KeyI: 'icon',
  KeyD: 'erase',
};

/** Код клавиши с запасным вариантом для браузеров без KeyboardEvent.code. */
function keyCode(e: KeyboardEvent): string {
  if (e.code) return e.code;
  return e.key.length === 1 ? `Key${e.key.toUpperCase()}` : e.key;
}

/** Поля ввода текста забирают клавиши себе, ползунки и чекбоксы — нет. */
function isTextEntry(el: EventTarget | null): boolean {
  const node = el as HTMLElement | null;
  if (!node) return false;
  if (node.isContentEditable) return true;
  if (node.tagName === 'TEXTAREA') return true;
  if (node.tagName === 'INPUT') {
    const type = (node as HTMLInputElement).type;
    return !['range', 'checkbox', 'radio', 'color', 'button', 'submit', 'reset', 'file'].includes(type);
  }
  return false;
}

export default function App() {
  const [panel, setPanel] = useState<Panel>('props');
  const [mapsOpen, setMapsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);

  const refreshMaps = useStore((s) => s.refreshMaps);
  const setTool = useStore((s) => s.setTool);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const selectedIds = useStore((s) => s.selectedIds);
  const removeShapes = useStore((s) => s.removeShapes);
  const duplicateSelected = useStore((s) => s.duplicateSelected);
  const setSelection = useStore((s) => s.setSelection);
  const editingTextId = useStore((s) => s.editingTextId);
  const addMapFromFile = useStore((s) => s.addMapFromFile);
  const setSceneMap = useStore((s) => s.setSceneMap);
  const plan = useStore((s) => s.plan);

  useEffect(() => {
    void refreshMaps();
  }, [refreshMaps]);

  /* Горячие клавиши */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTextEntry(e.target) || editingTextId) return;

      const code = keyCode(e);
      if (e.ctrlKey || e.metaKey) {
        if (code === 'KeyZ') {
          e.preventDefault();
          if (e.shiftKey) redo();
          else undo();
        } else if (code === 'KeyY') {
          e.preventDefault();
          redo();
        } else if (code === 'KeyD') {
          e.preventDefault();
          duplicateSelected();
        } else if (code === 'KeyA') {
          e.preventDefault();
          const scene = plan.scenes.find((s) => s.id === plan.activeSceneId);
          setSelection(scene ? scene.shapes.map((s) => s.id) : []);
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.length) {
          e.preventDefault();
          removeShapes(selectedIds);
        }
        return;
      }
      if (e.key === 'Escape') {
        if (selectedIds.length) setSelection([]);
        return;
      }
      if (HOTKEYS[code]) {
        e.preventDefault();
        setTool(HOTKEYS[code]);
      }
    };
    // capture: перехватываем раньше, чем событие успеет заглушить кто-то другой
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [duplicateSelected, editingTextId, plan, redo, removeShapes, selectedIds, setSelection, setTool, undo]);

  /* После клика мышью по кнопке снимаем с неё фокус: иначе пробел и Enter
     повторно нажимают её вместо панорамы и завершения ломаной. */
  useEffect(() => {
    const onMouseUp = (e: MouseEvent) => {
      const button = (e.target as HTMLElement | null)?.closest?.('button');
      if (button instanceof HTMLElement) button.blur();
    };
    window.addEventListener('mouseup', onMouseUp);
    return () => window.removeEventListener('mouseup', onMouseUp);
  }, []);

  /* Вставка скриншота карты из буфера обмена */
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith('image/'));
      if (!item) return;
      const file = item.getAsFile();
      if (!file) return;
      e.preventDefault();
      const map = await addMapFromFile(file, `Из буфера ${new Date().toLocaleTimeString('ru-RU')}`);
      if (map) setSceneMap(plan.activeSceneId, map.id);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addMapFromFile, plan.activeSceneId, setSceneMap]);

  return (
    <div className="app">
      <TopBar
        onOpenMaps={() => setMapsOpen(true)}
        onOpenExport={() => setExportOpen(true)}
        onOpenPlans={() => setPlansOpen(true)}
      />
      <div className="workspace">
        <ToolPanel />
        <main className="stage-column">
          <MapCanvas />
          <ScenesBar />
        </main>
        <aside className="side-panel">
          <nav className="panel-tabs">
            <button
              type="button"
              className={panel === 'props' ? 'active' : ''}
              onClick={() => setPanel('props')}
            >
              Свойства
            </button>
            <button
              type="button"
              className={panel === 'parties' ? 'active' : ''}
              onClick={() => setPanel('parties')}
            >
              Пати
            </button>
            <button
              type="button"
              className={panel === 'notes' ? 'active' : ''}
              onClick={() => setPanel('notes')}
            >
              Заметки
            </button>
          </nav>
          {panel === 'props' && <PropertiesPanel />}
          {panel === 'parties' && <PartiesPanel />}
          {panel === 'notes' && <NotesPanel />}
        </aside>
      </div>

      {mapsOpen && <MapLibrary onClose={() => setMapsOpen(false)} />}
      {exportOpen && <ExportDialog onClose={() => setExportOpen(false)} />}
      {plansOpen && <PlansDialog onClose={() => setPlansOpen(false)} />}
    </div>
  );
}
