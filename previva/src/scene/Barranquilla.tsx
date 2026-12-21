// Barranquilla: Gran Malecón sobre el río Magdalena, puerto con grúas y contenedores, Paseo Bolívar en el
// centro histórico, mercado público con ventas informales, calle de arroyo, Ventana al Mundo, centro comercial
// y oficinas de aseguradoras. Recreación simplificada con fines educativos; negocios y personas ficticios.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Reflections } from './Reflections';
import { StreetLights } from './StreetLights';
import { Benches } from './details';
import { GEO, Label } from './kit';
import { MAT, Plant } from './furniture';
import { pbr } from './textures';
import { StaticBatch } from './batch';
import { Lights, Npc, useInteractable, Marker, ClickGround, RouteMarker } from './common';
import { OutdoorEnvironment, useNight } from './environment';
import { Prop } from './props';
import { Shop, shopDoor, shopRects, type ShopUnit, GlassTower, type TowerDef, BusStop } from './cityLife';
import type { HumanLook } from './Human';
import { Vehicle, type VehicleKind } from './vehicles';
import {
  B, C, Slab, River, Palm, CableBridge, QuayCrane, ContainerYard, CargoShip, VentanaAlMundo, Church, Monument, Kiosk,
  MarketStall, MarketShed, TangledPole, LowBlock, Stroller, LaneCar, ArroyoWater, Rain, Debris, RiverLife, type Lane,
} from './baqParts';
import { setColliders, world } from '../game/world';
import { useGame } from '../game/store';
import { sfx } from '../game/audio';
import { INSURER_BY_ID } from '../game/content/insurers';
import type { Rect } from '../game/layout';
import {
  BAQ, BAQ_NPCS, BAQ_KIOSKS, BAQ_SHOPS, BAQ_INSURERS, BODEGA_DOOR, BAQ_MALL_DOOR, BAQ_ARRIVAL, type BaqNpc,
} from '../game/content/barranquilla';

// ---------------- personas: ropa fresca, colores vivos, sombreros ----------------
export const BAQ_LOOKS: HumanLook[] = [
  { body: 'm', outfit: 'casual', shirt: '#ffffff', pants: '#d7ccc8', hair: '#121212', skin: '#5c3b25', hairStyle: 'rapado', hat: 'vueltiao' },
  { body: 'f', outfit: 'casual', shirt: '#ff4081', pants: '#ffffff', hairStyle: 'rizado', hair: '#121212', skin: '#6b4430' },
  { body: 'm', outfit: 'casual', shirt: '#fdd835', pants: '#37474f', hair: '#121212', skin: '#8d5a3b', hairStyle: 'rizado' },
  { body: 'f', outfit: 'casual', shirt: '#00bcd4', pants: '#1a237e', hairStyle: 'largo', hair: '#2b1d14', skin: '#a86f4c' },
  { body: 'm', outfit: 'casual', shirt: '#f5f0e1', pants: '#5d4037', hair: '#9e9e9e', skin: '#c68e6a', beard: true, hat: 'vueltiao' },
  { body: 'f', outfit: 'casual', shirt: '#ff9800', pants: '#263238', hairStyle: 'recogido', hair: '#121212', skin: '#4a2f1f' },
  { body: 'm', outfit: 'casual', shirt: '#43a047', pants: '#212121', hair: '#121212', skin: '#4a2f1f', hairStyle: 'rapado', hat: 'gorra' },
  { body: 'f', outfit: 'casual', shirt: '#ffffff', pants: '#0d47a1', hairStyle: 'rizado', hair: '#3b2a1f', skin: '#8d5a3b' },
  { body: 'm', outfit: 'asesor', shirt: '#f5f5f5', jacket: '#f5f5f5', pants: '#424242', hair: '#121212', skin: '#a86f4c' },
  { body: 'f', outfit: 'casual', shirt: '#e040fb', pants: '#ffeb3b', hairStyle: 'largo', hair: '#121212', skin: '#5c3b25' },
  { body: 'm', outfit: 'casual', shirt: '#1e88e5', pants: '#e0e0e0', hair: '#2b1d14', skin: '#e0b08a' },
  { body: 'f', outfit: 'casual', shirt: '#f44336', pants: '#212121', hairStyle: 'recogido', hair: '#2b1d14', skin: '#c68e6a', hat: 'vueltiao' },
];

const WALLS = ['#f6e7c1', '#cde7e4', '#f3c6a5', '#d5e8c8', '#f7d9e3', '#e6dcf3', '#fbe3a8', '#c9e2f2', '#f2d0b5', '#e2efd9'];

function buildShops(): { units: ShopUnit[]; insurers: ShopUnit[] } {
  const units: ShopUnit[] = [];
  let k = 0;
  const add = (x: number, z: number, yaw: number) => {
    const lb = BAQ_SHOPS[k % BAQ_SHOPS.length];
    units.push({ x, z, yaw, w: 6.6, shop: k, floors: 1 + (k % 3), wall: WALLS[k % WALLS.length], plaster: true, label: { name: lb.name, bg: lb.bg, awning: lb.awning } });
    k++;
  };
  for (let x = -51; x <= 52; x += 6.8) {
    if (Math.abs(x - 25) >= 8.5) add(x, -5.4, 0); // costado norte del Paseo Bolívar
    if (x < -16.5 || x > 0.5) add(x, 35.4, Math.PI); // costado sur
  }
  for (let x = -54; x <= 14; x += 6.8) add(x, -28.6, Math.PI); // frente a la calle principal
  for (const x of [79.6, 86.4]) add(x, -28.6, Math.PI);
  const insurers: ShopUnit[] = BAQ_INSURERS.map((id, i) => ({ x: 38 + i * 6.8, z: -28.6, yaw: Math.PI, w: 6.6, shop: 100 + i, floors: 2, wall: '#f4f1ea', insurer: id }));
  return { units, insurers };
}

