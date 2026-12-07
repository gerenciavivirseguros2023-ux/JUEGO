// Biblioteca de sitios emblemáticos procedurales para las capitales: catedrales, monumentos, cerros con
// estatuas, volcanes, metrocable, murallas, puentes, muelles, palafitos, cafetales, etc. Cada pieza es una
// representación simplificada y reconocible, no una réplica exacta.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GEO, Label } from './kit';
import { MAT } from './furniture';
import { pbr } from './textures';
import { B, C, Slab, Palm, Boat, CableBridge } from './baqParts';
import type { Landmark } from '../game/content/capitals';

type V3 = [number, number, number];
const bronze = () => MAT.std('#5d4a2e', 0.4, 0.7);
const stone = (tint = '#d8d2c4') => pbr('concrete', [2, 2], { tint });
const SPH = GEO.sphere;

/** Letrero con el nombre del sitio (poste y tablero legible). */
export function Sign({ x, z, text, yaw = 0, color = '#1b5e20' }: { x: number; z: number; text: string; yaw?: number; color?: string }) {
  const w = Math.min(9, 1.2 + text.length * 0.2);
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      {[-w / 2 + 0.2, w / 2 - 0.2].map((dx) => <C key={dx} p={[dx, 1.2, 0]} s={[0.1, 2.4, 0.1]} m={MAT.blackMetal()} />)}
      <B p={[0, 2.2, 0]} s={[w, 0.7, 0.08]} m={MAT.std(color, 0.5)} />
      <Label text={text} p={[0, 2.2, 0.05]} w={w - 0.2} h={0.6} bg={color} fg="#ffffff" />
      <Label text={text} p={[0, 2.2, -0.05]} w={w - 0.2} h={0.6} bg={color} fg="#ffffff" r={[0, Math.PI, 0]} />
    </group>
  );
}

/** Figura humana estilizada (esculturas y estatuas). */
function Figure({ m, h = 3, dress = false, arms = 'down' }: { m: THREE.Material; h?: number; dress?: boolean; arms?: 'down' | 'open' | 'up' }) {
  const k = h / 3;
  return (
    <group scale={[k, k, k]}>
      {dress ? <mesh geometry={GEO.cone} material={m} position={[0, 0.9, 0]} scale={[1, 1.8, 1]} castShadow />
        : [-0.18, 0.18].map((x) => <C key={x} p={[x, 0.7, 0]} s={[0.22, 1.4, 0.22]} m={m} />)}
      <B p={[0, 1.85, 0]} s={[0.7, 1, 0.38]} m={m} />
      <mesh geometry={SPH} material={m} position={[0, 2.62, 0]} scale={[0.42, 0.5, 0.42]} castShadow />
      {[-1, 1].map((s) => (
        <B key={s} p={arms === 'open' ? [s * 0.85, 2.15, 0] : arms === 'up' ? [s * 0.45, 2.7, 0] : [s * 0.45, 1.8, 0]}
          s={arms === 'open' ? [1.1, 0.18, 0.18] : [0.18, 0.95, 0.18]} r={arms === 'up' ? [0, 0, s * -0.3] : undefined} m={m} />
      ))}
    </group>
  );
}

// ---------------- iglesias ----------------
export function Cathedral({ x, z, yaw = 0, style = 'colonial', color = '#efe3c8', label }: { x: number; z: number; yaw?: number; style?: Landmark['style']; color?: string; label: string }) {
  const wall = style === 'brick' ? pbr('brick', [8, 6]) : pbr('plaster', [6, 5], { tint: color });
  const trim = MAT.std(style === 'gothic' ? '#bdb5a5' : '#c9b48a', 0.7);
  const roof = MAT.std(style === 'white' ? '#c08a5a' : '#8d6e63', 0.8);
  const W = 18, D = 26, H = 15;
  const tower = (tx: number) => {
    if (style === 'gothic') return (
      <group key={tx} position={[tx, 0, D / 2 - 3]}>
        <B p={[0, 13, 0]} s={[5, 26, 5]} m={wall} />
        <mesh geometry={GEO.cone} material={trim} position={[0, 34, 0]} rotation={[0, Math.PI / 4, 0]} scale={[5.5, 16, 5.5]} castShadow />
        {[8, 16, 22].map((y) => <B key={y} p={[0, y, 2.52]} s={[1.4, 3, 0.1]} m={MAT.glass('#4f6b7a', 0.85)} />)}
      </group>
    );
    return (
      <group key={tx} position={[tx, 0, D / 2 - 2.5]}>
        <B p={[0, 11, 0]} s={[5, 22, 5]} m={wall} />
        <B p={[0, 22.4, 0]} s={[5.6, 0.8, 5.6]} m={trim} />
        <B p={[0, 25, 0]} s={[3.8, 4.4, 3.8]} m={wall} />
        <B p={[0, 25, 1.92]} s={[1.6, 2.6, 0.1]} m={MAT.std('#3e2723', 0.8)} />
        {style === 'white' || style === 'colonial'
          ? <mesh geometry={SPH} material={style === 'white' ? MAT.std('#e9e4da', 0.6) : roof} position={[0, 27.6, 0]} scale={[3.8, 3.6, 3.8]} castShadow />
          : <mesh geometry={GEO.cone} material={roof} position={[0, 29, 0]} rotation={[0, Math.PI / 4, 0]} scale={[4.4, 5, 4.4]} castShadow />}
        <B p={[0, 30.5, 0]} s={[0.15, 2, 0.15]} m={MAT.blackMetal()} />
        <B p={[0, 30.8, 0]} s={[0.9, 0.15, 0.15]} m={MAT.blackMetal()} />
      </group>
    );
  };
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      {style === 'modern' ? (
        <>
          {/* nave en forma de A (catedrales modernas) */}
          <mesh geometry={GEO.cyl6} material={wall} position={[0, 7, 0]} rotation={[Math.PI / 2, Math.PI / 6, 0]} scale={[16, D, 18]} castShadow receiveShadow />
          <B p={[W / 2 + 4, 13, D / 2 - 4]} s={[3, 26, 3]} m={wall} />
          <B p={[W / 2 + 4, 27, D / 2 - 4]} s={[0.3, 3, 0.3]} m={MAT.blackMetal()} />
          <B p={[W / 2 + 4, 27.6, D / 2 - 4]} s={[1.6, 0.3, 0.3]} m={MAT.blackMetal()} />
          <B p={[0, 5, D / 2 + 0.05]} s={[6, 9, 0.1]} m={MAT.glass('#5a7fa0', 0.8)} />
        </>
      ) : style === 'tall' ? (
        <>
          <B p={[0, H / 2, 0]} s={[W, H, D]} m={wall} />
          <B p={[0, 25, D / 2 - 5]} s={[8, 50, 8]} m={wall} />
          <mesh geometry={GEO.cone} material={trim} position={[0, 58, D / 2 - 5]} rotation={[0, Math.PI / 4, 0]} scale={[8.5, 16, 8.5]} castShadow />
          {[-1, 1].map((s) => <B key={s} p={[s * 6.5, 14, D / 2 - 2]} s={[3, 28, 3]} m={wall} />)}
          {[12, 22, 32, 42].map((y) => <B key={y} p={[0, y, D / 2 - 0.95]} s={[2, 4, 0.1]} m={MAT.glass('#4f6b7a', 0.85)} />)}
        </>
      ) : (
        <>
          <B p={[0, H / 2, 0]} s={[W, H, D]} m={wall} />
          <mesh geometry={GEO.cone} material={roof} position={[0, H + 3, -1]} rotation={[0, Math.PI / 4, 0]} scale={[W * 1.15, 6, D * 1.1]} castShadow />
          {tower(-W / 2 + 2.5)}{tower(W / 2 - 2.5)}
          {style === 'gothic' && <mesh geometry={GEO.cone} material={trim} position={[0, H + 12, 0]} scale={[3, 14, 3]} castShadow />}
          <mesh geometry={GEO.disc} material={MAT.glass('#c08a3e', 0.85)} position={[0, H - 3.2, D / 2 + 0.06]} scale={[3.2, 3.2, 1]} />
        </>
      )}
      {/* portada */}
      <B p={[0, 3.2, D / 2 + 0.08]} s={[3.6, 6.4, 0.16]} m={MAT.std('#5d4037', 0.7)} />
      <B p={[0, 7.2, D / 2 + 0.2]} s={[6.4, 0.5, 0.4]} m={trim} />
      {[-2.6, 2.6].map((dx) => <C key={dx} p={[dx, 3.6, D / 2 + 0.4]} s={[0.6, 7.2, 0.6]} m={trim} />)}
      <B p={[0, 0.25, D / 2 + 2]} s={[10, 0.5, 4]} m={stone()} />
      <Sign x={8} z={D / 2 + 5} text={label} color="#4e342e" />
    </group>
  );
}

