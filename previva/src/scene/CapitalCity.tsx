// Escena genérica de capital: se arma con los datos de cada ciudad (sitios emblemáticos, entorno de río, mar,
// montaña, volcán, selva o sabana, clima, personas, comercio, aseguradoras y centro comercial).
// Trazado: plaza principal con la catedral al norte, cuatro vías perimetrales que cruzan la ciudad,
// cuadrantes para los sitios emblemáticos, mercado al sur y centro comercial al sureste.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { feria } from '../game/content/feria';
import { Label, GEO } from './kit';
const SPHERE = GEO.sphere;
import { MAT, Plant } from './furniture';
import { pbr } from './textures';
import { StaticBatch } from './batch';
import { Lights, Npc, useInteractable, Marker, ClickGround, RouteMarker } from './common';
import { OutdoorEnvironment } from './environment';
import { Shop, shopDoor, shopRects, type ShopUnit, GlassTower, type TowerDef } from './cityLife';
import type { HumanLook } from './Human';
import { Vehicle, type VehicleKind } from './vehicles';
import { B, C, Slab, River, Palm, MarketStall, LowBlock, Stroller, LaneCar, Rain, type Lane } from './baqParts';
import {
  Cathedral, Statue, Fountain, ClockTower, ChristHill, CrossesHill, HillChurch, Volcano, Mountains, Jungle, Moriches, Badlands,
  RockDomes, RockArch, Waterfall, Islet, Metrocable, MetroViaduct, CityWall, Fortress, StoneBridge, IntlBridge, FarBridge, Pier,
  Boats, Stilts, BeachTowers, Sculpture, Cat, RoundSculptures, ColonialRow, Building, Park, Coffee, Artisans, Carnival, Stage, Sign,
} from './landmarks';
import { setColliders, world } from '../game/world';
import { useGame } from '../game/store';
import { sfx } from '../game/audio';
import { INSURER_BY_ID } from '../game/content/insurers';
import type { Rect } from '../game/layout';
import { CAPITAL_BY_ID, type CityDef, type Landmark, type Region, type CityNpc } from '../game/content/capitals';

export const CAP = {
  bounds: { x0: -118, x1: 118, z0: -118, z1: 118 },
  riverEdge: -112,
  seaEdge: 112,
  slots: { NW: [-74, -74], NE: [74, -74], SW: [-74, 74] } as Record<string, [number, number]>,
  mall: { x: 76, z: 76, w: 44, d: 24 },
  market: { x0: -20, x1: 20, z0: 48, z1: 100 },
  npc: { guia: [7, 13, Math.PI], trabajo: [-36, -36, Math.PI / 4], hogar: [0, 56, 0] } as Record<string, [number, number, number]>,
};
export const capitalMallDoor = () => ({ x: CAP.mall.x, z: CAP.mall.z - CAP.mall.d / 2 - 1.4 });
export const mallNameOf = (c: CityDef) => `Centro Comercial Mirador de ${c.name}`;

