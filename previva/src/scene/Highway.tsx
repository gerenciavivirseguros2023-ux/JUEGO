// Carretera colombiana de doble sentido: montañas, cafetales, señalización vial, barandas, tránsito y retén.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { StaticBatch } from './batch';
import { Lights, Npc } from './common';
import { OutdoorEnvironment } from './environment';
import { pbr } from './textures';
import { MAT } from './furniture';
import { useCityKit, KitInstances, type CityKit } from './cityKit';
import { Vehicle, spinWheels, type VehicleKind } from './vehicles';
import { highwayData, terrainHeight, distToRoad } from '../game/highway';
import { LANE_W } from '../game/driving';
import { setColliders, world } from '../game/world';
import { useGame } from '../game/store';

const ROAD_HALF = LANE_W; // 3.6 m por carril
const SHOULDER = 1.6;

function ribbon(H: ReturnType<typeof highwayData>, a: number, b: number, y: number, filter?: (i: number) => boolean) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const n = H.pts.length;
  let v = 0, len = 0;
  for (let i = 0; i <= n; i++) {
    const k = i % n;
    const [x, z] = H.pts[k];
    const [tx, tz] = H.tan[k];
    const nx = -tz, nz = tx;
    pos.push(x + nx * a, y, z + nz * a, x + nx * b, y, z + nz * b);
    uv.push(0, len / 6, 1, len / 6);
    if (i > 0) {
      const p = H.pts[(i - 1) % n];
      len += Math.hypot(x - p[0], z - p[1]);
      if (!filter || filter(k)) idx.push(v - 2, v - 1, v, v - 1, v + 1, v);
    }
    v += 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export default function Highway() {
  const H = useMemo(() => highwayData(), []);
  const kit = useCityKit();
  const quality = useGame((s) => s.settings.quality);
  useEffect(() => {
    world.highway = H;
    setColliders([]);
    world.bounds = { x0: -500, x1: 1100, z0: -500, z1: 1000 };
    world.groundY = (x, z) => terrainHeight(x, z);
    world.occluders = [];
    return () => { world.highway = null; world.groundY = () => 0; world.vehicles = []; };
  }, [H]);

  const geo = useMemo(() => ({
    road: ribbon(H, -ROAD_HALF, ROAD_HALF, 0.02),
    shoulderL: ribbon(H, -ROAD_HALF - SHOULDER, -ROAD_HALF, 0.015),
    shoulderR: ribbon(H, ROAD_HALF, ROAD_HALF + SHOULDER, 0.015),
    edgeL: ribbon(H, -ROAD_HALF + 0.05, -ROAD_HALF + 0.2, 0.03),
    edgeR: ribbon(H, ROAD_HALF - 0.2, ROAD_HALF - 0.05, 0.03),
    centerSolidA: ribbon(H, -0.22, -0.08, 0.031, (i) => H.noPass[i]),
    centerSolidB: ribbon(H, 0.08, 0.22, 0.031, (i) => H.noPass[i]),
    centerDash: ribbon(H, -0.07, 0.07, 0.031, (i) => !H.noPass[i] && Math.floor(i / 2) % 2 === 0),
  }), [H]);

  const terrain = useMemo(() => {
    const W = 1500, D = 1400, cx = 265, cz = 220;
    const seg = quality === 'baja' ? 90 : 140;
    const g = new THREE.PlaneGeometry(W, D, seg, seg);
    g.rotateX(-Math.PI / 2);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + cx, z = p.getZ(i) + cz;
      p.setXYZ(i, x, terrainHeight(x, z) - 0.05, z);
    }
    g.computeVertexNormals();
    return g;
  }, [quality]);

  const scatter = useMemo(() => {
    let seed = 5;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const trees: [number, number, number][] = [], coffee: [number, number, number][] = [], houses: { x: number; z: number; rot: number; name: string }[] = [];
    for (let i = 0; i < (quality === 'baja' ? 220 : 420); i++) {
      const x = -320 + rnd() * 1170, z = -400 + rnd() * 1260;
      const d = distToRoad(x, z);
      if (d < 14) continue;
      trees.push([x, terrainHeight(x, z, d), z]);
    }
    // cafetales: hileras en las laderas
    for (let r = 0; r < 26; r++) {
      const ox = 140 + (r % 2) * 260, oz = 120 + Math.floor(r / 2) * 9;
      for (let c = 0; c < 26; c++) {
        const x = ox + c * 3.2 + (r % 3), z = oz + (c % 2) * 0.6;
        const d = distToRoad(x, z);
        if (d < 18) continue;
        coffee.push([x, terrainHeight(x, z, d), z]);
      }
    }
    const names = ['building_A_withoutBase', 'building_B_withoutBase', 'building_C_withoutBase'];
    for (let i = 0; i < 10; i++) {
      const k = Math.floor(rnd() * H.pts.length);
      const [tx, tz] = H.tan[k];
      const side = rnd() < 0.5 ? -1 : 1, off = 22 + rnd() * 18;
      const x = H.pts[k][0] - tz * off * side, z = H.pts[k][1] + tx * off * side;
      houses.push({ x, z, rot: Math.atan2(tx, tz) + (side > 0 ? -Math.PI / 2 : Math.PI / 2), name: names[i % names.length] });
    }
    return { trees, coffee, houses };
  }, [H, quality]);

  return (
    <StaticBatch>
      <OutdoorEnvironment />
      <Lights />
      <mesh geometry={terrain} material={pbr('grass', [120, 110], { tint: '#9fc27f' })} receiveShadow />
      <mesh geometry={geo.road} material={pbr('asphalt', [1, 1])} receiveShadow />
      <mesh geometry={geo.shoulderL} material={pbr('concrete', [0.3, 1], { tint: '#9b9a95' })} receiveShadow />
      <mesh geometry={geo.shoulderR} material={pbr('concrete', [0.3, 1], { tint: '#9b9a95' })} receiveShadow />
      <mesh geometry={geo.edgeL} material={MAT.std('#f4f4ee', 0.6)} />
      <mesh geometry={geo.edgeR} material={MAT.std('#f4f4ee', 0.6)} />
      <mesh geometry={geo.centerSolidA} material={MAT.std('#f2c230', 0.6)} />
      <mesh geometry={geo.centerSolidB} material={MAT.std('#f2c230', 0.6)} />
      <mesh geometry={geo.centerDash} material={MAT.std('#f2c230', 0.6)} />
      <Guardrails H={H} />
      <Instanced points={scatter.trees} kind="tree" />
      <Instanced points={scatter.coffee} kind="coffee" />
      <Mountains />
      <RoadSigns H={H} />
      {kit && <Houses kit={kit} items={scatter.houses} />}
      <Reten H={H} />
      <HighwayTraffic H={H} />
    </StaticBatch>
  );
}

