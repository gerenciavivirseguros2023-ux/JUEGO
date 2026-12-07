// Interior del Centro Comercial Guayacán Plaza: dos niveles con atrio, locales, escaleras eléctricas,
// plazoleta de comidas, punto de asesoría Vivir Seguros y elementos de seguridad (evacuación).
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GEO, Label } from './kit';
import { StaticBatch } from './batch';
import { MAT, Plant, rbox } from './furniture';
import { pbr } from './textures';
import { Lights, Npc, useInteractable, Marker, ClickGround, RouteMarker } from './common';
import { IndoorEnvironment } from './environment';
import { Prop } from './props';
import { BrandLogo3D } from './buildings';
import { SHOP_NAMES } from './cityLife';
import { MALL_STORES, MallStore, StoreStaff, storeColliders, STORE_H } from './mallStores';
import { Human, type HumanHandle, type HumanLook } from './Human';
import { setColliders, world } from '../game/world';
import { useGame } from '../game/store';
import { sfx } from '../game/audio';
import { BRAND } from '../game/brand';
import { MALL_DOOR } from '../game/metro';
import type { Rect } from '../game/layout';

type V3 = [number, number, number];
/** El mismo interior se usa en Bogotá (Guayacán Plaza) y en Barranquilla (Brisas del Caribe). */
export const mallName = () => { const ex = useGame.getState().exitTo; return ex?.mall ?? (ex?.scene === 'barranquilla' ? 'Brisas del Caribe' : 'Guayacán Plaza'); };
const BOX = GEO.box;
const B = ({ p, s, m, shadow = true }: { p: V3; s: V3; m: THREE.Material; shadow?: boolean }) => <mesh geometry={BOX} material={m} position={p} scale={s} castShadow={shadow} receiveShadow />;

const W = 60, D = 36, H1 = 5, H2 = 10.5;
const HOLE = { x: 14, z: 9 }; // mitad del vacío del atrio

/** Fachada de local interior (frente hacia +z local). */
function Storefront({ p, rot, w, shop, upper }: { p: V3; rot: number; w: number; shop: number; upper?: boolean }) {
  const s = SHOP_NAMES[shop % SHOP_NAMES.length];
  const h = 3.8;
  const colors = ['#e57373', '#64b5f6', '#ffd54f', '#81c784', '#ba68c8', '#ffb74d'];
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <B p={[0, h / 2, -0.6]} s={[w - 0.3, h, 0.1]} m={MAT.emissive('#fff3d6', upper ? 0.45 : 0.6)} shadow={false} />
      {[-1, 0, 1].map((k) => <B key={k} p={[k * (w / 3.2), 0.9 + Math.abs(k) * 0.3, -0.35]} s={[w / 4.5, 1.4 - Math.abs(k) * 0.3, 0.4]} m={MAT.std(colors[(shop + k + 3) % colors.length], 0.6)} />)}
      <B p={[0, h / 2, 0]} s={[w - 0.2, h, 0.05]} m={MAT.glass('#cfe3ea', 0.22)} shadow={false} />
      {[-w / 2 + 0.08, w / 2 - 0.08].map((x) => <B key={x} p={[x, h / 2 + 0.3, 0.05]} s={[0.16, h + 0.6, 0.2]} m={MAT.std('#e8e4dc', 0.5)} />)}
      <B p={[0, h + 0.4, 0.08]} s={[w, 0.8, 0.15]} m={MAT.std(s.bg, 0.4)} />
      <Label text={s.name} p={[0, h + 0.4, 0.17]} w={w - 0.6} h={0.6} bg={s.bg} fg={s.fg ?? '#ffffff'} />
    </group>
  );
}