// ---------------- personas según la región ----------------
const SKIN: Record<Region, string[]> = {
  andino: ['#e0b08a', '#c68e6a', '#a86f4c', '#f1c9a5', '#d9a77f'],
  andinoFrio: ['#e0b08a', '#c68e6a', '#d9a77f', '#f1c9a5', '#a86f4c'],
  paisa: ['#f1c9a5', '#e0b08a', '#d9a77f', '#c68e6a', '#a86f4c'],
  caribe: ['#8d5a3b', '#6b4430', '#a86f4c', '#5c3b25', '#c68e6a'],
  pacifico: ['#4a2f1f', '#5c3b25', '#6b4430', '#4a2f1f', '#8d5a3b'],
  llanos: ['#c68e6a', '#a86f4c', '#d9a77f', '#8d5a3b', '#e0b08a'],
  amazonia: ['#a86f4c', '#8d5a3b', '#c68e6a', '#6b4430', '#a86f4c'],
  insular: ['#4a2f1f', '#5c3b25', '#6b4430', '#8d5a3b', '#c68e6a'],
};
const SHIRTS_WARM = ['#ffffff', '#ff7043', '#fdd835', '#00bcd4', '#43a047', '#e040fb', '#1e88e5', '#f44336'];
const SHIRTS_COLD = ['#5d4037', '#37474f', '#455a64', '#6d4c41', '#1a237e', '#4e342e', '#263238', '#7b1fa2'];
export function regionLooks(region: Region): HumanLook[] {
  const cold = region === 'andinoFrio';
  const skins = SKIN[region];
  const hats: (HumanLook['hat'] | undefined)[] = region === 'caribe' ? ['vueltiao', undefined, 'gorra', undefined]
    : region === 'paisa' ? ['aguadeno', undefined, undefined, 'gorra'] : region === 'llanos' ? ['llanero', undefined, 'llanero', 'gorra']
      : ['gorra', undefined, undefined, undefined];
  return Array.from({ length: 12 }, (_, i) => {
    const f = i % 2 === 1;
    const shirt = (cold ? SHIRTS_COLD : SHIRTS_WARM)[i % 8];
    return {
      body: f ? 'f' : 'm', skin: skins[i % skins.length], hair: ['#121212', '#2b1d14', '#3b2a1f', '#121212'][i % 4],
      hairStyle: f ? (['largo', 'recogido', 'rizado', 'largo'] as const)[i % 4] : (['corto', 'rapado', 'rizado', 'corto'] as const)[i % 4],
      outfit: cold && i % 3 === 0 ? 'asesor' : 'casual', jacket: cold ? ['#6d4c41', '#455a64', '#8d6e63'][i % 3] : undefined,
      shirt, pants: cold ? '#263238' : ['#d7ccc8', '#37474f', '#1a237e', '#ffffff', '#5d4037'][i % 5],
      hat: f ? undefined : hats[i % hats.length], beard: !f && i % 5 === 0,
    } as HumanLook;
  });
}
function npcLook(n: CityNpc, region: Region, i: number): HumanLook {
  const base = regionLooks(region)[(i * 3 + (n.body === 'f' ? 1 : 0)) % 12];
  const shirt = n.outfit === 'bata' || n.outfit === 'chef' ? '#ffffff' : n.outfit === 'trabajo' ? '#ff6f00' : base.shirt;
  return { ...base, body: n.body, outfit: n.outfit ?? (base.outfit as HumanLook['outfit']), shirt, hat: n.hat, vest: n.outfit === 'trabajo', badge: n.stop === 'guia',
    hairStyle: n.body === 'f' ? 'recogido' : base.hairStyle === 'largo' || base.hairStyle === 'recogido' ? 'corto' : base.hairStyle };
}

// ---------------- trazado ----------------
interface Built { units: ShopUnit[]; insurers: ShopUnit[]; fillers: { x: number; z: number; w: number; d: number; h: number }[]; towers: TowerDef[] }
function buildLayout(c: CityDef): Built {
  const units: ShopUnit[] = [];
  let k = 0;
  const add = (x: number, z: number, yaw: number) => {
    const name = c.shops[k % c.shops.length];
    const bgs = ['#0d47a1', '#ad1457', '#4e342e', '#00897b', '#8d5524', '#c62828', '#283593', '#2e7d32'];
    units.push({ x, z, yaw, w: 6.6, shop: k, floors: 1 + (k % 2), wall: c.walls[k % c.walls.length], plaster: c.region !== 'paisa' || k % 2 === 1, label: { name, bg: bgs[k % bgs.length], awning: '#ffe0b2' } });
    k++;
  };
  for (const z of [-17, -10.2, -3.4, 3.4, 10.2, 17]) add(-35.4, z, Math.PI / 2); // costado occidental de la plaza
  for (const x of [-17, -10.2, -3.4, 3.4, 10.2, 17]) add(x, 35.4, Math.PI); // costado sur
  const insurers: ShopUnit[] = ['ceiba', 'arrayan', 'frailejon', 'guadua', 'orquidea', 'cordillera'].map((id, i) => ({ x: 35.4, z: -17 + i * 6.8, yaw: -Math.PI / 2, w: 6.6, shop: 200 + i, floors: 2, wall: '#f4f1ea', insurer: id }));
  const used = new Set(c.landmarks.map((l) => l.slot));
  const fillers: Built['fillers'] = [
    { x: 60, z: 0, w: 22, d: 30, h: 10 }, { x: 96, z: 0, w: 24, d: 30, h: 13 },
    { x: 0, z: -84, w: 34, d: 18, h: 9 }, { x: 0, z: -108, w: 34, d: 12, h: 12 },
    { x: -46, z: 48, w: 14, d: 14, h: 8 }, { x: 46, z: 48, w: 14, d: 14, h: 9 },
    { x: -46, z: -46, w: 12, d: 12, h: 9 }, { x: 46, z: -46, w: 12, d: 12, h: 11 },
  ];
  if (!c.env.river) fillers.push({ x: -60, z: 0, w: 22, d: 30, h: 9 }, { x: -96, z: 0, w: 24, d: 30, h: 8 });
  else fillers.push({ x: -62, z: 0, w: 20, d: 30, h: 9 });
  for (const s of ['NW', 'NE', 'SW'] as const) if (!used.has(s)) {
    const [sx, sz] = CAP.slots[s];
    fillers.push({ x: sx - 12, z: sz - 12, w: 16, d: 16, h: 10 }, { x: sx + 12, z: sz + 12, w: 16, d: 16, h: 8 });
  }
  const towers: TowerDef[] = Array.from({ length: c.towers ?? 0 }, (_, i) => ({ x: 70 + (i % 3) * 20 - (i > 2 ? 160 : 0) * (c.env.river ? 0 : 1), z: -150 - Math.floor(i / 3) * 22, w: 14, d: 14, h: 50 + (i % 4) * 14, seed: i }));
  return { units, insurers, fillers, towers };
}

