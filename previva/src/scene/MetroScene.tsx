// Estación elevada del metro (Línea 1): andén, llegada del tren, abordaje y viaje entre estaciones.
// El andén está a la altura del viaducto: la ciudad se ve abajo.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GEO, Label } from './kit';
import { MAT } from './furniture';
import { pbr } from './textures';
import { Lights, Npc, useInteractable, ClickGround, RouteMarker } from './common';
import { OutdoorEnvironment } from './environment';
import { GlassTower } from './cityLife';
import { Human, type HumanHandle, type HumanLook } from './Human';
import { setColliders, world } from '../game/world';
import { useGame } from '../game/store';
import { sfx } from '../game/audio';
import { METRO_STATIONS, STATION_BY_ID, stationStreetSpawn } from '../game/metro';
import { RideView } from './MetroRide';

type V3 = [number, number, number];
const BOX = GEO.box;
const B = ({ p, s, m, shadow = true }: { p: V3; s: V3; m: THREE.Material; shadow?: boolean }) => <mesh geometry={BOX} material={m} position={p} scale={s} castShadow={shadow} receiveShadow />;

const TRACK_X = 6.3, EDGE_X = 4.55, YELLOW_X = 3.85, GROUND_Y = -11.5;
const CAR_L = 17, CARS = 3;
const TRAIN_HALF = (CAR_L * CARS) / 2;
const DOOR_Z: number[] = [];
for (let i = 0; i < CARS; i++) for (const dz of [-CAR_L / 4, CAR_L / 4]) DOOR_Z.push(TRAIN_HALF - CAR_L / 2 - i * CAR_L + dz);

type Phase = 'espera' | 'llegando' | 'abierto' | 'cerrando' | 'saliendo';
/** Estado compartido del andén (lo leen la pantalla informativa y el tren). */
export const metroPlatform = { phase: 'espera' as Phase, t: 8, trainZ: 160, open: 0, v: 0 };

