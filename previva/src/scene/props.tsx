// Biblioteca de objetos 3D procedurales low-poly. Todo se genera con primitivas compartidas,
// por lo que no se descargan modelos externos (carga inicial mínima).
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Box, Cyl, Cone, Ball, Flat, Label, mat } from './kit';
import { Sofa as SofaF, Plant as PlantF, Desk as DeskF, Bookshelf as BookshelfF, SideChair, MAT, rbox } from './furniture';
import { pbr } from './textures';

/** Superficie mojada: casi espejo, refleja el entorno (piso mojado realista). */
const WET = new THREE.MeshStandardMaterial({ color: '#9fb8c4', roughness: 0.03, metalness: 0.25, transparent: true, opacity: 0.55, envMapIntensity: 2 });
const OIL = new THREE.MeshStandardMaterial({ color: '#0f0f10', roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.85, envMapIntensity: 1.6 });
import type { PropDef } from '../game/types';
import type { Rect } from '../game/layout';

/** Huella de colisión (ancho x, fondo z) para objetos sólidos. */
export const FOOTPRINT: Record<string, [number, number]> = {
  slide: [1.2, 4.2], soccerGoal: [3.4, 1.4], bleachers: [5, 2.2], washbasins: [2.6, 0.7], firstAidPost: [2.4, 2], schoolFence: [6, 0.2],
  recycleCart: [1.4, 2.4], friesCart: [1.8, 1.1], coffeeCart: [1, 0.8], fruitCart: [1.8, 1], arepaGrill: [1.6, 0.9], phoneStall: [1.2, 0.8],
  counter: [3, 0.8], sofa: [2, 0.9], plant: [0.6, 0.6], tableSet: [1.6, 1.6], counterSteel: [3, 0.8], fridge: [1, 0.8],
  washer: [0.9, 0.9], shelf: [2, 0.5], boiler: [1.5, 1.5], bed: [1.6, 2.2], nightstand: [0.5, 0.5], wardrobe: [1.6, 0.6],
  stairs: [3, 4], pool: [12, 5], lounger: [0.8, 2], umbrella: [0.3, 0.3], desk: [1.6, 0.8], bookshelf: [1.6, 0.4],
  electricPanel: [1, 0.4], stove: [1.2, 0.8], fryer: [0.6, 0.6], exitDoor: [1.4, 0.2], boxes: [0.8, 0.8], dryer: [1, 0.9],
  luggage: [0.5, 0.3], serverRack: [0.8, 1], board: [2, 0.2], fileBoxes: [1, 0.6], extinguisher: [0.3, 0.3], sign: [0.4, 0.1],
  evacMap: [0.8, 0.1], guardHouse: [3, 3], rockWall: [14, 1], rocks: [2, 2], transformer: [2, 1.5], shed: [6, 3],
  pallet: [1.2, 1], cabin: [4, 2.5], toolRack: [2, 0.5], cone: [0.4, 0.4], tunnel: [5, 2], crusher: [2.5, 2],
  compressor: [1.6, 1], conveyor: [8, 1], pitEdge: [3, 3], haulTruck: [6, 3], ventFan: [2.5, 1], fuelDrums: [1.6, 1],
  pump: [0.8, 0.8], excavator: [4, 2.5], ppeRack: [2, 0.6], buildingFrame: [10, 5], rebar: [3, 1], mixer: [2, 1.5],
  scaffold: [3, 1.5], cementBags: [1.5, 1], trench: [3, 1.5], blackboard: [4, 0.2], tree: [1, 1], bench: [2, 0.6],
  swing: [3, 1.5], chemicals: [1.6, 0.5], bus: [9, 2.6], shelfTall: [3, 0.8], truck: [7, 2.6], bareTire: [0.8, 0.8],
  forklift: [2.4, 1.2], press: [1.6, 1.4], heater: [0.6, 0.6], hospitalBed: [1, 2.1], sharpsBin: [0.4, 0.4],
  medEquip: [0.8, 0.8], handGel: [0.4, 0.4], shelfGoods: [3, 0.8], backDoor: [1.4, 0.2], motorbike: [1.8, 0.6],
  sludgePond: [4, 3], mop: [0.3, 0.3], schoolDesks: [7, 4], medCart: [0.8, 0.6],
  brokenSignal: [0.5, 0.5], stage: [4.2, 3], generatorSet: [2.2, 1.2], foodStand: [2.4, 1.6], crowdBarrier: [3.2, 0.5], firstAidTent: [3, 3], parkedTruck: [2.6, 7],
};

export function propCollider(p: PropDef, ox: number, oz: number): Rect | null {
  if (p.solid === false) return null;
  const fp = FOOTPRINT[p.type];
  if (!fp) return null;
  const s = p.scale ?? 1;
  let [w, d] = fp;
  const rot = p.rot ?? 0;
  if (Math.abs(Math.sin(rot)) > 0.7) [w, d] = [d, w];
  w *= s; d *= s;
  const x = ox + p.x, z = oz + p.z;
  return { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
}

const GEO_BOX = new THREE.BoxGeometry(1, 1, 1);
const ROCK_GEO = (() => {
  const g = new THREE.IcosahedronGeometry(0.5, 2);
  const p = g.getAttribute('position'); const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + Math.sin(v.x * 9.7) * Math.cos(v.z * 8.3) * 0.16 + Math.sin(v.y * 13) * 0.07); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
})();
function Rock({ p, s, r = 0, tint = '#8f7a64' }: { p: [number, number, number]; s: [number, number, number]; r?: number; tint?: string }) {
  return <mesh geometry={ROCK_GEO} material={pbr('rock', [1, 1], { tint })} position={p} scale={s} rotation={[0, r, 0]} castShadow receiveShadow />;
}
const GEO_CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 24);
const DRIP_GEO = new THREE.SphereGeometry(0.06, 6, 4);
const PUFF_GEO = new THREE.IcosahedronGeometry(0.5, 0);
function Drip() {
  const ref = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime * 1.4) % 1;
    ref.current.position.y = 1.6 - t * 1.6;
    ref.current.visible = t < 0.95;
  });
  return <mesh ref={ref} geometry={DRIP_GEO} material={mat('#5aa9e6')} userData={{ noBatch: true }} />;
}

export function Puff({ color = '#d8cbb0', spread = 1.2, rise = 1.5 }: { color?: string; spread?: number; rise?: number }) {
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    g.current.children.forEach((ch, i) => {
      const t = (clock.elapsedTime * 0.3 + i / 6) % 1;
      ch.position.set(Math.sin(i * 2.1) * spread * t, 0.3 + t * rise, Math.cos(i * 1.7) * spread * t);
      ch.scale.setScalar(0.4 + t * 1.2);
      ((ch as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity = 0.5 * (1 - t);
    });
  });
  return (
    <group ref={g} userData={{ noBatch: true }}>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} geometry={PUFF_GEO}><meshStandardMaterial color={color} transparent opacity={0.4} depthWrite={false} /></mesh>
      ))}
    </group>
  );
}

function Waves() {
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    g.current.children.forEach((ch, i) => {
      const t = (clock.elapsedTime * 0.8 + i / 3) % 1;
      ch.scale.setScalar(0.5 + t * 2.2);
      ((ch as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - t);
    });
  });
  return (
    <group ref={g} position={[0, 1.4, 0]} userData={{ noBatch: true }}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.5, 0.03, 4, 24]} />
          <meshBasicMaterial color="#ff8f00" transparent opacity={0.5} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function Sparks() {
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    g.current.children.forEach((ch, i) => {
      const t = (clock.elapsedTime * 2 + i / 8) % 1;
      ch.position.set(Math.sin(i * 3) * t * 0.9, 0.8 + Math.sin(t * Math.PI) * 0.5, Math.cos(i * 3) * t * 0.9);
    });
  });
  return (
    <group ref={g} userData={{ noBatch: true }}>
      {Array.from({ length: 8 }, (_, i) => <Box key={i} s={[0.05, 0.05, 0.05]} c="#ffcc00" m={mat('#ffcc00', { emissive: '#ffaa00' })} shadow={false} />)}
    </group>
  );
}

function Person({ shirt = '#1565c0', helmet = false }: { shirt?: string; helmet?: boolean }) {
  return (
    <group>
      <Box p={[0, 0.45, 0]} s={[0.35, 0.9, 0.25]} c="#37474f" />
      <Box p={[0, 1.2, 0]} s={[0.5, 0.65, 0.3]} c={shirt} />
      <Ball p={[0, 1.7, 0]} s={[0.32, 0.36, 0.32]} c="#c68e6a" />
      {helmet && <Ball p={[0, 1.85, 0]} s={[0.38, 0.2, 0.38]} c="#f9c80e" />}
    </group>
  );
}

