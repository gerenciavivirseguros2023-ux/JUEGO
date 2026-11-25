// Fachadas arquitectónicas de los edificios de misión y del Centro Vivir Seguros (coordenadas locales:
// edificio centrado en el origen, fachada principal hacia +z, puerta en z = d/2).
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Label, GEO } from './kit';
import { pbr } from './textures';
import { MAT, rbox, Plant } from './furniture';
import { Vehicle } from './props';
import { BRAND } from '../game/brand';
import type { SectorId } from '../game/types';

type V3 = [number, number, number];
const BOX = GEO.box;

const glassMat = () => MAT.std('#5f7f94', 0.06, 0.75);
const darkGlass = () => MAT.std('#33464f', 0.08, 0.8);

function B({ p, s, m, r, shadow = true }: { p: V3; s: V3; m: THREE.Material; r?: V3; shadow?: boolean }) {
  return <mesh geometry={BOX} material={m} position={p} scale={s} rotation={r} castShadow={shadow} receiveShadow />;
}

/** Instancias de cajas (parteluces, barandas) para reducir llamadas de dibujo. */
function Boxes({ items, m }: { items: { p: V3; s: V3 }[]; m: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useEffect(() => {
    const mt = new THREE.Matrix4(), q = new THREE.Quaternion();
    items.forEach((it, i) => { mt.compose(new THREE.Vector3(...it.p), q, new THREE.Vector3(...it.s)); ref.current.setMatrixAt(i, mt); });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={ref} args={[BOX, m, items.length]} castShadow receiveShadow />;
}

interface FacadeProps {
  w: number; d: number; floors: number; fh?: number; wall: string; surface?: 'plaster' | 'concrete';
  sign: string; signBg: string; signFg?: string; accent: string; ground?: 'glass' | 'solid'; balconies?: boolean; fins?: boolean;
}

export function ModernBlock({ w, d, floors, fh = 3.3, wall, surface = 'plaster', sign, signBg, signFg = '#ffffff', accent, ground = 'glass', balconies, fins }: FacadeProps) {
  const h = floors * fh + 0.6;
  const wallM = pbr(surface, [w / 4, h / 4], { tint: wall });
  const mull = useMemo(() => {
    const out: { p: V3; s: V3 }[] = [];
    for (let x = -w / 2 + 1.2; x <= w / 2 - 1.2; x += 1.8) out.push({ p: [x, (h + fh) / 2, d / 2 + 0.08], s: [0.09, h - fh - 0.6, 0.12] });
    for (let z = -d / 2 + 1.2; z <= d / 2 - 1.2; z += 1.8) for (const sx of [-1, 1]) out.push({ p: [sx * (w / 2 + 0.08), (h + fh) / 2, z], s: [0.12, h - fh - 0.6, 0.09] });
    return out;
  }, [w, d, h, fh]);
  const balc = useMemo(() => {
    if (!balconies) return [] as { p: V3; s: V3 }[];
    const out: { p: V3; s: V3 }[] = [];
    for (let f = 1; f < floors; f++) for (let x = -w / 2 + 3; x <= w / 2 - 3; x += 4.2) out.push({ p: [x, f * fh + 0.1, d / 2 + 0.75], s: [3.4, 0.16, 1.5] });
    return out;
  }, [balconies, floors, fh, w, d]);
  const finItems = useMemo(() => {
    if (!fins) return [] as { p: V3; s: V3 }[];
    const out: { p: V3; s: V3 }[] = [];
    for (let x = -w / 2 + 0.9; x <= w / 2 - 0.9; x += 1.8) out.push({ p: [x, h / 2 + fh / 2, d / 2 + 0.3], s: [0.12, h - fh, 0.55] });
    return out;
  }, [fins, w, d, h, fh]);
  return (
    <group>
      <B p={[0, h / 2, 0]} s={[w, h, d]} m={wallM} />
      {/* cintas de vidrio por piso (fachada y laterales) */}
      {Array.from({ length: floors - 1 }, (_, i) => {
        const y = (i + 1) * fh + fh * 0.52;
        return (
          <group key={i}>
            <B p={[0, y, d / 2 + 0.02]} s={[w - 1.2, fh * 0.58, 0.06]} m={glassMat()} />
            <B p={[-w / 2 - 0.02, y, 0]} s={[0.06, fh * 0.58, d - 1.2]} m={glassMat()} />
            <B p={[w / 2 + 0.02, y, 0]} s={[0.06, fh * 0.58, d - 1.2]} m={glassMat()} />
            <B p={[0, (i + 1) * fh + 0.08, d / 2 + 0.12]} s={[w + 0.1, 0.14, 0.2]} m={MAT.std(accent, 0.5)} />
          </group>
        );
      })}
      <Boxes items={mull} m={MAT.std('#3a3f45', 0.35, 0.6)} />
      {balc.length > 0 && <Boxes items={balc} m={MAT.std('#e8e4dc', 0.6)} />}
      {balc.length > 0 && <Boxes items={balc.map((b) => ({ p: [b.p[0], b.p[1] + 0.55, b.p[2] + 0.72] as V3, s: [3.4, 0.95, 0.04] as V3 }))} m={MAT.glass('#bcd9e2', 0.35)} />}
      {finItems.length > 0 && <Boxes items={finItems} m={MAT.std(accent, 0.45)} />}
      {/* planta baja */}
      {ground === 'glass' ? (
        <>
          <B p={[0, fh / 2, d / 2 + 0.03]} s={[w - 0.8, fh - 0.4, 0.06]} m={darkGlass()} />
          {Array.from({ length: Math.floor(w / 2.4) }, (_, i) => <B key={i} p={[-w / 2 + 0.4 + (i + 0.5) * ((w - 0.8) / Math.floor(w / 2.4)), fh / 2, d / 2 + 0.07]} s={[0.07, fh - 0.4, 0.08]} m={MAT.blackMetal()} />)}
        </>
      ) : null}
      {/* acceso: portal, marquesina con luces y letrero */}
      <B p={[0, 1.25, d / 2 + 0.1]} s={[3.6, 2.5, 0.08]} m={MAT.glass('#a9c9d4', 0.45)} shadow={false} />
      <B p={[0, fh - 0.15, d / 2 + 1.5]} s={[6.5, 0.22, 3.0]} m={MAT.std('#ece9e2', 0.5)} />
      {[-1, 1].map((sx) => <mesh key={sx} geometry={GEO.cyl} material={MAT.std('#2a2d31', 0.4, 0.6)} position={[sx * 2.9, (fh - 0.25) / 2, d / 2 + 2.7]} scale={[0.16, fh - 0.25, 0.16]} castShadow />)}
      {[-2, 0, 2].map((x) => <B key={x} p={[x, fh - 0.27, d / 2 + 1.5]} s={[0.5, 0.02, 0.5]} m={MAT.emissive('#fff4dc', 2)} shadow={false} />)}
      <B p={[0, fh + 0.35, d / 2 + 2.9]} s={[6.3, 0.75, 0.16]} m={MAT.std(signBg, 0.4)} />
      <Label text={sign} p={[0, fh + 0.35, d / 2 + 2.99]} w={6} h={0.62} bg={signBg} fg={signFg} />
      {/* azotea */}
      <B p={[0, h + 0.35, 0]} s={[w + 0.2, 0.7, d + 0.2]} m={wallM} />
      <B p={[0, h + 0.05, 0]} s={[w - 0.6, 0.1, d - 0.6]} m={MAT.std('#7b7f83', 0.9)} />
      {[[-w / 4, -d / 4], [w / 5, d / 6], [w / 3, -d / 4]].map(([x, z], i) => (
        <group key={i} position={[x, h + 0.1, z]}>
          <mesh geometry={rbox(2, 1.1, 1.4, 0.06)} material={MAT.std('#b9bdc1', 0.4, 0.5)} position={[0, 0.55, 0]} castShadow />
          <mesh geometry={GEO.cyl} material={MAT.std('#30343a', 0.4, 0.6)} position={[0, 1.12, 0]} scale={[0.9, 0.05, 0.9]} />
        </group>
      ))}
      <Plant p={[-3.8, 0, d / 2 + 1.2]} size={1.3} pot="#5a5f63" />
      <Plant p={[3.8, 0, d / 2 + 1.2]} size={1.3} pot="#5a5f63" />
    </group>
  );
}

function SawtoothRoof({ w, d, y }: { w: number; d: number; y: number }) {
  const n = Math.floor(d / 4);
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const z = -d / 2 + 2 + i * 4;
        return (
          <group key={i} position={[0, y, z]}>
            <mesh geometry={BOX} material={MAT.std('#9aa0a6', 0.5, 0.6)} position={[0, 1, 0.4]} rotation={[-0.55, 0, 0]} scale={[w, 0.12, 4.2]} castShadow />
            <mesh geometry={BOX} material={glassMat()} position={[0, 1.05, -1.75]} scale={[w - 0.4, 2, 0.06]} />
          </group>
        );
      })}
    </group>
  );
}