export function Statue({ x, z, label, color = '#5d4a2e', equestrian = false }: { x: number; z: number; label: string; color?: string; equestrian?: boolean }) {
  const m = MAT.std(color, 0.4, 0.6);
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 0.4, 0]} s={[8, 0.8, 8]} m={stone()} />
      <B p={[0, 2.8, 0]} s={[3, 4, equestrian ? 4.6 : 3]} m={stone()} />
      {equestrian ? (
        <group position={[0, 4.8, 0]}>
          <B p={[0, 1.6, 0]} s={[0.9, 1, 2.6]} m={m} />
          <B p={[0, 2.3, 1.4]} s={[0.6, 1.3, 0.6]} r={[0.6, 0, 0]} m={m} />
          <B p={[0, 2.8, 1.85]} s={[0.45, 0.45, 0.9]} r={[0.3, 0, 0]} m={m} />
          {[[-0.3, 0.9], [0.3, 0.9], [-0.3, -0.9], [0.3, -0.9]].map(([lx, lz], i) => <B key={i} p={[lx, 0.6, lz]} s={[0.2, 1.3, 0.2]} r={[i < 2 ? -0.5 : 0, 0, 0]} m={m} />)}
          <group position={[0, 2.1, -0.2]} scale={[0.5, 0.5, 0.5]}><Figure m={m} arms="up" /></group>
        </group>
      ) : <group position={[0, 4.8, 0]}><Figure m={m} h={3.6} /></group>}
      <Label text={label} p={[0, 2.6, 1.55]} w={2.9} h={0.5} bg="#d8d2c4" fg="#3e2723" />
    </group>
  );
}

export function Fountain({ x, z, label }: { x: number; z: number; label: string }) {
  const water = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5fa8c8', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 }), []);
  return (
    <group position={[x, 0, z]}>
      <C p={[0, 0.4, 0]} s={[9, 0.8, 9]} m={stone()} />
      <C p={[0, 0.72, 0]} s={[8.2, 0.1, 8.2]} m={water} />
      <C p={[0, 1.6, 0]} s={[1, 2.4, 1]} m={stone()} />
      <C p={[0, 2.8, 0]} s={[3, 0.3, 3]} m={stone()} />
      <mesh geometry={SPH} material={water} position={[0, 3.4, 0]} scale={[0.8, 1.2, 0.8]} />
      <Sign x={5.5} z={4} text={label} yaw={-0.6} />
    </group>
  );
}

export function ClockTower({ x, z, label }: { x: number; z: number; label: string }) {
  const wall = pbr('plaster', [2, 4], { tint: '#f3d98a' });
  const clock = MAT.std('#fafafa', 0.4);
  return (
    <group position={[x, 0, z]}>
      {[-1, 1].map((s) => <B key={s} p={[s * 3.2, 4, 0]} s={[2.6, 8, 7]} m={wall} />)}
      <B p={[0, 9.5, 0]} s={[9, 3, 7]} m={wall} />
      <B p={[0, 15, 0]} s={[5.2, 8, 5.2]} m={wall} />
      {[[0, 2.62, 0], [0, -2.62, Math.PI]].map(([dx, dz, r], i) => (
        <group key={i} position={[dx, 16, dz]} rotation={[0, r, 0]}>
          <mesh geometry={GEO.disc} material={clock} scale={[3.4, 3.4, 1]} />
          <B p={[0, 0.5, 0.03]} s={[0.12, 1.1, 0.02]} m={MAT.blackMetal()} />
          <B p={[0.4, 0, 0.03]} s={[0.8, 0.1, 0.02]} m={MAT.blackMetal()} />
        </group>
      ))}
      <B p={[0, 19.4, 0]} s={[5.8, 0.8, 5.8]} m={MAT.std('#c9b48a', 0.7)} />
      <mesh geometry={GEO.cyl6} material={wall} position={[0, 21.4, 0]} scale={[3.6, 3.2, 3.6]} />
      <mesh geometry={GEO.cone} material={MAT.std('#c9b48a', 0.7)} position={[0, 24.2, 0]} scale={[3.6, 2.4, 3.6]} />
      <Sign x={6.5} z={5} text={label} yaw={-0.5} color="#6d4c41" />
    </group>
  );
}

