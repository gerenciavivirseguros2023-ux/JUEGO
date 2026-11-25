// Mobiliario y elementos arquitectónicos detallados (oficinas, hotel, clínica, comercio).
// Geometría procedural con bordes redondeados + materiales PBR procedurales.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { pbr, isLowShading } from './textures';
import { world } from '../game/world';

type V3 = [number, number, number];

const rbCache = new Map<string, THREE.BufferGeometry>();
export function rbox(w: number, h: number, d: number, r = 0.04, seg = 2) {
  const k = [w, h, d, r, seg].map((v) => v.toFixed(3)).join('|');
  let g = rbCache.get(k);
  if (!g) { g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2)); rbCache.set(k, g); }
  return g;
}

const mcache = new Map<string, THREE.Material>();
export function M(key: string, make: () => THREE.Material) {
  let m = mcache.get(key);
  if (!m) { m = make(); mcache.set(key, m); }
  return m;
}
export const MAT = {
  std: (c: string, rough = 0.6, metal = 0) => isLowShading() ? M(`l${c}`, () => new THREE.MeshLambertMaterial({ color: c })) : M(`s${c}${rough}${metal}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal })),
  fabric: (c: string) => M(`f${c}${isLowShading() ? 'l' : ''}`, () => pbr('fabric', [3, 3], { tint: c, normalScale: 0.5 }).clone()),
  glass: (tint = '#cfe8ef', opacity = 0.2) => M(`g${tint}${opacity}`, () => new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.04, metalness: 0, transparent: true, opacity, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide })),
  chrome: () => M('chrome', () => new THREE.MeshStandardMaterial({ color: '#d7dde2', roughness: 0.18, metalness: 1 })),
  blackMetal: () => M('bmetal', () => new THREE.MeshStandardMaterial({ color: '#2a2d31', roughness: 0.35, metalness: 0.8 })),
  emissive: (c: string, i = 1.5) => M(`e${c}${i}`, () => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.4 })),
  wood: () => pbr('wood', [1, 1]),
  woodDark: () => pbr('woodDark', [1, 1]),
};

function Mesh({ g, m, p = [0, 0, 0], r, s, shadow = true }: { g: THREE.BufferGeometry; m: THREE.Material; p?: V3; r?: V3; s?: V3; shadow?: boolean }) {
  return <mesh geometry={g} material={m} position={p} rotation={r} scale={s} castShadow={shadow} receiveShadow />;
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 20);
const SPH = new THREE.SphereGeometry(0.5, 16, 12);

export function Sofa({ p, rot = 0, color = '#5c6b73', seats = 3 }: { p: V3; rot?: number; color?: string; seats?: number }) {
  const w = seats * 0.72 + 0.3;
  const fab = MAT.fabric(color);
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Mesh g={rbox(w, 0.36, 0.9, 0.06)} m={fab} p={[0, 0.26, 0]} />
      <Mesh g={rbox(w, 0.5, 0.2, 0.07)} m={fab} p={[0, 0.62, -0.36]} />
      {[-1, 1].map((sx) => <Mesh key={sx} g={rbox(0.18, 0.56, 0.9, 0.07)} m={fab} p={[sx * (w / 2 - 0.09), 0.38, 0]} />)}
      {Array.from({ length: seats }, (_, i) => (
        <group key={i} position={[-w / 2 + 0.15 + 0.36 + i * 0.72, 0, 0]}>
          <Mesh g={rbox(0.68, 0.14, 0.66, 0.06)} m={fab} p={[0, 0.5, 0.07]} />
          <Mesh g={rbox(0.62, 0.42, 0.14, 0.06)} m={fab} p={[0, 0.74, -0.22]} r={[-0.12, 0, 0]} />
        </group>
      ))}
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Mesh key={`${sx}${sz}`} g={CYL} m={MAT.blackMetal()} p={[sx * (w / 2 - 0.12), 0.04, sz * 0.36]} s={[0.04, 0.08, 0.04]} />))}
    </group>
  );
}

export function Armchair({ p, rot = 0, color = '#b07a4f' }: { p: V3; rot?: number; color?: string }) {
  return <Sofa p={p} rot={rot} color={color} seats={1} />;
}

export function CoffeeTable({ p, w = 1.2, d = 0.6, glass = true }: { p: V3; w?: number; d?: number; glass?: boolean }) {
  return (
    <group position={p}>
      <Mesh g={rbox(w, 0.03, d, 0.012)} m={glass ? MAT.glass('#b8d6dc', 0.45) : MAT.woodDark()} p={[0, 0.42, 0]} />
      <Mesh g={rbox(w * 0.9, 0.025, d * 0.85, 0.01)} m={MAT.woodDark()} p={[0, 0.16, 0]} />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Mesh key={`${sx}${sz}`} g={CYL} m={MAT.blackMetal()} p={[sx * (w / 2 - 0.06), 0.21, sz * (d / 2 - 0.06)]} s={[0.025, 0.42, 0.025]} />))}
    </group>
  );
}

export function OfficeChair({ p, rot = 0, color = '#2f3a40' }: { p: V3; rot?: number; color?: string }) {
  return (
    <group position={p} rotation={[0, rot, 0]}>
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return <group key={i}><Mesh g={BOX} m={MAT.blackMetal()} p={[Math.sin(a) * 0.17, 0.06, Math.cos(a) * 0.17]} r={[0, a, 0]} s={[0.04, 0.03, 0.34]} /><Mesh g={SPH} m={MAT.std('#111')} p={[Math.sin(a) * 0.32, 0.03, Math.cos(a) * 0.32]} s={[0.05, 0.05, 0.05]} /></group>;
      })}
      <Mesh g={CYL} m={MAT.chrome()} p={[0, 0.26, 0]} s={[0.04, 0.36, 0.04]} />
      <Mesh g={rbox(0.5, 0.08, 0.48, 0.035)} m={MAT.fabric(color)} p={[0, 0.48, 0]} />
      <Mesh g={rbox(0.46, 0.55, 0.07, 0.035)} m={MAT.fabric(color)} p={[0, 0.82, -0.25]} r={[-0.1, 0, 0]} />
      {[-1, 1].map((sx) => <Mesh key={sx} g={rbox(0.05, 0.04, 0.3, 0.015)} m={MAT.std('#222')} p={[sx * 0.27, 0.66, -0.02]} />)}
    </group>
  );
}

export function SideChair({ p, rot = 0, color = '#c9b8a2' }: { p: V3; rot?: number; color?: string }) {
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Mesh g={rbox(0.46, 0.06, 0.46, 0.025)} m={MAT.fabric(color)} p={[0, 0.46, 0]} />
      <Mesh g={rbox(0.44, 0.4, 0.05, 0.025)} m={MAT.fabric(color)} p={[0, 0.72, -0.21]} r={[-0.08, 0, 0]} />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Mesh key={`${sx}${sz}`} g={CYL} m={MAT.blackMetal()} p={[sx * 0.19, 0.22, sz * 0.19]} s={[0.022, 0.45, 0.022]} />))}
    </group>
  );
}

export function Desk({ p, rot = 0, w = 1.6, d = 0.75, computer = true, screenColor = '#1e88e5' }: { p: V3; rot?: number; w?: number; d?: number; computer?: boolean; screenColor?: string }) {
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Mesh g={rbox(w, 0.04, d, 0.015)} m={MAT.wood()} p={[0, 0.74, 0]} />
      {[-1, 1].map((sx) => <Mesh key={sx} g={BOX} m={MAT.std('#e6e8ea', 0.4)} p={[sx * (w / 2 - 0.03), 0.37, 0]} s={[0.04, 0.72, d - 0.05]} />)}
      <Mesh g={BOX} m={MAT.std('#e6e8ea', 0.4)} p={[0, 0.45, -d / 2 + 0.03]} s={[w - 0.08, 0.5, 0.02]} />
      {computer && <Monitor p={[0, 0.76, -d / 2 + 0.2]} color={screenColor} />}
      {computer && <Mesh g={rbox(0.44, 0.02, 0.14, 0.006)} m={MAT.std('#cfd3d6', 0.5)} p={[0, 0.77, 0.08]} />}
      {computer && <Mesh g={rbox(0.07, 0.02, 0.1, 0.01)} m={MAT.std('#cfd3d6', 0.5)} p={[0.32, 0.77, 0.1]} />}
    </group>
  );
}

const screenTex = new Map<string, THREE.CanvasTexture>();
function uiScreen(color: string) {
  let t = screenTex.get(color);
  if (t) return t;
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0f1a14'; g.fillRect(0, 0, 256, 160);
  g.fillStyle = color; g.fillRect(0, 0, 256, 22);
  g.fillStyle = '#ffffff'; g.font = 'bold 12px system-ui'; g.fillText('Vivir Seguros · Asesoría', 8, 15);
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#26352d' : '#1c2a22'; g.fillRect(8, 30 + i * 20, 160, 16); g.fillStyle = '#9fd8b4'; g.fillRect(12, 35 + i * 20, 40 + ((i * 37) % 90), 6); }
  g.fillStyle = '#008330'; [50, 80, 35, 95, 60].forEach((h, i) => g.fillRect(180 + i * 13, 150 - h, 9, h));
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  screenTex.set(color, t);
  return t;
}

export function Monitor({ p, color = '#1e88e5', rot = 0 }: { p: V3; color?: string; rot?: number }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: uiScreen(color), emissive: '#ffffff', emissiveMap: uiScreen(color), emissiveIntensity: 0.9, roughness: 0.3 }), [color]);
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Mesh g={rbox(0.2, 0.015, 0.14, 0.006)} m={MAT.blackMetal()} p={[0, 0.008, 0]} />
      <Mesh g={BOX} m={MAT.blackMetal()} p={[0, 0.16, -0.02]} s={[0.04, 0.3, 0.02]} />
      <Mesh g={rbox(0.6, 0.36, 0.025, 0.01)} m={MAT.std('#16181b', 0.3)} p={[0, 0.37, 0]} />
      <mesh geometry={BOX} material={mat} position={[0, 0.37, 0.0135]} scale={[0.56, 0.32, 0.002]} />
    </group>
  );
}

/** Planta de interior con hojas que se mecen suavemente. */
export function Plant({ p, size = 1, pot = '#e8e4dc' }: { p: V3; size?: number; pot?: string }) {
  const g = useRef<THREE.Group>(null!);
  const leaves = useMemo(() => {
    const out: { pos: V3; rot: V3; s: number }[] = [];
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4;
      const h = 0.45 + (i % 6) * 0.12;
      out.push({ pos: [Math.cos(a) * 0.08, h, Math.sin(a) * 0.08], rot: [0.9 + (i % 3) * 0.2, a, 0], s: 0.7 + (i % 4) * 0.12 });
    }
    return out;
  }, []);
  const leafGeo = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.quadraticCurveTo(0.09, 0.18, 0, 0.42); sh.quadraticCurveTo(-0.09, 0.18, 0, 0);
    const base = new THREE.ShapeGeometry(sh, 5);
    const parts = leaves.map((l, i) => {
      const g = base.clone();
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...l.pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...l.rot)), new THREE.Vector3(l.s, l.s, l.s)));
      const c = new THREE.Color(i % 2 ? '#2f6f3a' : '#3f8a45').convertSRGBToLinear();
      const n = g.getAttribute('position').count;
      const col = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) col.set([c.r, c.g, c.b], k * 3);
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      return g;
    });
    return mergeGeometries(parts, false)!;
  }, [leaves]);
  const leafMat = M('leafv', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }));
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    g.current.rotation.z = Math.sin(t * 0.9 + p[0]) * 0.025;
    g.current.rotation.x = Math.cos(t * 0.7 + p[2]) * 0.02;
  });
  return (
    <group position={p} scale={size}>
      <Mesh g={CYL} m={MAT.std(pot, 0.5)} p={[0, 0.2, 0]} s={[0.36, 0.4, 0.36]} />
      <Mesh g={CYL} m={MAT.std('#3b2a1f', 0.95)} p={[0, 0.395, 0]} s={[0.32, 0.02, 0.32]} />
      <group ref={g} position={[0, 0.38, 0]} userData={{ noBatch: true }}>
        <Mesh g={CYL} m={MAT.std('#5b4a32', 0.9)} p={[0, 0.3, 0]} s={[0.025, 0.6, 0.025]} />
        <mesh geometry={leafGeo} material={leafMat} castShadow />
      </group>
    </group>
  );
}

export function FloorLamp({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <Mesh g={CYL} m={MAT.blackMetal()} p={[0, 0.015, 0]} s={[0.3, 0.03, 0.3]} />
      <Mesh g={CYL} m={MAT.blackMetal()} p={[0, 0.8, 0]} s={[0.025, 1.6, 0.025]} />
      <Mesh g={new THREE.CylinderGeometry(0.16, 0.24, 0.3, 20, 1, true)} m={M('shade', () => new THREE.MeshStandardMaterial({ color: '#f3ead9', emissive: '#ffe2b0', emissiveIntensity: 0.6, side: THREE.DoubleSide, roughness: 0.8 }))} p={[0, 1.6, 0]} />
    </group>
  );
}

export function PendantLamp({ p, len = 0.9 }: { p: V3; len?: number }) {
  return (
    <group position={p}>
      <Mesh g={CYL} m={MAT.blackMetal()} p={[0, -len / 2, 0]} s={[0.008, len, 0.008]} shadow={false} />
      <Mesh g={new THREE.ConeGeometry(0.22, 0.22, 20, 1, true)} m={M('pend', () => new THREE.MeshStandardMaterial({ color: '#1e2124', roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }))} p={[0, -len - 0.08, 0]} shadow={false} />
      <Mesh g={SPH} m={MAT.emissive('#fff3d6', 3)} p={[0, -len - 0.14, 0]} s={[0.1, 0.1, 0.1]} shadow={false} />
    </group>
  );
}

export function Bookshelf({ p, rot = 0, w = 2, h = 2.2, seed = 1 }: { p: V3; rot?: number; w?: number; h?: number; seed?: number }) {
  const books = useMemo(() => {
    const out: { x: number; y: number; w: number; h: number; c: string; tilt: number }[] = [];
    const cols = ['#00602a', '#6b4a2f', '#c9b8a2', '#2f4b7c', '#8a8d91', '#a33b2f', '#e0d7c6', '#008330'];
    let r = seed * 97;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    for (let shelf = 0; shelf < 4; shelf++) {
      let x = -w / 2 + 0.06;
      while (x < w / 2 - 0.1) {
        if (rnd() < 0.08) { x += 0.2; continue; }
        const bw = 0.03 + rnd() * 0.04;
        out.push({ x: x + bw / 2, y: 0.08 + shelf * (h / 4.2), w: bw, h: 0.22 + rnd() * 0.12, c: cols[Math.floor(rnd() * cols.length)], tilt: rnd() < 0.05 ? 0.25 : 0 });
        x += bw + 0.004;
      }
    }
    return out;
  }, [w, h, seed]);
  const inst = useRef<THREE.InstancedMesh>(null!);
  useEffect(() => {
    const m = new THREE.Matrix4(), c = new THREE.Color();
    books.forEach((b, i) => {
      m.compose(new THREE.Vector3(b.x, b.y + b.h / 2, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, b.tilt)), new THREE.Vector3(b.w, b.h, 0.22));
      inst.current.setMatrixAt(i, m);
      inst.current.setColorAt(i, c.set(b.c));
    });
    inst.current.instanceMatrix.needsUpdate = true;
    if (inst.current.instanceColor) inst.current.instanceColor.needsUpdate = true;
  }, [books]);
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Mesh g={BOX} m={MAT.woodDark()} p={[0, h / 2, -0.15]} s={[w, h, 0.03]} />
      {[-1, 1].map((sx) => <Mesh key={sx} g={BOX} m={MAT.woodDark()} p={[sx * w / 2, h / 2, 0]} s={[0.04, h, 0.32]} />)}
      {Array.from({ length: 5 }, (_, i) => <Mesh key={i} g={BOX} m={MAT.woodDark()} p={[0, 0.04 + i * (h / 4.2), 0]} s={[w, 0.03, 0.32]} />)}
      <instancedMesh ref={inst} args={[BOX, M('books', () => new THREE.MeshStandardMaterial({ roughness: 0.7 })), books.length]} castShadow />
    </group>
  );
}

/** Pantalla grande con contenido dinámico en canvas (se actualiza por intervalos). */
export function InfoScreen({ p, rot = 0, w = 2.4, h = 1.35, draw, interval = 4000 }: { p: V3; rot?: number; w?: number; h?: number; draw: (g: CanvasRenderingContext2D, W: number, H: number, tick: number) => void; interval?: number }) {
  const { tex, cv } = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = 768; cv.height = Math.round(768 * (h / w));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, cv };
  }, [w, h]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.85, roughness: 0.25 }), [tex]);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    let tick = 0;
    const render = () => { const g = cv.getContext('2d')!; drawRef.current(g, cv.width, cv.height, tick++); tex.needsUpdate = true; };
    render();
    const id = setInterval(render, interval);
    return () => clearInterval(id);
  }, [cv, tex, interval]);
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Mesh g={rbox(w + 0.08, h + 0.08, 0.06, 0.015)} m={MAT.std('#141618', 0.3, 0.3)} />
      <mesh geometry={BOX} material={mat} position={[0, 0, 0.031]} scale={[w, h, 0.002]} />
    </group>
  );
}

/** Puerta de vidrio corrediza que se abre al acercarse el jugador. */
export function SlidingDoor({ p, w = 3.2, h = 2.4, rot = 0, frame = '#2a2d31' }: { p: V3; w?: number; h?: number; rot?: number; frame?: string }) {
  const L = useRef<THREE.Group>(null!), R = useRef<THREE.Group>(null!);
  const open = useRef(0);
  useFrame((_, dt) => {
    const d = Math.hypot(world.player.x - p[0], world.player.z - p[2]);
    const target = d < 3.2 ? 1 : 0;
    open.current += (target - open.current) * Math.min(1, dt * 4);
    L.current.position.x = -w / 4 - open.current * (w / 2 - 0.1);
    R.current.position.x = w / 4 + open.current * (w / 2 - 0.1);
  });
  const leaf = (
    <>
      <Mesh g={BOX} m={MAT.glass('#cfe8ef', 0.25)} s={[w / 2 - 0.04, h - 0.06, 0.02]} p={[0, h / 2, 0]} shadow={false} />
      <Mesh g={BOX} m={MAT.std(frame, 0.4, 0.6)} s={[w / 2, 0.05, 0.05]} p={[0, h - 0.025, 0]} />
      <Mesh g={BOX} m={MAT.std(frame, 0.4, 0.6)} s={[w / 2, 0.05, 0.05]} p={[0, 0.025, 0]} />
      <Mesh g={BOX} m={MAT.chrome()} s={[0.02, 0.5, 0.04]} p={[0, h * 0.45, 0.03]} />
    </>
  );
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <group ref={L} userData={{ noBatch: true }}>{leaf}</group>
      <group ref={R} userData={{ noBatch: true }}>{leaf}</group>
      <Mesh g={BOX} m={MAT.std(frame, 0.4, 0.6)} s={[w + 0.2, 0.18, 0.18]} p={[0, h + 0.09, 0]} />
    </group>
  );
}

/** Ventanal con marco y paisaje urbano exterior. */
export function CityWindow({ p, rot = 0, w = 4, h = 2.2, sill = 0.5 }: { p: V3; rot?: number; w?: number; h?: number; sill?: number }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const g = c.getContext('2d')!;
    const sky = g.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, '#8ec5e8'); sky.addColorStop(1, '#e6f1f6');
    g.fillStyle = sky; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#7d9a6a'; g.beginPath(); g.moveTo(0, 170); for (let x = 0; x <= 512; x += 32) g.lineTo(x, 150 - Math.sin(x / 70) * 25); g.lineTo(512, 256); g.lineTo(0, 256); g.fill();
    let r = 7; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    for (let x = 0; x < 512; x += 26 + rnd() * 20) {
      const bh = 60 + rnd() * 120, bw = 22 + rnd() * 30;
      g.fillStyle = ['#b9c3cb', '#d7d2c8', '#9fb0bd', '#c8b9a6'][Math.floor(rnd() * 4)];
      g.fillRect(x, 256 - bh, bw, bh);
      g.fillStyle = 'rgba(40,60,80,.35)';
      for (let y = 256 - bh + 6; y < 250; y += 10) for (let xx = x + 3; xx < x + bw - 4; xx += 7) g.fillRect(xx, y, 4, 5);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), [tex]);
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <mesh geometry={BOX} material={mat} position={[0, sill + h / 2, -0.012]} scale={[w, h, 0.004]} />
      <Mesh g={BOX} m={MAT.glass('#e0f2f7', 0.12)} p={[0, sill + h / 2, 0.01]} s={[w, h, 0.004]} shadow={false} />
      {[0, 1, 2, 3].map((i) => <Mesh key={i} g={BOX} m={MAT.std('#2a2d31', 0.4, 0.5)} p={[-w / 2 + (i * w) / 3, sill + h / 2, 0]} s={[0.06, h, 0.08]} />)}
      {[0, 1].map((i) => <Mesh key={i} g={BOX} m={MAT.std('#2a2d31', 0.4, 0.5)} p={[0, sill + i * h, 0]} s={[w + 0.06, 0.06, 0.08]} />)}
    </group>
  );
}

export function Rug({ p, w = 3, d = 2, color = '#7c6f64', rot = 0 }: { p: V3; w?: number; d?: number; color?: string; rot?: number }) {
  return <Mesh g={rbox(w, 0.015, d, 0.006)} m={pbr('carpet', [w / 1.5, d / 1.5], { tint: color })} p={[p[0], 0.008, p[2]]} r={[0, rot, 0]} />;
}

export function GlassWall({ a, b, h = 2.7, mullion = 1.2 }: { a: [number, number]; b: [number, number]; h?: number; mullion?: number }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const n = Math.max(1, Math.round(len / mullion));
  return (
    <group position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation={[0, -ang, 0]}>
      <Mesh g={BOX} m={MAT.glass('#d8eef3', 0.16)} p={[0, h / 2, 0]} s={[len, h, 0.02]} shadow={false} />
      {Array.from({ length: n + 1 }, (_, i) => <Mesh key={i} g={BOX} m={MAT.std('#30343a', 0.4, 0.6)} p={[-len / 2 + (i * len) / n, h / 2, 0]} s={[0.04, h, 0.06]} />)}
      <Mesh g={BOX} m={MAT.std('#30343a', 0.4, 0.6)} p={[0, h, 0]} s={[len, 0.06, 0.08]} />
      <Mesh g={BOX} m={MAT.std('#30343a', 0.4, 0.6)} p={[0, 0.03, 0]} s={[len, 0.06, 0.08]} />
      <Mesh g={BOX} m={MAT.emissive('#008330', 0.6)} p={[0, 1.15, 0.012]} s={[len, 0.06, 0.004]} shadow={false} />
    </group>
  );
}

export function WallArt({ p, rot = 0, w = 1.2, h = 0.8, seed = 1 }: { p: V3; rot?: number; w?: number; h?: number; seed?: number }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 170;
    const g = c.getContext('2d')!;
    let r = seed * 131; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    g.fillStyle = '#f2ede4'; g.fillRect(0, 0, 256, 170);
    const pal = ['#008330', '#6b4a2f', '#c9b8a2', '#3f6f5a', '#d9c7a7', '#24433a'];
    for (let i = 0; i < 7; i++) { g.fillStyle = pal[Math.floor(rnd() * pal.length)]; g.globalAlpha = 0.85; g.beginPath(); g.arc(rnd() * 256, rnd() * 170, 20 + rnd() * 60, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [seed]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), [tex]);
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Mesh g={rbox(w + 0.06, h + 0.06, 0.035, 0.01)} m={MAT.woodDark()} />
      <mesh geometry={BOX} material={mat} position={[0, 0, 0.019]} scale={[w, h, 0.002]} />
    </group>
  );
}

export function CeilingPanel({ p, w = 1.2, d = 0.3 }: { p: V3; w?: number; d?: number }) {
  return <mesh geometry={BOX} material={MAT.emissive('#fffaf0', 2.2)} position={p} scale={[w, 0.02, d]} />;
}

export function MeetingTable({ p, w = 3, d = 1.2, rot = 0 }: { p: V3; w?: number; d?: number; rot?: number }) {
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Mesh g={rbox(w, 0.05, d, 0.02)} m={MAT.wood()} p={[0, 0.75, 0]} />
      {[-1, 1].map((sx) => <Mesh key={sx} g={rbox(0.08, 0.72, d * 0.7, 0.02)} m={MAT.blackMetal()} p={[sx * (w / 2 - 0.4), 0.37, 0]} />)}
      {Array.from({ length: Math.floor(w / 0.8) }, (_, i) => [-1, 1].map((sz) => <SideChair key={`${i}${sz}`} p={[-w / 2 + 0.5 + i * 0.8, 0, sz * (d / 2 + 0.35)]} rot={sz > 0 ? Math.PI : 0} color="#5a6e6a" />))}
    </group>
  );
}
