// Elementos de conducción en la ciudad: escuela de conducción, oficina de seguros, semáforos, PARE y señales.
import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Label, GEO } from './kit';
import { Npc, useInteractable, Marker } from './common';
import { MAT } from './furniture';
import { pbr } from './textures';
import { RoadSign } from './Highway';
import { useGame } from '../game/store';
import { INTERSECTIONS, signalState, CITY_EXIT } from '../game/driving';
import { sfx } from '../game/audio';
import { shopDoor, type ShopUnit } from './cityLife';
import { INSURER_BY_ID } from '../game/content/insurers';

export const OFFICE_RECT = { x0: 17, x1: 25, z0: 41, z1: 47 };
export const OFFICE_DOOR: [number, number] = [21, 40.2];
export const INSTRUCTOR: [number, number] = [16.6, 37.2];

export function instructorTalk() {
  const st = useGame.getState();
  const d = st.drive;
  const name = 'Carlos Medina', role = 'Instructor de conducción';
  const start = () => {
    useGame.getState().setDrive({ lesson: 'active', infractions: [], retenOk: false, score: undefined });
    useGame.getState().setLessonStep('documentos');
    useGame.getState().showBanner('ESCUELA DE CONDUCCIÓN', 'Conducción segura en ciudad y carretera', 'start');
    setTimeout(() => useGame.getState().openPanel('docs'), 600);
  };
  if (d.lesson === 'active') {
    if (d.step === 'documentos') { st.openPanel('docs'); return; }
    st.say({ speaker: name, role, lines: [`Vamos bien. Siguiente paso: ${st.objective?.text ?? ''}`] });
    return;
  }
  st.say({
    speaker: name, role,
    lines: d.lesson === 'done'
      ? [`Tu último resultado fue ${d.score}/100. ¿Quieres repetir la lección?`]
      : [
        'Hola, soy Carlos Medina, instructor de la escuela de conducción.',
        'Hoy vas a conducir en la ciudad y en carretera. Antes de arrancar siempre revisamos documentos y el vehículo.',
        'Reglas de oro: cinturón siempre, respeta los límites de velocidad, detente en rojo y en PARE, usa direccionales, cede el paso al peatón, nada de celular y cero alcohol.',
        'Te indicaré cada paso y, si cometes un error, te explicaré por qué. Controles: W/S acelerar y frenar, A/D dirección, Espacio freno, B cinturón, L luces, Z/C direccionales, F bajar.',
      ],
    choices: d.lesson === 'done' ? [
      { text: 'Repetir la lección', action: () => { useGame.setState({ dialog: null }); start(); } },
      { text: 'Ver mi informe', action: () => useGame.setState({ dialog: null, panel: 'driveReport' }) },
      { text: 'Ahora no', action: () => useGame.setState({ dialog: null }) },
    ] : undefined,
    onDone: d.lesson === 'done' ? undefined : start,
  });
}