// ---------------- cerros, volcanes y horizonte ----------------
function Hill({ r, h, color }: { r: number; h: number; color: string }) {
  return <mesh geometry={SPH} material={MAT.std(color, 0.95)} position={[0, 0, 0]} scale={[r * 2, h * 2, r * 2]} receiveShadow />;
}
export function ChristHill({ x, z }: { x: number; z: number }) {
  const white = MAT.std('#f4f4f2', 0.5);
  return (
    <group position={[x, 0, z]}>
      <Hill r={90} h={70} color="#5f8a45" />
      <group position={[0, 68, 0]} rotation={[0, 0.6, 0]}><Figure m={white} h={26} arms="open" /></group>
    </group>
  );
}
export function CrossesHill({ x, z }: { x: number; z: number }) {
  const white = MAT.std('#f4f4f2', 0.5);
  return (
    <group position={[x, 0, z]}>
      <Hill r={80} h={60} color="#668f4a" />
      {[-12, 0, 12].map((dx, i) => (
        <group key={dx} position={[dx, 58, i === 1 ? -4 : 0]}>
          <B p={[0, 9, 0]} s={[1.6, 18, 1.6]} m={white} />
          <B p={[0, 13, 0]} s={[9, 1.6, 1.6]} m={white} />
        </group>
      ))}
    </group>
  );
}
export function HillChurch({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Hill r={70} h={42} color="#6f9a55" />
      <group position={[0, 41, 0]}>
        <B p={[0, 4, 0]} s={[8, 8, 12]} m={pbr('plaster', [2, 2], { tint: '#fbfaf6' })} />
        <B p={[0, 10, 5]} s={[3, 12, 3]} m={pbr('plaster', [1, 2], { tint: '#fbfaf6' })} />
        <mesh geometry={GEO.cone} material={MAT.std('#b0705a', 0.7)} position={[0, 18, 5]} rotation={[0, Math.PI / 4, 0]} scale={[3.4, 4, 3.4]} />
        {[[-10, -4], [10, -2], [-8, 8], [9, 9]].map(([hx, hz], i) => <B key={i} p={[hx, 2.4, hz]} s={[5, 4.8, 5]} m={MAT.std(['#fbfaf6', '#f2d7b6', '#e9dccb', '#f6e7c1'][i], 0.8)} />)}
      </group>
    </group>
  );
}
export function Volcano({ x, z, snow, smoke }: { x: number; z: number; snow?: boolean; smoke?: boolean }) {
  const g = useRef<THREE.Group>(null!);
  const puffMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#cfcfcf', transparent: true, opacity: 0.55, depthWrite: false }), []);
  useFrame((_, dt) => {
    if (!g.current) return;
    g.current.children.forEach((c, i) => {
      c.position.y += dt * (4 + i);
      c.position.x += dt * 3;
      const s = 14 + (c.position.y - 300) * 0.35;
      c.scale.setScalar(Math.max(10, s));
      if (c.position.y > 420) { c.position.set(0, 300, 0); }
    });
  });
  return (
    <group position={[x, 0, z]} scale={[0.6, 0.6, 0.6]}>
      <mesh geometry={GEO.cone} material={MAT.std('#56604c', 0.95)} position={[0, 150, 0]} scale={[760, 300, 760]} />
      <mesh geometry={GEO.cone} material={MAT.std(snow ? '#f4f6f8' : '#6b5d52', 0.8)} position={[0, 262, 0]} scale={[265, 76, 265]} />
      <C p={[0, 300, 0]} s={[40, 2, 40]} m={MAT.std('#3e3a36', 0.9)} />
      {smoke && <group ref={g} userData={{ noBatch: true }}>{[0, 1, 2, 3].map((i) => <mesh key={i} geometry={SPH} material={puffMat} position={[i * 6, 300 + i * 30, 0]} scale={[14, 14, 14]} />)}</group>}
    </group>
  );
}
export function Mountains({ kind, gapW, gapS }: { kind: 'green' | 'high' | 'low'; gapW?: boolean; gapS?: boolean }) {
  const geo = useMemo(() => {
    const g = new THREE.RingGeometry(170, 520, 160, 20);
    g.rotateX(-Math.PI / 2);
    const p = g.getAttribute('position');
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    const peak = kind === 'high' ? 160 : kind === 'green' ? 95 : 40;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x);
      const t = Math.min(1, (r - 170) / 160);
      let h = t * t * (3 - 2 * t) * peak * (0.75 + Math.sin(a * 6) * 0.2 + Math.sin(a * 15 + 1) * 0.1 + Math.sin(r * 0.04) * 0.1);
      if (gapW && x < -100 && Math.abs(z) < 600) h *= Math.max(0, Math.min(1, (-x - 100) / 300)) < 0.5 ? 0.05 : 0.6;
      if (gapS && z > 100) h *= 0.02;
      p.setY(i, Math.max(-2, h - 2));
      const k = Math.min(1, h / peak);
      c.set('#6f9a55').lerp(new THREE.Color('#3f5f38'), Math.min(1, k * 1.5)).lerp(new THREE.Color('#8a8a6a'), Math.max(0, k - 0.8) * 2);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [kind, gapW, gapS]);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), []);
  return <mesh geometry={geo} material={m} receiveShadow />;
}

/** Selva alrededor de la ciudad (copas instanciadas). */
export function Jungle({ inner = 130, outer = 300, n = 700, skipWest, skipSouth }: { inner?: number; outer?: number; n?: number; skipWest?: boolean; skipSouth?: boolean }) {
  const ref = useRef<THREE.InstancedMesh | null>(null);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2f5d2a', roughness: 0.95 }), []);
  const setRef = (m: THREE.InstancedMesh | null) => {
    if (!m || m.userData.done) return;
    const M = new THREE.Matrix4(), col = new THREE.Color();
    let s = 7;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, r = inner + rnd() * (outer - inner);
      const px = Math.cos(a) * r, pz = Math.sin(a) * r;
      const sc = (skipWest && px < -100) || (skipSouth && pz > 100) ? 0.0001 : 6 + rnd() * 9;
      M.compose(new THREE.Vector3(px, sc * 0.8, pz), new THREE.Quaternion(), new THREE.Vector3(sc, sc * 1.1, sc));
      m.setMatrixAt(i, M); m.setColorAt(i, col.set(['#2f5d2a', '#3b6e30', '#28522a', '#46783a'][i % 4]));
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.userData.done = true; ref.current = m;
  };
  return <instancedMesh ref={setRef} args={[SPH, mat, n]} userData={{ noBatch: true }} />;
}

