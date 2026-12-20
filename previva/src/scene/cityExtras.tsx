// Entornos adicionales de la ciudad (Bogotá D.C.): patio escolar con niños, metro elevado (Línea 1),
// vendedores ambulantes y recicladores de oficio. Nombres y estaciones ficticios; sin logos oficiales.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GEO, Label } from './kit';
import { MAT } from './furniture';
import { pbr } from './textures';
import { Prop } from './props';
import { Npc, useInteractable } from './common';
import { METRO_STATIONS, TOWER_X, MALL_DOOR, type MetroStation } from '../game/metro';
import { Human, type HumanHandle, type HumanLook } from './Human';
import { useGame } from '../game/store';
import type { Rect } from '../game/layout';
import { world, registerInteractable, unregisterInteractable } from '../game/world';

type V3 = [number, number, number];
const BOX = GEO.box;
const B = ({ p, s, m, shadow = true }: { p: V3; s: V3; m: THREE.Material; shadow?: boolean }) => <mesh geometry={BOX} material={m} position={p} scale={s} castShadow={shadow} receiveShadow />;

// =====================================================================
// Patio escolar del colegio (manzana -60, 0; costado sur)
// =====================================================================
export const SCHOOLYARD = { x0: -74.5, x1: -45.5, z0: 12.2, z1: 21.2 };
export function schoolyardColliders(): Rect[] {
  const z = SCHOOLYARD.z1;
  return [
    { x0: SCHOOLYARD.x0, x1: -62.4, z0: z - 0.1, z1: z + 0.1 },
    { x0: -57.6, x1: -48.2, z0: z - 0.1, z1: z + 0.1 },
  ];
}

const KID_LOOKS: HumanLook[] = [
  { body: 'f', outfit: 'casual', shirt: '#fafafa', pants: '#1a237e', hairStyle: 'recogido', hair: '#2b1d14', skin: '#c68e6a' },
  { body: 'm', outfit: 'casual', shirt: '#1565c0', pants: '#1565c0', hair: '#121212', skin: '#8d5a3b' },
  { body: 'f', outfit: 'casual', shirt: '#1565c0', pants: '#1565c0', hairStyle: 'largo', hair: '#4a3222', skin: '#e0b08a' },
  { body: 'm', outfit: 'casual', shirt: '#fafafa', pants: '#37474f', hair: '#3b2a1f', skin: '#d9a77f' },
  { body: 'f', outfit: 'casual', shirt: '#fafafa', pants: '#1a237e', hairStyle: 'rizado', hair: '#121212', skin: '#6b4430' },
  { body: 'm', outfit: 'casual', shirt: '#1565c0', pants: '#1565c0', hair: '#6d4c41', skin: '#f1c9a5', hairStyle: 'rapado' },
];

/** Niño o niña (escala infantil) que corre en círculos o juega en su sitio. */
function Kid({ cx, cz, r, speed, look, seed }: { cx: number; cz: number; r: number; speed: number; look: HumanLook; seed: number }) {
  const g = useRef<THREE.Group>(null!);
  const h = useRef<HumanHandle>(null);
  const t = useRef(seed);
  useEffect(() => { if (speed === 0) h.current?.setAction(seed % 2 ? 'wave' : 'talk'); }, [speed, seed]);
  useFrame((_, dt) => {
    if (!g.current) return;
    t.current += Math.min(dt, 0.1) * speed;
    const a = t.current;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.7;
    g.current.position.set(x, 0.16, z);
    if (speed) g.current.rotation.y = Math.atan2(-Math.sin(a) * r, Math.cos(a) * r * 0.7) * Math.sign(speed);
    h.current?.setSpeed(Math.abs(speed) * r * 0.75);
  });
  return <group ref={g} userData={{ noBatch: true }} scale={0.64}><Human ref={h} look={look} seed={seed} /></group>;
}

