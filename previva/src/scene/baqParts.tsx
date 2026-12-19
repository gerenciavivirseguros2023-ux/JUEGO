// Piezas del escenario de Barranquilla: río Magdalena, palmeras, puente atirantado, grúas portuarias,
// contenedores, buque, Ventana al Mundo, iglesia, kioscos, puestos del mercado, cables, arroyo y lluvia.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GEO, Label } from './kit';
import { MAT } from './furniture';
import { pbr } from './textures';
import { Human, type HumanHandle, type HumanLook } from './Human';
import { Vehicle, spinWheels, type VehicleKind } from './vehicles';
import { world } from '../game/world';
import { useGame } from '../game/store';

type V3 = [number, number, number];
const BOX = GEO.box;
export const B = ({ p, s, m, r, shadow = true }: { p: V3; s: V3; m: THREE.Material; r?: V3; shadow?: boolean }) => <mesh geometry={BOX} material={m} position={p} rotation={r} scale={s} castShadow={shadow} receiveShadow />;
export const C = ({ p, s, m, r, shadow = true }: { p: V3; s: V3; m: THREE.Material; r?: V3; shadow?: boolean }) => <mesh geometry={GEO.cyl} material={m} position={p} rotation={r} scale={s} castShadow={shadow} receiveShadow />;

/** Plano horizontal (suelo, vías, andenes). */
export function Slab({ x0, x1, z0, z1, y = 0.02, m }: { x0: number; x1: number; z0: number; z1: number; y?: number; m: THREE.Material }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x0 + x1) / 2, y, (z0 + z1) / 2]} material={m} receiveShadow>
      <planeGeometry args={[x1 - x0, z1 - z0]} />
    </mesh>
  );
}

// ---------------- Río Magdalena ----------------
export function River({ edge }: { edge: number }) {
  // el Magdalena es un río caudaloso de aguas color café: textura de corriente que se desplaza lentamente
  const water = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#4f4a33'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${150 + Math.random() * 60},${140 + Math.random() * 50},${110 + Math.random() * 40},${0.08 + Math.random() * 0.12})`; g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2, 6 + Math.random() * 18); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 120); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, color: '#b8c4b0', roughness: 0.3, metalness: 0, envMapIntensity: 0.5 });
  }, []);
  const ref = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }, dt) => { if (ref.current) ref.current.position.y = -0.55 + Math.sin(clock.elapsedTime * 0.6) * 0.04; if (water.map) water.map.offset.y += dt * 0.02; });
  return (
    <group>
      <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[edge - 330, -0.55, 0]} material={water} userData={{ noBatch: true }}>
        <planeGeometry args={[660, 1400]} />
      </mesh>
      {/* muro del malecón sobre el agua */}
      <B p={[edge - 0.3, -0.4, 0]} s={[0.6, 1.2, 1400]} m={pbr('concrete', [1, 300], { tint: '#cfc6b4' })} />
      {/* orilla opuesta (isla y vegetación de manglar) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[edge - 560, 0.1, 0]} material={MAT.std('#5f7f3f', 0.95)}>
        <planeGeometry args={[200, 1400]} />
      </mesh>
      {Array.from({ length: 40 }, (_, i) => (
        <mesh key={i} geometry={GEO.sphere} material={MAT.std(i % 3 ? '#3f6b2e' : '#4f7d36', 0.95)} position={[edge - 470 - (i % 5) * 9, 3, -650 + i * 33]} scale={[16, 7 + (i % 4) * 2, 14]} />
      ))}
    </group>
  );
}

// ---------------- Palmera ----------------
const frondGeo = (() => {
  // Nervio central arqueado y folíolos con caída lateral.
  const g = new THREE.BufferGeometry();
  const v:number[] = [], uv:number[] = [], idx:number[] = [];
  function point(t:number,x:number,drop:number) {
    v.push(x,1.65*t-2.32*t*t-drop,-4.2*t);
    uv.push(x+0.5,t);
  }
  for (let i=0;i<22;i++) {
    const t=i/22, width=(0.22+0.39*Math.sin(t*Math.PI))*(1-t*.65);
    for (const sign of [-1,1]) {
      const a=v.length/3;
      point(t,0,0); point(t+.046,0,0);
      point(t+.071,sign*width,.19+.065*Math.sin(i*9+sign));
      point(t+.092,sign*width*.97,.23+.065*Math.sin(i*9+sign));
      idx.push(a,a+1,a+2,a+1,a+3,a+2);
    }
  }
  g.setIndex(idx);
  g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
})();
const LEAF = [new THREE.MeshStandardMaterial({ color: '#416729', roughness: 0.7, side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ color: '#6b883c', roughness: 0.7, side: THREE.DoubleSide })];
export function Palm({ x, z, h = 9, seed = 0 }: { x: number; z: number; h?: number; seed?: number }) {
  const lean = ((seed * 37) % 10) / 100 - 0.05;
  const leaf = LEAF[seed % 2];
  const trunk = MAT.std('#8b7355', 0.95);
  const fronds = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ yaw: (i / 9) * Math.PI * 2 + seed, tilt: 0.1 + (i % 3) * 0.12 })), [seed]);
  return (
    <group position={[x, 0, z]} rotation={[lean, 0, lean * 0.6]}>
      {Array.from({ length: 5 }, (_, i) => <C key={i} p={[0, (i + 0.5) * (h / 5), 0]} s={[0.42 - i * 0.03, h / 5 + 0.05, 0.42 - i * 0.03]} m={trunk} />)}
      <mesh geometry={GEO.sphere} material={MAT.std('#6b5a3a', 0.9)} position={[0, h, 0]} scale={[0.7, 0.6, 0.7]} />
      {fronds.map((f, i) => (
        <group key={i} position={[0, h, 0]} rotation={[0, f.yaw, 0]}>
          <mesh geometry={frondGeo} material={leaf} rotation={[f.tilt, 0, 0]} castShadow />
        </group>
      ))}
    </group>
  );
}

// ---------------- Puente atirantado sobre el río (al fondo) ----------------
export function CableBridge({ z, x0, x1 }: { z: number; x0: number; x1: number }) {
  const deck = MAT.std('#d9d6cf', 0.6);
  const cable = MAT.std('#f2f2f2', 0.4);
  const px = (x0 + x1) / 2;
  const H = 85, dy = 22;
  const cables = useMemo(() => {
    const out: { p: V3; len: number; rz: number }[] = [];
    for (let i = 1; i <= 9; i++) for (const s of [-1, 1]) {
      const ax = px, ay = H - 4 - i * 2.5, bx = px + s * i * 17, by = dy + 1;
      const len = Math.hypot(bx - ax, by - ay);
      out.push({ p: [(ax + bx) / 2, (ay + by) / 2, 0], len, rz: Math.atan2(by - ay, bx - ax) - Math.PI / 2 });
    }
    return out;
  }, [px]);
  return (
    <group position={[0, 0, z]}>
      <B p={[(x0 + x1) / 2, dy, 0]} s={[x1 - x0, 1.6, 26]} m={deck} />
      {/* pilón en forma de A */}
      {[-1, 1].map((s) => <B key={s} p={[px, H / 2, s * 7]} s={[3, H, 2.6]} r={[s * -0.1, 0, 0]} m={deck} />)}
      <B p={[px, dy + 9, 0]} s={[3, 2, 17]} m={deck} />
      {[-1, 1].map((sz) => cables.map((c, i) => <mesh key={sz + '-' + i} geometry={GEO.cyl} material={cable} position={[c.p[0], c.p[1], sz * 4]} rotation={[0, 0, c.rz]} scale={[0.18, c.len, 0.18]} />))}
      {Array.from({ length: Math.floor((x1 - x0) / 60) }, (_, i) => <B key={i} p={[x0 + 30 + i * 60, dy / 2, 0]} s={[4, dy, 10]} m={deck} />)}
    </group>
  );
}