const PEOPLE: HumanLook[] = [
  { body: 'f', outfit: 'casual', shirt: '#e91e63', pants: '#1a237e', hairStyle: 'largo', hair: '#2b1d14', skin: '#c68e6a' },
  { body: 'm', outfit: 'casual', shirt: '#4caf50', pants: '#3e2723', hair: '#121212', skin: '#8d5a3b', hairStyle: 'rizado' },
  { body: 'f', outfit: 'asesor', shirt: '#ffffff', jacket: '#5d4037', pants: '#263238', hairStyle: 'recogido', hair: '#6d4c41', skin: '#e0b08a' },
  { body: 'm', outfit: 'casual', shirt: '#ff9800', pants: '#37474f', hair: '#4e342e', skin: '#d9a77f', beard: true },
  { body: 'f', outfit: 'casual', shirt: '#03a9f4', pants: '#212121', hairStyle: 'corto', hair: '#121212', skin: '#a86f4c' },
  { body: 'm', outfit: 'asesor', shirt: '#e3f2fd', jacket: '#212121', pants: '#212121', hair: '#9e9e9e', skin: '#c68e6a' },
  { body: 'f', outfit: 'casual', shirt: '#ffeb3b', pants: '#455a64', hairStyle: 'largo', hair: '#b5835a', skin: '#f1c9a5' },
  { body: 'm', outfit: 'casual', shirt: '#f44336', pants: '#1b5e20', hair: '#3e2723', skin: '#e0b08a', hairStyle: 'rapado' },
];

/** Compradores que recorren el pasillo alrededor del atrio. */
function Shopper({ look, t0, speed, hx, hz }: { look: HumanLook; t0: number; speed: number; hx: number; hz: number }) {
  const g = useRef<THREE.Group>(null!);
  const h = useRef<HumanHandle>(null);
  const t = useRef(t0);
  useFrame((_, rawDt) => {
    if (!g.current) return;
    const dt = Math.min(rawDt, 0.1);
    const near = Math.hypot(world.player.x - g.current.position.x, world.player.z - g.current.position.z) < 1.4;
    if (!near) t.current += dt * speed;
    const L = 4 * (hx + hz);
    let s = ((t.current % L) + L) % L;
    let x: number, z: number, yaw: number;
    if (s < 2 * hx) { x = -hx + s; z = -hz; yaw = Math.PI / 2; }
    else if ((s -= 2 * hx) < 2 * hz) { x = hx; z = -hz + s; yaw = 0; }
    else if ((s -= 2 * hz) < 2 * hx) { x = hx - s; z = hz; yaw = -Math.PI / 2; }
    else { s -= 2 * hx; x = -hx; z = hz - s; yaw = Math.PI; }
    g.current.position.set(x, 0, z);
    g.current.rotation.y = speed > 0 ? yaw : yaw + Math.PI;
    h.current?.setSpeed(near ? 0 : Math.abs(speed) * 1.25);
  });
  return <group ref={g} userData={{ noBatch: true }}><Human ref={h} look={look} seed={t0} /></group>;
}

function Seated({ p, yaw, look, action = 'talk' }: { p: V3; yaw: number; look: HumanLook; action?: 'talk' | 'none' | 'work' }) {
  const h = useRef<HumanHandle>(null);
  useEffect(() => { h.current?.setAction(action); }, [action]);
  return <group position={p} rotation={[0, yaw, 0]} userData={{ noBatch: true }}><Human ref={h} look={look} seed={p[0] + p[2]} /></group>;
}

/** Agua animada de la fuente central. */
function FountainWater() {
  const m = useRef<THREE.MeshStandardMaterial>(null!);
  useFrame((st) => { if (m.current) m.current.emissiveIntensity = 0.25 + Math.sin(st.clock.elapsedTime * 2) * 0.05; });
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.5, 0]}><circleGeometry args={[2.3, 32]} /><meshStandardMaterial ref={m} color="#6fb3d2" emissive="#3a8fb7" roughness={0.05} metalness={0.3} transparent opacity={0.85} /></mesh>;
}