export function SchoolYard({ kids }: { kids: number }) {
  const { x0, x1, z0, z1 } = SCHOOLYARD;
  useInteractable({
    id:'colegio-encuentro',x:-62,z:18.6,r:2.35,kind:'station',mapColor:'#08744e',
    label:'Simulacro · verificar asistencia',
    action:()=>{
      const say=useGame.getState().say;
      const viva={speaker:'VIVA',role:'Punto de encuentro del colegio'};
      const practice=()=>say({...viva,lines:['Hay 23 estudiantes en el punto de encuentro y la lista indica 24. ¿Qué haces?'],choices:[
        {text:'Regreso a buscar a quien falta.',action:()=>say({...viva,lines:['No reingreses ni dejes al grupo sin supervisión. Informa al responsable de la emergencia.'],onDone:practice})},
        {text:'Mantengo al grupo acompañado y reporto de inmediato la ausencia.',action:()=>say({...viva,lines:['Bien. Comunica el último lugar conocido al coordinador, mantén al grupo reunido y espera instrucciones. Documenta las mejoras del simulacro.']})},
      ]});
      practice();
    },
  }, []);
  const court = useMemo(() => {
    const out: { p: V3; s: V3 }[] = [];
    const cx = -51.5, cz = 16.6, w = 11, d = 7.4;
    out.push({ p: [cx, 0.19, cz - d / 2], s: [w, 0.01, 0.1] }, { p: [cx, 0.19, cz + d / 2], s: [w, 0.01, 0.1] });
    out.push({ p: [cx - w / 2, 0.19, cz], s: [0.1, 0.01, d] }, { p: [cx + w / 2, 0.19, cz], s: [0.1, 0.01, d] }, { p: [cx, 0.19, cz], s: [0.1, 0.01, d] });
    return out;
  }, []);
  const kidDefs = useMemo(() => Array.from({ length: kids }, (_, i) => ({
    cx: i % 2 ? -52 : -68, cz: 16.5 + (i % 3) * 0.6, r: i % 4 === 3 ? 0 : 1.6 + (i % 3) * 0.9, speed: i % 4 === 3 ? 0 : (i % 2 ? 1.1 : -0.9), look: KID_LOOKS[i % KID_LOOKS.length], seed: i * 1.9,
  })), [kids]);
  return (
    <group>
      <group position={[-62,0,18.6]}>
        <B p={[0,1.42,0]} s={[.09,2.6,.09]} m={MAT.std('#446154')}/>
        <Label text="PUNTO DE ENCUENTRO" p={[0,2.43,0]} w={3.5} h={.6} bg="#06704b" fg="#ffffff"/>
        <Label text="PUNTO DE ENCUENTRO" p={[0,2.43,-.01]} r={[0,Math.PI,0]} w={3.5} h={.6} bg="#06704b" fg="#ffffff"/>
        <Label text="↘  REUNIÓN  ↙" p={[0,.2,-1.05]} r={[-Math.PI/2,0,Math.PI]} w={2.9} h={.85} bg="#06704b" fg="#ffffff"/>
      </group>
      {/* placa del patio y cancha múltiple */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x0 + x1) / 2, 0.175, (z0 + z1) / 2]} material={pbr('concrete', [8, 3], { tint: '#cfc8bd' })} receiveShadow>
        <planeGeometry args={[x1 - x0, z1 - z0]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-51.5, 0.18, 16.6]} material={MAT.std('#3f7f5b', 0.8)} receiveShadow><planeGeometry args={[11.4, 7.8]} /></mesh>
      {court.map((l, i) => <B key={i} p={l.p} s={l.s} m={MAT.std('#ffffff', 0.6)} shadow={false} />)}
      {/* malla perimetral hacia la calle (con acceso peatonal frente a la portería) */}
      {[-71.5, -65.5].map((x) => <group key={x} position={[x, 0.16, z1]}><Prop def={{ type: 'schoolFence', x: 0, z: 0 }} /></group>)}
      {[-54.8, -50.9].map((x) => <group key={x} position={[x, 0.16, z1]}><Prop def={{ type: 'schoolFence', x: 0, z: 0 }} /></group>)}
      <group position={[-65.8, 0.16, 18.6]}><Prop def={{ type: 'swing', x: 0, z: 0 }} /></group>
      <Label text="ZONA DE JUEGOS · RECREO SEGURO" p={[-68, 2.4, z1 + 0.06]} w={4.2} h={0.4} bg="#ef6c00" fg="#ffffff" />
      {kidDefs.map((k, i) => <Kid key={i} {...k} />)}
    </group>
  );
}