const mats = {
  body: new THREE.MeshPhysicalMaterial({ color: '#f4f6f7', roughness: 0.3, metalness: 0.3, clearcoat: 0.8 }),
  red: new THREE.MeshStandardMaterial({ color: '#c62828', roughness: 0.4 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#1b2630', roughness: 0.05, metalness: 0.4, clearcoat: 1, transparent: true, opacity: 0.75 }),
  door: new THREE.MeshStandardMaterial({ color: '#d7dbde', roughness: 0.35, metalness: 0.4 }),
  inside: new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#fff1cf', emissiveIntensity: 0.9 }),
  dark: new THREE.MeshStandardMaterial({ color: '#2a2d31', roughness: 0.7 }),
};

/** Tren de 3 vagones con puertas corredizas del lado del andén (-x). */
function PlatformTrain() {
  const g = useRef<THREE.Group>(null!);
  const doors = useRef<THREE.Group[]>([]);
  useFrame(() => {
    const m = metroPlatform;
    g.current.position.set(TRACK_X, -0.42, m.trainZ);
    doors.current.forEach((d, i) => { if (d) d.position.z = (i % 2 ? 1 : -1) * (0.38 + m.open * 0.62); });
  });
  return (
    <group ref={g} name="metro-train-platform">
      {Array.from({ length: CARS }, (_, i) => {
        const cz = TRAIN_HALF - CAR_L / 2 - i * CAR_L;
        return (
          <group key={i} position={[0, 0, cz]}>
            <B p={[0, 2.0, 0]} s={[2.9, 3.2, CAR_L - 0.6]} m={mats.body} />
            <B p={[0, 2.55, 0]} s={[2.92, 0.95, CAR_L - 2]} m={mats.glass} shadow={false} />
            <B p={[0, 0.85, 0]} s={[2.93, 0.32, CAR_L - 0.6]} m={mats.red} />
            <B p={[0, 0.3, 0]} s={[2.4, 0.5, CAR_L - 3]} m={mats.dark} />
            {i === 0 && <><B p={[0, 2.6, CAR_L / 2 - 0.25]} s={[2.5, 1.3, 0.1]} m={mats.glass} /><B p={[0, 1.25, CAR_L / 2 - 0.28]} s={[2.6, 0.9, 0.06]} m={mats.red} /></>}
            {i === CARS - 1 && <B p={[0, 2.6, -CAR_L / 2 + 0.25]} s={[2.5, 1.3, 0.1]} m={mats.glass} />}
            {[-CAR_L / 4, CAR_L / 4].map((dz) => (
              <group key={dz} position={[-1.47, 0, dz]}>
                <B p={[-0.01, 1.85, 0]} s={[0.02, 2.1, 1.5]} m={mats.inside} shadow={false} />
                {[0, 1].map((k) => (
                  <group key={k} ref={(r) => { if (r) doors.current[i * 4 + (dz > 0 ? 2 : 0) + k] = r; }}>
                    <B p={[-0.04, 1.85, 0]} s={[0.05, 2.1, 0.74]} m={mats.door} shadow={false} />
                    <B p={[-0.07, 2.25, 0]} s={[0.02, 0.7, 0.5]} m={mats.glass} shadow={false} />
                  </group>
                ))}
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
}

const WAITING: { x: number; z: number; yaw: number; look: HumanLook }[] = [
  { x: 1.2, z: -12, yaw: Math.PI / 2, look: { body: 'f', outfit: 'asesor', shirt: '#ffffff', jacket: '#37474f', pants: '#212121', hairStyle: 'largo', hair: '#2b1d14', skin: '#d9a77f' } },
  { x: 0.4, z: -4, yaw: Math.PI / 2, look: { body: 'm', outfit: 'casual', shirt: '#4caf50', pants: '#263238', hair: '#121212', skin: '#8d5a3b', hairStyle: 'rizado' } },
  { x: 1.6, z: 7, yaw: Math.PI / 2, look: { body: 'm', outfit: 'asesor', shirt: '#e3f2fd', jacket: '#1a237e', pants: '#1a237e', hair: '#9e9e9e', skin: '#c68e6a' } },
  { x: -1.2, z: 14, yaw: Math.PI / 2, look: { body: 'f', outfit: 'casual', shirt: '#e91e63', pants: '#0d47a1', hairStyle: 'recogido', hair: '#4a3222', skin: '#a86f4c' } },
  { x: 0.8, z: 20, yaw: 1.2, look: { body: 'm', outfit: 'casual', shirt: '#ff9800', pants: '#37474f', hair: '#4e342e', skin: '#e0b08a', beard: true } },
];
function Waiting({ w }: { w: (typeof WAITING)[number] }) {
  const r = useRef<HumanHandle>(null);
  return <group position={[w.x, 0, w.z]} rotation={[0, w.yaw, 0]} userData={{ noBatch: true }}><Human ref={r} look={w.look} seed={w.z} /></group>;
}

/** Pantalla con el tiempo de llegada del próximo tren. */
function ArrivalScreen({ p, rot }: { p: V3; rot: number }) {
  const { tex, cv } = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, cv };
  }, []);
  const station = STATION_BY_ID[useGame((s) => s.metroStation)] ?? METRO_STATIONS[1];
  const last = useRef('');
  useFrame(() => {
    const m = metroPlatform;
    const txt = m.phase === 'espera' ? `Próximo tren: ${Math.max(0, Math.ceil(m.t))} s` : m.phase === 'llegando' ? 'Tren llegando · detrás de la línea amarilla' : m.phase === 'abierto' ? 'Tren en andén · deje salir antes de entrar' : 'Tren saliendo';
    if (txt === last.current) return;
    last.current = txt;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#0b0f14'; g.fillRect(0, 0, 512, 192);
    g.fillStyle = '#c62828'; g.fillRect(0, 0, 512, 46);
    g.fillStyle = '#fff'; g.font = '700 26px system-ui'; g.fillText(`LÍNEA 1 · ${station.name.toUpperCase()}`, 16, 32, 480);
    g.fillStyle = m.phase === 'llegando' ? '#ffd54f' : '#7CFC9A'; g.font = '700 30px system-ui'; g.fillText(txt, 16, 110, 480);
    g.fillStyle = '#b0bec5'; g.font = '500 22px system-ui'; g.fillText('Ceda la silla preferencial · Sujétese de las barras', 16, 160, 480);
    tex.needsUpdate = true;
  });
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <B p={[0, 0, -0.04]} s={[2.1, 0.85, 0.06]} m={MAT.std('#1d1f22', 0.5)} />
      <mesh position={[0, 0, 0]}><planeGeometry args={[2, 0.75]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
}

/** Ciudad vista desde el viaducto (abajo). */
function CityBelow() {
  const towers = useMemo(() => {
    const out: { x: number; z: number; w: number; d: number; h: number; seed: number }[] = [];
    let s = 9;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let z = -200; z <= 200; z += 34) for (const side of [-1, 1]) out.push({ x: side > 0 ? 34 + rnd() * 20 : -30 - rnd() * 20, z: z + rnd() * 10, w: 14 + rnd() * 6, d: 14 + rnd() * 6, h: 18 + rnd() * 45, seed: Math.floor(rnd() * 4) });
    return out;
  }, []);
  const concrete = pbr('concrete', [1, 4], { tint: '#d9d6cf' });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]} material={pbr('pavers', [60, 60])} receiveShadow><planeGeometry args={[500, 500]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[9, GROUND_Y + 0.02, 0]} material={pbr('asphalt', [3, 80])} receiveShadow><planeGeometry args={[16, 500]} /></mesh>
      <group position={[0, GROUND_Y, 0]}>{towers.map((t, i) => <GlassTower key={i} t={t} />)}</group>
      {/* viaducto que continúa a ambos lados de la estación */}
      <B p={[9, -1.5, 0]} s={[9.6, 0.9, 500]} m={pbr('concrete', [2, 100], { tint: '#cfcac1' })} />
      {Array.from({ length: 22 }, (_, i) => -230 + i * 22).filter((z) => Math.abs(z) > 36).map((z) => (
        <group key={z} position={[9, 0, z]}>
          <B p={[0, (GROUND_Y - 2) / 2, 0]} s={[1.6, -GROUND_Y - 2, 1.6]} m={concrete} />
          <B p={[0, -2.4, 0]} s={[7.5, 1, 2]} m={concrete} />
        </group>
      ))}
      {[TRACK_X, TRACK_X + 4.4].flatMap((tx) => [-0.72, 0.72].map((r) => <B key={tx + '' + r} p={[tx + r, -0.95, 0]} s={[0.1, 0.12, 500]} m={MAT.std('#8a8f94', 0.3, 0.9)} shadow={false} />))}
    </group>
  );
}

// ---------------- Escena ----------------
export default function MetroScene() {
  const stationId = useGame((s) => s.metroStation);
  const arrival = useGame((s) => s.metroArrival);
  const riding = useGame((s) => !!s.metroRide);
  const goScene = useGame((s) => s.goScene);
  const say = useGame((s) => s.say);
  const station = STATION_BY_ID[stationId] ?? METRO_STATIONS[1];
  const [phase, setPhase] = useState<Phase>(arrival ? 'abierto' : 'espera');
  const warnT = useRef(-99);
  const clock = useRef(0);

  useEffect(() => {
    const m = metroPlatform;
    if (arrival) { m.phase = 'abierto'; m.t = 14; m.trainZ = 0; m.open = 1; m.v = 0; useGame.getState().showHelp(`Llegaste a la estación ${station.name}. Sal por las escaleras (marcadas con ⇩) para volver a la calle.`); }
    else { m.phase = 'espera'; m.t = 8; m.trainZ = 160; m.open = 0; m.v = 0; useGame.getState().showHelp('Espera el tren detrás de la línea amarilla. Cuando abra las puertas, acércate y presiona E para abordar.'); }
    setPhase(m.phase);
    setColliders([
      { x0: -5, x1: -4.1, z0: -33, z1: 33 }, { x0: EDGE_X, x1: EDGE_X + 0.4, z0: -33, z1: 33 },
      { x0: -5, x1: 5, z0: -33.5, z1: -32.6 }, { x0: -5, x1: 5, z0: 32.6, z1: 33.5 },
      { x0: -4.1, x1: -2.6, z0: -6.8, z1: -5.2 }, { x0: -4.1, x1: -2.6, z0: 9.2, z1: 10.8 }, // bancas
    ]);
    world.bounds = { x0: -4.1, x1: EDGE_X, z0: -32.6, z1: 32.6 };
    world.groundY = () => 0;
    world.occluders = [];
    useGame.setState({ metroArrival: false });
    return () => { setColliders([]); };
  }, [stationId]); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    clock.current += dt;
    const m = metroPlatform;
    const st = useGame.getState();
    const paused = st.panel === 'metroDest' || !!st.metroRide;
    const prev = m.phase;
    if (m.phase === 'espera') { m.t -= dt; if (m.t <= 0) { m.phase = 'llegando'; m.trainZ = 150; m.v = 16; sfx('tick'); } }
    else if (m.phase === 'llegando') {
      m.v = Math.max(0.8, Math.min(16, Math.sqrt(2 * 1.6 * Math.max(0, m.trainZ))));
      m.trainZ -= m.v * dt;
      if (m.trainZ <= 0.05) { m.trainZ = 0; m.phase = 'abierto'; m.t = 22; sfx('door'); }
    } else if (m.phase === 'abierto') {
      m.open = Math.min(1, m.open + dt / 1.2);
      if (!paused) m.t -= dt;
      if (m.t <= 0) { m.phase = 'cerrando'; m.t = 1.5; }
    } else if (m.phase === 'cerrando') {
      m.open = Math.max(0, m.open - dt / 1.2); m.t -= dt;
      if (m.t <= 0) { m.phase = 'saliendo'; m.v = 0; }
    } else if (m.phase === 'saliendo') {
      m.v = Math.min(16, m.v + 1.4 * dt); m.trainZ -= m.v * dt;
      if (m.trainZ < -170) { m.phase = 'espera'; m.t = 16; m.trainZ = 160; }
    }
    if (m.phase !== prev) setPhase(m.phase);
    // seguridad: nadie debe pasar la línea amarilla con el tren en movimiento
    if ((m.phase === 'llegando' || m.phase === 'saliendo') && world.player.x > YELLOW_X && clock.current - warnT.current > 8) {
      warnT.current = clock.current;
      sfx('error');
      st.showHelp('⚠ ¡Detrás de la línea amarilla! Con el tren en movimiento, acercarse al borde del andén puede causar una caída o un golpe grave.');
    }
  });

  useInteractable(phase === 'abierto' && !riding ? {
    id: 'metro-board', x: EDGE_X - 0.6, z: world.player.z, r: 2.6, label: 'Abordar el tren (elegir destino)', kind: 'station', mapColor: '#c62828',
    action: () => useGame.getState().openPanel('metroDest'),
  } : null, [phase, riding]);
  useInteractable({ id: 'metro-exit', x: -2.4, z: -29.5, r: 2.4, label: 'Bajar a la calle (salida)', kind: 'exit', mapColor: '#90caf9', action: () => { sfx('door'); void goScene('city', stationStreetSpawn(station.id)); } }, [station.id]);

  // el punto de abordaje sigue al jugador a lo largo del andén (cualquier puerta)
  useFrame(() => { const it = world.interactables.get('metro-board'); if (it) it.z = Math.max(-24, Math.min(24, world.player.z)); });

  const floor = pbr('porcelain', [5, 40], { tint: '#d6d3cc' });
  return (
    <>
      <OutdoorEnvironment />
      <Lights />
      <CityBelow />
      {/* andén */}
      <B p={[0.25, -0.3, 0]} s={[9.6, 0.6, 66]} m={floor} />
      <B p={[YELLOW_X + 0.15, 0.005, 0]} s={[0.3, 0.012, 66]} m={MAT.std('#f9c400', 0.6)} shadow={false} />
      <B p={[EDGE_X - 0.05, 0.004, 0]} s={[0.1, 0.012, 66]} m={MAT.std('#f4f4ee', 0.6)} shadow={false} />
      <B p={[9, -1.2, 0]} s={[9.6, 0.4, 66]} m={pbr('concrete', [2, 20], { tint: '#bdb8ae' })} />
      {/* cubierta, columnas y fachada de vidrio */}
      <B p={[4.5, 4.9, 0]} s={[19, 0.3, 68]} m={MAT.std('#f4f4f2', 0.5)} />
      {[-30, -18, -6, 6, 18, 30].map((z) => <B key={z} p={[-3.9, 2.45, z]} s={[0.3, 4.9, 0.3]} m={MAT.blackMetal()} />)}
      <B p={[-4.3, 1.6, 0]} s={[0.08, 3.2, 66]} m={MAT.glass('#bcd9e2', 0.32)} shadow={false} />
      <B p={[-4.3, 3.6, 0]} s={[0.2, 0.15, 66]} m={MAT.blackMetal()} />
      {/* bancas, señales y pantallas */}
      {[-6, 10].map((z) => <group key={z}><B p={[-3.3, 0.45, z]} s={[0.5, 0.08, 1.6]} m={MAT.std('#8d6e63', 0.6)} /><B p={[-3.3, 0.22, z]} s={[0.4, 0.44, 0.1]} m={MAT.blackMetal()} /></group>)}
      <ArrivalScreen p={[-4.1, 2.6, -10]} rot={Math.PI / 2} />
      <ArrivalScreen p={[-4.1, 2.6, 16]} rot={Math.PI / 2} />
      {[-20, 0, 20].map((z) => <Label key={z} text="ESPERE DETRÁS DE LA LÍNEA AMARILLA" p={[3.2, 0.02, z]} r={[-Math.PI / 2, 0, Math.PI / 2]} w={5} h={0.35} bg="#2a2d31" fg="#f9c400" />)}
      <Label text={`ESTACIÓN ${station.name.toUpperCase()} · LÍNEA 1`} p={[-4.2, 3.95, 0]} r={[0, Math.PI / 2, 0]} w={7} h={0.5} bg="#c62828" fg="#ffffff" />
      {/* escaleras de salida */}
      <group position={[-2.4, 0, -31]}>
        {Array.from({ length: 6 }, (_, i) => <B key={i} p={[0, -0.15 - i * 0.3, -i * 0.35]} s={[2.4, 0.3, 0.35]} m={MAT.std('#bdbab3', 0.7)} />)}
        <Label text="⇩ SALIDA A LA CALLE" p={[0, 2.4, 1.2]} w={2.6} h={0.4} bg="#2e7d32" fg="#ffffff" />
      </group>
      <PlatformTrain />
      {WAITING.map((w, i) => <Waiting key={i} w={w} />)}
      <Npc id="npc-guia-anden" x={-2.6} z={-20} face={Math.PI / 2} name="Camilo Ortiz" role="Guía de cultura ciudadana del metro" shirt="#c62828"
        look={{ body: 'm', outfit: 'trabajo', shirt: '#c62828', pants: '#263238', hair: '#121212', skin: '#a86f4c', badge: true }}
        onTalk={() => say({ speaker: 'Camilo Ortiz', role: 'Guía de cultura ciudadana del metro', lines: [
          `Bienvenido a la estación ${station.name}.`,
          'Espera detrás de la línea amarilla y no corras en el andén.',
          'Deja salir antes de entrar; al abordar, avanza hacia el interior del vagón y sujétate de las barras.',
          'Si ves a alguien en riesgo o un objeto en la vía, avisa al personal de la estación: nunca bajes a los rieles.',
        ] })} />
      <ClickGround w={10} d={66} onPick={(x, z) => (world.route = [[x, z]])} />
      <RouteMarker />
      {riding && <RideView />}
    </>
  );
}