const LANES: Lane[] = [
  { a: [-116, -28], b: [116, -28] }, { a: [116, -24], b: [-116, -24] },
  { a: [-116, 24], b: [116, 24] }, { a: [116, 28], b: [-116, 28] },
  { a: [-28, 116], b: [-28, -116] }, { a: [-24, -116], b: [-24, 116] },
  { a: [24, 116], b: [24, -116] }, { a: [28, -116], b: [28, 116] },
];
const CAR_COLORS = ['#eceff1', '#c62828', '#1e3a5f', '#212121', '#90a4ae', '#2e7d32', '#ef6c00', '#fdd835'];

// ---------------- sitios emblemáticos ----------------
function slotPos(l: Landmark, idx: number): [number, number] {
  if (l.slot === 'plaza') return [0, 0];
  if (l.slot === 'north') return [0, -50];
  if (l.slot === 'far') return [0, -380];
  if (l.slot === 'farW') return [-300, -260];
  if (l.slot === 'farE') return [300, -260];
  if (l.slot === 'river') return [CAP.riverEdge, -60 + idx * 34];
  if (l.slot === 'sea') return [-70 + idx * 70, CAP.seaEdge];
  return CAP.slots[l.slot];
}
function LandmarkView({ l, c, idx }: { l: Landmark; c: CityDef; idx: number }) {
  const [x, z] = slotPos(l, idx);
  switch (l.kind) {
    case 'cathedral':
      if (l.slot === 'river') return <Cathedral x={CAP.riverEdge + 20} z={-40} yaw={-Math.PI / 2} style={l.style} color={l.color} label={l.label} />;
      return <Cathedral x={x} z={l.slot === 'north' ? -50 : z} yaw={0} style={l.style} color={l.color} label={l.label} />;
    case 'statue': return <Statue x={x} z={z} label={l.label} color={l.color} />;
    case 'equestrian': return <Statue x={x} z={z} label={l.label} equestrian />;
    case 'fountain': return <Fountain x={x} z={z} label={l.label} />;
    case 'clockTower': return <ClockTower x={x} z={z} label={l.label} />;
    case 'christHill': return <ChristHill x={x} z={z} />;
    case 'crossesHill': return <CrossesHill x={x} z={z} />;
    case 'hillChurch': return <HillChurch x={x} z={z} />;
    case 'volcano': return <Volcano x={-190} z={-270} snow={l.style === 'snow' || c.env.volcano?.snow} smoke={c.env.volcano?.smoke} />;
    case 'metrocable': return <Metrocable x={x - 20} z={z + 10} />;
    case 'metroViaduct': return <MetroViaduct x={x} z={z} />;
    case 'wall': return <CityWall x={x} z={z} />;
    case 'fortress': return <Fortress x={x} z={z} />;
    case 'cat': return <Cat x={x} z={z} label={l.label} />;
    case 'cableBridge': return <FarBridge x={x} z={z} />;
    case 'stoneBridge': return <StoneBridge x={x} z={z} label={l.label} />;
    case 'intlBridge': return <IntlBridge edge={CAP.riverEdge} z={40} label={l.label} />;
    case 'pier': return <Pier x={l.label.includes('Muelle') || l.label.includes('Camellón') ? -30 : x} z={CAP.seaEdge - 2} label={l.label} />;
    case 'boats': return <Boats edge={CAP.riverEdge} z={20} label={l.label} />;
    case 'stilts': return <Stilts x={c.env.river ? CAP.riverEdge + 4 : x} z={c.env.river ? 70 : z} label={l.label} water={!c.env.river} />;
    case 'rockDomes': return <RockDomes x={x} z={z} />;
    case 'rockArch': return <RockArch x={x} z={z} />;
    case 'sculpture':
      if (l.slot === 'river') return <Sculpture x={CAP.riverEdge - 10} z={-10} label={l.label} style={l.style} color={l.color} big />;
      return <Sculpture x={x} z={z} label={l.label} style={l.style} color={l.color} big={l.slot !== 'plaza'} />;
    case 'coffee': return <Coffee x={x} z={z} label={l.label} />;
    case 'badlands': return <Badlands x={x} z={z} />;
    case 'beachTowers': return <BeachTowers x={150} z={CAP.seaEdge + 8} />;
    case 'colonialRow': return <ColonialRow x={x} z={z} white={l.style === 'white'} label={l.label} />;
    case 'building': return <Building x={x} z={z} label={l.label} color={l.color} style={l.style} />;
    case 'park': return <Park x={x} z={z} label={l.label} palms={c.region === 'caribe' || c.region === 'llanos' || c.region === 'insular' || c.region === 'pacifico'} />;
    case 'moriches': return <Moriches x={0} z={-220} />;
    case 'roundSculptures': return <RoundSculptures x={x} z={z} label={l.label} />;
    case 'waterfall': return <Waterfall x={x} z={z} />;
    case 'islet': return <Islet x={60} z={230} />;
    case 'artisans': return <Artisans x={x} z={z} label={l.label} />;
    case 'carnival': return <Carnival x={x} z={z} label={l.label} color={l.color} />;
    case 'stage': return <Stage x={x} z={z} label={l.label} />;
    default: return null;
  }
}
/** Letreros en el borde de la ciudad que señalan los sitios lejanos (cerros, volcanes, puentes). */
function FarSigns({ c }: { c: CityDef }) {
  const far = c.landmarks.filter((l) => l.slot === 'far' || l.slot === 'farW' || l.slot === 'farE');
  return <>{far.map((l) => {
    const p = l.slot === 'far' ? [0, -114] : l.slot === 'farW' ? [-106, -110] : [106, -110];
    return <Sign key={l.label} x={p[0]} z={p[1]} text={`Mirador: ${l.label}`} color="#0277bd" />;
  })}</>;
}
function landmarkCols(c: CityDef): Rect[] {
  const out: Rect[] = [];
  const box = (x: number, z: number, w: number, d: number) => out.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  c.landmarks.forEach((l, i) => {
    const [x, z] = slotPos(l, i);
    switch (l.kind) {
      case 'cathedral': if (l.slot === 'river') box(CAP.riverEdge + 20, -40, 30, 22); else box(x, l.slot === 'north' ? -50 : z, 22, 30); break;
      case 'statue': case 'equestrian': case 'fountain': case 'sculpture': if (l.slot === 'river') break; box(x, z, l.slot === 'plaza' ? 9 : 8, l.slot === 'plaza' ? 9 : 8); break;
      case 'clockTower': box(x, z, 9, 7.4); break;
      case 'roundSculptures': [[-8, -6], [8, -6], [-8, 7], [8, 7], [0, 10]].forEach(([dx, dz]) => box(x + dx, z + dz, 3.2, 3.2)); break;
      case 'cat': box(x, z, 5.2, 5.2); break;
      case 'metroViaduct': for (let k = 0; k < 6; k++) box(x - 45 + k * 18, z, 2, 2); break;
      case 'metrocable': box(x - 20, z + 10, 13, 13); break;
      case 'wall': box(x, z, 72, 10); break;
      case 'colonialRow': box(x, z, 43, 10); break;
      case 'building': box(x, z, 31, 18); break;
      case 'carnival': box(x, z, 13, 8); break;
      case 'stage': box(x, z, 15, 9); break;
      case 'artisans': box(x, z, 26, 4); break;
      case 'coffee': box(x + 16, z + 14, 10, 8); break;
      case 'stilts': if (!c.env.river) box(x, z - 1, 40, 22); break;
      default: break;
    }
  });
  return out;
}