// =====================================================================
// Metro elevado (Línea 1) sobre la avenida x = -90
// =====================================================================
export const METRO_X = -90;
export const STATION_Z = -60;
const STATION_ZS = METRO_STATIONS.map((st) => st.z);
const DECK_Y = 11.2;
const TRACK = [-92.2, -87.8];

export function metroPillars(): [number, number][] {
  const out: [number, number][] = [];
  for (let z = -165; z <= 165; z += 22.5) {
    if ([-90, -30, 30, 90].some((r) => Math.abs(z - r) < 9)) continue;
    if (STATION_ZS.some((sz) => Math.abs(z - sz) < 24)) continue; // bajo las estaciones van pilas propias
    out.push([METRO_X, z]);
  }
  return out;
}
export function metroColliders(): Rect[] {
  const r: Rect[] = metroPillars().filter(([, z]) => Math.abs(z) < 126).map(([x, z]) => ({ x0: x - 0.9, x1: x + 0.9, z0: z - 0.9, z1: z + 0.9 }));
  for (const sz of STATION_ZS) {
    r.push({ x0: TOWER_X - 2.5, x1: TOWER_X + 2.5, z0: sz - 3, z1: sz + 3 }); // torre de acceso
    for (const dz of [-18, 0, 18]) if (Math.abs(sz + dz) < 126) r.push({ x0: METRO_X - 0.9, x1: METRO_X + 0.9, z0: sz + dz - 0.9, z1: sz + dz + 0.9 });
  }
  return r;
}

const trainMats = {
  body: new THREE.MeshPhysicalMaterial({ color: '#f4f6f7', roughness: 0.3, metalness: 0.3, clearcoat: 0.8 }),
  red: new THREE.MeshStandardMaterial({ color: '#c62828', roughness: 0.4 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#1b2630', roughness: 0.05, metalness: 0.4, clearcoat: 1 }),
  dark: new THREE.MeshStandardMaterial({ color: '#2a2d31', roughness: 0.7 }),
  light: new THREE.MeshStandardMaterial({ color: '#fff7d6', emissive: '#fff7d6', emissiveIntensity: 2, toneMapped: false }),
};
const CAR_L = 17, CARS = 3;

function TrainCar({ z, front, back }: { z: number; front: boolean; back: boolean }) {
  return (
    <group position={[0, 0, z]}>
      <mesh geometry={BOX} material={trainMats.body} position={[0, 2.0, 0]} scale={[2.9, 3.2, CAR_L - 0.6]} castShadow />
      <mesh geometry={BOX} material={trainMats.glass} position={[0, 2.5, 0]} scale={[2.92, 1.05, CAR_L - 2]} />
      <mesh geometry={BOX} material={trainMats.red} position={[0, 0.85, 0]} scale={[2.93, 0.35, CAR_L - 0.6]} />
      <mesh geometry={BOX} material={trainMats.dark} position={[0, 0.3, 0]} scale={[2.4, 0.5, CAR_L - 3]} />
      {[-CAR_L / 4, CAR_L / 4].map((dz) => [-1, 1].map((sx) => <mesh key={dz + '' + sx} geometry={BOX} material={trainMats.dark} position={[sx * 1.47, 1.9, dz]} scale={[0.04, 2.2, 1.4]} />))}
      {front && <><mesh geometry={BOX} material={trainMats.glass} position={[0, 2.6, CAR_L / 2 - 0.25]} scale={[2.5, 1.4, 0.1]} /><mesh geometry={BOX} material={trainMats.red} position={[0, 1.2, CAR_L / 2 - 0.28]} scale={[2.6, 0.9, 0.06]} />{[-0.9, 0.9].map((x) => <mesh key={x} geometry={BOX} material={trainMats.light} position={[x, 1.4, CAR_L / 2 - 0.24]} scale={[0.4, 0.18, 0.04]} />)}</>}
      {back && <mesh geometry={BOX} material={trainMats.glass} position={[0, 2.6, -CAR_L / 2 + 0.25]} scale={[2.5, 1.4, 0.1]} />}
    </group>
  );
}

/** Tren que circula por un carril, se detiene en la estación y continúa (bucle). */
function Train({ x, dir, offset }: { x: number; dir: 1 | -1; offset: number }) {
  const g = useRef<THREE.Group>(null!);
  const st = useRef({ s: offset, v: 14, wait: 0, served: false });
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const o = st.current;
    const L = 340;
    const z = ((((o.s % L) + L) % L) - 170) * dir; // posición del frente del tren
    // estación siguiente en el sentido de marcha (centro del tren alineado con la estación)
    let center = Infinity;
    for (const sz of STATION_ZS) { const c = (sz - z) * dir + (CAR_L * CARS) / 2; if (c > -2 && c < center) center = c; }
    if (o.wait > 0) { o.wait -= dt; o.v = 0; if (o.wait <= 0) o.served = true; }
    else {
      let target = 14;
      if (!o.served && center < 70) target = Math.max(1.2, Math.sqrt(2 * 1.3 * Math.max(0, center)));
      if (!o.served && center <= 0.4) { o.wait = 9; o.v = 0; }
      if (o.served && center > 3 && center < 60 && o.v > 5) o.served = false;
      if (center > 75) o.served = false;
      o.v += (target - o.v) * Math.min(1, dt * 1.5);
    }
    o.s += o.v * dt;
    g.current.position.set(x, DECK_Y + 0.4, z);
    g.current.rotation.y = dir > 0 ? 0 : Math.PI;
  });
  return (
    <group ref={g} name="metro-train" userData={{ noBatch: true }}>
      {Array.from({ length: CARS }, (_, i) => <TrainCar key={i} z={-CAR_L / 2 - i * CAR_L} front={i === 0} back={i === CARS - 1} />)}
    </group>
  );
}


