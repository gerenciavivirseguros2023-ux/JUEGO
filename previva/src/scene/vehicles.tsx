import { useDetails } from './details';
// Vehículos procedurales (no dependen de descargas): particulares, taxi, bus y vehículos de
// emergencia y autoridades con barras de luces intermitentes y rótulos. Medidas reales en metros.
import { forwardRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type VehicleKind =
  | 'sedan' | 'hatch' | 'suv' | 'taxi' | 'bus' | 'pickup'
  | 'policia' | 'transito' | 'ambulancia' | 'bomberos' | 'defensa';

export const EMERGENCY_KINDS: VehicleKind[] = ['policia', 'ambulancia', 'bomberos', 'transito', 'defensa'];
export const VEHICLE_LABEL: Record<VehicleKind, string> = {
  sedan: 'Automóvil', hatch: 'Automóvil', suv: 'Camioneta', taxi: 'Taxi', bus: 'Bus urbano', pickup: 'Camioneta',
  policia: 'Policía', transito: 'Agentes de tránsito', ambulancia: 'Ambulancia', bomberos: 'Bomberos', defensa: 'Defensa Civil',
};

// ---------------- utilidades de geometría ----------------
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();
type V3 = [number, number, number];
function prep(g: THREE.BufferGeometry, color: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) {
  const geo = g.index ? g.toNonIndexed() : g.clone();
  if (geo.getAttribute('uv')) geo.deleteAttribute('uv');
  if (geo.getAttribute('uv2')) geo.deleteAttribute('uv2');
  tmpM.compose(tmpP.set(...p), tmpQ.setFromEuler(tmpE.set(...r)), tmpS.set(...s));
  geo.applyMatrix4(tmpM);
  const c = new THREE.Color(color);
  const n = geo.getAttribute('position').count;
  const nor = geo.getAttribute('normal');
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    // oclusión ambiental falsa: caras inferiores más oscuras
    const k = 0.78 + 0.22 * Math.max(0, Math.min(1, nor.getY(i) * 0.5 + 0.5));
    col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const merge = (parts: THREE.BufferGeometry[]) => { const g = mergeGeometries(parts, false)!; g.computeBoundingSphere(); return g; };

/** Extruye un perfil lateral (z adelante, y arriba) a lo ancho (x), centrado. */
function profile(pts: [number, number][], width: number, bevel = 0.11) {
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 6 });
  g.rotateY(-Math.PI / 2);
  g.translate((width - bevel * 2) / 2, 0, 0);
  return g;
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
const box = (color: string, p: V3, s: V3, r: V3 = [0, 0, 0]) => prep(BOX, color, p, r, s);

interface Bar { p: V3; s: V3; color: string; phase: 0 | 1 }
interface Decal { text: string; bg: string; fg: string; p: V3; w: number; h: number; side: 1 | -1 | 0 }
export interface VehicleBuild {
  paint: THREE.BufferGeometry; glass: THREE.BufferGeometry; trim: THREE.BufferGeometry; lamps: THREE.BufferGeometry;
  wheels: { p: V3; r: number }[]; bars: Bar[]; decals: Decal[]; length: number; width: number; siren: boolean;
}

const cache = new Map<string, VehicleBuild>();

export function buildVehicle(kind: VehicleKind, color = '#c62828'): VehicleBuild {
  const key = kind + color;
  const hit = cache.get(key);
  if (hit) return hit;
  const paint: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = [], trim: THREE.BufferGeometry[] = [], lamps: THREE.BufferGeometry[] = [];
  const bars: Bar[] = [], decals: Decal[] = [];
  const GL = '#1b2630', TR = '#1d1f22', CH = '#b9c0c6';
  let L = 4.5, W = 1.8, wheelR = 0.33, axle = 1.38, siren = false;
  // carrocería: contorno superior (de atrás-abajo a adelante-abajo) + borde inferior con arcos de rueda
  const body = (c: string, pts: [number, number][], w = W) => {
    const bottom = pts[0][1];
    const out = [...pts];
    const r = wheelR + 0.07;
    for (const az of [axle, -axle, ...(kind === 'bus' || kind === 'bomberos' ? [-axle + 1.3] : [])].sort((a2, b2) => b2 - a2)) {
      if (r + wheelR * 0 > bottom + 0.9) continue;
      const cy = wheelR; // centro del arco a la altura del eje
      const h0 = Math.max(0, bottom - cy);
      const a0 = Math.asin(Math.min(1, h0 / r));
      for (let k = 0; k <= 8; k++) {
        const ang = a0 + (Math.PI - 2 * a0) * (k / 8);
        out.push([az + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
      }
    }
    paint.push(prep(profile(out, w), c));
  };
  const cabin = (pts: [number, number][], w: number) => glass.push(prep(profile(pts, w, 0.04), GL));
  const lightsFR = (zF: number, zR: number, y: number, x = 0.62) => {
    for (const sx of [-1, 1]) {
      lamps.push(box('#fff7d6', [sx * x, y, zF], [0.36, 0.12, 0.06]));
      lamps.push(box('#d50000', [sx * x, y, zR], [0.34, 0.12, 0.06]));
    }
  };
  const bumpers = (zF: number, zR: number, w = W) => { trim.push(box(TR, [0, 0.38, zF], [w + 0.02, 0.2, 0.16])); trim.push(box(TR, [0, 0.38, zR], [w + 0.02, 0.2, 0.16])); };
  const mirrors = (z: number, y: number, w = W) => { for (const sx of [-1, 1]) trim.push(box(TR, [sx * (w / 2 + 0.08), y, z], [0.14, 0.1, 0.18])); };
  const lightBar = (y: number, z: number, a: string, b: string, w = 1.1) => {
    trim.push(box('#263238', [0, y - 0.03, z], [w + 0.1, 0.06, 0.3]));
    bars.push({ p: [-w / 4, y + 0.05, z], s: [w / 2 - 0.04, 0.12, 0.26], color: a, phase: 0 });
    bars.push({ p: [w / 4, y + 0.05, z], s: [w / 2 - 0.04, 0.12, 0.26], color: b, phase: 1 });
  };
  const sedanShape = (c: string) => {
    body(c, [[-2.25, 0.3], [-2.25, 0.78], [-2.05, 0.92], [-1.45, 0.94], [1.25, 0.9], [2.1, 0.8], [2.25, 0.62], [2.25, 0.3]]);
    cabin([[-1.55, 0.9], [-1.05, 1.38], [0.45, 1.4], [1.3, 0.9]], 1.56);
    paint.push(prep(profile([[-1.08, 1.34], [-1.02, 1.42], [0.44, 1.44], [0.5, 1.36]], 1.5, 0.03), c));
    paint.push(box(c, [0, 1.12, -0.25], [1.58, 0.5, 0.08], [0, 0, 0])); // pilar B
    lightsFR(2.26, -2.26, 0.7); bumpers(2.28, -2.28); mirrors(0.95, 1.0);
  };
  switch (kind) {
    case 'sedan': sedanShape(color); break;
    case 'taxi': {
      L = 4.0; axle = 1.25;
      body('#f9c400', [[-2.0, 0.3], [-2.0, 0.9], [-1.85, 1.0], [1.0, 0.92], [1.85, 0.8], [2.0, 0.6], [2.0, 0.3]]);
      cabin([[-1.85, 0.98], [-1.65, 1.48], [0.25, 1.5], [1.05, 0.92]], 1.56);
      paint.push(prep(profile([[-1.68, 1.44], [-1.62, 1.52], [0.24, 1.54], [0.3, 1.46]], 1.5, 0.03), '#f9c400'));
      trim.push(box('#111', [0, 0.62, 0], [W + 0.03, 0.1, 3.0])); // franja de cuadros
      for (let i = -6; i <= 6; i++) trim.push(box(i % 2 ? '#111' : '#fafafa', [0, 0.62, i * 0.22], [W + 0.04, 0.09, 0.11]));
      paint.push(box('#ffffff', [0, 1.66, -0.6], [0.6, 0.18, 0.28]));
      decals.push({ text: 'TAXI', bg: '#ffffff', fg: '#111111', p: [0, 1.66, -0.455], w: 0.58, h: 0.17, side: 0 });
      lightsFR(2.01, -2.01, 0.72); bumpers(2.03, -2.03); mirrors(0.8, 1.05);
      break;
    }
    case 'hatch': {
      L = 4.0; axle = 1.25;
      body(color, [[-2.0, 0.3], [-2.0, 0.9], [-1.85, 1.0], [1.0, 0.92], [1.85, 0.8], [2.0, 0.6], [2.0, 0.3]]);
      cabin([[-1.85, 0.98], [-1.65, 1.48], [0.25, 1.5], [1.05, 0.92]], 1.56);
      paint.push(prep(profile([[-1.68, 1.44], [-1.62, 1.52], [0.24, 1.54], [0.3, 1.46]], 1.5, 0.03), color));
      lightsFR(2.01, -2.01, 0.72); bumpers(2.03, -2.03); mirrors(0.8, 1.05);
      break;
    }
    case 'suv': case 'policia': case 'transito': {
      L = 4.7; W = 1.9; wheelR = 0.38; axle = 1.42;
      const c = kind === 'policia' ? '#f5f7f7' : kind === 'transito' ? '#f5f7f7' : color;
      body(c, [[-2.35, 0.36], [-2.35, 1.1], [-2.2, 1.18], [1.3, 1.1], [2.2, 0.98], [2.35, 0.75], [2.35, 0.36]]);
      cabin([[-2.2, 1.12], [-2.1, 1.74], [0.55, 1.76], [1.4, 1.1]], 1.7);
      paint.push(prep(profile([[-2.15, 1.7], [-2.1, 1.8], [0.55, 1.82], [0.62, 1.72]], 1.62, 0.03), c));
      trim.push(box('#2b2f33', [0, 1.86, -0.8], [1.3, 0.04, 2.2])); // barras de techo
      lightsFR(2.36, -2.36, 0.88, 0.66); bumpers(2.38, -2.38); mirrors(1.05, 1.2);
      if (kind === 'policia') {
        trim.push(box('#00873e', [0, 0.78, 0.0], [W + 0.03, 0.28, 3.6]));
        lightBar(1.86, -0.2, '#1565ff', '#ff1744');
        for (const sd of [1, -1] as const) decals.push({ text: 'POLICÍA', bg: '#00873e', fg: '#ffffff', p: [sd * (W / 2 + 0.03), 0.78, 0], w: 1.7, h: 0.26, side: sd });
        siren = true;
      } else if (kind === 'transito') {
        trim.push(box('#0d47a1', [0, 0.78, 0.0], [W + 0.03, 0.24, 3.6]));
        trim.push(box('#c6e800', [0, 0.95, 0.0], [W + 0.03, 0.07, 3.6]));
        lightBar(1.86, -0.2, '#1565ff', '#ffab00');
        for (const sd of [1, -1] as const) decals.push({ text: 'TRÁNSITO', bg: '#0d47a1', fg: '#ffffff', p: [sd * (W / 2 + 0.03), 0.78, 0], w: 1.7, h: 0.22, side: sd });
      }
      break;
    }
    case 'pickup': case 'defensa': {
      L = 5.2; W = 1.85; wheelR = 0.38; axle = 1.65;
      const c = kind === 'defensa' ? '#f57c00' : color;
      body(c, [[-2.6, 0.38], [-2.6, 1.02], [2.2, 1.02], [2.6, 0.82], [2.6, 0.38]]);
      cabin([[-0.6, 1.0], [-0.55, 1.72], [0.7, 1.72], [1.45, 1.0]], 1.66);
      paint.push(prep(profile([[-0.62, 1.68], [-0.6, 1.78], [0.7, 1.78], [0.76, 1.68]], 1.6, 0.03), c));
      trim.push(box('#263238', [0, 1.0, -1.6], [W - 0.2, 0.05, 1.8])); // platón
      lightsFR(2.61, -2.61, 0.86, 0.66); bumpers(2.63, -2.63); mirrors(0.75, 1.2);
      if (kind === 'defensa') {
        trim.push(box('#1b5e20', [0, 0.72, 0.2], [W + 0.03, 0.2, 4.6]));
        lightBar(1.82, 0.05, '#ffab00', '#ffab00', 1.0);
        for (const sd of [1, -1] as const) decals.push({ text: 'DEFENSA CIVIL', bg: '#1b5e20', fg: '#ffffff', p: [sd * (W / 2 + 0.03), 0.72, 0.2], w: 2.0, h: 0.19, side: sd });
      }
      break;
    }
    case 'ambulancia': {
      L = 5.6; W = 2.0; wheelR = 0.38; axle = 1.8; siren = true;
      body('#fbfbfb', [[-2.8, 0.38], [-2.8, 2.55], [0.95, 2.55], [1.1, 2.3], [1.4, 1.45], [2.65, 1.05], [2.8, 0.75], [2.8, 0.38]]);
      cabin([[1.0, 1.4], [1.05, 2.15], [1.35, 2.15], [2.1, 1.25]], 1.9);
      trim.push(box('#d50000', [0, 1.05, -0.5], [W + 0.03, 0.28, 4.4]));
      trim.push(box('#1d1f22', [0, 1.75, -1.0], [W + 0.02, 0.5, 1.2])); // ventanas laterales traseras
      for (const sd of [1, -1] as const) decals.push({ text: 'AMBULANCIA', bg: '#fbfbfb', fg: '#d50000', p: [sd * (W / 2 + 0.03), 2.15, -0.9], w: 2.6, h: 0.42, side: sd });
      decals.push({ text: '✚', bg: '#fbfbfb', fg: '#d50000', p: [0, 2.0, -2.83], w: 0.6, h: 0.6, side: 0 });
      lightBar(2.6, 0.6, '#ff1744', '#ffffff', 1.5);
      bars.push({ p: [0.85, 2.58, -2.6], s: [0.25, 0.14, 0.2], color: '#ff1744', phase: 0 });
      bars.push({ p: [-0.85, 2.58, -2.6], s: [0.25, 0.14, 0.2], color: '#ff1744', phase: 1 });
      lightsFR(2.81, -2.81, 0.95, 0.72); bumpers(2.83, -2.83, W); mirrors(1.2, 1.9, W);
      break;
    }
    case 'bomberos': {
      L = 8.2; W = 2.45; wheelR = 0.5; axle = 2.6; siren = true;
      body('#c62828', [[-4.1, 0.55], [-4.1, 2.75], [1.9, 2.75], [2.1, 2.95], [3.9, 2.95], [4.1, 2.2], [4.1, 0.55]], W);
      cabin([[2.1, 1.85], [2.15, 2.75], [3.85, 2.8], [4.08, 1.85]], W + 0.02);
      for (const z of [-3.2, -1.8, -0.4]) trim.push(box('#9e1b1b', [0, 1.6, z], [W + 0.03, 1.6, 1.2])); // persianas laterales
      trim.push(box('#e0e0e0', [0, 0.95, 0], [W + 0.04, 0.18, 8.0]));
      // escalera
      for (const sx of [-0.45, 0.45]) trim.push(box(CH, [sx, 3.05, -1.0], [0.08, 0.1, 6.0]));
      for (let i = 0; i < 12; i++) trim.push(box(CH, [0, 3.05, -3.8 + i * 0.5], [0.9, 0.05, 0.05]));
      for (const sd of [1, -1] as const) decals.push({ text: 'BOMBEROS', bg: '#c62828', fg: '#ffffff', p: [sd * (W / 2 + 0.03), 2.4, -1.0], w: 3.2, h: 0.5, side: sd });
      lightBar(3.0, 3.0, '#ff1744', '#ff1744', 2.0);
      lightsFR(4.11, -4.11, 1.1, 0.95); bumpers(4.13, -4.13, W); mirrors(3.2, 2.3, W);
      break;
    }
    case 'bus': {
      L = 11; W = 2.5; wheelR = 0.5; axle = 3.4;
      body(color, [[-5.5, 0.4], [-5.5, 3.1], [5.3, 3.1], [5.5, 2.8], [5.5, 0.4]], W);
      glass.push(box(GL, [0, 2.05, -0.2], [W + 0.03, 1.15, 10.2]));
      glass.push(box(GL, [0, 1.85, 5.53], [W - 0.2, 1.6, 0.05]));
      trim.push(box('#ffffff', [0, 1.15, 0], [W + 0.03, 0.22, 11]));
      for (const sd of [1, -1] as const) decals.push({ text: 'RUTA URBANA', bg: color, fg: '#ffffff', p: [sd * (W / 2 + 0.03), 0.8, 0], w: 3.2, h: 0.4, side: sd });
      decals.push({ text: 'C12 · CENTRO', bg: '#111111', fg: '#ffb300', p: [0, 2.85, 5.52], w: 1.8, h: 0.28, side: 0 });
      lightsFR(5.51, -5.51, 0.8, 0.95); bumpers(5.53, -5.53, W); mirrors(5.2, 2.4, W);
      break;
    }
  }
  const wheels: { p: V3; r: number }[] = [];
  for (const sx of [-1, 1]) for (const z of [axle, -axle]) wheels.push({ p: [sx * (W / 2 - 0.1), wheelR, z], r: wheelR });
  if (kind === 'bus' || kind === 'bomberos') for (const sx of [-1, 1]) wheels.push({ p: [sx * (W / 2 - 0.1), wheelR, -axle + 1.3], r: wheelR });
  // bajos oscuros
  trim.push(box('#151719', [0, 0.32, 0], [W - 0.2, 0.12, L - 0.4]));
  const b: VehicleBuild = { paint: merge(paint), glass: merge(glass), trim: merge(trim), lamps: merge(lamps), wheels, bars, decals, length: L, width: W, siren };
  cache.set(key, b);
  return b;
}

// ---------------- materiales compartidos ----------------
const MAT = {
  // pintura automotriz: base metalizada + barniz (clearcoat) que refleja el cielo
  paint: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.29, metalness: 0.54, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.2 }),
  glass: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.09, metalness: 0.08, clearcoat: 1, reflectivity: 0.9, envMapIntensity: 1.6 }),
  trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1 }),
  lamps: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.25, toneMapped: false }),
  tire: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.9 }),
  rim: new THREE.MeshStandardMaterial({ color: '#b0b6bb', roughness: 0.3, metalness: 0.8 }),
};
const TIRE = new THREE.CylinderGeometry(1, 1, 0.28, 20).rotateZ(Math.PI / 2);
const RIM = new THREE.CylinderGeometry(0.62, 0.62, 0.28, 12).rotateZ(Math.PI / 2);