// ---------------- Puerto ----------------
export function QuayCrane({ x, z, color = '#d84315' }: { x: number; z: number; color?: string }) {
  const m = MAT.std(color, 0.5, 0.3);
  const dark = MAT.std('#37474f', 0.5, 0.4);
  return (
    <group position={[x, 0, z]}>
      {[-5, 5].map((dz) => [-3, 5].map((dx) => <B key={dx + '_' + dz} p={[dx, 14, dz]} s={[1.2, 28, 1.2]} m={m} />))}
      {[-5, 5].map((dz) => <B key={dz} p={[1, 28, dz]} s={[9, 1.4, 1.4]} m={m} />)}
      {/* pluma sobre el agua */}
      <B p={[-14, 30, 0]} s={[46, 1.6, 2.4]} m={m} />
      <B p={[1, 33, 0]} s={[4, 6, 4]} m={m} />
      <B p={[-24, 26.5, 0]} s={[3, 2, 3]} m={dark} />
      <C p={[-24, 18, 0]} s={[0.06, 15, 0.06]} m={dark} />
      <B p={[-24, 10.4, 0]} s={[6.2, 2.7, 2.6]} m={MAT.std('#1565c0', 0.6)} />
      {[-5, 5].map((dz) => <B key={'r' + dz} p={[1, 0.3, dz]} s={[11, 0.6, 1.6]} m={dark} />)}
    </group>
  );
}

