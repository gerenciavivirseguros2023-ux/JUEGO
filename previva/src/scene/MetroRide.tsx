// Viaje en el metro elevado (≈ 1 minuto): interior del vagón y la ciudad que pasa por las ventanas.
// La ciudad del recorrido se genera por tramos (avenida con tránsito, locales, torres, parques y los
// cerros orientales al fondo) y se recicla a medida que el tren avanza.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GEO, Label } from './kit';
import { MAT, Plant } from './furniture';
import { pbr } from './textures';
import { GlassTower, Shop, SHOP_NAMES } from './cityLife';
import { Vehicle, spinWheels, type VehicleKind } from './vehicles';
import { Human, type HumanHandle, type HumanLook } from './Human';
import { world, input } from '../game/world';
import { useGame } from '../game/store';
import { sfx } from '../game/audio';
import { METRO_STATIONS, STATION_BY_ID } from '../game/metro';

type V3 = [number, number, number];
const BOX = GEO.box;
const B = ({ p, s, m, shadow = false }: { p: V3; s: V3; m: THREE.Material; shadow?: boolean }) => <mesh geometry={BOX} material={m} position={p} scale={s} castShadow={shadow} receiveShadow />;

export const RIDE_X = 400;
export const RIDE_SECONDS = 60;
const GROUND = -11.5;
const CHUNK = 100;
const VMAX = 15;

/** Perfil de velocidad del viaje (m/s) con una parada intermedia. */
function speedAt(t: number, stop: boolean) {
  const ramp = (a: number, b: number, x: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  if (!stop) return VMAX * Math.min(ramp(0, 8, t), 1 - ramp(51, 60, t));
  if (t < 33) return VMAX * Math.min(ramp(0, 8, t), 1 - ramp(25, 33, t));
  if (t < 39) return 0;
  return VMAX * Math.min(ramp(39, 47, t), 1 - ramp(51, 60, t));
}
/** Distancia recorrida hasta la parada intermedia (para ubicar esa estación en el paisaje). */
function distanceAt(T: number, stop: boolean) {
  let s = 0;
  for (let t = 0; t < T; t += 1 / 120) s += speedAt(t, stop) / 120;
  return s;
}

/** Estado compartido con la interfaz (barra de progreso del viaje). */
export const rideState = { t: 0, next: '', stopName: '' as string | null, stopped: false };

function rng(seed: number) { let s = (seed * 9301 + 49297) % 233280; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

const PAINTS = ['#c62828', '#eceff1', '#212121', '#90a4ae', '#1e3a5f', '#6d4c41', '#2e7d32', '#b0bec5', '#f5f5f5'];
const KINDS: VehicleKind[] = ['sedan', 'taxi', 'hatch', 'suv', 'taxi', 'bus', 'sedan', 'pickup', 'taxi'];

/** Vehículo que circula por la avenida bajo el viaducto. */
function StreetCar({ x, z0, v, kind, color }: { x: number; z0: number; v: number; kind: VehicleKind; color: string }) {
  const g = useRef<THREE.Group>(null!);
  const body = useRef<THREE.Group>(null);
  const z = useRef(z0);
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.1) * v;
    z.current += d;
    if (z.current > CHUNK / 2) z.current -= CHUNK; if (z.current < -CHUNK / 2) z.current += CHUNK;
    if (g.current) g.current.position.z = z.current;
    spinWheels(body.current, Math.abs(d));
  });
  return <group ref={g} position={[x, 0, z0]} rotation={[0, v > 0 ? 0 : Math.PI, 0]}><Vehicle ref={body} kind={kind} color={color} flashing={false} /></group>;
}