const FILLERS: { x: number; z: number; w: number; d: number; h: number }[] = [
  // manzanas interiores del centro
  { x: -48, z: -17, w: 14, d: 14, h: 9 }, { x: -31, z: -17, w: 14, d: 14, h: 12 }, { x: -14, z: -17, w: 14, d: 14, h: 8 }, { x: 4, z: -17, w: 16, d: 14, h: 10 },
  { x: 45, z: -17, w: 12, d: 14, h: 11 }, { x: 60, z: -17, w: 16, d: 14, h: 9 }, { x: 78, z: -17, w: 14, d: 14, h: 13 },
  // barrio al sur-occidente
  { x: -50, z: 50, w: 14, d: 12, h: 7 }, { x: -32, z: 50, w: 14, d: 12, h: 9 }, { x: -50, z: 70, w: 14, d: 14, h: 6 }, { x: -32, z: 70, w: 14, d: 14, h: 8 },
  { x: -50, z: 92, w: 14, d: 14, h: 9 }, { x: -32, z: 92, w: 14, d: 14, h: 7 }, { x: -50, z: 112, w: 14, d: 10, h: 6 }, { x: -32, z: 112, w: 14, d: 10, h: 8 },
  // oriente
  { x: 86, z: 45, w: 14, d: 14, h: 10 }, { x: 104, z: 45, w: 14, d: 14, h: 14 }, { x: 122, z: 45, w: 14, d: 14, h: 9 },
  { x: 86, z: 70, w: 14, d: 14, h: 8 }, { x: 122, z: 70, w: 14, d: 14, h: 12 }, { x: 86, z: 96, w: 14, d: 14, h: 9 }, { x: 104, z: 96, w: 14, d: 14, h: 7 }, { x: 122, z: 100, w: 14, d: 14, h: 10 },
  // al norte de la calle principal, junto a la estación del bus
  { x: -12, z: -64, w: 14, d: 14, h: 9 }, { x: 8, z: -64, w: 14, d: 14, h: 12 }, { x: -12, z: -90, w: 14, d: 18, h: 8 }, { x: 8, z: -92, w: 14, d: 18, h: 10 }, { x: -4, z: -116, w: 30, d: 12, h: 7 },
];
const TOWERS: TowerDef[] = [
  { x: 100, z: -70, w: 14, d: 14, h: 58, seed: 1 }, { x: 124, z: -78, w: 12, d: 12, h: 72, seed: 2 }, { x: 102, z: -104, w: 14, d: 12, h: 46, seed: 3 },
  { x: 126, z: -112, w: 12, d: 14, h: 64, seed: 0 }, { x: 108, z: 72, w: 12, d: 12, h: 40, seed: 2 },
];
// puestos informales del mercado (pasillos entre filas)
const STALLS: { x: number; z: number; yaw: number; seed: number; umbrella?: boolean }[] = (() => {
  const out: { x: number; z: number; yaw: number; seed: number; umbrella?: boolean }[] = [];
  let k = 0;
  for (let z = 50; z <= 114; z += 7) {
    for (const x of [5, 15, 25]) { if ((x === 25 && z > 66 && z < 80) || (x === 15 && z > 102)) continue; out.push({ x, z, yaw: x === 15 ? Math.PI : 0, seed: k, umbrella: k % 3 === 0 }); k++; }
  }
  // bajo la galería techada
  for (let x = 38; x <= 68; x += 6) for (const z of [66, 74, 88, 96]) { out.push({ x, z, yaw: z === 74 || z === 96 ? Math.PI : 0, seed: k }); k++; }
  // en el andén del paseo (ventas estacionarias)
  for (const x of [6, 14, 22]) { out.push({ x, z: 41.5, yaw: Math.PI, seed: k, umbrella: true }); k++; }
  return out;
})();
const STALL_SPOTS = new Set(BAQ_NPCS.map((n) => `${n.x}|${n.z}`));

const LANES: { lane: Lane; kinds: VehicleKind[] }[] = [
  { lane: { a: [-63, -40], b: [-63, 121] }, kinds: ['sedan', 'taxi', 'suv', 'hatch'] },
  { lane: { a: [-69, 121], b: [-69, -40] }, kinds: ['taxi', 'pickup', 'sedan'] },
  { lane: { a: [-70, -37], b: [137, -37] }, kinds: ['bus', 'sedan', 'taxi', 'suv'] },
  { lane: { a: [137, -43], b: [-70, -43] }, kinds: ['bus', 'taxi', 'hatch', 'pickup'] },
  { lane: { a: [-57, 3.5], b: [59, 3.5] }, kinds: ['taxi', 'sedan'] },
  { lane: { a: [59, 26.5], b: [-57, 26.5] }, kinds: ['taxi', 'hatch'] },
  { lane: { a: [-6, 31], b: [-6, 121] }, kinds: ['pickup', 'taxi'] },
  { lane: { a: [-10, 121], b: [-10, 31] }, kinds: ['taxi', 'sedan'] },
];
const CAR_COLORS = ['#fdd835', '#eceff1', '#c62828', '#1e3a5f', '#212121', '#90a4ae', '#2e7d32', '#ef6c00'];

const ARROYO_WET: Rect[] = [
  { x0: BAQ.arroyo.x0, x1: BAQ.arroyo.x1, z0: BAQ.arroyo.z0, z1: BAQ.arroyo.z1 },
  { x0: -12, x1: 32, z0: BAQ.calle30.z0, z1: BAQ.calle30.z1 },
];