const CONTAINER_COLORS = ['#c62828', '#1565c0', '#2e7d32', '#f9a825', '#6d4c41', '#00838f', '#ad1457', '#eceff1', '#ef6c00'];
const ctrTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 32;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 32);
  for (let i = 0; i < 64; i += 4) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(i, 0, 1.5, 32); }
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 30, 64, 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
/** Patio de contenedores apilados (una sola malla instanciada). */
export function ContainerYard({ x0, x1, z0, z1, seed = 3 }: { x0: number; x1: number; z0: number; z1: number; seed?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const items = useMemo(() => {
    const out: { p: V3; c: string }[] = [];
    let s = seed;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let x = x0 + 1.5; x < x1 - 1; x += 3.4) for (let z = z0 + 3.5; z < z1 - 3; z += 7.6) {
      if (((x - x0) / 3.4 | 0) % 4 === 3) continue; // pasillo para grúas y camiones
      const n = 1 + Math.floor(rnd() * 4);
      for (let k = 0; k < n; k++) out.push({ p: [x, 1.3 + k * 2.6, z], c: CONTAINER_COLORS[Math.floor(rnd() * CONTAINER_COLORS.length)] });
    }
    return out;
  }, [x0, x1, z0, z1, seed]);
  useEffect(() => {
    const m = new THREE.Matrix4(); const col = new THREE.Color();
    items.forEach((it, i) => { m.compose(new THREE.Vector3(...it.p), new THREE.Quaternion(), new THREE.Vector3(2.44, 2.59, 6.06)); ref.current.setMatrixAt(i, m); ref.current.setColorAt(i, col.set(it.c)); });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [items]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: ctrTex, roughness: 0.6, metalness: 0.3 }), []);
  return <instancedMesh ref={ref} args={[BOX, mat, items.length]} castShadow receiveShadow userData={{ noBatch: true }} />;
}

export function CargoShip({ x, z, len = 70 }: { x: number; z: number; len?: number }) {
  const hull = MAT.std('#263238', 0.5, 0.3);
  const red = MAT.std('#8e1b1b', 0.6);
  return (
    <group position={[x, -0.5, z]}>
      <B p={[0, 2.6, 0]} s={[13, 6.2, len]} m={hull} />
      <B p={[0, -0.2, 0]} s={[12.6, 1, len - 1]} m={red} />
      <mesh geometry={GEO.cone} material={hull} position={[0, 2.6, -len / 2 - 3]} rotation={[-Math.PI / 2, 0, 0]} scale={[13, 6, 6.2]} />
      <B p={[0, 6.2, len / 2 - 6]} s={[11, 9, 8]} m={MAT.std('#eceff1', 0.5)} />
      <B p={[0, 9.6, len / 2 - 6]} s={[11.2, 1.2, 8.2]} m={MAT.glass('#4f6b7a', 0.85)} />
      <C p={[2, 13, len / 2 - 4]} s={[1.6, 5, 1.6]} m={red} />
      {/* contenedores en cubierta */}
      {Array.from({ length: 14 }, (_, i) => <B key={i} p={[(i % 2 ? 3 : -3), 7.1 + (i % 3) * 2.6, -len / 2 + 8 + Math.floor(i / 2) * 6.6]} s={[5.8, 2.59, 6.06]} m={MAT.std(CONTAINER_COLORS[i % CONTAINER_COLORS.length], 0.6, 0.3)} />)}
      <Label text="CARIBE TRADER" p={[-6.55, 3.6, -len / 2 + 12]} w={10} h={1.4} bg="#263238" fg="#ffffff" r={[0, -Math.PI / 2, 0]} />
    </group>
  );
}

// ---------------- Ventana al Mundo (monumento) ----------------
const triTex = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d')!;
  const cols = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#fb8c00', '#8e24aa', '#00acc1', '#f06292'];
  let k = 0;
  for (let y = 0; y < 512; y += 64) for (let x = 0; x < 256; x += 64) {
    for (const tri of [[[x, y], [x + 64, y], [x, y + 64]], [[x + 64, y], [x + 64, y + 64], [x, y + 64]]]) {
      g.fillStyle = cols[(k++ * 5 + (y >> 6)) % cols.length];
      g.beginPath(); g.moveTo(tri[0][0], tri[0][1]); g.lineTo(tri[1][0], tri[1][1]); g.lineTo(tri[2][0], tri[2][1]); g.closePath(); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();
export function VentanaAlMundo({ x, z }: { x: number; z: number }) {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: triTex, roughness: 0.45, metalness: 0.1 }), []);
  const W = 22, H = 47, T = 4.5, D = 3;
  return (
    <group position={[x, 0, z]} rotation={[0, 0.5, 0]}>
      <B p={[-W / 2 + T / 2, H / 2, 0]} s={[T, H, D]} m={m} />
      <B p={[W / 2 - T / 2, H / 2, 0]} s={[T, H, D]} m={m} />
      <B p={[0, H - T / 2, 0]} s={[W, T, D]} m={m} />
      <B p={[0, 1.2, 0]} s={[W, 2.4, D]} m={m} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} material={pbr('pavers', [8, 8], { tint: '#e8dcc8' })} receiveShadow><circleGeometry args={[19, 40]} /></mesh>
      <Label text="VENTANA AL MUNDO" p={[0, 3.6, D / 2 + 0.6]} w={9} h={1} bg="#ffffff" fg="#1e3a5f" />
    </group>
  );
}