function RollerDoor({ p, w = 4, h = 4 }: { p: V3; w?: number; h?: number }) {
  const ribs = useMemo(() => Array.from({ length: Math.floor(h / 0.25) }, (_, i) => ({ p: [p[0], 0.15 + i * 0.25, p[2] + 0.06] as V3, s: [w, 0.04, 0.03] as V3 })), [p, w, h]);
  return (
    <group>
      <B p={[p[0], h / 2, p[2]]} s={[w, h, 0.1]} m={MAT.std('#aab2b8', 0.5, 0.6)} />
      <Boxes items={ribs} m={MAT.std('#8d969d', 0.5, 0.6)} />
      <B p={[p[0], h + 0.2, p[2] + 0.05]} s={[w + 0.4, 0.4, 0.3]} m={MAT.std('#f2b705', 0.5)} />
    </group>
  );
}

function Container({ p, color, rot = 0 }: { p: V3; color: string; rot?: number }) {
  const ribs = useMemo(() => Array.from({ length: 20 }, (_, i) => ({ p: [-2.9 + i * 0.3, 1.3, 1.23] as V3, s: [0.08, 2.4, 0.04] as V3 })), []);
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <B p={[0, 1.3, 0]} s={[6, 2.6, 2.44]} m={MAT.std(color, 0.6, 0.3)} />
      <Boxes items={ribs} m={MAT.std(color, 0.6, 0.3)} />
    </group>
  );
}