export default function Barranquilla() {
  const quality = useGame((s) => s.settings.quality);
  const occ = useRef<THREE.Group>(null!);
  const { units, insurers } = useMemo(buildShops, []);
  const palms = useMemo(() => {
    const out: [number, number][] = [];
    for (let z = -36; z <= 120; z += 12) { out.push([-95, z]); out.push([-79.5, z + 6]); }
    for (let x = -52; x <= 56; x += 10) { out.push([x, 9.5]); out.push([x + 5, 20.5]); }
    for (let a = 0; a < 10; a++) out.push([BAQ.ventana.x + Math.cos(a * 0.63) * 22, BAQ.ventana.z + Math.sin(a * 0.63) * 17]);
    return out.filter(([x, z]) => !(Math.abs(x) < 6 && Math.abs(z - 15) < 6));
  }, []);
  world.vehicles = [];
  world.groundY = () => 0;

  const baseCols = useMemo(() => {
    const cols: Rect[] = [];
    const box = (x: number, z: number, w: number, d: number) => cols.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    shopRects(units).forEach((r) => cols.push(r));
    shopRects(insurers).forEach((r) => cols.push(r));
    FILLERS.forEach((f) => box(f.x, f.z, f.w, f.d));
    TOWERS.forEach((t) => box(t.x, t.z, t.w + 0.6, t.d + 0.6));
    palms.forEach(([x, z]) => box(x, z, 0.7, 0.7));
    BAQ_KIOSKS.forEach((_, i) => box(-88, KIOSK_Z[i], 3.6, 5.2));
    box(-89,15,6,2.64);
    box(0, 15, 9, 9); // monumento
    STALLS.forEach((s) => box(s.x, s.z, 3.2, 1.8));
    const m = BAQ.mall; box(m.x, m.z, m.w, m.d);
    const c = BAQ.church; cols.push({ x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1 });
    // Ventana al Mundo (dos columnas)
    for (const s of [-1, 1]) box(BAQ.ventana.x + Math.cos(0.5) * s * 8.75, BAQ.ventana.z - Math.sin(0.5) * s * 8.75, 5.5, 5.5);
    // puerto: cerramiento con portería, patio de contenedores, grúas y bodega
    const P = BAQ.port;
    cols.push({ x0: P.x0, x1: P.gateX - 4, z0: P.z1 - 0.3, z1: P.z1 + 0.3 }, { x0: P.gateX + 4, x1: P.x1, z0: P.z1 - 0.3, z1: P.z1 + 0.3 });
    cols.push({ x0: P.x1 - 0.3, x1: P.x1 + 0.3, z0: P.z0, z1: P.z1 });
    cols.push({ x0: -87, x1: -57.5, z0: -124, z1: -58 });
    for (const cz of [-108, -76]) for (const dx of [-3, 5]) for (const dz of [-5, 5]) box(-92 + dx, cz + dz, 1.4, 1.4);
    const W = BAQ.bodega; cols.push({ x0: W.x0, x1: W.x1, z0: W.z0, z1: W.z1 });
    box(-50.5, -60, 3, 3); // caseta de vigilancia
    box(-34, -70, 3, 9); box(-29, -70, 3, 9); // tractocamiones
    // mercado: postes de la galería y poste de cables
    box(22, 72, 0.6, 0.6);
    box(-90, -34, 8, 1.2); // letrero del malecón
    box(10, -50.5, 22, 2.2); // estación del bus
    return cols;
  }, [units, insurers, palms]);

  useEffect(() => {
    setColliders(baseCols);
    world.bounds = { ...BAQ.bounds };
    world.occluders = occ.current ? [occ.current] : [];
    useGame.getState().markCityVisited('barranquilla');
    useGame.getState().showHelp('¡Bienvenido a Barranquilla! Recorre el malecón, el puerto, el Paseo Bolívar y el mercado. Abre el mapa (M) para ver la Ruta Barranquilla.');
    return () => { setColliders([]); world.occluders = []; world.vehicles = []; if (useGame.getState().loading.active || useGame.getState().scene !== 'barranquilla') useGame.setState({ baqRain: 0 }); };
  }, [baseCols]);

  const night = useNight();
  const nWalk = quality === 'baja' ? 8 : quality === 'media' ? 16 : 26;
  const nCars = quality === 'baja' ? 1 : quality === 'media' ? 2 : 3;
  const lamps = useMemo(() => Array.from({length:13},(_,i) => ({x:-90.5,z:-24+i*12})),[]);
  const benches = useMemo(() => Array.from({length:13}, (_,i) => ({ x:-97.6, y:0.025, z:-30+i*12, rot:Math.PI/2 })), []);
  const asphalt = pbr('asphalt', [3, 40], {envIntensity:1.1});
  const wet = useMemo(() => asphalt.clone(),[asphalt]);
  useEffect(() => () => wet.dispose(),[wet]);
  useFrame((_,dt) => {
    const raining = useGame.getState().baqRain > performance.now();
    if (!wet.isMeshStandardMaterial) { wet.map = asphalt.map; return; }
    if (wet.map !== asphalt.map || wet.normalMap !== asphalt.normalMap) {
      wet.copy(asphalt);
      wet.needsUpdate = true;
    }
    wet.roughness = THREE.MathUtils.damp(wet.roughness,raining ? 0.32 : 1,0.65,dt);
    wet.color.setScalar(0.53 + wet.roughness * 0.47);
    wet.normalScale.setScalar(0.25+0.55*wet.roughness);
  });
  const pavers = pbr('pavers', [10, 40], { tint: '#efe4cf' });
  const sidewalk = pbr('concrete', [20, 20], { tint: '#d9d2c3' });

  return (
    <>
      <StaticBatch>
        <OutdoorEnvironment />
        <Lights />
        {/* suelo general y andenes */}
        <Slab x0={BAQ.riverEdge} x1={170} z0={-160} z1={160} y={0} m={pbr('grass', [60, 60], { tint: '#b7b77a' })} />
        <Slab x0={-60} x1={140} z0={-127} z1={122} y={0.01} m={sidewalk} />
        {/* malecón: adoquín, ciclorruta y baranda */}
        <Slab x0={BAQ.malecon.x0} x1={BAQ.malecon.x1} z0={BAQ.malecon.z0} z1={BAQ.malecon.z1} y={0.025} m={pavers} />
        <Slab x0={-77.5} x1={-74.5} z0={BAQ.malecon.z0} z1={BAQ.malecon.z1} y={0.032} m={MAT.std('#b23a2e', 0.8)} />
        {Array.from({ length: 40 }, (_, i) => <B key={i} p={[-76, 0.04, BAQ.malecon.z0 + 2 + i * 4.1]} s={[0.12, 0.02, 1.6]} m={MAT.std('#fafafa', 0.6)} shadow={false} />)}
        {[0.35, 0.7, 1.08].map((y) => <B key={y} p={[-99.6, y, 40]} s={[0.07, y > 1 ? 0.09 : 0.04, 164]} m={MAT.chrome()} />)}
        {Array.from({ length: 42 }, (_, i) => <B key={'post' + i} p={[-99.6, 0.55, -41 + i * 4]} s={[0.12, 1.1, 0.12]} m={MAT.chrome()} />)}
        {/* bancas y luminarias del malecón */}
        {Array.from({ length: 13 }, (_, i) => (
          <group key={'bench' + i}>

            <C p={[-90.5, 2.6, -24 + i * 12]} s={[0.14, 5.2, 0.14]} m={MAT.blackMetal()} />
            <group userData={{noBatch:true}}><B p={[-90.5, 5.2, -24 + i * 12]} s={[0.9, 0.18, 0.4]} m={MAT.emissive('#fff6e0', night ? 3.2 : 0.3)} /></group>
          </group>
        ))}
        <B p={[-90, 1.8, -34]} s={[8, 3.6, 0.6]} m={MAT.std('#00897b', 0.5)} />
        <Label text="GRAN MALECÓN" p={[-90, 2.2, -33.65]} w={7.4} h={1.3} bg="#00897b" fg="#ffffff" />
        <Label text="Río Magdalena" p={[-90, 0.85, -33.65]} w={4} h={0.5} bg="#00897b" fg="#fff59d" />

        {/* vías */}
        <Slab x0={BAQ.avenida.x0} x1={BAQ.avenida.x1} z0={BAQ.calle30.z0} z1={122} y={0.03} m={wet} />
        <Slab x0={-72} x1={138} z0={BAQ.calle30.z0} z1={BAQ.calle30.z1} y={0.031} m={wet} />
        <Slab x0={BAQ.paseo.x0} x1={BAQ.paseo.x1} z0={BAQ.paseo.z0} z1={BAQ.paseo.median0} y={0.03} m={wet} />
        <Slab x0={BAQ.paseo.x0} x1={BAQ.paseo.x1} z0={BAQ.paseo.median1} z1={BAQ.paseo.z1} y={0.03} m={wet} />
        <Slab x0={-60} x1={BAQ.paseo.x0} z0={0} z1={30} y={0.03} m={wet} />
        <Slab x0={BAQ.carrera.x0} x1={BAQ.carrera.x1} z0={30} z1={122} y={0.03} m={wet} />
        <Slab x0={BAQ.arroyo.x0} x1={BAQ.arroyo.x1} z0={BAQ.arroyo.z0 - 1} z1={BAQ.arroyo.z1 + 1} y={0.03} m={wet} />
        {/* línea central */}
        <Slab x0={-66.1} x1={-65.9} z0={-34} z1={122} y={0.04} m={MAT.std('#fdd835', 0.6)} />
        <Slab x0={-60} x1={138} z0={-40.1} z1={-39.9} y={0.04} m={MAT.std('#fdd835', 0.6)} />
        {/* Paseo Bolívar: separador peatonal */}
        <Slab x0={BAQ.paseo.x0} x1={BAQ.paseo.x1} z0={BAQ.paseo.median0} z1={BAQ.paseo.median1} y={0.05} m={pavers} />
        {Array.from({ length: 10 }, (_, i) => <group key={'pb' + i} position={[-45 + i * 10, 0, 15]} rotation={[0, i % 2 ? 0 : Math.PI, 0]}>{Math.abs(-45 + i * 10) > 6 && <Prop def={{ type: 'bench', x: 0, z: 0 }} />}</group>)}
        <Monument x={0} z={15} />
        <Church {...BAQ.church} />
        <Slab x0={60} x1={64} z0={0} z1={30} y={0.05} m={pavers} />
        {/* calle de arroyo: señales y rejilla */}
        {[-30, -18, -6].map((z) => (
          <group key={z} position={[BAQ.arroyo.x1 + 1.6, 0, z]}>
            <C p={[0, 1.3, 0]} s={[0.08, 2.6, 0.08]} m={MAT.std('#9aa0a6', 0.4, 0.6)} />
            {[-1, 1].map((sd) => (
              <group key={sd} rotation={[0, sd * Math.PI / 2, 0]}>
                <Label text="⚠ ZONA DE ARROYO" p={[0, 2.5, 0.03]} w={1.6} h={0.5} bg="#fdd835" fg="#212121" />
                <Label text="No cruce con lluvia" p={[0, 2.05, 0.03]} w={1.6} h={0.32} bg="#c62828" fg="#ffffff" />
              </group>
            ))}
          </group>
        ))}
        <B p={[25, 0.04, -33.5]} s={[10, 0.03, 0.8]} m={MAT.std('#37474f', 0.4, 0.6)} />
        {/* plaza de la Ventana al Mundo */}
        <VentanaAlMundo x={BAQ.ventana.x} z={BAQ.ventana.z} />

        <group ref={occ}>
          {units.map((u, i) => <Shop key={i} u={u} />)}
          {insurers.map((u, i) => <Shop key={'i' + i} u={u} />)}
          {FILLERS.map((f, i) => <LowBlock key={i} {...f} color={WALLS[(i * 3) % WALLS.length]} seed={i} />)}
          {TOWERS.map((t, i) => <GlassTower key={i} t={t} />)}
          <BaqMall />
          <Port />
        </group>

        {/* malecón: kioscos */}
        {BAQ_KIOSKS.map((k, i) => <Kiosk key={k.name} x={-88} z={KIOSK_Z[i]} name={k.name} bg={k.bg} yaw={Math.PI / 2} />)}
        {/* mercado */}
        <MarketShed {...BAQ.shed} />
        {STALLS.filter((s) => !STALL_SPOTS.has(`${s.x}|${s.z}`)).map((s, i) => <MarketStall key={i} {...s} />)}
        <TangledPole x={22} z={72} targets={[[25, 66], [15, 71], [25, 80], [15, 78], [30, 74]]} />
        <BusStop x={-56} z={-48} yaw={0} />
        <BrtStation />
        {palms.map(([x, z], i) => <Palm key={i} x={x} z={z} seed={i} h={8 + (i % 4)} />)}
        {[[-58, 33], [58, -2], [-58, -2], [58, 33]].map(([x, z], i) => <Plant key={i} p={[x, 0, z]} size={1.3} pot="#8d6e63" />)}
        <River edge={BAQ.riverEdge} />
        <CableBridge z={-300} x0={-560} x1={-40} />
      </StaticBatch>

      {/* elementos dinámicos */}
      <CargoShip x={-114} z={-92} len={64} />
      <RiverLife edge={BAQ.riverEdge} />
      <ContainerYard x0={-86} x1={-58} z0={-124} z1={-58} />
      {BAQ_NPCS.map((n) => <BaqPerson key={n.id} n={n} />)}
      <Workers />
      <Doors insurers={insurers} />
      <TravelPoint />
      {LANES.flatMap((l, li) => Array.from({ length: l.lane.a[1] === -37 || l.lane.a[1] === -43 ? nCars + 1 : nCars }, (_, k) => {
        const idx = li * 6 + k;
        const len = Math.hypot(l.lane.b[0] - l.lane.a[0], l.lane.b[1] - l.lane.a[1]);
        const kind = l.kinds[k % l.kinds.length];
        return <LaneCar key={idx} idx={idx} lane={l.lane} kind={kind} color={kind === 'bus' ? '#c62828' : kind === 'taxi' ? '#fdd835' : CAR_COLORS[(idx * 3) % CAR_COLORS.length]} t0={(len / (nCars + 1)) * k + li * 7} speed={kind === 'bus' ? 7 : 8 + (idx % 3)} />;
      }))}
      <Walkers n={nWalk} />
      <ArroyoWater rects={[{ ...BAQ.arroyo, z0: BAQ.arroyo.z0 - 1, dir: 'z' }, { x0: -12, x1: 32, z0: BAQ.calle30.z0, z1: BAQ.calle30.z1, dir: 'x' }]} />
      <Debris path={[[25, 0], [25, -40], [-10, -40]]} />
      <Benches items={benches}>
        {benches.map(b => <group key={b.z} position={[b.x,b.y,b.z]} rotation={[0,b.rot,0]}><Prop def={{type:'bench',x:0,z:0}} /></group>)}
      </Benches>
      <StreetLights items={lamps} height={5.09} ground={0.036} arm={0} />
      <Reflections />
      <Rain />
      <RainController base={baseCols} />
      <ClickGround w={260} d={260} cx={20} cz={0} onPick={(x, z) => (world.route = [[x, z]])} />
      <RouteMarker />
    </>
  );
}

