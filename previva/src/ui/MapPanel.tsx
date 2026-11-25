import { useMemo } from 'react';
import { Modal, closePanel } from './common';
import { useGame, isUnlocked, isStreetUnlocked, getMissionDef } from '../game/store';
import { STREET_META } from '../game/content/street';
import { SECTOR_META } from '../game/content/sectors';
import { ROADS, CITY_HALF } from '../game/cityData';
import { buildLayout, routeTo, toWorld } from '../game/layout';
import { world } from '../game/world';
import { travelToSector } from './Panels';
import { HQ_STATIONS } from '../scene/HQ';
import { BRAND } from '../game/brand';
import { METRO_STATIONS, stationStreetSpawn, MALL_DOOR } from '../game/metro';
import { ACCIDENT } from '../game/content/accident';
import { startQuake } from '../scene/accidentScene';

export function MapPanel() {
  const scene = useGame((s) => s.scene);
  return (
    <Modal title={scene === 'city' ? 'Mapa de sectores' : 'Plano del lugar'} onClose={closePanel} wide>
      {scene === 'city' ? <CityMap /> : scene === 'hq' ? <HqMap /> : <InteriorMap />}
    </Modal>
  );
}

function CityMap() {
  const missions = useGame((s) => s.missions);
  const settings = useGame((s) => s.settings);
  const goScene = useGame((s) => s.goScene);
  const S = CITY_HALF;
  return (
    <>
      <p className="note">Toca un lugar para viajar a él (viaje rápido accesible). La estrella es el Centro Vivir Seguros.</p>
      <svg viewBox={`${-S} ${-S} ${2 * S} ${2 * S}`} className="map-svg" role="img" aria-label="Mapa de la ciudad">
        <rect x={-S} y={-S} width={2 * S} height={2 * S} fill="#7fb069" />
        {ROADS.map((r) => <g key={r}><rect x={-S} y={r - 5} width={2 * S} height={10} fill="#555" /><rect x={r - 5} y={-S} width={10} height={2 * S} fill="#555" /></g>)}
        <g style={{ cursor: 'pointer' }} onClick={() => { closePanel(); void goScene('hq'); }}>
          <rect x={-14} y={-10} width={28} height={20} fill={BRAND.green} />
          <text x={0} y={4} textAnchor="middle" fontSize={11} fill="#fff">★ CENTRO</text>
        </g>
        {SECTOR_META.map((m) => {
          const un = isUnlocked({ missions, settings }, m.id);
          const st = missions[m.id]?.status;
          return (
            <g key={m.id} style={{ cursor: un ? 'pointer' : 'not-allowed' }} onClick={() => { if (un) { closePanel(); travelToSector(m.id); } }}>
              <rect x={m.block[0] - 15} y={m.block[1] - 10} width={30} height={20} fill={un ? m.roof : '#9e9e9e'} stroke="#fff" strokeWidth={1} />
              <text x={m.block[0]} y={m.block[1] - 1} textAnchor="middle" fontSize={8} fill="#fff">{m.name}</text>
              <text x={m.block[0]} y={m.block[1] + 8} textAnchor="middle" fontSize={7} fill="#fff">{!un ? '🔒' : st === 'completed' ? '✓ ' + missions[m.id]!.score : st === 'briefed' ? 'en curso' : '!'}</text>
            </g>
          );
        })}
        {STREET_META.filter((m) => isStreetUnlocked({ missions, settings }, m.id)).map((m) => {
          const def = getMissionDef(m.id)!;
          const st = missions[m.id]?.status;
          return (
            <g key={m.id} style={{ cursor: 'pointer' }} onClick={() => { closePanel(); void goScene('city', { x: m.giver.x + Math.sin(m.giver.face) * 2, z: m.giver.z + Math.cos(m.giver.face) * 2, yaw: m.giver.face + Math.PI }); }}>
              <circle cx={m.giver.x} cy={m.giver.z} r={5} fill={st === 'completed' ? '#2e7d32' : '#f2b705'} stroke="#fff" strokeWidth={1.5} />
              <text x={m.giver.x} y={m.giver.z + 2.5} textAnchor="middle" fontSize={7} fontWeight={700} fill="#1b1b1b">{st === 'completed' ? '✓' : '!'}</text>
              <MapLabel x={m.giver.x} y={m.giver.z - 8} text={def.missionName} color="#f2b705" />
            </g>
          );
        })}
        {/* metro elevado (Línea 1) y estaciones */}
        <line x1={-90} y1={-S} x2={-90} y2={S} stroke="#c62828" strokeWidth={3} strokeDasharray="6 3" />
        {METRO_STATIONS.map((st) => (
          <g key={st.id} style={{ cursor: 'pointer' }} onClick={() => { closePanel(); void goScene('city', stationStreetSpawn(st.id)); }}>
            <circle cx={-90} cy={st.z} r={5.5} fill="#fff" stroke="#c62828" strokeWidth={2} />
            <text x={-90} y={st.z + 2.3} textAnchor="middle" fontSize={6} fontWeight={800} fill="#c62828">M</text>
            <MapLabel x={-90} y={st.z + 12} text={st.name} />
          </g>
        ))}
        {/* centro comercial */}
        <g style={{ cursor: 'pointer' }} onClick={() => { closePanel(); void goScene('city', { x: MALL_DOOR.x, z: MALL_DOOR.z + 2.4, yaw: Math.PI }); }}>
          <rect x={-69} y={-124} width={66} height={22} fill="#0b6b3a" stroke="#fff" strokeWidth={1} />
          <text x={-36} y={-111} textAnchor="middle" fontSize={7} fill="#fff">🛍 C.C. Guayacán Plaza</text>
        </g>
        {/* escuela de conducción y aseguradoras */}
        <g style={{ cursor: 'pointer' }} onClick={() => { closePanel(); void goScene('city', { x: 16.6, z: 35.2, yaw: 0 }); }}>
          <circle cx={16.6} cy={37.2} r={5} fill="#ef6c00" stroke="#fff" strokeWidth={1.5} />
          <text x={16.6} y={39.6} textAnchor="middle" fontSize={6.5}>🚗</text>
          <MapLabel x={16.6} y={30} text="Escuela de conducción" />
        </g>
        <g style={{ cursor: 'pointer' }} onClick={() => { closePanel(); void goScene('city', { x: 21, z: 38.2, yaw: 0 }); }}>
          <rect x={10} y={46} width={24} height={26} rx={3} fill="#1e5aa8" opacity={0.85} stroke="#fff" strokeWidth={1} />
          <text x={22} y={58} textAnchor="middle" fontSize={6} fill="#fff">$ Aseguradoras</text>
          <text x={22} y={66} textAnchor="middle" fontSize={5} fill="#fff">(ficticias)</text>
        </g>
        {/* siniestro vial (práctica) */}
        <g style={{ cursor: 'pointer' }} onClick={() => { closePanel(); if (useGame.getState().accidentStep === 'fin') useGame.setState({ accidentStep: 'llegar' }); void goScene('city', { x: ACCIDENT.driver[0] - 2, z: ACCIDENT.driver[1] - 2.2, yaw: Math.PI }); }}>
          <circle cx={ACCIDENT.car[0]} cy={ACCIDENT.car[1]} r={5.5} fill="#d32f2f" stroke="#fff" strokeWidth={1.5} />
          <text x={ACCIDENT.car[0]} y={ACCIDENT.car[1] + 2.4} textAnchor="middle" fontSize={7} fill="#fff">⚠</text>
          <MapLabel x={ACCIDENT.car[0]} y={ACCIDENT.car[1] - 9} text="Siniestro vial (práctica)" color="#ff8a80" />
        </g>
        {world.objective && <circle cx={world.objective.x} cy={world.objective.z} r={4} fill="none" stroke="#f2c94c" strokeWidth={2} />}
        <circle cx={world.player.x} cy={world.player.z} r={4} fill="#fff" stroke="#000" />
      </svg>
      <div className="actions" style={{ justifyContent: 'flex-start' }}>
        <button className="btn" onClick={() => { closePanel(); startQuake(); }}>🌎 Iniciar simulacro de sismo</button>
        <button className="btn" onClick={() => useGame.getState().openPanel('proteccion')}>🛡 Mi protección personal</button>
      </div>
      <div className="map-legend">
        <span><i style={{ background: '#d32f2f' }} /> Siniestro vial</span>
        <span><i style={{ background: '#c62828' }} /> Metro (M = estación)</span>
        <span><i style={{ background: '#f2b705' }} /> Misión urbana</span>
        <span><i style={{ background: '#ef6c00' }} /> Escuela de conducción</span>
        <span><i style={{ background: '#1e5aa8' }} /> Aseguradoras</span>
        <span><i style={{ background: '#0b6b3a' }} /> Centro comercial</span>
        <span><i style={{ background: '#9e9e9e' }} /> Sector bloqueado</span>
      </div>
    </>
  );
}

