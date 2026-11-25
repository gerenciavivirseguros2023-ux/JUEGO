// Siniestro vial en la vía pública (escena en la ciudad): choque carro–motociclista con todo el
// procedimiento en el sitio: asegurar la escena, verificar heridos, llamar al 123, ambulancia (SOAT),
// agente de tránsito (IPAT y alcoholemia) y aviso a la aseguradora (seguro de autos).
import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Npc, useInteractable, Marker } from './common';
import { Prop, Puff } from './props';
import { Vehicle } from './vehicles';
import { Human, type HumanHandle } from './Human';
import { GEO, Label } from './kit';
import { MAT } from './furniture';
import { useGame } from '../game/store';
import { world } from '../game/world';
import { sfx, setSirenLevel } from '../game/audio';
import { ACCIDENT, STEP_INFO, type AccidentStep } from '../game/content/accident';

const [CX, CZ] = ACCIDENT.car;
const LANE_Z = -33.1;

export function setAccidentStep(step: AccidentStep) {
  useGame.setState({ accidentStep: step });
  const info = STEP_INFO[step];
  if (step !== 'fin') useGame.getState().setObjective(`${info.title}: ${info.text}`);
  else useGame.getState().setObjective(null);
  if (info.insurance) useGame.getState().showBanner('EL SEGURO EMPIEZA A ACTUAR', step === 'ambulancia' ? 'SOAT: atención de la víctima' : 'Seguro de autos: aviso del siniestro', 'info');
}

/** Vehículo que llega a la escena con sirena y se estaciona junto al andén. */
function Arriving({ kind, fromX, toX, active, onArrive }: { kind: 'ambulancia' | 'transito'; fromX: number; toX: number; active: boolean; onArrive: () => void }) {
  const g = useRef<THREE.Group>(null!);
  const st = useRef({ x: fromX, done: false });
  useEffect(() => { if (active) { st.current.x = fromX; st.current.done = false; } }, [active, fromX]);
  useFrame((_, rawDt) => {
    if (!g.current) return;
    const dt = Math.min(rawDt, 0.1);
    const o = st.current;
    g.current.visible = active;
    if (!active) return;
    if (!o.done) {
      const dir = Math.sign(toX - o.x);
      const dist = Math.abs(toX - o.x);
      o.x += dir * Math.min(dist, Math.max(2, Math.min(14, dist * 0.8)) * dt);
      if (Math.abs(toX - o.x) < 0.05) { o.done = true; onArrive(); }
    }
    g.current.position.set(o.x, 0, LANE_Z);
    g.current.rotation.y = toX > fromX ? Math.PI / 2 : -Math.PI / 2;
    if (kind === 'ambulancia') setSirenLevel(o.done ? 0 : 0.35);
  });
  return <group ref={g} userData={{ noBatch: true }} visible={false}><Vehicle kind={kind} flashing /></group>;
}

function Victim() {
  const h = useRef<HumanHandle>(null);
  useEffect(() => { h.current?.setAction('none'); }, []);
  return (
    <group position={[ACCIDENT.victim[0], 0.22, ACCIDENT.victim[1]]} rotation={[-Math.PI / 2, 0, 0.6]} userData={{ noBatch: true }}>
      <Human ref={h} look={{ body: 'm', outfit: 'casual', shirt: '#d32f2f', pants: '#263238', hair: '#121212', skin: '#a86f4c', helmet: false }} seed={3} />
    </group>
  );
}