/** Edificio de misión específico de cada sector. */
export function SectorFacade({ id, w, d }: { id: SectorId; w: number; d: number }) {
  switch (id) {
    case 'hotel':
      return (
        <group>
          <ModernBlock w={w} d={d} floors={6} wall="#efe3cf" sign="HOTEL MIRADOR DEL CAFÉ" signBg="#6b4a2f" accent="#b5651d" balconies />
          <B p={[w / 2 - 1.2, 12, d / 2 + 0.6]} s={[1.6, 10, 0.4]} m={MAT.std('#6b4a2f', 0.4)} />
          <Label text="HOTEL" p={[w / 2 - 1.2, 12, d / 2 + 0.81]} r={[0, 0, Math.PI / 2]} w={8} h={1.3} bg="#6b4a2f" fg="#ffe9c4" />
          <mesh geometry={rbox(9, 0.05, 1.6, 0.02)} material={pbr('carpet', [3, 1], { tint: '#7a1f2b' })} position={[0, 0.03, d / 2 + 3.5]} receiveShadow />
        </group>
      );
    case 'clinica':
      return (
        <group>
          <ModernBlock w={w} d={d} floors={4} wall="#f4f7f8" sign="CLÍNICA SANTA LUCÍA DEL NORTE" signBg="#00897b" accent="#00897b" fins />
          <B p={[-w / 2 + 3.5, 1.8, d / 2 + 3]} s={[6, 0.25, 5]} m={MAT.std('#e9eef0', 0.5)} />
          <Label text="URGENCIAS" p={[-w / 2 + 3.5, 2.25, d / 2 + 5.55]} w={4} h={0.55} bg="#00695c" fg="#ffffff" />
        </group>
      );
    case 'colegio':
      return (
        <group>
          <ModernBlock w={w} d={d} floors={2} wall="#e9c99f" surface="plaster" sign="INSTITUCIÓN EDUCATIVA NUEVO HORIZONTE" signBg="#3a7bd5" accent="#3a7bd5" ground="solid" />
          {/* asta con bandera de Colombia */}
          <mesh geometry={GEO.cyl} material={MAT.chrome()} position={[w / 2 - 2, 4, d / 2 + 4]} scale={[0.1, 8, 0.1]} castShadow />
          {(['#fcd116', '#003893', '#ce1126'] as const).map((c, i) => <B key={c} p={[w / 2 - 0.9, 7.6 - [0, 0.45, 0.68][i], d / 2 + 4]} s={[2, i === 0 ? 0.6 : 0.3, 0.03]} m={MAT.std(c, 0.7)} shadow={false} />)}
          {Array.from({ length: 12 }, (_, i) => <B key={i} p={[-w / 2 + 1 + i * (w - 2) / 11, 0.75, d / 2 + 5.5]} s={[0.05, 1.5, 0.05]} m={MAT.std('#2e7d32', 0.5, 0.5)} />)}
          <B p={[0, 1.45, d / 2 + 5.5]} s={[w - 2, 0.05, 0.05]} m={MAT.std('#2e7d32', 0.5, 0.5)} />
        </group>
      );
    case 'fabrica':
      return (
        <group>
          <B p={[0, 4, 0]} s={[w, 8, d]} m={pbr('concrete', [w / 4, 2], { tint: '#cfd3d7' })} />
          <SawtoothRoof w={w} d={d} y={8} />
          <RollerDoor p={[-7, 0, d / 2 + 0.02]} w={5} h={4.5} />
          <RollerDoor p={[8, 0, d / 2 + 0.02]} w={5} h={4.5} />
          <B p={[0, 1.25, d / 2 + 0.06]} s={[3, 2.5, 0.06]} m={MAT.glass('#a9c9d4', 0.45)} shadow={false} />
          <B p={[0, 6.2, d / 2 + 0.1]} s={[12, 1, 0.16]} m={MAT.std('#8e44ad', 0.4)} />
          <Label text="CONFECCIONES Y EMPAQUES DEL VALLE" p={[0, 6.2, d / 2 + 0.19]} w={11.5} h={0.8} bg="#8e44ad" fg="#ffffff" />
          <mesh geometry={GEO.cyl} material={pbr('concrete', [1, 4], { tint: '#b5aaa0' })} position={[w / 2 - 3, 9, -d / 2 + 3]} scale={[1.6, 18, 1.6]} castShadow />
          <mesh geometry={GEO.cyl} material={MAT.std('#c62828', 0.5)} position={[w / 2 - 3, 17.5, -d / 2 + 3]} scale={[1.7, 0.6, 1.7]} />
        </group>
      );
    case 'transporte':
      return (
        <group>
          <B p={[0, 5, 0]} s={[w, 10, d]} m={pbr('concrete', [w / 4, 2.5], { tint: '#c3ccd4' })} />
          <mesh geometry={new THREE.CylinderGeometry(d / 2, d / 2, w, 24, 1, false, 0, Math.PI)} material={MAT.std('#9fb0c0', 0.45, 0.6)} position={[0, 10, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.25]} castShadow />
          {[-9, -3, 3].map((x) => <RollerDoor key={x} p={[x, 0, d / 2 + 0.02]} w={4.6} h={5} />)}
          <B p={[10, 1.25, d / 2 + 0.06]} s={[3, 2.5, 0.06]} m={MAT.glass('#a9c9d4', 0.45)} shadow={false} />
          <B p={[0, 7.8, d / 2 + 0.1]} s={[14, 1.1, 0.16]} m={MAT.std('#1e88e5', 0.4)} />
          <Label text="LOGÍSTICA ANDINA EXPRESS" p={[0, 7.8, d / 2 + 0.19]} w={13.5} h={0.9} bg="#1e88e5" fg="#ffffff" />
          <group position={[-w / 2 - 5, 0, 2]} rotation={[0, Math.PI / 2, 0]}><Vehicle len={9} wid={2.5} body="#eceff1" cab="#1e88e5" /></group>
          <Container p={[w / 2 + 4, 0, -4]} color="#c0392b" rot={Math.PI / 2} />
          <Container p={[w / 2 + 4, 2.6, -4]} color="#1e6f9f" rot={Math.PI / 2} />
          <Container p={[w / 2 + 7, 0, -4]} color="#2e7d32" rot={Math.PI / 2} />
        </group>
      );
    case 'comercio':
      return (
        <group>
          <ModernBlock w={w} d={d} floors={3} wall="#f6e2cf" sign="ALMACÉN DOÑA ESPERANZA" signBg="#c62828" accent="#c62828" />
          {[-9, -4.5, 4.5, 9].map((x) => <Awning key={x} p={[x, 2.9, d / 2 + 0.6]} />)}
        </group>
      );
    case 'construccion':
      return <ConstructionSite w={w} d={d} />;
    case 'mina':
      return <MineEntrance w={w} d={d} />;
  }
}

