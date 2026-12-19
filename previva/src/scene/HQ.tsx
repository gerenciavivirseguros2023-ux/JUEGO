import { useFrame } from '@react-three/fiber';
// CENTRO VIVIR SEGUROS — oficina corporativa 3D (escena de referencia del estándar visual).
// Zonas: recepción con VIVA, sala de capacitación (puntos de práctica), sala de reuniones,
// oficina de asesores, biblioteca de seguros y riesgos, mapa interactivo y panel de misiones.
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { StaticBatch } from './batch';
import { Label, GEO } from './kit';
import { Prop, propCollider } from './props';
import { Lights, Marker, Npc, useInteractable, ClickGround, RouteMarker } from './common';
import { ContactShadows } from '@react-three/drei/core/ContactShadows';
import { IndoorEnvironment } from './environment';
import { pbr } from './textures';
import {
  Sofa, Armchair, CoffeeTable, OfficeChair, SideChair, Desk, Plant, FloorLamp, PendantLamp, Bookshelf, InfoScreen,
  SlidingDoor, CityWindow, Rug, GlassWall, WallArt, MeetingTable, MAT, rbox,
} from './furniture';
import { setColliders, world } from '../game/world';
import { useGame, type Panel } from '../game/store';
import { VIVA } from '../game/content/dialogs';
import { PRACTICE_SPOTS } from '../game/content/practice';
import { SECTOR_META } from '../game/content/sectors';
import { BRAND } from '../game/brand';
import { HQ_DOOR } from '../game/cityData';
import { sfx } from '../game/audio';
import type { Rect } from '../game/layout';

const W = 30, D = 22, H = 3.4;

export const HQ_STATIONS: { id: Panel; name: string; x: number; z: number; color: string }[] = [
  { id: 'training', name: 'Sala de entrenamiento', x: -9, z: -8.5, color: '#6a1b9a' },
  { id: 'map', name: 'Mapa de sectores', x: 5, z: -8.5, color: '#1565c0' },
  { id: 'missions', name: 'Panel de misiones', x: 9.5, z: -8.5, color: '#ef6c00' },
  { id: 'risks', name: 'Biblioteca de riesgos', x: 13.5, z: -3, color: '#c62828' },
  { id: 'insurance', name: 'Biblioteca de seguros', x: 13.5, z: 2.5, color: BRAND.green },
  { id: 'performance', name: 'Panel de desempeño', x: 10, z: 8.5, color: '#00838f' },
  { id: 'history', name: 'Historial de visitas', x: 5, z: 8.5, color: '#6d4c41' },
];

export const VIVA_POS: [number, number] = [0, -6.1];
export const VIVA_LOOK = { body: 'f' as const, outfit: 'asesor' as const, shirt: '#ffffff', jacket: '#00602a', pants: '#2b2b30', hair: '#2b1d14', hairStyle: 'recogido' as const, skin: '#c99572', badge: true };
const PRACTICE_POS: Record<string, [number, number]> = { p1: [-11, -3], p2: [-11, 4.5] };

const box = (x0: number, x1: number, z0: number, z1: number): Rect => ({ x0, x1, z0, z1 });

