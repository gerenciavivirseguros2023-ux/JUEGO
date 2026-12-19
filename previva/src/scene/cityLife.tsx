// Vida urbana: locales comerciales con vitrinas y letreros, centro comercial, torres de vidrio y
// personas en las aceras. Todos los nombres de negocios son ficticios.
import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useNight } from './environment';
import { GEO, Label } from './kit';
import { MAT, Plant } from './furniture';
import { pbr } from './textures';
import { Human, type HumanHandle, type HumanLook, type HumanAction } from './Human';
import { Vehicle, type VehicleKind } from './vehicles';
import type { Rect } from '../game/layout';
import { INSURER_BY_ID } from '../game/content/insurers';

type V3 = [number, number, number];
const BOX = GEO.box;
const B = ({ p, s, m, shadow = true }: { p: V3; s: V3; m: THREE.Material; shadow?: boolean }) => <mesh geometry={BOX} material={m} position={p} scale={s} castShadow={shadow} receiveShadow />;

// ---------------- Locales comerciales ----------------
export const SHOP_NAMES: { name: string; bg: string; fg?: string; awning: string }[] = [
  { name: 'Panadería El Trigal', bg: '#8d5524', awning: '#d4a056' },
  { name: 'Droguería Vida Plena', bg: '#00897b', awning: '#4db6ac' },
  { name: 'Café Montaña Alta', bg: '#4e342e', awning: '#a1887f' },
  { name: 'Ferretería El Tornillo', bg: '#e65100', awning: '#ffb74d' },
  { name: 'Papelería Lápiz Azul', bg: '#1565c0', awning: '#64b5f6' },
  { name: 'Óptica Visión Clara', bg: '#37474f', awning: '#90a4ae' },
  { name: 'Moda Urbana', bg: '#212121', awning: '#9e9e9e' },
  { name: 'Zapatería Paso Firme', bg: '#6a1b9a', awning: '#ba68c8' },
  { name: 'Frutería La Cosecha', bg: '#2e7d32', awning: '#81c784' },
  { name: 'Minimercado El Vecino', bg: '#c62828', awning: '#ef9a9a' },
  { name: 'Heladería Polo Sur', bg: '#0277bd', awning: '#81d4fa' },
  { name: 'Arepas La Fogata', bg: '#bf360c', awning: '#ffab91' },
  { name: 'Peluquería Estilo', bg: '#ad1457', awning: '#f48fb1' },
  { name: 'Librería Páginas', bg: '#3e2723', awning: '#bcaaa4' },
  { name: 'Celulares Conecta', bg: '#283593', awning: '#9fa8da' },
  { name: 'Floristería Azahar', bg: '#558b2f', awning: '#c5e1a5' },
  { name: 'Veterinaria Huellitas', bg: '#00695c', awning: '#80cbc4' },
  { name: 'Lavandería Burbujas', bg: '#0097a7', awning: '#80deea' },
  { name: 'Pizzería Horno de Leña', bg: '#b71c1c', awning: '#ffcc80' },
  { name: 'Jugos Tropical', bg: '#f57f17', fg: '#1b1b1b', awning: '#fff176' },
  { name: 'Gimnasio Activo', bg: '#263238', awning: '#ff7043' },
  { name: 'Restaurante Sazón Criollo', bg: '#795548', awning: '#d7ccc8' },
  { name: 'Tienda de Deportes Meta', bg: '#1b5e20', awning: '#a5d6a7' },
  { name: 'Joyería Brillo', bg: '#4a148c', fg: '#ffd54f', awning: '#ce93d8' },
];

const awningTex = new Map<string, THREE.CanvasTexture>();
function awningMat(color: string) {
  let t = awningTex.get(color);
  if (!t) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 8;
    const g = c.getContext('2d')!;
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fafafa' : color; g.fillRect(i * 8, 0, 8, 8); }
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; awningTex.set(color, t);
  }
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide });
}
const awningCache = new Map<string, THREE.Material>();
const awningM = (c: string) => { let m = awningCache.get(c); if (!m) { m = awningMat(c); awningCache.set(c, m); } return m; };

