// Oficina de seguros (genérica, sin marca de ninguna aseguradora): compra del SOAT y oferta de seguro de autos.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Label, GEO } from './kit';
import { StaticBatch } from './batch';
import { Lights, Npc, useInteractable, Marker, ClickGround, RouteMarker } from './common';
import { IndoorEnvironment } from './environment';
import { pbr } from './textures';
import { Desk, OfficeChair, SideChair, Plant, InfoScreen, PendantLamp, CityWindow, SlidingDoor, MAT } from './furniture';
import { setColliders, world } from '../game/world';
import { useGame } from '../game/store';
import { sfx } from '../game/audio';
import { OFFICE_DOOR } from './cityDrive';
import { INSURER_BY_ID, lineName } from '../game/content/insurers';

const W = 14, D = 10, H = 3.2;

export default function InsuranceOffice() {
  const walls = useRef<THREE.Group>(null!);
  const goScene = useGame((s) => s.goScene);
  const say = useGame((s) => s.say);
  const ins = INSURER_BY_ID[useGame((s) => s.insurerId)] ?? INSURER_BY_ID.ceiba;
  const adv = ins.advisor;
  useEffect(() => {
    setColliders([
      { x0: -W / 2 - 0.3, x1: W / 2 + 0.3, z0: -D / 2 - 0.3, z1: -D / 2 },
      { x0: -W / 2 - 0.3, x1: -1.6, z0: D / 2, z1: D / 2 + 0.3 }, { x0: 1.6, x1: W / 2 + 0.3, z0: D / 2, z1: D / 2 + 0.3 },
      { x0: -W / 2 - 0.3, x1: -W / 2, z0: -D / 2, z1: D / 2 }, { x0: W / 2, x1: W / 2 + 0.3, z0: -D / 2, z1: D / 2 },
      { x0: -4.6, x1: 4.6, z0: -2.2, z1: -1.2 }, // mostrador
      { x0: -6.4, x1: -3.6, z0: 1.4, z1: 3.6 },
    ]);
    world.bounds = { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2 + 1 };
    world.occluders = walls.current ? [...walls.current.children] : [];
    return () => { setColliders([]); world.occluders = []; };
  }, []);
  useInteractable({ id: 'office-exit', x: 0, z: D / 2 - 0.8, r: 2.2, label: 'Salir a la calle', kind: 'exit', mapColor: '#90caf9', action: () => { sfx('door'); const ex = useGame.getState().exitTo; if (ex) { void goScene(ex.scene, ex); return; } void goScene('city', useGame.getState().officeReturn ?? { x: OFFICE_DOOR[0], z: OFFICE_DOOR[1] - 2, yaw: Math.PI }); } }, []);

  const talk = () => {
    const st = useGame.getState();
    if (!ins.soat) {
      say({
        speaker: adv.name, role: `Asesor(a) comercial · ${ins.name}`,
        lines: [`Bienvenido a ${ins.name}. ${ins.profile}`, 'Aquí no expedimos SOAT ni seguros de autos. Te muestro nuestro portafolio y dónde puedes adquirir el SOAT.'],
        onDone: () => useGame.getState().openPanel('seguros'),
      });
      return;
    }
    if (st.drive.soat && st.drive.autoPolicy !== null) {
      say({ speaker: adv.name, role: `Asesor(a) comercial · ${ins.name}`, lines: ['Ya tienes tu SOAT vigente. Recuerda revisar su fecha de vencimiento y llevar tus documentos al día. ¡Buen viaje!'], onDone: () => useGame.getState().openPanel('seguros') });
      return;
    }
    say({
      speaker: adv.name, role: `Asesor(a) comercial · ${ins.name}`,
      lines: st.drive.soat
        ? [`Bienvenido a ${ins.name}. Veo que ya tienes el SOAT vigente.`, 'Te cuento sobre nuestro seguro de autos voluntario.']
        : [`Bienvenido a ${ins.name}. ¿En qué te puedo ayudar?`, 'Veo que el SOAT de tu vehículo está vencido. Es obligatorio para circular en Colombia.', 'Te explico qué cubre y lo expedimos de inmediato.'],
      onDone: () => useGame.getState().openPanel('seguros'),
    });
  };

  const plaster = pbr('plaster', [4, 1]);
  return (
    <StaticBatch>
      <IndoorEnvironment intensity={0.85} background="#1a201d" />
      <Lights indoor size={20} />
      <pointLight position={[0, 2.8, -1]} intensity={14} distance={14} decay={1.6} color="#fff1dc" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={pbr('porcelain', [W / 1.2, D / 1.2])}><planeGeometry args={[W, D]} /></mesh>
      <group ref={walls}>
        <mesh geometry={GEO.box} material={plaster} position={[0, H / 2, -D / 2]} scale={[W, H, 0.3]} receiveShadow />
        <mesh geometry={GEO.box} material={plaster} position={[-W / 2, H / 2, 0]} scale={[0.3, H, D]} receiveShadow />
        <mesh geometry={GEO.box} material={plaster} position={[W / 2, H / 2, 0]} scale={[0.3, H, D]} receiveShadow />
        <mesh geometry={GEO.box} material={plaster} position={[-4.35, H / 2, D / 2]} scale={[5.3, H, 0.3]} receiveShadow />
        <mesh geometry={GEO.box} material={plaster} position={[4.35, H / 2, D / 2]} scale={[5.3, H, 0.3]} receiveShadow />
      </group>
      <mesh geometry={GEO.box} material={MAT.std(ins.color, 0.5)} position={[0, H - 0.5, -D / 2 + 0.17]} scale={[7, 0.9, 0.04]} />
      <Label text={ins.name.toUpperCase() + (ins.soat ? ' · SOAT · AUTOS' : '')} p={[0, H - 0.5, -D / 2 + 0.2]} w={6.6} h={0.6} bg={ins.color} fg="#ffffff" />
      {/* mostrador con dos puestos de atención */}
      <mesh geometry={GEO.box} material={pbr('woodDark', [3, 0.5])} position={[0, 0.55, -1.7]} scale={[9, 1.1, 0.9]} castShadow receiveShadow />
      <mesh geometry={GEO.box} material={pbr('marble', [3, 0.3])} position={[0, 1.12, -1.7]} scale={[9.2, 0.05, 1.05]} castShadow />
      <Desk p={[-2, 0, -3.3]} rot={0} screenColor={ins.color} />
      <Desk p={[2.6, 0, -3.3]} rot={0} screenColor={ins.color} />
      <OfficeChair p={[-2, 0, -2.6]} rot={Math.PI} />
      {[-2.6, -1.4, 2, 3.2].map((x) => <SideChair key={x} p={[x, 0, -0.6]} rot={Math.PI} color="#5a6e7a" />)}
      <Npc key={ins.id} id="npc-asesora" x={-2} z={-2.5} face={0} name={adv.name} role={`Asesor(a) · ${ins.short}`} shirt="#ffffff" onTalk={talk}
        marker={{ symbol: '$', color: ins.color }}
        look={adv.look === 'f'
          ? { body: 'f', outfit: 'asesor', shirt: '#ffffff', jacket: ins.color, pants: '#2b2b30', hair: '#4a3222', hairStyle: 'largo', skin: '#d9a77f', badge: true }
          : { body: 'm', outfit: 'asesor', shirt: '#ffffff', jacket: ins.color, pants: '#263238', hair: '#1a1410', skin: '#c68e6a', badge: true }} />
      <Npc id="npc-asesor2" x={2.6} z={-2.5} face={0} name="Jorge Pérez" role="Asesor comercial" shirt="#e8eef5" idleAction="work"
        look={{ body: 'm', outfit: 'asesor', shirt: '#e8eef5', jacket: '#37474f', pants: '#263238', hair: '#121212', skin: '#a86f4c', badge: true }}
        onTalk={() => say({ speaker: 'Jorge Pérez', role: 'Asesor comercial', lines: [`Te atiende ${adv.name}. Recuerda: el SOAT es obligatorio y el seguro de autos es voluntario. Compara coberturas, deducibles y exclusiones antes de decidir.`] })} />
      {/* sala de espera */}
      {[2.2, 3.2].map((z) => [-6, -5, -4].map((x) => <SideChair key={`${x}${z}`} p={[x, 0, z]} rot={Math.PI / 2} color="#7d8a95" />))}
      <InfoScreen p={[W / 2 - 0.2, 1.7, 0.5]} rot={-Math.PI / 2} w={2.4} h={1.35} interval={5000} draw={(g, w, h, t) => drawInfo(g, w, h, t, ins)} />
      <CityWindow p={[-4.3, 0, D / 2 - 0.17]} rot={Math.PI} w={4} h={1.9} sill={0.6} />
      <CityWindow p={[4.3, 0, D / 2 - 0.17]} rot={Math.PI} w={4} h={1.9} sill={0.6} />
      <Plant p={[-W / 2 + 0.6, 0, -D / 2 + 0.6]} size={1.2} />
      <Plant p={[W / 2 - 0.6, 0, D / 2 - 0.7]} size={1.1} />
      {[-2, 2.6].map((x) => <PendantLamp key={x} p={[x, H, -1.7]} len={0.9} />)}
      <SlidingDoor p={[0, 0, D / 2 - 0.02]} w={3.2} h={2.4} />
      <Marker x={0} z={D / 2 - 0.3} y={2.7} symbol="⇩" color="#1565c0" range={3.5} />
      <ClickGround w={W} d={D} onPick={(x, z) => (world.route = [[x, z]])} />
      <RouteMarker />
    </StaticBatch>
  );
}

function drawInfo(g: CanvasRenderingContext2D, W: number, H: number, tick: number, ins: { name: string; color: string; lines: string[]; soat: boolean }) {
  const port = ins.lines.slice(0, 5).map(lineName).map((n) => n.split(' — ')[0].split(' (')[0]);
  const slides = [
    [ins.name.toUpperCase(), 'Nuestro portafolio:', ...port.slice(0, 3)],
    ...(ins.soat ? [['SOAT', 'Obligatorio para circular.', 'Atiende a las víctimas de accidentes', 'de tránsito: conductor, pasajeros y peatones.']] : []),
    ['ANTES DE CONDUCIR', 'Licencia, licencia de tránsito,', 'SOAT y revisión técnico-mecánica', '(cuando aplique) al día.'],
  ];
  const s = slides[tick % slides.length];
  g.fillStyle = '#0f1a2a'; g.fillRect(0, 0, W, H);
  g.fillStyle = ins.color; g.fillRect(0, 0, W, 80);
  g.fillStyle = '#fff'; g.font = '800 40px system-ui'; g.fillText(s[0], 30, 56, W - 60);
  g.font = '600 34px system-ui'; s.slice(1).forEach((l, i) => g.fillText(l, 30, 150 + i * 56, W - 60));
}