// ---------------- Iglesia del centro histórico ----------------
export function Church({ x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number }) {
  const wall = pbr('plaster', [6, 4], { tint: '#efe3c8' });
  const trim = MAT.std('#c9b48a', 0.7);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  return (
    <group>
      <B p={[cx + 2, 8, cz]} s={[w - 4, 16, d - 6]} m={wall} />
      <mesh geometry={GEO.cone} material={MAT.std('#8d6e63', 0.8)} position={[cx + 2, 19, cz]} rotation={[0, Math.PI / 4, 0]} scale={[w * 0.95, 6, d * 0.95]} />
      {[cz - d / 2 + 3, cz + d / 2 - 3].map((tz) => (
        <group key={tz}>
          <B p={[x0 + 3, 13, tz]} s={[6, 26, 6]} m={wall} />
          <B p={[x0 + 3, 26.5, tz]} s={[6.6, 1, 6.6]} m={trim} />
          <mesh geometry={GEO.cone} material={MAT.std('#b0705a', 0.7)} position={[x0 + 3, 31, tz]} rotation={[0, Math.PI / 4, 0]} scale={[6.4, 8, 6.4]} />
          <B p={[x0 - 0.02, 21, tz]} s={[0.1, 3.2, 1.6]} m={MAT.std('#3e2723', 0.8)} />
        </group>
      ))}
      <B p={[x0 - 0.05, 3, cz]} s={[0.2, 6, 3.6]} m={MAT.std('#5d4037', 0.7)} />
      <B p={[x0 - 0.06, 10, cz]} s={[0.2, 3, 3]} m={MAT.glass('#5a7fa0', 0.8)} />
      <mesh geometry={GEO.disc} material={MAT.glass('#c08a3e', 0.85)} position={[x0 - 0.1, 13.2, cz]} rotation={[0, -Math.PI / 2, 0]} scale={[3, 3, 1]} />
    </group>
  );
}

/** Monumento ecuestre estilizado sobre pedestal (Paseo Bolívar). */
export function Monument({ x, z }: { x: number; z: number }) {
  const bronze = MAT.std('#5d4a2e', 0.4, 0.7);
  const stone = pbr('concrete', [2, 2], { tint: '#d8d2c4' });
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 0.4, 0]} s={[9, 0.8, 9]} m={stone} />
      <B p={[0, 3, 0]} s={[3.6, 4.4, 5.4]} m={stone} />
      <B p={[0, 5.4, 0]} s={[4, 0.4, 5.8]} m={stone} />
      {/* caballo y jinete estilizados */}
      <group position={[0, 5.6, 0]} rotation={[0, Math.PI / 2, 0]}>
        <B p={[0, 1.6, 0]} s={[0.9, 1, 2.6]} m={bronze} />
        <B p={[0, 2.3, 1.4]} s={[0.6, 1.3, 0.6]} r={[0.6, 0, 0]} m={bronze} />
        <B p={[0, 2.8, 1.85]} s={[0.45, 0.45, 0.9]} r={[0.3, 0, 0]} m={bronze} />
        {[[-0.3, 0.9], [0.3, 0.9], [-0.3, -0.9], [0.3, -0.9]].map(([lx, lz], i) => <B key={i} p={[lx, 0.6, lz]} s={[0.2, 1.3, 0.2]} r={[i < 2 ? -0.5 : 0, 0, 0]} m={bronze} />)}
        <B p={[0, 2.6, -0.2]} s={[0.55, 1.1, 0.4]} m={bronze} />
        <mesh geometry={GEO.sphere} material={bronze} position={[0, 3.35, -0.2]} scale={[0.32, 0.36, 0.32]} />
        <B p={[0.45, 3.2, 0.3]} s={[0.1, 0.1, 1.2]} r={[-0.8, 0, 0]} m={bronze} />
      </group>
      <Label text="PASEO BOLÍVAR" p={[0, 3, 2.75]} w={3.2} h={0.5} bg="#d8d2c4" fg="#3e2723" />
    </group>
  );
}

// ---------------- Kiosco gastronómico del malecón ----------------
export function Kiosk({ x, z, name, bg, yaw = Math.PI / 2 }: { x: number; z: number; name: string; bg: string; yaw?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <B p={[0, 1.4, 0]} s={[5, 2.8, 3.4]} m={pbr('wood', [2, 1])} />
      <B p={[0, 1.05, 1.9]} s={[4.6, 0.1, 0.6]} m={MAT.std('#eceff1', 0.4)} />
      <B p={[0, 1.9, 1.71]} s={[4.4, 1.3, 0.05]} m={MAT.emissive('#fff3d6', 0.5)} shadow={false} />
      <B p={[0, 3.05, 0.4]} s={[6.4, 0.25, 5.4]} m={MAT.std(bg, 0.5)} />
      <Label text={name} p={[0, 3.45, 3.12]} w={5.6} h={0.55} bg={bg} fg="#ffffff" />
      {/* mesas con sombrilla */}
      {[-2.2, 2.2].map((dx) => (
        <group key={dx} position={[dx, 0, 4.6]}>
          <C p={[0, 0.38, 0]} s={[0.9, 0.06, 0.9]} m={MAT.std('#fafafa', 0.5)} />
          <C p={[0, 0.2, 0]} s={[0.08, 0.4, 0.08]} m={MAT.blackMetal()} />
          <C p={[0, 1.3, 0]} s={[0.05, 2.6, 0.05]} m={MAT.std('#eee', 0.5)} />
          <mesh geometry={GEO.cone} material={MAT.std(dx > 0 ? '#ef6c00' : bg, 0.7)} position={[0, 2.5, 0]} scale={[2.4, 0.6, 2.4]} castShadow />
        </group>
      ))}
    </group>
  );
}