const KIOSK_Z = [-25, 5, 45, 65, 110];

/** Centro comercial Brisas del Caribe (exterior). */
function BaqMall() {
  const { x, z, w, d } = BAQ.mall;
  const h = 15;
  const glass = MAT.glass('#86c5d8', 0.55);
  return (
    <group position={[x, 0, z]}>
      <B p={[0, h / 2, 0]} s={[w, h, d]} m={pbr('concrete', [w / 4, h / 4], { tint: '#f1ece2' })} />
      <B p={[0, 7.5, d / 2 + 0.05]} s={[w - 8, 12, 0.1]} m={glass} shadow={false} />
      <B p={[0, 7, d / 2 - 1.2]} s={[w - 10, 11, 0.2]} m={MAT.emissive('#fff1d6', 0.35)} shadow={false} />
      {Array.from({ length: 15 }, (_, i) => <B key={i} p={[-(w - 8) / 2 + i * 3.14, 7.5, d / 2 + 0.12]} s={[0.14, 12, 0.16]} m={MAT.blackMetal()} />)}
      {/* velas tensadas tipo brisa marina */}
      {[-14, 0, 14].map((sx, i) => <mesh key={sx} geometry={GEO.cone} material={MAT.std(i === 1 ? '#00acc1' : '#ffffff', 0.6)} position={[sx, h + 3, d / 2 - 3]} rotation={[0, 0, Math.PI]} scale={[10, 4, 6]} castShadow />)}
      <B p={[0, 4.2, d / 2 + 3]} s={[16, 0.35, 6]} m={MAT.std('#f4f4f2', 0.5)} />
      {[-7, 7].map((sx) => <C key={sx} p={[sx, 2.1, d / 2 + 5.6]} s={[0.3, 4.2, 0.3]} m={MAT.std('#2a2d31', 0.4, 0.6)} />)}
      <B p={[0, h + 0.3, 0]} s={[w + 0.4, 0.6, d + 0.4]} m={MAT.std('#d7d2c8', 0.8)} />
      <B p={[0, h - 1.6, d / 2 + 0.4]} s={[28, 2.4, 0.4]} m={MAT.std('#00838f', 0.4)} />
      <Label text="CENTRO COMERCIAL BRISAS DEL CARIBE" p={[0, h - 1.6, d / 2 + 0.65]} w={27} h={1.9} bg="#00838f" fg="#ffffff" />
      {/* parqueadero */}
      {Array.from({ length: 10 }, (_, i) => <group key={'car' + i} position={[-22 + i * 4.8, 0, d / 2 + 13 + (i % 2) * 0.3]} rotation={[0, i % 3 ? 0 : Math.PI, 0]}><Vehicle kind={(['sedan', 'suv', 'taxi', 'hatch', 'pickup'] as VehicleKind[])[i % 5]} color={CAR_COLORS[i % CAR_COLORS.length]} /></group>)}
    </group>
  );
}