/** Etiqueta legible sobre el mapa (con fondo). */
function MapLabel({ x, y, text, color = '#ffffff' }: { x: number; y: number; text: string; color?: string }) {
  const w = text.length * 3.1 + 6;
  return (
    <g pointerEvents="none">
      <rect x={x - w / 2} y={y - 5} width={w} height={7.5} rx={2} fill="rgba(0,0,0,0.65)" />
      <text x={x} y={y} textAnchor="middle" fontSize={5.4} fontWeight={600} fill={color}>{text}</text>
    </g>
  );
}

function HqMap() {
  // destino a 1,3 m de cada estación, del lado del centro de la sala (dentro del radio de interacción)
  const go = (x: number, z: number) => {
    const d = Math.hypot(x, z) || 1;
    world.route = [[x - (x / d) * 1.3, z - (z / d) * 1.3]];
    closePanel();
  };
  return (
    <>
      <p className="note">Selecciona una estación para caminar hasta ella.</p>
      <div className="menu-col">
        <button className="btn" onClick={() => { world.route = [[0, -3.9]]; closePanel(); }}>VIVA — Recepción</button>
        {HQ_STATIONS.map((s) => <button key={s.id} className="btn" onClick={() => go(s.x, s.z)}>{s.name}</button>)}
        <button className="btn" onClick={() => { world.route = [[-9.5, 0.7]]; closePanel(); }}>Puntos de práctica</button>
        <button className="btn" onClick={() => { world.route = [[0, 9.6]]; closePanel(); }}>Salida a la ciudad</button>
      </div>
    </>
  );
}