function Houses({ kit, items }: { kit: CityKit; items: { x: number; z: number; rot: number; name: string }[] }) {
  return <>{['building_A_withoutBase', 'building_B_withoutBase', 'building_C_withoutBase'].map((n) => <KitInstances key={n} kit={kit} name={n} items={items.filter((h) => h.name === n).map((h) => ({ x: h.x, z: h.z, rot: h.rot, s: 4.5, y: terrainHeight(h.x, h.z) }))} />)}</>;
}

function Instanced({ points, kind }: { points: [number, number, number][]; kind: 'tree' | 'coffee' }) {
  const a = useRef<THREE.InstancedMesh>(null!), b = useRef<THREE.InstancedMesh>(null!);
  const crown = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);
  const trunk = useMemo(() => new THREE.CylinderGeometry(0.5, 0.6, 1, 6), []);
  useEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    points.forEach(([x, y, z], i) => {
      const s = kind === 'tree' ? 0.9 + ((i * 37) % 10) / 12 : 0.55 + ((i * 13) % 5) / 20;
      if (kind === 'tree') {
        m.compose(new THREE.Vector3(x, y + 1.6 * s, z), q, new THREE.Vector3(0.3 * s, 3.2 * s, 0.3 * s)); a.current.setMatrixAt(i, m);
        m.compose(new THREE.Vector3(x, y + 4.2 * s, z), q, new THREE.Vector3(2.4 * s, 2.2 * s, 2.4 * s)); b.current.setMatrixAt(i, m);
        b.current.setColorAt(i, c.setHSL(0.26 + ((i * 7) % 10) / 160, 0.45, 0.28 + ((i * 3) % 10) / 90));
      } else {
        m.compose(new THREE.Vector3(x, y + 0.3, z), q, new THREE.Vector3(0.06, 0.6, 0.06)); a.current.setMatrixAt(i, m);
        m.compose(new THREE.Vector3(x, y + 0.9 * s + 0.2, z), q, new THREE.Vector3(0.75 * s, 0.9 * s, 0.75 * s)); b.current.setMatrixAt(i, m);
        b.current.setColorAt(i, c.setHSL(0.33, 0.55, 0.2 + ((i * 7) % 5) / 60));
      }
    });
    a.current.instanceMatrix.needsUpdate = true; b.current.instanceMatrix.needsUpdate = true;
    if (b.current.instanceColor) b.current.instanceColor.needsUpdate = true;
    a.current.computeBoundingSphere(); b.current.computeBoundingSphere();
  }, [points, kind]);
  const leaf = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }), []);
  return (
    <>
      <instancedMesh ref={a} args={[trunk, MAT.std('#5b4632', 0.9), points.length]} castShadow />
      <instancedMesh ref={b} args={[crown, leaf, points.length]} castShadow />
    </>
  );
}