/** Puerto: muelle, grúas, cerramiento, portería y bodega de Terminal Caribe Logística. */
function Port() {
  const P = BAQ.port, W = BAQ.bodega;
  const fence = MAT.std('#90a4ae', 0.5, 0.5);
  const bw = W.x1 - W.x0, bd = W.z1 - W.z0, bx = (W.x0 + W.x1) / 2, bz = (W.z0 + W.z1) / 2;
  return (
    <group>
      <Slab x0={P.x0} x1={P.x1} z0={P.z0} z1={P.z1} y={0.035} m={pbr('concrete', [30, 30], { tint: '#b9b4a9' })} />
      <Slab x0={P.x0} x1={-90} z0={P.z0} z1={P.z1} y={0.04} m={pbr('concrete', [4, 30], { tint: '#a39c8e' })} />
      {/* rieles de las grúas y defensas del muelle */}
      {[-97, -89].map((x) => <B key={x} p={[x, 0.08, (P.z0 + P.z1) / 2]} s={[0.25, 0.1, P.z1 - P.z0]} m={MAT.blackMetal()} />)}
      {Array.from({ length: 9 }, (_, i) => <B key={i} p={[-99.3, 0.2, P.z0 + 6 + i * 8]} s={[0.5, 0.9, 1.6]} m={MAT.std('#212121', 0.9)} />)}
      <QuayCrane x={-92} z={-108} />
      <QuayCrane x={-92} z={-76} color="#f9a825" />
      {/* sendero peatonal amarillo desde la portería hasta la bodega */}
      <Slab x0={P.gateX - 1.2} x1={P.gateX + 1.2} z0={W.z1 + 0.4} z1={P.z1} y={0.045} m={MAT.std('#fbc02d', 0.7)} />
      {Array.from({ length: 12 }, (_, i) => <B key={'pz' + i} p={[P.gateX, 0.055, P.z1 - 2 - i * 3]} s={[1.6, 0.01, 0.4]} m={MAT.std('#ffffff', 0.6)} shadow={false} />)}
      {/* cerramiento */}
      {[[P.x0, P.gateX - 4], [P.gateX + 4, P.x1]].map(([a, b], i) => (
        <group key={i}>
          <B p={[(a + b) / 2, 1.2, P.z1]} s={[b - a, 2.4, 0.06]} m={MAT.std('#b0bec5', 0.5, 0.4)} shadow={false} />
          {Array.from({ length: Math.floor((b - a) / 4) + 1 }, (_, k) => <B key={k} p={[a + k * 4, 1.3, P.z1]} s={[0.12, 2.6, 0.12]} m={fence} />)}
        </group>
      ))}
      <B p={[P.x1, 1.2, (P.z0 + P.z1) / 2]} s={[0.06, 2.4, P.z1 - P.z0]} m={MAT.std('#b0bec5', 0.5, 0.4)} shadow={false} />
      <group position={[P.gateX - 3.4, 0, P.z1 + 0.4]}><Prop def={{ type: 'barrierGate', x: 0, z: 0 }} /></group>
      <group position={[-50.5, 0, -60]}><Prop def={{ type: 'guardHouse', x: 0, z: 0 }} /></group>
      <B p={[P.gateX, 3.6, P.z1]} s={[9, 0.6, 0.5]} m={MAT.std('#1e3a5f', 0.5)} />
      <Label text="ZONA PORTUARIA · USO OBLIGATORIO DE CASCO Y CHALECO" p={[P.gateX, 3.6, P.z1 + 0.3]} w={8.6} h={0.5} bg="#1e3a5f" fg="#ffffff" both />
      {/* bodega de Terminal Caribe Logística */}
      <group position={[bx, 0, bz]}>
        <B p={[0, 6, 0]} s={[bw, 12, bd]} m={pbr('metal', [bw / 3, 4], { tint: '#cfd8dc' })} />
        <mesh geometry={GEO.cyl} material={MAT.std('#90a4ae', 0.4, 0.6)} position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[bw, bd, 4]} />
        <B p={[0, 9.6, bd / 2 + 0.1]} s={[bw - 2, 2, 0.2]} m={MAT.std('#0b5394', 0.5)} />
        <Label text="TERMINAL CARIBE LOGÍSTICA S.A.S." p={[0, 9.6, bd / 2 + 0.22]} w={bw - 3} h={1.5} bg="#0b5394" fg="#ffffff" />
        <B p={[BODEGA_DOOR.x - bx, 1.6, bd / 2 + 0.06]} s={[2.6, 3.2, 0.1]} m={MAT.std('#37474f', 0.5, 0.4)} />
        <B p={[6, 2.6, bd / 2 + 0.06]} s={[6, 5.2, 0.12]} m={MAT.std('#78909c', 0.5, 0.4)} />
        {Array.from({ length: 8 }, (_, i) => <B key={i} p={[6, 0.4 + i * 0.65, bd / 2 + 0.13]} s={[6, 0.05, 0.02]} m={MAT.std('#546e7a', 0.5)} shadow={false} />)}
        <Label text="SEGURIDAD Y SALUD EN EL TRABAJO · 312 DÍAS SIN ACCIDENTES" p={[-5.4, 4.2, bd / 2 + 0.12]} w={6} h={0.55} bg="#2e7d32" fg="#ffffff" />
      </group>
      {/* tractocamiones con contenedor */}
      {[-34, -29].map((x, i) => (
        <group key={x} position={[x, 0, -70]}>
          <Prop def={{ type: 'truck', x: 0, z: 0, color: i ? '#c62828' : '#1565c0' }} />
        </group>
      ))}
      {Array.from({ length: 6 }, (_, i) => <group key={'cone' + i} position={[P.gateX + 2, 0, -56 - i * 5]}><Prop def={{ type: 'cone', x: 0, z: 0 }} /></group>)}
    </group>
  );
}