// ---------------- Puesto informal del mercado ----------------
const TARP = ['#1e88e5', '#e53935', '#fdd835', '#43a047', '#fb8c00', '#8e24aa', '#00acc1'];
const GOODS = [
  ['#ffca28', '#9ccc65', '#ef5350', '#ff7043'], // frutas
  ['#7cb342', '#558b2f', '#c0ca33', '#8d6e63'], // verduras y plátano
  ['#b0bec5', '#90a4ae', '#cfd8dc', '#eceff1'], // pescado sobre hielo
  ['#e91e63', '#3f51b5', '#ffeb3b', '#009688'], // ropa y variedades
  ['#6d4c41', '#a1887f', '#d7ccc8', '#ffe0b2'], // granos y víveres
];
export function MarketStall({ x, z, yaw = 0, seed = 0, umbrella = false }: { x: number; z: number; yaw?: number; seed?: number; umbrella?: boolean }) {
  const goods = GOODS[seed % GOODS.length];
  const tarp = MAT.std(TARP[seed % TARP.length], 0.85);
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <B p={[0, 0.85, 0]} s={[3, 0.1, 1.6]} m={pbr('wood', [1, 1])} />
      {[[-1.4, -0.7], [1.4, -0.7], [-1.4, 0.7], [1.4, 0.7]].map(([lx, lz], i) => <B key={i} p={[lx, 0.42, lz]} s={[0.08, 0.84, 0.08]} m={MAT.std('#5d4037', 0.8)} />)}
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} geometry={GEO.sphere} material={MAT.std(goods[i % 4], 0.7)} position={[-1.2 + (i % 5) * 0.6, 1.05, -0.35 + Math.floor(i / 5) * 0.7]} scale={[0.5, 0.32, 0.5]} castShadow />)}
      {umbrella ? (
        <>
          <C p={[0, 1.4, -0.9]} s={[0.06, 2.8, 0.06]} m={MAT.std('#eee', 0.5)} />
          <mesh geometry={GEO.cone} material={tarp} position={[0, 2.85, -0.9]} scale={[3.6, 0.7, 3.6]} castShadow />
        </>
      ) : (
        <>
          {[[-1.5, -0.8], [1.5, -0.8], [-1.5, 0.8], [1.5, 0.8]].map(([lx, lz], i) => <B key={i} p={[lx, 1.25, lz]} s={[0.06, 2.5, 0.06]} m={MAT.std('#9e9e9e', 0.5, 0.5)} />)}
          <B p={[0, 2.55, 0]} r={[0.12, 0, 0]} s={[3.4, 0.04, 2.2]} m={tarp} />
        </>
      )}
      {/* canastos y huacales en el piso */}
      <B p={[1.1, 0.2, 1.2]} s={[0.6, 0.4, 0.45]} m={MAT.std('#a1887f', 0.9)} />
      <B p={[-1.1, 0.2, 1.2]} s={[0.6, 0.4, 0.45]} m={MAT.std('#8d6e63', 0.9)} />
    </group>
  );
}

/** Galería techada del mercado público (estructura abierta con cubierta metálica). */
export function MarketShed({ x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number }) {
  const steel = MAT.std('#90a4ae', 0.4, 0.6);
  const roof = MAT.std('#b0bec5', 0.5, 0.5);
  const cols: [number, number][] = [];
  for (let x = x0; x <= x1 + 0.1; x += (x1 - x0) / 4) for (let z = z0; z <= z1 + 0.1; z += (z1 - z0) / 4) if (x === x0 || x >= x1 - 0.1 || z === z0 || z >= z1 - 0.1) cols.push([x, z]);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return (
    <group>
      {cols.map(([x, z], i) => <C key={i} p={[x, 3.5, z]} s={[0.4, 7, 0.4]} m={steel} />)}
      {[-1, 1].map((s) => <B key={s} p={[cx, 7.6, cz + s * (z1 - z0) / 4]} r={[s * 0.22, 0, 0]} s={[x1 - x0 + 2, 0.15, (z1 - z0) / 2 + 1.5]} m={roof} />)}
      <B p={[cx, 8.15, cz]} s={[x1 - x0 + 2, 0.3, 0.6]} m={steel} />
      <Slab x0={x0} x1={x1} z0={z0} z1={z1} y={0.03} m={pbr('concrete', [10, 10], { tint: '#bdb6a8' })} />
      <B p={[x0 - 0.2, 9, cz]} s={[0.3, 1.6, 14]} m={MAT.std('#1b5e20', 0.5)} />
      <Label text="MERCADO PÚBLICO" p={[x0 - 0.4, 9, cz]} w={13} h={1.3} bg="#1b5e20" fg="#ffffff" r={[0, -Math.PI / 2, 0]} />
    </group>
  );
}