function Guardrails({ H }: { H: ReturnType<typeof highwayData> }) {
  const posts = useRef<THREE.InstancedMesh>(null!), rails = useRef<THREE.InstancedMesh>(null!);
  const items = useMemo(() => {
    const p: [number, number, number][] = [], r: { x: number; z: number; yaw: number; len: number }[] = [];
    const n = H.pts.length;
    for (let i = 0; i < n; i += 2) {
      if (H.curv[i] < 0.0042) continue;
      // lado exterior de la curva
      const [tx, tz] = H.tan[i], [tx2, tz2] = H.tan[(i + 3) % n];
      const turn = tx * tz2 - tz * tx2; // >0 gira a la izquierda (en coordenadas x,z)
      const side = turn > 0 ? 1 : -1;
      const off = ROAD_HALF + SHOULDER + 0.4;
      const x = H.pts[i][0] - tz * off * side, z = H.pts[i][1] + tx * off * side;
      p.push([x, 0.45, z]);
      const j = (i + 2) % n;
      const x2 = H.pts[j][0] - H.tan[j][1] * off * side, z2 = H.pts[j][1] + H.tan[j][0] * off * side;
      r.push({ x: (x + x2) / 2, z: (z + z2) / 2, yaw: Math.atan2(x2 - x, z2 - z), len: Math.hypot(x2 - x, z2 - z) + 0.1 });
    }
    return { p, r };
  }, [H]);
  useEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    items.p.forEach(([x, y, z], i) => { m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(0.12, 0.9, 0.12)); posts.current.setMatrixAt(i, m); });
    items.r.forEach((r, i) => { m.compose(new THREE.Vector3(r.x, 0.75, r.z), q.setFromEuler(new THREE.Euler(0, r.yaw, 0)), new THREE.Vector3(0.08, 0.32, r.len)); rails.current.setMatrixAt(i, m); });
    posts.current.instanceMatrix.needsUpdate = true; rails.current.instanceMatrix.needsUpdate = true;
    posts.current.computeBoundingSphere(); rails.current.computeBoundingSphere();
  }, [items]);
  const box = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  return (
    <>
      <instancedMesh ref={posts} args={[box, MAT.std('#8d9196', 0.4, 0.7), Math.max(1, items.p.length)]} castShadow />
      <instancedMesh ref={rails} args={[box, MAT.std('#c3c7cb', 0.3, 0.8), Math.max(1, items.r.length)]} castShadow />
    </>
  );
}