/** Vitrina iluminada con productos (cajas de colores) detrás del vidrio. */
const shelfColors = ['#e57373', '#64b5f6', '#ffd54f', '#81c784', '#ba68c8', '#ffb74d', '#4dd0e1'];

export interface ShopUnit { x: number; z: number; yaw: number; w: number; shop: number; floors: number; wall: string; insurer?: string; label?: { name: string; bg: string; fg?: string; awning: string }; plaster?: boolean }

/** Local de planta baja con dos o tres pisos de vivienda encima. Fachada hacia +z local. */
export function Shop({ u }: { u: ShopUnit }) {
  const ins = u.insurer ? INSURER_BY_ID[u.insurer] : null;
  const s = ins ? { name: ins.name, bg: ins.color, fg: '#ffffff', awning: ins.accent } : u.label ?? SHOP_NAMES[u.shop % SHOP_NAMES.length];
  const d = 5.4, gh = 4.2, fh = 3.0;
  const h = gh + u.floors * fh;
  // fachadas de ladrillo a la vista (típicas de Bogotá) alternadas con pañete pintado
  const wallM = u.shop % 2 === 0 && !u.insurer && !u.plaster ? pbr('brick', [u.w / 2.2, h / 2.2]) : pbr('plaster', [u.w / 3, h / 3], { tint: u.wall });
  return (
    <group position={[u.x, 0.16, u.z]} rotation={[0, u.yaw, 0]}>
      <B p={[0, h / 2, 0]} s={[u.w, h, d]} m={wallM} />
      {/* vitrina y puerta */}
      <B p={[0, 1.9, d / 2 - 0.25]} s={[u.w - 0.6, 2.9, 0.5]} m={MAT.emissive('#fff3d6', 0.55)} shadow={false} />
      {[-1, 0, 1].map((k) => <B key={k} p={[k * (u.w / 3.4), 1.0 + (k + 1) * 0.35, d / 2 - 0.05]} s={[u.w / 4.2, 0.28, 0.25]} m={MAT.std(shelfColors[(u.shop + k + 3) % shelfColors.length], 0.6)} shadow={false} />)}
      <B p={[0, 1.9, d / 2 + 0.02]} s={[u.w - 0.5, 3.0, 0.05]} m={MAT.glass('#bcd9e2', 0.32)} shadow={false} />
      <B p={[0, 3.55, d / 2 + 0.06]} s={[u.w, 0.3, 0.14]} m={MAT.blackMetal()} />
      {[-u.w / 2 + 0.2, u.w / 2 - 0.2].map((x) => <B key={x} p={[x, 1.9, d / 2 + 0.05]} s={[0.14, 3.2, 0.14]} m={MAT.blackMetal()} />)}
      {/* letrero y toldo */}
      <B p={[0, 4.05, d / 2 + 0.12]} s={[u.w - 0.4, 0.62, 0.12]} m={MAT.std(s.bg, 0.4)} />
      <Label text={s.name} p={[0, 4.05, d / 2 + 0.19]} w={u.w - 0.6} h={0.54} bg={s.bg} fg={s.fg ?? '#ffffff'} />
      <mesh position={[0, 3.0, d / 2 + 0.72]} rotation={[0.5, 0, 0]} material={awningM(s.awning)} castShadow>
        <planeGeometry args={[u.w - 0.4, 1.6]} />
      </mesh>
      {/* pisos de vivienda: ventanas y balcones */}
      {Array.from({ length: u.floors }, (_, f) => (
        <group key={f}>
          {[-u.w / 4, u.w / 4].map((x) => (
            <group key={x}>
              <B p={[x, gh + f * fh + 1.5, d / 2 + 0.02]} s={[1.5, 1.5, 0.06]} m={MAT.glass('#6f8fa0', 0.75)} shadow={false} />
              <B p={[x, gh + f * fh + 0.7, d / 2 + 0.3]} s={[1.9, 0.08, 0.6]} m={MAT.std('#e8e4dc', 0.6)} />
              <B p={[x, gh + f * fh + 1.05, d / 2 + 0.58]} s={[1.9, 0.7, 0.03]} m={MAT.blackMetal()} />
            </group>
          ))}
        </group>
      ))}
      <B p={[0, h + 0.25, 0]} s={[u.w + 0.2, 0.5, d + 0.2]} m={MAT.std('#d7d2c8', 0.8)} />
      {ins && <Label text={ins.soat ? 'SEGUROS · SOAT · AUTOS' : 'SEGUROS'} p={[0, 2.9, d / 2 + 0.07]} w={2.8} h={0.3} bg="#ffffff" fg={ins.color} />}
      {u.shop % 3 === 0 && <Plant p={[u.w / 2 - 0.5, 0, d / 2 + 0.7]} size={0.9} pot="#5a5f63" />}
    </group>
  );
}

