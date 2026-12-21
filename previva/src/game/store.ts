import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { BAQ_STOP_IDS } from './content/barranquilla';
import { CITY_STOP_IDS, CAPITAL_BY_ID } from './content/capitals';
import type {
  Finding, MissionProgress, Profile, SceneId, SectorDef, SectorId, Settings, VisitRecord,
} from './types';
import { SPECIAL_SCENES } from './types';
import type { AccidentStep } from './content/accident';
import { SECTOR_META, META_BY_ID, loadSector, getLoadedSector } from './content/sectors';
import { STREET_BY_ID, STREET_META } from './content/street';
import { scoreMission, xpForMission, PASS_SCORE } from './scoring';
import { lms } from './lms/lmsAdapter';
import { buildLayout } from './layout';
import { LESSON_TEXT, type InfractionId, type InfractionRecord, type LessonStep } from './driving';
import { sfx } from './audio';

export type Screen = 'menu' | 'create' | 'game' | 'textmode';
export type Panel =
  | 'map' | 'inventory' | 'pause' | 'settings' | 'insurance' | 'risks' | 'missions'
  | 'performance' | 'history' | 'training' | 'hazard' | 'report' | 'debrief' | 'help' | 'goto'
  | 'docs' | 'seguros' | 'reten' | 'driveReport' | 'insurers' | 'metroDest'
  | 'accHeridos' | 'accLlamar' | 'accSoat' | 'accAviso' | 'siniestroVial' | 'claimSim' | 'sismo' | 'agencia' | 'proteccion' | 'soatFalso'
  | 'viaje' | 'baqRuta' | 'arlCaso' | 'posipedia' | 'pausas' | 'academia' | 'feria';

export interface DialogState {
  speaker: string;
  role?: string;
  lines: string[];
  idx: number;
  onDone?: () => void;
  choices?: { text: string; action: () => void }[];
}

export interface Toast { id: number; text: string; kind: 'info' | 'ok' | 'warn' | 'badge' }

export const BADGES = {
  explorador: 'Explorador de Riesgos',
  experto: 'Experto en Prevención',
  consultor: 'Consultor de Protección Integral',
  conductor: 'Conductor Responsable',
  siniestros: 'Gestor de Siniestros',
  asesor: 'Asesor Integral',
  caribe: 'Explorador del Caribe',
  colombia: 'Viajero por Colombia',
  posipedia: 'Guía Posipedia',
};

interface Persisted {
  profile: Profile | null;
  missions: Partial<Record<string, MissionProgress>>;
  xp: number;
  badges: string[];
  history: VisitRecord[];
  practice: Record<string, Finding>;
  settings: Settings;
  tutorialSeen: boolean;
  /** escuela de conducción: documentos, lección e infracciones */
  drive: DriveState;
  /** Barranquilla: paradas de la ruta de aprendizaje visitadas */
  baqStops?: Record<string, true>;
  /** capitales: paradas visitadas ("ciudad:parada") y ciudades visitadas */
  cityStops?: Record<string, true>;
  citiesVisited?: Record<string, true>;
  /** taller de inscripción al curso de 50 horas (Posipedia) completado */
  posipediaDone?: boolean;
  stamps?: Record<string,true>;
  campus?: Record<string,number>;
}

export interface DriveState {
  soat: boolean;
  /** el SOAT se compró a un vendedor informal: es falso y no aparece en el RUNT */
  soatFake?: boolean;
  autoPolicy: boolean | null;
  lesson: 'none' | 'active' | 'done';
  step: LessonStep;
  infractions: InfractionRecord[];
  retenOk: boolean;
  score?: number;
  bestScore?: number;
}
export const DEFAULT_DRIVE: DriveState = { soat: false, autoPolicy: null, lesson: 'none', step: 'instructor', infractions: [], retenOk: false };

