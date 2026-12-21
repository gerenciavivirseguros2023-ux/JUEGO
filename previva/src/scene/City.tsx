import { StreetLights } from './StreetLights';
import { Benches } from './details';
// Ciudad abierta de PREVIVA: calles, andenes, alumbrado, semáforos, parques, edificios, tránsito y peatones.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { StaticBatch } from './batch';
import { Label, GEO } from './kit';
import { Lights, Marker, useInteractable, ClickGround, RouteMarker, Npc } from './common';
import { Human, type HumanHandle, type HumanLook } from './Human';
import { OutdoorEnvironment, useNight } from './environment';
import { pbr } from './textures';
import { MAT } from './furniture';
import { SectorFacade, HQExterior } from './buildings';
import { useCityKit, KitInstances, type CityKit, type Placement } from './cityKit';
import { SECTOR_META, doorSide, doorPosition, type SectorMeta } from '../game/content/sectors';
import { ROADS, ROAD_W, CITY_HALF, BUILDING, HQ_DOOR, fillerBuildings, treePositions } from '../game/cityData';
import { HillChurch } from './landmarks';
import { setColliders, world, registerInteractable, unregisterInteractable } from '../game/world';
import { useGame, isUnlocked, isStreetUnlocked } from '../game/store';
import { STREET_MISSIONS, STREET_META } from '../game/content/street';
import { managerTalk } from './Interior';
import { Prop, propCollider } from './props';
import type { SectorDef, SpotDef } from '../game/types';
import type { Rect } from '../game/layout';
import { BRAND } from '../game/brand';
import { CITY_TIPS } from '../game/content/dialogs';
import { sfx, setSirenLevel } from '../game/audio';
import { Vehicle, spinWheels, type VehicleKind } from './vehicles';
import { CityDrive, OFFICE_RECT, InsurerDoors } from './cityDrive';
import { RealTrees } from './realTrees';
import { AccidentScene, QuakeDirector } from './accidentScene';
import { ACCIDENT } from '../game/content/accident';
import { SchoolYard, schoolyardColliders, Metro, metroColliders, Vendors, vendorColliders, Recyclers, MallDoor } from './cityExtras';
import { ShopRows, shopUnits, shopRects, Mall, MALL, GlassTower, Crowd, type TowerDef } from './cityLife';
import { INTERSECTIONS, signalState } from '../game/driving';

const BLOCKS: [number, number][] = [-60, 0, 60].flatMap((x) => [-60, 0, 60].map((z) => [x, z] as [number, number]));
const KIT_BUILDINGS = ['building_A_withoutBase', 'building_B_withoutBase', 'building_C_withoutBase', 'building_D_withoutBase', 'building_E_withoutBase', 'building_F_withoutBase', 'building_G_withoutBase', 'building_H_withoutBase'];
const FILLER_SCALE = 7;
// manzanas con locales comerciales (no las industriales de la mina y la obra ni la del Centro)
const SHOP_BLOCKS: [number, number][] = [[-60, 0], [60, 0], [0, 60], [0, -60], [-60, 60], [60, 60]];
// torres de vidrio en los bordes este y oeste
const TOWERS: TowerDef[] = [-102, -68, -34, 0, 34, 68, 102].flatMap((z, i) => [
  { x: 113, z, w: 16, d: 18, h: 34 + ((i * 17) % 40), seed: i },
  { x: -113, z, w: 16, d: 18, h: 30 + ((i * 23) % 44), seed: i + 2 },
]).filter((t) => Math.abs(t.z) < 105);
const cityGround = (x: number, z: number) => (BLOCKS.some(([bx, bz]) => Math.abs(x - bx) < 25 && Math.abs(z - bz) < 25) ? 0.16 : 0);

/** Edificios de relleno del kit alrededor del anillo exterior y detrás de cada manzana. */
function useFillerPlacements() {
  return useMemo(() => {
    const out: (Placement & { name: string })[] = [];
    fillerBuildings().forEach((f, i) => {
      if (Math.abs(f.x - 30) < 16 && f.z > 100) return; // corredor de salida a la carretera
      if (f.z < -100 && f.x > -80 && f.x < 30) return; // centro comercial y parqueadero
      if (Math.abs(f.x) > 100 && Math.abs(f.z) < 110) return; // torres de vidrio
      // mirar hacia el centro de la ciudad
      const rot = Math.abs(f.x) > Math.abs(f.z) ? (f.x > 0 ? -Math.PI / 2 : Math.PI / 2) : (f.z > 0 ? Math.PI : 0);
      out.push({ x: f.x, z: f.z, rot, s: FILLER_SCALE, name: KIT_BUILDINGS[i % KIT_BUILDINGS.length] });
    });
    SECTOR_META.forEach((m, i) => {
      if (m.id === 'mina' || m.id === 'construccion') return;
      const s = doorSide(m);
      for (const ox of [-13, 13]) out.push({ x: m.block[0] + ox, z: m.block[1] - s * 17, rot: s > 0 ? Math.PI : 0, s: 5, name: KIT_BUILDINGS[(i * 3 + (ox > 0 ? 1 : 0)) % KIT_BUILDINGS.length] });
    });
    return out;
  }, []);
}