/** Un tramo de 100 m de ciudad a ambos lados del viaducto. */
function Chunk({ k }: { k: number }) {
  const d = useMemo(() => {
    const r = rng(k * 7 + 3);
    const park = r() < 0.3;
    const shops = [-37.5, -12.5, 12.5, 37.5].map((z, i) => ({ z, shop: Math.floor(r() * SHOP_NAMES.length), floors: 1 + Math.floor(r() * 3), i }));
    const towersL = Array.from({ length: 2 }, (_, i) => ({ x: -40 - r() * 20, z: -25 + i * 50 + r() * 8, w: 14 + r() * 8, d: 14 + r() * 8, h: 22 + r() * 50, seed: Math.floor(r() * 4) }));
    const towersR = Array.from({ length: 2 }, (_, i) => ({ x: 42 + r() * 25, z: -25 + i * 50 + r() * 8, w: 14 + r() * 8, d: 14 + r() * 8, h: 18 + r() * 40, seed: Math.floor(r() * 4) }));
    const cars = Array.from({ length: 4 }, (_, i) => ({ x: [-7.6, -4.2, 4.2, 7.6][i % 4], z0: -45 + r() * 90, v: (i % 4 < 2 ? -1 : 1) * (6 + r() * 6), kind: KINDS[Math.floor(r() * KINDS.length)], color: PAINTS[Math.floor(r() * PAINTS.length)] }));
    const trees = Array.from({ length: 8 }, (_, i) => ({ x: i % 2 ? 11.6 : -11.6, z: -45 + i * 12 + r() * 3 }));
    return { park, shops, towersL, towersR, cars, trees };
  }, [k]);
  const walls = ['#efe6d8', '#e3d5c3', '#d9e2e8', '#f2e2cf', '#e8dcdc'];
  return (
    <group position={[0, GROUND, k * CHUNK]}>
      {/* avenida, separador, andenes */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={pbr('asphalt', [3, 12])}><planeGeometry args={[20, CHUNK]} /></mesh>
      {[-1, 1].map((sx) => <mesh key={sx} rotation={[-Math.PI / 2, 0, 0]} position={[sx * 13, 0.12, 0]} material={pbr('pavers', [2, 25])}><planeGeometry args={[6, CHUNK]} /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]} material={MAT.std('#8f9a7a', 0.95)}><planeGeometry args={[220, CHUNK]} /></mesh>
      {[-5.9, 5.9].map((x) => Array.from({ length: 10 }, (_, i) => <B key={x + '-' + i} p={[x, 0.03, -45 + i * 10]} s={[0.15, 0.01, 3]} m={MAT.std('#f4f4ee', 0.6)} />))}
      {/* pilas del viaducto */}
      {[-33, -11, 11, 33].map((z) => <B key={z} p={[0, (-GROUND - 2) / 2, z]} s={[1.6, -GROUND - 2, 1.6]} m={pbr('concrete', [1, 4], { tint: '#d9d6cf' })} />)}
      {/* locales con vivienda (lado occidental) */}
      {d.shops.map((s) => <Shop key={s.i} u={{ x: -18.6, z: s.z, yaw: Math.PI / 2, w: 22, shop: s.shop, floors: s.floors, wall: walls[s.i % walls.length] }} />)}
      {/* lado oriental: parque o locales */}
      {d.park ? (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, 0.05, 0]} material={pbr('grass', [8, 16])}><planeGeometry args={[30, CHUNK - 6]} /></mesh>
          {Array.from({ length: 10 }, (_, i) => <Plant key={i} p={[20 + (i % 3) * 9, 0, -40 + i * 9]} size={2.6} />)}
          <Label text="PARQUE DE BARRIO" p={[17, 2.2, 0]} r={[0, -Math.PI / 2, 0]} w={3} h={0.5} bg="#2e7d32" fg="#fff" />
        </group>
      ) : d.shops.map((s) => <Shop key={'r' + s.i} u={{ x: 18.6, z: s.z, yaw: -Math.PI / 2, w: 22, shop: s.shop + 5, floors: s.floors, wall: walls[(s.i + 2) % walls.length] }} />)}
      {d.towersL.map((t, i) => <GlassTower key={'tl' + i} t={t} />)}
      {d.towersR.map((t, i) => <GlassTower key={'tr' + i} t={t} />)}
      {d.trees.map((t, i) => <Plant key={'t' + i} p={[t.x, 0.12, t.z]} size={2.2} />)}
      {d.cars.map((c, i) => <StreetCar key={i} {...c} />)}
    </group>
  );
}

/** Estación intermedia (andén con pasajeros) ubicada donde el tren se detiene. */
function MidStation({ z, name }: { z: number; name: string }) {
  return (
    <group position={[0, 0, z]}>
      <B p={[-5.2, -0.3, 0]} s={[5, 0.6, 46]} m={pbr('porcelain', [3, 20], { tint: '#d6d3cc' })} />
      <B p={[-3.0, 0.005, 0]} s={[0.3, 0.012, 46]} m={MAT.std('#f9c400', 0.6)} />
      <B p={[-3, 4.9, 0]} s={[12, 0.3, 48]} m={MAT.std('#f4f4f2', 0.5)} />
      {[-18, -6, 6, 18].map((zz) => <B key={zz} p={[-7.5, 2.45, zz]} s={[0.3, 4.9, 0.3]} m={MAT.blackMetal()} />)}
      <Label text={`ESTACIÓN ${name.toUpperCase()}`} p={[-7.6, 3.6, 0]} r={[0, Math.PI / 2, 0]} w={6} h={0.6} bg="#c62828" fg="#fff" />
      {[-10, -3, 5, 12].map((zz, i) => <group key={zz} position={[-5 - (i % 2), 0, zz]} rotation={[0, Math.PI / 2, 0]}><Human look={PASSENGERS[(i + 2) % PASSENGERS.length]} seed={zz} /></group>)}
    </group>
  );
}