function Station({ st }: { st: MetroStation }) {
  const concrete = pbr('concrete', [1, 4], { tint: '#d9d6cf' });
  const goScene = useGame((s) => s.goScene);
  useInteractable({
    id: 'metro-' + st.id, x: TOWER_X, z: st.z + 3.6, r: 2.6, label: `Entrar a la estación ${st.name} (metro)`, kind: 'door', mapColor: '#c62828',
    action: () => { useGame.setState({ metroStation: st.id, metroArrival: false }); void goScene('metro'); },
  }, []);
  return (
    <group>
      <group position={[METRO_X, 0, st.z]}>
        <B p={[0, DECK_Y - 0.1, 0]} s={[17, 1.1, 46]} m={concrete} />
        {[-18, 0, 18].map((dz) => <B key={dz} p={[0, DECK_Y / 2 - 0.6, dz]} s={[1.6, DECK_Y - 1.2, 1.6]} m={concrete} />)}
        {[-7.0, 7.0].map((dx) => <B key={dx} p={[dx, DECK_Y + 0.85, 0]} s={[3.4, 0.5, 44]} m={MAT.std('#bdbab3', 0.7)} />)}
        {[-5.35, 5.35].map((dx) => <B key={'y' + dx} p={[dx, DECK_Y + 1.11, 0]} s={[0.3, 0.02, 44]} m={MAT.std('#f9c400', 0.5)} shadow={false} />)}
        {[-8.6, 8.6].map((dx) => <B key={'g' + dx} p={[dx, DECK_Y + 2.6, 0]} s={[0.1, 3.0, 44]} m={MAT.glass('#bcd9e2', 0.35)} shadow={false} />)}
        <B p={[0, DECK_Y + 5.6, 0]} s={[18, 0.35, 48]} m={MAT.std('#f4f4f2', 0.5)} />
        {[-20, -10, 0, 10, 20].flatMap((z) => [-8.4, 8.4].map((x) => <B key={x + '-' + z} p={[x, DECK_Y + 3.3, z]} s={[0.25, 4.6, 0.25]} m={MAT.blackMetal()} />))}
        <B p={[0, DECK_Y + 6.4, 23.8]} s={[10, 1.3, 0.3]} m={MAT.std('#c62828', 0.4)} />
        <Label text={`METRO · LÍNEA 1 · ESTACIÓN ${st.name.toUpperCase()}`} p={[0, DECK_Y + 6.4, 23.97]} w={9.6} h={1.0} bg="#c62828" fg="#ffffff" />
      </group>
      <group position={[TOWER_X, 0, st.z]}>
        <B p={[0, (DECK_Y + 4) / 2, 0]} s={[5, DECK_Y + 4, 6]} m={MAT.glass('#a9c9d4', 0.55)} />
        <B p={[0, (DECK_Y + 4) / 2, 0]} s={[4.6, DECK_Y + 3.8, 5.6]} m={MAT.std('#eceae4', 0.8)} />
        <B p={[5, DECK_Y + 1.6, 0]} s={[6, 3, 4]} m={MAT.glass('#bcd9e2', 0.4)} />
        <B p={[0, 1.3, 3.02]} s={[2.2, 2.6, 0.06]} m={MAT.glass('#bcd9e2', 0.4)} shadow={false} />
        <B p={[0, 3.3, 3.1]} s={[4.4, 0.8, 0.12]} m={MAT.std('#c62828', 0.4)} />
        <Label text={`METRO · ${st.name.toUpperCase()}`} p={[0, 3.3, 3.17]} w={4.2} h={0.6} bg="#c62828" fg="#ffffff" />
      </group>
    </group>
  );
}