interface Runtime {
  screen: Screen;
  scene: SceneId;
  sector: SectorDef | null;
  loading: { active: boolean; label: string; progress: number };
  spawn: { x: number; z: number; yaw: number };
  panel: Panel | null;
  dialog: DialogState | null;
  spotId: string | null;
  spotSector: string | null;
  reportSector: string | null;
  debriefId: string | null;
  /** aseguradora (ficticia) visitada y punto de regreso a la calle */
  insurerId: string;
  /** metro: estación actual, si se acaba de llegar en tren y viaje en curso */
  metroStation: string;
  metroArrival: boolean;
  metroRide: { from: string; to: string } | null;
  /** siniestro vial en la vía pública: paso actual del procedimiento */
  accidentStep: AccidentStep;
  /** siniestro de misión que se está simulando */
  claimSector: string | null;
  /** simulacro de sismo en curso */
  quake: 'none' | 'shaking' | 'evacuar' | 'done';
  officeReturn: { x: number; z: number; yaw: number } | null;
  /** al salir de un interior compartido (centro comercial, aseguradora) se vuelve a esta escena */
  exitTo: { scene: SceneId; x: number; z: number; yaw: number; mall?: string } | null;
  /** capital que se está recorriendo (escena genérica 'capital') */
  cityId: string;
  /** destino elegido en el mapa para la guía amarilla (GPS) */
  guide: { x: number; z: number; label: string } | null;
  /** Barranquilla: fin del aguacero simulado (ms de performance.now) */
  baqRain: number;
  /** caso de accidente laboral en la bodega portuaria */
  arlStep: 'none' | 'aviso' | 'caso' | 'fin';
  /** título grande de misión (inicio / superada) que se desvanece solo */
  banner: { id: number; title: string; subtitle?: string; kind: 'start' | 'passed' | 'retry' | 'info' } | null;
  /** objetivo actual mostrado como subtítulo temporal */
  objective: { id: number; text: string } | null;
  /** cuadro de ayuda temporal */
  help: { id: number; text: string } | null;
  objectiveSeen: number;
  infraction: { id: number; code: InfractionId; detail: string } | null;
  nearby: { id: string; label: string } | null;
  toasts: Toast[];
}

interface Actions {
  setScreen: (s: Screen) => void;
  newGame: (p: Profile, start?: () => void) => void;
  goScene: (s: SceneId, spawn?: { x: number; z: number; yaw: number }) => Promise<void>;
  openPanel: (p: Panel | null) => void;
  say: (d: Omit<DialogState, 'idx'>) => void;
  advanceDialog: () => void;
  closeDialog: () => void;
  openSpot: (sector: string, spotId: string) => void;
  briefMission: (id: string) => void;
  saveFinding: (sector: string, f: Finding) => void;
  completeMission: (id: string, decision: number, priorities: string[]) => void;
  resetMission: (id: string) => void;
  showBanner: (title: string, subtitle?: string, kind?: 'start' | 'passed' | 'retry' | 'info') => void;
  setObjective: (text: string | null) => void;
  showHelp: (text: string | null) => void;
  setDrive: (d: Partial<DriveState>) => void;
  addInfraction: (code: InfractionId, detail: string) => void;
  setLessonStep: (step: LessonStep) => void;
  updateSettings: (s: Partial<Settings>) => void;
  toast: (text: string, kind?: Toast['kind']) => void;
  setNearby: (n: { id: string; label: string } | null) => void;
  wipe: () => void;
  /** marca una parada de la ruta de Barranquilla (XP e insignia al completarlas) */
  visitStop: (id: string) => void;
  /** marca una parada de una capital y registra la ciudad como visitada */
  visitCityStop: (city: string, stop: string) => void;
  markCityVisited: (city: string) => void;
}

export type GameState = Persisted & Runtime & Actions;

/** Calidad inicial sugerida: "baja" en celulares o si el navegador renderiza sin GPU (por software). */
function suggestedQuality(): Settings['quality'] {
  try {
    if (window.matchMedia?.('(pointer: coarse)').matches) return 'baja';
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    const r = ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (/swiftshader|llvmpipe|software|basic render/i.test(r)) return 'baja';
  } catch { /* sin acceso a WebGL */ }
  return 'media';
}