function Awning({ p }: { p: V3 }) {
  return (
    <group position={p}>
      {Array.from({ length: 6 }, (_, i) => <B key={i} p={[-1.5 + i * 0.6 + 0.3, 0, 0.6]} r={[0.45, 0, 0]} s={[0.6, 0.05, 1.5]} m={MAT.std(i % 2 ? '#ffffff' : '#c62828', 0.7)} />)}
    </group>
  );
}

function ConstructionSite({ w, d }: { w: number; d: number }) {
  const cols = useMemo(() => {
    const out: { p: V3; s: V3 }[] = [];
    for (let x = -w / 2 + 1; x <= w / 2 - 1; x += 5.5) for (let z = -d / 2 + 1; z <= d / 2 - 1; z += 4.5) out.push({ p: [x, 6, z], s: [0.5, 12, 0.5] });
    return out;
  }, [w, d]);
  const scaff = useMemo(() => {
    const out: { p: V3; s: V3 }[] = [];
    for (let x = -w / 2; x <= w / 2; x += 2) out.push({ p: [x, 5, d / 2 + 1.2], s: [0.06, 10, 0.06] }, { p: [x, 5, d / 2 + 2.2], s: [0.06, 10, 0.06] });
    for (let y = 2; y <= 10; y += 2) out.push({ p: [0, y, d / 2 + 1.7], s: [w, 0.08, 1.1] });
    return out;
  }, [w, d]);
  return (
    <group>
      <Boxes items={cols} m={pbr('concrete', [1, 3], { tint: '#bdbdbd' })} />
      {[0, 4, 8, 12].map((y) => <B key={y} p={[0, y + 0.15, 0]} s={[w, 0.3, d]} m={pbr('concrete', [w / 4, d / 4], { tint: '#c9c9c9' })} />)}
      <Boxes items={scaff} m={MAT.std('#f5a400', 0.5, 0.5)} />
      {/* malla de seguridad */}
      <B p={[0, 5, d / 2 + 2.3]} s={[w, 10, 0.02]} m={MAT.glass('#2e7d32', 0.35)} shadow={false} />
      {/* cerramiento con avisos */}
      <B p={[0, 1.1, d / 2 + 4.5]} s={[w + 4, 2.2, 0.08]} m={MAT.std('#e9ecef', 0.6)} />
      <B p={[0, 1.25, d / 2 + 4.56]} s={[12, 1.2, 0.02]} m={MAT.std('#f5a400', 0.5)} />
      <Label text="OBRA EN CONSTRUCCIÓN · USE EPP" p={[0, 1.25, d / 2 + 4.58]} w={11.5} h={0.9} bg="#f5a400" fg="#1b1b1b" />
      <B p={[0, 1.15, d / 2 + 4.5]} s={[4.2, 2.3, 0.1]} m={MAT.std('#424242', 0.5)} />
      <Crane x={-w / 2 + 3} z={-d / 2 + 2} />
    </group>
  );
}