/** Puerta del centro comercial. */
export function MallDoor() {
  const goScene = useGame((s) => s.goScene);
  useInteractable({ id: 'door-mall', x: MALL_DOOR.x, z: MALL_DOOR.z, r: 3, label: 'Entrar al Centro Comercial Guayacán Plaza', kind: 'door', mapColor: '#0b6b3a', action: () => void goScene('centrocomercial') }, []);
  return null;
}

export function Metro() {
  const say = useGame((s) => s.say);
  const pillars = useMemo(metroPillars, []);
  const concrete = pbr('concrete', [1, 4], { tint: '#d9d6cf' });
  const deckM = pbr('concrete', [2, 80], { tint: '#cfcac1' });
  return (
    <group>
      {/* viaducto: pilas, vigas cabezal y tablero continuo */}
      {pillars.map(([x, z]) => (
        <group key={z} position={[x, 0, z]}>
          <B p={[0, DECK_Y / 2 - 0.6, 0]} s={[1.6, DECK_Y - 1.2, 1.6]} m={concrete} />
          <B p={[0, DECK_Y - 1.0, 0]} s={[7.5, 1.0, 2.0]} m={concrete} />
        </group>
      ))}
      <B p={[METRO_X, DECK_Y - 0.2, 0]} s={[9.6, 0.9, 340]} m={deckM} />
      {[-4.7, 4.7].map((dx) => <B key={dx} p={[METRO_X + dx, DECK_Y + 0.7, 0]} s={[0.25, 1.0, 340]} m={MAT.std('#e2ded6', 0.8)} />)}
      {TRACK.flatMap((tx) => [-0.72, 0.72].map((r) => <B key={tx + '' + r} p={[tx + r, DECK_Y + 0.33, 0]} s={[0.1, 0.12, 340]} m={MAT.std('#8a8f94', 0.3, 0.9)} shadow={false} />))}
      {METRO_STATIONS.map((st) => <Station key={st.id} st={st} />)}
      <Npc id="npc-guia-metro" x={-97.6} z={STATION_Z + 4.4} face={0} name="Camilo Ortiz" role="Guía de cultura ciudadana del metro" shirt="#c62828"
        look={{ body: 'm', outfit: 'trabajo', shirt: '#c62828', pants: '#263238', vest: false, hair: '#121212', skin: '#a86f4c', badge: true }}
        onTalk={() => say({ speaker: 'Camilo Ortiz', role: 'Guía de cultura ciudadana del metro', lines: [
          '¡Bienvenido al metro elevado de Bogotá, Línea 1! Viajar seguro depende de todos.',
          'Espera detrás de la línea amarilla del andén: nunca te acerques al borde ni bajes a las vías.',
          'Deja salir antes de entrar, no te recuestes en las puertas y sujétate de las barras.',
          'Cede los asientos preferenciales a personas mayores, embarazadas, con niños o con discapacidad.',
          'En escaleras y ascensores no corras, y ante una emergencia sigue las instrucciones del personal y la señalización de evacuación.',
        ] })} />
      <Train x={TRACK[1]} dir={1} offset={40} />
      <Train x={TRACK[0]} dir={-1} offset={210} />
    </group>
  );
}

