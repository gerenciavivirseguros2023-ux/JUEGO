import { FeriaLink } from './FeriaPanel';
import { PausaAcceso } from './PausaPanel';
import { useMemo } from 'react';
import { Modal, closePanel } from './common';
import { CampusLink } from './Academia';
import { useGame, isUnlocked, isStreetUnlocked, getMissionDef } from '../game/store';
import { STREET_META } from '../game/content/street';
import { SECTOR_META } from '../game/content/sectors';
import { ROADS, CITY_HALF } from '../game/cityData';
import { buildLayout, routeTo, toWorld } from '../game/layout';
import { world } from '../game/world';
import { walkPath } from '../game/walk';
import { travelToSector } from './Panels';
import { HQ_STATIONS } from '../scene/HQ';
import { BRAND } from '../game/brand';
import { METRO_STATIONS, stationStreetSpawn, MALL_DOOR } from '../game/metro';
import { ACCIDENT } from '../game/content/accident';
import { startQuake } from '../scene/accidentScene';
import { BAQ, BAQ_STOPS, BAQ_MALL_DOOR, BODEGA_DOOR, BAQ_ARRIVAL } from '../game/content/barranquilla';
import { CAPITAL_BY_ID, CITY_STOP_IDS } from '../game/content/capitals';
import { CAP, capitalMallDoor, mallNameOf } from '../scene/CapitalCity';
import { useState } from 'react';
import { enterHogar } from '../scene/Hogar';

export function MapPanel() {
  const scene = useGame((s) => s.scene);
  const sector = useGame((s) => s.sector);
  return (
    <Modal title={scene === 'city' ? 'Mapa de Bogotá' : scene === 'barranquilla' ? 'Mapa de Barranquilla' : scene === 'capital' ? `Mapa de ${CAPITAL_BY_ID[useGame.getState().cityId]?.name ?? ''}` : 'Plano del lugar'} onClose={closePanel} wide>
      {!sector && <><FeriaLink/><CampusLink /><PausaAcceso /></>}
      {scene === 'city' ? <CityMap /> : scene === 'hq' ? <HqMap /> : scene === 'barranquilla' ? <BaqMap /> : scene === 'capital' ? <CapitalMap /> : sector ? <InteriorMap /> : <PlainMap />}
      {sector && <><CampusLink /><PausaAcceso /></>}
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
        <GuideLine />
        <circle cx={world.player.x} cy={world.player.z} r={4} fill="#fff" stroke="#000" />
      </svg>
      <div className="actions" style={{ justifyContent: 'flex-start' }}>
        <button className="btn" onClick={() => { closePanel(); startQuake(); }}>🌎 Iniciar simulacro de sismo</button>
        <button className="btn" onClick={() => useGame.getState().openPanel('proteccion')}>🛡 Mi protección personal</button>
        <button className="btn primary" onClick={() => useGame.getState().openPanel('viaje')}>✈ Elegir ciudad (Barranquilla, Cali, Medellín…)</button>
        <TallerButton />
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
  const goRoom = (x: number, z: number) => {
    const path = walkPath(world.player,{x,z,r:1.9},world.bounds,world.colliders);
    world.walkTarget=null;
    world.route = path.length ? path : routeTo(layout, [world.player.x, world.player.z], [x, z], yard);
    closePanel();
  };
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
        {sector.id==='colegio'&&<g pointerEvents="none" stroke="#006448" strokeWidth={.26} fill="none">
          <path d="M17 0 H-17 M-15 -1 L-17 0 L-15 1"/>
          {layout.rooms.map(r=><path key={r.id} d={`M${r.cx} ${r.door[1]*2} V0`}/>)}
        </g>}
        {m?.status === 'briefed' && sector.spots.map((s) => {
          const [x, z] = toWorld(layout, s.room, s.x, s.z);
          return <circle key={s.id} cx={x} cy={z} r={0.5} fill={m.findings[s.id] ? '#2e7d32' : '#fdd835'} stroke="#000" strokeWidth={0.1} />;
        })}
        {sector.npcs.filter((n) => n.manager).map((n) => { const [x, z] = toWorld(layout, n.room, n.x, n.z); return <text key={n.id} x={x} y={z + 0.4} fontSize={1.4} textAnchor="middle">★</text>; })}
        <circle cx={world.player.x} cy={world.player.z} r={0.6} fill="#1565c0" stroke="#fff" strokeWidth={0.2} />
        <text x={layout.exit[0] + 1} y={layout.exit[1] + 0.4} fontSize={1} fill="#1565c0">SALIDA</text>
      </svg>
      {sector.id==='colegio'&&<section>
        <h3>Evacuación · Nuevo Horizonte</h3>
        <p>La línea verde muestra la salida del colegio ficticio. Sigue las instrucciones de la brigada. Si la ruta está afectada, usa la alternativa segura indicada por el plan de tu sede.</p>
        <p>Sal al patio exterior y acércate al letrero verde para practicar el conteo. Reúnete con el grupo, verifica la lista e informa ausencias. Espera autorización para volver.</p>
        <div className="row">
          <button className="btn" onClick={()=>goRoom(layout.exit[0]+.8,0)}>Caminar a la salida</button>
          <button className="btn" onClick={()=>goRoom(-2.3,-4.3)}>Extintor del laboratorio</button>
          <button className="btn" onClick={()=>goRoom(15.4,3.6)}>Alarma de portería</button>
          <button className="btn" onClick={()=>goRoom(16.9,-3.8)}>Botiquín de rectoría</button>
        </div>
        <details><summary>Normas y alcance de la simulación</summary><ul>{sector.regulations.map(r=><li key={r}>{r}</li>)}</ul></details>
      </section>}
    </>
  );
}