/** Materiales de luces intermitentes, compartidos por color y fase (todas las barras parpadean al unísono). */
const flashMats = new Map<string, THREE.MeshStandardMaterial>();
function flashMat(color: string, phase: number) {
  const k = color + phase;
  let m = flashMats.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.2, toneMapped: false }); flashMats.set(k, m); }
  return m;
}
let flashFrame = -1;
export function updateFlashers(t: number, frame: number) {
  if (frame === flashFrame) return;
  flashFrame = frame;
  flashMats.forEach((m, k) => {
    const phase = Number(k.slice(-1));
    const on = Math.floor(t * 6 + phase * 1.5) % 3 !== 2 && (Math.floor(t * 2) % 2 === phase);
    m.emissiveIntensity = on ? 6 : 0.15;
  });
}

const decalCache = new Map<string, THREE.MeshBasicMaterial>();
function decalMat(text: string, bg: string, fg: string, w: number, h: number) {
  const key = text + bg + fg;
  let m = decalCache.get(key);
  if (m) return m;
  const c = document.createElement('canvas');
  const ratio = w / h;
  c.height = 64; c.width = Math.min(1024, Math.round(64 * ratio));
  const g = c.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg; g.font = `800 ${text.length < 3 ? 56 : 44}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2, c.width - 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
  decalCache.set(key, m);
  return m;
}
const PLANE = new THREE.PlaneGeometry(1, 1);

export interface VehicleProps { kind: VehicleKind; color?: string; lightsOn?: boolean; detail?: boolean }

/** Modelo de vehículo. Las ruedas giran si se pasa `wheelSpin` (radianes acumulados) mediante userData. */
export const Vehicle = forwardRef<THREE.Group, VehicleProps & { flashing?: boolean }>(function Vehicle({ kind, color, detail = false, flashing = false }, ref) {
  const alloy = useDetails(detail)?.Alloy;
  const B = useMemo(() => buildVehicle(kind, color), [kind, color]);
  useFrame((state) => { if (B.bars.length) updateFlashers(state.clock.elapsedTime, state.gl.info.render.frame); });
  return (
    <group ref={ref}>
      <mesh geometry={B.paint} material={MAT.paint} castShadow receiveShadow />
      <mesh geometry={B.glass} material={MAT.glass} />
      <mesh geometry={B.trim} material={MAT.trim} castShadow />
      <mesh geometry={B.lamps} material={MAT.lamps} />
      {B.wheels.map((w, i) => (
        <group key={i} name={(w.p[2] > 0 ? 'wheel-front' : 'wheel-rear') + (w.p[0] > 0 ? '-l' : '-r')} position={w.p}>
          <group name="spin">
            <mesh geometry={TIRE} material={MAT.tire} scale={[1, w.r, w.r]} castShadow />
            <mesh geometry={alloy?.geometry ?? RIM} material={alloy?.material ?? MAT.rim} scale={[1, w.r, w.r]} />
          </group>
        </group>
      ))}
      {B.bars.map((b, i) => <mesh key={i} geometry={BOX} material={flashing ? flashMat(b.color, b.phase) : MAT.trim} position={b.p} scale={b.s} />)}
      {B.decals.map((d, i) => {
        const roof = d.side === 0 && d.p[1] > 1.5 && Math.abs(d.p[2]) < 1;
        const ry = d.side === 1 ? Math.PI / 2 : d.side === -1 ? -Math.PI / 2 : roof ? 0 : d.p[2] < 0 ? Math.PI : 0;
        return <mesh key={'d' + i} geometry={PLANE} material={decalMat(d.text, d.bg, d.fg, d.w, d.h)} position={d.p} scale={[d.w, d.h, 1]} rotation={[0, ry, 0]} />;
      })}
      {B.decals.filter((d) => d.side === 0 && d.p[1] > 1.5 && Math.abs(d.p[2]) < 1).map((d, i) => (
        <mesh key={'db' + i} geometry={PLANE} material={decalMat(d.text, d.bg, d.fg, d.w, d.h)} position={[d.p[0], d.p[1], d.p[2] - 0.29]} scale={[d.w, d.h, 1]} rotation={[0, Math.PI, 0]} />
      ))}
    </group>
  );
});

/** Gira las ruedas de un vehículo (y orienta las delanteras). */
export function spinWheels(root: THREE.Object3D | null, dist: number, steer = 0) {
  if (!root) return;
  root.traverse((o) => {
    if (!o.name.startsWith('wheel-')) return;
    const spin = o.children[0];
    const r = (spin.children[0] as THREE.Mesh).scale.y;
    spin.rotation.x += dist / r;
    if (o.name.startsWith('wheel-front')) o.rotation.y = steer;
  });
}