export function Moriches({ x, z }: { x: number; z: number }) {
  const pts = useMemo(() => Array.from({ length: 40 }, (_, i) => [((i * 53) % 400) - 200, ((i * 97) % 140) - 70] as [number, number]), []);
  return <group position={[x, 0, z]}>{pts.map(([px, pz], i) => <Palm key={i} x={px} z={pz} h={12 + (i % 4) * 2} seed={i} />)}</group>;
}
export function Badlands({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i} geometry={GEO.cone} material={MAT.std(['#b5562d', '#c8703c', '#9e4a2a', '#d08850'][i % 4], 0.95)}
          position={[((i * 47) % 260) - 130, 10, ((i * 31) % 120) - 60]} rotation={[0, i, 0]} scale={[30 + (i % 3) * 14, 20 + (i % 4) * 9, 26 + (i % 2) * 10]} />
      ))}
    </group>
  );
}
export function RockDomes({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      {[[0, 0, 70, 110], [-120, 30, 55, 80], [110, 40, 45, 60]].map(([dx, dz, r, h], i) => <mesh key={i} geometry={SPH} material={MAT.std('#4a4a48', 0.85)} position={[dx, 0, dz]} scale={[r * 2, h * 2, r * 1.6]} />)}
    </group>
  );
}
export function RockArch({ x, z }: { x: number; z: number }) {
  const r = MAT.std('#6d6258', 0.95);
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={SPH} material={MAT.std('#4f7d36', 0.95)} scale={[260, 30, 200]} />
      {[-18, 18].map((dx) => <mesh key={dx} geometry={SPH} material={r} position={[dx, 26, 0]} scale={[22, 60, 20]} />)}
      <mesh geometry={SPH} material={r} position={[0, 56, 0]} scale={[60, 22, 22]} />
    </group>
  );
}
export function Waterfall({ x, z }: { x: number; z: number }) {
  const w = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8f4f8', roughness: 0.3, transparent: true, opacity: 0.85 }), []);
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={SPH} material={MAT.std('#355f2c', 0.95)} scale={[180, 120, 140]} />
      <B p={[0, 40, 66]} s={[40, 80, 8]} m={MAT.std('#5b5248', 0.95)} />
      <B p={[0, 38, 70.5]} s={[8, 76, 0.5]} m={w} shadow={false} />
      <C p={[0, 0.5, 80]} s={[24, 1, 14]} m={MAT.std('#4c8fa8', 0.2)} />
    </group>
  );
}
export function Islet({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={SPH} material={MAT.std('#efe2b8', 0.9)} scale={[70, 4, 50]} />
      {Array.from({ length: 10 }, (_, i) => <Palm key={i} x={((i * 17) % 40) - 20} z={((i * 13) % 26) - 13} h={9 + (i % 3)} seed={i} />)}
    </group>
  );
}

// ---------------- transporte por cable y metro elevado ----------------
export function Metrocable({ x, z }: { x: number; z: number }) {
  const cabins = useRef<THREE.Group>(null!);
  const L = 120;
  const pts = useMemo(() => [[0, 14], [40, 34], [80, 58], [L, 80]] as [number, number][], []);
  const houses = useMemo(() => {
    const out: { p: V3; s: V3; c: string }[] = [];
    let k = 0;
    for (let i = 0; i < 70; i++) {
      const u = (i % 10) / 10, v = Math.floor(i / 10) / 7;
      const hx = u * L + ((i * 13) % 7) - 3, hz = (v - 0.5) * 50;
      out.push({ p: [hx, (hx / L) * 66 + 2.5, hz], s: [5, 5 + (k++ % 3) * 2.4, 5], c: ['#b5562d', '#c96a3a', '#d98055', '#e4a07a', '#efe6d8'][i % 5] });
    }
    return out;
  }, []);
  useFrame((_, dt) => {
    if (!cabins.current) return;
    cabins.current.children.forEach((c) => {
      c.userData.t = ((c.userData.t ?? 0) + dt * 6) % L;
      const t = c.userData.t as number;
      const k = Math.min(pts.length - 2, Math.floor(t / (L / 3)));
      const a = pts[k], b = pts[k + 1], u = (t - a[0]) / (b[0] - a[0]);
      c.position.set(t, a[1] + (b[1] - a[1]) * u - 2.2, c.userData.side);
    });
  });
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI / 2, 0]}>
      {/* ladera con viviendas */}
      <mesh geometry={GEO.box} material={MAT.std('#5f7a42', 0.95)} position={[L / 2, 31, 0]} rotation={[0, 0, Math.atan2(66, L)]} scale={[L * 1.3, 6, 70]} receiveShadow />
      {houses.map((h, i) => <B key={i} p={h.p} s={h.s} m={MAT.std(h.c, 0.85)} />)}
      {pts.map(([px, py], i) => <group key={i}><B p={[px, py / 2, 0]} s={[1.6, py, 1.6]} m={MAT.std('#e0e0e0', 0.5, 0.4)} /><B p={[px, py, 0]} s={[1.2, 0.8, 7]} m={MAT.std('#e0e0e0', 0.5, 0.4)} /></group>)}
      {[-3, 3].map((side) => pts.slice(1).map(([bx, by], i) => {
        const [ax, ay] = pts[i]; const len = Math.hypot(bx - ax, by - ay);
        return <mesh key={side + '-' + i} geometry={GEO.cyl} material={MAT.blackMetal()} position={[(ax + bx) / 2, (ay + by) / 2, side]} rotation={[0, 0, Math.atan2(by - ay, bx - ax) - Math.PI / 2]} scale={[0.08, len, 0.08]} />;
      }))}
      <group ref={cabins} userData={{ noBatch: true }}>
        {Array.from({ length: 8 }, (_, i) => (
          <group key={i} userData={{ t: (i * L) / 8, side: i % 2 ? 3 : -3 }}>
            <B p={[0, 2, 0]} s={[0.12, 2, 0.12]} m={MAT.blackMetal()} />
            <B p={[0, 0, 0]} s={[2.2, 2, 1.8]} m={MAT.std(i % 2 ? '#2e7d32' : '#f5f5f5', 0.4)} />
            <B p={[0, 0.3, 0]} s={[2.25, 0.8, 1.85]} m={MAT.glass('#bcd9e2', 0.5)} />
          </group>
        ))}
      </group>
      <B p={[0, 6, 0]} s={[12, 12, 12]} m={MAT.std('#e0e0e0', 0.5)} />
      <Label text="METROCABLE" p={[6.1, 9, 0]} w={7} h={1} bg="#2e7d32" fg="#ffffff" r={[0, Math.PI / 2, 0]} />
    </group>
  );
}
export function MetroViaduct({ x, z }: { x: number; z: number }) {
  const train = useRef<THREE.Group>(null!);
  const L = 90;
  useFrame(({ clock }) => { if (train.current) train.current.position.x = -L / 2 + ((clock.elapsedTime * 9) % (L + 40)) - 20; });
  return (
    <group position={[x, 0, z]}>
      {Array.from({ length: 6 }, (_, i) => <C key={i} p={[-L / 2 + i * (L / 5), 4.5, 0]} s={[1.6, 9, 1.6]} m={stone('#cfcfcf')} />)}
      <B p={[0, 9.4, 0]} s={[L, 1.2, 7]} m={stone('#d6d6d6')} />
      <group ref={train} position={[0, 11.6, 0]} userData={{ noBatch: true }}>
        {[0, 1, 2].map((i) => (
          <group key={i} position={[-i * 15, 0, 0]}>
            <B p={[0, 0, 0]} s={[14, 3, 3]} m={MAT.std('#eceff1', 0.4)} />
            <B p={[0, 0.4, 0]} s={[14.05, 1, 3.05]} m={MAT.glass('#37474f', 0.7)} />
            <B p={[0, -1.1, 0]} s={[14.05, 0.3, 3.05]} m={MAT.std('#2e7d32', 0.5)} />
          </group>
        ))}
      </group>
      <Sign x={0} z={6} text="Metro de Medellín · Cultura metro" color="#2e7d32" />
    </group>
  );
}

