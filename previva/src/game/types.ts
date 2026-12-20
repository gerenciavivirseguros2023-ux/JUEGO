// Tipos centrales del juego. Los mundos (sectores) son módulos de datos independientes
// que cumplen la interfaz SectorDef: agregar un sector nuevo = crear un archivo de datos
// y registrarlo en content/sectors/index.ts.

export type SectorId =
  | 'hotel'
  | 'mina'
  | 'construccion'
  | 'colegio'
  | 'transporte'
  | 'fabrica'
  | 'clinica'
  | 'comercio';

export type SceneId = 'city' | 'hq' | 'carretera' | 'aseguradora' | 'metro' | 'centrocomercial' | 'barranquilla' | 'bodega' | 'capital' | 'hogar' | SectorId;
/** escenarios propios (no son sectores de misión con carga diferida) */
export const SPECIAL_SCENES = ['city', 'hq', 'carretera', 'aseguradora', 'metro', 'centrocomercial', 'barranquilla', 'bodega', 'capital', 'hogar'] as const;

/** Jerarquía de controles (Decreto 1072 de 2015, art. 2.2.4.6.24). */
export type ControlLevel = 'eliminacion' | 'sustitucion' | 'ingenieria' | 'administrativo' | 'epp' | 'inadecuado';

/** Clasificación de peligros inspirada en la GTC 45 (uso educativo). */
export type HazardCategory =
  | 'locativo'
  | 'electrico'
  | 'mecanico'
  | 'fisico'
  | 'quimico'
  | 'biologico'
  | 'biomecanico'
  | 'psicosocial'
  | 'alturas'
  | 'publico'
  | 'transito'
  | 'tecnologico'
  | 'natural'
  | 'incendio'
  | 'informacion'
  | 'ambiental'
  | 'continuidad';

export type Level3 = 1 | 2 | 3;

export interface ControlOption {
  id: string;
  text: string;
  level: ControlLevel;
  /** true = medida pertinente para este peligro */
  good: boolean;
  feedback?: string;
}

export interface InsuranceLink {
  /** id de la ficha en la biblioteca de seguros */
  id: string;
  /** por qué podría ser pertinente y con qué condiciones */
  why: string;
}

export interface PropDef {
  type: string;
  x: number;
  z: number;
  rot?: number;
  color?: string;
  scale?: number;
  /** si false, no genera colisión */
  solid?: boolean;
  label?: string;
}

export interface SpotDef {
  id: string;
  room: string;
  x: number;
  z: number;
  /** Elementos 3D que representan la situación */
  props: PropDef[];
  /** true = es un peligro real; false = buena práctica (distractor) */
  hazard: boolean;
  title: string;
  category: HazardCategory;
  /** lectura incorrecta pero plausible de la situación */
  decoy: string;
  /** Probabilidad y consecuencia de referencia educativa */
  expected: { p: Level3; c: Level3 };
  explanation: string;
  controls: ControlOption[];
  insurance: InsuranceLink[];
  /** referencia normativa o técnica (texto breve) */
  reference?: string;
}

export interface RoomDef {
  id: string;
  name: string;
  side: 'north' | 'south';
  width: number;
  floor?: string;
  props?: PropDef[];
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  room: string;
  x: number;
  z: number;
  shirt: string;
  /** El NPC que entrega la misión */
  manager?: boolean;
  lines: string[];
  helmet?: boolean;
}

export interface DecisionDef {
  prompt: string;
  options: { text: string; good: boolean; feedback: string }[];
}

export interface SectorDef {
  id: SectorId;
  name: string;
  missionName: string;
  company: string;
  economicSector: string;
  /** 'building' = edificio con pasillo; 'yard' = instalación a cielo abierto */
  kind: 'building' | 'yard';
  depth: number;
  corridor: number;
  wallColor: string;
  floorColor: string;
  accent: string;
  rooms: RoomDef[];
  npcs: NpcDef[];
  spots: SpotDef[];
  minRequired: number;
  intro: string[];
  outro: string[];
  decision: DecisionDef;
  /** ids de seguros que se muestran como opciones aunque no apliquen (distractores) */
  insuranceDistractors: string[];
  learning: string[];
  regulations: string[];
  badge: string;
  unlockAfter: SectorId[];
}

export interface Finding {
  spotId: string;
  identify: 'correct' | 'decoy' | 'none';
  p: Level3;
  c: Level3;
  controls: string[];
  insurance: string[];
  corrections: number;
}

export interface MissionProgress {
  status: 'available' | 'briefed' | 'completed';
  findings: Record<string, Finding>;
  decision?: number;
  priorities?: string[];
  score?: number;
  bestScore?: number;
  breakdown?: ScoreBreakdown;
  completedAt?: string;
  attempts: number;
}

export interface ScoreBreakdown {
  identificacion: number;
  valoracion: number;
  prevencion: number;
  proteccion: number;
  informe: number;
  penalizacion: number;
  total: number;
  pendientes?: string[];
}

export interface Appearance {
  skin: string;
  hair: string;
  hairStyle: 'corto' | 'largo' | 'recogido' | 'rizado' | 'rapado';
  /** barba (opcional) */
  beard?: boolean;
  shirt: string;
  pants: string;
  vest: boolean;
  /** 'm' hombre, 'f' mujer (opcional para compatibilidad con partidas guardadas) */
  body?: 'm' | 'f';
  /** color de la chaqueta del atuendo de asesor */
  jacket?: string;
  outfit?: 'asesor' | 'explorador' | 'casual' | 'trabajo' | 'bata' | 'chef';
}

export type Specialty = 'explorador' | 'asesor' | 'gestor';

export interface Profile {
  name: string;
  appearance: Appearance;
  specialty: Specialty;
}

export interface VisitRecord {
  sector: string;
  company: string;
  date: string;
  score: number;
  passed: boolean;
}

export type Quality = 'baja' | 'media' | 'alta';

export interface Settings {
  quality: Quality;
  night?: boolean;
  pointClick: boolean;
  sensitivity: number;
  invertY: boolean;
  sound: boolean;
  showFps: boolean;
  largeText: boolean;
  unlockAll: boolean;
  reducedMotion: boolean;
  /** campo de visión de la cámara en grados */
  fov?: number;
  /** volumen de sonidos ambientales */
  ambientSound?: boolean;
}