export function CityDrive() {
  const goScene = useGame((s) => s.goScene);
  const lesson = useGame((s) => s.drive.lesson);
  useInteractable({ id: 'door-aseguradora', x: OFFICE_DOOR[0], z: OFFICE_DOOR[1], r: 2.6, label: 'Entrar a Ceiba Seguros (SOAT)', kind: 'door', mapColor: '#1e5aa8', action: () => { sfx('door'); useGame.setState({ insurerId: 'ceiba', officeReturn: { x: OFFICE_DOOR[0], z: OFFICE_DOOR[1] - 2, yaw: Math.PI } }); void goScene('aseguradora'); } }, []);
  return (
    <>
      <OfficeBuilding />
      <Npc id="npc-instructor" x={INSTRUCTOR[0]} z={INSTRUCTOR[1]} face={Math.PI} name="Carlos Medina" role="Instructor de conducción" shirt="#ef6c00" onTalk={instructorTalk}
        marker={lesson === 'active' ? { symbol: '★', color: '#008330' } : { symbol: '!', color: '#ef6c00' }}
        look={{ body: 'm', outfit: 'casual', shirt: '#ef6c00', pants: '#263238', hair: '#2b1d14', skin: '#c68e6a', badge: true }} />
      <SignalHeads />
      <StopSigns />
      <Npc id="npc-soat-pirata" x={9.5} z={37.8} face={Math.PI} name="Vendedor callejero" role="Ofrece “SOAT barato”" shirt="#795548"
        look={{ body: 'm', outfit: 'casual', shirt: '#795548', pants: '#37474f', hair: '#121212', skin: '#a86f4c', hairStyle: 'rapado' }}
        onTalk={soatPirata} />
      <RoadSign x={25} z={36.4} yaw={-Math.PI / 2} kind="limit" text="50" />
      <RoadSign x={-26} z={-40} yaw={Math.PI} kind="warn" text={'ZONA\nESCOLAR\n30'} />
      <RoadSign x={-34} z={40} yaw={0} kind="warn" text={'ZONA\nESCOLAR\n30'} />
      <RoadSign x={-20} z={34.4} yaw={-Math.PI / 2} kind="limit" text="30" />
      <RoadSign x={-20} z={-34.4} yaw={Math.PI / 2} kind="limit" text="30" />
      <RoadSign x={CITY_EXIT[0] - 3.8} z={CITY_EXIT[1] - 8} yaw={Math.PI} kind="info" text={'SALIDA A\nCARRETERA'} size={1.8} />
      <Marker x={CITY_EXIT[0]} z={CITY_EXIT[1]} y={4} symbol="⇣" color="#0b6b3a" range={40} />
    </>
  );
}

function OfficeBuilding() {
  const { x0, x1, z0, z1 } = OFFICE_RECT;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  return (
    <group position={[cx, 0.16, cz]}>
      <mesh geometry={GEO.box} material={pbr('plaster', [2, 1], { tint: '#eef2f6' })} position={[0, 2.4, 0]} scale={[w, 4.8, d]} castShadow receiveShadow />
      <mesh geometry={GEO.box} material={MAT.std('#1e5aa8', 0.5)} position={[0, 4.9, 0]} scale={[w + 0.3, 0.25, d + 0.3]} />
      <mesh geometry={GEO.box} material={MAT.std('#5f7f94', 0.06, 0.75)} position={[0, 1.6, -d / 2 - 0.02]} scale={[w - 1.4, 2.6, 0.06]} />
      <mesh geometry={GEO.box} material={MAT.std('#1e5aa8', 0.4)} position={[0, 3.5, -d / 2 - 0.08]} scale={[w - 0.6, 0.9, 0.12]} />
      <Label text="CEIBA SEGUROS · SOAT" p={[0, 3.5, -d / 2 - 0.15]} r={[0, Math.PI, 0]} w={w - 1} h={0.75} bg="#1e5aa8" fg="#ffffff" />
      <mesh geometry={GEO.box} material={MAT.std('#ece9e2', 0.5)} position={[0, 2.85, -d / 2 - 1]} scale={[3.6, 0.15, 2]} castShadow />
    </group>
  );
}