export default function HQ() {
  const contact = useGame(s => s.settings.quality === 'alta');
  const walls = useRef<THREE.Group>(null!);
  const goScene = useGame((s) => s.goScene);
  const profile = useGame((s) => s.profile);
  const say = useGame((s) => s.say);
  const tutorialSeen = useGame((s) => s.tutorialSeen);

  useEffect(() => {
    const cols: Rect[] = [
      box(-W / 2 - 0.3, W / 2 + 0.3, -D / 2 - 0.3, -D / 2 + 0.1),
      box(-W / 2 - 0.3, -1.7, D / 2 - 0.1, D / 2 + 0.3),
      box(1.7, W / 2 + 0.3, D / 2 - 0.1, D / 2 + 0.3),
      box(-W / 2 - 0.3, -W / 2 + 0.1, -D / 2, D / 2),
      box(W / 2 - 0.1, W / 2 + 0.3, -D / 2, D / 2),
      box(-2.7, 2.7, -5.5, -4.4), // mostrador de recepción
      box(-6.12, -5.88, -11, -2), box(-6.12, -5.88, 2.5, 11), // vidrio sala de capacitación / reuniones
      box(-15, -9, 5.88, 6.12), // vidrio sala de reuniones
      box(-12.2, -8.8, 7.9, 9.1), // mesa de reuniones
      box(-5, 5, -11, -10.4), // muro de logo
      box(-5.0, -2.0, 6.75, 7.65), box(-5.65, -4.75, 5.05, 5.95), box(-2.25, -1.35, 5.05, 5.95), box(-4.1, -2.9, 5.2, 5.8), // sala de espera
      box(14.55, 15, -7.2, 6.8), // estanterías
      box(6.1, 7.9, 4.2, 5.0), box(10.6, 12.4, 4.2, 5.0), // escritorios de asesores
      box(3.2, 6.8, -10.2, -9.0), // mesa del mapa
    ];
    HQ_STATIONS.forEach((s) => cols.push(box(s.x - 0.4, s.x + 0.4, s.z - 0.35, s.z + 0.35)));
    PRACTICE_SPOTS.forEach((sp) => sp.props.forEach((p) => { const c = propCollider(p, ...PRACTICE_POS[sp.id]); if (c) cols.push(c); }));
    for (const [x, z] of [[-14.2, -10.2], [14.2, 10.2], [-5.6, 10.2], [5.6, 10.2], [-14.2, 5.2], [2.2, -10.2]] as [number, number][]) cols.push(box(x - 0.3, x + 0.3, z - 0.3, z + 0.3));
    setColliders(cols);
    world.bounds = { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2 + 1 };
    world.occluders = walls.current ? [...walls.current.children] : [];
    return () => { setColliders([]); world.occluders = []; };
  }, []);

  useEffect(() => {
    if (!tutorialSeen) {
      const t = setTimeout(() => {
        useGame.setState({ tutorialSeen: true });
        world.talkTarget = { id: 'viva', x: VIVA_POS[0], z: VIVA_POS[1] };
        world.talkLook = VIVA_LOOK;
        say({ speaker: VIVA.name, role: VIVA.role, lines: VIVA.welcome(profile?.name ?? '') });
      }, 700);
      return () => clearTimeout(t);
    }
  }, [tutorialSeen, profile, say]);

  useInteractable({ id: 'hq-exit', x: 0, z: D / 2 - 0.8, r: 2.2, label: 'Salir a la ciudad', kind: 'exit', mapColor: '#90caf9', action: () => { sfx('door'); void goScene('city', { x: HQ_DOOR[0] + 3.6, z: HQ_DOOR[1] + 2.6, yaw: 0 }); } }, []);

  const vivaTalk = useMemo(() => () => {
    say({
      speaker: VIVA.name, role: VIVA.role, lines: VIVA.again,
      choices: [
        { text: 'Explícame el método de 6 etapas', action: () => say({ speaker: VIVA.name, role: VIVA.role, lines: VIVA.method }) },
        { text: 'Repetir la bienvenida', action: () => say({ speaker: VIVA.name, role: VIVA.role, lines: VIVA.welcome(profile?.name ?? '') }) },
        { text: 'Ver misiones', action: () => useGame.setState({ dialog: null, panel: 'missions' }) },
        { text: 'Gracias, VIVA', action: () => useGame.setState({ dialog: null }) },
      ],
    });
  }, [say, profile]);

  const plaster = pbr('plaster', [6, 1.2]);
  const porcelain = pbr('porcelain', [W / 1.2, D / 1.2]);

  return (
    <StaticBatch>
      <IndoorEnvironment intensity={0.85} background="#18211c" />
      <Lights indoor size={36} />
      <pointLight position={[0, 3, -4]} intensity={18} distance={14} decay={1.6} color="#ffe8c8" />
      <pointLight position={[-10.5, 3, 8.5]} intensity={10} distance={9} decay={1.6} color="#ffe8c8" />
      <pointLight position={[9, 3, 5]} intensity={10} distance={10} decay={1.6} color="#fff4e6" />
      {/* El techo solo se ve desde abajo y nunca bloquea la cámara elevada. */}
      <mesh position={[0,H,0]} rotation={[Math.PI/2,0,0]}>
        <planeGeometry args={[W,D]} />
        <meshBasicMaterial color="#e6e1d8" />
      </mesh>
      {[-11,-5,0,5,11].map(x => <mesh key={x} position={[x,H-.012,0]} rotation={[Math.PI/2,0,0]}
        geometry={GEO.plane} scale={[.085,D-.8,1]} material={MAT.emissive('#fff4df',1.55)} />)}
      {/* pisos */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={porcelain}><planeGeometry args={[W, D]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-10.5, 0.004, -2.5]} receiveShadow material={pbr('carpet', [6, 11], { tint: '#8c97a0' })}><planeGeometry args={[9, 17]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-10.5, 0.004, 8.5]} receiveShadow material={pbr('wood', [3, 1.6])}><planeGeometry args={[9, 5]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[9, 0.004, 6.5]} receiveShadow material={pbr('wood', [4, 3])}><planeGeometry args={[12, 9]} /></mesh>
      {/* incrustación de marca en el piso del lobby */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 1.2]}><ringGeometry args={[2.3, 2.45, 64]} /><meshStandardMaterial color={BRAND.green} roughness={0.3} metalness={0.4} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 1.2]}><ringGeometry args={[1.6, 1.66, 64]} /><meshStandardMaterial color="#6b4a2f" roughness={0.3} metalness={0.3} /></mesh>

      {/* muros perimetrales */}
      <group ref={walls}>
        <mesh geometry={GEO.box} material={plaster} position={[0, H / 2, -D / 2]} scale={[W, H, 0.3]} receiveShadow />
        <mesh geometry={GEO.box} material={plaster} position={[-W / 2, H / 2, 0]} scale={[0.3, H, D]} receiveShadow />
        <mesh geometry={GEO.box} material={plaster} position={[W / 2, H / 2, 0]} scale={[0.3, H, D]} receiveShadow />
        <mesh geometry={GEO.box} material={plaster} position={[-8.4, H / 2, D / 2]} scale={[13.2, H, 0.3]} receiveShadow />
        <mesh geometry={GEO.box} material={plaster} position={[8.4, H / 2, D / 2]} scale={[13.2, H, 0.3]} receiveShadow />
      </group>
      {/* zócalo de madera */}
      {[[0, -D / 2 + 0.16, W, 0], [-W / 2 + 0.16, 0, D, Math.PI / 2], [W / 2 - 0.16, 0, D, Math.PI / 2], [-8.4, D / 2 - 0.16, 13.2, 0], [8.4, D / 2 - 0.16, 13.2, 0]].map(([x, z, l, r], i) => (
        <mesh key={i} geometry={GEO.box} material={MAT.woodDark()} position={[x, 0.06, z]} rotation={[0, r, 0]} scale={[l, 0.12, 0.03]} />
      ))}

      {/* ventanales con vista a la ciudad */}
      <CityWindow p={[-10.5, 0, -D / 2 + 0.17]} w={7} h={2.2} />
      <CityWindow p={[10, 0, -D / 2 + 0.17]} w={7} h={2.2} />
      <CityWindow p={[-8.4, 0, D / 2 - 0.17]} rot={Math.PI} w={6} h={2.2} />
      <CityWindow p={[8.4, 0, D / 2 - 0.17]} rot={Math.PI} w={6} h={2.2} />

      {/* muro de marca detrás de recepción */}
      <LogoWall />
      <ReceptionDesk />
      {contact && <ContactShadows userData={{ noBatch: true }} position={[0, 0.014, -5.7]}
        scale={[6.4, 3.8]} frames={1} resolution={256} far={0.52} blur={1.6} opacity={0.32} smooth={false} />}
      {[-1.6, 0, 1.6].map((x) => <PendantLamp key={x} p={[x, H, -5]} len={1.05} />)}
      <Npc id="npc-talleres" x={-4.6} z={-5.4} face={0.4} name="Lucía Gómez" role="Talleres comunitarios · Vivir Seguros" shirt="#ffffff"
        marker={{ symbol: '🎓', color: '#ef6c00' }}
        look={{ body: 'f', outfit: 'asesor', shirt: '#ffffff', jacket: '#ef6c00', pants: '#263238', hair: '#3b2a1f', hairStyle: 'largo', skin: '#d9a77f', badge: true }}
        onTalk={() => useGame.getState().say({ speaker: 'Lucía Gómez', role: 'Talleres comunitarios · Vivir Seguros', lines: [
          'Hola, soy Lucía. Acompañamos a las madres comunitarias para que se inscriban en el curso virtual de 50 horas del SG-SST en Posipedia.',
          'En el hogar comunitario Los Girasoles, Doña Marleny necesita ayuda con la inscripción. ¿Vamos?',
        ], choices: [
          { text: 'Ir al hogar comunitario', action: () => { useGame.setState({ dialog: null, exitTo: { scene: 'hq', x: -4.6, z: -3.8, yaw: Math.PI } }); useGame.getState().goScene('hogar'); } },
          { text: 'Ahora no', action: () => useGame.setState({ dialog: null }) },
        ] })} />
      <Npc id="npc-asesor-senior" x={4.6} z={-5.4} face={-0.4} name="Hernán Ruiz" role="Asesor senior · Vivir Seguros" shirt="#ffffff"
        marker={{ symbol: '$', color: BRAND.green }}
        look={{ body: 'm', outfit: 'asesor', shirt: '#ffffff', jacket: '#263238', pants: '#263238', hair: '#9e9e9e', skin: '#c68e6a', badge: true, beard: true }}
        onTalk={() => useGame.getState().say({ speaker: 'Hernán Ruiz', role: 'Asesor senior · Vivir Seguros', lines: [
          'Hola, soy Hernán. En Vivir Seguros somos intermediarios: escuchamos al cliente, analizamos sus riesgos y le ayudamos a elegir entre varias aseguradoras.',
          'Hoy tenemos cinco clientes esperando: una familia, una tienda, un transportador, una copropiedad y una asociación de recicladores. ¿Me ayudas a asesorarlos?',
        ], onDone: () => useGame.getState().openPanel('agencia') })} />
      <Npc id="viva" x={VIVA_POS[0]} z={VIVA_POS[1]} name="VIVA" role="Tu guía de prevención" shirt="#ffffff" marker={{ symbol: '★', color: BRAND.green }} onTalk={vivaTalk} face={0}
        look={VIVA_LOOK} />

      {/* sala de espera */}
      <Rug p={[-3.5, 0, 5.6]} w={4.4} d={3.2} color="#9a8b7a" />
      <Sofa p={[-3.5, 0, 7.2]} rot={Math.PI} color="#55636b" />
      <Armchair p={[-5.2, 0, 5.5]} rot={Math.PI / 2} color="#a5774f" />
      <Armchair p={[-1.8, 0, 5.5]} rot={-Math.PI / 2} color="#a5774f" />
      <CoffeeTable p={[-3.5, 0, 5.5]} />
      <FloorLamp p={[-5.6, 0, 7.4]} />
      <WallArt p={[-3.5, 1.9, D / 2 - 0.17]} rot={Math.PI} w={1.6} h={1} seed={3} />

      {/* sala de capacitación (vidrio) */}
      <GlassWall a={[-6, -11]} b={[-6, -2]} h={H - 0.2} />
      <GlassWall a={[-6, 2.5]} b={[-6, 11]} h={H - 0.2} />
      <GlassWall a={[-15, 6]} b={[-9, 6]} h={H - 0.2} />
      <Label text="SALA DE CAPACITACIÓN" p={[-6.05, 2.9, -6.5]} r={[0, Math.PI / 2, 0]} w={3} h={0.35} bg="#ffffff" fg="#00602a" both />
      <Label text="SALA DE REUNIONES" p={[-12, 2.9, 6.05]} r={[0, 0, 0]} w={2.6} h={0.35} bg="#ffffff" fg="#00602a" both />
      <InfoScreen p={[-W / 2 + 0.2, 1.6, -5.5]} rot={Math.PI / 2} w={3.2} h={1.8} interval={5000} draw={drawMethod} />
      {[-12.2, -10.8].map((x) => [-7.6, -6.6].map((z) => <SideChair key={`${x}${z}`} p={[x, 0, z]} rot={-Math.PI / 2} color="#7b5ea8" />))}
      <Npc id="formadora" x={-13.6} z={-6.2} name="Ing. Paula Rincón" role="Formadora SST" shirt="#ffffff" face={Math.PI / 2}
        look={{ body: 'f', outfit: 'asesor', shirt: '#f5f5f5', jacket: '#6b4a2f', pants: '#3a3a3a', hair: '#6d4c41', hairStyle: 'largo', skin: '#e0b08a', badge: true }}
        onTalk={() => say({ speaker: 'Ing. Paula Rincón', role: 'Formadora SST', lines: ['Bienvenido a la sala de capacitación. Practica con los dos puntos marcados: uno es un peligro y el otro una buena práctica.', 'Recuerda la jerarquía: eliminar, sustituir, controles de ingeniería, administrativos y, al final, EPP.'] })} />
      {/* sala de reuniones */}
      <MeetingTable p={[-10.5, 0, 8.5]} w={3.2} d={1.1} />
      {[-11.3, -9.7].map((x) => <PendantLamp key={x} p={[x, H, 8.5]} len={1.2} />)}
      <InfoScreen p={[-W / 2 + 0.2, 1.6, 8.5]} rot={Math.PI / 2} w={2} h={1.15} interval={7000} draw={drawMeeting} />

      {/* zona de mapa y misiones */}
      <MapTable p={[5, 0, -9.6]} />
      <InfoScreen p={[10, 2.05, -D / 2 + 0.22]} w={3.4} h={1.9} interval={3000} draw={drawMissions} />

      {/* biblioteca de seguros y riesgos */}
      {[-5.3, -0.4, 4.5].map((z, i) => <Bookshelf key={z} p={[14.75, 0, z]} rot={-Math.PI / 2} w={2.6} h={2.4} seed={i + 2} />)}
      <Label text="BIBLIOTECA DE SEGUROS Y RIESGOS" p={[14.82, 2.85, -0.4]} r={[0, -Math.PI / 2, 0]} w={4.2} h={0.35} bg="#ffffff" fg="#00602a" />

      {/* oficina de asesores */}
      <Desk p={[7, 0, 4.6]} rot={0} />
      <Desk p={[11.5, 0, 4.6]} rot={0} screenColor="#008330" />
      <OfficeChair p={[7, 0, 5.35]} rot={Math.PI} />
      <OfficeChair p={[11.5, 0, 5.35]} rot={Math.PI} color="#3d4e45" />
      <Npc id="asesor" x={8.6} z={5.3} name="Andrés Mejía" role="Asesor de seguros" shirt="#e8eef5" face={Math.PI} idleAction="work"
        look={{ body: 'm', outfit: 'asesor', shirt: '#e8eef5', jacket: '#263238', pants: '#263238', hair: '#121212', skin: '#a86f4c', badge: true }}
        onTalk={() => say({ speaker: 'Andrés Mejía', role: 'Asesor de seguros', lines: ['En Vivir Seguros acompañamos a personas y empresas a encontrar soluciones de protección.', 'Somos intermediarios: asesoramos, pero la aseguradora decide la suscripción y la indemnización según la póliza.', 'Y siempre insisto: primero se previene, después se transfiere el riesgo residual.'] })} />

      {/* plantas */}
      {[[-14.2, -10.2, 1.3], [14.2, 10.2, 1.2], [-5.6, 10.2, 1.1], [5.6, 10.2, 1.1], [-14.2, 5.2, 1], [2.2, -10.2, 1]].map(([x, z, s], i) => <Plant key={i} p={[x, 0, z]} size={s} />)}

      {HQ_STATIONS.map((s) => <Station key={s.id} {...s} />)}
      {PRACTICE_SPOTS.map((sp) => <PracticeSpot key={sp.id} id={sp.id} />)}
      <Entrance />
      <ClickGround w={W} d={D} onPick={(x, z) => (world.route = [[x, z]])} />
      <RouteMarker />
    </StaticBatch>
  );
}