function Mountains() {
  const items = useMemo(() => Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2;
    const r = 780 + (i % 3) * 90;
    return { x: 265 + Math.cos(a) * r, z: 220 + Math.sin(a) * r, h: 160 + ((i * 53) % 140), w: 300 + ((i * 31) % 160) };
  }), []);
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.5, 1, 14, 5);
    const p = g.getAttribute('position'); const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.y > -0.49) { const k = 1 + Math.sin(v.x * 11 + v.z * 7) * 0.13; v.x *= k; v.z *= k; } p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  }, []);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: '#557f49', roughness: 1, flatShading: true }), []);
  return <>{items.map((h, i) => <mesh key={i} geometry={geo} material={m} position={[h.x, h.h / 2 - 10, h.z]} scale={[h.w, h.h, h.w]} />)}</>;
}

// ---------------- Señalización vial (diseños genéricos según el Manual de Señalización Vial) ----------------
const signTex = new Map<string, THREE.CanvasTexture>();
function signTexture(kind: 'limit' | 'warn' | 'reg' | 'info', text: string) {
  const key = kind + text;
  let t = signTex.get(key);
  if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (kind === 'limit' || kind === 'reg') {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
    g.lineWidth = 26; g.strokeStyle = '#c62828'; g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#111'; g.font = `800 ${kind === 'limit' ? 104 : 40}px system-ui`; g.fillText(text, 128, 132);
    if (kind === 'reg') { g.strokeStyle = '#c62828'; g.lineWidth = 16; g.beginPath(); g.moveTo(58, 198); g.lineTo(198, 58); g.stroke(); }
  } else if (kind === 'warn') {
    g.save(); g.translate(128, 128); g.rotate(Math.PI / 4);
    g.fillStyle = '#f9c80e'; g.fillRect(-84, -84, 168, 168); g.lineWidth = 10; g.strokeStyle = '#111'; g.strokeRect(-76, -76, 152, 152);
    g.restore();
    g.fillStyle = '#111'; g.font = '800 30px system-ui';
    text.split('\n').forEach((l, i, a) => g.fillText(l, 128, 128 + (i - (a.length - 1) / 2) * 34));
  } else {
    g.fillStyle = '#0b6b3a'; g.fillRect(8, 48, 240, 160); g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeRect(16, 56, 224, 144);
    g.fillStyle = '#fff'; g.font = '800 30px system-ui';
    text.split('\n').forEach((l, i, a) => g.fillText(l, 128, 128 + (i - (a.length - 1) / 2) * 36));
  }
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  signTex.set(key, t);
  return t;
}

export function RoadSign({ x, z, yaw, kind, text, size = 1.1 }: { x: number; z: number; yaw: number; kind: 'limit' | 'warn' | 'reg' | 'info'; text: string; size?: number }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: signTexture(kind, text), transparent: true, roughness: 0.5, side: THREE.FrontSide }), [kind, text]);
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <mesh geometry={new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8)} material={MAT.std('#9aa0a6', 0.4, 0.7)} position={[0, 1.2, -0.04]} castShadow />
      <mesh material={mat} position={[0, 2.2, 0]} scale={[size, size, 1]}><planeGeometry args={[1, 1]} /></mesh>
      <mesh geometry={new THREE.PlaneGeometry(1, 1)} material={MAT.std('#7d8288', 0.6, 0.4)} position={[0, 2.2, -0.01]} rotation={[0, Math.PI, 0]} scale={[size * 0.9, size * 0.9, 1]} />
    </group>
  );
}