export function AccidentScene() {
  const step = useGame((s) => s.accidentStep);
  const say = useGame((s) => s.say);
  const openPanel = useGame((s) => s.openPanel);
  const idx = ['llegar', 'asegurar', 'heridos', 'llamar', 'ambulancia', 'agente', 'aviso', 'liquidacion', 'fin'].indexOf(step);
  const blink = useRef<THREE.Group>(null!);
  useFrame((st) => { if (blink.current) blink.current.visible = idx >= 2 && Math.floor(st.clock.elapsedTime * 2.5) % 2 === 0; });
  useEffect(() => () => setSirenLevel(0), []);

  // interacciones del procedimiento
  useInteractable(step === 'asegurar' ? {
    id: 'acc-baul', x: CX - 2.6, z: CZ - 0.2, r: 2.4, label: 'Encender luces de parqueo y poner triángulos', kind: 'station', mapColor: '#d32f2f',
    action: () => { sfx('tick'); useGame.getState().toast('Escena señalizada: luces de parqueo y triángulos a 30 m', 'ok'); setAccidentStep('heridos'); },
  } : null, [step]);
  useInteractable(step === 'heridos' ? {
    id: 'acc-victima', x: ACCIDENT.victim[0], z: ACCIDENT.victim[1] - 1.4, r: 2.4, label: 'Revisar al motociclista (sin moverlo)', kind: 'station', mapColor: '#d32f2f',
    action: () => openPanel('accHeridos'),
  } : null, [step]);

  const driverTalk = () => {
    const st = useGame.getState().accidentStep;
    if (st === 'llegar') {
      say({ speaker: 'Don Ramiro Peña', role: 'Conductor involucrado · cliente de Vivir Seguros', lines: [
        '¡Ayúdeme, por favor! Iba despacio, el motociclista se metió por la derecha y no alcancé a frenar.',
        'Está en el piso y se queja de la pierna. ¿Qué hago? ¿Muevo el carro?',
      ], onDone: () => setAccidentStep('asegurar') });
      return;
    }
    if (st === 'aviso') { openPanel('accAviso'); return; }
    if (st === 'liquidacion') { openPanel('siniestroVial'); return; }
    if (st === 'fin') { say({ speaker: 'Don Ramiro Peña', role: 'Conductor', lines: ['Gracias por ayudarme. Ya entendí: primero la vida, luego la autoridad y después el seguro.'] }); return; }
    say({ speaker: 'Don Ramiro Peña', role: 'Conductor', lines: [STEP_INFO[st].text] });
  };

  return (
    <group>
      {/* vehículos y víctima */}
      <group position={[CX, 0, CZ]} rotation={[0, Math.PI / 2 + 0.28, 0]} userData={{ noBatch: true }}>
        <Vehicle kind="sedan" color="#90a4ae" />
        <group ref={blink}>{[-0.8, 0.8].map((x) => [2.2, -2.2].map((z) => <mesh key={x + ',' + z} position={[x, 0.75, z]}><sphereGeometry args={[0.1, 8, 6]} /><meshBasicMaterial color="#ffab00" /></mesh>))}</group>
      </group>
      <group position={[ACCIDENT.moto[0], 0.2, ACCIDENT.moto[1]]} rotation={[0, 0.9, Math.PI / 2.3]}><Prop def={{ type: 'motorbike', x: 0, z: 0 }} /></group>
      <mesh geometry={GEO.box} material={MAT.std('#f9c400', 0.5)} position={[ACCIDENT.moto[0] + 1.6, 0.25, ACCIDENT.moto[1] - 0.5]} scale={[0.5, 0.35, 0.45]} castShadow />
      <Label text="DOMICILIOS" p={[ACCIDENT.moto[0] + 1.6, 0.27, ACCIDENT.moto[1] - 0.27]} w={0.45} h={0.14} bg="#f9c400" fg="#111" />
      {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} geometry={GEO.box} material={MAT.glass('#cfe3ea', 0.6)} position={[CX + 2.4 + i * 0.25, 0.02, CZ + 0.6 - (i % 3) * 0.3]} rotation={[0, i, 0]} scale={[0.12, 0.01, 0.08]} />)}
      <Victim />
      {idx >= 2 && [CX - 9, CX - 16].map((x) => <group key={x} position={[x, 0, LANE_Z + 0.4]}><Prop def={{ type: 'cone', x: 0, z: 0 }} /></group>)}
      {idx >= 2 && <group position={[CX + 1.8, 0.7, CZ]}><Puff color="#cfcfcf" spread={0.4} rise={1.2} /></group>}
      <Npc id="npc-acc-conductor" x={ACCIDENT.driver[0]} z={ACCIDENT.driver[1]} face={0.3} name="Don Ramiro Peña" role="Conductor involucrado" shirt="#455a64"
        look={{ body: 'm', outfit: 'casual', shirt: '#455a64', pants: '#3e2723', hair: '#9e9e9e', skin: '#c68e6a', beard: true }}
        marker={step === 'llegar' || step === 'aviso' || step === 'liquidacion' ? { symbol: '!', color: '#d32f2f' } : undefined} onTalk={driverTalk} />
      {/* ambulancia y paramédico */}
      <Arriving kind="ambulancia" fromX={-70} toX={CX + 10} active={idx >= 4} onArrive={() => { sfx('door'); useGame.getState().showHelp('Llegó la ambulancia: habla con el paramédico.'); }} />
      {idx >= 4 && <Npc id="npc-acc-paramedico" x={ACCIDENT.victim[0] + 0.6} z={ACCIDENT.victim[1] - 1.6} face={Math.PI} name="Paramédica Johana" role="Atención prehospitalaria" shirt="#d32f2f"
        look={{ body: 'f', outfit: 'trabajo', shirt: '#ffffff', pants: '#c62828', vest: false, hairStyle: 'recogido', hair: '#2b1d14', skin: '#d9a77f', badge: true }}
        marker={step === 'ambulancia' ? { symbol: '+', color: '#d32f2f' } : undefined}
        onTalk={() => { if (useGame.getState().accidentStep === 'ambulancia') openPanel('accSoat'); else say({ speaker: 'Paramédica Johana', role: 'Atención prehospitalaria', lines: ['Lo estabilizamos y lo llevamos a la clínica. La atención se cobra al SOAT del vehículo.'] }); }} />}
      {/* agente de tránsito */}
      <Arriving kind="transito" fromX={95} toX={CX - 6} active={idx >= 5} onArrive={() => { sfx('door'); useGame.getState().showHelp('Llegó el agente de tránsito: habla con él.'); }} />
      {idx >= 5 && <Npc id="npc-acc-agente" x={CX - 4} z={ACCIDENT.driver[1] + 0.2} face={0} name="Agente Mosquera" role="Agente de tránsito" shirt="#2e5e3a"
        look={{ body: 'm', outfit: 'trabajo', shirt: '#2e5e3a', pants: '#263238', vest: true, hair: '#121212', skin: '#8d5a3b', badge: true }}
        marker={step === 'agente' ? { symbol: '!', color: '#2e7d32' } : undefined}
        onTalk={() => {
          if (useGame.getState().accidentStep !== 'agente') { say({ speaker: 'Agente Mosquera', role: 'Agente de tránsito', lines: ['El informe quedó levantado. Con él, la aseguradora puede tramitar la reclamación.'] }); return; }
          say({ speaker: 'Agente Mosquera', role: 'Agente de tránsito', lines: [
            'Buenas. Como hay un lesionado, no es un choque simple: los vehículos se quedan donde están hasta terminar el informe.',
            'Voy a levantar el Informe Policial de Accidente de Tránsito (IPAT) y a hacer la prueba de alcoholemia a los conductores.',
            'Documentos, por favor: licencia de conducción, licencia de tránsito y SOAT. Verifico en el RUNT que el SOAT esté vigente.',
            'Si el SOAT estuviera vencido o fuera falso, el vehículo se inmoviliza y la víctima igual se atiende: la ADRES paga y luego cobra al propietario.',
          ], onDone: () => setAccidentStep('aviso') });
        }} />}
      {step !== 'fin' && step !== 'llegar' && <Marker x={CX} z={CZ} y={3.2} symbol="⚠" color="#d32f2f" range={60} always />}
      {step === 'llegar' && <Marker x={CX} z={CZ} y={3.2} symbol="⚠" color="#d32f2f" range={80} always />}
    </group>
  );
}