function Crane({ x, z }: { x: number; z: number }) {
  const truss = useMemo(() => {
    const out: { p: V3; s: V3 }[] = [];
    for (const sx of [-0.6, 0.6]) for (const sz of [-0.6, 0.6]) out.push({ p: [sx, 13, sz], s: [0.12, 26, 0.12] });
    for (let y = 1; y < 26; y += 1.5) out.push({ p: [0, y, 0.6], s: [1.3, 0.08, 0.08] }, { p: [0, y, -0.6], s: [1.3, 0.08, 0.08] }, { p: [0.6, y, 0], s: [0.08, 0.08, 1.3] }, { p: [-0.6, y, 0], s: [0.08, 0.08, 1.3] });
    out.push({ p: [7, 26.2, 0], s: [20, 0.6, 0.9] }, { p: [-4.5, 26.2, 0], s: [5, 0.6, 0.9] }, { p: [-6, 25.4, 0], s: [2, 1.5, 1.6] });
    return out;
  }, []);
  const hook = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => { hook.current.rotation.y = Math.sin(clock.elapsedTime * 0.1) * 0.6; });
  return (
    <group position={[x, 0, z]}>
      <group ref={hook} userData={{ noBatch: true }}><Boxes items={truss} m={MAT.std('#f5a400', 0.5, 0.4)} />
        <mesh geometry={BOX} material={MAT.blackMetal()} position={[14, 20, 0]} scale={[0.04, 12, 0.04]} />
        <mesh geometry={BOX} material={MAT.std('#555', 0.6)} position={[14, 13.8, 0]} scale={[1.6, 0.6, 1.6]} castShadow />
      </group>
    </group>
  );
}