function BrtStation() {
  return (
    <group position={[10, 0, -50.5]}>
      <B p={[0, 0.45, 0]} s={[22, 0.9, 2.2]} m={pbr('concrete', [6, 1], { tint: '#cfd8dc' })} />
      <B p={[0, 3.6, 0]} s={[22.4, 0.2, 3]} m={MAT.std('#c62828', 0.5)} />
      {[-10, -5, 0, 5, 10].map((x) => <C key={x} p={[x, 2.2, -0.9]} s={[0.16, 2.8, 0.16]} m={MAT.blackMetal()} />)}
      <B p={[0, 2.2, 1.06]} s={[21.6, 2.2, 0.05]} m={MAT.glass('#bcd9e2', 0.3)} shadow={false} />
      <Label text="ESTACIÓN · BUS ARTICULADO" p={[0, 3.6, 1.52]} w={8} h={0.45} bg="#c62828" fg="#ffffff" />
    </group>
  );
}

// ---------------- personajes con diálogo ----------------
function BaqPerson({ n }: { n: BaqNpc }) {
  const say = useGame((s) => s.say);
  const done = useGame((s) => !!(n.stop && s.baqStops?.[n.stop]));
  const talk = () => {
    const st = useGame.getState();
    if (n.id === 'baq-defensa') {
      say({ speaker: n.name, role: n.role, lines: n.lines, choices: [
        { text: 'Simular un aguacero fuerte', action: () => {
          useGame.setState({ dialog: null, baqRain: performance.now() + 32000 });
          st.visitStop('arroyo');
          st.toast('⛈ Aguacero: la calle se convierte en arroyo. No cruces.', 'warn');
          sfx('error');
        } },
        { text: 'Ahora no, gracias', action: () => useGame.setState({ dialog: null }) },
      ] });
      return;
    }
    say({ speaker: n.name, role: n.role, lines: n.lines, onDone: () => { if (n.stop) useGame.getState().visitStop(n.stop); } });
  };
  return (
    <>
      {n.stand && <group position={[n.x + Math.sin(n.face) * 1.3, 0, n.z + Math.cos(n.face) * 1.3]} rotation={[0, n.face + Math.PI, 0]}><Prop def={{ type: n.stand, x: 0, z: 0 }} /></group>}
      <Npc id={'npc-' + n.id} x={n.x} z={n.z} face={n.face} name={n.name} role={n.role} shirt={n.look.shirt} look={n.look} idleAction={n.stand ? 'work' : 'none'} onTalk={talk}
        marker={n.stop ? (done ? { symbol: '✓', color: '#2e7d32' } : { symbol: '!', color: '#f2b705' }) : null} />
    </>
  );
}