/** Poste con conexiones eléctricas improvisadas (riesgo eléctrico y de incendio). */
export function TangledPole({ x, z, targets }: { x: number; z: number; targets: [number, number][] }) {
  const wire = MAT.std('#111111', 0.6);
  const lines = useMemo(() => targets.flatMap(([tx, tz], i) => [0, 1, 2].map((k) => {
    const ax = x, ay = 7.2 - k * 0.25, az = z, bx = tx, by = 2.6 + (i % 2) * 0.2, bz = tz;
    const mid = new THREE.Vector3((ax + bx) / 2, (ay + by) / 2 - 0.5, (az + bz) / 2);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(ax, ay, az), mid, new THREE.Vector3(bx, by, bz));
    return new THREE.TubeGeometry(curve, 10, 0.022, 4, false);
  })), [x, z, targets]);
  useEffect(() => () => lines.forEach((g) => g.dispose()), [lines]);
  return (
    <group>
      <C p={[x, 4, z]} s={[0.35, 8, 0.35]} m={MAT.std('#9e9e9e', 0.8)} />
      <B p={[x, 7.4, z]} s={[1.8, 0.15, 0.15]} m={MAT.std('#757575', 0.8)} />
      <mesh geometry={GEO.cyl} material={MAT.std('#607d8b', 0.5, 0.5)} position={[x + 0.6, 6.2, z]} scale={[0.6, 1, 0.6]} />
      {/* nudo de cables */}
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} geometry={GEO.torus} material={wire} position={[x, 5.6 - i * 0.12, z]} rotation={[Math.PI / 2 + i * 0.3, i, 0]} scale={[0.6 + (i % 3) * 0.15, 0.6, 0.6]} />)}
      {lines.map((g, i) => <mesh key={i} geometry={g} material={wire} />)}
    </group>
  );
}

// ---------------- Bloques de relleno (edificios bajos de colores) ----------------
export function LowBlock({ x, z, w, d, h, color, seed = 0 }: { x: number; z: number; w: number; d: number; h: number; color: string; seed?: number }) {
  const wall = pbr('plaster', [w / 3, h / 3], { tint: color });
  const rows = Math.max(1, Math.floor(h / 3.2));
  return (
    <group position={[x, 0, z]}>
      <B p={[0, h / 2, 0]} s={[w, h, d]} m={wall} />
      <B p={[0, h + 0.3, 0]} s={[w + 0.3, 0.6, d + 0.3]} m={MAT.std('#d7d2c8', 0.8)} />
      {Array.from({ length: rows }, (_, r) => [-1, 1].map((side) => Array.from({ length: Math.max(1, Math.floor(w / 3.4)) }, (_, k) => (
        <B key={`${r}-${side}-${k}`} p={[-w / 2 + 1.7 + k * 3.4, 1.9 + r * 3.2, side * (d / 2 + 0.02)]} s={[1.4, 1.5, 0.05]} m={MAT.glass(seed % 2 ? '#5f7f90' : '#6f8fa0', 0.75)} shadow={false} />
      ))))}
      {Array.from({length:rows},(_,i) => [-1,1].map(side =>
        <B key={i+'sill'+side} p={[0,1.11+3.2*i,side*(d/2+.075)]} s={[w+.1,.11,.27]} m={MAT.std('#d0c6b7',.81)} />
      ))}
      {seed % 3 === 0 && <B p={[w / 4, h + 1, 0]} s={[1.2, 1.4, 1.2]} m={MAT.std('#eceff1', 0.5)} />}
    </group>
  );
}

// ---------------- Personas que caminan (ida y vuelta) ----------------
export function Stroller({ a, b, look, speed = 1.1, t0 = 0 }: { a: [number, number]; b: [number, number]; look: HumanLook; speed?: number; t0?: number }) {
  const g = useRef<THREE.Group>(null!);
  const h = useRef<HumanHandle>(null);
  const t = useRef(t0);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  useFrame((_, raw) => {
    if (!g.current) return;
    const dt = Math.min(raw, 0.1);
    const px = g.current.position.x, pz = g.current.position.z;
    const near = Math.hypot(world.player.x - px, world.player.z - pz) < 1.6;
    if (!near) t.current += dt * speed;
    const s = ((t.current % (2 * L)) + 2 * L) % (2 * L);
    const fwd = s < L;
    const u = fwd ? s / L : 2 - s / L;
    g.current.position.set(a[0] + (b[0] - a[0]) * u, 0, a[1] + (b[1] - a[1]) * u);
    g.current.rotation.y = Math.atan2((b[0] - a[0]) * (fwd ? 1 : -1), (b[1] - a[1]) * (fwd ? 1 : -1));
    h.current?.setSpeed(near ? 0 : speed * 1.2);
  });
  return <group ref={g} userData={{ noBatch: true }}><Human ref={h} look={look} seed={t0} /></group>;
}