export default function City() {
  const quality = useGame((s) => s.settings.quality);
  const kit = useCityKit();
  const allFillers = useFillerPlacements();
  const fillers = useMemo(() => (quality === 'baja' ? allFillers.filter((f) => f.s !== 5) : allFillers), [allFillers, quality]);
  const trees = useMemo(() => treePositions().filter(([x, z]) => !(Math.abs(x - 10) < 3 && z >= 13 && z < 24) && !(x > OFFICE_RECT.x0 - 1 && x < OFFICE_RECT.x1 + 1 && z > OFFICE_RECT.z0 - 1.5 && z < OFFICE_RECT.z1 + 1)), []);
  const occ = useRef<THREE.Group>(null!);
  world.groundY = cityGround; // antes del primer render de los NPC
  const shops = useMemo(() => shopUnits(SHOP_BLOCKS), []);

  useEffect(() => {
    const cols: Rect[] = [];
    const box = (x: number, z: number, w: number, d: number) => cols.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    box(0, 0, 28, 20);
    SECTOR_META.forEach((m) => box(m.block[0], m.block[1], BUILDING.w, BUILDING.d));
    if (kit) fillers.forEach((f) => {
      const b = kit.bounds[f.name];
      if (!b) return;
      const sz = b.getSize(new THREE.Vector3()).multiplyScalar(f.s ?? 1);
      const swap = Math.abs(Math.sin(f.rot ?? 0)) > 0.7;
      box(f.x, f.z, swap ? sz.z : sz.x, swap ? sz.x : sz.z);
    });
    trees.forEach(([x, z]) => box(x, z, 0.6, 0.6));
    box(10, 13, 6, 2.64);
    box(0, 19, 4.2, 4.2); // fuente
    box(-8.2, 14.2, 2.1, 0.8); // tótem con el logo
    [...schoolyardColliders(), ...metroColliders(), ...vendorColliders()].forEach((r) => cols.push(r));
    box(ACCIDENT.car[0], ACCIDENT.car[1], 4.4, 2.6); box(ACCIDENT.moto[0], ACCIDENT.moto[1], 1.8, 1.2); // siniestro vial
    shopRects(shops).forEach((r) => cols.push(r));
    cols.push({ x0: MALL.x - MALL.w / 2, x1: MALL.x + MALL.w / 2, z0: MALL.z - MALL.d / 2, z1: MALL.z + MALL.d / 2 });
    TOWERS.forEach((t) => box(t.x, t.z, t.w + 0.6, t.d + 0.6));
    cols.push({ x0: OFFICE_RECT.x0, x1: OFFICE_RECT.x1, z0: OFFICE_RECT.z0, z1: OFFICE_RECT.z1 }); // oficina de seguros
    STREET_MISSIONS.forEach((d) => d.spots.forEach((sp) => sp.props.forEach((pr) => { const c = propCollider(pr, sp.x, sp.z); if (c) cols.push(c); })));
    setColliders(cols);
    world.bounds = { x0: -CITY_HALF + 4, x1: CITY_HALF - 4, z0: -CITY_HALF + 4, z1: CITY_HALF - 4 };
    world.occluders = occ.current ? [occ.current] : [];
    useGame.getState().markCityVisited('bogota');
    return () => { setColliders([]); world.occluders = []; world.groundY = () => 0; };
  }, [fillers, trees, kit]);

  return (
    <StaticBatch>
      <HillChurch x={204} z={0}/>
      <Label text="MONSERRATE" p={[169,41,0]} r={[0,-Math.PI/2,0]} w={26} h={3.8} bg="#31503d" fg="#ffffff"/>
      <OutdoorEnvironment />
      <Lights />
      <Ground />
      <Roads />
      <Sidewalks />
      <group ref={occ}>
        <group><HQExterior /></group>
        {SECTOR_META.map((m) => <SectorBuilding key={m.id} meta={m} />)}
        {kit && KIT_BUILDINGS.map((n) => <KitInstances key={n} kit={kit} name={n} items={fillers.filter((f) => f.name === n)} />)}
        <ShopRows units={shops} />
        <Mall />
        {TOWERS.map((t, i) => <GlassTower key={i} t={t} />)}
      </group>
      <Crowd units={shops} count={quality === 'baja' ? 6 : quality === 'media' ? 18 : 34} />
      <Fountain />
      {quality === 'baja' ? <Trees positions={trees} /> : <RealTrees positions={trees} height={8} y={0.1} />}
      {kit && <StreetFurniture kit={kit} />}
      <Hills />
      <Pedestrians count={quality === 'baja' ? 8 : quality === 'media' ? 16 : 28} />
      {quality !== 'baja' && <Clouds />}
      <Loiterers />
      <StreetMissions />
      <CityDrive />
      <SchoolYard kids={quality === 'baja' ? 3 : quality === 'media' ? 6 : 10} />
      <Metro />
      <AccidentScene />
      <QuakeDirector />
      <MallDoor />
      <Vendors />
      <Recyclers />
      <InsurerDoors units={shops} />
      <Traffic count={quality === 'baja' ? 6 : quality === 'media' ? 12 : 18} />
      <ClickGround w={250} d={250} onPick={(x, z) => (world.route = [[x, z]])} />
      <RouteMarker />
    </StaticBatch>
  );
}