// ---------------- escena ----------------
export default function CapitalCity() {
  const cityId = useGame((s) => s.cityId);
  const c = CAPITAL_BY_ID[cityId] ?? CAPITAL_BY_ID.cali;
  return <CityView key={c.id} c={c} />;
}

function CityView({ c }: { c: CityDef }) {
  const quality = useGame((s) => s.settings.quality);
  const occ = useRef<THREE.Group>(null!);
  const L = useMemo(() => buildLayout(c), [c]);
  const looks = useMemo(() => regionLooks(c.region), [c.region]);
  const warm = c.temp >= 24;
  const palms = useMemo(() => {
    if (!warm) return [] as [number, number][];
    const out: [number, number][] = [];
    for (const s of [-1, 1]) for (let k = -2; k <= 2; k++) { out.push([s * 18, k * 8]); out.push([k * 8, s * 18]); }
    return out.filter(([x, z]) => Math.abs(x) > 6 || Math.abs(z) > 6);
  }, [warm]);
  world.vehicles = [];
  world.groundY = () => 0;

  const cols = useMemo(() => {
    const r: Rect[] = [];
    const box = (x: number, z: number, w: number, d: number) => r.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    shopRects(L.units).forEach((q) => r.push(q));
    shopRects(L.insurers).forEach((q) => r.push(q));
    L.fillers.forEach((f) => box(f.x, f.z, f.w, f.d));
    palms.forEach(([x, z]) => box(x, z, 0.7, 0.7));
    box(12,6,6,2.64);
    box(CAP.mall.x, CAP.mall.z, CAP.mall.w, CAP.mall.d);
    for (let x = CAP.market.x0 + 4; x <= CAP.market.x1 - 4; x += 8) for (let z = CAP.market.z0 + 8; z <= CAP.market.z1 - 4; z += 9) if (!(Math.abs(x) < 3 && z < CAP.market.z0 + 9)) box(x, z, 3.2, 1.8);
    landmarkCols(c).forEach((q) => r.push(q));
    if (!c.landmarks.some((l) => l.slot === 'plaza')) box(0, 0, 9, 9);
    return r;
  }, [L, palms, c]);

  useEffect(() => {
    setColliders(cols);
    const sea = !!c.env.sea, river = !!c.env.river;
    world.bounds = { x0: river ? CAP.riverEdge + 2 : CAP.bounds.x0, x1: CAP.bounds.x1, z0: CAP.bounds.z0, z1: sea ? CAP.seaEdge - 4 : CAP.bounds.z1 };
    world.occluders = occ.current ? [occ.current] : [];
    useGame.getState().markCityVisited(c.id);
    useGame.getState().showHelp(`¡Bienvenido a ${c.name} (${c.dept})! Sigue la guía amarilla hasta las personas marcadas con ! para conocer la ciudad y sus riesgos. Mapa: M.`);
    // aguaceros periódicos en las ciudades lluviosas
    let t: number | undefined;
    if (c.env.rainy) {
      const rain = () => { useGame.setState({ baqRain: performance.now() + 35000 }); };
      rain();
      t = window.setInterval(rain, 80000);
    }
    return () => { setColliders([]); world.occluders = []; world.vehicles = []; if (t) window.clearInterval(t); useGame.setState({ baqRain: 0 }); };
  }, [cols, c]);

  const nWalk = quality === 'baja' ? 8 : quality === 'media' ? 14 : 22;
  const nCars = quality === 'baja' ? 1 : 2;
  const ground = c.region === 'caribe' || c.region === 'insular' ? '#cfc497' : c.region === 'llanos' ? '#a9a86a' : c.region === 'amazonia' || c.region === 'pacifico' ? '#6f9152' : '#86a463';
  const asphalt = pbr('asphalt', [4, 40]);
  const pavers = pbr('pavers', [12, 12], { tint: '#ece2cf' });
  const seaMat = useMemo(() => new THREE.MeshStandardMaterial({ color: c.region === 'insular' ? '#1fb5c9' : '#2a8fb0', roughness: 0.25, metalness: 0, envMapIntensity: 0.6 }), [c.region]);

  return (
    <>
      <StaticBatch>
        <OutdoorEnvironment />
        <Lights />
        <Slab x0={c.env.river ? CAP.riverEdge : -700} x1={700} z0={-700} z1={c.env.sea ? CAP.seaEdge - 14 : 700} y={-0.02} m={pbr('grass', [120, 120], { tint: ground })} />
        <Slab x0={-118} x1={118} z0={-118} z1={c.env.sea ? CAP.seaEdge - 14 : 118} y={0.01} m={pbr('concrete', [24, 24], { tint: '#d9d2c3' })} />
        {/* vías perimetrales que cruzan la ciudad */}
        <Slab x0={-118} x1={118} z0={-30} z1={-22} y={0.03} m={asphalt} />
        <Slab x0={-118} x1={118} z0={22} z1={30} y={0.031} m={asphalt} />
        <Slab x0={-30} x1={-22} z0={-118} z1={118} y={0.032} m={asphalt} />
        <Slab x0={22} x1={30} z0={-118} z1={118} y={0.033} m={asphalt} />
        {/* plaza principal */}
        <Slab x0={-22} x1={22} z0={-22} z1={22} y={0.05} m={pavers} />
        <PlazaEdges city={c.id} />
        {palms.map(([x, z], i) => <Palm key={i} x={x} z={z} seed={i} h={7 + (i % 3)} />)}
        {!warm && [[-15, -15], [15, -15], [-15, 15], [15, 15]].map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <C p={[0, 2, 0]} s={[0.5, 4, 0.5]} m={MAT.std('#6d4c41', 0.9)} />
            <mesh geometry={SPHERE} material={MAT.std('#4f7d36', 0.9)} position={[0, 5.6, 0]} scale={[5, 4.6, 5]} castShadow />
          </group>
        ))}
        {[[-20, 0], [20, 0], [0, 20]].map(([x, z], i) => <Plant key={i} p={[x, 0, z]} size={1.2} pot="#8d6e63" />)}
        {!c.landmarks.some((l) => l.slot === 'plaza') && <Fountain x={0} z={0} label={`Plaza principal de ${c.name}`} />}
        {/* entorno */}
        {c.env.river && <River edge={CAP.riverEdge} />}
        {c.env.river && <Slab x0={CAP.riverEdge} x1={CAP.riverEdge + 10} z0={-118} z1={118} y={0.04} m={pavers} />}
        {c.env.river && <Label text={c.env.river.toUpperCase()} p={[CAP.riverEdge + 2, 1.4, 100]} w={8} h={0.9} bg="#0277bd" fg="#ffffff" r={[0, Math.PI / 2, 0]} />}
        {c.env.sea && (
          <>
            <Slab x0={-700} x1={700} z0={CAP.seaEdge - 14} z1={CAP.seaEdge} y={0.02} m={pbr('dirt', [60, 4], { tint: '#efe2b8' })} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, CAP.seaEdge + 330]} material={seaMat}><planeGeometry args={[1400, 660]} /></mesh>
            {Array.from({ length: 12 }, (_, i) => <Palm key={'sp' + i} x={-110 + i * 20} z={CAP.seaEdge - 8} seed={i + 3} h={9} />)}
            <Label text={(c.env.sea ?? '').toUpperCase()} p={[60, 1.6, CAP.seaEdge - 3]} w={9} h={0.9} bg="#0277bd" fg="#ffffff" />
          </>
        )}
        {c.env.mountains && <Mountains kind={c.env.mountains} gapW={!!c.env.river} gapS={!!c.env.sea} />}
        {c.env.jungle && <Jungle skipWest={!!c.env.river} skipSouth={!!c.env.sea} />}
        {c.env.savanna && !c.landmarks.some((l) => l.kind === 'moriches') && <Moriches x={0} z={-220} />}

        <group ref={occ}>
          {L.units.map((u, i) => <Shop key={i} u={u} />)}
          {L.insurers.map((u, i) => <Shop key={'i' + i} u={u} />)}
          {L.fillers.map((f, i) => <LowBlock key={i} {...f} color={c.walls[(i * 3) % c.walls.length]} seed={i} />)}
          {L.towers.map((t, i) => <GlassTower key={i} t={t} />)}
          <CapitalMall c={c} />
        </group>
        {c.landmarks.map((l, i) => <LandmarkView key={i} l={l} c={c} idx={i} />)}
        <FarSigns c={c} />
        {/* mercado */}
        <Slab x0={CAP.market.x0} x1={CAP.market.x1} z0={CAP.market.z0} z1={CAP.market.z1} y={0.04} m={pbr('concrete', [8, 8], { tint: '#c9c0ae' })} />
        {Array.from({ length: 5 }, (_, xi) => Array.from({ length: 5 }, (_, zi) => {
          const x = CAP.market.x0 + 4 + xi * 8, z = CAP.market.z0 + 8 + zi * 9;
          if (Math.abs(x) < 3 && zi === 0) return null;
          return <MarketStall key={xi + '-' + zi} x={x} z={z} seed={xi * 5 + zi + c.id.length} umbrella={(xi + zi) % 3 === 0} />;
        }))}
        <Sign x={CAP.market.x1 + 3} z={CAP.market.z0 + 2} text={`Plaza de mercado de ${c.name}`} color="#2e7d32" />
      </StaticBatch>

      {c.npcs.map((n, i) => <CityPerson key={n.stop} c={c} n={n} i={i} />)}
      <Doors c={c} insurers={L.insurers} />
      <TravelPoint />
      {LANES.map((lane, li) => Array.from({ length: nCars }, (_, k) => {
        const idx = li * 3 + k;
        const kinds: VehicleKind[] = ['taxi', 'sedan', 'hatch', 'suv', 'pickup', 'bus'];
        const kind = kinds[(idx + c.id.length) % kinds.length];
        return <LaneCar key={idx} idx={idx} lane={lane} kind={kind} color={kind === 'taxi' ? '#fdd835' : kind === 'bus' ? '#2e7d32' : CAR_COLORS[idx % CAR_COLORS.length]} t0={(232 / nCars) * k + li * 17} speed={kind === 'bus' ? 6 : 7 + (idx % 3)} />;
      }))}
      {Array.from({ length: nWalk }, (_, i) => {
        const g = i % 3;
        const a: [number, number] = g === 0 ? [-20, -19 + (i % 4) * 12] : g === 1 ? [-19 + (i % 4) * 12, -20] : [-16 + (i % 5) * 8, 50];
        const b: [number, number] = g === 0 ? [20, -19 + (i % 4) * 12] : g === 1 ? [-19 + (i % 4) * 12, 20] : [-16 + (i % 5) * 8, 98];
        return <Stroller key={i} a={a} b={b} look={looks[i % looks.length]} speed={0.8 + (i % 4) * 0.12} t0={i * 7.3} />;
      })}
      <Rain />
      <ClickGround w={240} d={240} onPick={(x, z) => (world.route = [[x, z]])} />
      <RouteMarker />
    </>
  );
}