/** Trabajadores portuarios y estibadores (ambientales). */
function Workers() {
  const looks: HumanLook[] = [
    { body: 'm', outfit: 'trabajo', shirt: '#ff6f00', pants: '#263238', vest: true, helmet: true, skin: '#5c3b25', hair: '#121212' },
    { body: 'm', outfit: 'trabajo', shirt: '#1565c0', pants: '#263238', vest: true, helmet: true, skin: '#8d5a3b', hair: '#121212' },
    { body: 'f', outfit: 'trabajo', shirt: '#fdd835', pants: '#263238', vest: true, helmet: true, skin: '#6b4430', hair: '#121212', hairStyle: 'recogido' },
  ];
  return (
    <>
      <Stroller a={[-55, -60]} b={[-55, -84]} look={looks[0]} speed={0.9} t0={3} />
      <Stroller a={[-88, -64]} b={[-88, -120]} look={looks[1]} speed={0.8} t0={9} />
      <Stroller a={[-46, -84]} b={[-30, -84]} look={looks[2]} speed={0.7} t0={1} />
    </>
  );
}

function Walkers({ n }: { n: number }) {
  const routes = useMemo(() => {
    const r: { a: [number, number]; b: [number, number] }[] = [];
    const lanesM = [-93, -86, -82];
    for (let i = 0; i < n; i++) {
      const g = i % 4;
      if (g === 0 || g === 1) { const x = lanesM[i % 3]; r.push({ a: [x, -38 + (i * 13) % 30], b: [x, 118 - (i * 7) % 30] }); }
      else if (g === 2) { const z = i % 2 ? 11.5 : 18.5; r.push({ a: [-55, z], b: [56, z] }); }
      else { const x = [10, 20, 31][i % 3]; r.push({ a: [x, 46], b: [x, 116] }); }
    }
    return r;
  }, [n]);
  return <>{routes.map((r, i) => <Stroller key={i} a={r.a} b={r.b} look={BAQ_LOOKS[i % BAQ_LOOKS.length]} speed={0.8 + (i % 4) * 0.12} t0={i * 9.7} />)}</>;
}