/** Plano sencillo para interiores sin distribución por salas (centro comercial, oficinas, bodega). */
function PlainMap() {
  const scene = useGame((s) => s.scene);
  const exitTo = useGame((s) => s.exitTo);
  const inBaq = scene === 'bodega' || exitTo?.scene === 'barranquilla';
  return (
    <>
      <p className="note">Busca la salida marcada con ► para volver a la calle.</p>
      {inBaq && <div className="actions" style={{ justifyContent: 'flex-start' }}><button className="btn" onClick={() => useGame.getState().openPanel('baqRuta')}>🧭 Ruta Barranquilla</button></div>}
    </>
  );
}

function BaqMap() {
  const goScene = useGame((s) => s.goScene);
  const stops = useGame((s) => s.baqStops ?? {});
  const vb = { x: -110, z: -130, w: 252, h: 256 };
  const R = (r: { x0: number; x1: number; z0: number; z1: number }, fill: string, extra?: object) => <rect x={r.x0} y={r.z0} width={r.x1 - r.x0} height={r.z1 - r.z0} fill={fill} {...extra} />;
  const [fast, setFast] = useState(false);
  const go = (x: number, z: number, yaw = 0, label = 'Destino') => { closePanel(); if (fast) void goScene('barranquilla', { x, z, yaw }); else useGame.setState({ guide: { x, z, label } }); };
  return (
    <>
      <p className="note">Toca un lugar y la <b>guía amarilla</b> te lleva hasta allá (en el minimapa y con una baliza de luz). Los círculos numerados son las paradas de la Ruta Barranquilla (verde = visitada).</p>
      <label className="check"><input type="checkbox" checked={fast} onChange={(e) => setFast(e.target.checked)} /> Viaje rápido (aparecer directamente en el lugar)</label>
      <svg viewBox={`${vb.x} ${vb.z} ${vb.w} ${vb.h}`} className="map-svg" role="img" aria-label="Mapa de Barranquilla">
        <rect x={vb.x} y={vb.z} width={vb.w} height={vb.h} fill="#c9c08f" />
        <rect x={vb.x} y={vb.z} width={BAQ.riverEdge - vb.x} height={vb.h} fill="#8a7a55" />
        <text x={-105} y={20} fontSize={6} fill="#fff" transform="rotate(-90 -105 20)">RÍO MAGDALENA</text>
        {R(BAQ.malecon, '#e6d7b4')}
        {R({ x0: BAQ.avenida.x0, x1: BAQ.avenida.x1, z0: BAQ.calle30.z0, z1: 122 }, '#555')}
        {R({ x0: -72, x1: 138, z0: BAQ.calle30.z0, z1: BAQ.calle30.z1 }, '#555')}
        {R({ x0: BAQ.paseo.x0, x1: BAQ.paseo.x1, z0: 0, z1: 30 }, '#555')}
        {R({ x0: BAQ.paseo.x0, x1: BAQ.paseo.x1, z0: BAQ.paseo.median0, z1: BAQ.paseo.median1 }, '#d8cdb0')}
        {R({ x0: BAQ.carrera.x0, x1: BAQ.carrera.x1, z0: 30, z1: 122 }, '#555')}
        {R(BAQ.arroyo, '#6d8fa8')}
        {R(BAQ.port, '#a8a294')}
        {R(BAQ.bodega, '#0b5394')}
        {R(BAQ.market, '#d9b77a')}
        {R(BAQ.shed, '#b0bec5')}
        {R({ x0: BAQ.mall.x - BAQ.mall.w / 2, x1: BAQ.mall.x + BAQ.mall.w / 2, z0: BAQ.mall.z - BAQ.mall.d / 2, z1: BAQ.mall.z + BAQ.mall.d / 2 }, '#00838f')}
        {R(BAQ.church, '#efe3c8')}
        {R({ x0: 34.5, x1: 75.5, z0: -32, z1: -25 }, '#1e5aa8')}
        <circle cx={BAQ.ventana.x} cy={BAQ.ventana.z} r={9} fill="#e53935" />
        <g style={{ cursor: 'pointer' }} onClick={() => go(BAQ_ARRIVAL.x, BAQ_ARRIVAL.z, BAQ_ARRIVAL.yaw)}><MapLabel x={-86} y={-20} text="Gran Malecón" color="#fff59d" /></g>
        <g style={{ cursor: 'pointer' }} onClick={() => go(BODEGA_DOOR.x, BODEGA_DOOR.z + 2.6)}><MapLabel x={-60} y={-100} text="Puerto · Terminal Caribe (ARL)" color="#90caf9" /></g>
        <g style={{ cursor: 'pointer' }} onClick={() => go(0, 12, Math.PI)}><MapLabel x={0} y={15} text="Paseo Bolívar" /></g>
        <g style={{ cursor: 'pointer' }} onClick={() => go(10, 50, Math.PI)}><MapLabel x={40} y={56} text="Mercado público" color="#ffe082" /></g>
        <g style={{ cursor: 'pointer' }} onClick={() => go(34, -13, -Math.PI / 2)}><MapLabel x={25} y={-18} text="Calle de arroyo" color="#81d4fa" /></g>
        <g style={{ cursor: 'pointer' }} onClick={() => go(BAQ_MALL_DOOR.x, BAQ_MALL_DOOR.z + 2, Math.PI)}><MapLabel x={BAQ.mall.x} y={BAQ.mall.z} text="C.C. Brisas del Caribe" color="#b2ebf2" /></g>
        <g style={{ cursor: 'pointer' }} onClick={() => go(55, -21, Math.PI)}><MapLabel x={55} y={-36} text="Aseguradoras" color="#bbdefb" /></g>
        <g style={{ cursor: 'pointer' }} onClick={() => go(BAQ.ventana.x - 12, BAQ.ventana.z + 14, Math.PI)}><MapLabel x={BAQ.ventana.x} y={BAQ.ventana.z - 13} text="Ventana al Mundo" /></g>
        {BAQ_STOPS.map((s, i) => (
          <g key={s.id} style={{ cursor: 'pointer' }} onClick={() => go(s.spot.x, s.spot.z, s.spot.yaw)}>
            <circle cx={s.spot.x} cy={s.spot.z} r={4.2} fill={stops[s.id] ? '#2e7d32' : '#f2b705'} stroke="#fff" strokeWidth={1} />
            <text x={s.spot.x} y={s.spot.z + 2} textAnchor="middle" fontSize={5} fontWeight={700} fill="#fff">{i + 1}</text>
          </g>
        ))}
        <GuideLine />
      </svg>
      <div className="actions" style={{ justifyContent: 'flex-start' }}>
        <button className="btn primary" onClick={() => useGame.getState().openPanel('baqRuta')}>🧭 Ruta Barranquilla</button>
        <button className="btn" onClick={() => useGame.getState().openPanel('viaje')}>✈ Elegir otra ciudad</button>
        <TallerButton />
      </div>
    </>
  );
}