function RoadSigns({ H }: { H: ReturnType<typeof highwayData> }) {
  const signs = useMemo(() => {
    const out: { x: number; z: number; yaw: number; kind: 'limit' | 'warn' | 'reg' | 'info'; text: string }[] = [];
    const n = H.pts.length;
    const at = (i: number, kind: 'limit' | 'warn' | 'reg' | 'info', text: string) => {
      const k = (i + n) % n;
      const [tx, tz] = H.tan[k];
      const off = ROAD_HALF + SHOULDER + 0.9;
      out.push({ x: H.pts[k][0] - tz * off, z: H.pts[k][1] + tx * off, yaw: Math.atan2(-tx, -tz), kind, text });
    };
    for (let i = 1; i < n; i++) {
      if (H.limit[i] !== H.limit[i - 1]) {
        at(i - 4, 'limit', String(H.limit[i]));
        if (H.limit[i] === 60) { at(i - 12, 'warn', 'CURVA\nPELIGROSA'); at(i + 2, 'reg', 'ADELANTAR'); }
      }
    }
    at(H.retenIdx - 165, 'warn', 'CONTROL\nDE TRÁNSITO\n500 m');
    at(H.retenIdx - 70, 'warn', 'REDUZCA\nVELOCIDAD');
    at(H.retenIdx - 4, 'reg', 'PARE');
    at(8, 'info', 'Vía Distrito\nVivir · km 0');
    at(H.exitIdx - 20, 'info', 'ENTRADA A\nLA CIUDAD');
    for (let km = 1; km * 333 < n; km++) at(km * 333, 'info', `km ${km}`);
    return out;
  }, [H]);
  return <>{signs.map((s, i) => <RoadSign key={i} {...s} />)}</>;
}

