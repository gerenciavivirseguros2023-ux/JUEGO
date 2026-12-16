// Hogar Comunitario de Bienestar "Los Girasoles" (ficticio): sala con mesas y sillas pequeñas, rincón de lectura,
// cocina, botiquín y extintor, y el computador donde la jugadora ayuda a Doña Marleny, madre comunitaria, a
// inscribirse en el curso virtual de 50 horas del SG-SST (taller Posipedia).
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Label, GEO } from './kit';
import { StaticBatch } from './batch';
import { Lights, Npc, useInteractable, Marker, ClickGround, RouteMarker } from './common';
import { IndoorEnvironment } from './environment';
import { pbr } from './textures';
import { Desk, OfficeChair, Plant, InfoScreen, PendantLamp, CityWindow, Bookshelf, Rug, MAT } from './furniture';
import { Prop } from './props';
import { setColliders, world } from '../game/world';
import { useGame } from '../game/store';
import { sfx } from '../game/audio';
import type { Rect } from '../game/layout';

const W = 16, D = 12, H = 3;
const PC = { x: 5.2, z: -4.3 };

/** Sale al lugar desde donde se entró (ciudad, Barranquilla o capital) o al Centro Vivir Seguros. */
export function exitHogar() {
  const st = useGame.getState();
  sfx('door');
  const ex = st.exitTo;
  if (ex) void st.goScene(ex.scene, ex);
  else void st.goScene('hq');
}

/** Entra al hogar comunitario guardando el punto de regreso. */
export function enterHogar() {
  const st = useGame.getState();
  const p = world.player;
  if (st.scene !== 'hogar') useGame.setState({ exitTo: { scene: st.scene, x: p.x, z: p.z, yaw: p.yaw, mall: st.exitTo?.mall } });
  sfx('door');
  void st.goScene('hogar');
}