// ---------------- Tránsito simple por tramos rectos ----------------
export interface Lane { a: [number, number]; b: [number, number] }
export function LaneCar({ lane, kind, color, t0, speed, idx }: { lane: Lane; kind: VehicleKind; color: string; t0: number; speed: number; idx: number }) {
  const g = useRef<THREE.Group>(null!);
  const body = useRef<THREE.Group>(null);
  const t = useRef(t0);
  const v = useRef(speed);
  const L = Math.hypot(lane.b[0] - lane.a[0], lane.b[1] - lane.a[1]);
  const fx = (lane.b[0] - lane.a[0]) / L, fz = (lane.b[1] - lane.a[1]) / L;
  const half = kind === 'bus' ? 6 : 2.5;
  useEffect(() => { world.vehicles[idx] = { x: 0, z: 0 }; return () => { world.vehicles[idx] = { x: 9999, z: 9999 }; }; }, [idx]);
  useFrame((_, raw) => {
    if (!g.current) return;
    const dt = Math.min(raw, 0.1);
    const x = g.current.position.x, z = g.current.position.z;
    const rel = (ox: number, oz: number) => { const px = ox - x, pz = oz - z; return { ahead: px * fx + pz * fz, lat: Math.abs(px * fz - pz * fx) }; };
    const p = rel(world.player.x, world.player.z);
    let danger = p.ahead > 0 && p.ahead < half + 6 && p.lat < 2.3;
    world.vehicles.forEach((o, j) => { if (j === idx) return; const r = rel(o.x, o.z); if (r.ahead > 0 && r.ahead < half + (o.len ?? 2.5) + 2.5 && r.lat < 1.6) danger = true; });
    v.current += ((danger ? 0 : speed) - v.current) * Math.min(1, dt * (danger ? 4 : 1));
    t.current = (t.current + v.current * dt) % L;
    const nx = lane.a[0] + fx * t.current, nz = lane.a[1] + fz * t.current;
    g.current.position.set(nx, 0, nz);
    g.current.rotation.y = Math.atan2(fx, fz);
    // se oculta al reaparecer en el inicio del tramo
    g.current.visible = t.current > 3 && t.current < L - 3;
    const slot = world.vehicles[idx];
    if (slot) { slot.x = nx; slot.z = nz; slot.hx = fx; slot.hz = fz; slot.len = half; slot.kind = kind; }
    spinWheels(body.current, v.current * dt);
  });
  return <group ref={g} userData={{ noBatch: true }}><Vehicle ref={body} kind={kind} color={color} /></group>;
}

// ---------------- Aguacero y arroyo ----------------
const flowTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#7b6a4a'; g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(230,220,200,${0.15 + Math.random() * 0.3})`; g.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 3, 8 + Math.random() * 30); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
})();

/** Agua del arroyo: sube con el aguacero y corre hacia el río. */
export function ArroyoWater({ rects }: { rects: { x0: number; x1: number; z0: number; z1: number; dir: 'z' | 'x' }[] }) {
  const g = useRef<THREE.Group>(null!);
  const level = useRef(0);
  const mats = useMemo(() => rects.map((r) => {
    const t = flowTex.clone(); t.needsUpdate = true;
    t.repeat.set(r.dir === 'z' ? (r.x1 - r.x0) / 4 : (r.z1 - r.z0) / 4, r.dir === 'z' ? (r.z1 - r.z0) / 12 : (r.x1 - r.x0) / 12);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.92 });
  }), [rects]);
  useFrame((_, dt) => {
    if (!g.current) return;
    const on = useGame.getState().baqRain > performance.now();
    level.current += ((on ? 1 : 0) - level.current) * Math.min(1, dt * (on ? 0.5 : 0.35));
    g.current.visible = level.current > 0.02;
    g.current.position.y = level.current * 0.55;
    mats.forEach((m) => { if (m.map) m.map.offset.y -= dt * 1.6 * level.current; });
  });
  return (
    <group ref={g} visible={false} userData={{ noBatch: true }}>
      {rects.map((r, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, r.dir === 'x' ? -Math.PI / 2 : 0]} position={[(r.x0 + r.x1) / 2, 0.05, (r.z0 + r.z1) / 2]} material={mats[i]}>
          <planeGeometry args={r.dir === 'z' ? [r.x1 - r.x0, r.z1 - r.z0] : [r.z1 - r.z0, r.x1 - r.x0]} />
        </mesh>
      ))}
    </group>
  );
}

/** Lluvia alrededor de la cámara mientras dura el aguacero. */
export function Rain() {
  const ref = useRef<THREE.LineSegments>(null!);
  const N = 1400;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * 60, y = Math.random() * 30, z = (Math.random() - 0.5) * 60; p.set([x, y, z, x + 0.05, y - 0.9, z], i * 6); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  const mat = useMemo(() => new THREE.LineBasicMaterial({ color: '#c8d6e0', transparent: true, opacity: 0.55 }), []);
  useFrame(({ camera }, dt) => {
    if (!ref.current) return;
    const on = useGame.getState().baqRain > performance.now();
    ref.current.visible = on;
    if (!on) return;
    ref.current.position.set(camera.position.x, 0, camera.position.z);
    const a = geo.attributes.position as THREE.BufferAttribute;
    const arr = a.array as Float32Array;
    for (let i = 0; i < N; i++) {
      let y = arr[i * 6 + 1] - dt * 26;
      if (y < 0) y += 30;
      arr[i * 6 + 1] = y; arr[i * 6 + 4] = y - 0.9;
    }
    a.needsUpdate = true;
  });
  return <lineSegments ref={ref} geometry={geo} material={mat} visible={false} frustumCulled={false} userData={{ noBatch: true }} />;
}

