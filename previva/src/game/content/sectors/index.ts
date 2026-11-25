// Registro de mundos. Cada sector es un módulo independiente que se descarga solo
// cuando el jugador entra (carga progresiva, chunk propio en la compilación).
// Para agregar un sector: crear su archivo de datos, añadirlo a META y LOADERS.
import type { SectorDef, SectorId } from '../../types';

export interface SectorMeta {
  id: SectorId;
  name: string;
  missionName: string;
  block: [number, number];
  color: string;
  roof: string;
  unlockAfter: SectorId[];
  badge: string;
}

export const SECTOR_META: SectorMeta[] = [
  { id: 'hotel', name: 'Hotel', missionName: 'Hotel en Alerta', block: [0, -60], color: '#e9d8b9', roof: '#b5651d', unlockAfter: [], badge: 'Guardián del Hotel' },
  { id: 'mina', name: 'Mina', missionName: 'Operación Minera Segura', block: [-60, -60], color: '#8d6e52', roof: '#f2b705', unlockAfter: ['hotel'], badge: 'Inspector Minero' },
  { id: 'construccion', name: 'Construcción', missionName: 'Obra Segura', block: [60, -60], color: '#b0b4b8', roof: '#f5a400', unlockAfter: ['mina'], badge: 'Constructor Seguro' },
  { id: 'colegio', name: 'Colegio', missionName: 'Comunidad Educativa Protegida', block: [-60, 0], color: '#f3e3a6', roof: '#3a7bd5', unlockAfter: ['mina'], badge: 'Protector Escolar' },
  { id: 'transporte', name: 'Transporte', missionName: 'Ruta Segura', block: [-60, 60], color: '#9fb0c0', roof: '#1e88e5', unlockAfter: ['construccion', 'colegio'], badge: 'Ruta Segura' },
  { id: 'fabrica', name: 'Fábrica', missionName: 'Producción Protegida', block: [60, 60], color: '#c9ccd1', roof: '#8e44ad', unlockAfter: ['construccion', 'colegio'], badge: 'Producción Protegida' },
  { id: 'clinica', name: 'Clínica', missionName: 'Protección Integral', block: [0, 60], color: '#eef4f5', roof: '#00897b', unlockAfter: ['transporte', 'fabrica'], badge: 'Protección Integral' },
  { id: 'comercio', name: 'Comercio', missionName: 'Negocio Seguro', block: [60, 0], color: '#f6dccb', roof: '#e53935', unlockAfter: ['transporte', 'fabrica'], badge: 'Negocio Seguro' },
];

export const META_BY_ID = Object.fromEntries(SECTOR_META.map((m) => [m.id, m])) as Record<SectorId, SectorMeta>;

/** Lado de la fachada donde está la puerta (+1 = sur, -1 = norte). */
export function doorSide(meta: { block: [number, number] }): 1 | -1 {
  return meta.block[1] > 0 ? -1 : 1;
}

export function doorPosition(meta: { block: [number, number] }): [number, number] {
  const s = doorSide(meta);
  return [meta.block[0], meta.block[1] + s * 12];
}

const LOADERS: Record<SectorId, () => Promise<{ default: SectorDef }>> = {
  hotel: () => import('./hotel'),
  mina: () => import('./mina'),
  construccion: () => import('./construccion'),
  colegio: () => import('./colegio'),
  transporte: () => import('./transporte'),
  fabrica: () => import('./fabrica'),
  clinica: () => import('./clinica'),
  comercio: () => import('./comercio'),
};

const cache: Partial<Record<SectorId, SectorDef>> = {};

export async function loadSector(id: SectorId): Promise<SectorDef> {
  if (cache[id]) return cache[id]!;
  const mod = await LOADERS[id]();
  cache[id] = mod.default;
  return mod.default;
}

export function getLoadedSector(id: SectorId): SectorDef | undefined {
  return cache[id];
}

export async function loadAllSectors(): Promise<SectorDef[]> {
  return Promise.all(SECTOR_META.map((m) => loadSector(m.id)));
}
