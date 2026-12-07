// Bodega de Terminal Caribe Logística S.A.S. (empresa ficticia del puerto de Barranquilla): estanterías,
// montacargas con su carril, sendero peatonal, muelle de cargue, trabajo en alturas, zona de hidratación,
// oficina de SST y botiquín. Aquí ocurre el caso de accidente de trabajo y la gestión con la ARL.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GEO, Label } from './kit';
import { StaticBatch } from './batch';
import { MAT, Desk, OfficeChair, GlassWall } from './furniture';
import { pbr } from './textures';
import { Lights, Npc, useInteractable, Marker, ClickGround, RouteMarker } from './common';
import { IndoorEnvironment } from './environment';
import { Prop } from './props';
import { Human, type HumanHandle, type HumanLook } from './Human';
import { B, C } from './baqParts';
import { setColliders, world } from '../game/world';
import { useGame } from '../game/store';
import { sfx } from '../game/audio';
import { BODEGA_DOOR } from '../game/content/barranquilla';
import type { Rect } from '../game/layout';

const W = 40, D = 28, H = 9;
const RAMON = { x: 5, z: -7.5 };

const LOOK: Record<string, HumanLook> = {
  ingrid: { body: 'f', outfit: 'asesor', shirt: '#ffffff', jacket: '#0b5394', pants: '#263238', hairStyle: 'largo', hair: '#121212', skin: '#8d5a3b', badge: true },
  wilfrido: { body: 'm', outfit: 'trabajo', shirt: '#c62828', pants: '#263238', vest: true, hair: '#121212', skin: '#5c3b25', hairStyle: 'rapado', badge: true },
  eder: { body: 'm', outfit: 'trabajo', shirt: '#ff6f00', pants: '#263238', vest: true, helmet: true, skin: '#6b4430', hair: '#121212' },
  luis: { body: 'm', outfit: 'trabajo', shirt: '#1565c0', pants: '#263238', vest: true, helmet: true, skin: '#4a2f1f', hair: '#121212' },
  yuranis: { body: 'f', outfit: 'trabajo', shirt: '#fdd835', pants: '#263238', vest: true, helmet: true, skin: '#8d5a3b', hair: '#121212', hairStyle: 'recogido' },
  ramon: { body: 'm', outfit: 'trabajo', shirt: '#43a047', pants: '#263238', vest: true, helmet: true, skin: '#6b4430', hair: '#121212', beard: true },
};