// ---------------- murallas y fortificaciones ----------------
export function CityWall({ x, z }: { x: number; z: number }) {
  const coral = pbr('concrete', [12, 2], { tint: '#cbb68c' });
  const L = 70;
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 3.5, 0]} s={[L, 7, 9]} m={coral} />
      <B p={[0, 7.4, -3.8]} s={[L, 0.8, 1.2]} m={coral} />
      {[-L / 2, -L / 6, L / 6, L / 2].map((gx) => (
        <group key={gx} position={[gx, 7, -4.2]}>
          <C p={[0, 1.5, 0]} s={[2.4, 3, 2.4]} m={coral} />
          <mesh geometry={SPH} material={coral} position={[0, 3.2, 0]} scale={[2.5, 1.6, 2.5]} />
        </group>
      ))}
      {/* rampa para subir a caminar por la muralla */}
      <B p={[L / 2 + 6, 3.4, 0]} r={[0, 0, -0.55]} s={[14, 0.8, 5]} m={coral} />
      <Sign x={0} z={7} text="Murallas de Cartagena" color="#6d4c41" />
    </group>
  );
}
export function Fortress({ x, z }: { x: number; z: number }) {
  const coral = pbr('concrete', [8, 4], { tint: '#c8b07e' });
  return (
    <group position={[x, 0, z]}>
      <Hill r={90} h={30} color="#7d9a55" />
      {[[0, 26, 120, 30], [0, 38, 90, 24], [0, 48, 60, 18], [0, 56, 34, 12]].map(([dx, y, w, h], i) => <B key={i} p={[dx, y, 0]} s={[w, h, w * 0.8]} m={coral} />)}
      <C p={[0, 68, 0]} s={[0.4, 14, 0.4]} m={MAT.blackMetal()} />
      <B p={[3, 72, 0]} s={[6, 1.3, 0.1]} m={MAT.std('#fdd835', 0.6)} />
      <B p={[3, 70.7, 0]} s={[6, 0.65, 0.1]} m={MAT.std('#1e3a8a', 0.6)} />
      <B p={[3, 70.05, 0]} s={[6, 0.65, 0.1]} m={MAT.std('#c62828', 0.6)} />
    </group>
  );
}

// ---------------- puentes ----------------
export function StoneBridge({ x, z, label }: { x: number; z: number; label: string }) {
  const brick = pbr('brick', [8, 2]);
  const water = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4c7f8f', roughness: 0.2 }), []);
  return (
    <group position={[x, 0, z]}>
      <Slab x0={-30} x1={30} z0={-4} z1={4} y={-0.3} m={water} />
      <Slab x0={-30} x1={30} z0={-6} z1={-4} y={0.02} m={MAT.std('#6f9a55', 0.95)} />
      <Slab x0={-30} x1={30} z0={4} z1={6} y={0.02} m={MAT.std('#6f9a55', 0.95)} />
      <group rotation={[0, Math.PI / 2, 0]}>
        {Array.from({ length: 5 }, (_, i) => <B key={i} p={[0, 1.6, -12 + i * 6]} s={[4, 3.2, 1.6]} m={brick} />)}
        <B p={[0, 3.6, 0]} s={[4.4, 0.8, 30]} m={brick} />
        {[-2, 2].map((s) => <B key={s} p={[s, 4.4, 0]} s={[0.4, 0.8, 30]} m={brick} />)}
      </group>
      <Sign x={8} z={8} text={label} color="#6d4c41" />
    </group>
  );
}
export function IntlBridge({ edge, z, label }: { edge: number; z: number; label: string }) {
  const m = stone('#cfcfcf');
  return (
    <group>
      <B p={[edge - 90, 4, z]} s={[180, 1.2, 12]} m={m} />
      {[-1, 1].map((s) => <B key={s} p={[edge - 90, 5.1, z + s * 5.8]} s={[180, 1, 0.3]} m={MAT.std('#eceff1', 0.4)} />)}
      {Array.from({ length: 6 }, (_, i) => <B key={i} p={[edge - 15 - i * 30, 1.5, z]} s={[3, 6, 8]} m={m} />)}
      <group position={[edge + 6, 0, z - 8]}>
        <C p={[0, 4, 0]} s={[0.25, 8, 0.25]} m={MAT.blackMetal()} />
        <B p={[1.6, 7.3, 0]} s={[3, 0.9, 0.06]} m={MAT.std('#fdd835', 0.6)} />
        <B p={[1.6, 6.45, 0]} s={[3, 0.45, 0.06]} m={MAT.std('#1e3a8a', 0.6)} />
        <B p={[1.6, 6, 0]} s={[3, 0.45, 0.06]} m={MAT.std('#c62828', 0.6)} />
      </group>
      <Sign x={edge + 8} z={z + 9} text={label} color="#1e3a5f" />
    </group>
  );
}
export function FarBridge({ x, z }: { x: number; z: number }) {
  return <group position={[x, 0, z]} rotation={[0, 0.5, 0]}><CableBridge z={0} x0={-220} x1={220} /></group>;
}