// Vista de corte cuando la cámara cruza la puerta en tercera persona.
function Entrance() {
  const frame = useRef<THREE.Group>(null!);
  useFrame(({camera}) => {
    frame.current.visible = camera.position.z < D / 2 - 0.36 || world.player.z > D / 2;
  });
  return <group ref={frame} userData={{noBatch:true}}>
    <SlidingDoor p={[0,0,D/2-0.02]} w={3.4} h={2.5} />
    <Marker x={0} z={D/2-0.3} y={2.9} symbol="⇩" color="#1565c0" range={3.5} />
  </group>;
}

function LogoWall() {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => { new THREE.TextureLoader().load(BRAND.logoLight, (t) => { t.colorSpace = THREE.SRGBColorSpace; setTex(t); }, undefined, () => setTex(null)); }, []);
  const slats = useMemo(() => Array.from({ length: 41 }, (_, i) => -5 + i * 0.25), []);
  const img = tex?.image as { width: number; height: number } | undefined;
  const ar = img ? img.width / img.height : 1;
  const lh = img ? Math.min(1.1, 4.2 / ar) : 0;
  return (
    <group position={[0, 0, -D / 2 + 0.16]}>
      <mesh geometry={GEO.box} material={MAT.std('#f4f1ea', 0.85)} position={[0, H / 2, 0.02]} scale={[10.4, H, 0.06]} receiveShadow />
      {slats.map((x) => <mesh key={x} geometry={GEO.box} material={MAT.woodDark()} position={[x, H / 2, 0.11]} scale={[0.12, H, 0.1]} castShadow receiveShadow />)}
      <mesh geometry={rbox(5.4, 1.7, 0.06, 0.03)} material={MAT.std('#fbfaf7', 0.6)} position={[0, 2.15, 0.2]} castShadow />
      {tex ? (
        <mesh geometry={GEO.plane} position={[0, 2.3, 0.235]} scale={[lh * ar, lh, 1]}><meshBasicMaterial map={tex} transparent toneMapped={false} /></mesh>
      ) : (
        <Label text="Vivir Seguros" p={[0, 2.35, 0.235]} w={4.2} h={0.75} bg="#fbfaf7" fg={BRAND.green} />
      )}
      <Label text="¡Contigo siempre!" p={[0, 1.6, 0.235]} w={2.6} h={0.36} bg="#fbfaf7" fg="#6b4a2f" />
      <mesh geometry={GEO.box} material={MAT.emissive(BRAND.green, 1.2)} position={[0, 1.3, 0.235]} scale={[5.2, 0.03, 0.01]} />
      <mesh geometry={GEO.box} material={MAT.emissive('#fff4dc', 1.4)} position={[0, 0.04, 0.2]} scale={[10.2, 0.03, 0.03]} />
    </group>
  );
}

