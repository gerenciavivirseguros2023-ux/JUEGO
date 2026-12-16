// Director de objetivos: determina el destino actual del jugador (GPS) y dibuja una baliza de luz.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame, getMissionDef } from '../game/store';
import { world } from '../game/world';
import { STREET_MISSIONS } from '../game/content/street';
import { SECTOR_META } from '../game/content/sectors';
import { CITY_EXIT } from '../game/driving';
import { ACCIDENT } from '../game/content/accident';
import { MEETING_POINT } from './accidentScene';
import { BAQ_NPCS } from '../game/content/barranquilla';
import { CAPITAL_BY_ID, CITY_STOP_IDS } from '../game/content/capitals';

function nearestOf(ids: string[]): { x: number; z: number } | null {
  let best: { x: number; z: number } | null = null, bd = Infinity;
  for (const id of ids) {
    const i = world.interactables.get(id);
    if (!i) continue;
    const d = Math.hypot(i.x - world.player.x, i.z - world.player.z);
    if (d < bd) { bd = d; best = { x: i.x, z: i.z }; }
  }
  return best;
}

/** Calcula el objetivo (zona por inspeccionar, responsable de la misión o puerta) y lo publica en world.objective. */
export function computeObjective() {
  const st = useGame.getState();
  const scene = st.scene;
  const briefed = Object.entries(st.missions).filter(([, m]) => m?.status === 'briefed').map(([id]) => id);
  const targetFor = (id: string) => {
    const def = getMissionDef(id);
    if (!def) return null;
    const m = st.missions[id]!;
    const found = def.spots.filter((s) => s.hazard && m.findings[s.id]).length;
    const mgr = def.npcs.find((n) => n.manager)!;
    if (found >= def.minRequired) { const t = nearestOf(['npc-' + mgr.id]); return t ? { ...t, label: `Vuelve con ${mgr.name}` } : null; }
    const pending = def.spots.filter((s) => !m.findings[s.id]).map((s) => 'spot-' + s.id);
    const t = nearestOf(pending);
    return t ? { ...t, label: 'Inspecciona la zona marcada' } : null;
  };
  let obj: { x: number; z: number; label: string } | null = null;
  if (scene !== 'city' && scene !== 'hq') {
    if (briefed.includes(scene)) obj = targetFor(scene);
  } else if (scene === 'city') {
    const street = briefed.find((id) => STREET_MISSIONS.some((s) => s.id === id));
    if (street) obj = targetFor(street);
    else {
      const sector = briefed.find((id) => SECTOR_META.some((s) => s.id === id));
      if (sector) { const t = nearestOf(['door-' + sector]); if (t) obj = { ...t, label: `Ve a ${getMissionDef(sector)?.name ?? 'la empresa'}` }; }
    }
  } else if (briefed.length) {
    const t = nearestOf(['hq-exit']);
    if (t) obj = { ...t, label: 'Sal a la ciudad' };
  }
  if (scene === 'city') {
    const q = st.quake;
    if (q === 'evacuar') obj = { x: MEETING_POINT[0], z: MEETING_POINT[1], label: 'Punto de encuentro' };
    const a = st.accidentStep;
    if (a !== 'llegar' && a !== 'fin' && q !== 'evacuar') {
      const target: Record<string, [number, number]> = { asegurar: [ACCIDENT.car[0] - 2.6, ACCIDENT.car[1]], heridos: ACCIDENT.victim, llamar: ACCIDENT.victim, ambulancia: [ACCIDENT.victim[0] + 0.6, ACCIDENT.victim[1] - 1.6], agente: [ACCIDENT.car[0] - 4, ACCIDENT.driver[1]], aviso: ACCIDENT.driver, liquidacion: ACCIDENT.driver };
      const t = target[a]; if (t) obj = { x: t[0], z: t[1], label: 'Siniestro vial' };
    }
  }
  const lesson = lessonTarget();
  if (lesson !== undefined) obj = lesson;
  const trip = tripTarget();
  if (trip !== undefined) obj = trip;
  world.objective = obj;
}