function CapitalMall({ c }: { c: CityDef }) {
  const { x, z, w, d } = CAP.mall;
  const h = 14;
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI, 0]}>
      <B p={[0, h / 2, 0]} s={[w, h, d]} m={pbr('concrete', [w / 4, h / 4], { tint: '#f1ece2' })} />
      <B p={[0, 7.5, d / 2 + 0.05]} s={[w - 8, 12, 0.1]} m={MAT.glass('#86c5d8', 0.55)} shadow={false} />
      <B p={[0, 7, d / 2 - 1.2]} s={[w - 10, 11, 0.2]} m={MAT.emissive('#fff1d6', 0.35)} shadow={false} />
      <B p={[0, 4.2, d / 2 + 3]} s={[14, 0.35, 6]} m={MAT.std('#f4f4f2', 0.5)} />
      {[-6, 6].map((sx) => <C key={sx} p={[sx, 2.1, d / 2 + 5.6]} s={[0.3, 4.2, 0.3]} m={MAT.std('#2a2d31', 0.4, 0.6)} />)}
      <B p={[0, h - 1.6, d / 2 + 0.4]} s={[w - 6, 2.2, 0.4]} m={MAT.std('#00695c', 0.4)} />
      <Label text={mallNameOf(c).toUpperCase()} p={[0, h - 1.6, d / 2 + 0.65]} w={w - 7} h={1.6} bg="#00695c" fg="#ffffff" />
      {Array.from({ length: 6 }, (_, i) => <group key={i} position={[-14 + i * 5.6, 0, d / 2 + 12]}><Vehicle kind={(['sedan', 'suv', 'taxi', 'hatch'] as VehicleKind[])[i % 4]} color={CAR_COLORS[i]} /></group>)}
    </group>
  );
}