function ReceptionDesk() {
  const body = useMemo(() => {
    const s = new THREE.Shape();
    s.absarc(0, 0, 2.6, Math.PI * 0.08, Math.PI * 0.92, false);
    s.absarc(0, 0, 1.95, Math.PI * 0.92, Math.PI * 0.08, true);
    return new THREE.ExtrudeGeometry(s, { depth: 1.0, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 32 });
  }, []);
  const top = useMemo(() => {
    const s = new THREE.Shape();
    s.absarc(0, 0, 2.7, Math.PI * 0.07, Math.PI * 0.93, false);
    s.absarc(0, 0, 1.85, Math.PI * 0.93, Math.PI * 0.07, true);
    return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 32 });
  }, []);
  return (
    <group position={[0, 0, -7.3]}>
      <mesh geometry={body} material={pbr('marble',[0.6,0.6],{normalScale:0.18})} rotation={[Math.PI / 2, 0, 0]} position={[0,1,0]} castShadow receiveShadow />
      <mesh geometry={top} material={MAT.woodDark()} rotation={[Math.PI / 2, 0, 0]} position={[0, 1.07, 0]} castShadow />
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}><ringGeometry args={[2.62, 2.66, 64, 1, Math.PI * 0.08, Math.PI * 0.84]} /><meshStandardMaterial color={BRAND.green} emissive={BRAND.green} emissiveIntensity={1.2} side={THREE.DoubleSide} /></mesh>
      <Label text="RECEPCIÓN" p={[0, 0.7, 2.62]} w={1.6} h={0.28} bg="#f5f4f0" fg="#00602a" />
      <group position={[-0.9, 1.07, 1.95]} rotation={[0, Math.PI + 0.3, 0]}><MonitorSmall /></group>
      <group position={[0.9, 1.07, 1.95]} rotation={[0, Math.PI - 0.3, 0]}><MonitorSmall /></group>
      <Plant p={[2.2, 1.07, 1.3]} size={0.35} pot="#2a2d31" />
    </group>
  );
}

