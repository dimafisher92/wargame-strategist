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

const HOTKEYS: Record<string, Tool> = {
  v: 'select',
  h: 'hand',
  p: 'pen',
  a: 'arrow',
  c: 'curve',
  l: 'line',
  r: 'rect',
  e: 'ellipse',
  g: 'polygon',
  t: 'text',
  n: 'number',
  i: 'icon',
  d: 'erase',
};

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
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (typing || editingTextId) return;

      const key = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) {
        if (key === 'z') {
          e.preventDefault();
          if (e.shiftKey) redo();
          else undo();
        } else if (key === 'y') {
          e.preventDefault();
          redo();
        } else if (key === 'd') {
          e.preventDefault();
          duplicateSelected();
        } else if (key === 'a') {
          e.preventDefault();
          const scene = plan.scenes.find((s) => s.id === plan.activeSceneId);
          setSelection(scene ? scene.shapes.map((s) => s.id) : []);
        }
        return;
      }

      if (key === 'delete' || key === 'backspace') {
        if (selectedIds.length) {
          e.preventDefault();
          removeShapes(selectedIds);
        }
        return;
      }
      if (HOTKEYS[key]) {
        e.preventDefault();
        setTool(HOTKEYS[key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [duplicateSelected, editingTextId, plan, redo, removeShapes, selectedIds, setSelection, setTool, undo]);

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
