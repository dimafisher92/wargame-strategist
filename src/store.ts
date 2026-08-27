import { create } from 'zustand';
import type { DrawStyle, MapAsset, Party, PartyMember, Plan, Role, Scene, Shape, Tool } from './types';
import { createParty, createPlan, createScene, DEFAULT_STYLE } from './lib/defaults';
import { uid } from './lib/id';
import { deleteStoredMap, listStoredMaps, putStoredMap } from './lib/idb';
import { normalizeMapImage } from './lib/image';

const PLANS_KEY = 'ws:plans';
const ACTIVE_KEY = 'ws:activePlan';
const STYLE_KEY = 'ws:style';
const HIDDEN_MAPS_KEY = 'ws:hiddenMaps';
const MAP_NAMES_KEY = 'ws:mapNames';
const PLAY_ANIMATION_KEY = 'ws:playAnimation';
const HISTORY_LIMIT = 80;

function readPlans(): Plan[] {
  try {
    const raw = localStorage.getItem(PLANS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Plan[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePlans(plans: Plan[]) {
  try {
    localStorage.setItem(PLANS_KEY, JSON.stringify(plans));
  } catch (err) {
    console.warn('Не удалось сохранить планы', err);
  }
}

function readStyle(): DrawStyle {
  try {
    const raw = localStorage.getItem(STYLE_KEY);
    if (!raw) return { ...DEFAULT_STYLE };
    return { ...DEFAULT_STYLE, ...(JSON.parse(raw) as Partial<DrawStyle>) };
  } catch {
    return { ...DEFAULT_STYLE };
  }
}

function readHiddenMaps(): string[] {
  try {
    const raw = localStorage.getItem(HIDDEN_MAPS_KEY);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeHiddenMaps(ids: string[]) {
  try {
    localStorage.setItem(HIDDEN_MAPS_KEY, JSON.stringify(ids));
  } catch {
    /* приватный режим — просто не сохраняем */
  }
}

function readMapNames(): Record<string, string> {
  try {
    const raw = localStorage.getItem(MAP_NAMES_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMapNames(names: Record<string, string>) {
  try {
    localStorage.setItem(MAP_NAMES_KEY, JSON.stringify(names));
  } catch {
    /* приватный режим — просто не сохраняем */
  }
}

function initialPlan(): Plan {
  const plans = readPlans();
  const activeId = localStorage.getItem(ACTIVE_KEY);
  const found = plans.find((p) => p.id === activeId) ?? plans[0];
  if (found) return migratePlan(found);
  const fresh = createPlan('План осады');
  writePlans([fresh]);
  return fresh;
}

/** Роли из ранних версий — до перехода на классы Throne and Liberty. */
const LEGACY_ROLES: Record<string, Role> = {
  dps: 'gsdagger',
  ranged: 'crossbow',
  support: 'mage',
};

/** Мягкая миграция планов, сохранённых прошлыми версиями. */
function migratePlan(plan: Plan): Plan {
  const scenes = plan.scenes?.length ? plan.scenes : [createScene('Шаг 1')];
  (plan.parties ?? []).forEach((party) => {
    party.members = (party.members ?? []).map((member) => ({
      ...member,
      role: LEGACY_ROLES[member.role as string] ?? member.role,
    }));
  });
  return {
    ...plan,
    scenes,
    parties: plan.parties ?? [],
    activeSceneId: scenes.some((s) => s.id === plan.activeSceneId) ? plan.activeSceneId : scenes[0].id,
    legend: { visible: true, x: 24, y: 24, showRoles: true, showParties: true, ...((plan.legend ?? {}) as Partial<Plan['legend']>) },
  };
}

export interface AppState {
  plan: Plan;
  planList: { id: string; name: string; updatedAt: number }[];
  maps: MapAsset[];
  /** Встроенные карты, скрытые пользователем из библиотеки. */
  hiddenMapIds: string[];
  /** Переименованные встроенные карты: id -> своё название. */
  mapNames: Record<string, string>;
  /** Проигрывать бегущий пунктир на холсте (на экспорт не влияет). */
  playAnimation: boolean;
  tool: Tool;
  style: DrawStyle;
  selectedIds: string[];
  editingTextId: string | null;
  activePartyId: string | null;
  past: Plan[];
  future: Plan[];

  setTool: (tool: Tool) => void;
  setStyle: (patch: Partial<DrawStyle>) => void;
  setSelection: (ids: string[]) => void;
  toggleSelection: (id: string) => void;
  setEditingText: (id: string | null) => void;
  setActivePartyId: (id: string | null) => void;
  setPlayAnimation: (value: boolean) => void;

  activeScene: () => Scene;
  addShape: (shape: Shape) => void;
  updateShape: (id: string, patch: Partial<Shape>, history?: boolean) => void;
  updateSelected: (patch: Partial<Shape>) => void;
  removeShapes: (ids: string[]) => void;
  duplicateSelected: () => void;
  reorderSelected: (direction: 'front' | 'back' | 'forward' | 'backward') => void;
  clearScene: () => void;

  addScene: () => void;
  duplicateScene: (id: string) => void;
  removeScene: (id: string) => void;
  renameScene: (id: string, name: string) => void;
  setActiveScene: (id: string) => void;
  setSceneNote: (id: string, note: string) => void;
  setSceneMap: (id: string, mapId: string | null) => void;
  moveScene: (id: string, delta: number) => void;

  addParty: () => void;
  updateParty: (id: string, patch: Partial<Party>) => void;
  removeParty: (id: string) => void;
  addMember: (partyId: string) => void;
  updateMember: (partyId: string, memberId: string, patch: Partial<PartyMember>) => void;
  removeMember: (partyId: string, memberId: string) => void;

  setPlanField: (patch: Partial<Pick<Plan, 'name' | 'description'>>) => void;
  setLegend: (patch: Partial<Plan['legend']>) => void;
  newPlan: () => void;
  openPlan: (id: string) => void;
  deletePlan: (id: string) => void;
  duplicatePlan: () => void;
  importPlan: (data: Plan) => void;

  pushHistory: () => void;
  undo: () => void;
  redo: () => void;

  refreshMaps: () => Promise<void>;
  addMapFromFile: (file: File | Blob, name: string) => Promise<MapAsset | null>;
  removeMap: (id: string) => Promise<void>;
  renameMap: (id: string, name: string) => Promise<void>;
  hideMap: (id: string) => void;
  restoreMap: (id: string) => void;
  restoreAllMaps: () => void;
}

function planListFrom(plans: Plan[]) {
  return plans
    .map((p) => ({ id: p.id, name: p.name, updatedAt: p.updatedAt }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export const useStore = create<AppState>()((set, get) => {
  /** Изменение плана с записью в историю и сохранением. */
  const mutate = (recipe: (plan: Plan) => void, history = true) => {
    const state = get();
    const prev = state.plan;
    const next = structuredClone(prev) as Plan;
    recipe(next);
    next.updatedAt = Date.now();
    const past = history ? [...state.past, prev].slice(-HISTORY_LIMIT) : state.past;
    set({ plan: next, past, future: history ? [] : state.future });
    persist(next);
  };

  const persist = (plan: Plan) => {
    const plans = readPlans().filter((p) => p.id !== plan.id);
    plans.push(plan);
    writePlans(plans);
    localStorage.setItem(ACTIVE_KEY, plan.id);
    set({ planList: planListFrom(plans) });
  };

  const withScene = (plan: Plan): Scene => {
    const scene = plan.scenes.find((s) => s.id === plan.activeSceneId);
    return scene ?? plan.scenes[0];
  };

  const start = initialPlan();
  const startPlans = readPlans();

  return {
    plan: start,
    planList: planListFrom(startPlans.length ? startPlans : [start]),
    maps: [],
    hiddenMapIds: readHiddenMaps(),
    mapNames: readMapNames(),
    playAnimation: localStorage.getItem(PLAY_ANIMATION_KEY) !== '0',
    tool: 'select',
    style: readStyle(),
    selectedIds: [],
    editingTextId: null,
    activePartyId: start.parties[0]?.id ?? null,
    past: [],
    future: [],

    setTool: (tool) => set({ tool, selectedIds: tool === 'select' ? get().selectedIds : [] }),
    setStyle: (patch) => {
      const style = { ...get().style, ...patch };
      set({ style });
      try {
        localStorage.setItem(STYLE_KEY, JSON.stringify(style));
      } catch {
        /* приватный режим — просто не сохраняем */
      }
    },
    setSelection: (ids) => set({ selectedIds: ids }),
    toggleSelection: (id) => {
      const ids = get().selectedIds;
      set({ selectedIds: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id] });
    },
    setEditingText: (id) => set({ editingTextId: id }),
    setActivePartyId: (id) => set({ activePartyId: id }),
    setPlayAnimation: (value) => {
      try {
        localStorage.setItem(PLAY_ANIMATION_KEY, value ? '1' : '0');
      } catch {
        /* приватный режим — просто не сохраняем */
      }
      set({ playAnimation: value });
    },

    activeScene: () => withScene(get().plan),

    addShape: (shape) =>
      mutate((plan) => {
        withScene(plan).shapes.push(shape);
      }),

    updateShape: (id, patch, history = true) =>
      mutate((plan) => {
        const scene = withScene(plan);
        const idx = scene.shapes.findIndex((s) => s.id === id);
        if (idx >= 0) scene.shapes[idx] = { ...scene.shapes[idx], ...patch } as Shape;
      }, history),

    updateSelected: (patch) =>
      mutate((plan) => {
        const scene = withScene(plan);
        const ids = new Set(get().selectedIds);
        scene.shapes = scene.shapes.map((s) => (ids.has(s.id) ? ({ ...s, ...patch } as Shape) : s));
      }),

    removeShapes: (ids) => {
      const set0 = new Set(ids);
      mutate((plan) => {
        const scene = withScene(plan);
        scene.shapes = scene.shapes.filter((s) => !set0.has(s.id));
      });
      set({ selectedIds: get().selectedIds.filter((id) => !set0.has(id)) });
    },

    duplicateSelected: () => {
      const ids = new Set(get().selectedIds);
      const newIds: string[] = [];
      mutate((plan) => {
        const scene = withScene(plan);
        scene.shapes.filter((s) => ids.has(s.id)).forEach((s) => {
          const copy = structuredClone(s) as Shape;
          copy.id = uid('shape');
          copy.x += 24;
          copy.y += 24;
          newIds.push(copy.id);
          scene.shapes.push(copy);
        });
      });
      set({ selectedIds: newIds });
    },

    reorderSelected: (direction) =>
      mutate((plan) => {
        const scene = withScene(plan);
        const ids = new Set(get().selectedIds);
        const picked = scene.shapes.filter((s) => ids.has(s.id));
        if (!picked.length) return;
        const rest = scene.shapes.filter((s) => !ids.has(s.id));
        if (direction === 'front') scene.shapes = [...rest, ...picked];
        else if (direction === 'back') scene.shapes = [...picked, ...rest];
        else {
          const step = direction === 'forward' ? 1 : -1;
          const list = [...scene.shapes];
          const indexes = list.map((s, i) => ({ s, i })).filter(({ s }) => ids.has(s.id)).map(({ i }) => i);
          const ordered = step > 0 ? indexes.reverse() : indexes;
          ordered.forEach((i) => {
            const j = i + step;
            if (j < 0 || j >= list.length) return;
            [list[i], list[j]] = [list[j], list[i]];
          });
          scene.shapes = list;
        }
      }),

    clearScene: () => {
      mutate((plan) => {
        withScene(plan).shapes = [];
      });
      set({ selectedIds: [] });
    },

    addScene: () => {
      const current = withScene(get().plan);
      const id = uid('scene');
      mutate((plan) => {
        const scene = createScene(`Шаг ${plan.scenes.length + 1}`, current.mapId);
        scene.id = id;
        plan.scenes.push(scene);
        plan.activeSceneId = id;
      });
      set({ selectedIds: [] });
    },

    duplicateScene: (id) => {
      const newId = uid('scene');
      mutate((plan) => {
        const idx = plan.scenes.findIndex((s) => s.id === id);
        if (idx < 0) return;
        const copy = structuredClone(plan.scenes[idx]);
        copy.id = newId;
        copy.name = `${copy.name} (копия)`;
        copy.shapes = copy.shapes.map((s) => ({ ...s, id: uid('shape') }));
        plan.scenes.splice(idx + 1, 0, copy);
        plan.activeSceneId = newId;
      });
      set({ selectedIds: [] });
    },

    removeScene: (id) =>
      mutate((plan) => {
        if (plan.scenes.length <= 1) return;
        plan.scenes = plan.scenes.filter((s) => s.id !== id);
        if (plan.activeSceneId === id) plan.activeSceneId = plan.scenes[0].id;
      }),

    renameScene: (id, name) =>
      mutate((plan) => {
        const scene = plan.scenes.find((s) => s.id === id);
        if (scene) scene.name = name;
      }),

    setActiveScene: (id) => {
      mutate((plan) => {
        plan.activeSceneId = id;
      }, false);
      set({ selectedIds: [] });
    },

    setSceneNote: (id, note) =>
      mutate((plan) => {
        const scene = plan.scenes.find((s) => s.id === id);
        if (scene) scene.note = note;
      }, false),

    setSceneMap: (id, mapId) =>
      mutate((plan) => {
        const scene = plan.scenes.find((s) => s.id === id);
        if (scene) scene.mapId = mapId;
      }),

    moveScene: (id, delta) =>
      mutate((plan) => {
        const idx = plan.scenes.findIndex((s) => s.id === id);
        const next = idx + delta;
        if (idx < 0 || next < 0 || next >= plan.scenes.length) return;
        const [scene] = plan.scenes.splice(idx, 1);
        plan.scenes.splice(next, 0, scene);
      }),

    addParty: () =>
      mutate((plan) => {
        const nextNumber = plan.parties.reduce((max, p) => Math.max(max, p.number), 0) + 1;
        plan.parties.push(createParty(nextNumber));
      }),

    updateParty: (id, patch) =>
      mutate((plan) => {
        const idx = plan.parties.findIndex((p) => p.id === id);
        if (idx >= 0) plan.parties[idx] = { ...plan.parties[idx], ...patch };
      }, false),

    removeParty: (id) =>
      mutate((plan) => {
        plan.parties = plan.parties.filter((p) => p.id !== id);
        plan.scenes.forEach((scene) => {
          scene.shapes.forEach((s) => {
            if (s.type === 'number' && s.partyId === id) s.partyId = null;
          });
        });
      }),

    addMember: (partyId) =>
      mutate((plan) => {
        const party = plan.parties.find((p) => p.id === partyId);
        if (party) party.members.push({ id: uid('member'), role: 'gsdagger', name: '' });
      }),

    updateMember: (partyId, memberId, patch) =>
      mutate((plan) => {
        const party = plan.parties.find((p) => p.id === partyId);
        const idx = party?.members.findIndex((m) => m.id === memberId) ?? -1;
        if (party && idx >= 0) party.members[idx] = { ...party.members[idx], ...patch };
      }, false),

    removeMember: (partyId, memberId) =>
      mutate((plan) => {
        const party = plan.parties.find((p) => p.id === partyId);
        if (party) party.members = party.members.filter((m) => m.id !== memberId);
      }),

    setPlanField: (patch) =>
      mutate((plan) => {
        Object.assign(plan, patch);
      }, false),

    setLegend: (patch) =>
      mutate((plan) => {
        plan.legend = { ...plan.legend, ...patch };
      }, false),

    newPlan: () => {
      const plan = createPlan(`План ${new Date().toLocaleDateString('ru-RU')}`);
      set({ plan, past: [], future: [], selectedIds: [] });
      persist(plan);
    },

    openPlan: (id) => {
      const found = readPlans().find((p) => p.id === id);
      if (!found) return;
      const plan = migratePlan(found);
      set({ plan, past: [], future: [], selectedIds: [] });
      localStorage.setItem(ACTIVE_KEY, plan.id);
    },

    deletePlan: (id) => {
      const plans = readPlans().filter((p) => p.id !== id);
      writePlans(plans);
      set({ planList: planListFrom(plans) });
      if (get().plan.id === id) {
        const next = plans[0] ? migratePlan(plans[0]) : createPlan('Новый план');
        set({ plan: next, past: [], future: [], selectedIds: [] });
        persist(next);
      }
    },

    duplicatePlan: () => {
      const copy = structuredClone(get().plan);
      copy.id = uid('plan');
      copy.name = `${copy.name} (копия)`;
      copy.createdAt = Date.now();
      copy.updatedAt = Date.now();
      set({ plan: copy, past: [], future: [], selectedIds: [] });
      persist(copy);
    },

    importPlan: (data) => {
      const plan = migratePlan({ ...data, id: uid('plan'), updatedAt: Date.now() });
      set({ plan, past: [], future: [], selectedIds: [] });
      persist(plan);
    },

    pushHistory: () => {
      const { past, plan } = get();
      set({ past: [...past, structuredClone(plan)].slice(-HISTORY_LIMIT), future: [] });
    },

    undo: () => {
      const { past, plan, future } = get();
      if (!past.length) return;
      const prev = past[past.length - 1];
      set({ plan: prev, past: past.slice(0, -1), future: [...future, plan], selectedIds: [] });
      persist(prev);
    },

    redo: () => {
      const { past, plan, future } = get();
      if (!future.length) return;
      const next = future[future.length - 1];
      set({ plan: next, past: [...past, plan], future: future.slice(0, -1), selectedIds: [] });
      persist(next);
    },

    refreshMaps: async () => {
      const stored = await listStoredMaps();
      const builtin = await loadBuiltinMaps();
      const names = get().mapNames;
      set({
        maps: [...builtin, ...stored].map((map) =>
          names[map.id] ? { ...map, name: names[map.id] } : map,
        ),
      });
    },

    addMapFromFile: async (file, name) => {
      try {
        const { src, width, height } = await normalizeMapImage(file);
        const map: MapAsset = {
          id: uid('map'),
          name: name || 'Карта',
          src,
          width,
          height,
          builtin: false,
          createdAt: Date.now(),
        };
        await putStoredMap(map);
        await get().refreshMaps();
        return map;
      } catch (err) {
        console.error(err);
        return null;
      }
    },

    removeMap: async (id) => {
      await deleteStoredMap(id);
      const names = { ...get().mapNames };
      if (names[id]) {
        delete names[id];
        writeMapNames(names);
        set({ mapNames: names });
      }
      // подчищаем ссылки во всех планах, иначе шаг остался бы с пустым холстом
      const plans = readPlans().map((p) => ({
        ...p,
        scenes: p.scenes?.map((scene) => (scene.mapId === id ? { ...scene, mapId: null } : scene)) ?? [],
      }));
      writePlans(plans);
      const current = get().plan;
      if (current.scenes.some((scene) => scene.mapId === id)) {
        set({
          plan: {
            ...current,
            scenes: current.scenes.map((scene) => (scene.mapId === id ? { ...scene, mapId: null } : scene)),
          },
        });
      }
      set({ planList: planListFrom(plans) });
      await get().refreshMaps();
    },

    renameMap: async (id, name) => {
      const clean = name.trim();
      const map = get().maps.find((m) => m.id === id);
      if (!map) return;

      if (map.builtin) {
        // встроенные карты лежат в репозитории — своё название держим отдельно
        const names = { ...get().mapNames };
        if (clean) names[id] = clean;
        else delete names[id];
        writeMapNames(names);
        set({ mapNames: names });
      } else {
        if (!clean) return;
        const names = { ...get().mapNames };
        delete names[id];
        writeMapNames(names);
        set({ mapNames: names });
        await putStoredMap({ ...map, name: clean });
      }
      await get().refreshMaps();
    },

    hideMap: (id) => {
      const ids = Array.from(new Set([...get().hiddenMapIds, id]));
      writeHiddenMaps(ids);
      set({ hiddenMapIds: ids });
    },

    restoreMap: (id) => {
      const ids = get().hiddenMapIds.filter((x) => x !== id);
      writeHiddenMaps(ids);
      set({ hiddenMapIds: ids });
    },

    restoreAllMaps: () => {
      writeHiddenMaps([]);
      set({ hiddenMapIds: [] });
    },
  };
});

interface BuiltinManifestEntry {
  id: string;
  name: string;
  file: string;
  width: number;
  height: number;
}

let builtinCache: MapAsset[] | null = null;

async function loadBuiltinMaps(): Promise<MapAsset[]> {
  if (builtinCache) return builtinCache;
  const base = import.meta.env.BASE_URL ?? '/';
  try {
    const res = await fetch(`${base}maps/manifest.json`);
    if (!res.ok) throw new Error(String(res.status));
    const entries = (await res.json()) as BuiltinManifestEntry[];
    builtinCache = entries.map((e) => ({
      id: e.id,
      name: e.name,
      src: `${base}maps/${e.file}`,
      width: e.width,
      height: e.height,
      builtin: true,
      createdAt: 0,
    }));
  } catch {
    builtinCache = [];
  }
  return builtinCache;
}