export function Prop({ def }: { def: PropDef }) {
  const { type, color, label } = def;
  const s = def.scale ?? 1;
  return (
    <group position={[def.x, 0, def.z]} rotation={[0, def.rot ?? 0, 0]} scale={[s, s, s]}>
      {renderProp(type, color, label)}
    </group>
  );
}

function renderProp(type: string, color?: string, label?: string) {
  switch (type) {
    case 'counter': return <><mesh geometry={rbox(3, 1.08, 0.8, 0.04)} material={pbr('woodDark', [2, 1])} position={[0, 0.54, 0]} castShadow receiveShadow /><mesh geometry={rbox(3.15, 0.06, 0.92, 0.02)} material={pbr('marble', [1.5, 0.5])} position={[0, 1.11, 0]} castShadow /><mesh geometry={GEO_BOX} material={MAT.emissive('#008330', 0.8)} position={[0, 0.1, 0.41]} scale={[2.9, 0.03, 0.01]} /></>;
    case 'sofa': return <SofaF p={[0, 0, 0]} color={color ?? '#4f6d6a'} seats={2} />;
    case 'plant': return <PlantF p={[0, 0, 0]} size={1.1} />;
    case 'tableSet': return <><mesh geometry={GEO_CYL} material={pbr('wood', [1, 1])} position={[0, 0.74, 0]} scale={[1.1, 0.04, 1.1]} castShadow receiveShadow /><mesh geometry={GEO_CYL} material={MAT.blackMetal()} position={[0, 0.37, 0]} scale={[0.08, 0.72, 0.08]} /><mesh geometry={GEO_CYL} material={MAT.blackMetal()} position={[0, 0.02, 0]} scale={[0.5, 0.03, 0.5]} />{[0, 1, 2, 3].map((i) => <SideChair key={i} p={[Math.sin(i * Math.PI / 2) * 0.85, 0, Math.cos(i * Math.PI / 2) * 0.85]} rot={i * Math.PI / 2 + Math.PI} color="#b07a4f" />)}<mesh geometry={GEO_CYL} material={MAT.std('#f5f5f5', 0.3)} position={[0, 0.77, 0]} scale={[0.25, 0.02, 0.25]} /></>;
    case 'tableSetOld': return <><Cyl p={[0, 0.72, 0]} s={[1.2, 0.06, 1.2]} c="#f5f5f5" /><Cyl p={[0, 0.36, 0]} s={[0.12, 0.72, 0.12]} c="#5d4037" />{[0, 1, 2, 3].map((i) => <Box key={i} p={[Math.cos(i * Math.PI / 2) * 0.8, 0.45, Math.sin(i * Math.PI / 2) * 0.8]} s={[0.4, 0.06, 0.4]} c="#795548" />)}</>;
    case 'counterSteel': return <><Box p={[0, 0.45, 0]} s={[3, 0.9, 0.8]} c="#b0bec5" m={mat('#b0bec5', { metal: true })} /></>;
    case 'fridge': return <><Box p={[0, 1, 0]} s={[1, 2, 0.8]} c="#eceff1" /><Box p={[0.35, 1.2, 0.41]} s={[0.05, 0.5, 0.05]} c="#90a4ae" /></>;
    case 'washer': return <><Box p={[0, 0.5, 0]} s={[0.9, 1, 0.9]} c="#eceff1" /><Cyl p={[0, 0.5, 0.46]} r={[Math.PI / 2, 0, 0]} s={[0.55, 0.02, 0.55]} c="#455a64" /></>;
    case 'dryer': return <><Box p={[0, 0.6, 0]} s={[1, 1.2, 0.9]} c="#cfd8dc" /><Cyl p={[0, 0.65, 0.46]} r={[Math.PI / 2, 0, 0]} s={[0.6, 0.02, 0.6]} c="#37474f" /><Box p={[0.55, 0.3, 0.2]} s={[0.1, 0.4, 0.5]} c="#212121" /><Cyl p={[0.62, 0.3, 0.2]} r={[0, 0, Math.PI / 2]} s={[0.35, 0.05, 0.35]} c="#ff7043" /></>;
    case 'shelf': return <>{[0.3, 0.9, 1.5].map((y) => <Box key={y} p={[0, y, 0]} s={[2, 0.05, 0.5]} c="#a1887f" />)}<Box p={[-0.98, 0.9, 0]} s={[0.05, 1.8, 0.5]} c="#8d6e63" /><Box p={[0.98, 0.9, 0]} s={[0.05, 1.8, 0.5]} c="#8d6e63" /><Box p={[-0.4, 1.05, 0]} s={[0.6, 0.25, 0.4]} c="#fff" /></>;
    case 'shelfTall': return <>{[0.3, 1.1, 1.9, 2.7].map((y) => <Box key={y} p={[0, y, 0]} s={[3, 0.06, 0.8]} c="#e65100" />)}{[-1.45, 1.45].map((x) => <Box key={x} p={[x, 1.5, 0]} s={[0.08, 3, 0.8]} c="#1565c0" />)}<Box p={[-0.6, 2.95, 0]} s={[1, 0.45, 0.6]} c="#a1887f" /><Box p={[0.7, 3.0, 0]} s={[0.9, 0.55, 0.6]} c="#8d6e63" /><Box p={[0, 0.55, 0]} s={[1.2, 0.45, 0.6]} c="#bcaaa4" /></>;
    case 'shelfGoods': return <>{[0.3, 0.9, 1.5].map((y) => <Box key={y} p={[0, y, 0]} s={[3, 0.05, 0.8]} c="#eeeeee" />)}{[-1.2, -0.4, 0.4, 1.2].map((x, i) => <Box key={x} p={[x, 1.1, 0]} s={[0.5, 0.35, 0.5]} c={['#ef5350', '#42a5f5', '#ffca28', '#66bb6a'][i]} />)}<Box p={[0, 1.75, 0]} s={[2, 0.45, 0.6]} c="#795548" /></>;
    case 'boiler': return <><Cyl p={[0, 0.9, 0]} s={[1.3, 1.8, 1.3]} c="#90a4ae" m={mat('#90a4ae', { metal: true })} /><Cyl p={[0.5, 2, 0]} s={[0.15, 0.6, 0.15]} c="#c62828" /></>;
    case 'bed': return <><mesh geometry={rbox(1.6, 0.35, 2.1, 0.05)} material={pbr('woodDark', [1, 1])} position={[0, 0.2, 0]} castShadow receiveShadow /><mesh geometry={rbox(1.52, 0.22, 1.98, 0.08)} material={MAT.std('#f4f1ea', 0.85)} position={[0, 0.48, 0.02]} castShadow /><mesh geometry={rbox(1.56, 0.08, 1.2, 0.04)} material={MAT.fabric('#6b4a2f')} position={[0, 0.6, 0.4]} castShadow />{[-0.38, 0.38].map((x) => <mesh key={x} geometry={rbox(0.6, 0.14, 0.36, 0.06)} material={MAT.std('#ffffff', 0.9)} position={[x, 0.66, -0.72]} castShadow />)}<mesh geometry={rbox(1.8, 1.0, 0.1, 0.04)} material={MAT.fabric('#5c4a3a')} position={[0, 0.85, -1.06]} castShadow /></>;
    case 'bedOld': return <><Box p={[0, 0.3, 0]} s={[1.6, 0.4, 2.2]} c="#5d4037" /><Box p={[0, 0.55, 0.1]} s={[1.5, 0.15, 1.9]} c="#fafafa" /><Box p={[0, 0.7, -0.8]} s={[1.2, 0.15, 0.4]} c="#e0e0e0" /><Box p={[0, 0.8, -1.08]} s={[1.6, 1, 0.08]} c="#4e342e" /></>;
    case 'nightstand': return <><Box p={[0, 0.3, 0]} s={[0.5, 0.6, 0.5]} c="#6d4c41" /><Cyl p={[0, 0.75, 0]} s={[0.2, 0.3, 0.2]} c="#ffe082" /></>;
    case 'wardrobe': return <Box p={[0, 1, 0]} s={[1.6, 2, 0.6]} c="#795548" />;
    case 'stairs': return <>{[0, 1, 2, 3, 4, 5].map((i) => <Box key={i} p={[0, 0.1 + i * 0.2, -1.6 + i * 0.6]} s={[3, 0.2 + i * 0.4, 0.6]} c="#9e9e9e" />)}<Box p={[1.55, 1, 0]} s={[0.06, 1, 4]} c="#616161" /></>;
    case 'pool': return null; // el agua animada y el enchape los dibuja Interior (PoolWater)
    case 'lounger': return <><Box p={[0, 0.3, 0]} s={[0.8, 0.12, 2]} c="#ffffff" /><Box p={[0, 0.55, -0.8]} s={[0.8, 0.5, 0.1]} r={[-0.5, 0, 0]} c="#ffffff" /></>;
    case 'umbrella': return <><Cyl p={[0, 1.2, 0]} s={[0.08, 2.4, 0.08]} c="#eee" /><Cone p={[0, 2.5, 0]} s={[2.6, 0.6, 2.6]} c="#ef6c00" /></>;
    case 'desk': return <DeskF p={[0, 0, 0]} computer={false} />;
    case 'deskOld': return <><Box p={[0, 0.74, 0]} s={[1.6, 0.06, 0.8]} c="#8d6e63" /><Box p={[-0.7, 0.37, 0]} s={[0.08, 0.74, 0.7]} c="#5d4037" /><Box p={[0.7, 0.37, 0]} s={[0.08, 0.74, 0.7]} c="#5d4037" /></>;
    case 'bookshelf': return <BookshelfF p={[0, 0, 0.16]} w={1.6} h={2} />;
    case 'bookshelfOld': return <><Box p={[0, 1, 0]} s={[1.6, 2, 0.4]} c="#5d4037" />{[0.5, 1.1, 1.6].map((y, i) => <Box key={y} p={[0, y, 0.05]} s={[1.4, 0.35, 0.3]} c={['#c62828', '#1565c0', '#2e7d32'][i]} />)}</>;
    case 'puddle': return <><Flat p={[0, 0.012, 0]} s={[1.9, 1.35, 1]} c="#9fb8c4" m={WET} /><Flat p={[0.55, 0.013, 0.3]} s={[0.7, 0.5, 1]} c="#9fb8c4" m={WET} /></>;
    case 'mop': return <><Cyl p={[0, 0.8, 0]} r={[0.2, 0, 0.1]} s={[0.05, 1.6, 0.05]} c="#8d6e63" /><Cyl p={[0, 0.25, 0]} s={[0.6, 0.4, 0.4]} c="#7b8ea0" /></>;
    case 'electricPanel': return <><Box p={[0, 1.1, 0]} s={[1, 1.4, 0.35]} c="#b0bec5" /><Box p={[0, 1.6, 0.18]} s={[0.4, 0.15, 0.02]} c="#ffd600" />{label === 'open' && <Box p={[0.6, 1.1, 0.4]} s={[0.05, 1.3, 0.6]} r={[0, 0.9, 0]} c="#90a4ae" />}<Label text="⚡ PELIGRO" p={[0, 1.35, 0.181]} w={0.7} h={0.18} bg="#ffd600" fg="#000" /></>;
    case 'pipeLeak': return <><Cyl p={[0, 1.8, 0]} r={[0, 0, Math.PI / 2]} s={[0.15, 2, 0.15]} c="#78909c" /><Drip /></>;
    case 'stove': return <><Box p={[0, 0.45, 0]} s={[1.2, 0.9, 0.8]} c="#455a64" />{[-0.3, 0.3].map((x) => <Cyl key={x} p={[x, 0.92, 0]} s={[0.35, 0.04, 0.35]} c="#212121" />)}<Box p={[0, 2.1, -0.1]} s={[1.4, 0.4, 1]} c="#78909c" /><Flat p={[0, 0.02, 0.7]} s={[1, 0.6, 1]} c="#6d4c1b" m={mat('#6d4c1b', { transparent: 0.7 })} /></>;
    case 'fryer': return <><Box p={[0, 0.45, 0]} s={[0.6, 0.9, 0.6]} c="#9e9e9e" m={mat('#9e9e9e', { metal: true })} /><Box p={[0, 0.91, 0]} s={[0.5, 0.02, 0.5]} c="#ffb300" m={mat('#ffb300', { emissive: '#ff6f00' })} /><Puff color="#bdbdbd" spread={0.3} rise={1} /></>;
    case 'emptyMount': return <><Box p={[0, 1.2, 0]} s={[0.4, 0.5, 0.05]} c="#c62828" /><Label text="EXTINTOR ?" p={[0, 1.6, 0.03]} w={0.6} h={0.15} bg="#c62828" fg="#fff" /></>;
    case 'exitDoor': return <><Box p={[0, 1.05, 0]} s={[1.4, 2.1, 0.12]} c="#2e7d32" /><Label text="SALIDA DE EMERGENCIA" p={[0, 2.35, 0.07]} w={1.4} h={0.25} bg="#2e7d32" fg="#fff" /></>;
    case 'backDoor': return <><Box p={[0, 1.05, 0]} s={[1.4, 2.1, 0.12]} c="#8d6e63" /><Box p={[0.5, 1, 0.08]} s={[0.12, 0.05, 0.05]} c="#cfd8dc" /></>;
    case 'boxes': return <><Box p={[0, 0.3, 0]} s={[0.7, 0.6, 0.7]} c="#c8a165" /><Box p={[0.1, 0.85, 0.05]} s={[0.6, 0.5, 0.6]} r={[0, 0.3, 0]} c="#b98d55" /></>;
    case 'brokenTile': return <>{[0, 1, 2].map((i) => <Box key={i} p={[i * 0.18 - 0.2, 0.03, (i % 2) * 0.15]} s={[0.25, 0.05, 0.2]} r={[0, i, 0.1]} c="#bdbdbd" />)}</>;
    case 'lint': return <Ball p={[0, 0.1, 0]} s={[0.6, 0.2, 0.5]} c="#e0e0e0" />;
    case 'luggage': return <><Box p={[0, 0.35, 0]} s={[0.5, 0.7, 0.3]} c={color ?? '#1565c0'} /><Box p={[0, 0.8, 0]} s={[0.25, 0.08, 0.05]} c="#212121" /></>;
    case 'computer': return <><Box p={[0, 1.4, 0]} s={[0.6, 0.4, 0.05]} c="#212121" /><Box p={[0, 1.4, 0.03]} s={[0.54, 0.34, 0.01]} c="#4fc3f7" m={mat('#4fc3f7', { emissive: '#0288d1' })} /><Box p={[0, 1.18, 0.15]} s={[0.5, 0.03, 0.18]} c="#424242" /></>;
    case 'stickyNote': return <Box p={[0, 1.6, 0.03]} s={[0.12, 0.12, 0.01]} c="#ffeb3b" m={mat('#ffeb3b', { emissive: '#ffeb3b' })} />;
    case 'serverRack': return <><Box p={[0, 1, 0]} s={[0.8, 2, 1]} c="#263238" />{[0.4, 0.8, 1.2, 1.6].map((y) => <Box key={y} p={[0, y, 0.51]} s={[0.6, 0.1, 0.02]} c="#66bb6a" m={mat('#66bb6a', { emissive: '#00e676' })} />)}</>;
    case 'powerStrip': return <><Box p={[0, 0.04, 0]} s={[0.5, 0.06, 0.12]} c="#fafafa" /><Box p={[0.4, 0.04, 0.2]} s={[0.5, 0.06, 0.12]} r={[0, 0.6, 0]} c="#fafafa" />{[0, 1, 2].map((i) => <Box key={i} p={[-0.3 + i * 0.3, 0.03, -0.3 - i * 0.1]} s={[0.04, 0.03, 0.7]} r={[0, i * 0.4, 0]} c="#212121" />)}</>;
    case 'board': return <><Box p={[0, 1.4, 0]} s={[2, 1.2, 0.08]} c="#fafafa" /><Box p={[-0.8, 0.5, 0]} s={[0.06, 1, 0.06]} c="#616161" /><Box p={[0.8, 0.5, 0]} s={[0.06, 1, 0.06]} c="#616161" />{label && <Label text={label} p={[0, 1.45, 0.05]} w={1.8} h={0.4} bg="#fafafa" fg="#c62828" />}</>;
    case 'fileBoxes': return <><Box p={[0, 0.25, 0]} s={[1, 0.5, 0.6]} c="#d7ccc8" /><Box p={[0.1, 0.7, 0]} s={[0.8, 0.4, 0.5]} c="#bcaaa4" />{[0, 1, 2].map((i) => <Box key={i} p={[-0.3 + i * 0.25, 0.95, 0]} s={[0.2, 0.2, 0.02]} r={[0.3, 0, 0]} c="#fff" />)}</>;
    case 'extinguisher': return <><Cyl p={[0, 0.45, 0]} s={[0.22, 0.7, 0.22]} c="#d32f2f" /><Box p={[0, 0.9, 0]} s={[0.12, 0.12, 0.12]} c="#212121" /></>;
    case 'sign': return <><Cyl p={[0, 0.7, 0]} s={[0.05, 1.4, 0.05]} c="#757575" />{label && <Label text={label} p={[0, 1.5, 0.03]} w={0.9} h={0.3} bg="#ffd600" fg="#000" both />}</>;
    case 'evacMap': return <><Box p={[0, 1.5, 0]} s={[0.8, 0.6, 0.03]} c="#2e7d32" /><Label text="RUTA DE EVACUACIÓN" p={[0, 1.5, 0.02]} w={0.76} h={0.2} bg="#2e7d32" fg="#fff" /></>;
    case 'smokeDetector': return <Cyl p={[0, 2.5, 0]} s={[0.25, 0.08, 0.25]} c="#ffffff" />;
    case 'guardHouse': return <><Box p={[0, 1.3, 0]} s={[3, 2.6, 3]} c="#cfd8dc" /><Box p={[0, 2.7, 0]} s={[3.4, 0.2, 3.4]} c="#f2b705" /><Box p={[0, 1.6, 1.51]} s={[1.6, 0.8, 0.02]} c="#81d4fa" /></>;
    case 'barrierGate': return <><Box p={[-1.5, 0.5, 0]} s={[0.3, 1, 0.3]} c="#424242" /><Box p={[0, 1, 0]} s={[3, 0.1, 0.1]} c="#e53935" /></>;
    case 'rockWall': return <>{Array.from({ length: 7 }, (_, i) => <Rock key={i} p={[-6 + i * 2, 1.3 + (i % 2) * 0.4, (i % 3) * 0.2]} s={[2.8, 3 + (i % 3) * 0.7, 1.9]} r={i * 1.3} tint={i % 2 ? '#7d6a56' : '#8f7a64'} />)}</>;
    case 'rocks': return <><Rock p={[0, 0.45, 0]} s={[1.6, 1, 1.3]} /><Rock p={[0.8, 0.3, 0.5]} s={[0.9, 0.65, 0.9]} r={2} tint="#7d6a56" /><Rock p={[-0.7, 0.2, 0.4]} s={[0.6, 0.4, 0.5]} r={4} /></>;
    case 'looseRocks': return <>{[0, 1, 2, 3, 4].map((i) => <Rock key={i} p={[i * 0.35 - 0.6, 0.12, (i % 2) * 0.4 - 0.1]} s={[0.36, 0.26, 0.3]} r={i} tint="#6d5a48" />)}</>;
    case 'transformer': return <><Box p={[0, 0.9, 0]} s={[2, 1.8, 1.5]} c="#78909c" /><Label text="⚡ ALTA TENSIÓN" p={[0, 1.2, 0.76]} w={1.2} h={0.3} bg="#ffd600" fg="#000" /></>;
    case 'shed': return <><Box p={[0, 1.4, 0]} s={[6, 2.8, 3]} c="#a1887f" /><Box p={[0, 2.9, 0]} s={[6.4, 0.2, 3.4]} c="#5d4037" /></>;
    case 'pallet': return <><Box p={[0, 0.07, 0]} s={[1.2, 0.14, 1]} c="#a1887f" /></>;
    case 'cabin': return <><Box p={[0, 1.25, 0]} s={[4, 2.5, 2.5]} c="#eceff1" /><Box p={[0, 2.55, 0]} s={[4.2, 0.12, 2.7]} c="#607d8b" /><Box p={[0.8, 1.4, 1.26]} s={[1.2, 0.7, 0.02]} c="#81d4fa" /></>;
    case 'toolRack': return <><Box p={[0, 1, 0]} s={[2, 2, 0.1]} c="#8d6e63" />{[-0.6, 0, 0.6].map((x) => <Box key={x} p={[x, 1.2, 0.08]} s={[0.08, 0.6, 0.05]} c="#455a64" />)}</>;
    case 'cone': return <><Cone p={[0, 0.35, 0]} s={[0.4, 0.7, 0.4]} c="#ff6d00" /><Box p={[0, 0.02, 0]} s={[0.45, 0.04, 0.45]} c="#ff6d00" /></>;
    case 'tunnel': return <><Box p={[-1.8, 1.5, 0]} s={[1, 3, 1.6]} c="#5d4c3b" /><Box p={[1.8, 1.5, 0]} s={[1, 3, 1.6]} c="#5d4c3b" /><Box p={[0, 3.2, 0]} s={[4.6, 0.6, 1.6]} c="#5d4c3b" /><Box p={[0, 1.4, -0.6]} s={[2.6, 2.8, 0.2]} c="#120d08" /><Box p={[-1.2, 1.3, 0.8]} s={[0.2, 2.6, 0.2]} c="#8d6e63" /><Box p={[0.6, 2.85, 0.8]} s={[1.8, 0.2, 0.2]} r={[0, 0, -0.15]} c="#8d6e63" /></>;
    case 'crusher': return <><Box p={[0, 1, 0]} s={[2.5, 2, 2]} c="#f9a825" /><Cone p={[0, 2.5, 0]} r={[Math.PI, 0, 0]} s={[2, 1, 2]} c="#616161" /><Puff /></>;
    case 'dust': return <Puff spread={1.5} rise={2} />;
    case 'compressor': return <><Box p={[0, 0.6, 0]} s={[1.6, 1.2, 1]} c="#1e88e5" /><Cyl p={[0, 1.3, 0]} r={[0, 0, Math.PI / 2]} s={[0.5, 1.4, 0.5]} c="#90a4ae" /></>;
    case 'noiseWaves': return <Waves />;
    case 'conveyor': return <><Box p={[0, 0.9, 0]} s={[8, 0.15, 1]} c="#37474f" />{[-3.8, 3.8].map((x) => <Cyl key={x} p={[x, 0.9, 0]} r={[Math.PI / 2, 0, 0]} s={[0.4, 1.1, 0.4]} c="#ffb300" />)}{[-3, -1, 1, 3].map((x) => <Box key={x} p={[x, 0.45, 0]} s={[0.12, 0.9, 0.9]} c="#546e7a" />)}<Box p={[0, 1.05, 0]} s={[0.6, 0.15, 0.5]} c="#8d6e63" /></>;
    case 'pitEdge': return <><Box p={[0, -0.05, 0]} s={[3, 0.12, 3]} c="#1b1209" /><Box p={[0, 0.1, -1.6]} s={[3.4, 0.2, 0.2]} c="#7a6652" /></>;
    case 'cableRun': return <>{[0, 1, 2, 3].map((i) => <Box key={i} p={[i * 0.4 - 0.6, 0.03, Math.sin(i) * 0.2]} s={[0.45, 0.05, 0.06]} r={[0, i * 0.5, 0]} c="#212121" />)}<Ball p={[0.3, 0.06, 0.4]} s={[0.15, 0.1, 0.15]} c="#ffeb3b" m={mat('#ffeb3b', { emissive: '#ffab00' })} /></>;
    case 'haulTruck': return <Vehicle len={6} wid={2.6} body={color ?? '#f9a825'} cab="#424242" bed />;
    case 'truck': return <Vehicle len={7} wid={2.4} body={color ?? '#eceff1'} cab="#1e88e5" />;
    case 'bus': return <Vehicle len={9} wid={2.5} body="#fbc02d" cab="#fbc02d" busy />;
    case 'footpath': return <>{[0, 1, 2, 3].map((i) => <Box key={i} p={[0, 0.02, i * 0.8 - 1.2]} s={[0.6, 0.02, 0.3]} c="#e0e0e0" shadow={false} />)}</>;
    case 'ventFan': return <><Cyl p={[0, 1.2, 0]} r={[Math.PI / 2, 0, 0]} s={[2, 1, 2]} c="#607d8b" /><Box p={[0, 1.2, 0.52]} s={[1.6, 0.15, 0.04]} c="#263238" /><Box p={[0, 1.2, 0.52]} s={[0.15, 1.6, 0.04]} c="#263238" /></>;
    case 'fuelDrums': return <>{[-0.45, 0.45].map((x) => <Cyl key={x} p={[x, 0.45, 0]} s={[0.6, 0.9, 0.6]} c="#c62828" />)}<Label text="INFLAMABLE" p={[0, 0.6, 0.31]} w={1} h={0.2} bg="#ffd600" fg="#b71c1c" /></>;
    case 'grinderSparks': return <><Person shirt="#455a64" helmet /><Sparks /></>;
    case 'waterPool': return <Flat p={[0, 0.012, 0]} s={[3, 2.2, 1]} c="#4e6f7e" m={WET} />;
    case 'pump': return <><Box p={[0, 0.35, 0]} s={[0.8, 0.7, 0.8]} c="#455a64" /><Label text="FUERA DE SERVICIO" p={[0, 0.5, 0.41]} w={0.75} h={0.15} bg="#c62828" fg="#fff" /></>;
    case 'excavator': return <><Box p={[0, 0.4, 0]} s={[3, 0.6, 2.2]} c="#424242" /><Box p={[0, 1.3, 0]} s={[2, 1.2, 1.8]} c="#fbc02d" /><Box p={[-0.5, 2.1, 0]} s={[1, 0.6, 1]} c="#81d4fa" /><Box p={[1.8, 1.8, 0]} s={[1.8, 0.3, 0.3]} r={[0, 0, 0.5]} c="#fbc02d" /><Box p={[2.6, 1, 0]} s={[0.3, 1.4, 0.3]} r={[0, 0, -0.2]} c="#fbc02d" /></>;
    case 'oilStain': return <Flat p={[0, 0.012, 0]} s={[1.4, 1, 1]} c="#1a1a1a" m={OIL} />;
    case 'radio': return <><Box p={[0, 0.85, 0]} s={[0.15, 0.25, 0.08]} c="#212121" /><Box p={[0, 0.95, 0.05]} s={[0.06, 0.03, 0.01]} c="#c62828" m={mat('#c62828', { emissive: '#ff1744' })} /></>;
    case 'sludgePond': return <><Box p={[0, 0.05, 0]} s={[4, 0.1, 3]} c="#5d4c3b" /><Box p={[0, 0.12, 0]} s={[3.6, 0.04, 2.6]} c="#8d7b4a" /></>;
    case 'creek': return <Flat s={[1.5, 4, 1]} c="#64b5f6" m={mat('#8d9b6a', { transparent: 0.85 })} />;
    case 'ppeRack': return <><Box p={[0, 1, 0]} s={[2, 2, 0.5]} c="#eceff1" />{[-0.6, 0, 0.6].map((x) => <Ball key={x} p={[x, 1.7, 0.2]} s={[0.35, 0.22, 0.35]} c="#f9c80e" />)}{[-0.6, 0, 0.6].map((x) => <Box key={x} p={[x, 1.1, 0.25]} s={[0.4, 0.5, 0.05]} c="#ff6d00" />)}<Label text="EPP" p={[0, 0.5, 0.26]} w={0.6} h={0.25} bg="#008330" fg="#fff" /></>;
    case 'buildingFrame': return <>{[-4.5, -1.5, 1.5, 4.5].flatMap((x) => [-2, 2].map((z) => <Box key={x + '_' + z} p={[x, 3, z]} s={[0.35, 6, 0.35]} c="#9e9e9e" />))}{[2, 4, 6].map((y) => <Box key={y} p={[0, y, 0]} s={[9.5, 0.25, 4.4]} c="#bdbdbd" />)}</>;
    case 'rebar': return <>{[0, 1, 2, 3, 4].map((i) => <Box key={i} p={[0, 0.1 + i * 0.06, -0.3 + i * 0.15]} s={[3, 0.04, 0.04]} c="#8d4f2a" />)}</>;
    case 'mixer': return <><Box p={[0, 0.4, 0]} s={[2, 0.3, 1.4]} c="#616161" /><Cyl p={[0, 1.1, 0]} r={[0, 0, 1]} s={[1.1, 1.4, 1.1]} c="#ff7043" /></>;
    case 'scaffold': return <>{[-1.4, 1.4].flatMap((x) => [-0.7, 0.7].map((z) => <Box key={x + '' + z} p={[x, 1.8, z]} s={[0.08, 3.6, 0.08]} c="#90a4ae" />))}<Box p={[0, 2.6, 0]} s={[3, 0.1, 1.5]} c="#a1887f" /><Box p={[0, 1.2, 0]} s={[3, 0.1, 1.5]} c="#a1887f" /></>;
    case 'workerNoHarness': return <group position={[0, 2.65, 0]}><Person shirt="#ff7043" helmet /></group>;
    case 'fallingDebris': return <><Box p={[0, 0.1, 0]} s={[0.3, 0.2, 0.2]} c="#9e9e9e" /><Box p={[0.4, 0.05, 0.3]} s={[0.2, 0.1, 0.3]} c="#795548" /><Box p={[0, 4, 0]} s={[0.25, 0.25, 0.25]} c="#9e9e9e" /></>;
    case 'pedestrian': return <Person shirt="#7e57c2" />;
    case 'cementBags': return <>{[0, 1, 2].map((i) => <Box key={i} p={[0, 0.15 + i * 0.25, 0]} s={[1.4, 0.24, 0.9]} c="#cfd8dc" />)}<group position={[1.2, 0, 0]}><Person shirt="#ff8f00" helmet /></group></>;
    case 'trench': return <><Box p={[0, -0.02, 0]} s={[3, 0.06, 1.5]} c="#3e2c1c" /><Box p={[0, 0.25, -1]} s={[3.2, 0.5, 0.5]} c="#7a6652" /></>;
    case 'schoolDesks': return <>{[-2.4, 0, 2.4].flatMap((x) => [-1, 1.2].map((z) => <group key={x + '_' + z} position={[x, 0, z]}><Box p={[0, 0.7, 0]} s={[0.9, 0.05, 0.6]} c="#a1887f" /><Box p={[0, 0.35, 0]} s={[0.08, 0.7, 0.08]} c="#5d4037" /><Box p={[0, 0.45, 0.6]} s={[0.45, 0.05, 0.45]} c="#1e88e5" /></group>))}</>;
    case 'blackboard': return <><Box p={[0, 1.5, 0]} s={[4, 1.4, 0.08]} c="#1b5e20" /><Label text="Prevenir es proteger" p={[0, 1.5, 0.05]} w={3} h={0.4} bg="#1b5e20" fg="#ffffff" /></>;
    case 'tree': return <><Cyl p={[0, 0.9, 0]} s={[0.3, 1.8, 0.3]} c="#6d4c41" /><Ball p={[0, 2.5, 0]} s={[2, 2.2, 2]} c="#388e3c" /></>;
    case 'bench': return <><Box p={[0, 0.45, 0]} s={[2, 0.08, 0.5]} c="#8d6e63" /><Box p={[0, 0.22, 0]} s={[1.8, 0.44, 0.08]} c="#424242" /></>;
    case 'swing': return <><Box p={[-1.4, 1.2, 0]} s={[0.12, 2.4, 0.12]} r={[0, 0, 0.1]} c="#e65100" /><Box p={[1.4, 1.2, 0]} s={[0.12, 2.4, 0.12]} r={[0, 0, -0.1]} c="#e65100" /><Box p={[0, 2.35, 0]} s={[3, 0.12, 0.12]} c="#e65100" /><Box p={[-0.4, 1.3, 0]} s={[0.03, 1.9, 0.03]} c="#6d4c41" /><Box p={[0.2, 1.3, 0.1]} s={[0.03, 1.9, 0.03]} r={[0.2, 0, 0]} c="#6d4c41" /><Box p={[-0.1, 0.4, 0]} s={[0.7, 0.05, 0.3]} r={[0, 0, 0.25]} c="#1565c0" /></>;
    case 'chemicals': return <><Box p={[0, 1.6, 0]} s={[1.6, 0.05, 0.5]} c="#bdbdbd" />{[-0.6, -0.2, 0.2, 0.6].map((x, i) => <Cyl key={x} p={[x, 1.8, 0]} s={[0.18, 0.35, 0.18]} c={['#ab47bc', '#26a69a', '#ffca28', '#ef5350'][i]} m={mat(['#ab47bc', '#26a69a', '#ffca28', '#ef5350'][i], { transparent: 0.8 })} />)}<Box p={[0, 0.8, 0]} s={[0.05, 1.6, 0.5]} c="#9e9e9e" /></>;
    case 'bareTire': return <Cyl p={[0, 0.4, 0]} r={[Math.PI / 2, 0, 0]} s={[0.8, 0.3, 0.8]} c="#212121" />;
    case 'forklift': return <><Box p={[0, 0.5, 0]} s={[1.8, 0.7, 1.1]} c="#ffb300" /><Box p={[-0.3, 1.3, 0]} s={[0.9, 1, 1]} c="#424242" m={mat('#424242', { transparent: 0.6 })} /><Box p={[1.1, 1.2, 0]} s={[0.1, 2.2, 0.9]} c="#424242" /><Box p={[1.5, 0.15, 0]} s={[0.8, 0.06, 0.8]} c="#616161" /></>;
    case 'press': return <><Box p={[0, 0.6, 0]} s={[1.6, 1.2, 1.4]} c="#5e35b1" /><Box p={[0, 1.9, 0]} s={[1.2, 1.4, 1.2]} c="#7e57c2" /><Box p={[0, 1.15, 0.5]} s={[0.8, 0.3, 0.4]} c="#cfd8dc" /><Box p={[0.6, 1.2, 0.75]} s={[0.25, 0.1, 0.05]} c="#ffeb3b" /></>;
    case 'heater': return <><Box p={[0, 0.4, 0]} s={[0.5, 0.8, 0.3]} c="#eeeeee" /><Box p={[0, 0.45, 0.16]} s={[0.4, 0.5, 0.02]} c="#ff6f00" m={mat('#ff6f00', { emissive: '#ff3d00' })} /></>;
    case 'hospitalBed': return <><Box p={[0, 0.6, 0]} s={[1, 0.2, 2.1]} c="#eceff1" /><Box p={[0, 0.72, 0.1]} s={[0.9, 0.08, 1.8]} c="#b2ebf2" />{label !== 'sinBaranda' && [-0.5, 0.5].map((x) => <Box key={x} p={[x, 0.95, 0.2]} s={[0.04, 0.3, 1.2]} c="#90a4ae" />)}<Box p={[0, 0.3, 0]} s={[0.1, 0.6, 1.6]} c="#78909c" />{label === 'sinBaranda' && <group position={[0, 0.75, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={0.8}><Person shirt="#b3e5fc" /></group>}</>;
    case 'sharpsBin': return <><Box p={[0, 0.9, 0]} s={[0.4, 0.5, 0.3]} c="#d32f2f" /><Box p={[0, 1.2, 0]} s={[0.3, 0.15, 0.2]} c="#eeeeee" /><Box p={[0, 0.45, 0]} s={[0.5, 0.9, 0.4]} c="#b0bec5" /></>;
    case 'medEquip': return <><Box p={[0, 0.5, 0]} s={[0.8, 1, 0.7]} c="#eceff1" /><Box p={[0, 1.2, 0]} s={[0.6, 0.4, 0.1]} c="#212121" /><Box p={[0, 1.2, 0.06]} s={[0.5, 0.3, 0.01]} c="#26c6da" m={mat('#26c6da', { emissive: '#00acc1' })} /></>;
    case 'handGel': return <><Cyl p={[0, 0.6, 0]} s={[0.08, 1.2, 0.08]} c="#9e9e9e" /><Box p={[0, 1.3, 0]} s={[0.25, 0.35, 0.15]} c="#26a69a" /></>;
    case 'cashRegister': return <><Box p={[0, 1.25, 0]} s={[0.6, 0.25, 0.5]} c="#424242" /><Box p={[0, 1.5, -0.1]} s={[0.4, 0.25, 0.05]} c="#26c6da" /></>;
    case 'cashPile': return <>{[0, 1, 2].map((i) => <Box key={i} p={[i * 0.12, 1.2 + i * 0.02, 0]} s={[0.3, 0.02, 0.15]} r={[0, i * 0.3, 0]} c="#66bb6a" />)}</>;
    case 'motorbike': return <><Cyl p={[-0.7, 0.35, 0]} r={[Math.PI / 2, 0, 0]} s={[0.7, 0.15, 0.7]} c="#212121" /><Cyl p={[0.7, 0.35, 0]} r={[Math.PI / 2, 0, 0]} s={[0.7, 0.15, 0.7]} c="#212121" /><Box p={[0, 0.75, 0]} s={[1.2, 0.35, 0.35]} c="#c62828" /><Box p={[0.7, 1.1, 0]} s={[0.05, 0.5, 0.6]} c="#9e9e9e" /><Box p={[-0.6, 1, 0]} s={[0.5, 0.4, 0.5]} c="#ff6f00" /></>;
    case 'medCart': return <Box p={[0, 0.5, 0]} s={[0.8, 1, 0.6]} c="#eceff1" />;
    case 'manhole': return <><mesh geometry={GEO_CYL} material={MAT.std('#0b0b0b', 0.9)} position={[0, 0.17, 0]} scale={[0.75, 0.03, 0.75]} /><mesh geometry={GEO_CYL} material={pbr('metal', [1, 1], { tint: '#4a4f55' })} position={[0.75, 0.2, 0.25]} rotation={[0, 0, 0.12]} scale={[0.72, 0.05, 0.72]} castShadow /><mesh geometry={GEO_CYL} material={MAT.std('#6d7076', 0.7)} position={[0, 0.17, 0]} scale={[0.85, 0.02, 0.85]} /></>;
    case 'hangingCable': return <><Cyl p={[-1.2, 3.5, 0]} s={[0.14, 7, 0.14]} c="#8d8f92" />{Array.from({ length: 10 }, (_, i) => { const t = i / 9; return <Box key={i} p={[-1.2 + t * 1.6, 6.2 - Math.sin(t * Math.PI * 0.9) * 5.6 - t * 0.4, 0]} s={[0.24, 0.05, 0.05]} r={[0, 0, -1 + t * 1.6]} c="#151515" shadow={false} />; })}<Box p={[0.45, 0.2, 0]} s={[0.6, 0.04, 0.05]} c="#151515" /></>;
    case 'brokenSignal': return <><Cyl p={[0, 1.6, 0]} s={[0.1, 3.2, 0.1]} c="#424548" /><Box p={[0, 3.2, 0.12]} s={[0.35, 0.8, 0.25]} c="#1e1f21" /><Ball p={[0, 3.4, 0.25]} s={[0.16, 0.16, 0.06]} c="#2a2a2a" /><Ball p={[0, 3.05, 0.25]} s={[0.16, 0.16, 0.06]} c="#2a2a2a" /><Box p={[0.3, 2.4, 0.05]} s={[0.4, 0.25, 0.02]} c="#f2b705" /></>;
    case 'stage': return <><mesh geometry={rbox(4, 1, 3, 0.04)} material={pbr('woodDark', [2, 1.5])} position={[0, 0.5, 0]} castShadow receiveShadow />{[-1.9, 1.9].flatMap((x) => [-1.4, 1.4].map((z) => <Box key={x + '' + z} p={[x, 2.4, z]} s={[0.1, 4, 0.1]} c="#9aa0a6" />))}<Box p={[0, 4.4, 0]} s={[4, 0.15, 3]} c="#9aa0a6" /><Box p={[0, 3.3, -1.3]} s={[3.2, 1.8, 0.1]} c="#111" /><Box p={[0, 3.3, -1.24]} s={[3, 1.6, 0.02]} c="#1e88e5" m={mat('#1e88e5', { emissive: '#1565c0' })} /></>;
    case 'generatorSet': return <><mesh geometry={rbox(2, 1.1, 1, 0.06)} material={MAT.std('#f2b705', 0.5, 0.3)} position={[0, 0.6, 0]} castShadow /><Box p={[0.6, 1.25, 0]} s={[0.12, 0.3, 0.12]} c="#333" /><Box p={[-0.4, 0.6, 0.51]} s={[0.6, 0.3, 0.02]} c="#212121" /></>;
    case 'foodStand': return <><mesh geometry={rbox(2.2, 1, 1, 0.04)} material={MAT.std('#fafafa', 0.5)} position={[0, 0.5, 0]} castShadow /><Box p={[0, 2.2, 0]} s={[2.5, 0.1, 1.6]} c="#c62828" /><Cyl p={[-1, 1.6, 0.5]} s={[0.05, 1.3, 0.05]} c="#888" /><Cyl p={[1, 1.6, 0.5]} s={[0.05, 1.3, 0.05]} c="#888" /><Box p={[0.3, 1.03, 0]} s={[0.9, 0.04, 0.6]} c="#2b2b2b" /><Cyl p={[-0.6, 1.25, 0.1]} s={[0.35, 0.5, 0.35]} c="#1565c0" /><Puff color="#cfcfcf" spread={0.2} rise={0.8} /></>;
    case 'crowdBarrier': return <>{[-1, 0, 1].map((x) => <group key={x} position={[x * 1.05, 0, 0]}><Box p={[0, 0.55, 0]} s={[1, 0.05, 0.05]} c="#b0b6bb" /><Box p={[0, 1.0, 0]} s={[1, 0.05, 0.05]} c="#b0b6bb" />{[-0.45, -0.15, 0.15, 0.45].map((xx) => <Box key={xx} p={[xx, 0.78, 0]} s={[0.03, 0.45, 0.03]} c="#b0b6bb" />)}<Box p={[-0.48, 0.5, 0]} s={[0.05, 1, 0.05]} c="#8d949a" /><Box p={[-0.48, 0.02, 0]} s={[0.1, 0.04, 0.6]} c="#8d949a" /></group>)}</>;
    case 'firstAidTent': return <><Box p={[0, 1.15, 0]} s={[2.8, 0.06, 2.8]} c="#ffffff" />{[-1.35, 1.35].flatMap((x) => [-1.35, 1.35].map((z) => <Cyl key={x + '' + z} p={[x, 1.1, z]} s={[0.05, 2.2, 0.05]} c="#999" />))}<Cone p={[0, 2.6, 0]} s={[4, 0.9, 4]} c="#ffffff" /><Label text="PRIMEROS AUXILIOS" p={[0, 1.4, 1.42]} w={2.4} h={0.35} bg="#008330" fg="#fff" /><Box p={[0.6, 0.4, 0]} s={[0.8, 0.8, 0.5]} c="#eceff1" /></>;
    case 'fadedCrosswalk': return <>{[-3, -2, -1, 0, 1, 2, 3].map((k) => <Box key={k} p={[0, 0.015, k * 0.8]} s={[8, 0.01, 0.4]} c="#cfcfc7" m={mat('#9a9a94', { transparent: 0.35 })} shadow={false} />)}</>;
    case 'parkedTruck': return <group rotation={[0, Math.PI / 2, 0]}><Vehicle len={7} wid={2.5} body="#dfe3e6" cab="#e65100" /></group>;
    case 'brokenSidewalk': return <>{[0, 1, 2].map((i) => <Box key={i} p={[i * 0.9 - 0.9, 0.22 + i * 0.03, 0]} s={[0.85, 0.12, 1.4]} r={[0.08 * (i - 1), 0, 0.1 * (i % 2 ? 1 : -1)]} c="#bdb6aa" />)}<Box p={[0.5, 0.2, -0.3]} s={[1.6, 0.08, 0.14]} r={[0, 0.5, 0]} c="#5b4a32" /></>;
    case 'slide': return <>
      {/* escalera, plataforma y deslizadero; baranda lateral rota y piso duro sin amortiguación */}
      <Box p={[0, 0.02, 0]} s={[2.2, 0.04, 5]} c="#9e9e9e" />
      {[-0.42, 0.42].map((x) => <Box key={x} p={[x, 0.9, -1.6]} s={[0.07, 1.8, 0.07]} c="#1565c0" />)}
      {[0.3, 0.6, 0.9, 1.2, 1.5].map((y) => <Box key={y} p={[0, y, -1.6]} s={[0.8, 0.05, 0.08]} c="#90a4ae" />)}
      <Box p={[0, 1.8, -1.35]} s={[0.95, 0.08, 0.6]} c="#1565c0" />
      <Box p={[0, 1.0, 0.25]} r={[0.62, 0, 0]} s={[0.62, 0.05, 3.2]} c="#f9a825" />
      <Box p={[-0.34, 1.12, 0.25]} r={[0.62, 0, 0]} s={[0.05, 0.16, 3.2]} c="#f57f17" />
      <Box p={[0.34, 1.32, -0.35]} r={[0.62, 0, 0]} s={[0.05, 0.16, 1.4]} c="#f57f17" />
      <Box p={[0.45, 0.05, 1.2]} r={[0, 0.6, 0.2]} s={[0.05, 0.05, 0.8]} c="#f57f17" />
    </>;
    case 'soccerGoal': return <group rotation={[0.12, 0, 0]}>
      {[-1.5, 1.5].map((x) => <Box key={x} p={[x, 1, 0]} s={[0.08, 2, 0.08]} c="#fafafa" />)}
      <Box p={[0, 2, 0]} s={[3.08, 0.08, 0.08]} c="#fafafa" />
      {[-1.5, 1.5].map((x) => <Box key={'b' + x} p={[x, 0.05, -0.6]} s={[0.06, 0.06, 1.2]} c="#e0e0e0" />)}
      <mesh position={[0, 1, -0.6]} rotation={[0.45, 0, 0]}><planeGeometry args={[3, 2.2]} /><meshStandardMaterial color="#eceff1" transparent opacity={0.35} side={THREE.DoubleSide} /></mesh>
    </group>;
    case 'bleachers': return <>{[0, 1, 2].map((i) => <Box key={i} p={[0, 0.25 + i * 0.4, -i * 0.65]} s={[5, 0.5 + i * 0.8, 0.65]} c={i % 2 ? '#bdbdbd' : '#cfcfcf'} />)}{label === 'rail' && [-2.4, 2.4].map((x) => <Box key={x} p={[x, 1.9, -0.65]} s={[0.06, 1, 1.9]} c="#455a64" />)}</>;
    case 'washbasins': return <>
      <Box p={[0, 0.45, 0]} s={[2.6, 0.9, 0.6]} c="#eceff1" />
      <Box p={[0, 0.92, 0.05]} s={[2.4, 0.06, 0.45]} c="#90a4ae" />
      {[-0.8, 0, 0.8].map((x) => <Cyl key={x} p={[x, 1.15, -0.2]} s={[0.04, 0.35, 0.04]} c="#b0bec5" />)}
      <Box p={[0, 1.6, -0.32]} s={[2.6, 0.6, 0.05]} c="#e3f2fd" />
      <Flat p={[0.3, 0.012, 1.1]} s={[2.4, 1.6, 1]} c="#9fb8c4" m={WET} />
    </>;
    case 'schoolFence': return <>{Array.from({ length: 7 }, (_, i) => <Box key={i} p={[-3 + i, 0.6, 0]} s={[0.05, 1.2, 0.05]} c="#2e7d32" />)}<Box p={[0, 1.15, 0]} s={[6, 0.05, 0.05]} c="#2e7d32" /><Box p={[0, 0.2, 0]} s={[6, 0.05, 0.05]} c="#2e7d32" /><mesh position={[0, 0.7, 0]}><planeGeometry args={[6, 1]} /><meshStandardMaterial color="#455a64" transparent opacity={0.25} side={THREE.DoubleSide} /></mesh></>;
    case 'brokenFence': return <>{[-2.4, -1.2, 1.2, 2.4].map((x) => <Box key={x} p={[x, 1.2, 0]} s={[0.06, 2.4, 0.06]} c="#2e7d32" />)}<mesh position={[-1.8, 1.2, 0]}><planeGeometry args={[1.2, 2.2]} /><meshStandardMaterial color="#455a64" transparent opacity={0.3} side={THREE.DoubleSide} /></mesh><mesh position={[0.6, 0.6, 0.1]} rotation={[0.3, 0.2, 0.15]}><planeGeometry args={[1.0, 1.1]} /><meshStandardMaterial color="#455a64" transparent opacity={0.3} side={THREE.DoubleSide} /></mesh><Ball p={[0.4, 0.12, 2.2]} s={[0.22, 0.22, 0.22]} c="#fafafa" /></>;
    case 'firstAidPost': return <>
      <Box p={[0, 1.2, 0]} s={[2.4, 2.4, 2]} c="#fafafa" />
      <Box p={[0, 1.25, 1.01]} s={[0.5, 0.15, 0.02]} c="#d50000" /><Box p={[0, 1.25, 1.01]} s={[0.15, 0.5, 0.02]} c="#d50000" />
      <Label text="PRIMEROS AUXILIOS" p={[0, 2.15, 1.02]} w={2.2} h={0.3} bg="#2e7d32" fg="#ffffff" />
      <Box p={[0.75, 0.5, 1.2]} s={[0.5, 0.35, 0.25]} c="#2e7d32" />
    </>;
    case 'recycleCart': return <>
      <Box p={[0, 0.55, 0]} s={[1.3, 0.08, 2.2]} c="#8d6e63" />
      {[-0.62, 0.62].map((x) => <Box key={x} p={[x, 0.85, 0]} s={[0.06, 0.6, 2.2]} c="#6d4c41" />)}
      {[-0.7, 0.7].map((x) => <Cyl key={'w' + x} p={[x, 0.3, -0.2]} r={[0, 0, Math.PI / 2]} s={[0.3, 0.08, 0.3]} c="#212121" />)}
      <Box p={[0, 0.55, 1.45]} s={[0.06, 0.06, 0.8]} c="#5d4037" />
      {[[-0.3, -0.5, '#eceff1'], [0.3, -0.4, '#cfd8dc'], [0, 0.4, '#a1887f'], [-0.3, 0.6, '#e0e0e0'], [0.35, 0.5, '#90a4ae']].map(([x, z, c2], i) => <Ball key={i} p={[x as number, 1.05 + (i % 2) * 0.2, z as number]} s={[0.55, 0.6, 0.6]} c={c2 as string} />)}
      {label && <Label text={label} p={[0, 1.45, -1.12]} w={1.1} h={0.24} bg="#ffd600" fg="#000" both />}
    </>;
    case 'glassBags': return <>{[0, 1, 2].map((i) => <Ball key={i} p={[i * 0.5 - 0.5, 0.3, (i % 2) * 0.3]} s={[0.5, 0.6, 0.5]} c={i === 1 ? '#263238' : '#37474f'} />)}{[0, 1, 2, 3, 4].map((i) => <Box key={'g' + i} p={[-0.6 + i * 0.3, 0.03, 0.6 + (i % 2) * 0.15]} r={[0, i, 0]} s={[0.12, 0.02, 0.06]} c="#a5d6a7" m={mat('#a5d6a7', { transparent: 0.6 })} />)}</>;
    case 'friesCart': return <>
      <Box p={[0, 0.5, 0]} s={[1.6, 1, 0.9]} c="#eceff1" />
      <Box p={[0, 2.0, 0]} s={[1.9, 0.06, 1.2]} c="#ff7043" />
      {[-0.85, 0.85].map((x) => <Cyl key={x} p={[x, 1.5, 0.5]} s={[0.04, 1.0, 0.04]} c="#888" />)}
      <Cyl p={[-0.35, 1.12, 0]} s={[0.35, 0.22, 0.35]} c="#424242" />
      <Cyl p={[-0.35, 1.24, 0]} s={[0.3, 0.02, 0.3]} c="#ffb300" m={mat('#ffb300', { emissive: '#ff6f00' })} />
      <Cyl p={[0.95, 0.4, -0.2]} s={[0.3, 0.8, 0.3]} c="#e65100" /><Cyl p={[0.95, 0.85, -0.2]} s={[0.08, 0.1, 0.08]} c="#9e9e9e" />
      {[0.1, 0.4].map((x) => <Ball key={x} p={[x, 1.08, 0.1]} s={[0.16, 0.1, 0.16]} c="#d4a056" />)}
      <Puff color="#bdbdbd" spread={0.2} rise={0.8} />
    </>;
    case 'coffeeCart': return <>
      <Box p={[0, 0.45, 0]} s={[0.8, 0.6, 0.6]} c="#5d4037" />
      {[-0.22, 0, 0.22].map((x, i) => <Cyl key={x} p={[x, 0.95, 0]} s={[0.1, 0.4, 0.1]} c={['#c62828', '#1565c0', '#2e7d32'][i]} />)}
      {[-0.35, 0.35].map((x) => <Cyl key={'w' + x} p={[x, 0.12, 0.25]} r={[0, 0, Math.PI / 2]} s={[0.12, 0.04, 0.12]} c="#212121" />)}
      <Box p={[0.3, 0.8, 0.2]} s={[0.25, 0.15, 0.15]} c="#fafafa" />
    </>;
    case 'fruitCart': return <>
      <Box p={[0, 0.75, 0]} s={[1.6, 0.12, 0.9]} c="#8d6e63" />
      {[-0.7, 0.7].map((x) => <Cyl key={x} p={[x, 0.35, 0]} r={[0, 0, Math.PI / 2]} s={[0.35, 0.08, 0.35]} c="#424242" />)}
      {Array.from({ length: 12 }, (_, i) => <Ball key={i} p={[-0.6 + (i % 6) * 0.24, 0.92, -0.2 + Math.floor(i / 6) * 0.4]} s={[0.18, 0.2, 0.18]} c={['#9ccc65', '#ffca28', '#ef5350', '#ff7043'][i % 4]} />)}
      <Cyl p={[0, 1.3, 0]} s={[0.03, 1.1, 0.03]} c="#888" /><Cone p={[0, 1.95, 0]} s={[1.8, 0.4, 1.8]} c="#1976d2" />
    </>;
    case 'arepaGrill': return <>
      <Box p={[0, 0.45, 0]} s={[1.4, 0.9, 0.7]} c="#9e9e9e" />
      <Box p={[0, 0.93, 0]} s={[1.2, 0.04, 0.55]} c="#212121" />
      {[-0.4, -0.1, 0.2, 0.5].map((x) => <Cyl key={x} p={[x, 0.97, 0]} s={[0.12, 0.03, 0.12]} c="#f2c94c" />)}
      <Puff color="#cfcfcf" spread={0.2} rise={0.7} />
      <Cyl p={[0.85, 0.35, 0]} s={[0.25, 0.7, 0.25]} c="#455a64" />
    </>;
    case 'phoneStall': return <>
      <Box p={[0, 0.5, 0]} s={[1.1, 1, 0.6]} c="#1565c0" />
      <Box p={[0, 1.6, 0]} s={[1.3, 0.05, 0.8]} c="#ffca28" />
      <Label text="MINUTOS · RECARGAS" p={[0, 1.15, 0.31]} w={1.0} h={0.22} bg="#ffca28" fg="#0d47a1" />
      {label === 'wire' && <><Cyl p={[-2.4, 2.8, -0.4]} s={[0.12, 5.6, 0.12]} c="#9e9e9e" /><Box p={[-1.2, 2.3, -0.2]} r={[0, 0, -0.5]} s={[2.6, 0.02, 0.02]} c="#111" /><Box p={[-0.2, 1.4, 0]} r={[0, 0, 1.2]} s={[1.4, 0.02, 0.02]} c="#111" /><Box p={[0.2, 0.05, 0.4]} s={[0.25, 0.08, 0.12]} c="#fafafa" /></>}
    </>;
    default: return <Box p={[0, 0.4, 0]} s={[0.8, 0.8, 0.8]} c={color ?? '#9e9e9e'} />;
  }
}

export function Vehicle({ len, wid, body, cab, bed, busy }: { len: number; wid: number; body: string; cab: string; bed?: boolean; busy?: boolean }) {
  const wheels = [-len * 0.32, len * 0.32].flatMap((x) => [-wid / 2, wid / 2].map((z) => [x, z] as [number, number]));
  return (
    <group>
      {wheels.map(([x, z], i) => <Cyl key={i} p={[x, 0.45, z]} r={[Math.PI / 2, 0, 0]} s={[0.9, 0.35, 0.9]} c="#212121" />)}
      {busy ? (
        <>
          <Box p={[0, 1.5, 0]} s={[len, 2, wid]} c={body} />
          {[-3, -1.5, 0, 1.5, 3].map((x) => <Box key={x} p={[x, 1.9, wid / 2 + 0.01]} s={[1.1, 0.6, 0.02]} c="#90caf9" />)}
          <Label text="ESCOLAR" p={[0, 1.15, wid / 2 + 0.02]} w={2.4} h={0.4} bg="#fbc02d" fg="#000" />
        </>
      ) : (
        <>
          <Box p={[len * 0.36, 1.4, 0]} s={[len * 0.26, 1.8, wid]} c={cab} />
          <Box p={[len * 0.49, 1.7, 0]} s={[0.02, 0.8, wid * 0.85]} c="#90caf9" />
          <Box p={[-len * 0.13, bed ? 1.3 : 1.7, 0]} s={[len * 0.72, bed ? 1 : 2.4, wid]} c={body} />
          <Box p={[0, 0.7, 0]} s={[len, 0.3, wid * 0.9]} c="#37474f" />
        </>
      )}
    </group>
  );
}