export const DEFAULT_SETTINGS: Settings = {
  quality: typeof window !== 'undefined' ? suggestedQuality() : 'media',
  night: false,
  pointClick: false,
  sensitivity: 1,
  invertY: false,
  sound: true,
  showFps: false,
  largeText: false,
  unlockAll: false,
  reducedMotion: false,
  fov: 60,
  ambientSound: true,
};

const initialPersisted: Persisted = {
  profile: null,
  missions: {},
  xp: 0,
  badges: [],
  history: [],
  practice: {},
  settings: DEFAULT_SETTINGS,
  tutorialSeen: false,
  drive: DEFAULT_DRIVE,
  baqStops: {},
  stamps: {}, campus: {}, cityStops: {},
  citiesVisited: {},
};

// localStorage puede fallar (modo privado, bloqueos): degradar a memoria.
const mem = new Map<string, string>();
const safeStorage = {
  getItem: (k: string) => { try { return localStorage.getItem(k); } catch { return mem.get(k) ?? null; } },
  setItem: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { mem.set(k, v); } },
  removeItem: (k: string) => { try { localStorage.removeItem(k); } catch { mem.delete(k); } },
};

let toastId = 1;

export function isUnlocked(s: Pick<Persisted, 'missions' | 'settings'>, id: SectorId): boolean {
  if (s.settings.unlockAll) return true;
  return META_BY_ID[id].unlockAfter.every((d) => Math.max(s.missions[d]?.bestScore ?? 0,lms.bestScore?.(d) ?? 0) >= PASS_SCORE);
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      ...initialPersisted,
      screen: 'menu',
      scene: 'city',
      sector: null,
      loading: { active: false, label: '', progress: 0 },
      spawn: { x: 0, z: 22, yaw: Math.PI },
      panel: null,
      dialog: null,
      spotId: null,
      spotSector: null,
      reportSector: null,
      debriefId: null,
      insurerId: 'ceiba',
      metroStation: 'vivir',
      metroArrival: false,
      metroRide: null,
      accidentStep: 'llegar',
      claimSector: null,
      quake: 'none',
      officeReturn: null,
      exitTo: null,
      cityId: 'cali',
      guide: null,
      baqRain: 0,
      arlStep: 'none',
      banner: null,
      objective: null,
      help: null,
      objectiveSeen: 0,
      infraction: null,
      nearby: null,
      toasts: [],

      setScreen: (screen) => set({ screen }),

      newGame: (profile, start) => {
        const {profile: previous, stamps, campus, xp, badges, history} = get();
        set({ ...initialPersisted, ...(!previous ? {stamps,campus,xp,badges,history} : {}), settings: get().settings, profile, screen: 'game' });
        if (start) start(); else void get().goScene('hq');
      },

      goScene: async (scene, spawn) => {
        set({ loading: { active: true, label: 'Preparando escenario…', progress: 0.1 }, panel: null, dialog: null, nearby: null });
        let sector: SectorDef | null = null;
        const t0 = performance.now();
        if (!(SPECIAL_SCENES as readonly string[]).includes(scene)) {
          set({ loading: { active: true, label: `Descargando ${META_BY_ID[scene as SectorId].name}…`, progress: 0.35 } });
          sector = await loadSector(scene as SectorId);
          set({ loading: { active: true, label: 'Construyendo instalaciones…', progress: 0.8 } });
        }
        // pequeña espera para que la pantalla de carga sea perceptible y el GC libere la escena anterior
        const elapsed = performance.now() - t0;
        if (elapsed < 350) await new Promise((r) => setTimeout(r, 350 - elapsed));
        set({
          scene,
          sector,
          spawn: spawn ?? (sector ? sectorSpawn(sector) : defaultSpawn(scene)),
          loading: { active: false, label: '', progress: 1 },
          // en Bogotá los interiores compartidos vuelven a la ciudad de siempre
          ...(scene === 'city' || scene === 'hq' || scene === 'metro' || scene === 'carretera' ? { exitTo: null } : {}),
          guide: null,
        });
      },

      openPanel: (panel) => {
        if (get().panel === 'sismo' && panel !== 'sismo' && get().quake === 'evacuar') {
          set({quake:'none',panel:null}); get().setObjective(null);
          get().toast('Simulacro pendiente. Reinícialo desde el mapa.', 'info'); return;
        }
        if (panel) sfx('open');
        set({ panel });
      },

      say: (d) => {
        sfx('talk');
        set({ dialog: { ...d, idx: 0 } });
      },
      advanceDialog: () => {
        const d = get().dialog;
        if (!d) return;
        if (d.idx < d.lines.length - 1) {
          sfx('tick');
          set({ dialog: { ...d, idx: d.idx + 1 } });
        } else if (!d.choices) {
          set({ dialog: null });
          d.onDone?.();
        }
      },
      closeDialog: () => set({ dialog: null }),

      openSpot: (spotSector, spotId) => set({ spotSector, spotId, panel: 'hazard' }),

      briefMission: (id) => {
        const m = get().missions[id];
        const next: MissionProgress = m && m.status !== 'completed'
          ? { ...m, status: 'briefed' }
          : { status: 'briefed', findings: {}, attempts: (m?.attempts ?? 0), bestScore: m?.bestScore };
        set({ missions: { ...get().missions, [id]: next } });
        const def = getMissionDef(id);
        if (def) {
          const mgr = def.npcs.find((n) => n.manager);
          get().showBanner(def.missionName, def.company, 'start');
          get().setObjective(`Inspecciona las zonas marcadas con ? y registra al menos ${def.minRequired} peligros. Luego vuelve con ${mgr?.name}.`);
        }
      },

      saveFinding: (sector, f) => {
        if (sector === 'practice') {
          set({ practice: { ...get().practice, [f.spotId]: f } });
          return;
        }
        const m = get().missions[sector] ?? { status: 'briefed', findings: {}, attempts: 0 };
        const missions = { ...get().missions, [sector]: { ...m, findings: { ...m.findings, [f.spotId]: f } } };
        const badges = get().badges.includes(BADGES.explorador) ? get().badges : [...get().badges, BADGES.explorador];
        if (badges.length !== get().badges.length) get().toast('Insignia obtenida: ' + BADGES.explorador, 'badge');
        set({ missions, badges, xp: get().xp + (m.findings[f.spotId] || m.attempts ? 0 : 10) });
        const def = getMissionDef(sector);
        if (def) {
          const pr = missions[sector]!;
          const found = def.spots.filter((sp) => sp.hazard && pr.findings[sp.id]).length;
          const mgr = def.npcs.find((n) => n.manager);
          if (found >= def.minRequired) get().setObjective(`Inspección completa (${found} peligros). Vuelve con ${mgr?.name} para el informe.`);
          else get().setObjective(`Peligros registrados: ${found} de ${def.minRequired}. Sigue explorando.`);
        }
      },

      completeMission: (id, decision, priorities) => {
        const sector = getMissionDef(id);
        if (!sector) return;
        const m = get().missions[id]!;
        const breakdown = scoreMission(sector, m.findings, decision, priorities);
        const score = breakdown.total;
        const passed = score >= PASS_SCORE;
        const found = Object.values(m.findings).length;
        const gained = passed && (m.bestScore ?? 0) < PASS_SCORE ? xpForMission(score, found) : 0;
        const best = Math.max(m.bestScore ?? 0, score);
        const missions = {
          ...get().missions,
          [id]: { ...m, status: 'completed' as const, decision, priorities, score, bestScore: best, breakdown, completedAt: new Date().toISOString(), attempts: m.attempts + 1 },
        };
        const badges = new Set(get().badges);
        const before = badges.size;
        if (passed) badges.add(sector.badge);
        const done = SECTOR_META.filter((s) => (missions[s.id]?.score ?? 0) >= PASS_SCORE);
        const prevAvg = done.length ? done.reduce((a, s) => a + (missions[s.id]!.breakdown!.prevencion / 25), 0) / done.length : 0;
        if (done.length >= 3 && prevAvg >= 0.85) badges.add(BADGES.experto);
        if (SECTOR_META.every((s) => (missions[s.id]?.bestScore ?? 0) >= PASS_SCORE)) badges.add(BADGES.consultor);
        const newBadges = [...badges];
        if (newBadges.length > before) {
          sfx('badge');
          newBadges.slice(before).forEach((b) => get().toast('Insignia obtenida: ' + b, 'badge'));
        } else sfx(passed ? 'success' : 'tick');
        const history: VisitRecord[] = [
          { sector: id, company: sector.company, date: new Date().toISOString(), score, passed },
          ...get().history,
        ].slice(0, 50);
        const unlockedBefore = SECTOR_META.filter((s) => isUnlocked(get(), s.id)).map((s) => s.id);
        set({ missions, badges: newBadges, xp: get().xp + gained, history, reportSector: id });
        get().showBanner(passed ? 'MISIÓN SUPERADA' : 'MISIÓN POR REVISAR', `${sector.missionName} · ${score}/100${passed ? '' : ' · puedes repetirla para mejorar'}`, passed ? 'passed' : 'retry');
        get().setObjective(null);
        SECTOR_META.forEach((s) => {
          if (!unlockedBefore.includes(s.id) && isUnlocked(get(), s.id)) get().toast(`Nueva zona desbloqueada: ${s.name}`, 'ok');
        });
        lms.reportMission(id as SectorId, score, passed);
      },

      resetMission: (id) => {
        const m = get().missions[id];
        set({ missions: { ...get().missions, [id]: { status: 'available', findings: {}, attempts: m?.attempts ?? 0, bestScore: m?.bestScore } } });
      },

      updateSettings: (s) => set({ settings: { ...get().settings, ...s } }),

      showBanner: (title, subtitle, kind = 'info') => set({ banner: { id: toastId++, title, subtitle, kind } }),
      setObjective: (text) => set({ objective: text ? { id: toastId++, text } : null }),
      showHelp: (text) => set({ help: text ? { id: toastId++, text } : null }),
      setDrive: (d) => set({ drive: { ...get().drive, ...d } }),
      addInfraction: (code, detail) => {
        const d = get().drive;
        const rec: InfractionRecord = { id: code, at: new Date().toISOString(), detail, scene: get().scene };
        set({ infraction: { id: toastId++, code, detail }, drive: d.lesson === 'active' ? { ...d, infractions: [...d.infractions, rec] } : d });
        sfx('error');
      },
      setLessonStep: (step) => {
        set({ drive: { ...get().drive, step } });
        get().setObjective(LESSON_TEXT[step]);
      },

      toast: (text, kind = 'info') => {
        const id = toastId++;
        set({ toasts: [...get().toasts, { id, text, kind }] });
        setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 4200);
      },

      setNearby: (nearby) => set({ nearby }),

      wipe: () => set({ ...initialPersisted, screen: 'menu' }),

      visitCityStop: (city, stop) => {
        const key = `${city}:${stop}`;
        const cur = get().cityStops ?? {};
        if (cur[key]) return;
        const cityStops = { ...cur, [key]: true as const };
        const done = CITY_STOP_IDS.filter((s) => cityStops[`${city}:${s}`]).length;
        get().toast(`${CAPITAL_BY_ID[city]?.name ?? city}: ${done}/${CITY_STOP_IDS.length} paradas`, 'ok');
        set({ cityStops, xp: get().xp + (done === CITY_STOP_IDS.length ? 40 : 10) });
        if (done === CITY_STOP_IDS.length) get().toast(`¡Recorriste ${CAPITAL_BY_ID[city]?.name ?? city}!`, 'badge');
      },
      markCityVisited: (city) => {
        const cur = get().citiesVisited ?? {};
        if (cur[city]) return;
        const citiesVisited = { ...cur, [city]: true as const };
        let badges = get().badges;
        if (Object.keys(citiesVisited).length >= 10 && !badges.includes(BADGES.colombia)) {
          badges = [...badges, BADGES.colombia];
          get().toast('Insignia obtenida: ' + BADGES.colombia, 'badge');
        }
        set({ citiesVisited, badges });
      },

      visitStop: (id) => {
        const cur = get().baqStops ?? {};
        if (cur[id]) return;
        const baqStops = { ...cur, [id]: true as const };
        let xp = get().xp + 10;
        let badges = get().badges;
        const total = BAQ_STOP_IDS.length;
        const done = BAQ_STOP_IDS.filter((s) => baqStops[s]).length;
        get().toast(`Ruta Barranquilla: ${done}/${total} paradas`, 'ok');
        if (done === total && !badges.includes(BADGES.caribe)) {
          badges = [...badges, BADGES.caribe]; xp += 100;
          get().toast('Insignia obtenida: ' + BADGES.caribe, 'badge');
        }
        set({ baqStops, xp, badges });
      },
    }),
    {
      name: 'previva-save-v1',
      version: 1,
      storage: createJSONStorage(() => lms.name === 'scorm12'
        ? {getItem: () => null, setItem: () => {}, removeItem: () => {}}
        : safeStorage),
      partialize: (s) => ({
        profile: s.profile, missions: s.missions, xp: s.xp, badges: s.badges, history: s.history,
        practice: s.practice, settings: s.settings, tutorialSeen: s.tutorialSeen, drive: s.drive, baqStops: s.baqStops, cityStops: s.cityStops, citiesVisited: s.citiesVisited, posipediaDone: s.posipediaDone, campus: s.campus, stamps: s.stamps,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Persisted>;
        return { ...current, ...p, settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) }, drive: { ...DEFAULT_DRIVE, ...(p.drive ?? {}) } };
      },
    },
  ),
);