function MineEntrance({ w, d }: { w: number; d: number }) {
  const mountain = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 4);
    const pos = g.getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = Math.sin(v.x * 5.1) * Math.cos(v.z * 4.3) * 0.08 + Math.sin(v.y * 9 + v.x * 3) * 0.04;
      v.multiplyScalar(1 + n);
      if (v.y < 0) v.y *= 0.05;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const truss = useMemo(() => {
    const out: { p: V3; s: V3 }[] = [];
    for (const sx of [-1.8, 1.8]) for (const sz of [-1.2, 1.2]) out.push({ p: [sx, 7, sz], s: [0.25, 14, 0.25] });
    for (let y = 2; y < 14; y += 2) out.push({ p: [0, y, 1.2], s: [3.8, 0.15, 0.15] }, { p: [0, y, -1.2], s: [3.8, 0.15, 0.15] });
    return out;
  }, []);
  const wheel = useRef<THREE.Mesh>(null!);
  useFrame((_, dt) => { wheel.current.rotation.z += dt * 0.8; });
  return (
    <group>
      <mesh geometry={mountain} material={pbr('rock', [6, 4], { tint: '#9a8670' })} position={[0, 0, -3]} scale={[w * 0.75, 15, d * 0.65]} castShadow receiveShadow />
      {/* portal de la bocamina */}
      <B p={[0, 2.6, d / 2 - 1]} s={[7.5, 5.2, 3]} m={pbr('concrete', [2, 1.5], { tint: '#a99d8f' })} />
      <B p={[0, 1.9, d / 2 + 0.52]} s={[4.2, 3.8, 0.05]} m={MAT.std('#0b0806', 1)} />
      {[-2.2, 2.2].map((x) => <B key={x} p={[x, 1.9, d / 2 + 0.6]} s={[0.3, 3.9, 0.3]} m={pbr('woodDark', [0.3, 1])} />)}
      <B p={[0, 3.95, d / 2 + 0.6]} s={[4.8, 0.35, 0.35]} m={pbr('woodDark', [1, 0.2])} />
      <B p={[0, 4.75, d / 2 + 0.55]} s={[7, 0.9, 0.1]} m={MAT.std('#f2b705', 0.5)} />
      <Label text="MINERALES LA ESPERANZA" p={[0, 4.75, d / 2 + 0.61]} w={6.6} h={0.7} bg="#f2b705" fg="#1b1b1b" />
      {/* castillete */}
      <group position={[w / 2 - 4, 0, d / 2 - 3]}>
        <Boxes items={truss} m={MAT.std('#7a3b1d', 0.6, 0.4)} />
        <mesh ref={wheel} userData={{ noBatch: true }} geometry={new THREE.TorusGeometry(1.4, 0.12, 8, 24)} material={MAT.std('#424242', 0.5, 0.6)} position={[0, 14.4, 0]} castShadow />
      </group>
      {/* pilas de material */}
      {[[-w / 2 + 3, d / 2 + 2], [-w / 2 + 7, d / 2 + 3.5]].map(([x, z], i) => <mesh key={i} geometry={GEO.cone} material={pbr('gravel', [2, 2], { tint: '#8d7a66' })} position={[x, 1.2, z]} scale={[5, 2.4, 5]} castShadow receiveShadow />)}
    </group>
  );
}