// =====================================================================
// Vendedores ambulantes (ambientales, con diálogo educativo)
// =====================================================================
interface Vendor { id: string; x: number; z: number; face: number; stand: string; name: string; role: string; look: HumanLook; lines: string[] }
export const VENDORS: Vendor[] = [
  { id: 'v-frutas', x: -4, z: 37.4, face: 0, stand: 'fruitCart', name: 'Doña Gloria', role: 'Vendedora de frutas', look: { body: 'f', outfit: 'casual', shirt: '#ffb74d', pants: '#5d4037', hairStyle: 'recogido', hair: '#3b2a1f', skin: '#a86f4c' },
    lines: ['¡Mango biche con sal y limón, papaya, piña! Llevo quince años en esta esquina.', 'Me afilié como independiente a salud, pensión y riesgos laborales. Una caída o una quemadura con el cuchillo y sin protección quedaba sin cómo trabajar.', 'Lavo las frutas con agua potable y uso guantes y gorro para manipular alimentos.'] },
  { id: 'v-tinto', x: -97.5, z: STATION_Z + 8.5, face: Math.PI / 2, stand: 'coffeeCart', name: 'Don Hernando', role: 'Vendedor de tinto', look: { body: 'm', outfit: 'casual', shirt: '#795548', pants: '#37474f', hair: '#9e9e9e', skin: '#c68e6a', beard: true },
    lines: ['¡Tintico, aromática, perico! Los de la mañana que van para el metro son mis mejores clientes.', 'Los termos pesan; por eso uso este carrito en vez de cargarlos al hombro. La espalda es mi herramienta de trabajo.'] },
  { id: 'v-arepas', x: -28, z: -99.6, face: 0, stand: 'arepaGrill', name: 'Yolanda', role: 'Vendedora de arepas', look: { body: 'f', outfit: 'chef', shirt: '#ffffff', pants: '#263238', hairStyle: 'recogido', hair: '#121212', skin: '#8d5a3b' },
    lines: ['¡Arepas de choclo con queso, recién asadas!', 'Tengo el cilindro de gas lejos de la parrilla, con regulador revisado y un extintor pequeño. Un incendio en el andén afecta a todo el mundo.'] },
  { id: 'v-minutos', x: 36.8, z: 45, face: -Math.PI / 2, stand: 'phoneStall', name: 'Wilmer', role: 'Vendedor de minutos y recargas', look: { body: 'm', outfit: 'casual', shirt: '#0d47a1', pants: '#212121', hair: '#121212', skin: '#e0b08a', hairStyle: 'rapado' },
    lines: ['¡Minutos a todo operador, recargas, cargadores!', 'Antes me conectaba al poste con un cable. Un compañero se electrocutó y ahora uso una batería portátil. Nunca más.'] },
];
export const vendorColliders = (): Rect[] => VENDORS.map((v) => ({ x0: v.x + Math.sin(v.face) * 1.2 - 0.9, x1: v.x + Math.sin(v.face) * 1.2 + 0.9, z0: v.z + Math.cos(v.face) * 1.2 - 0.6, z1: v.z + Math.cos(v.face) * 1.2 + 0.6 }));

export function Vendors() {
  const say = useGame((s) => s.say);
  return (
    <>
      {VENDORS.map((v) => (
        <group key={v.id}>
          <group position={[v.x + Math.sin(v.face) * 1.2, 0.16, v.z + Math.cos(v.face) * 1.2]} rotation={[0, v.face + Math.PI, 0]}><Prop def={{ type: v.stand, x: 0, z: 0 }} /></group>
          <Npc id={'npc-' + v.id} x={v.x} z={v.z} face={v.face} name={v.name} role={v.role} shirt={v.look.shirt ?? '#fff'} look={v.look} idleAction="work"
            onTalk={() => say({ speaker: v.name, role: v.role, lines: v.lines })} />
        </group>
      ))}
    </>
  );
}