/** Cabezas de semáforo por eje en las intersecciones semaforizadas. */
function SignalHeads() {
  const mats = useMemo(() => {
    const mk = (c: string) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.05 });
    return { x: ['#e53935', '#f9a825', '#2ecc71'].map(mk), z: ['#e53935', '#f9a825', '#2ecc71'].map(mk) };
  }, []);
  useFrame(() => {
    const t = performance.now() / 1000;
    (['x', 'z'] as const).forEach((ax) => {
      const s = signalState(ax, t);
      mats[ax][0].emissiveIntensity = s === 'rojo' ? 3 : 0.05;
      mats[ax][1].emissiveIntensity = s === 'amarillo' ? 3 : 0.05;
      mats[ax][2].emissiveIntensity = s === 'verde' ? 3 : 0.05;
    });
  });
  const heads = useMemo(() => {
    const out: { x: number; z: number; yaw: number; axis: 'x' | 'z' }[] = [];
    INTERSECTIONS.filter((i) => i.kind === 'semaforo').forEach((i) => {
      // cada cabeza mira a los vehículos que se aproximan por su derecha
      out.push({ x: i.x - 6, z: i.z + 6, yaw: -Math.PI / 2, axis: 'x' }); // hacia el este
      out.push({ x: i.x + 6, z: i.z - 6, yaw: Math.PI / 2, axis: 'x' }); // hacia el oeste
      out.push({ x: i.x - 6, z: i.z - 6, yaw: Math.PI, axis: 'z' }); // hacia el sur
      out.push({ x: i.x + 6, z: i.z + 6, yaw: 0, axis: 'z' }); // hacia el norte
    });
    return out;
  }, []);
  return (
    <group userData={{ noBatch: true }}>
      {heads.map((h, k) => (
        <group key={k} position={[h.x, 0, h.z]} rotation={[0, h.yaw, 0]}>
          <mesh geometry={GEO.cyl} material={MAT.std('#3a3f45', 0.4, 0.6)} position={[0, 1.7, 0]} scale={[0.12, 3.4, 0.12]} castShadow />
          <mesh geometry={GEO.box} material={MAT.std('#1d1f22', 0.5)} position={[0, 3.7, 0]} scale={[0.42, 1.2, 0.32]} castShadow />
          {mats[h.axis].map((m, i) => <mesh key={i} geometry={GEO.sphere} material={m} position={[0, 4.1 - i * 0.38, 0.17]} scale={[0.26, 0.26, 0.12]} />)}
        </group>
      ))}
    </group>
  );
}

/** Señales de PARE y líneas de pare en las intersecciones de cuatro vías. */
function StopSigns() {
  const items = useMemo(() => {
    const signs: { x: number; z: number; yaw: number }[] = [], lines: { x: number; z: number; sx: number; sz: number }[] = [];
    INTERSECTIONS.filter((i) => i.kind === 'pare').forEach((i) => {
      signs.push({ x: i.x - 6.5, z: i.z + 6.2, yaw: -Math.PI / 2 }); lines.push({ x: i.x - 5.6, z: i.z + 2.5, sx: 0.4, sz: 5 });
      signs.push({ x: i.x + 6.5, z: i.z - 6.2, yaw: Math.PI / 2 }); lines.push({ x: i.x + 5.6, z: i.z - 2.5, sx: 0.4, sz: 5 });
      signs.push({ x: i.x - 6.2, z: i.z - 6.5, yaw: Math.PI }); lines.push({ x: i.x - 2.5, z: i.z - 5.6, sx: 5, sz: 0.4 });
      signs.push({ x: i.x + 6.2, z: i.z + 6.5, yaw: 0 }); lines.push({ x: i.x + 2.5, z: i.z + 5.6, sx: 5, sz: 0.4 });
    });
    return { signs, lines };
  }, []);
  return (
    <>
      {items.signs.map((s, k) => <StopSign key={k} {...s} />)}
      {items.lines.map((l, k) => <mesh key={k} geometry={GEO.box} material={MAT.std('#f4f4ee', 0.6)} position={[l.x, 0.013, l.z]} scale={[l.sx, 0.01, l.sz]} />)}
      {INTERSECTIONS.filter((i) => i.kind === 'pare').map((i, k) => (
        <group key={'t' + k}>
          <Label text="PARE" p={[i.x - 8, 0.02, i.z + 2.5]} r={[-Math.PI / 2, 0, -Math.PI / 2]} w={2.6} h={1} bg="#4a4f55" fg="#f4f4ee" />
          <Label text="PARE" p={[i.x + 8, 0.02, i.z - 2.5]} r={[-Math.PI / 2, 0, Math.PI / 2]} w={2.6} h={1} bg="#4a4f55" fg="#f4f4ee" />
          <Label text="PARE" p={[i.x - 2.5, 0.02, i.z - 8]} r={[-Math.PI / 2, 0, Math.PI]} w={2.6} h={1} bg="#4a4f55" fg="#f4f4ee" />
          <Label text="PARE" p={[i.x + 2.5, 0.02, i.z + 8]} r={[-Math.PI / 2, 0, 0]} w={2.6} h={1} bg="#4a4f55" fg="#f4f4ee" />
        </group>
      ))}
    </>
  );
}

const stopTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.translate(128, 128);
  const oct = (r: number) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
  g.fillStyle = '#ffffff'; oct(124); g.fill();
  g.fillStyle = '#c62828'; oct(112); g.fill();
  g.fillStyle = '#ffffff'; g.font = '800 78px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PARE', 0, 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();

function StopSign({ x, z, yaw }: { x: number; z: number; yaw: number }) {
  return (
    <group position={[x, 0.16, z]} rotation={[0, yaw, 0]}>
      <mesh geometry={GEO.cyl} material={MAT.std('#9aa0a6', 0.4, 0.7)} position={[0, 1.2, -0.04]} scale={[0.07, 2.4, 0.07]} castShadow />
      <mesh position={[0, 2.25, 0]}><planeGeometry args={[0.9, 0.9]} /><meshStandardMaterial map={stopTex} transparent roughness={0.5} /></mesh>
    </group>
  );
}

/** Puertas de las oficinas de las aseguradoras ficticias ubicadas en los locales comerciales. */
export function InsurerDoors({ units }: { units: ShopUnit[] }) {
  return <>{units.filter((u) => u.insurer).map((u) => <InsurerDoor key={u.insurer} u={u} />)}</>;
}
function InsurerDoor({ u }: { u: ShopUnit }) {
  const goScene = useGame((s) => s.goScene);
  const ins = INSURER_BY_ID[u.insurer!];
  const door = shopDoor(u);
  useInteractable({
    id: 'door-ins-' + ins.id, x: door.x, z: door.z, r: 2.4, label: `Entrar a ${ins.name}`, kind: 'door', mapColor: ins.color,
    action: () => { sfx('door'); useGame.setState({ insurerId: ins.id, officeReturn: { x: door.x + Math.sin(u.yaw) * 1.2, z: door.z + Math.cos(u.yaw) * 1.2, yaw: u.yaw } }); void goScene('aseguradora'); },
  }, []);
  return null;
}

/** Vendedor de SOAT falso: enseña a comprar solo en canales autorizados y verificar en el RUNT. */
function soatPirata() {
  const st = useGame.getState();
  st.say({
    speaker: 'Vendedor callejero', role: 'Ofrece “SOAT barato”',
    lines: ['Pssst… ¿necesita SOAT? Se lo vendo a mitad de precio, sin filas ni papeles. Se lo entrego impreso ya mismo.'],
    choices: [
      { text: 'Comprar el “SOAT barato”', action: () => {
        useGame.setState({ dialog: null });
        useGame.getState().setDrive({ soat: true, soatFake: true });
        useGame.getState().toast('Compraste un documento a un vendedor informal…', 'warn');
        useGame.getState().showHelp('¿Seguro que es válido? El SOAT solo se compra en aseguradoras y canales autorizados, y siempre se verifica en el RUNT con la placa.');
      } },
      { text: 'No, gracias: lo compro en una aseguradora y lo verifico en el RUNT', action: () => {
        useGame.setState({ dialog: null });
        useGame.getState().say({ speaker: 'Explorador', role: 'Tú', lines: [
          'Un SOAT falso no tiene cobertura: si hay un accidente, la víctima la atiende la ADRES y luego le cobran todo al propietario.',
          'Además es conducir sin SOAT (multa e inmovilización) y usar un documento falso puede ser un delito. La tarifa del SOAT es regulada: si es “muy barato”, desconfía.',
        ] });
      } },
    ],
  });
}