// ---------------- Simulacro de sismo en la ciudad ----------------
export const MEETING_POINT: [number, number] = [-5, 22.5];
export function startQuake() {
  useGame.setState({ quake: 'shaking', panel: null });
  world.shake = 9;
  sfx('error');
  useGame.getState().showBanner('¡SISMO!', 'Agáchate, cúbrete y sujétate', 'info');
  useGame.getState().showHelp('Durante el temblor: agáchate, cúbrete y sujétate. Aléjate de ventanas y fachadas. Cuando termine, evacúa al punto de encuentro.');
}
export function QuakeDirector() {
  const quake = useGame((s) => s.quake);
  useFrame(() => {
    const st = useGame.getState();
    if (st.quake === 'shaking') {
      world.incident = { x: 10, z: 3, fx: 'polvo' };
      if (world.shake <= 0) {
        useGame.setState({ quake: 'evacuar' });
        world.incident = null;
        st.setObjective('Evacúa con calma al PUNTO DE ENCUENTRO frente al Centro Vivir Seguros (sigue la baliza).');
      }
    } else if (st.quake === 'evacuar' && !st.panel && Math.hypot(world.player.x - MEETING_POINT[0], world.player.z - MEETING_POINT[1]) < 4) {
      st.openPanel('sismo');
    }
  });
  return quake === 'evacuar' ? (
    <group>
      <Marker x={MEETING_POINT[0]} z={MEETING_POINT[1]} y={3} symbol="⛑" color="#2e7d32" range={200} always />
      <Label text="PUNTO DE ENCUENTRO" p={[MEETING_POINT[0], 2.2, MEETING_POINT[1] - 0.8]} w={2.4} h={0.4} bg="#2e7d32" fg="#fff" both />
    </group>
  ) : null;
}