// ---------------- puertas ----------------
function Doors({ insurers }: { insurers: ShopUnit[] }) {
  const goScene = useGame((s) => s.goScene);
  useInteractable({
    id: 'door-bodega', x: BODEGA_DOOR.x, z: BODEGA_DOOR.z, r: 2.6, label: 'Entrar a la bodega de Terminal Caribe Logística', kind: 'door', mapColor: '#0b5394',
    action: () => { sfx('door'); void goScene('bodega'); },
  }, []);
  useInteractable({
    id: 'door-baq-mall', x: BAQ_MALL_DOOR.x, z: BAQ_MALL_DOOR.z, r: 3, label: 'Entrar al C.C. Brisas del Caribe', kind: 'door', mapColor: '#00838f',
    action: () => { sfx('door'); useGame.setState({ exitTo: { scene: 'barranquilla', x: BAQ_MALL_DOOR.x, z: BAQ_MALL_DOOR.z + 2.2, yaw: 0 } }); useGame.getState().visitStop('centrocomercial'); void goScene('centrocomercial'); },
  }, []);
  return (
    <>
      <Marker x={BODEGA_DOOR.x} z={BODEGA_DOOR.z} y={4} symbol="►" color="#0b5394" range={18} />
      <Marker x={BAQ_MALL_DOOR.x} z={BAQ_MALL_DOOR.z} y={5} symbol="►" color="#00838f" range={22} />
      {insurers.map((u) => <InsurerDoor key={u.insurer} u={u} />)}
    </>
  );
}
function InsurerDoor({ u }: { u: ShopUnit }) {
  const goScene = useGame((s) => s.goScene);
  const ins = INSURER_BY_ID[u.insurer!];
  const door = shopDoor(u);
  useInteractable({
    id: 'door-baq-ins-' + ins.id, x: door.x, z: door.z, r: 2.4, label: `Entrar a ${ins.name}`, kind: 'door', mapColor: ins.color,
    action: () => {
      sfx('door');
      useGame.setState({ insurerId: ins.id, exitTo: { scene: 'barranquilla', x: door.x + Math.sin(u.yaw) * 1.2, z: door.z + Math.cos(u.yaw) * 1.2, yaw: u.yaw } });
      useGame.getState().visitStop('aseguradora');
      void goScene('aseguradora');
    },
  }, []);
  return null;
}

/** Punto de transporte al aeropuerto (viaje entre ciudades). */
function TravelPoint() {
  const openPanel = useGame((s) => s.openPanel);
  const x = BAQ_ARRIVAL.x + 5, z = BAQ_ARRIVAL.z + 6;
  useInteractable({ id: 'baq-viaje', x, z, r: 2.6, label: 'Punto de viajes (aeropuerto)', kind: 'station', mapColor: '#1e88e5', action: () => openPanel('viaje') }, []);
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 1.3, 0]} s={[0.9, 2.6, 0.3]} m={MAT.std('#1e88e5', 0.5)} />
      <Label text="✈ VIAJES" p={[0, 2.2, 0.17]} w={0.8} h={0.3} bg="#1e88e5" fg="#ffffff" />
      <Label text="Aeropuerto" p={[0, 1.8, 0.17]} w={0.8} h={0.22} bg="#1e88e5" fg="#e3f2fd" />
      <Marker x={0} z={0} y={3.2} symbol="✈" color="#1e88e5" range={20} />
    </group>
  );
}

/** Con el aguacero, el arroyo bloquea el paso (y saca al jugador si quedó dentro). */
function RainController({ base }: { base: Rect[] }) {
  const wet = useRef(false);
  const warnT = useRef(0);
  useFrame((_, dt) => {
    const on = useGame.getState().baqRain > performance.now();
    if (on !== wet.current) {
      wet.current = on;
      setColliders(on ? [...base, ...ARROYO_WET] : base);
      if (on) {
        const p = world.player;
        if (ARROYO_WET.some((r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1)) { p.x = 33.5; p.z = -14; }
      } else useGame.getState().toast('Escampó: el arroyo bajó. Ya se puede cruzar con precaución.', 'ok');
    }
    if (on) {
      warnT.current -= dt;
      const p = world.player;
      const near = ARROYO_WET.some((r) => p.x > r.x0 - 1.5 && p.x < r.x1 + 1.5 && p.z > r.z0 - 1.5 && p.z < r.z1 + 1.5);
      if (near && warnT.current <= 0) { warnT.current = 6; useGame.getState().toast('¡No cruces! El arroyo puede arrastrar personas y carros.', 'warn'); }
    }
  });
  return null;
}