/** Guía amarilla en Barranquilla, la bodega y las capitales: destino elegido en el mapa o la siguiente parada. */
function tripTarget(): { x: number; z: number; label: string } | null | undefined {
  const st = useGame.getState();
  const scene = st.scene;
  if (scene === 'city' && st.guide && Math.hypot(st.guide.x - world.player.x, st.guide.z - world.player.z) > 3) return st.guide;
  if (scene === 'hogar') {
    const t = nearestOf([st.posipediaDone ? 'hogar-exit' : 'npc-marleny']);
    return t ? { ...t, label: st.posipediaDone ? 'Sal a la calle' : 'Habla con Doña Marleny' } : null;
  }
  if (scene !== 'barranquilla' && scene !== 'bodega' && scene !== 'capital') return undefined;
  if (st.guide && Math.hypot(st.guide.x - world.player.x, st.guide.z - world.player.z) > 3) return st.guide;
  if (scene === 'bodega') {
    if (st.arlStep === 'none') { const t = nearestOf(['npc-bodega-ingrid']); return t ? { ...t, label: 'Habla con la coordinadora de SST' } : null; }
    if (st.arlStep === 'aviso') { const t = nearestOf(['npc-bodega-ramon']); return t ? { ...t, label: 'Atiende a Ramón' } : null; }
    const t = nearestOf(['bodega-exit']); return t ? { ...t, label: 'Sal al patio del puerto' } : null;
  }
  if (scene === 'barranquilla') {
    const stops = st.baqStops ?? {};
    const ids = BAQ_NPCS.filter((n) => n.stop && !stops[n.stop]).map((n) => 'npc-' + n.id);
    if (!stops.bodega) ids.push('door-bodega');
    if (!stops.centrocomercial) ids.push('door-baq-mall');
    if (!stops.aseguradora) ids.push('door-baq-ins-frailejon');
    const t = nearestOf(ids);
    if (t) return { ...t, label: 'Siguiente parada de la Ruta Barranquilla' };
    return null;
  }
  const c = CAPITAL_BY_ID[st.cityId];
  if (!c) return null;
  const done = st.cityStops ?? {};
  const pending = CITY_STOP_IDS.filter((s) => !done[`${c.id}:${s}`]);
  const ids = pending.map((s) => (s === 'aseguradora' ? 'door-cap-ins-ceiba' : s === 'centrocomercial' ? 'door-cap-mall' : `npc-cap-${s}`));
  const t = nearestOf(ids);
  return t ? { ...t, label: `Siguiente parada en ${c.name}` } : null;
}

/** Objetivo de la lección de conducción (undefined = no hay lección activa en este escenario). */
function lessonTarget(): { x: number; z: number; label: string } | null | undefined {
  const st = useGame.getState();
  const d = st.drive;
  if (d.lesson !== 'active') return undefined;
  const scene = st.scene;
  const at = (x: number, z: number, label: string) => ({ x, z, label });
  if (scene === 'aseguradora') {
    if (!d.soat || d.autoPolicy === null) { const t = nearestOf(['npc-asesora']); return t ? { ...t, label: 'Habla con la asesora' } : null; }
    const t = nearestOf(['office-exit']); return t ? { ...t, label: 'Sal a la calle' } : null;
  }
  if (scene === 'carretera' && world.highway) {
    const H = world.highway;
    if (d.step === 'carretera' || d.step === 'reten') { const p = H.pts[H.retenIdx]; return at(p[0], p[1], 'Control de tránsito'); }
    const p = H.pts[H.exitIdx]; return at(p[0], p[1], 'Regresa a la ciudad');
  }
  if (scene !== 'city') return undefined;
  switch (d.step) {
    case 'instructor': case 'documentos': { const t = nearestOf(['npc-instructor']); return t ? { ...t, label: 'Habla con el instructor' } : null; }
    case 'oficina': { const t = nearestOf(['door-aseguradora']); return t ? { ...t, label: 'Oficina de seguros' } : null; }
    case 'subir': { const t = nearestOf(['car-player']); return t ? { ...t, label: 'Sube al vehículo' } : at(world.drive.parked.x, world.drive.parked.z, 'Sube al vehículo'); }
    case 'cinturon': case 'luces': return null;
    case 'semaforo': return at(27.6, 44, 'Gira a la derecha en el semáforo');
    case 'pare': return at(27.6, 92, 'Detente en el PARE');
    case 'salida': return at(CITY_EXIT[0], CITY_EXIT[1], 'Salida a la carretera');
    default: return null;
  }
}

export function ObjectiveBeacon() {
  const g = useRef<THREE.Group>(null!);
  const t = useRef(0);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#f2c94c', transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), []);
  const ring = useMemo(() => new THREE.MeshBasicMaterial({ color: '#f2c94c', transparent: true, opacity: 0.7, depthWrite: false }), []);
  const geo = useMemo(() => new THREE.CylinderGeometry(0.9, 0.9, 30, 24, 1, true), []);
  useFrame((_, dt) => {
    t.current += dt;
    if (Math.floor(t.current * 4) !== Math.floor((t.current - dt) * 4)) computeObjective();
    const o = world.objective;
    const d = o ? Math.hypot(o.x - world.player.x, o.z - world.player.z) : 0;
    g.current.visible = !!o && d > 2.6;
    if (o) {
      g.current.position.set(o.x, world.groundY(o.x, o.z), o.z);
      const s = 1 + Math.sin(t.current * 3) * 0.08;
      g.current.scale.set(s, 1, s);
      mat.opacity = Math.min(0.32, 0.08 + d / 120);
    }
  });
  return (
    <group ref={g} userData={{ noBatch: true }}>
      <mesh geometry={geo} material={mat} position={[0, 15, 0]} renderOrder={5} />
      <mesh material={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} renderOrder={5}><ringGeometry args={[0.8, 1.05, 32]} /></mesh>
    </group>
  );
}