/** Calcula los locales de los costados este y oeste de las manzanas comerciales. */
export function shopUnits(blocks: [number, number][]): ShopUnit[] {
  const out: ShopUnit[] = [];
  const walls = ['#efe6d8', '#e3d5c3', '#d9e2e8', '#f2e2cf', '#e8dcdc', '#dfe7d8', '#f0ece4'];
  let k = 0;
  for (const [bx, bz] of blocks) {
    for (const side of [-1, 1]) {
      for (const dz of [-6.8, 0, 6.8]) {
        const insurer = bx === 0 && bz === 60 ? (side > 0 ? ['arrayan', 'guadua', 'frailejon'] : ['orquidea', 'cordillera', undefined])[[-6.8, 0, 6.8].indexOf(dz)] : undefined;
        out.push({ x: bx + side * 18.1, z: bz + dz, yaw: side > 0 ? Math.PI / 2 : -Math.PI / 2, w: 6.6, shop: k, floors: 2 + (k % 3 === 0 ? 1 : 0), wall: walls[k % walls.length], insurer });
        k++;
      }
    }
  }
  return out;
}
export const shopRects = (units: ShopUnit[]): Rect[] => units.map((u) => ({ x0: u.x - 2.7, x1: u.x + 2.7, z0: u.z - u.w / 2, z1: u.z + u.w / 2 }));

export function ShopRows({ units }: { units: ShopUnit[] }) {
  return <>{units.map((u, i) => <Shop key={i} u={u} />)}</>;
}

/** Punto frente a la puerta de un local (en la acera) y orientación para salir mirando a la calle. */
export function shopDoor(u: ShopUnit) {
  const fx = Math.sin(u.yaw), fz = Math.cos(u.yaw);
  return { x: u.x + fx * 3.6, z: u.z + fz * 3.6, yaw: u.yaw };
}

// ---------------- Centro comercial ----------------
export const MALL = { x: -36, z: -113, w: 66, d: 22 };
export const MALL_PARKING = { x0: 2, x1: 26, z0: -124, z1: -101 };