function Reten({ H }: { H: ReturnType<typeof highwayData> }) {
  const i = H.retenIdx;
  const [tx, tz] = H.tan[i];
  const px = H.pts[i][0], pz = H.pts[i][1];
  const right = (d: number, a = 0): [number, number] => [px - tz * d + tx * a, pz + tx * d + tz * a];
  const yaw = Math.atan2(tx, tz);
  const say = useGame((s) => s.say);
  const cones = useMemo(() => Array.from({ length: 9 }, (_, k) => right(ROAD_HALF - 0.4 - k * 0.15, -36 + k * 4)), [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const [ox, oz] = right(ROAD_HALF + 1.2, 6);
  const [o2x, o2z] = right(ROAD_HALF + 1.4, 10);
  const [cx, cz] = right(ROAD_HALF + 3.5, 14);
  const [sx, sz] = right(ROAD_HALF + 2.6, 2);
  return (
    <group>
      {cones.map(([x, z], k) => (
        <group key={k} position={[x, 0, z]}>
          <mesh position={[0, 0.36, 0]} castShadow><coneGeometry args={[0.2, 0.7, 12]} /><meshStandardMaterial color="#ff6d00" roughness={0.5} /></mesh>
          <mesh position={[0, 0.42, 0]}><cylinderGeometry args={[0.135, 0.15, 0.1, 12]} /><meshStandardMaterial color="#ffffff" /></mesh>
        </group>
      ))}
      <group position={[cx, 0, cz]} rotation={[0, yaw, 0]} userData={{ noBatch: true }}><Vehicle kind="transito" flashing /></group>
      <group position={[sx, 0, sz]} rotation={[0, yaw + Math.PI, 0]}>
        <mesh position={[0, 1, 0]} castShadow><boxGeometry args={[2.6, 0.9, 0.08]} /><meshStandardMaterial color="#0b6b3a" /></mesh>
        <mesh position={[0, 1, -0.045]} rotation={[0, Math.PI, 0]}><planeGeometry args={[2.4, 0.7]} /><meshBasicMaterial map={signTexture('info', 'CONTROL\nDE TRÁNSITO')} /></mesh>
        {[-1.1, 1.1].map((x) => <mesh key={x} position={[x, 0.3, 0]}><boxGeometry args={[0.08, 0.6, 0.08]} /><meshStandardMaterial color="#888" /></mesh>)}
      </group>
      <Npc id="npc-agente-transito" x={ox} z={oz} face={yaw + Math.PI} name="Agente Ramírez" role="Agente de tránsito" shirt="#2e5e3a" idleAction="wave"
        look={{ body: 'm', outfit: 'trabajo', shirt: '#2e5e3a', pants: '#263238', vest: true, hair: '#121212', skin: '#a86f4c', badge: true }}
        onTalk={() => say({ speaker: 'Agente Ramírez', role: 'Agente de tránsito', lines: ['Buenas. Este es un control de tránsito. Si viene conduciendo, detenga el vehículo junto a los conos y tenga sus documentos a la mano.'] })} />
      <Npc id="npc-agente-transito2" x={o2x} z={o2z} face={yaw + Math.PI} name="Agente Torres" role="Agente de tránsito" shirt="#2e5e3a"
        look={{ body: 'f', outfit: 'trabajo', shirt: '#2e5e3a', pants: '#263238', vest: true, hair: '#2b1d14', hairStyle: 'recogido', skin: '#c68e6a', badge: true }}
        onTalk={() => say({ speaker: 'Agente Torres', role: 'Agente de tránsito', lines: ['Recuerde: conducir bajo los efectos del alcohol pone en riesgo su vida y la de los demás.'] })} />
    </group>
  );
}

function HighwayTraffic({ H }: { H: ReturnType<typeof highwayData> }) {
  const cars = useMemo(() => [
    { u: 0.15, dir: 1, v: 21, kind: 'hatch' as VehicleKind, color: '#b0bec5' }, { u: 0.6, dir: 1, v: 23, kind: 'suv' as VehicleKind, color: '#212121' },
    { u: 0.3, dir: -1, v: 18, kind: 'bus' as VehicleKind, color: '#0b6b3a' }, { u: 0.8, dir: -1, v: 20, kind: 'sedan' as VehicleKind, color: '#c62828' },
    { u: 0.45, dir: -1, v: 21, kind: 'pickup' as VehicleKind, color: '#eceff1' }, { u: 0.95, dir: 1, v: 19, kind: 'taxi' as VehicleKind, color: '' },
  ], []);
  useEffect(() => { world.vehicles = cars.map(() => ({ x: 1e6, z: 1e6 })); return () => { world.vehicles = []; }; }, [cars]);
  return <>{cars.map((c, k) => <HCar key={k} idx={k} H={H} {...c} />)}</>;
}

function HCar({ idx, H, u, dir, v, kind, color }: { idx: number; H: ReturnType<typeof highwayData>; u: number; dir: number; v: number; kind: VehicleKind; color: string }) {
  const g = useRef<THREE.Group>(null!);
  const body = useRef<THREE.Group>(null);
  const s = useRef(u * H.pts.length);
  const spd = useRef(v);
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const n = H.pts.length;
    const i = ((Math.floor(s.current) % n) + n) % n;
    const [tx, tz] = H.tan[i];
    const lat = 1.8 * dir;
    const x = H.pts[i][0] - tz * lat, z = H.pts[i][1] + tx * lat;
    const hx = tx * dir, hz = tz * dir;
    // detenerse si el jugador está adelante en el mismo carril
    const px = world.player.x - x, pz = world.player.z - z;
    const ahead = px * hx + pz * hz, lateral = Math.abs(px * hz - pz * hx);
    let target = Math.min(v, H.limit[i] / 3.6 + 1);
    if (ahead > 0 && ahead < 16 && lateral < 2.4) target = 0;
    spd.current += (target - spd.current) * Math.min(1, dt * (target === 0 ? 4 : 0.8));
    s.current += (spd.current * dt / 3) * dir;
    g.current.position.set(x, 0, z);
    g.current.rotation.y = Math.atan2(hx, hz);
    spinWheels(body.current, spd.current * dt);
    if (world.vehicles[idx]) { world.vehicles[idx].x = x; world.vehicles[idx].z = z; }
  });
  return <group ref={g} userData={{ noBatch: true }}><Vehicle ref={body} kind={kind} color={color || undefined} /></group>;
}