/** Logotipo oficial (si existe en public/brand) con proporciones preservadas; si no, nombre en texto. */
export function BrandLogo3D({ p, maxW, maxH, r, src = BRAND.logoLight }: { p: V3; maxW: number; maxH: number; r?: V3; src?: string }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    new THREE.TextureLoader().load(src, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; setTex(t); }, undefined, () => setTex(null));
  }, [src]);
  if (!tex) return <Label text="Vivir Seguros" p={p} r={r} w={maxW * 0.8} h={maxH * 0.6} bg="#ffffff" fg={BRAND.green} />;
  const img = tex.image as { width: number; height: number };
  const ar = img.width / img.height;
  const w = Math.min(maxW, maxH * ar);
  const h = w / ar;
  return (
    <group position={p} rotation={r}>
      <mesh position={[0, 0, -0.01]} geometry={GEO.plane} scale={[w + 0.4, h + 0.3, 1]} material={MAT.std('#ffffff', 0.5)} />
      <mesh geometry={GEO.plane} scale={[w, h, 1]}><meshBasicMaterial map={tex} transparent toneMapped={false} /></mesh>
    </group>
  );
}

/** Exterior del Centro Vivir Seguros: volumen blanco, muro cortina, franja verde y alero. */
export function HQExterior() {
  const mull = useMemo(() => {
    const out: { p: V3; s: V3 }[] = [];
    for (let x = -10; x <= 10; x += 1.6) out.push({ p: [x, 4.5, 10.12], s: [0.08, 8.6, 0.14] });
    for (let y = 1; y <= 9; y += 3) out.push({ p: [0, y, 10.12], s: [21, 0.1, 0.14] });
    return out;
  }, []);
  return (
    <group>
      <B p={[0, 4.75, 0]} s={[28, 9.5, 20]} m={pbr('plaster', [7, 2.5], { tint: '#fbfbf8' })} />
      <B p={[0, 4.5, 10.04]} s={[21, 8.6, 0.06]} m={glassMat()} />
      <Boxes items={mull} m={MAT.std('#2a2d31', 0.35, 0.6)} />
      <B p={[-12.4, 4.75, 10.1]} s={[2.6, 9.5, 0.3]} m={pbr('woodDark', [1, 3])} />
      <B p={[12.4, 4.75, 10.1]} s={[2.6, 9.5, 0.3]} m={pbr('woodDark', [1, 3])} />
      <B p={[0, 9.7, 0.6]} s={[29.5, 0.4, 22]} m={MAT.std('#f4f4f2', 0.5)} />
      <B p={[0, 9.45, 11.55]} s={[29.5, 0.12, 0.2]} m={MAT.emissive(BRAND.green, 0.8)} />
      <B p={[0, 3.1, 12]} s={[9, 0.25, 4]} m={MAT.std('#f4f4f2', 0.5)} />
      {[-1.5, 0, 1.5].map((x) => <B key={x} p={[x, 2.96, 12.6]} s={[0.6, 0.02, 0.6]} m={MAT.emissive('#fff4dc', 2)} shadow={false} />)}
      <B p={[0, 1.3, 10.16]} s={[3.4, 2.6, 0.05]} m={MAT.glass('#a9c9d4', 0.4)} shadow={false} />
      <B p={[0, 7.2, 10.2]} s={[13, 1.3, 0.14]} m={MAT.std(BRAND.green, 0.4)} />
      <Label text="CENTRO VIVIR SEGUROS" p={[0, 7.2, 10.28]} w={12.4} h={1.05} bg={BRAND.green} fg="#ffffff" />
      <Label text="¡Contigo siempre!" p={[0, 5.9, 10.12]} w={4.6} h={0.55} bg="#ffffff" fg={BRAND.green} />
      <BrandLogo3D p={[0, 11.4, 0]} maxW={10} maxH={2.6} />
      {/* tótem de acceso con el logo vertical oficial (ambas caras) */}
      <group position={[-8.2, 0, 14.2]}>
        <B p={[0, 1.75, 0]} s={[1.9, 3.5, 0.5]} m={MAT.std('#fbfaf7', 0.5)} />
        <B p={[0, 0.1, 0]} s={[2.1, 0.2, 0.7]} m={MAT.std('#2a2d31', 0.5)} />
        <BrandLogo3D p={[0, 1.95, 0.26]} maxW={1.5} maxH={2.6} src={BRAND.logoVertical} />
        <BrandLogo3D p={[0, 1.95, -0.26]} r={[0, Math.PI, 0]} maxW={1.5} maxH={2.6} src={BRAND.logoVertical} />
      </group>
      <Plant p={[-5, 0, 11.6]} size={1.5} pot="#e8e4dc" />
      <Plant p={[5, 0, 11.6]} size={1.5} pot="#e8e4dc" />
    </group>
  );
}