function InteriorMap() {
  const sector = useGame((s) => s.sector)!;
  const missions = useGame((s) => s.missions);
  const layout = useMemo(() => buildLayout(sector), [sector]);
  const yard = sector.kind === 'yard';
  const m = missions[sector.id];
  const goRoom = (x: number, z: number) => { world.route = routeTo(layout, [world.player.x, world.player.z], [x, z], yard); closePanel(); };
  const pad = 2;
  return (
    <>
      <p className="note">Toca una sala para caminar hasta ella (movimiento por puntos). Puntos amarillos: zonas por inspeccionar; verdes: registradas.</p>
      <svg viewBox={`${-layout.W / 2 - pad} ${-layout.D / 2 - pad} ${layout.W + 2 * pad} ${layout.D + 2 * pad}`} className="map-svg" role="img" aria-label="Plano">
        <rect x={-layout.W / 2} y={-layout.D / 2} width={layout.W} height={layout.D} fill={yard ? '#8aa86b' : '#ddd'} />
        {layout.rooms.map((r) => (
          <g key={r.id} style={{ cursor: 'pointer' }} onClick={() => goRoom(r.cx, r.cz)}>
            <rect x={r.x0 + 0.1} y={r.z0 + 0.1} width={r.x1 - r.x0 - 0.2} height={r.z1 - r.z0 - 0.2} fill={r.def.floor ?? sector.floorColor} stroke="#555" strokeWidth={0.15} />
            <text x={r.cx} y={r.cz} textAnchor="middle" fontSize={1.1} fill="#111">{r.name.length > 22 ? r.name.slice(0, 21) + '…' : r.name}</text>
          </g>
        ))}
        {m?.status === 'briefed' && sector.spots.map((s) => {
          const [x, z] = toWorld(layout, s.room, s.x, s.z);
          return <circle key={s.id} cx={x} cy={z} r={0.5} fill={m.findings[s.id] ? '#2e7d32' : '#fdd835'} stroke="#000" strokeWidth={0.1} />;
        })}
        {sector.npcs.filter((n) => n.manager).map((n) => { const [x, z] = toWorld(layout, n.room, n.x, n.z); return <text key={n.id} x={x} y={z + 0.4} fontSize={1.4} textAnchor="middle">★</text>; })}
        <circle cx={world.player.x} cy={world.player.z} r={0.6} fill="#1565c0" stroke="#fff" strokeWidth={0.2} />
        <text x={layout.exit[0] + 1} y={layout.exit[1] + 0.4} fontSize={1} fill="#1565c0">SALIDA</text>
      </svg>
    </>
  );
}