function Ground() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow material={pbr('grass', [70, 70])}>
        <planeGeometry args={[420, 420]} />
      </mesh>
      {BLOCKS.map(([x, z]) => {
        const mine = x === -60 && z === -60;
        const hq = x === 0 && z === 0;
        return (
          <mesh key={`${x}${z}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.16, z]} receiveShadow material={mine ? pbr('dirt', [10, 10]) : hq ? pbr('pavers', [10, 10], { tint: '#e9e2d6' }) : pbr('pavers', [10, 10])}>
            <planeGeometry args={[44, 44]} />
          </mesh>
        );
      })}
    </>
  );
}

function Roads() {
  const len = CITY_HALF * 2 + 40;
  const asphalt = pbr('asphalt', [len / 8, ROAD_W / 8]);
  const asphaltV = pbr('asphalt', [ROAD_W / 8, len / 8]);
  const dashes = useMemo(() => {
    const out: { p: [number, number, number]; s: [number, number, number] }[] = [];
    for (const r of ROADS) for (let t = -len / 2 + 4; t < len / 2; t += 8) {
      if (ROADS.some((x) => Math.abs(t - x) < 7)) continue;
      out.push({ p: [t, 0.012, r], s: [3, 0.01, 0.16] }, { p: [r, 0.012, t], s: [0.16, 0.01, 3] });
      out.push({ p: [t, 0.012, r - ROAD_W / 2 + 0.35], s: [8, 0.01, 0.1] }, { p: [t, 0.012, r + ROAD_W / 2 - 0.35], s: [8, 0.01, 0.1] });
      out.push({ p: [r - ROAD_W / 2 + 0.35, 0.012, t], s: [0.1, 0.01, 8] }, { p: [r + ROAD_W / 2 - 0.35, 0.012, t], s: [0.1, 0.01, 8] });
    }
    return out;
  }, [len]);
  const ref = useRef<THREE.InstancedMesh>(null!);
  useEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    dashes.forEach((d, i) => { m.compose(new THREE.Vector3(...d.p), q, new THREE.Vector3(...d.s)); ref.current.setMatrixAt(i, m); });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [dashes]);
  const crossings = [...SECTOR_META.map((m) => doorPosition(m)), HQ_DOOR].map(([x, z]) => [x, ROADS.reduce((a, b) => (Math.abs(b - z) < Math.abs(a - z) ? b : a))]);
  return (
    <group>
      {ROADS.map((r) => (
        <group key={r}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, r]} receiveShadow material={asphalt}><planeGeometry args={[len, ROAD_W]} /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[r, 0.007, 0]} receiveShadow material={asphaltV}><planeGeometry args={[ROAD_W, len]} /></mesh>
        </group>
      ))}
      <instancedMesh ref={ref} args={[GEO.box, MAT.std('#f1efe6', 0.6), dashes.length]} receiveShadow />
      {crossings.map(([x, z], i) => (
        <group key={i} position={[x, 0.014, z]}>
          {[-2.4, -1.2, 0, 1.2, 2.4].map((k) => <mesh key={k} geometry={GEO.box} material={MAT.std('#f5f5f0', 0.55)} position={[k, 0, 0]} scale={[0.7, 0.01, ROAD_W * 0.8]} />)}
        </group>
      ))}
    </group>
  );
}

/** Andenes elevados con bordillo alrededor de cada manzana. */
function Sidewalks() {
  const items = useMemo(() => {
    const top: { p: [number, number, number]; s: [number, number, number] }[] = [];
    const curb: { p: [number, number, number]; s: [number, number, number] }[] = [];
    for (const [bx, bz] of BLOCKS) {
      const e = 25, wdt = 3;
      top.push({ p: [bx, 0.08, bz - e + wdt / 2], s: [2 * e, 0.16, wdt] }, { p: [bx, 0.08, bz + e - wdt / 2], s: [2 * e, 0.16, wdt] });
      top.push({ p: [bx - e + wdt / 2, 0.08, bz], s: [wdt, 0.16, 2 * e - 2 * wdt] }, { p: [bx + e - wdt / 2, 0.08, bz], s: [wdt, 0.16, 2 * e - 2 * wdt] });
      curb.push({ p: [bx, 0.09, bz - e + 0.12], s: [2 * e, 0.18, 0.24] }, { p: [bx, 0.09, bz + e - 0.12], s: [2 * e, 0.18, 0.24] });
      curb.push({ p: [bx - e + 0.12, 0.09, bz], s: [0.24, 0.18, 2 * e] }, { p: [bx + e - 0.12, 0.09, bz], s: [0.24, 0.18, 2 * e] });
    }
    return { top, curb };
  }, []);
  return (
    <>
      <Inst items={items.top.filter(it => it.s[0] > it.s[2])} m={pbr('pavers', [16,1], { tint: '#d8d2c8' })} />
      <Inst items={items.top.filter(it => it.s[0] < it.s[2])} m={pbr('pavers', [1,15], { tint: '#d8d2c8' })} />
      <Inst items={items.curb} m={pbr('concrete', [8, 1], { tint: '#c9c7c2' })} />
    </>
  );
}

function Inst({ items, m, geo = GEO.box, shadow = false }: { items: { p: [number, number, number]; s: [number, number, number] }[]; m: THREE.Material; geo?: THREE.BufferGeometry; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useEffect(() => {
    const mt = new THREE.Matrix4(), q = new THREE.Quaternion();
    items.forEach((it, i) => { mt.compose(new THREE.Vector3(...it.p), q, new THREE.Vector3(...it.s)); ref.current.setMatrixAt(i, mt); });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={ref} args={[geo, m, items.length]} receiveShadow castShadow={shadow} />;
}

function StreetFurniture({ kit }: { kit: CityKit }) {
  const data = useMemo(() => {
    const lights: Placement[] = [], benches: Placement[] = [], bushes: Placement[] = [], hydrants: Placement[] = [], trash: Placement[] = [], signals: Placement[] = [];
    for (const [bx, bz] of BLOCKS) {
      const e = 24.2;
      for (let t = -18; t <= 18; t += 12) {
        lights.push({ x: bx + t, z: bz - e, rot: -Math.PI / 2, s: 6.5 }, { x: bx + t, z: bz + e, rot: Math.PI / 2, s: 6.5 });
        lights.push({ x: bx - e, z: bz + t, rot: 0, s: 6.5 }, { x: bx + e, z: bz + t, rot: Math.PI, s: 6.5 });
      }
      for (const [ox, oz] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) {
        bushes.push({ x: bx + ox, z: bz + oz, s: 6, rot: ox * oz }, { x: bx + ox * 0.8, z: bz + oz, s: 5, rot: ox });
      }
      benches.push({ x: bx - 8, z: bz + (bz > 0 ? -21.5 : 21.5), rot: 0, s: 5 }, { x: bx + 8, z: bz + (bz > 0 ? -21.5 : 21.5), rot: 0, s: 5 });
      hydrants.push({ x: bx + 22, z: bz + 22.5, s: 5 });
      trash.push({ x: bx - 21.5, z: bz + 20, s: 6 });
    }
    for (const x of [-30, 30, -90, 90]) for (const z of [-30, 30, -90, 90]) {
      if (Math.abs(x) === 90 && Math.abs(z) === 90) continue;
      signals.push({ x: x + 5.6, z: z + 5.6, rot: Math.PI, s: 4.4 }, { x: x - 5.6, z: z - 5.6, rot: 0, s: 4.4 });
    }
    // autos estacionados junto al andén (carril exterior), lejos de cruces y entradas
    const parked: Placement[] = [];
    let seed = 11;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (const R of [-90, -30, 30, 90]) for (let t = -110; t <= 110; t += 9) {
      if ([-90, -30, 30, 90].some((x) => Math.abs(t - x) < 12) || Math.abs(t) < 8 || Math.abs(Math.abs(t) - 60) < 6) continue;
      if (rnd() < 0.55) continue;
      const side = rnd() < 0.5 ? -1 : 1;
      parked.push({ x: t, z: R + side * 4.1, rot: side > 0 ? Math.PI / 2 : -Math.PI / 2, s: 4.6 });
    }
    return { lights, benches, bushes, hydrants, trash, signals, parked };
  }, []);
  return (
    <>
      <StreetLights items={data.lights} height={6.02} ground={0.17} arm={1.28} />
      <KitInstances kit={kit} name="streetlight" items={data.lights} />
      <Benches items={data.benches}><KitInstances kit={kit} name="bench" items={data.benches} /></Benches>
      <KitInstances kit={kit} name="bush" items={data.bushes} />
      <KitInstances kit={kit} name="firehydrant" items={data.hydrants} />
      <KitInstances kit={kit} name="trash_A" items={data.trash} />
      <KitInstances kit={kit} name="trafficlight_A" items={data.signals} />
      <KitInstances kit={kit} name="dumpster" items={[{ x: -72, z: 40, s: 5, rot: 0.3 }, { x: 48, z: -38, s: 5 }]} />
      <KitInstances kit={kit} name="watertower" items={[{ x: 102, z: -104, s: 9 }]} />
      {['car_sedan', 'car_hatchback', 'car_stationwagon', 'car_taxi'].map((n, k) => <KitInstances key={n} kit={kit} name={n} items={data.parked.filter((_, i) => i % 4 === k)} />)}
    </>
  );
}

function Fountain() {
  const water = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => { water.current.scale.y = 1 + Math.sin(clock.elapsedTime * 3) * 0.08; });
  return (
    <group position={[0, 0.16, 19]} userData={{ noBatch: true }}>
      <mesh geometry={new THREE.CylinderGeometry(2.1, 2.2, 0.55, 32)} material={pbr('concrete', [3, 0.5], { tint: '#d5d0c7' })} position={[0, 0.27, 0]} castShadow receiveShadow />
      <mesh geometry={new THREE.CylinderGeometry(1.9, 1.9, 0.05, 32)} material={MAT.std('#3d8fb5', 0.05, 0.3)} position={[0, 0.5, 0]} />
      <mesh geometry={new THREE.CylinderGeometry(0.25, 0.35, 1.4, 16)} material={pbr('concrete', [1, 1], { tint: '#cfc9be' })} position={[0, 1.1, 0]} castShadow />
      <group ref={water as never} position={[0, 1.8, 0]}>
        {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} geometry={GEO.cyl} material={MAT.glass('#d6f0fa', 0.3)} position={[Math.cos(i) * 0.6, 0.2, Math.sin(i) * 0.6]} rotation={[Math.cos(i) * 0.5, 0, -Math.sin(i) * 0.5]} scale={[0.05, 0.9, 0.05]} />)}
      </group>
    </group>
  );
}

function SectorBuilding({ meta }: { meta: SectorMeta }) {
  const missions = useGame((s) => s.missions);
  const settings = useGame((s) => s.settings);
  const goScene = useGame((s) => s.goScene);
  const toast = useGame((s) => s.toast);
  const unlocked = isUnlocked({ missions, settings }, meta.id);
  const status = missions[meta.id]?.status;
  const side = doorSide(meta);
  const [dx, dz] = doorPosition(meta);
  const [bx, bz] = meta.block;
  useInteractable({
    id: 'door-' + meta.id, x: dx, z: dz, r: 3,
    label: unlocked ? `Entrar: ${meta.name} — misión "${meta.missionName}"` : `${meta.name} (bloqueado)`,
    kind: 'door', mapColor: unlocked ? '#ffb300' : '#9e9e9e',
    action: () => {
      if (unlocked) { sfx('door'); void goScene(meta.id); }
      else toast(`Zona bloqueada. Completa: ${meta.unlockAfter.map((u) => SECTOR_META.find((s) => s.id === u)!.name).join(' y ')}.`, 'warn');
    },
  }, [unlocked, meta.id]);
  return (
    <group>
      <group position={[bx, 0.16, bz]} rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
        <SectorFacade id={meta.id} w={BUILDING.w} d={BUILDING.d} />
      </group>
      {unlocked ? (
        <Marker x={dx} z={dz} y={4.6} symbol={status === 'completed' ? '✓' : '!'} color={status === 'completed' ? '#2e7d32' : '#f9a825'} range={80} />
      ) : (
        <group position={[dx, 0.16, dz + side * 1.4]} rotation={[0, side > 0 ? 0 : Math.PI, 0]} userData={{ noBatch: true }}>
          {[-1.6, 1.6].map((x) => <mesh key={x} geometry={GEO.box} material={MAT.std('#eceff1', 0.5)} position={[x, 0.5, 0]} scale={[0.15, 1, 0.15]} castShadow />)}
          {[0.35, 0.8].map((y) => <mesh key={y} geometry={GEO.box} material={MAT.std(y > 0.5 ? '#e53935' : '#ffffff', 0.5)} position={[0, y, 0]} scale={[3.4, 0.22, 0.06]} castShadow />)}
          <Label text="BLOQUEADO" p={[0, 1.45, 0.05]} w={2.6} h={0.5} bg="#c62828" fg="#ffffff" />
        </group>
      )}
    </group>
  );
}

/** Textura de follaje: hojas superpuestas con huecos (recorte alfa) para un borde irregular. */
const leafTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 256, 256);
  let sd = 3;
  const rnd = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 900; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 5 + rnd() * 9, a = rnd() * Math.PI;
    const l = 30 + rnd() * 38;
    g.fillStyle = `hsl(${95 + rnd() * 30}, ${38 + rnd() * 25}%, ${l}%)`;
    g.beginPath(); g.ellipse(x, y, r, r * 0.55, a, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); t.anisotropy = 4;
  return t;
})();

function noisyBlob(detail: number, seed: number) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 5 + seed) * Math.cos(v.y * 4.3 - seed) * 0.1 + Math.sin(v.z * 7.1 + seed * 2) * 0.06;
    v.multiplyScalar(1 + n);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

function Trees({ positions }: { positions: [number, number][] }) {
  const trunk = useRef<THREE.InstancedMesh>(null!);
  const crown = useRef<THREE.InstancedMesh>(null!);
  // copa: varios racimos de follaje con sombreado de volumen (más oscuro abajo y adentro)
  const crownGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const clumps: [number, number, number, number][] = [[0, 0, 0, 1], [0.75, 0.25, 0.2, 0.72], [-0.7, 0.15, -0.25, 0.75], [0.1, 0.6, -0.65, 0.68], [-0.15, 0.75, 0.6, 0.62], [0.2, 1.05, 0, 0.55]];
    clumps.forEach(([x, y, z, r], k) => { const g = noisyBlob(2, k * 1.7); g.scale(r, r * 0.85, r); g.translate(x, y, z); parts.push(g); });
    const g = mergeGeometries(parts.map((q) => q.index ? q.toNonIndexed() : q), false)!;
    const pos = g.getAttribute('position'), col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), r = Math.hypot(pos.getX(i), pos.getZ(i));
      const k = Math.max(0.42, Math.min(1, 0.55 + (y + 0.6) * 0.32 + r * 0.12));
      col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  const trunkGeo = useMemo(() => {
    const t = new THREE.CylinderGeometry(0.55, 1, 1, 9, 1).translate(0, 0.5, 0);
    const b1 = new THREE.CylinderGeometry(0.25, 0.45, 0.45, 7).translate(0, 0.22, 0).rotateZ(0.7).translate(0.05, 0.8, 0);
    const b2 = new THREE.CylinderGeometry(0.25, 0.45, 0.4, 7).translate(0, 0.2, 0).rotateZ(-0.6).rotateY(1.9).translate(-0.05, 0.75, 0.02);
    return mergeGeometries([t, b1, b2].map((q) => q.toNonIndexed()), false)!;
  }, []);
  useEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    positions.forEach(([x, z], i) => {
      const s = 0.85 + ((i * 37) % 10) / 25;
      const rot = q.setFromEuler(new THREE.Euler(0, i * 1.37, 0));
      m.compose(new THREE.Vector3(x, 0.1, z), rot, new THREE.Vector3(0.24 * s, 3.4 * s, 0.24 * s));
      trunk.current.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, 4.3 * s, z), rot, new THREE.Vector3(1.85 * s, 1.75 * s, 1.85 * s));
      crown.current.setMatrixAt(i, m);
      crown.current.setColorAt(i, c.setHSL(0.24 + ((i * 13) % 10) / 160, 0.42 + ((i * 3) % 5) / 40, 0.44 + ((i * 7) % 10) / 60));
    });
    [trunk, crown].forEach((r) => { r.current.instanceMatrix.needsUpdate = true; if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true; r.current.computeBoundingSphere(); });
  }, [positions]);
  const leaf = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, map: leafTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 }), []);
  return (
    <>
      <instancedMesh ref={trunk} args={[trunkGeo, pbr('woodDark', [1, 2], { tint: '#6d5640' }), positions.length]} castShadow receiveShadow />
      <instancedMesh ref={crown} args={[crownGeo, leaf, positions.length]} castShadow receiveShadow />
    </>
  );
}

/** Cordillera alrededor de la sabana (cerros orientales más altos al oriente), con sombreado suave. */
function Hills() {
  const geo = useMemo(() => {
    const g = new THREE.RingGeometry(150, 420, 180, 24);
    g.rotateX(-Math.PI / 2);
    const p = g.getAttribute('position');
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const r = Math.hypot(x, z), a = Math.atan2(z, x);
      const t = Math.min(1, (r - 150) / 110);
      const east = 0.55 + 0.45 * Math.max(0, Math.cos(a)); // los cerros orientales son los más altos
      const n = Math.sin(a * 7) * 0.25 + Math.sin(a * 17 + 1.3) * 0.12 + Math.sin(a * 41 + r * 0.03) * 0.05 + Math.sin(r * 0.05) * 0.08;
      const h = (t * t * (3 - 2 * t)) * (55 + 70 * east) * (0.8 + n);
      p.setY(i, Math.max(-1, h - 2));
      // verde en las faldas, bosque más oscuro arriba y algo de páramo en las cimas
      const k = Math.min(1, Math.max(0, h / 110));
      c.set('#6f9a55').lerp(new THREE.Color('#3f5f38'), Math.min(1, k * 1.6)).lerp(new THREE.Color('#8a8a6a'), Math.max(0, k - 0.75) * 2);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), []);
  return <mesh geometry={geo} material={m} receiveShadow />;
}

// ---------------- Peatones con rutas predefinidas ----------------
const LOOKS: HumanLook[] = [
  { body: 'f', outfit: 'casual', shirt: '#e57373', pants: '#37474f', hairStyle: 'largo', hair: '#2b1d14', skin: '#c68e6a' },
  { body: 'm', outfit: 'asesor', shirt: '#e3f2fd', jacket: '#37474f', pants: '#263238', hair: '#121212', skin: '#a86f4c' },
  { body: 'm', outfit: 'casual', shirt: '#43a047', pants: '#3e4a5a', hair: '#6d4c41', skin: '#e0b08a' },
  { body: 'f', outfit: 'asesor', shirt: '#ffffff', jacket: '#6d4c41', pants: '#3a3a3a', hairStyle: 'recogido', hair: '#4a3222', skin: '#8d5a3b' },
  { body: 'm', outfit: 'casual', shirt: '#fdd835', pants: '#283593', hair: '#2b1d14', skin: '#c68e6a' },
  { body: 'f', outfit: 'casual', shirt: '#8e24aa', pants: '#212121', hairStyle: 'corto', hair: '#121212', skin: '#e0b08a' },
  { body: 'm', outfit: 'bata', shirt: '#f4f6f7', pants: '#455a64', hair: '#9e9e9e', skin: '#e0b08a' },
  { body: 'f', outfit: 'casual', shirt: '#00acc1', pants: '#5d4037', hairStyle: 'largo', hair: '#b5835a', skin: '#a86f4c' },
];

function loopPos(cx: number, cz: number, h: number, t: number): [number, number, number] {
  const L = 8 * h;
  let s = ((t % L) + L) % L;
  if (s < 2 * h) return [cx - h + s, cz - h, Math.PI / 2];
  s -= 2 * h;
  if (s < 2 * h) return [cx + h, cz - h + s, 0];
  s -= 2 * h;
  if (s < 2 * h) return [cx + h - s, cz + h, -Math.PI / 2];
  s -= 2 * h;
  return [cx - h, cz + h - s, Math.PI];
}

function Pedestrians({ count }: { count: number }) {
  const defs = useMemo(() => Array.from({ length: count }, (_, i) => {
    const [cx, cz] = BLOCKS[(i * 4) % BLOCKS.length];
    return { id: 'ped' + i, cx, cz, h: i % 3 === 2 ? 24.2 : 23.4, t0: i * 37, speed: (i % 2 ? 1 : -1) * (1.0 + (i % 3) * 0.15), look: LOOKS[i % LOOKS.length], tip: CITY_TIPS[i % CITY_TIPS.length] };
  }), [count]);
  return <>{defs.map((d) => <Walker key={d.id} {...d} />)}</>;
}

function Walker({ id, cx, cz, h, t0, speed, look, tip }: { id: string; cx: number; cz: number; h: number; t0: number; speed: number; look: HumanLook; tip: { name: string; lines: string[] } }) {
  const g = useRef<THREE.Group>(null!);
  const av = useRef<HumanHandle>(null);
  const t = useRef(t0);
  const say = useGame((s) => s.say);
  const inter = useMemo(() => ({ id, x: 0, z: 0, r: 2.2, label: `Hablar con ${tip.name}`, kind: 'npc' as const, action: () => { world.talkTarget = { id, x: inter.x, z: inter.z }; world.talkLook = look; say({ speaker: tip.name, role: 'Ciudadano', lines: tip.lines }); } }), [id, tip, say, look]); // eslint-disable-line
  useEffect(() => { registerInteractable(inter); return () => unregisterInteractable(id); }, [inter, id]);
  useFrame((_, dt) => {
    const st = useGame.getState();
    const talking = !!st.dialog && world.talkTarget?.id === id;
    const near = Math.hypot(world.player.x - inter.x, world.player.z - inter.z) < 1.6;
    const moving = !talking && !near;
    if (moving) t.current += dt * speed;
    const [x, z, yaw] = loopPos(cx, cz, h, t.current);
    inter.x = x; inter.z = z;
    g.current.position.set(x, 0.16, z);
    const target = moving ? (speed > 0 ? yaw : yaw + Math.PI) : Math.atan2(world.player.x - x, world.player.z - z);
    let d = target - g.current.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    g.current.rotation.y += d * Math.min(1, dt * 8);
    av.current?.setSpeed(moving ? Math.abs(speed) * 1.3 : 0);
    av.current?.setAction(talking ? 'talk' : 'none');
    if (!moving) av.current?.lookAt(world.player.x, 1.6, world.player.z); else av.current?.clearLook();
  });
  return <group ref={g} userData={{ noBatch: true }}><Human ref={av} look={look} seed={t0} /></group>;
}

/** Grupos de personas conversando en las plazas (actividad ambiental). */
function Loiterers() {
  const say = useGame((s) => s.say);
  const groups: { id: string; x: number; z: number; face: number; look: HumanLook; name: string; lines: string[] }[] = [
    { id: 'charla1', x: 9, z: 20.5, face: -Math.PI / 2, look: LOOKS[1], name: 'Ricardo', lines: ['Vengo a asesorarme en el Centro Vivir Seguros para proteger mi negocio.'] },
    { id: 'charla2', x: 7.6, z: 20.5, face: Math.PI / 2, look: LOOKS[0], name: 'Liliana', lines: ['Me contaron que el hotel tuvo varios incidentes este mes. ¡Hay que prevenir!'] },
    { id: 'charla3', x: 52, z: 12, face: 0, look: LOOKS[3], name: 'Carmen', lines: ['En mi oficina hicimos inspecciones de orden y aseo. Bajaron los resbalones.'] },
  ];
  return <>{groups.map((g) => <Npc key={g.id} id={g.id} x={g.x} z={g.z} face={g.face} name={g.name} role="Ciudadano" shirt="#fff" look={g.look} idleAction="talk" onTalk={() => say({ speaker: g.name, role: 'Ciudadano', lines: g.lines })} />)}</>;
}

// ---------------- Tránsito: vehículos del kit que se detienen ante peatones ----------------
const PAINTS = ['#c62828', '#eceff1', '#212121', '#90a4ae', '#1e3a5f', '#6d4c41', '#2e7d32', '#b0bec5', '#f5f5f5', '#37474f', '#8e0000', '#455a64'];
// anillos de circulación sobre la retícula de avenidas (centro, radio)
const ROUTES: [number, number, number][] = [[0, 0, 30], [0, 0, 90], [60, 0, 30], [-60, 0, 30], [0, 60, 30], [0, -60, 30], [60, 60, 30], [-60, -60, 30], [60, -60, 30], [-60, 60, 30]];

interface CarDef { cx: number; cz: number; R: number; lane: number; t0: number; speed: number; kind: VehicleKind; color: string; siren: boolean; idx: number }

function Traffic({ count }: { count: number }) {
  const cars = useMemo(() => {
    const out: CarDef[] = [];
    let seed = 5;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const civil: VehicleKind[] = ['sedan', 'hatch', 'taxi', 'suv', 'taxi', 'sedan', 'hatch', 'pickup', 'taxi', 'suv'];
    const special: { kind: VehicleKind; siren: boolean; speed: number }[] = [
      { kind: 'ambulancia', siren: true, speed: 12 }, { kind: 'bomberos', siren: true, speed: 10 }, { kind: 'policia', siren: true, speed: 11 },
      { kind: 'transito', siren: false, speed: 8 }, { kind: 'bus', siren: false, speed: 7 }, { kind: 'defensa', siren: false, speed: 8 },
      { kind: 'policia', siren: false, speed: 8 }, { kind: 'bus', siren: false, speed: 7 },
    ];
    const nSpecial = count <= 8 ? 4 : count <= 14 ? 6 : 8;
    for (let i = 0; i < count + nSpecial; i++) {
      const [cx, cz, R] = ROUTES[i % ROUTES.length];
      const sp = i < nSpecial ? special[i] : null;
      out.push({
        cx, cz, R, lane: rnd() < 0.5 ? 2.4 : -2.4, t0: rnd() * 8 * R, idx: i,
        speed: sp ? sp.speed : 7 + rnd() * 3, kind: sp ? sp.kind : civil[i % civil.length],
        color: sp?.kind === 'bus' ? (i % 2 ? '#0b6b3a' : '#1565c0') : PAINTS[Math.floor(rnd() * PAINTS.length)], siren: sp?.siren ?? false,
      });
    }
    return out;
  }, [count]);
  useEffect(() => {
    world.vehicles = cars.map(() => ({ x: 1e6, z: 1e6 }));
    return () => { world.vehicles = []; setSirenLevel(0); };
  }, [cars]);
  // sirena: volumen según el vehículo de emergencia más cercano
  useFrame(() => {
    let best = Infinity;
    world.vehicles.forEach((v) => { if (v.siren) best = Math.min(best, Math.hypot(v.x - world.player.x, v.z - world.player.z)); });
    const amb = useGame.getState().settings.ambientSound ?? true;
    setSirenLevel(amb && best < 60 ? (1 - best / 60) ** 2.5 : 0);
  });
  return <>{cars.map((c) => <Car key={c.idx} {...c} />)}</>;
}

/** Vehículo de tránsito: circula por la derecha, respeta semáforos y PARE y cede el paso.
 *  Los de emergencia con sirena cruzan con precaución (reducen la velocidad) y los demás les ceden el paso. */
function Car({ cx, cz, R, lane, t0, speed, kind, color, siren, idx }: CarDef) {
  const g = useRef<THREE.Group>(null!);
  const body = useRef<THREE.Group>(null);
  const t = useRef(t0);
  const v = useRef(speed);
  const ai = useRef({ stopAt: -1, stopT: 0, waitT: 0, yawInit: false, yieldT: 0, off: 0 });
  const dir = lane > 0 ? 1 : -1;
  // tránsito por la derecha: en el sentido del recorrido el carril queda hacia el interior del anillo
  const h = R - lane;
  const half = kind === 'bus' ? 5.5 : kind === 'bomberos' ? 4.1 : 2.5;
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const [x, z, yaw0] = loopPos(cx, cz, h, t.current);
    const yaw = dir > 0 ? yaw0 : yaw0 + Math.PI;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const rel = (ox: number, oz: number) => { const px = ox - x, pz = oz - z; return { ahead: px * fx + pz * fz, lat: Math.abs(px * fz - pz * fx), d: Math.hypot(px, pz) }; };
    const a = ai.current;
    const p = rel(world.player.x, world.player.z);
    const gap = half + (world.drive.inCar ? 4.5 : 6);
    // seguridad vial: el vehículo frena si hay una persona o un vehículo delante
    let danger = (p.ahead > 0 && p.ahead < gap && p.lat < (siren ? 1.6 : 2.4)) || p.d < 3.2;
    let blockedByCar = false;
    world.vehicles.forEach((o, j) => {
      if (j === idx) return;
      const r = rel(o.x, o.z);
      if (r.ahead > 0 && r.ahead < half + (o.len ?? 2.5) + 2.5 && r.lat < (siren ? 1.2 : 2)) blockedByCar = true;
      // ceder el paso a una emergencia que viene detrás en el mismo sentido
      if (!siren && o.siren && r.ahead < 0 && r.ahead > -25 && r.lat < 2.2 && (o.hx ?? 0) * fx + (o.hz ?? 0) * fz > 0.7) a.yieldT = 1.5;
    });
    const pk = world.drive.parked;
    if (!world.drive.inCar && pk.scene === 'city') { const r = rel(pk.x, pk.z); if (r.ahead > 0 && r.ahead < half + 5 && r.lat < 2) blockedByCar = true; }
    if (blockedByCar) { a.waitT += dt; if (a.waitT < 4) danger = true; } else a.waitT = 0;
    // semáforos y PARE
    const axis = Math.abs(fx) > Math.abs(fz) ? 'x' : 'z';
    const tsec = performance.now() / 1000;
    let slow = false;
    INTERSECTIONS.forEach((q, i) => {
      const r = rel(q.x, q.z);
      if (r.ahead < 6.5 || r.ahead > 11 + half - 2.5 || r.lat > 6) { if (a.stopAt === i && r.ahead < 0) a.stopAt = -1; return; }
      if (siren) { slow = true; return; } // con sirena: cruza despacio y con precaución
      if (q.kind === 'semaforo' && signalState(axis, tsec) !== 'verde') danger = true;
      if (q.kind === 'pare') {
        if (a.stopAt !== i) { a.stopAt = i; a.stopT = 0; }
        if (v.current < 0.3) a.stopT += dt;
        if (a.stopT < 1.4) danger = true;
      }
    });
    if (a.yieldT > 0) { a.yieldT -= dt; slow = true; }
    const target = danger ? 0 : slow ? Math.min(speed, 4) : speed;
    v.current += (target - v.current) * Math.min(1, dt * (danger ? 4 : 1.2));
    if (v.current < 0.05 && danger) v.current = 0;
    t.current += dt * v.current * dir;
    // al ceder el paso, el vehículo se orilla a la derecha
    a.off += ((a.yieldT > 0 ? 1.6 : 0) - a.off) * Math.min(1, dt * 2);
    const px2 = x - fz * a.off, pz2 = z + fx * a.off;
    g.current.position.set(px2, 0, pz2);
    const slot = world.vehicles[idx];
    if (slot) { slot.x = px2; slot.z = pz2; slot.hx = fx; slot.hz = fz; slot.siren = siren; slot.len = half; slot.kind = kind; }
    let d = yaw - g.current.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (!a.yawInit) { g.current.rotation.y = yaw; a.yawInit = true; } else g.current.rotation.y += d * Math.min(1, dt * 8);
    spinWheels(body.current, v.current * dt);
  });
  return <group ref={g} userData={{ noBatch: true }}><Vehicle ref={body} kind={kind} color={color} flashing={siren || kind === 'transito' || kind === 'defensa'} /></group>;
}

export { BRAND };

// ---------------- Misiones urbanas (mundo abierto) ----------------
const GIVER_LOOKS: Record<string, HumanLook> = {
  agente: { body: 'f', outfit: 'trabajo', shirt: '#1e88e5', pants: '#263238', vest: true, hairStyle: 'recogido', hair: '#2b1d14', skin: '#c68e6a', badge: true },
  eventos: { body: 'f', outfit: 'asesor', shirt: '#ffffff', jacket: '#6a1b9a', pants: '#2b2b30', hairStyle: 'largo', hair: '#4a3222', skin: '#e0b08a', badge: true },
  acudiente: { body: 'm', outfit: 'casual', shirt: '#3a7bd5', pants: '#3e4a5a', hair: '#9e9e9e', skin: '#a86f4c' },
  enfermera: { body: 'f', outfit: 'bata', shirt: '#ffffff', pants: '#5c8fbf', hairStyle: 'recogido', hair: '#3b2a1f', skin: '#c68e6a', badge: true },
  recicladora: { body: 'f', outfit: 'trabajo', shirt: '#2e7d32', pants: '#3e2723', vest: true, hairStyle: 'recogido', hair: '#5d4037', skin: '#8d5a3b' },
};

function StreetMissions() {
  const missions = useGame((s) => s.missions);
  const settings = useGame((s) => s.settings);
  return (
    <>
      {STREET_MISSIONS.map((def) => {
        const meta = STREET_META.find((m) => m.id === (def.id as string))!;
        const unlocked = isStreetUnlocked({ missions, settings }, def.id);
        const status = missions[def.id]?.status;
        const giver = def.npcs.find((n) => n.manager)!;
        return (
          <group key={def.id}>
            {def.spots.map((sp) => <StreetSpot key={sp.id} def={def} spot={sp} />)}
            {unlocked && (
              <Npc id={'npc-' + giver.id} x={meta.giver.x} z={meta.giver.z} face={meta.giver.face} name={giver.name} role={giver.role} shirt={giver.shirt}
                look={GIVER_LOOKS[giver.id]} onTalk={() => managerTalk(def)}
                marker={status === 'briefed' ? { symbol: '★', color: '#008330' } : status === 'completed' ? { symbol: '✓', color: '#2e7d32' } : { symbol: '!', color: '#f2b705' }} />
            )}
          </group>
        );
      })}
    </>
  );
}

function StreetSpot({ def, spot }: { def: SectorDef; spot: SpotDef }) {
  const finding = useGame((s) => s.missions[def.id]?.findings[spot.id]);
  const status = useGame((s) => s.missions[def.id]?.status);
  const openSpot = useGame((s) => s.openSpot);
  const say = useGame((s) => s.say);
  const active = status === 'briefed';
  const gy = cityGround(spot.x, spot.z);
  useInteractable(active ? {
    id: 'spot-' + spot.id, x: spot.x, z: spot.z, r: 2.6,
    label: finding ? 'Revisar hallazgo registrado' : 'Inspeccionar esta zona', kind: 'spot', mapColor: finding ? '#2e7d32' : '#fdd835',
    action: () => { world.inspectTarget = { x: spot.x, z: spot.z }; openSpot(def.id, spot.id); },
  } : null, [active, !!finding]);
  void say;
  return (
    <>
      <group position={[spot.x, gy, spot.z]}>{spot.props.map((p, i) => <Prop key={i} def={p} />)}</group>
      {active && <Marker x={spot.x} z={spot.z} y={gy + 2.5} symbol={finding ? '✓' : '?'} color={finding ? '#2e7d32' : '#f9a825'} range={14} />}
    </>
  );
}

/** Nubes suaves (sprites con textura de canvas) que se desplazan lentamente. */
const cloudTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 9; i++) {
    const x = 30 + Math.random() * 68, y = 50 + Math.random() * 30, r = 18 + Math.random() * 22;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return new THREE.CanvasTexture(c);
})();
function Clouds() {
  const night = useNight();
  const still = useGame(s => s.settings.reducedMotion);
  const g = useRef<THREE.Group>(null!);
  const items = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ x: -260 + (i * 41) % 520, y: 90 + (i % 4) * 14, z: -240 + ((i * 97) % 480), s: 70 + (i % 5) * 18 })), []);
  const mat = useMemo(() => new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, opacity: 0.85 }), []);
  useFrame((_, dt) => { if (still || night) return; g.current.children.forEach((c) => { c.position.x += dt * 1.6; if (c.position.x > 280) c.position.x = -280; }); });
  return <group visible={!night} ref={g} userData={{ noBatch: true }}>{items.map((c, i) => <sprite key={i} material={mat} position={[c.x, c.y, c.z]} scale={[c.s, c.s * 0.45, 1]} />)}</group>;
}