export default function Bodega() {
  const quality = useGame((s) => s.settings.quality);
  const goScene = useGame((s) => s.goScene);
  const say = useGame((s) => s.say);
  const arlStep = useGame((s) => s.arlStep);
  const walls = useRef<THREE.Group>(null!);

  const cols = useMemo<Rect[]>(() => [
    { x0: -W / 2 - 0.4, x1: W / 2 + 0.4, z0: -D / 2 - 0.4, z1: -D / 2 },
    { x0: -W / 2 - 0.4, x1: -W / 2, z0: -D / 2, z1: D / 2 }, { x0: W / 2, x1: W / 2 + 0.4, z0: -D / 2, z1: D / 2 },
    { x0: -W / 2, x1: -1.6, z0: D / 2, z1: D / 2 + 0.4 }, { x0: 1.6, x1: W / 2, z0: D / 2, z1: D / 2 + 0.4 },
    // estanterías
    { x0: -17.2, x1: -14.8, z0: -12, z1: 3 }, { x0: -11.2, x1: -8.8, z0: -12, z1: 3 },
    // contenedor (trabajo en alturas) y cajas
    { x0: 10.5, x1: 13.5, z0: -12.6, z1: -6.4 },
    { x0: 15, x1: 19, z0: -4, z1: -1 },
    // oficina de SST y zona de hidratación
    { x0: -19.8, x1: -10.6, z0: 6, z1: 6.3 }, { x0: -10.9, x1: -10.6, z0: 6, z1: 9.2 },
    { x0: -19, x1: -15, z0: 9.6, z1: 11.2 },
    { x0: 12.6, x1: 16.4, z0: 8.4, z1: 10.6 },
    { x0: 18.6, x1: 19.6, z0: 6.4, z1: 7.4 },
  ], []);

  useEffect(() => {
    setColliders(cols);
    world.bounds = { x0: -W / 2 + 0.5, x1: W / 2 - 0.5, z0: -D / 2 + 0.5, z1: D / 2 + 0.6 };
    world.groundY = () => 0;
    world.occluders = walls.current ? [...walls.current.children] : [];
    useGame.getState().showHelp('Bodega de Terminal Caribe Logística. Camina siempre por el sendero verde: el carril amarillo es del montacargas. Busca a la ingeniera Ingrid en la oficina de SST.');
    return () => { setColliders([]); world.occluders = []; };
  }, [cols]);

  useInteractable({ id: 'bodega-exit', x: 0, z: D / 2 - 0.8, r: 2.4, label: 'Salir al patio del puerto', kind: 'exit', mapColor: '#90caf9', action: () => { sfx('door'); void goScene('barranquilla', { x: BODEGA_DOOR.x, z: BODEGA_DOOR.z + 2.6, yaw: 0 }); } }, []);

  const ingridTalk = () => {
    const st = useGame.getState();
    if (st.arlStep === 'none') {
      say({ speaker: 'Ingrid Charris', role: 'Coordinadora de SST · Terminal Caribe Logística', lines: [
        'Bienvenido. Aquí trabajamos 85 personas: operadores de montacargas, estibadores, auxiliares de bodega y personal administrativo.',
        'Todos están afiliados a riesgos laborales con Frailejón Riesgos Laborales y Vida. Afiliar a los trabajadores no es opcional: es obligación del empleador desde antes de empezar a trabajar.',
        'Nuestro sistema de gestión de seguridad y salud en el trabajo identifica los peligros: tránsito de montacargas, cargas pesadas, trabajo en alturas sobre contenedores y calor.',
        'La ARL además nos asesora en prevención, capacitaciones y brigadas. Pero el seguro no reemplaza la prevención…',
      ], onDone: () => {
        sfx('error');
        useGame.setState({ arlStep: 'aviso' });
        useGame.getState().say({ speaker: 'Wilfrido', role: 'Brigadista', lines: ['¡Ingeniera! ¡Ramón se resbaló bajando de una estiba y no se puede parar!', 'Está al fondo, junto a las cajas. ¡Venga rápido!'] });
        useGame.getState().setObjective('Ve a donde está Ramón (junto a las cajas del fondo) y decide qué hacer.');
      } });
      return;
    }
    if (st.arlStep === 'aviso' || st.arlStep === 'caso') {
      say({ speaker: 'Ingrid Charris', role: 'Coordinadora de SST', lines: ['Ramón está al fondo, junto a las cajas. Acompáñame: primero lo atendemos y después hacemos el reporte a la ARL.'] });
      return;
    }
    say({ speaker: 'Ingrid Charris', role: 'Coordinadora de SST', lines: [
      'Gracias por tu ayuda. Ramón ya está en atención en la red de la ARL y el reporte quedó radicado a tiempo.',
      'Con el COPASST vamos a instalar una escalera fija para las estibas y piso antideslizante en esa zona.',
    ], choices: [
      { text: 'Repetir el caso del accidente', action: () => { useGame.setState({ dialog: null, arlStep: 'aviso' }); useGame.getState().setObjective('Ve a donde está Ramón (junto a las cajas del fondo).'); } },
      { text: 'Volver al patio', action: () => useGame.setState({ dialog: null }) },
    ] });
  };
  const ramonTalk = () => {
    say({ speaker: 'Ramón Ospino', role: 'Auxiliar de bodega', lines: ['¡Ay, el tobillo! Me resbalé bajando de la estiba… no me puedo apoyar.', 'Ingeniera, ¿y ahora qué hago? ¿Me voy para la casa?'], onDone: () => { useGame.setState({ arlStep: 'caso' }); useGame.getState().openPanel('arlCaso'); } });
  };

  const floor = pbr('concrete', [W / 3, D / 3], { tint: '#b8b2a6' });
  const wallM = pbr('metal', [W / 4, 3], { tint: '#dfe5e8' });
  const showRamon = arlStep === 'aviso' || arlStep === 'caso';
  return (
    <>
      <StaticBatch>
        <IndoorEnvironment intensity={0.95} background="#20262a" />
        <Lights indoor size={W + 4} />
        {[-12, 0, 12].map((x) => <pointLight key={x} position={[x, H - 1, 0]} intensity={30} distance={26} decay={1.4} color="#fff4e2" />)}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={floor}><planeGeometry args={[W, D]} /></mesh>
        <group ref={walls}>
          <mesh geometry={GEO.box} material={wallM} position={[0, H / 2, -D / 2]} scale={[W, H, 0.3]} receiveShadow />
          <mesh geometry={GEO.box} material={wallM} position={[-W / 2, H / 2, 0]} scale={[0.3, H, D]} receiveShadow />
          <mesh geometry={GEO.box} material={wallM} position={[W / 2, H / 2, 0]} scale={[0.3, H, D]} receiveShadow />
          <mesh geometry={GEO.box} material={wallM} position={[-10.8, H / 2, D / 2]} scale={[18.4, H, 0.3]} receiveShadow />
          <mesh geometry={GEO.box} material={wallM} position={[10.8, H / 2, D / 2]} scale={[18.4, H, 0.3]} receiveShadow />
        </group>
        {/* cerchas del techo */}
        {[-15, -5, 5, 15].map((x) => <B key={x} p={[x, H - 0.3, 0]} s={[0.3, 0.6, D]} m={MAT.std('#78909c', 0.5, 0.5)} />)}
        {/* carril del montacargas (amarillo) y sendero peatonal (verde) */}
        <B p={[-4, 0.012, -3]} s={[3.4, 0.01, 18]} m={MAT.std('#fbc02d', 0.7)} shadow={false} />
        <B p={[-4, 0.016, -3]} s={[3, 0.01, 17.6]} m={MAT.std('#9e9a90', 0.9)} shadow={false} />
        <B p={[1.2, 0.014, 4]} s={[2, 0.01, 20]} m={MAT.std('#43a047', 0.7)} shadow={false} />
        <B p={[-5, 0.014, 7]} s={[12, 0.01, 2]} m={MAT.std('#43a047', 0.7)} shadow={false} />
        {Array.from({ length: 8 }, (_, i) => <B key={i} p={[1.2, 0.02, 12 - i * 2.4]} s={[1.2, 0.01, 0.3]} m={MAT.std('#ffffff', 0.6)} shadow={false} />)}
        {/* estanterías con estibas */}
        {[-16, -10].map((x) => (
          <group key={x}>
            {[-11, -5.5, 0, 2.5].map((z) => [0, 2.4, 4.8].map((y) => <B key={`${z}-${y}`} p={[x, y + 0.08, z]} s={[2.2, 0.12, 2.6]} m={MAT.std('#ef6c00', 0.5, 0.4)} />))}
            {[-12, -4, 3].map((z) => [-1.05, 1.05].map((dx) => <B key={`${z}-${dx}`} p={[x + dx, 3.6, z]} s={[0.12, 7.2, 0.12]} m={MAT.std('#1565c0', 0.5, 0.4)} />))}
            {[-11, -5.5, 0, 2.5].map((z, i) => [0, 2.4, 4.8].map((y, j) => (i + j) % 3 !== 2 && <B key={`b${z}-${y}`} p={[x, y + 0.75, z]} s={[1.8, 1.2, 2.1]} m={MAT.std(['#c8a165', '#b98d55', '#d7b98a'][(i + j) % 3], 0.85)} />))}
          </group>
        ))}
        {/* muelle de cargue con portón abierto y camión */}
        <B p={[12, 3, -D / 2 + 0.05]} s={[8, 6, 0.1]} m={MAT.emissive('#e9f2f6', 0.6)} shadow={false} />
        <B p={[12, 0.6, -D / 2 + 1.2]} s={[8, 1.2, 2.2]} m={pbr('concrete', [3, 1], { tint: '#a8a294' })} />
        <B p={[12, 0.02, -D / 2 + 3]} s={[8, 0.01, 1]} m={MAT.std('#fbc02d', 0.7)} shadow={false} />
        {/* contenedor con trabajadora en alturas (arnés y línea de vida) */}
        <B p={[12, 1.3, -9.5]} s={[2.44, 2.59, 6.06]} m={MAT.std('#c62828', 0.6, 0.3)} />
        <B p={[12, 5.5, -9.5]} s={[0.1, 0.1, 7]} m={MAT.std('#212121', 0.5, 0.6)} />
        {[-13, -6].map((z) => <C key={z} p={[12, 4, z]} s={[0.12, 5.4, 0.12]} m={MAT.std('#fdd835', 0.5, 0.4)} />)}
        <group position={[10.4, 0, -6.2]}><Prop def={{ type: 'stairs', x: 0, z: 0, scale: 0.6 }} /></group>
        {/* cajas apiladas */}
        <group position={[17, 0, -2.5]}><Prop def={{ type: 'boxes', x: 0, z: 0 }} /></group>
        <group position={[18, 0, -2.2]}><Prop def={{ type: 'pallet', x: 0, z: 0 }} /></group>
        {/* oficina de SST */}
        <GlassWall a={[-19.8, 6.2]} b={[-10.8, 6.2]} h={2.8} />
        <GlassWall a={[-10.8, 6.2]} b={[-10.8, 9]} h={2.8} />
        <Desk p={[-17, 0, 10.4]} rot={Math.PI} screenColor="#0b5394" />
        <OfficeChair p={[-17, 0, 9.4]} />
        <B p={[-15.3, 3.2, 6.25]} s={[9, 0.6, 0.05]} m={MAT.std('#2e7d32', 0.5)} />
        <Label text="SEGURIDAD Y SALUD EN EL TRABAJO" p={[-15.3, 3.2, 6.3]} w={8.6} h={0.5} bg="#2e7d32" fg="#ffffff" both />
        {/* botiquín, camilla y extintor */}
        <B p={[-9, 1.4, 13.75]} s={[0.9, 0.7, 0.2]} m={MAT.std('#ffffff', 0.5)} />
        <Label text="✚ BOTIQUÍN" p={[-9, 1.4, 13.62]} w={0.8} h={0.25} bg="#ffffff" fg="#c62828" r={[0, Math.PI, 0]} />
        <B p={[-7, 0.5, 12.6]} s={[0.7, 0.12, 2]} m={MAT.std('#ff7043', 0.6)} />
        <group position={[-3, 0, 13.4]}><Prop def={{ type: 'extinguisher', x: 0, z: 0 }} /></group>
        <group position={[18.8, 0, 13.4]}><Prop def={{ type: 'extinguisher', x: 0, z: 0 }} /></group>
        {/* zona de hidratación y pausas activas */}
        <B p={[14.5, 0.75, 9.5]} s={[3.6, 0.06, 2]} m={pbr('wood', [1, 1])} />
        {[[-1.4, -0.7], [1.4, -0.7], [-1.4, 0.7], [1.4, 0.7]].map(([dx, dz], i) => <B key={i} p={[14.5 + dx, 0.37, 9.5 + dz]} s={[0.06, 0.74, 0.06]} m={MAT.blackMetal()} />)}
        <B p={[19.1, 0.6, 6.9]} s={[0.6, 1.2, 0.6]} m={MAT.std('#eceff1', 0.4)} />
        <C p={[19.1, 1.45, 6.9]} s={[0.4, 0.55, 0.4]} m={MAT.glass('#81d4fa', 0.6)} />
        <Label text="💧 HIDRÁTATE CON FRECUENCIA · PAUSAS A LA SOMBRA" p={[16, 2.6, 13.8]} w={6} h={0.45} bg="#0277bd" fg="#ffffff" r={[0, Math.PI, 0]} />
        <Label text="ÍNDICE DE CALOR HOY: ALTO" p={[16, 2.05, 13.8]} w={4} h={0.35} bg="#ef6c00" fg="#ffffff" r={[0, Math.PI, 0]} />
        <Label text="⚠ MONTACARGAS EN OPERACIÓN · USE EL SENDERO PEATONAL" p={[-4, 4.5, -13.8]} w={9} h={0.6} bg="#fdd835" fg="#212121" />
        <ClickGround w={W} d={D} onPick={(x, z) => (world.route = [[x, z]])} />
      </StaticBatch>

      <Forklift quality={quality} />
      {/* trabajadora en alturas sobre el contenedor */}
      <group position={[12, 2.6, -11]} rotation={[0, -Math.PI / 2, 0]} userData={{ noBatch: true }}><Worker look={LOOK.yuranis} action="work" /></group>
      <Npc id="npc-bodega-ingrid" x={-14} z={8.4} face={Math.PI / 2} name="Ingrid Charris" role="Coordinadora de SST" shirt="#ffffff" look={LOOK.ingrid} onTalk={ingridTalk}
        marker={arlStep === 'none' ? { symbol: '!', color: '#f2b705' } : arlStep === 'fin' ? { symbol: '✓', color: '#2e7d32' } : null} />
      <Npc id="npc-bodega-wilfrido" x={-6} z={11} face={Math.PI} name="Wilfrido Mendoza" role="Brigadista" shirt="#c62828" look={LOOK.wilfrido}
        onTalk={() => say({ speaker: 'Wilfrido Mendoza', role: 'Brigadista de emergencias', lines: ['Soy de la brigada: primeros auxilios, evacuación y control de incendios. Nos capacitamos con la ARL.', 'Ante un accidente: zona segura, no mover a la persona si puede haber fractura, inmovilizar y pedir orientación a la línea de la ARL.'] })} />
      <Npc id="npc-bodega-eder" x={-7.2} z={8.8} face={0} name="Eder Rada" role="Operador de montacargas" shirt="#ff6f00" look={LOOK.eder}
        onTalk={() => say({ speaker: 'Eder Rada', role: 'Operador de montacargas certificado', lines: ['Antes de cada turno reviso frenos, pito, luces, llantas y horquillas. Si algo falla, no se opera.', 'Cinturón puesto, velocidad baja y carga baja. Y nunca llevo personas en las horquillas.', 'El peatón va por el sendero verde. El que se mete por el carril amarillo pone su vida en riesgo.'] })} />
      <Npc id="npc-bodega-luis" x={6.5} z={-1} face={-Math.PI / 2} name="Luis Ariza" role="Estibador" shirt="#1565c0" look={LOOK.luis} idleAction="work"
        onTalk={() => say({ speaker: 'Luis Ariza', role: 'Estibador', lines: ['Una caja de más de 25 kilos se levanta entre dos o con ayuda mecánica. Espalda recta, se dobla con las rodillas.', 'Las lesiones de espalda son de las más comunes en bodegas. La ARL nos hizo la escuela de espalda y ya casi no tenemos casos.'] })} />
      <Npc id="npc-bodega-yuranis" x={9.2} z={-4.6} face={Math.PI} name="Yuranis Pérez" role="Supervisora de trabajo en alturas" shirt="#fdd835" look={LOOK.yuranis}
        onTalk={() => say({ speaker: 'Yuranis Pérez', role: 'Supervisora de trabajo en alturas', lines: ['Arriba del contenedor estamos a más de 2 metros: eso ya es trabajo en alturas.', 'Se necesita curso certificado, permiso de trabajo firmado, arnés de cuerpo completo conectado a una línea de vida y un plan de rescate.', 'Una caída desde esta altura puede ser mortal. Sin permiso, nadie sube.'] })} />
      {showRamon && (
        <>
          <group position={[RAMON.x + 1.3, 0, RAMON.z - 0.8]} rotation={[0, 0.6, 0.3]} userData={{ noBatch: true }}><Prop def={{ type: 'pallet', x: 0, z: 0 }} /></group>
          <group position={[RAMON.x + 2, 0, RAMON.z]} userData={{ noBatch: true }}><Prop def={{ type: 'boxes', x: 0, z: 0 }} /></group>
          <Npc id="npc-bodega-ramon" x={RAMON.x} z={RAMON.z} face={0.4} name="Ramón Ospino" role="Auxiliar de bodega (accidentado)" shirt="#43a047" look={LOOK.ramon} onTalk={ramonTalk}
            marker={{ symbol: '✚', color: '#c62828' }} />
        </>
      )}
      <Marker x={0} z={D / 2 - 0.8} y={2.8} symbol="►" color="#90caf9" range={10} />
      <RouteMarker />
    </>
  );
}