function MonitorSmall() {
  return (
    <group>
      <mesh geometry={rbox(0.5, 0.3, 0.02, 0.008)} material={MAT.std('#16181b', 0.3)} position={[0, 0.3, 0]} castShadow />
      <mesh geometry={GEO.box} material={MAT.emissive('#2c7f53', 0.8)} position={[0, 0.3, -0.012]} scale={[0.46, 0.26, 0.002]} />
      <mesh geometry={GEO.box} material={MAT.blackMetal()} position={[0, 0.08, 0.02]} scale={[0.04, 0.16, 0.02]} />
    </group>
  );
}

/** Mesa con maqueta 3D de la ciudad (mapa interactivo de sectores). */
function MapTable({ p }: { p: [number, number, number] }) {
  return (
    <group position={p}>
      <mesh geometry={rbox(3.6, 0.85, 1.2, 0.05)} material={MAT.std('#2a2d31', 0.4, 0.4)} position={[0, 0.425, 0]} castShadow receiveShadow />
      <mesh geometry={GEO.box} material={MAT.emissive('#0d2a1a', 0.6)} position={[0, 0.86, 0]} scale={[3.4, 0.01, 1.0]} />
      {SECTOR_META.map((m) => (
        <mesh key={m.id} geometry={GEO.box} material={MAT.std(m.roof, 0.5)} position={[m.block[0] / 60 * 1.1, 0.95, m.block[1] / 60 * 0.32]} scale={[0.45, 0.18 + (m.id === 'hotel' ? 0.15 : 0), 0.18]} castShadow />
      ))}
      <mesh geometry={GEO.box} material={MAT.std(BRAND.green, 0.4)} position={[0, 0.98, 0]} scale={[0.45, 0.24, 0.18]} castShadow />
      <mesh geometry={GEO.box} material={MAT.emissive('#ffffff', 0.3)} position={[0, 0.875, 0]} scale={[3.3, 0.005, 0.03]} />
      {[-1.1, 1.1].map((x) => <mesh key={x} geometry={GEO.box} material={MAT.emissive('#ffffff', 0.3)} position={[x / 2, 0.875, 0]} scale={[0.03, 0.005, 0.95]} />)}
    </group>
  );
}