// =====================================================================
// Recicladores de oficio que recorren las aceras con su carreta
// =====================================================================
const RECYCLERS = [
  { id: 'reciclador1', name: 'Don Efraín', cx: 0, cz: -60, h: 24.2, speed: 0.55, t0: 10, look: { body: 'm', outfit: 'trabajo', shirt: '#558b2f', pants: '#3e2723', vest: true, hair: '#9e9e9e', skin: '#8d5a3b', beard: true } as HumanLook },
  { id: 'reciclador2', name: 'Luz Dary', cx: -60, cz: 60, h: 24.2, speed: -0.5, t0: 60, look: { body: 'f', outfit: 'trabajo', shirt: '#2e7d32', pants: '#263238', vest: true, hairStyle: 'recogido', hair: '#3b2a1f', skin: '#a86f4c' } as HumanLook },
];
function loop(cx: number, cz: number, h: number, t: number): [number, number, number] {
  const L = 8 * h;
  let s = ((t % L) + L) % L;
  if (s < 2 * h) return [cx - h + s, cz - h, Math.PI / 2];
  s -= 2 * h; if (s < 2 * h) return [cx + h, cz - h + s, 0];
  s -= 2 * h; if (s < 2 * h) return [cx + h - s, cz + h, -Math.PI / 2];
  s -= 2 * h; return [cx - h, cz + h - s, Math.PI];
}

function Recycler({ r }: { r: (typeof RECYCLERS)[number] }) {
  const g = useRef<THREE.Group>(null!);
  const h = useRef<HumanHandle>(null);
  const t = useRef(r.t0);
  const say = useGame((s) => s.say);
  const pos = useRef({ x: 0, z: 0 });
  useInteractableLite(r.id, `Hablar con ${r.name} (reciclador de oficio)`, pos, () => say({ speaker: r.name, role: 'Reciclador(a) de oficio', lines: [
    'Buenas. Recojo cartón, vidrio, plástico y metal: lo que ustedes separan en la fuente nos ayuda muchísimo.',
    'Los recicladores de oficio también tenemos derecho a la seguridad social y a la ARL: podemos afiliarnos como independientes o a través de nuestra organización.',
    'Uso guantes, chaleco reflectivo y no saco la carreta por la mitad de la calle. ¡Separe sus residuos y no mezcle el vidrio roto!',
  ] }));
  useFrame((_, dt) => {
    if (!g.current) return;
    const st = useGame.getState();
    const near = Math.hypot(world_px() - pos.current.x, world_pz() - pos.current.z) < 2;
    if (!near && !st.dialog) t.current += Math.min(dt, 0.1) * r.speed;
    const [x, z, yaw] = loop(r.cx, r.cz, r.h, t.current);
    pos.current.x = x; pos.current.z = z;
    g.current.position.set(x, 0.16, z);
    g.current.rotation.y = r.speed > 0 ? yaw : yaw + Math.PI;
    h.current?.setSpeed(near || st.dialog ? 0 : Math.abs(r.speed) * 2.2);
    h.current?.setAction(near ? 'talk' : 'interact');
  });
  return (
    <group ref={g} userData={{ noBatch: true }}>
      <Human ref={h} look={r.look} seed={r.t0} />
      <group position={[0, 0, 1.9]}><Prop def={{ type: 'recycleCart', x: 0, z: 0 }} /></group>
    </group>
  );
}

const world_px = () => world.player.x;
const world_pz = () => world.player.z;
function useInteractableLite(id: string, label: string, pos: React.MutableRefObject<{ x: number; z: number }>, action: () => void) {
  useEffect(() => {
    const it = { id, x: 0, z: 0, r: 2.4, label, kind: 'npc' as const, action };
    registerInteractable(it);
    const timer = window.setInterval(() => { it.x = pos.current.x; it.z = pos.current.z; }, 150);
    return () => { window.clearInterval(timer); unregisterInteractable(id); };
  }, [id, label]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function Recyclers() {
  return <>{RECYCLERS.map((r) => <Recycler key={r.id} r={r} />)}</>;
}