function CityPerson({ c, n, i }: { c: CityDef; n: CityNpc; i: number }) {
  const say = useGame((s) => s.say);
  const done = useGame((s) => !!s.cityStops?.[`${c.id}:${n.stop}`]);
  const [x, z, face] = CAP.npc[n.stop];
  const look = useMemo(() => npcLook(n, c.region, i), [n, c.region, i]);
  return (
    <Npc id={`npc-cap-${n.stop}`} x={x} z={z} face={face} name={n.name} role={n.role} shirt={look.shirt ?? '#fff'} look={look} idleAction={n.stop === 'hogar' ? 'work' : 'none'}
      onTalk={() => say({ speaker: n.name, role: n.role, lines: n.lines, onDone: () => useGame.getState().visitCityStop(c.id, n.stop) })}
      marker={done ? { symbol: '✓', color: '#2e7d32' } : { symbol: '!', color: '#f2b705' }} />
  );
}

function Doors({ c, insurers }: { c: CityDef; insurers: ShopUnit[] }) {
  const goScene = useGame((s) => s.goScene);
  const door = capitalMallDoor();
  useInteractable({
    id: 'door-cap-mall', x: door.x, z: door.z, r: 3, label: `Entrar al ${mallNameOf(c)}`, kind: 'door', mapColor: '#00695c',
    action: () => { sfx('door'); useGame.setState({ exitTo: { scene: 'capital', x: door.x, z: door.z - 2.2, yaw: Math.PI, mall: `Mirador de ${c.name}` } }); useGame.getState().visitCityStop(c.id, 'centrocomercial'); void goScene('centrocomercial'); },
  }, [c.id]);
  return (
    <>
      <Marker x={door.x} z={door.z} y={5} symbol="►" color="#00695c" range={24} />
      {insurers.map((u) => <InsurerDoor key={u.insurer} u={u} c={c} />)}
    </>
  );
}
function InsurerDoor({ u, c }: { u: ShopUnit; c: CityDef }) {
  const goScene = useGame((s) => s.goScene);
  const ins = INSURER_BY_ID[u.insurer!];
  const door = shopDoor(u);
  useInteractable({
    id: 'door-cap-ins-' + ins.id, x: door.x, z: door.z, r: 2.4, label: `Entrar a ${ins.name}`, kind: 'door', mapColor: ins.color,
    action: () => {
      sfx('door');
      useGame.setState({ insurerId: ins.id, exitTo: { scene: 'capital', x: door.x + Math.sin(u.yaw) * 1.2, z: door.z + Math.cos(u.yaw) * 1.2, yaw: u.yaw } });
      useGame.getState().visitCityStop(c.id, 'aseguradora');
      void goScene('aseguradora');
    },
  }, [c.id]);
  return null;
}