/** Línea amarilla desde el jugador hasta el destino actual (la misma guía del minimapa). */
function GuideLine() {
  const o = world.objective;
  const px = world.player.x, pz = world.player.z;
  return (
    <g pointerEvents="none">
      {o && <>
        <line x1={px} y1={pz} x2={o.x} y2={o.z} stroke="rgba(0,0,0,.45)" strokeWidth={5} strokeLinecap="round" />
        <line x1={px} y1={pz} x2={o.x} y2={o.z} stroke="#f2c94c" strokeWidth={3} strokeLinecap="round" strokeDasharray="6 4" />
        <circle cx={o.x} cy={o.z} r={5} fill="#f2c94c" stroke="#3a2a00" strokeWidth={1.5} />
        <text x={o.x} y={o.z + 2.2} textAnchor="middle" fontSize={6} fill="#3a2a00">★</text>
      </>}
      <circle cx={px} cy={pz} r={3.8} fill="#fff" stroke="#000" />
    </g>
  );
}

function CapitalMap() {
  const cityId = useGame((s) => s.cityId);
  const stops = useGame((s) => s.cityStops ?? {});
  const goScene = useGame((s) => s.goScene);
  const [fast, setFast] = useState(false);
  const c = CAPITAL_BY_ID[cityId];
  if (!c) return null;
  const go = (x: number, z: number, label: string) => { closePanel(); if (fast) void goScene('capital', { x, z, yaw: Math.PI }); else useGame.setState({ guide: { x, z, label } }); };
  const R = (x0: number, z0: number, x1: number, z1: number, fill: string) => <rect x={x0} y={z0} width={x1 - x0} height={z1 - z0} fill={fill} />;
  const door = capitalMallDoor();
  const stopPos: Record<string, [number, number]> = { guia: [CAP.npc.guia[0], CAP.npc.guia[1]], trabajo: [CAP.npc.trabajo[0], CAP.npc.trabajo[1]], hogar: [CAP.npc.hogar[0], CAP.npc.hogar[1]], aseguradora: [31, -17], centrocomercial: [door.x, door.z] };
  const stopName: Record<string, string> = { guia: c.npcs[0]?.title ?? 'Guía', trabajo: c.npcs[1]?.title ?? 'Trabajo', hogar: c.npcs[2]?.title ?? 'Hogar', aseguradora: 'Aseguradoras', centrocomercial: mallNameOf(c) };
  const near = c.landmarks.filter((l) => !['far', 'farW', 'farE'].includes(l.slot));
  const lmPos = (slot: string): [number, number] => slot === 'plaza' ? [0, 0] : slot === 'north' ? [0, -50] : slot === 'river' ? [CAP.riverEdge + 8, -30] : slot === 'sea' ? [0, CAP.seaEdge - 6] : (CAP.slots[slot] ?? [0, 0]);
  return (
    <>
      <p className="note">{c.name} · {c.dept} · {c.temp} °C. Toca un lugar o una parada y la <b>guía amarilla</b> te lleva. Paradas: {CITY_STOP_IDS.filter((s) => stops[`${c.id}:${s}`]).length}/{CITY_STOP_IDS.length}.</p>
      <label className="check"><input type="checkbox" checked={fast} onChange={(e) => setFast(e.target.checked)} /> Viaje rápido (aparecer directamente en el lugar)</label>
      <svg viewBox="-125 -125 250 250" className="map-svg" role="img" aria-label={`Mapa de ${c.name}`}>
        <rect x={-125} y={-125} width={250} height={250} fill="#c9c08f" />
        {c.env.river && R(-125, -125, CAP.riverEdge, 125, '#5a7f95')}
        {c.env.sea && R(-125, CAP.seaEdge, 125, 125, '#2a8fb0')}
        {R(-118, -30, 118, -22, '#555')}{R(-118, 22, 118, 30, '#555')}{R(-30, -118, -22, 118, '#555')}{R(22, -118, 30, 118, '#555')}
        {R(-22, -22, 22, 22, '#e6d7b4')}
        {R(CAP.market.x0, CAP.market.z0, CAP.market.x1, CAP.market.z1, '#d9b77a')}
        {R(CAP.mall.x - CAP.mall.w / 2, CAP.mall.z - CAP.mall.d / 2, CAP.mall.x + CAP.mall.w / 2, CAP.mall.z + CAP.mall.d / 2, '#00695c')}
        {R(32.7, -20.4, 38.1, 20.4, '#1e5aa8')}
        {near.map((l, i) => { const [x, z] = lmPos(l.slot); return (
          <g key={i} style={{ cursor: 'pointer' }} onClick={() => go(x + (l.slot === 'north' ? 0 : 6), z + (l.slot === 'north' ? 20 : 8), l.label)}>
            <MapLabel x={x} y={z - 2 + (i % 2) * 9} text={l.label.length > 26 ? l.label.slice(0, 25) + '…' : l.label} color="#fff59d" />
          </g>
        ); })}
        {CITY_STOP_IDS.map((s, i) => { const [x, z] = stopPos[s]; return (
          <g key={s} style={{ cursor: 'pointer' }} onClick={() => go(x, z + 1.6, stopName[s])}>
            <circle cx={x} cy={z} r={4.2} fill={stops[`${c.id}:${s}`] ? '#2e7d32' : '#f2b705'} stroke="#fff" strokeWidth={1} />
            <text x={x} y={z + 2} textAnchor="middle" fontSize={5} fontWeight={700} fill="#fff">{i + 1}</text>
          </g>
        ); })}
        <GuideLine />
      </svg>
      <ul className="route-list">
        {CITY_STOP_IDS.map((s, i) => (
          <li key={s} className={stops[`${c.id}:${s}`] ? 'done' : ''}>
            <span className="route-check">{stops[`${c.id}:${s}`] ? '✓' : i + 1}</span>
            <div><b>{stopName[s]}</b>{c.npcs.find((n) => n.stop === s) && <><br /><small>{c.npcs.find((n) => n.stop === s)!.lesson}</small></>}</div>
            <button className="btn small" onClick={() => go(stopPos[s][0], stopPos[s][1] + 1.6, stopName[s])}>Guiarme</button>
          </li>
        ))}
      </ul>
      <div className="actions" style={{ justifyContent: 'flex-start' }}>
        <button className="btn primary" onClick={() => useGame.getState().openPanel('viaje')}>✈ Elegir otra ciudad</button>
        <TallerButton />
      </div>
    </>
  );
}

/** Acceso al taller para madres comunitarias (inscripción al curso de 50 horas en Posipedia). */
function TallerButton() {
  return <button className="btn" onClick={() => { closePanel(); enterHogar(); }}>🎓 Taller Posipedia (hogar comunitario)</button>;
}