// ---------------- agua: muelle, botes, palafitos, playa ----------------
export function Pier({ x, z, label }: { x: number; z: number; label: string }) {
  const wood = pbr('wood', [1, 20]);
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 0.6, 40]} s={[4, 0.3, 80]} m={wood} />
      {Array.from({ length: 16 }, (_, i) => [-1.9, 1.9].map((dx) => <C key={i + '-' + dx} p={[dx, -0.5, 2 + i * 5]} s={[0.3, 2.6, 0.3]} m={MAT.std('#5d4037', 0.8)} />))}
      <B p={[0, 3.2, 80]} s={[7, 0.3, 7]} m={MAT.std('#8d6e63', 0.7)} />
      {[-3, 3].map((dx) => [-3, 3].map((dz) => <C key={dx + '_' + dz} p={[dx, 1.9, 80 + dz]} s={[0.2, 2.6, 0.2]} m={MAT.std('#5d4037', 0.8)} />))}
      <Sign x={4} z={-2} text={label} color="#0277bd" />
    </group>
  );
}
export function Boats({ edge, z, label }: { edge: number; z: number; label: string }) {
  return (
    <group>
      <Boat x={edge - 10} z={z} speed={0.01} color="#1e88e5" />
      <Boat x={edge - 10} z={z + 12} speed={0.01} color="#e53935" />
      <Boat x={edge - 30} z={z - 60} speed={3} color="#fdd835" />
      <Boat x={edge - 55} z={z + 80} speed={-2.4} />
      <Sign x={edge + 6} z={z + 6} text={label} yaw={Math.PI / 2} color="#0277bd" />
    </group>
  );
}
export function Stilts({ x, z, label, water = true }: { x: number; z: number; label: string; water?: boolean }) {
  const wood = pbr('wood', [2, 2]);
  const wm = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5a6a4a', roughness: 0.3 }), []);
  return (
    <group position={[x, 0, z]}>
      {water && <Slab x0={-24} x1={24} z0={-18} z1={18} y={0.04} m={wm} />}
      {[[-14, -8], [0, -10], [14, -6], [-10, 8], [8, 9]].map(([hx, hz], i) => (
        <group key={i} position={[hx, 0, hz]}>
          {[[-2.4, -2], [2.4, -2], [-2.4, 2], [2.4, 2]].map(([px, pz], k) => <C key={k} p={[px, 1.3, pz]} s={[0.25, 2.6, 0.25]} m={MAT.std('#5d4037', 0.8)} />)}
          <B p={[0, 2.7, 0]} s={[5.6, 0.25, 4.8]} m={wood} />
          <B p={[0, 4.2, 0]} s={[5, 2.8, 4.2]} m={MAT.std(['#4fc3f7', '#ffb74d', '#aed581', '#f48fb1', '#fff176'][i], 0.8)} />
          <mesh geometry={GEO.cone} material={MAT.std('#8d8d8d', 0.6, 0.4)} position={[0, 6.4, 0]} rotation={[0, Math.PI / 4, 0]} scale={[7.4, 1.8, 6.4]} />
        </group>
      ))}
      <Sign x={0} z={20} text={label} color="#5d4037" />
    </group>
  );
}
export function BeachTowers({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      {Array.from({ length: 7 }, (_, i) => <B key={i} p={[i * 18, 15 + (i % 3) * 8, (i % 2) * 6]} s={[12, 30 + (i % 3) * 16, 10]} m={MAT.std(['#eceff1', '#e0f2f1', '#fff8e1'][i % 3], 0.5)} />)}
      {Array.from({ length: 7 }, (_, i) => Array.from({ length: 6 }, (_, f) => <B key={i + '-' + f} p={[i * 18, 6 + f * 6, (i % 2) * 6 + 5.05]} s={[11, 1.6, 0.1]} m={MAT.glass('#5f8fa0', 0.8)} shadow={false} />))}
    </group>
  );
}