const PASSENGERS: HumanLook[] = [
  { body: 'f', outfit: 'asesor', shirt: '#ffffff', jacket: '#37474f', pants: '#212121', hairStyle: 'largo', hair: '#2b1d14', skin: '#d9a77f' },
  { body: 'm', outfit: 'casual', shirt: '#4caf50', pants: '#263238', hair: '#121212', skin: '#8d5a3b', hairStyle: 'rizado' },
  { body: 'm', outfit: 'asesor', shirt: '#e3f2fd', jacket: '#1a237e', pants: '#1a237e', hair: '#9e9e9e', skin: '#c68e6a' },
  { body: 'f', outfit: 'casual', shirt: '#e91e63', pants: '#0d47a1', hairStyle: 'recogido', hair: '#4a3222', skin: '#a86f4c' },
];

/** Pasajero de pie o sentado dentro del vagón. */
function Passenger({ p, yaw, look, action }: { p: V3; yaw: number; look: HumanLook; action: 'none' | 'interact' | 'talk' }) {
  const h = useRef<HumanHandle>(null);
  useEffect(() => { h.current?.setAction(action); }, [action]);
  return <group position={p} rotation={[0, yaw, 0]}><Human ref={h} look={look} seed={p[2]} /></group>;
}

/** Cerros orientales al fondo (paralaje lento). */
function Hills() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1600, 260, 160, 20);
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const h = (Math.sin(x * 0.006) * 0.5 + 0.5) * 120 + Math.sin(x * 0.021 + 1) * 30 + Math.sin(x * 0.05) * 10;
      pos.setY(i, ((y + 130) / 260) * (h + 40) - 20);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={geo} position={[380, GROUND, 0]} rotation={[0, -Math.PI / 2, 0]}><meshStandardMaterial color="#4f6b45" roughness={0.95} side={THREE.DoubleSide} /></mesh>;
}