export function Mall() {
  const { x, z, w, d } = MALL;
  const h = 14;
  const glass = MAT.glass('#8fb7c9', 0.55);
  const wall = pbr('concrete', [w / 4, h / 4], { tint: '#e7e3dc' });
  const cars = useMemo(() => {
    const kinds: VehicleKind[] = ['sedan', 'hatch', 'suv', 'taxi', 'sedan', 'pickup', 'hatch', 'suv'];
    const colors = ['#c62828', '#eceff1', '#212121', '#90a4ae', '#1e3a5f', '#6d4c41', '#b0bec5', '#37474f'];
    const out: { x: number; z: number; kind: VehicleKind; color: string }[] = [];
    let i = 0;
    for (const row of [-119, -106]) for (let px = MALL_PARKING.x0 + 2; px <= MALL_PARKING.x1 - 2; px += 3) { if ((i * 7) % 5 !== 1) out.push({ x: px, z: row, kind: kinds[i % kinds.length], color: colors[(i * 3) % colors.length] }); i++; }
    return out;
  }, []);
  return (
    <group>
      <group position={[x, 0, z]}>
        <B p={[0, h / 2, 0]} s={[w, h, d]} m={wall} />
        {/* fachada de vidrio con parteluces, hacia la calle (+z) */}
        <B p={[0, 7.5, d / 2 + 0.05]} s={[w - 6, 12.5, 0.1]} m={glass} shadow={false} />
        {Array.from({ length: Math.floor((w - 6) / 3) + 1 }, (_, i) => <B key={i} p={[-(w - 6) / 2 + i * 3, 7.5, d / 2 + 0.12]} s={[0.14, 12.5, 0.16]} m={MAT.blackMetal()} />)}
        {[4.6, 9.2].map((y) => <B key={y} p={[0, y, d / 2 + 0.15]} s={[w - 6, 0.3, 0.3]} m={MAT.std('#cfd3d6', 0.5)} />)}
        {/* interior iluminado detrás del vidrio */}
        <B p={[0, 7, d / 2 - 1.2]} s={[w - 8, 11, 0.2]} m={MAT.emissive('#fff1d6', 0.35)} shadow={false} />
        {/* marquesina y acceso */}
        <B p={[0, 4.2, d / 2 + 3]} s={[18, 0.35, 6]} m={MAT.std('#f4f4f2', 0.5)} />
        {[-8, 8].map((sx) => <mesh key={sx} geometry={GEO.cyl} material={MAT.std('#2a2d31', 0.4, 0.6)} position={[sx, 2.1, d / 2 + 5.6]} scale={[0.3, 4.2, 0.3]} castShadow />)}
        <B p={[0, h + 2.2, d / 2 - 1]} s={[30, 3.4, 0.6]} m={MAT.std('#0b6b3a', 0.4)} />
        <Label text="CENTRO COMERCIAL GUAYACÁN PLAZA" p={[0, h + 2.2, d / 2 - 0.65]} w={29} h={2.6} bg="#0b6b3a" fg="#ffffff" />
        <B p={[0, h + 0.3, 0]} s={[w + 0.4, 0.6, d + 0.4]} m={MAT.std('#d7d2c8', 0.8)} />
        {/* claraboya */}
        <B p={[0, h + 1.3, -2]} s={[24, 1.6, 10]} m={glass} shadow={false} />
        {[-24, -12, 12, 24].map((px) => <Plant key={px} p={[px, 0, d / 2 + 2]} size={1.6} pot="#5a5f63" />)}
      </group>
      {/* plazoleta frente al centro comercial y al parqueadero */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-21, 0.025, -98]} material={pbr('pavers', [30, 2.4])} receiveShadow>
        <planeGeometry args={[98, 6]} />
      </mesh>
      {/* parqueadero */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(MALL_PARKING.x0 + MALL_PARKING.x1) / 2, 0.03, (MALL_PARKING.z0 + MALL_PARKING.z1) / 2]} material={pbr('asphalt', [6, 6])} receiveShadow>
        <planeGeometry args={[MALL_PARKING.x1 - MALL_PARKING.x0, MALL_PARKING.z1 - MALL_PARKING.z0]} />
      </mesh>
      {[-119, -106].flatMap((row) => Array.from({ length: 9 }, (_, i) => <B key={row + '-' + i} p={[MALL_PARKING.x0 + 0.5 + i * 3, 0.04, row]} s={[0.12, 0.02, 5]} m={MAT.std('#f4f4ee', 0.6)} shadow={false} />))}
      {cars.map((c, i) => <group key={i} position={[c.x, 0, c.z]} rotation={[0, c.z < -112 ? 0 : Math.PI, 0]}><Vehicle kind={c.kind} color={c.color} /></group>)}
    </group>
  );
}