export function defaultSpawn(scene: SceneId) {
  if (scene === 'city') return { x: 3.6, z: 14.6, yaw: 0 };
  if (scene === 'hq') return { x: 0, z: 7.5, yaw: Math.PI };
  if (scene === 'aseguradora') return { x: 0, z: 4.5, yaw: Math.PI };
  if (scene === 'metro') return { x: -1.5, z: -26, yaw: 0 };
  if (scene === 'centrocomercial') return { x: 0, z: 15, yaw: Math.PI };
  if (scene === 'carretera') return { x: 0, z: 0, yaw: 0 };
  if (scene === 'barranquilla') return { x: -80, z: 60, yaw: -Math.PI / 2 };
  if (scene === 'bodega') return { x: 0, z: 10, yaw: Math.PI };
  if (scene === 'capital') return { x: 0, z: 14, yaw: Math.PI };
  if (scene === 'hogar') return { x: 0, z: 4.6, yaw: Math.PI };
  return { x: 0, z: 0, yaw: Math.PI / 2 }; // el interior reubica en su entrada
}

function sectorSpawn(sector: SectorDef) {
  const L = buildLayout(sector);
  return { x: L.spawn[0], z: L.spawn[1], yaw: Math.PI / 2 };
}

/** Definición de una misión (sector cargado o misión urbana). */
export function getMissionDef(id: string): SectorDef | undefined {
  return STREET_BY_ID[id] ?? getLoadedSector(id as SectorId);
}

export function isStreetUnlocked(s: Pick<Persisted, 'missions' | 'settings'>, id: string): boolean {
  if (s.settings.unlockAll) return true;
  const m = STREET_META.find((x) => x.id === id);
  return !!m && m.unlockAfter.every((d) => (s.missions[d]?.bestScore ?? 0) >= PASS_SCORE);
}