function Station({ id, name, x, z, color }: { id: Panel; name: string; x: number; z: number; color: string }) {
  const openPanel = useGame((s) => s.openPanel);
  useInteractable({ id: 'st-' + id, x, z, r: 2, label: `Usar: ${name}`, kind: 'station', mapColor: color, action: () => openPanel(id) }, [id]);
  const rotY = x > 12 ? -Math.PI / 2 : z < 0 ? 0 : Math.PI;
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <mesh geometry={rbox(0.5, 0.06, 0.4, 0.02)} material={MAT.std('#2a2d31', 0.4, 0.5)} position={[0, 0.03, 0]} receiveShadow />
      <mesh geometry={rbox(0.16, 1.0, 0.12, 0.03)} material={MAT.std('#eceeef', 0.3)} position={[0, 0.55, 0]} castShadow />
      <group position={[0, 1.15, 0.04]} rotation={[-0.45, 0, 0]}>
        <mesh geometry={rbox(0.72, 0.48, 0.04, 0.02)} material={MAT.std('#16181b', 0.3)} castShadow />
        <mesh geometry={GEO.box} material={MAT.emissive(color, 0.9)} position={[0, 0, 0.021]} scale={[0.66, 0.42, 0.002]} />
      </group>
      <mesh geometry={GEO.box} material={MAT.emissive(color, 1.4)} position={[0, 0.2, 0.065]} scale={[0.12, 0.3, 0.005]} />
      <Label text={name} p={[0, 1.72, 0]} w={1.7} h={0.24} bg="#ffffff" fg={color} both />
    </group>
  );
}