/** Punto de viajes (aeropuerto o terminal) junto a la plaza. */
function TravelPoint() {
  const openPanel = useGame((s) => s.openPanel);
  const x = -12, z = 18;
  useInteractable({ id: 'cap-viaje', x, z, r: 2.6, label: 'Punto de viajes (elegir ciudad)', kind: 'station', mapColor: '#1e88e5', action: () => openPanel('viaje') }, []);
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 1.3, 0]} s={[0.9, 2.6, 0.3]} m={MAT.std('#1e88e5', 0.5)} />
      <Label text="✈ VIAJES" p={[0, 2.2, 0.17]} w={0.8} h={0.3} bg="#1e88e5" fg="#ffffff" />
      <Marker x={0} z={0} y={3.2} symbol="✈" color="#1e88e5" range={18} />
    </group>
  );
}

// La plaza usa la misma paleta del puesto local. Las piezas se agrupan en StaticBatch.
function PlazaEdges({ city }: { city: string }) {
  const { color, accent } = feria[city];
  const iron = MAT.std('#283936');
  const ivory = MAT.std('#f8ebce');
  const paint = MAT.std('#e7af43');
  const lanes = Array.from({ length: 37 }, (_, i) => (i - 18) * 5).filter(x => Math.abs(Math.abs(x) - 26) > 9);
  return <>{[0, 1, 2, 3].map(side => (
    <group key={side} rotation={[0, side * Math.PI / 2, 0]}>
      {lanes.map(x => <mesh key={x} geometry={GEO.box} material={paint} position={[x, .043, 26]} scale={[2.7, .009, .14]} />)}
      {[-18, 18].map(x => <group key={x} position={[x, .042, 26]}>
        {Array.from({ length: 10 }, (_, i) =>
          <mesh key={i} geometry={GEO.box} material={ivory} position={[0, 0, (i - 4.5) * .76]} scale={[3, .01, .43]} />)}
      </group>)}
      <mesh geometry={GEO.box} material={ivory} position={[0, .064, 21.8]} scale={[43.6, .046, .36]} />
      <mesh geometry={GEO.box} material={MAT.std(color)} position={[0, .061, 20.86]} scale={[41.72, .012, .86]} />
      {Array.from({ length: 23 }, (_, i) =>
        <mesh key={i} geometry={GEO.box} material={i % 2 ? ivory : MAT.std(accent)}
          position={[(i - 11) * 1.8, .071, 20.86]} rotation={[0, Math.PI / 4, 0]} scale={[.48, .01, .48]} />)}
      <group position={[19.9, .05, 19.9]}>
        <mesh geometry={GEO.cyl} material={iron} position={[0, .28, 0]} scale={[.38, .56, .38]} />
        <mesh geometry={GEO.cyl} material={iron} position={[0, 1.98, 0]} scale={[.13, 3.8, .13]} />
        <mesh geometry={GEO.box} material={iron} position={[0, 3.77, 0]} scale={[1.8, .1, .13]} />
        {[-.72, .72].map(x => <group key={x} position={[x, 3.5, 0]}>
          <mesh geometry={GEO.cyl} material={iron} position={[0, .15, 0]} scale={[.49, .12, .49]} />
          <mesh geometry={SPHERE} material={MAT.emissive('#ffdf98', 1.45)} scale={[.4, .43, .4]} />
        </group>)}
      </group>
    </group>
  ))}</>;
}