// ---------------- plazas, edificios y arte ----------------
export function Sculpture({ x, z, label, style = 'figure', color = '#5d4a2e', big = false }: { x: number; z: number; label: string; style?: Landmark['style']; color?: string; big?: boolean }) {
  const m = MAT.std(color, 0.4, color === '#5d4a2e' ? 0.7 : 0.1);
  const k = big ? 2.2 : 1.4;
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 0.8, 0]} s={[7, 1.6, 7]} m={stone()} />
      <group position={[0, 1.6, 0]} scale={[k, k, k]}>
        {style === 'woman' && <><Figure m={m} h={4} dress arms="up" /><mesh geometry={SPH} material={m} position={[0.9, 4.4, 0]} scale={[0.6, 0.6, 0.6]} /></>}
        {style === 'group' && [-1.4, 0, 1.4].map((dx, i) => <group key={dx} position={[dx, 0, i === 1 ? -0.6 : 0]}><Figure m={m} h={3 + (i === 1 ? 0.6 : 0)} arms={i === 1 ? 'up' : 'down'} /></group>)}
        {style === 'figure' && <Figure m={m} h={4} arms="open" />}
        {style === 'abstract' && <>
          <mesh geometry={GEO.torus} material={m} position={[0, 2.2, 0]} scale={[3, 3, 3]} rotation={[0, 0.4, 0]} />
          <mesh geometry={GEO.cone} material={m} position={[0, 1.4, 0]} scale={[1.6, 2.8, 1.6]} />
        </>}
      </group>
      <Sign x={4.5} z={4.5} text={label} yaw={-0.7} color="#4e342e" />
    </group>
  );
}
export function Cat({ x, z, label }: { x: number; z: number; label: string }) {
  const m = bronze();
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 0.5, 0]} s={[5, 1, 5]} m={stone()} />
      <group position={[0, 1, 0]}>
        <mesh geometry={SPH} material={m} position={[0, 1.6, 0]} scale={[1.8, 3.2, 1.6]} castShadow />
        <mesh geometry={SPH} material={m} position={[0, 3.6, 0.35]} scale={[1.6, 1.4, 1.5]} castShadow />
        {[-0.5, 0.5].map((dx) => <mesh key={dx} geometry={GEO.cone} material={m} position={[dx, 4.45, 0.3]} scale={[0.5, 0.8, 0.4]} />)}
        <mesh geometry={GEO.torus} material={m} position={[0.9, 0.5, -0.6]} rotation={[Math.PI / 2, 0, 0.5]} scale={[1.6, 1.6, 2.4]} />
        {[-0.35, 0.35].map((dx) => <mesh key={'e' + dx} geometry={SPH} material={MAT.std('#2a2a2a', 0.3)} position={[dx, 3.8, 1.05]} scale={[0.18, 0.2, 0.1]} />)}
      </group>
      <Sign x={3.8} z={3.8} text={label} yaw={-0.7} color="#4e342e" />
    </group>
  );
}
export function RoundSculptures({ x, z, label }: { x: number; z: number; label: string }) {
  const m = bronze();
  return (
    <group position={[x, 0, z]}>
      {[[-8, -6], [8, -6], [-8, 7], [8, 7], [0, 10]].map(([dx, dz], i) => (
        <group key={i} position={[dx, 0, dz]}>
          <B p={[0, 0.6, 0]} s={[3, 1.2, 3]} m={stone()} />
          <mesh geometry={SPH} material={m} position={[0, 2.6, 0]} scale={[2.2, 2.6, 1.8]} castShadow />
          <mesh geometry={SPH} material={m} position={[0, 4.3, 0]} scale={[1.1, 1.1, 1.1]} castShadow />
          {i % 2 === 0 && <mesh geometry={SPH} material={m} position={[1.3, 3, 0]} scale={[0.8, 1.6, 0.8]} />}
        </group>
      ))}
      <Sign x={0} z={-10} text={label} color="#4e342e" />
    </group>
  );
}
export function ColonialRow({ x, z, white = false, label }: { x: number; z: number; white?: boolean; label: string }) {
  const cols = white ? ['#fbfaf6', '#f7f5ef', '#f4f1ea'] : ['#f6c945', '#f28b54', '#5bb5d6', '#e25b7b', '#9bd36a', '#f4efe4'];
  const wood = MAT.std('#5d4037', 0.7);
  return (
    <group position={[x, 0, z]}>
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i} position={[-17.5 + i * 7, 0, 0]}>
          <B p={[0, 4, 0]} s={[6.9, 8, 8]} m={pbr('plaster', [2, 2], { tint: cols[i % cols.length] })} />
          <B p={[0, 8.3, 0]} s={[7.2, 0.6, 8.6]} m={MAT.std('#b0705a', 0.8)} />
          <B p={[0, 1.4, 4.05]} s={[1.6, 2.8, 0.1]} m={wood} />
          <B p={[0, 5.2, 4.6]} s={[5, 0.2, 1.2]} m={wood} />
          <B p={[0, 5.9, 5.15]} s={[5, 1.2, 0.08]} m={wood} />
          <B p={[0, 6, 4.05]} s={[1.4, 1.8, 0.1]} m={MAT.std('#4e342e', 0.7)} />
          {i % 2 === 0 && <mesh geometry={SPH} material={MAT.std('#d81b60', 0.8)} position={[2.6, 6.4, 4.4]} scale={[1.8, 1.4, 1]} />}
        </group>
      ))}
      <Sign x={0} z={8} text={label} color="#6d4c41" />
    </group>
  );
}
export function Building({ x, z, label, color = '#f6e7c1', style }: { x: number; z: number; label: string; color?: string; style?: Landmark['style'] }) {
  const wall = style === 'brick' ? pbr('brick', [8, 3]) : pbr('plaster', [6, 3], { tint: color });
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 5, 0]} s={[30, 10, 16]} m={wall} />
      <B p={[0, 10.4, 0]} s={[31, 0.8, 17]} m={MAT.std('#c9b48a', 0.7)} />
      {Array.from({ length: 6 }, (_, i) => <C key={i} p={[-10 + i * 4, 3.5, 8.6]} s={[0.8, 7, 0.8]} m={MAT.std('#f4f1ea', 0.6)} />)}
      <B p={[0, 7.4, 8.9]} s={[24, 0.8, 1.2]} m={MAT.std('#f4f1ea', 0.6)} />
      <mesh geometry={GEO.cone} material={MAT.std('#f4f1ea', 0.6)} position={[0, 9.6, 8.6]} rotation={[0, Math.PI / 4, 0]} scale={[14, 3, 2]} />
      {Array.from({ length: 5 }, (_, i) => <B key={'w' + i} p={[-10 + i * 5, 5, 8.05]} s={[1.6, 2.8, 0.1]} m={MAT.glass('#5a7fa0', 0.8)} />)}
      <Sign x={0} z={13} text={label} color="#4e342e" />
    </group>
  );
}
export function Park({ x, z, label, palms = false }: { x: number; z: number; label: string; palms?: boolean }) {
  return (
    <group position={[x, 0, z]}>
      <Slab x0={-20} x1={20} z0={-20} z1={20} y={0.03} m={pbr('grass', [8, 8])} />
      <Slab x0={-20} x1={20} z0={-1.5} z1={1.5} y={0.04} m={pbr('pavers', [8, 1])} />
      <Slab x0={-1.5} x1={1.5} z0={-20} z1={20} y={0.04} m={pbr('pavers', [1, 8])} />
      {Array.from({ length: 10 }, (_, i) => {
        const px = ((i * 13) % 32) - 16, pz = ((i * 23) % 32) - 16;
        if (Math.abs(px) < 3 || Math.abs(pz) < 3) return null;
        return palms ? <Palm key={i} x={px} z={pz} h={9} seed={i} /> : (
          <group key={i} position={[px, 0, pz]}>
            <C p={[0, 2, 0]} s={[0.5, 4, 0.5]} m={MAT.std('#6d4c41', 0.9)} />
            <mesh geometry={SPH} material={MAT.std(i % 2 ? '#4f7d36' : '#5c9a35', 0.9)} position={[0, 5.4, 0]} scale={[5, 4.4, 5]} castShadow />
          </group>
        );
      })}
      <Sign x={4} z={20.5} text={label} />
    </group>
  );
}
export function Coffee({ x, z, label }: { x: number; z: number; label: string }) {
  const bush = MAT.std('#2e5d2a', 0.9);
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={SPH} material={MAT.std('#6f8f45', 0.95)} position={[0, -6, 0]} scale={[46, 16, 46]} receiveShadow />
      {Array.from({ length: 6 }, (_, r) => Array.from({ length: 8 }, (_, c) => {
        const px = -15 + c * 4.2, pz = -14 + r * 5;
        const h = 2 - (Math.hypot(px, pz) / 23) ** 2 * 8;
        return <mesh key={r + '-' + c} geometry={SPH} material={bush} position={[px, Math.max(0.6, h + 1.2), pz]} scale={[1.8, 2, 1.8]} castShadow />;
      }))}
      {/* casa de finca cafetera con balcón de colores */}
      <group position={[16, 0, 14]}>
        <B p={[0, 3, 0]} s={[9, 6, 7]} m={pbr('plaster', [2, 2], { tint: '#fbfaf6' })} />
        <B p={[0, 3.6, 3.6]} s={[9, 0.2, 1.4]} m={MAT.std('#c62828', 0.7)} />
        <B p={[0, 4.3, 4.25]} s={[9, 1.2, 0.08]} m={MAT.std('#1565c0', 0.7)} />
        <mesh geometry={GEO.cone} material={MAT.std('#b0705a', 0.7)} position={[0, 7.2, 0]} rotation={[0, Math.PI / 4, 0]} scale={[13, 2.6, 10]} />
      </group>
      <Sign x={0} z={22} text={label} color="#5d4037" />
    </group>
  );
}
export function Artisans({ x, z, label }: { x: number; z: number; label: string }) {
  const cols = ['#e53935', '#fdd835', '#1e88e5', '#43a047', '#8e24aa', '#fb8c00', '#00acc1'];
  return (
    <group position={[x, 0, z]}>
      {[-10, 0, 10].map((sx, k) => (
        <group key={sx} position={[sx, 0, 0]}>
          {[-1.8, 1.8].map((dx) => <C key={dx} p={[dx, 1.4, 0]} s={[0.12, 2.8, 0.12]} m={MAT.std('#5d4037', 0.8)} />)}
          <B p={[0, 2.8, 0]} s={[4, 0.12, 0.12]} m={MAT.std('#5d4037', 0.8)} />
          {Array.from({ length: 5 }, (_, i) => <C key={i} p={[-1.4 + i * 0.7, 2.3, 0]} s={[0.55, 0.7, 0.55]} m={MAT.std(cols[(i + k * 2) % cols.length], 0.8)} />)}
          <B p={[0, 0.8, 1.2]} s={[3.6, 0.1, 1.4]} m={pbr('wood', [1, 1])} />
          <mesh geometry={GEO.cone} material={MAT.std(cols[k * 2], 0.85)} position={[0, 3.6, 0.6]} scale={[5, 0.9, 4]} />
        </group>
      ))}
      <Sign x={0} z={5} text={label} color="#8e24aa" />
    </group>
  );
}
export function Carnival({ x, z, label, color = '#e53935' }: { x: number; z: number; label: string; color?: string }) {
  const cols = ['#e53935', '#fdd835', '#1e88e5', '#43a047', '#8e24aa', '#ff7043'];
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 0.8, 0]} s={[12, 1.6, 7]} m={MAT.std(color, 0.6)} />
      {[-5, -1.7, 1.7, 5].map((dx) => <mesh key={dx} geometry={SPH} material={MAT.std('#212121', 0.5)} position={[dx, 0.5, 3.6]} rotation={[Math.PI / 2, 0, 0]} scale={[1.2, 0.5, 1.2]} />)}
      <mesh geometry={SPH} material={MAT.std(cols[1], 0.6)} position={[0, 5.5, 0]} scale={[5, 6, 4.4]} castShadow />
      <mesh geometry={SPH} material={MAT.std('#f1c9a5', 0.6)} position={[0, 10.4, 0.6]} scale={[4, 4.2, 3.6]} castShadow />
      <mesh geometry={GEO.cone} material={MAT.std(cols[0], 0.6)} position={[0, 14, 0.4]} scale={[3.6, 4, 3.6]} />
      {[-1, 1].map((s) => <mesh key={s} geometry={SPH} material={MAT.std('#212121', 0.3)} position={[s * 0.9, 11, 2.3]} scale={[0.5, 0.6, 0.3]} />)}
      <mesh geometry={GEO.torus} material={MAT.std(cols[2], 0.6)} position={[0, 9.2, 1.9]} rotation={[0.3, 0, 0]} scale={[1.6, 0.8, 1]} />
      {Array.from({ length: 10 }, (_, i) => <mesh key={'c' + i} geometry={SPH} material={MAT.std(cols[i % cols.length], 0.7)} position={[-5 + i * 1.1, 2.2 + (i % 3) * 0.5, -3.2]} scale={[1, 1, 1]} />)}
      <Sign x={7} z={6} text={label} color="#c62828" />
    </group>
  );
}
export function Stage({ x, z, label }: { x: number; z: number; label: string }) {
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 0.7, 0]} s={[14, 1.4, 8]} m={pbr('wood', [3, 2])} />
      {[[-6.6, -3.6], [6.6, -3.6], [-6.6, 3.6], [6.6, 3.6]].map(([dx, dz], i) => <C key={i} p={[dx, 4, dz]} s={[0.3, 6.4, 0.3]} m={MAT.blackMetal()} />)}
      <B p={[0, 7.3, 0]} s={[15, 0.3, 9]} m={MAT.std('#fdd835', 0.6)} />
      <Sign x={8} z={6} text={label} />
    </group>
  );
}