export default function Hogar() {
  const walls = useRef<THREE.Group>(null!);
  const say = useGame((s) => s.say);
  const done = useGame((s) => !!s.posipediaDone);
  useEffect(() => {
    const cols: Rect[] = [
      { x0: -W / 2 - 0.3, x1: W / 2 + 0.3, z0: -D / 2 - 0.3, z1: -D / 2 },
      { x0: -W / 2 - 0.3, x1: -W / 2, z0: -D / 2, z1: D / 2 }, { x0: W / 2, x1: W / 2 + 0.3, z0: -D / 2, z1: D / 2 },
      { x0: -W / 2, x1: -1.4, z0: D / 2, z1: D / 2 + 0.3 }, { x0: 1.4, x1: W / 2, z0: D / 2, z1: D / 2 + 0.3 },
      { x0: 4.3, x1: 6.1, z0: -5.4, z1: -4.6 }, // escritorio con el computador
      { x0: -5.6, x1: -2.4, z0: -1.4, z1: 0.6 }, { x0: -1.2, x1: 2, z0: -1.4, z1: 0.6 }, // mesas de los niños
      { x0: -7.9, x1: -5.4, z0: -5.9, z1: -4.9 }, // cocina
      { x0: 6.8, x1: 7.9, z0: 0, z1: 4 }, // estantería
    ];
    setColliders(cols);
    world.bounds = { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2 + 1 };
    world.groundY = () => 0;
    world.occluders = walls.current ? [...walls.current.children] : [];
    useGame.getState().showHelp('Hogar Comunitario Los Girasoles. Habla con Doña Marleny (!): necesita ayuda para inscribirse en el curso virtual de 50 horas del SG-SST.');
    return () => { setColliders([]); world.occluders = []; };
  }, []);
  useInteractable({ id: 'hogar-exit', x: 0, z: D / 2 - 0.8, r: 2.2, label: 'Salir a la calle', kind: 'exit', mapColor: '#90caf9', action: exitHogar }, []);
  useInteractable({ id: 'hogar-pc', x: PC.x, z: PC.z + 1.1, r: 1.8, label: 'Usar el computador (práctica de inscripción)', kind: 'station', mapColor: '#ef6c00', action: () => useGame.getState().openPanel('posipedia') }, []);

  const marleny = () => {
    if (useGame.getState().posipediaDone) {
      say({ speaker: 'Doña Marleny', role: 'Madre comunitaria', lines: [
        '¡Gracias! Ya sé inscribirme: Edúcate, cursos virtuales, el de 50 horas y el formulario en cuatro pasos.',
        'Ahora les voy a enseñar a mis compañeras. ¿Quieres practicar otra vez en el computador?',
      ], choices: [
        { text: 'Practicar otra vez', action: () => { useGame.setState({ dialog: null }); useGame.getState().openPanel('posipedia'); } },
        { text: 'Ahora no', action: () => useGame.setState({ dialog: null }) },
      ] });
      return;
    }
    say({ speaker: 'Doña Marleny', role: 'Madre comunitaria', lines: [
      '¡Hola! Soy Marleny. Cuido a catorce niños aquí en el hogar comunitario.',
      'Quiero hacer el curso virtual de 50 horas del Sistema de Gestión de la Seguridad y Salud en el Trabajo, el SG-SST, en Posipedia. Así aprendo a prevenir accidentes aquí con los niños y con nosotras mismas.',
      'Pero me enredo con la página y el formulario. ¿Me ayudas a inscribirme? Practiquemos en el computador con los datos de mi ficha.',
    ], onDone: () => useGame.getState().openPanel('posipedia') });
  };

  const floor = pbr('tilesKitchen', [W / 1.5, D / 1.5]);
  const wall = pbr('plaster', [4, 1], { tint: '#fff4d6' });
  const kids = ['#ef5350', '#42a5f5', '#ffca28', '#66bb6a', '#ab47bc', '#ff7043'];
  return (
    <>
      <StaticBatch>
        <IndoorEnvironment intensity={0.95} background="#1d2420" />
        <Lights indoor size={22} />
        <pointLight position={[0, 2.7, -1]} intensity={16} distance={16} decay={1.5} color="#fff3dc" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={floor}><planeGeometry args={[W, D]} /></mesh>
        <group ref={walls}>
          <mesh geometry={GEO.box} material={wall} position={[0, H / 2, -D / 2]} scale={[W, H, 0.3]} receiveShadow />
          <mesh geometry={GEO.box} material={wall} position={[-W / 2, H / 2, 0]} scale={[0.3, H, D]} receiveShadow />
          <mesh geometry={GEO.box} material={wall} position={[W / 2, H / 2, 0]} scale={[0.3, H, D]} receiveShadow />
          <mesh geometry={GEO.box} material={wall} position={[-4.7, H / 2, D / 2]} scale={[6.6, H, 0.3]} receiveShadow />
          <mesh geometry={GEO.box} material={wall} position={[4.7, H / 2, D / 2]} scale={[6.6, H, 0.3]} receiveShadow />
        </group>
        {/* franja de colores en las paredes */}
        <mesh geometry={GEO.box} material={MAT.std('#ffb74d', 0.7)} position={[0, 0.5, -D / 2 + 0.17]} scale={[W, 1, 0.02]} />
        <mesh geometry={GEO.box} material={MAT.std('#81c784', 0.7)} position={[-W / 2 + 0.17, 0.5, 0]} scale={[0.02, 1, D]} />
        <mesh geometry={GEO.box} material={MAT.std('#64b5f6', 0.7)} position={[W / 2 - 0.17, 0.5, 0]} scale={[0.02, 1, D]} />
        <mesh geometry={GEO.box} material={MAT.std('#f9a825', 0.5)} position={[0, H - 0.4, -D / 2 + 0.18]} scale={[7, 0.6, 0.04]} />
        <Label text="HOGAR COMUNITARIO LOS GIRASOLES" p={[0, H - 0.4, -D / 2 + 0.21]} w={6.8} h={0.5} bg="#f9a825" fg="#3e2723" />
        {/* mesas y sillas pequeñas */}
        {[[-4, -0.4], [0.4, -0.4]].map(([tx, tz], i) => (
          <group key={i} position={[tx, 0, tz]}>
            <mesh geometry={GEO.box} material={MAT.std(kids[i * 2], 0.5)} position={[0, 0.52, 0]} scale={[2.8, 0.06, 1.4]} castShadow />
            {[[-1.3, -0.6], [1.3, -0.6], [-1.3, 0.6], [1.3, 0.6]].map(([lx, lz], k) => <mesh key={k} geometry={GEO.box} material={MAT.std('#eeeeee', 0.6)} position={[lx, 0.26, lz]} scale={[0.07, 0.52, 0.07]} />)}
            {[-0.9, 0, 0.9].map((cx, k) => [-1, 1].map((s) => (
              <group key={k + '_' + s} position={[cx, 0, s * 1.05]}>
                <mesh geometry={GEO.box} material={MAT.std(kids[(k + i + (s > 0 ? 3 : 0)) % kids.length], 0.5)} position={[0, 0.3, 0]} scale={[0.5, 0.05, 0.5]} castShadow />
                <mesh geometry={GEO.box} material={MAT.std(kids[(k + i + (s > 0 ? 3 : 0)) % kids.length], 0.5)} position={[0, 0.52, s * 0.23]} scale={[0.5, 0.45, 0.05]} />
                {[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([a, b], q) => <mesh key={q} geometry={GEO.box} material={MAT.std('#bdbdbd', 0.6)} position={[a, 0.15, b]} scale={[0.04, 0.3, 0.04]} />)}
              </group>
            )))}
            {/* cuadernos y crayones */}
            {[-0.8, 0.2, 0.9].map((nx, k) => <mesh key={'n' + k} geometry={GEO.box} material={MAT.std(kids[(k + 2) % kids.length], 0.6)} position={[nx, 0.56, -0.2 + k * 0.15]} scale={[0.35, 0.02, 0.26]} />)}
          </group>
        ))}
        {/* rincón de lectura con tapete */}
        <Rug p={[-4.5, 0.01, 3.6]} w={4} d={3} color="#7e57c2" />
        <Bookshelf p={[-7.6, 0, 3.4]} rot={Math.PI / 2} w={2} h={1.2} seed={3} />
        {[[-4.5, 3.2], [-3.4, 4.2], [-5.4, 4.3]].map(([bx, bz], i) => <mesh key={i} geometry={GEO.sphere} material={MAT.std(kids[i + 1], 0.6)} position={[bx, 0.25, bz]} scale={[0.5, 0.5, 0.5]} castShadow />)}
        {/* cocina con estufa, cilindro protegido y extintor */}
        <group position={[-6.6, 0, -5.4]}>
          <mesh geometry={GEO.box} material={pbr('woodDark', [1, 0.5])} position={[0, 0.45, 0]} scale={[2.4, 0.9, 0.8]} castShadow />
          <mesh geometry={GEO.box} material={MAT.std('#eceff1', 0.4, 0.5)} position={[0.4, 0.92, 0]} scale={[0.9, 0.05, 0.6]} />
          <Label text="Cocina: solo adultos" p={[0, 1.7, 0.42]} w={1.6} h={0.25} bg="#c62828" fg="#ffffff" />
        </group>
        <group position={[-4.6, 0, -5.6]}><Prop def={{ type: 'extinguisher', x: 0, z: 0 }} /></group>
        <mesh geometry={GEO.box} material={MAT.std('#ffffff', 0.5)} position={[-2.6, 1.5, -D / 2 + 0.22]} scale={[0.7, 0.55, 0.15]} />
        <Label text="✚ BOTIQUÍN" p={[-2.6, 1.5, -D / 2 + 0.3]} w={0.62} h={0.18} bg="#ffffff" fg="#c62828" />
        {/* estantería de juguetes */}
        <Bookshelf p={[7.6, 0, 2]} rot={-Math.PI / 2} w={3} h={1.2} seed={7} />
        {/* escritorio con el computador del taller */}
        <Desk p={[PC.x, 0, PC.z]} screenColor="#ef6c00" />
        <OfficeChair p={[PC.x, 0, PC.z + 0.8]} rot={Math.PI} />
        <InfoScreen p={[1.2, 1.7, -D / 2 + 0.2]} w={2.6} h={1.45} interval={4500} draw={drawTaller} />
        <CityWindow p={[-4.7, 0, D / 2 - 0.17]} rot={Math.PI} w={3.4} h={1.6} sill={0.8} />
        <CityWindow p={[4.7, 0, D / 2 - 0.17]} rot={Math.PI} w={3.4} h={1.6} sill={0.8} />
        <Plant p={[W / 2 - 0.7, 0, -D / 2 + 0.7]} size={1} />
        {[-3, 2.5].map((x) => <PendantLamp key={x} p={[x, H, -0.4]} len={0.8} />)}
        <Marker x={0} z={D / 2 - 0.3} y={2.6} symbol="⇩" color="#1565c0" range={3.5} />
        <ClickGround w={W} d={D} onPick={(x, z) => (world.route = [[x, z]])} />
      </StaticBatch>

      <Npc id="npc-marleny" x={PC.x - 1.4} z={PC.z + 1.3} face={0.6} name="Doña Marleny" role="Madre comunitaria" shirt="#ef6c00"
        look={{ body: 'f', outfit: 'casual', shirt: '#ef6c00', pants: '#37474f', hair: '#2b1d14', hairStyle: 'recogido', skin: '#a86f4c', badge: true }}
        marker={done ? { symbol: '✓', color: '#2e7d32' } : { symbol: '!', color: '#f2b705' }} onTalk={marleny} />
      <Npc id="npc-madre2" x={-2} z={2.6} face={Math.PI} name="Doña Gladys" role="Madre comunitaria" shirt="#7e57c2" idleAction="talk"
        look={{ body: 'f', outfit: 'casual', shirt: '#7e57c2', pants: '#263238', hair: '#121212', hairStyle: 'largo', skin: '#8d5a3b' }}
        onTalk={() => say({ speaker: 'Doña Gladys', role: 'Madre comunitaria', lines: ['Hacemos el taller por parejas: una busca en la página y la otra le va diciendo los pasos.', 'Lo más importante: escribir bien el correo. Si queda mal, no llega la confirmación ni el acceso al curso.'] })} />
      <Npc id="npc-madre3" x={1.6} z={2.9} face={Math.PI + 0.4} name="Doña Rubiela" role="Madre comunitaria" shirt="#26a69a" idleAction="talk"
        look={{ body: 'f', outfit: 'casual', shirt: '#26a69a', pants: '#3e2723', hair: '#4a3222', hairStyle: 'rizado', skin: '#c68e6a' }}
        onTalk={() => say({ speaker: 'Doña Rubiela', role: 'Madre comunitaria', lines: ['En el hogar cuidamos que los enchufes estén protegidos, que la cocina sea solo para adultos y que el botiquín esté completo.', 'El curso de SG-SST nos ayuda a organizar todo eso: identificar peligros y prevenir accidentes.'] })} />
      <RouteMarker />
    </>
  );
}

function drawTaller(g: CanvasRenderingContext2D, W: number, H: number, tick: number) {
  const slides = [
    ['TALLER POSIPEDIA', 'Curso virtual de 50 horas', 'del SG-SST', 'Encontrar · Seleccionar · Completar · Confirmar'],
    ['1. ENCONTRAR', 'Edúcate → Explorar cursos virtuales', '→ Cursos del SG-SST 20 y 50 horas', '→ Ver más → Inscríbete (50 horas)'],
    ['2. EL FORMULARIO', 'Acción educativa → Información personal', '→ Contacto → Empresa', '¡Confirma bien tu correo!'],
    ['3. CONFIRMAR', 'Mensaje «Registro Exitoso»', 'y correo de bienvenida', 'con el acceso al curso'],
  ];
  const s = slides[tick % slides.length];
  g.fillStyle = '#1b2a24'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ef6c00'; g.fillRect(0, 0, W, 84);
  g.fillStyle = '#fff'; g.font = '800 42px system-ui'; g.fillText(s[0], 30, 58, W - 60);
  g.font = '600 32px system-ui'; s.slice(1).forEach((l, i) => g.fillText(l, 30, 150 + i * 54, W - 60));
}