export default function MallInterior() {
  const walls = useRef<THREE.Group>(null!);
  const goScene = useGame((s) => s.goScene);
  const quality = useGame((s) => s.settings.quality);
  const say = useGame((s) => s.say);
  const openPanel = useGame((s) => s.openPanel);

  const cols = useMemo(() => {
    const r: Rect[] = [
      ...storeColliders(),
      { x0: -36.4, x1: 30.4, z0: -24.4, z1: -24 }, { x0: -36.4, x1: -36, z0: -24, z1: 18 }, // muros exteriores
      { x0: -36, x1: -28, z0: -24, z1: -18 }, { x0: -36, x1: -30, z0: -24, z1: -16 }, { x0: 28, x1: 30.4, z0: -24, z1: -18 }, // esquinas técnicas
      { x0: W / 2 - 0.4, x1: W / 2 + 0.4, z0: -D / 2, z1: D / 2 }, // muro derecho
      { x0: -36, x1: -3.2, z0: D / 2 - 0.2, z1: D / 2 + 0.4 }, { x0: 3.2, x1: W / 2, z0: D / 2 - 0.2, z1: D / 2 + 0.4 }, // fachada
      { x0: -2.7, x1: 2.7, z0: -2.7, z1: 2.7 }, // fuente
      { x0: -10.8, x1: -8.6, z0: -6.5, z1: 4.5 }, { x0: 8.6, x1: 10.8, z0: -6.5, z1: 4.5 }, // escaleras eléctricas
      { x0: 4.6, x1: 8.2, z0: 9.4, z1: 11.6 }, // punto Vivir Seguros
      { x0: -8.2, x1: -5.2, z0: 9.6, z1: 11.4 }, // kiosco de celulares
    ];
    // columnas del borde del atrio
    for (const [x, z] of [[-HOLE.x, -HOLE.z], [HOLE.x, -HOLE.z], [-HOLE.x, HOLE.z], [HOLE.x, HOLE.z], [0, -HOLE.z], [0, HOLE.z]]) r.push({ x0: x - 0.4, x1: x + 0.4, z0: z - 0.4, z1: z + 0.4 });
    // mesas de la plazoleta de comidas
    for (const [x, z] of FOOD_TABLES) r.push({ x0: x - 0.9, x1: x + 0.9, z0: z - 0.9, z1: z + 0.9 });
    return r;
  }, []);
  useEffect(() => {
    setColliders(cols);
    world.bounds = { x0: -35.6, x1: W / 2 - 1, z0: -23.6, z1: D / 2 - 0.3 };
    world.groundY = () => 0;
    world.occluders = walls.current ? [...walls.current.children] : [];
    useGame.getState().showHelp(`Bienvenido al Centro Comercial ${mallName()}. Puedes entrar a las tiendas, a las oficinas de aseguradoras y a los consultorios. Ubica las salidas de emergencia y el punto de encuentro.`);
    return () => { setColliders([]); world.occluders = []; };
  }, [cols]);
  useInteractable({ id: 'mall-exit', x: 0, z: D / 2 - 1.2, r: 2.6, label: 'Salir a la calle', kind: 'exit', mapColor: '#90caf9', action: () => { sfx('door'); const ex = useGame.getState().exitTo; if (ex) { void goScene(ex.scene, ex); return; } void goScene('city', { x: MALL_DOOR.x, z: MALL_DOOR.z + 2.4, yaw: 0 }); } }, []);

  const floor = pbr('porcelain', [W / 2, D / 2], { tint: '#ece8e1' });
  const wallM = pbr('plaster', [8, 2], { tint: '#f4f1ea' });
  const nShoppers = quality === 'baja' ? 4 : quality === 'media' ? 8 : 12;
  return (
    <>
      <StaticBatch>
        <IndoorEnvironment intensity={1.0} background="#e9eef0" />
        <Lights indoor size={70} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3, 0, -3]} receiveShadow material={floor}><planeGeometry args={[W + 6, D + 6]} /></mesh>
        {/* dibujo de piso en el atrio */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} material={pbr('marble', [6, 4])} receiveShadow><planeGeometry args={[HOLE.x * 2, HOLE.z * 2]} /></mesh>
        <group ref={walls}>
          <B p={[-3, H2 / 2, -24.2]} s={[W + 6.4, H2, 0.4]} m={wallM} />
          <B p={[-36.2, H2 / 2, -3]} s={[0.4, H2, D + 6]} m={wallM} />
          <B p={[-3, (H1 + H2) / 2, -D / 2 - 0.15]} s={[W + 6, H2 - H1, 0.3]} m={wallM} />
          <B p={[-W / 2 - 0.15, (H1 + H2) / 2, 0]} s={[0.3, H2 - H1, D]} m={wallM} />
          <B p={[-32, STORE_H / 2, -21]} s={[8, STORE_H, 6]} m={wallM} />
          <B p={[-33, STORE_H / 2, -17]} s={[6, STORE_H, 2]} m={wallM} />
          <B p={[29.1, STORE_H / 2, -21]} s={[1.8, STORE_H, 6]} m={wallM} />
          <B p={[W / 2, H2 / 2, 0]} s={[0.4, H2, D]} m={wallM} />
          <B p={[-19.5, H2 / 2, D / 2]} s={[33, H2, 0.3]} m={MAT.glass('#a9c9d4', 0.5)} />
          <B p={[(W / 2 + 3) / 2, H2 / 2, D / 2]} s={[W / 2 - 3, H2, 0.3]} m={MAT.glass('#a9c9d4', 0.5)} />
        </group>
        {/* segundo nivel: losa alrededor del vacío, baranda de vidrio y techo con claraboya */}
        <B p={[0, H1, -(D / 2 + HOLE.z) / 2]} s={[W, 0.45, D / 2 - HOLE.z]} m={MAT.std('#f4f4f2', 0.5)} />
        <B p={[0, H1, (D / 2 + HOLE.z) / 2]} s={[W, 0.45, D / 2 - HOLE.z]} m={MAT.std('#f4f4f2', 0.5)} />
        <B p={[-(W / 2 + HOLE.x) / 2, H1, 0]} s={[W / 2 - HOLE.x, 0.45, HOLE.z * 2]} m={MAT.std('#f4f4f2', 0.5)} />
        <B p={[(W / 2 + HOLE.x) / 2, H1, 0]} s={[W / 2 - HOLE.x, 0.45, HOLE.z * 2]} m={MAT.std('#f4f4f2', 0.5)} />
        {[[0, -HOLE.z, HOLE.x * 2, 0.06], [0, HOLE.z, HOLE.x * 2, 0.06], [-HOLE.x, 0, 0.06, HOLE.z * 2], [HOLE.x, 0, 0.06, HOLE.z * 2]].map(([x, z, sx, sz], i) => (
          <group key={i}>
            <B p={[x, H1 + 0.75, z]} s={[sx, 1.05, sz]} m={MAT.glass('#cfe3ea', 0.3)} shadow={false} />
            <B p={[x, H1 + 1.3, z]} s={[Math.max(sx, 0.1), 0.06, Math.max(sz, 0.1)]} m={MAT.std('#c9ccd0', 0.3, 0.8)} />
          </group>
        ))}
        {[[-HOLE.x, -HOLE.z], [HOLE.x, -HOLE.z], [-HOLE.x, HOLE.z], [HOLE.x, HOLE.z], [0, -HOLE.z], [0, HOLE.z]].map(([x, z]) => <mesh key={x + ',' + z} geometry={GEO.cyl} material={MAT.std('#f1efe9', 0.4)} position={[x, H2 / 2, z]} scale={[0.7, H2, 0.7]} castShadow />)}
        <B p={[0, H2, -(D / 2 + HOLE.z) / 2]} s={[W, 0.3, D / 2 - HOLE.z]} m={MAT.std('#fafafa', 0.6)} />
        <B p={[0, H2, (D / 2 + HOLE.z) / 2]} s={[W, 0.3, D / 2 - HOLE.z]} m={MAT.std('#fafafa', 0.6)} />
        <B p={[-(W / 2 + HOLE.x) / 2, H2, 0]} s={[W / 2 - HOLE.x, 0.3, HOLE.z * 2]} m={MAT.std('#fafafa', 0.6)} />
        <B p={[(W / 2 + HOLE.x) / 2, H2, 0]} s={[W / 2 - HOLE.x, 0.3, HOLE.z * 2]} m={MAT.std('#fafafa', 0.6)} />
        <B p={[0, H2 + 0.6, 0]} s={[HOLE.x * 2, 0.1, HOLE.z * 2]} m={MAT.glass('#dff3ff', 0.35)} shadow={false} />
        {[-8, 0, 8].map((x) => <B key={x} p={[x, H2 + 0.5, 0]} s={[0.15, 0.25, HOLE.z * 2]} m={MAT.blackMetal()} />)}
        {/* locales: nivel 1 y nivel 2 */}
        {MALL_STORES.map((st) => <MallStore key={st.id} s={st} />)}
        {[-24, -16, -8, 0, 8, 16, 24].map((x, i) => <Storefront key={'bu' + x} p={[x, H1 + 0.23, -D / 2 + 0.9]} rot={0} w={7.6} shop={i + 9} upper />)}
        {[-12, -4, 4, 12].map((z, i) => <Storefront key={'lu' + z} p={[-W / 2 + 0.9, H1 + 0.23, z]} rot={Math.PI / 2} w={7.6} shop={i + 20} upper />)}
        {/* escaleras eléctricas (subir y bajar) */}
        {[-9.7, 9.7].map((x) => (
          <group key={x} position={[x, 0, -1]}>
            <mesh geometry={BOX} material={MAT.std('#cfd3d6', 0.3, 0.8)} position={[0, H1 / 2, 0]} rotation={[-Math.atan2(H1, 10), 0, 0]} scale={[1.6, 0.6, Math.hypot(H1, 10)]} castShadow />
            <mesh geometry={BOX} material={MAT.std('#2a2d31', 0.6)} position={[0, H1 / 2 + 0.32, 0]} rotation={[-Math.atan2(H1, 10), 0, 0]} scale={[1.1, 0.05, Math.hypot(H1, 10)]} />
            {[-0.82, 0.82].map((sx) => <mesh key={sx} geometry={BOX} material={MAT.glass('#cfe3ea', 0.35)} position={[sx, H1 / 2 + 0.85, 0]} rotation={[-Math.atan2(H1, 10), 0, 0]} scale={[0.05, 1, Math.hypot(H1, 10)]} />)}
            <Label text="SUJÉTESE DEL PASAMANOS" p={[0, 1.3, 5.6]} w={1.6} h={0.25} bg="#ffd600" fg="#000" />
          </group>
        ))}
        {/* fuente central con jardineras */}
        <mesh geometry={GEO.cyl} material={pbr('marble', [2, 1])} position={[0, 0.25, 0]} scale={[2.6, 0.5, 2.6]} castShadow receiveShadow />
        <mesh geometry={GEO.cyl} material={MAT.std('#d7d2c8', 0.5)} position={[0, 1.0, 0]} scale={[0.35, 1.5, 0.35]} />
        <FountainWater />
        {[[-5, -5], [5, -5], [-5, 5.5], [5, 5.5]].map(([x, z]) => <Plant key={x + ',' + z} p={[x, 0, z]} size={1.4} pot="#c9c3b8" />)}
        {/* punto de asesoría Vivir Seguros (logos oficiales) */}
        <group position={[6.4, 0, 10.5]}>
          <mesh geometry={rbox(3.4, 1.05, 1.6, 0.08)} material={MAT.std('#fbfaf7', 0.4)} position={[0, 0.52, 0]} castShadow />
          <B p={[0, 1.07, 0]} s={[3.5, 0.05, 1.7]} m={MAT.std(BRAND.green, 0.4)} />
          <B p={[0, 1.6, -0.8]} s={[3.4, 2.2, 0.08]} m={MAT.std('#ffffff', 0.5)} />
          <BrandLogo3D p={[0, 2.2, -0.74]} maxW={2.8} maxH={1.0} />
          <Label text="Asesoría en seguros · ¡Contigo siempre!" p={[0, 1.35, -0.74]} w={3} h={0.3} bg="#ffffff" fg={BRAND.green} />
        </group>
        {/* kiosco de celulares */}
        <group position={[-6.7, 0, 10.5]}>
          <mesh geometry={rbox(2.8, 1.05, 1.6, 0.08)} material={MAT.std('#263238', 0.4)} position={[0, 0.52, 0]} castShadow />
          <Label text="Celulares Conecta" p={[0, 1.6, 0]} w={2.4} h={0.4} bg="#283593" fg="#fff" both />
        </group>
        {/* plazoleta de comidas */}
        {FOOD_TABLES.map(([x, z], i) => <group key={i} position={[x, 0, z]}><Prop def={{ type: 'tableSet', x: 0, z: 0 }} /></group>)}
        {['Arepas La Fogata', 'Pizzería Horno de Leña', 'Jugos Tropical'].map((n, i) => (
          <group key={n} position={[W / 2 - 0.6, 0, -12 + i * 7]} rotation={[0, -Math.PI / 2, 0]}>
            <B p={[0, 0.55, 0.6]} s={[5.5, 1.1, 0.8]} m={MAT.std('#eceff1', 0.4)} />
            <B p={[0, 2, -0.2]} s={[5.6, 4, 0.1]} m={MAT.emissive('#fff1d6', 0.5)} shadow={false} />
            <B p={[0, 4.3, 0.1]} s={[5.6, 0.7, 0.12]} m={MAT.std(['#bf360c', '#b71c1c', '#f57f17'][i], 0.4)} />
            <Label text={n} p={[0, 4.3, 0.17]} w={5} h={0.55} bg={['#bf360c', '#b71c1c', '#f57f17'][i]} fg="#fff" />
          </group>
        ))}
        <Label text="PLAZOLETA DE COMIDAS" p={[W / 2 - 0.25, H1 - 0.8, -5]} r={[0, -Math.PI / 2, 0]} w={5} h={0.5} bg="#0b6b3a" fg="#fff" />
        {/* seguridad: salidas, extintores, ruta de evacuación y punto de encuentro */}
        {[[-22, 0, D / 2 - 0.3, Math.PI], [W / 2 - 0.25, 0, 14, -Math.PI / 2]].map(([x, , z, r], i) => (
          <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
            <Prop def={{ type: 'exitDoor', x: 0, z: 0 }} />
          </group>
        ))}
        {[[-29.4, 16.8], [W / 2 - 0.35, 2], [-12, -D / 2 + 0.45], [12, -D / 2 + 0.45]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><Prop def={{ type: 'extinguisher', x: 0, z: 0 }} /></group>)}
        <group position={[-3.6, 0, D / 2 - 0.35]} rotation={[0, Math.PI, 0]}><Prop def={{ type: 'evacMap', x: 0, z: 0 }} /></group>
        <Label text="SALIDA · PUNTO DE ENCUENTRO EN LA PLAZOLETA EXTERIOR" p={[0, 3.2, D / 2 - 0.2]} r={[0, Math.PI, 0]} w={5.6} h={0.4} bg="#2e7d32" fg="#fff" />
        <Label text={"CENTRO COMERCIAL " + mallName().toUpperCase()} p={[0, H1 + 2.6, -D / 2 + 0.25]} w={10} h={0.9} bg="#0b6b3a" fg="#ffffff" />
        <Marker x={0} z={D / 2 - 0.6} y={3} symbol="⇩" color="#1565c0" range={4} />
        <ClickGround w={W} d={D} onPick={(x, z) => (world.route = [[x, z]])} />
        <RouteMarker />
      </StaticBatch>
      {/* personas */}
      {Array.from({ length: nShoppers }, (_, i) => <Shopper key={i} look={PEOPLE[i % PEOPLE.length]} t0={i * 9} speed={(i % 2 ? 1 : -1) * (1 + (i % 3) * 0.15)} hx={i % 2 ? 16.5 : 12.2} hz={i % 2 ? 11.5 : 7.4} />)}
      {FOOD_TABLES.slice(0, quality === 'baja' ? 1 : 3).map(([x, z], i) => <Seated key={i} p={[x + 0.95, 0, z]} yaw={-Math.PI / 2} look={PEOPLE[(i + 3) % PEOPLE.length]} />)}
      <Npc id="npc-mall-asesora" x={6.4} z={12.2} face={Math.PI} name="Valentina Rojas" role="Asesora Vivir Seguros" shirt="#ffffff"
        marker={{ symbol: '$', color: BRAND.green }}
        look={{ body: 'f', outfit: 'asesor', shirt: '#ffffff', jacket: BRAND.green, pants: '#2b2b30', hairStyle: 'largo', hair: '#3b2a1f', skin: '#d9a77f', badge: true }}
        onTalk={() => say({
          speaker: 'Valentina Rojas', role: 'Asesora Vivir Seguros',
          lines: ['¡Hola! Soy Valentina, de Vivir Seguros. Somos intermediarios: te ayudamos a comparar y elegir seguros entre varias aseguradoras.', 'Antes de cualquier seguro, revisa tus riesgos: en casa, en tu negocio, en el carro y en tu trabajo.'],
          choices: [
            { text: 'Ver la biblioteca de seguros', action: () => { useGame.setState({ dialog: null }); openPanel('insurance'); } },
            { text: 'Comparar aseguradoras', action: () => { useGame.setState({ dialog: null }); openPanel('insurers'); } },
            { text: 'Gracias', action: () => useGame.setState({ dialog: null }) },
          ],
        })} />
      <Npc id="npc-mall-brigadista" x={-3} z={14.2} face={Math.PI} name="Óscar Beltrán" role="Brigadista de emergencias" shirt="#c62828"
        look={{ body: 'm', outfit: 'trabajo', shirt: '#c62828', pants: '#263238', vest: true, hair: '#121212', skin: '#a86f4c', badge: true }}
        onTalk={() => say({ speaker: 'Óscar Beltrán', role: 'Brigadista de emergencias', lines: [
          'En un centro comercial hay cientos de personas: por eso tenemos brigada, rutas de evacuación señalizadas y simulacros.',
          'Al llegar, ubica siempre la salida más cercana. Si suena la alarma, no uses ascensores ni te devuelvas por tus compras.',
          'Si un niño se pierde, avisa al personal de seguridad de inmediato: tenemos un protocolo para cerrar accesos y buscarlo.',
          'En las escaleras eléctricas sujétate del pasamanos y no dejes que los niños se sienten en los peldaños.',
        ] })} />
      <StoreStaff />
      <Npc id="npc-mall-guarda" x={4} z={15.6} face={Math.PI} name="Don Jairo" role="Guarda de seguridad" shirt="#263238"
        look={{ body: 'm', outfit: 'trabajo', shirt: '#263238', pants: '#212121', hair: '#9e9e9e', skin: '#c68e6a', badge: true }}
        onTalk={() => say({ speaker: 'Don Jairo', role: 'Guarda de seguridad', lines: [`Bienvenido a ${mallName()}. Los baños y la plazoleta de comidas quedan al fondo a la derecha.`, 'Cuide sus pertenencias y no deje bolsos sin vigilancia.'] })} />
    </>
  );
}

const FOOD_TABLES: [number, number][] = [[20, -12], [24, -12], [20, -7], [24, -7], [20, -2], [24, -2]];