// ---------------- Torres de vidrio ----------------
const towerTex = new Map<number, THREE.CanvasTexture>();
function curtainTexture(seed: number) {
  let t = towerTex.get(seed);
  if (t) return t;
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d')!;
  let s = seed * 9301 + 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  g.fillStyle = '#26323a'; g.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
    const lit = rnd() < 0.28;
    const base = lit ? `rgb(${220 + rnd() * 30},${200 + rnd() * 30},${150 + rnd() * 40})` : `rgb(${70 + rnd() * 30},${100 + rnd() * 30},${120 + rnd() * 25})`;
    g.fillStyle = base; g.fillRect(x * 32 + 2, y * 32 + 3, 28, 26);
    if (rnd() < 0.46) {
      g.fillStyle = 'rgba(19,29,38,0.36)';
      const end = y*32+6+rnd()*18;
      for(let h=y*32+3;h<end;h+=2) g.fillRect(x*32+2,h,28,1);
    }
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x * 32 + 2, y * 32 + 3, 28, 6);
  }
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  towerTex.set(seed, t);
  return t;
}
const towerMats = new Map<string, THREE.Material>();
function towerMat(seed: number, w: number, h: number, night: boolean) {
  const k = `${seed}-${w}-${h}-${night}`;
  let m = towerMats.get(k);
  if (!m) {
    const t = curtainTexture(seed).clone(); t.needsUpdate = true;
    t.repeat.set(w / 6, h / 12);
    m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.15, metalness: 0.55, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: night ? 1.55 : 0.085 });
    towerMats.set(k, m);
  }
  return m;
}

export interface TowerDef { x: number; z: number; w: number; d: number; h: number; seed: number }
export function GlassTower({ t }: { t: TowerDef }) {
  const night = useNight();
  const m = towerMat(t.seed % 4, t.w, t.h, night);
  const m2 = towerMat(t.seed % 4, t.d, t.h, night);
  return (
    <group position={[t.x, 0, t.z]}>
      <mesh geometry={BOX} position={[0, t.h / 2, 0]} scale={[t.w, t.h, t.d]} castShadow receiveShadow material={[m2, m2, MAT.std('#5b6268', 0.7), MAT.std('#5b6268', 0.7), m, m]} />
      <B p={[0, t.h + 1.2, 0]} s={[t.w * 0.7, 2.4, t.d * 0.7]} m={MAT.std('#cfd3d6', 0.5)} />
      <B p={[0, 2.4, 0]} s={[t.w + 0.6, 4.8, t.d + 0.6]} m={MAT.glass('#a9c9d4', 0.45)} />
      <mesh geometry={GEO.cyl} material={MAT.std('#9aa0a6', 0.4, 0.7)} position={[t.w * 0.2, t.h + 5, 0]} scale={[0.15, 5, 0.15]} />
    </group>
  );
}

// ---------------- Personas en las aceras ----------------
const CROWD_LOOKS: HumanLook[] = [
  { body: 'f', outfit: 'casual', shirt: '#e91e63', pants: '#1a237e', hairStyle: 'largo', hair: '#2b1d14', skin: '#c68e6a' },
  { body: 'm', outfit: 'casual', shirt: '#4caf50', pants: '#3e2723', hair: '#121212', skin: '#8d5a3b', hairStyle: 'rizado' },
  { body: 'f', outfit: 'asesor', shirt: '#ffffff', jacket: '#5d4037', pants: '#263238', hairStyle: 'recogido', hair: '#6d4c41', skin: '#e0b08a' },
  { body: 'm', outfit: 'casual', shirt: '#ff9800', pants: '#37474f', hair: '#4e342e', skin: '#d9a77f', beard: true },
  { body: 'f', outfit: 'casual', shirt: '#03a9f4', pants: '#212121', hairStyle: 'corto', hair: '#121212', skin: '#a86f4c' },
  { body: 'm', outfit: 'asesor', shirt: '#e3f2fd', jacket: '#212121', pants: '#212121', hair: '#9e9e9e', skin: '#c68e6a' },
  { body: 'f', outfit: 'casual', shirt: '#ffeb3b', pants: '#455a64', hairStyle: 'largo', hair: '#b5835a', skin: '#f1c9a5' },
  { body: 'm', outfit: 'trabajo', shirt: '#607d8b', pants: '#263238', hair: '#2b1d14', skin: '#a86f4c', hairStyle: 'rapado' },
  { body: 'f', outfit: 'casual', shirt: '#9c27b0', pants: '#0d47a1', hairStyle: 'rizado', hair: '#121212', skin: '#8d5a3b' },
  { body: 'm', outfit: 'casual', shirt: '#f44336', pants: '#1b5e20', hair: '#3e2723', skin: '#e0b08a', beard: true, hairStyle: 'rapado' },
];