/** Montacargas que va y viene por su carril y se detiene si hay una persona cerca. */
function Forklift({ quality }: { quality: string }) {
  const g = useRef<THREE.Group>(null!);
  const t = useRef(0);
  const v = useRef(1.6);
  const beep = useRef(0);
  useFrame((_, raw) => {
    if (!g.current) return;
    const dt = Math.min(raw, 0.1);
    const x = g.current.position.x, z = g.current.position.z;
    const near = Math.hypot(world.player.x - x, world.player.z - z) < 4.2;
    v.current += ((near ? 0 : 1.6) - v.current) * Math.min(1, dt * 4);
    t.current += dt * v.current;
    const L = 15, s = t.current % (2 * L), fwd = s < L, u = fwd ? s / L : 2 - s / L;
    g.current.position.set(-4, 0, 4.5 - u * L);
    g.current.rotation.y = fwd ? Math.PI / 2 : -Math.PI / 2;
    beep.current -= dt;
    if (near && beep.current <= 0 && quality !== 'baja') { beep.current = 1.2; sfx('tick'); }
  });
  return (
    <group ref={g} userData={{ noBatch: true }}>
      <Prop def={{ type: 'forklift', x: 0, z: 0 }} />
      <group position={[-0.4, 0.7, 0]} rotation={[0, Math.PI / 2, 0]}><Worker look={{ ...LOOK.eder, shirt: '#6d4c41', skin: '#8d5a3b' }} action="none" /></group>
      <B p={[1.5, 0.75, 0]} s={[1, 1, 1]} m={MAT.std('#c8a165', 0.85)} />
      <mesh geometry={GEO.sphere} material={MAT.emissive('#ff9800', 2)} position={[-0.4, 2.0, 0]} scale={[0.18, 0.18, 0.18]} />
    </group>
  );
}

function Worker({ look, action }: { look: HumanLook; action: 'work' | 'none' }) {
  const r = useRef<HumanHandle>(null);
  useEffect(() => { r.current?.setAction(action); }, [action]);
  return <Human ref={r} look={look} seed={3} />;
}