function PracticeSpot({ id }: { id: string }) {
  const spot = PRACTICE_SPOTS.find((s) => s.id === id)!;
  const [x, z] = PRACTICE_POS[id];
  const done = useGame((s) => !!s.practice[id]);
  const openSpot = useGame((s) => s.openSpot);
  useInteractable({ id: 'practice-' + id, x, z, r: 2.2, label: 'Práctica: inspeccionar esta zona', kind: 'spot', mapColor: '#fdd835', action: () => { world.inspectTarget = { x, z }; openSpot('practice', id); } }, [done]);
  return (
    <>
      <group position={[x, 0, z]}>{spot.props.map((p, i) => <Prop key={i} def={p} />)}</group>
      <Marker x={x} z={z} y={2.2} symbol={done ? '✓' : '?'} color={done ? '#2e7d32' : '#f9a825'} range={12} />
    </>
  );
}

// ---------- contenido de pantallas ----------
function header(g: CanvasRenderingContext2D, W: number, title: string) {
  g.fillStyle = '#0f1713'; g.fillRect(0, 0, W, 2000);
  g.fillStyle = BRAND.green; g.fillRect(0, 0, W, 70);
  g.fillStyle = '#fff'; g.font = '700 34px system-ui'; g.fillText(title, 28, 47);
}
function drawMissions(g: CanvasRenderingContext2D, W: number, H: number) {
  header(g, W, 'Panel de misiones');
  const { missions } = useGame.getState();
  SECTOR_META.forEach((m, i) => {
    const y = 100 + i * ((H - 120) / 8);
    const pr = missions[m.id];
    g.fillStyle = i % 2 ? '#16211b' : '#1b2a22'; g.fillRect(20, y - 28, W - 40, 40);
    g.fillStyle = m.roof; g.fillRect(20, y - 28, 8, 40);
    g.fillStyle = '#e8f3ec'; g.font = '600 24px system-ui'; g.fillText(m.missionName, 44, y);
    const st = pr?.status === 'completed' ? `✓ ${pr.score}/100` : pr?.status === 'briefed' ? 'En curso' : '';
    g.fillStyle = pr?.status === 'completed' ? '#7ee2a1' : '#ffd166'; g.textAlign = 'right'; g.fillText(st, W - 36, y); g.textAlign = 'left';
  });
}
function drawMethod(g: CanvasRenderingContext2D, W: number, H: number, tick: number) {
  const steps = ['1 · Explorar', '2 · Identificar', '3 · Valorar', '4 · Prevenir', '5 · Proteger', '6 · Informar'];
  header(g, W, 'Método PREVIVA de 6 etapas');
  steps.forEach((s, i) => {
    const on = i === tick % 6;
    const y = 110 + i * ((H - 130) / 6);
    g.fillStyle = on ? BRAND.green : '#1b2a22'; g.fillRect(28, y - 30, W - 56, 46);
    g.fillStyle = on ? '#fff' : '#a9c7b3'; g.font = `${on ? 700 : 500} 28px system-ui`; g.fillText(s, 46, y + 2);
  });
}
function drawMeeting(g: CanvasRenderingContext2D, W: number, H: number, tick: number) {
  const tips = ['Prevenir protege a las personas.', 'Un seguro no reemplaza la prevención.', 'Revise límites, deducibles y exclusiones.', '¡Contigo siempre!'];
  header(g, W, 'Comité de prevención');
  g.fillStyle = '#e8f3ec'; g.font = '600 40px system-ui'; g.fillText(tips[tick % tips.length], 28, H / 2 + 20);
}