/** Objetos arrastrados por el arroyo (caneca y carro vacío) durante el aguacero. */
export function Debris({ path }: { path: [number, number][] }) {
  const g = useRef<THREE.Group>(null!);
  const t = useRef(0);
  const segs = useMemo(() => { let acc = 0; return path.slice(1).map((p, i) => { const a = path[i]; const l = Math.hypot(p[0] - a[0], p[1] - a[1]); const s = { a, b: p, l, start: acc }; acc += l; return s; }); }, [path]);
  const total = segs.reduce((s, x) => s + x.l, 0);
  useFrame(({ clock }, dt) => {
    if (!g.current) return;
    const on = useGame.getState().baqRain > performance.now();
    g.current.visible = on && t.current > 0.5;
    if (!on) { t.current = 0; return; }
    t.current = Math.min(total, t.current + dt * 3.2);
    const s = segs.find((x) => t.current <= x.start + x.l) ?? segs[segs.length - 1];
    const u = (t.current - s.start) / s.l;
    g.current.position.set(s.a[0] + (s.b[0] - s.a[0]) * u, 0.45 + Math.sin(clock.elapsedTime * 2) * 0.05, s.a[1] + (s.b[1] - s.a[1]) * u);
    g.current.rotation.set(Math.sin(clock.elapsedTime * 1.3) * 0.12, Math.atan2(s.b[0] - s.a[0], s.b[1] - s.a[1]) + Math.sin(clock.elapsedTime * 0.7) * 0.4, 0.15);
  });
  return (
    <group ref={g} visible={false} userData={{ noBatch: true }}>
      <Vehicle kind="hatch" color="#b0bec5" />
      <mesh geometry={GEO.cyl} material={MAT.std('#2e7d32', 0.7)} position={[1.8, 0.2, -3]} rotation={[Math.PI / 2, 0, 0.4]} scale={[0.6, 0.9, 0.6]} />
    </group>
  );
}

// ---------------- Vida en el río: taruyas (plantas flotantes) y lanchas ----------------
/** Islas de taruya que bajan con la corriente hacia la desembocadura (norte) y dos lanchas. */
export function RiverLife({ edge }: { edge: number }) {
  const g = useRef<THREE.Group>(null!);
  const items = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: edge - 8 - ((i * 37) % 120), z: -260 + ((i * 97) % 520), s: 1.2 + (i % 4) * 0.7, v: 0.9 + (i % 3) * 0.3 })), [edge]);
  const leaf = MAT.std('#4c7a2a', 0.9);
  const flower = MAT.std('#b39ddb', 0.7);
  useFrame((_, dt) => {
    if (!g.current) return;
    g.current.children.forEach((c, i) => {
      const it = items[i];
      if (!it) return;
      c.position.z -= dt * it.v;
      if (c.position.z < -280) c.position.z = 260;
      c.rotation.y += dt * 0.05;
    });
  });
  return (
    <>
      <group ref={g} userData={{ noBatch: true }}>
        {items.map((it, i) => (
          <group key={i} position={[it.x, -0.5, it.z]} scale={[it.s, 1, it.s]}>
            <mesh geometry={GEO.sphere} material={leaf} scale={[2.2, 0.35, 1.6]} />
            <mesh geometry={GEO.sphere} material={leaf} position={[0.9, 0.05, 0.5]} scale={[1.2, 0.3, 1]} />
            {i % 2 === 0 && <mesh geometry={GEO.sphere} material={flower} position={[0.2, 0.2, 0]} scale={[0.3, 0.2, 0.3]} />}
          </group>
        ))}
      </group>
      <Boat x={edge - 28} z={10} speed={4} />
      <Boat x={edge - 60} z={-120} speed={-3} color="#1565c0" />
    </>
  );
}
export function Boat({ x, z, speed, color = '#e0e0e0' }: { x: number; z: number; speed: number; color?: string }) {
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock }, dt) => {
    if (!g.current) return;
    g.current.position.z += dt * speed;
    if (g.current.position.z > 260) g.current.position.z = -260;
    if (g.current.position.z < -260) g.current.position.z = 260;
    g.current.rotation.z = Math.sin(clock.elapsedTime * 1.4 + x) * 0.04;
  });
  return (
    <group ref={g} position={[x, -0.35, z]} rotation={[0, speed > 0 ? 0 : Math.PI, 0]} userData={{ noBatch: true }}>
      <B p={[0, 0.3, 0]} s={[2.2, 0.8, 7]} m={MAT.std(color, 0.5)} />
      <mesh geometry={GEO.cone} material={MAT.std(color, 0.5)} position={[0, 0.3, 4.2]} rotation={[Math.PI / 2, 0, 0]} scale={[2.2, 1.6, 0.8]} />
      <B p={[0, 1.2, -1]} s={[1.8, 0.1, 3]} m={MAT.std('#1e88e5', 0.6)} />
      {[-0.8, 0.8].map((dx) => <B key={dx} p={[dx, 0.95, -1]} s={[0.06, 0.6, 0.06]} m={MAT.blackMetal()} />)}
      <B p={[0, 0.5, -3.6]} s={[0.5, 0.7, 0.5]} m={MAT.std('#212121', 0.5)} />
    </group>
  );
}