export function RideView() {
  const ride = useGame((s) => s.metroRide)!;
  const goScene = useGame((s) => s.goScene);
  const { camera } = useThree();
  const scenery = useRef<THREE.Group>(null!);
  const hills = useRef<THREE.Group>(null!);
  const dest = STATION_BY_ID[ride.to];
  // parada intermedia: la estación que queda entre origen y destino, o una estación de paso
  const stop = useMemo(() => {
    const ia = METRO_STATIONS.findIndex((s) => s.id === ride.from), ib = METRO_STATIONS.findIndex((s) => s.id === ride.to);
    return Math.abs(ia - ib) === 2 ? METRO_STATIONS[(ia + ib) / 2].name : 'Parque Central';
  }, [ride.from, ride.to]);
  const stopZ = useMemo(() => distanceAt(36, true), []);
  const start = useRef(performance.now());
  const s = useRef(0);
  const last = useRef(performance.now());
  const yaw = useRef(-Math.PI / 2);
  const camX = useRef(-0.45);
  const [kc, setKc] = useState(0);
  const said = useRef<Record<string, boolean>>({});

  useEffect(() => {
    world.cutscene = true;
    start.current = performance.now(); last.current = start.current;
    rideState.t = 0; rideState.next = dest.name; rideState.stopName = stop; rideState.stopped = false;
    useGame.getState().showBanner('PRÓXIMA ESTACIÓN', stop, 'info');
    sfx('door');
    return () => { world.cutscene = false; rideState.t = 0; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame(() => {
    const now = performance.now();
    const dt = Math.min(0.5, (now - last.current) / 1000);
    last.current = now;
    const t = (now - start.current) / 1000;
    rideState.t = t;
    const v = speedAt(t, true);
    rideState.stopped = v < 0.05 && t > 30 && t < 40;
    s.current += v * dt;
    scenery.current.position.z = -s.current;
    hills.current.position.z = -s.current * 0.04;
    const k = Math.round(s.current / CHUNK);
    if (k !== kc) setKc(k);
    // mirar alrededor arrastrando (o Q/R) — por defecto, hacia la ventana
    yaw.current -= input.lookDX * 0.005; input.lookDX = 0; input.lookDY = 0;
    if (input.keys.has('q')) yaw.current += dt * 1.5;
    if (input.keys.has('r')) yaw.current -= dt * 1.5;
    const sway = Math.sin(t * 6) * 0.006 * (v / VMAX);
    const side = Math.sin(yaw.current) < 0 ? -1 : 1; // acercarse a la ventana hacia la que se mira
    camX.current += (side * 0.45 - camX.current) * Math.min(1, dt * 3);
    camera.position.set(RIDE_X + camX.current, 1.6 + sway, -0.4);
    camera.lookAt(RIDE_X + camX.current + Math.sin(yaw.current) * 3, 0.55, -0.4 + Math.cos(yaw.current) * 3);
    const msg = (key: string, at: number, f: () => void) => { if (t > at && !said.current[key]) { said.current[key] = true; f(); } };
    msg('a', 22, () => useGame.getState().showHelp(`Próxima estación: ${stop}. Arrastra el mouse (o usa Q/R) para mirar por las ventanas.`));
    msg('b', 33, () => { sfx('door'); useGame.getState().showBanner('ESTACIÓN', stop, 'info'); });
    msg('c', 40, () => useGame.getState().showHelp(`Próxima estación: ${dest.name}. Sujétate de las barras mientras el tren arranca.`));
    msg('d', 52, () => useGame.getState().showHelp(`Llegando a ${dest.name}. Deja salir antes de entrar y no olvides tus pertenencias.`));
    if (t >= RIDE_SECONDS && !said.current.end) {
      said.current.end = true;
      useGame.setState({ metroRide: null, metroStation: ride.to, metroArrival: true });
      void goScene('metro', { x: 2.8, z: 4.25, yaw: -Math.PI / 2 });
    }
  });

  return (
    <group>
      {/* interior del vagón */}
      <group position={[RIDE_X, 0, 0]}>
        <B p={[0, -0.05, 0]} s={[2.8, 0.1, 17]} m={MAT.std('#5f6b73', 0.8)} />
        <B p={[0, 2.45, 0]} s={[2.8, 0.1, 17]} m={MAT.std('#f1f1ef', 0.6)} />
        {[-1.4, 1.4].map((x) => <group key={x}>
          <B p={[x, 0.33, 0]} s={[0.06, 0.66, 17]} m={MAT.std('#e9ecef', 0.6)} />
          <B p={[x, 2.25, 0]} s={[0.06, 0.35, 17]} m={MAT.std('#e9ecef', 0.6)} />
          {[-6.5, -3.2, 0, 3.2, 6.5].map((z) => <B key={z} p={[x, 1.37, z]} s={[0.07, 1.41, 0.14]} m={MAT.std('#e9ecef', 0.6)} />)}
          <B p={[x * 0.82, 0.48, 0]} s={[0.45, 0.08, 14]} m={MAT.std('#c62828', 0.5)} />
          <B p={[x * 0.93, 0.62, 0]} s={[0.1, 0.24, 14]} m={MAT.std('#b71c1c', 0.5)} />
        </group>)}
        {[-4.5, -1.5, 1.5, 4.5].map((z) => <mesh key={z} geometry={GEO.cyl} material={MAT.std('#cfd3d6', 0.3, 0.8)} position={[0, 1.2, z]} scale={[0.04, 2.4, 0.04]} />)}
        <B p={[0, 2.38, 0]} s={[0.3, 0.02, 15]} m={MAT.emissive('#fff6e0', 1.1)} />
        <B p={[0, 2.38, 0]} s={[1.6, 0.02, 0.04]} m={MAT.std('#cfd3d6', 0.3, 0.8)} />
        <Label text={`LÍNEA 1 · PRÓXIMA: ${rideState.stopped || rideState.t > 39 ? dest.name.toUpperCase() : stop.toUpperCase()}`} p={[0, 2.15, 8.3]} r={[0, Math.PI, 0]} w={2.5} h={0.24} bg="#0b0f14" fg="#7CFC9A" />
        <Label text="ASIENTOS PREFERENCIALES" p={[1.36, 2.0, -6]} r={[0, -Math.PI / 2, 0]} w={1.6} h={0.2} bg="#1565c0" fg="#fff" />
        <Passenger p={[-0.9, 0, 2.6]} yaw={Math.PI / 2} look={PASSENGERS[0]} action="none" />
        <Passenger p={[0.25, 0, 4.6]} yaw={Math.PI} look={PASSENGERS[1]} action="interact" />
        <Passenger p={[-0.3, 0, -3.8]} yaw={0} look={PASSENGERS[2]} action="interact" />
        <Passenger p={[0.9, 0, -5.5]} yaw={-Math.PI / 2} look={PASSENGERS[3]} action="talk" />
        <pointLight position={[0, 2.1, 0]} intensity={5} distance={10} color="#fff1dc" />
      </group>
      {/* ciudad exterior que pasa por las ventanas */}
      <group position={[RIDE_X, 0, 0]}>
        <group ref={scenery}>
          {[-1, 0, 1, 2].map((o) => <Chunk key={kc + o} k={kc + o} />)}
          <MidStation z={stopZ} name={stop} />
          <B p={[0, -1.3, 0]} s={[9.6, 0.9, 100000]} m={pbr('concrete', [2, 2000], { tint: '#cfcac1' })} />
        </group>
        <group ref={hills}><Hills /></group>
      </group>
    </group>
  );
}