interface Idler { x: number; z: number; yaw: number; look: HumanLook; action: HumanAction; seed: number }

/** Personas paradas frente a las vitrinas y conversando en la acera (sin interacción). */
export function Crowd({ units, count }: { units: ShopUnit[]; count: number }) {
  const people = useMemo(() => {
    const out: Idler[] = [];
    for (let i = 0; i < count; i++) {
      const u = units[(i * 5) % units.length];
      const fx = Math.sin(u.yaw), fz = Math.cos(u.yaw);
      const along = ((i % 3) - 1) * 1.6;
      const pair = i % 4 === 0;
      const dist = pair ? 4.6 : 3.7;
      const x = u.x + fx * dist + fz * along, z = u.z + fz * dist - fx * along;
      out.push({ x, z, yaw: pair ? u.yaw + Math.PI / 2 : u.yaw + Math.PI, look: CROWD_LOOKS[i % CROWD_LOOKS.length], action: pair ? 'talk' : 'none', seed: i * 1.3 });
      if (pair) out.push({ x: x + fz * 0.9, z: z - fx * 0.9, yaw: u.yaw - Math.PI / 2, look: CROWD_LOOKS[(i + 3) % CROWD_LOOKS.length], action: 'talk', seed: i * 2.1 });
    }
    return out;
  }, [units, count]);
  return <>{people.map((p, i) => <Idle key={i} p={p} />)}</>;
}

function Idle({ p }: { p: Idler }) {
  const r = useRef<HumanHandle>(null);
  useEffect(() => { r.current?.setAction(p.action); }, [p.action]);
  return <group position={[p.x, 0.16, p.z]} rotation={[0, p.yaw, 0]} userData={{ noBatch: true }}><Human ref={r} look={p.look} seed={p.seed} /></group>;
}

/** Paradero de bus con cubierta, banca y mapa de rutas. */
export function BusStop({ x, z, yaw }: { x: number; z: number; yaw: number }) {
  return (
    <group position={[x, 0.16, z]} rotation={[0, yaw, 0]}>
      <B p={[0, 2.5, 0]} s={[3.6, 0.12, 1.6]} m={MAT.std('#0b6b3a', 0.4)} />
      {[-1.7, 1.7].map((sx) => <B key={sx} p={[sx, 1.25, -0.6]} s={[0.1, 2.5, 0.1]} m={MAT.blackMetal()} />)}
      <B p={[0, 1.3, -0.72]} s={[3.4, 2.0, 0.04]} m={MAT.glass('#bcd9e2', 0.3)} shadow={false} />
      <B p={[0, 0.48, -0.4]} s={[2.6, 0.08, 0.5]} m={MAT.std('#8d6e63', 0.6)} />
      <B p={[1.55, 1.3, -0.68]} s={[0.04, 1.6, 0.8]} m={MAT.emissive('#e3f2fd', 0.6)} shadow={false} />
      <Label text="PARADERO" p={[0, 2.5, 0.82]} w={1.6} h={0.24} bg="#0b6b3a" fg="#ffffff" />
    </group>
  );
}

