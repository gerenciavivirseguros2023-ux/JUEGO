// Locales del centro comercial a los que se puede entrar: tiendas, oficinas de aseguradoras (ficticias)
// y consultorios. Cada local tiene interior, personal y un consejo de prevención o protección.
import * as THREE from 'three';
import { GEO, Label } from './kit';
import { MAT, Plant, rbox } from './furniture';
import { pbr } from './textures';
import { Prop } from './props';
import { Npc } from './common';
import type { HumanLook } from './Human';
import { useGame } from '../game/store';
import { INSURER_BY_ID } from '../game/content/insurers';
import type { Rect } from '../game/layout';

type V3 = [number, number, number];
const BOX = GEO.box;
const B = ({ p, s, m, shadow = true }: { p: V3; s: V3; m: THREE.Material; shadow?: boolean }) => <mesh geometry={BOX} material={m} position={p} scale={s} castShadow={shadow} receiveShadow />;

export const STORE_W = 8, STORE_D = 6, STORE_H = 4.6;

type Kind = 'drogueria' | 'ropa' | 'optica' | 'celulares' | 'panaderia' | 'aseguradora' | 'medico' | 'odontologia' | 'laboratorio';
export interface MallStoreDef {
  id: string; kind: Kind; name: string; color: string; insurer?: string;
  ox: number; oz: number; rot: number; // origen = centro del frente; el interior se extiende hacia -z local
  staff: { name: string; role: string; look: HumanLook; lines: string[] };
}

const L = (b: 'f' | 'm', shirt: string, extra: Partial<HumanLook> = {}): HumanLook => ({ body: b, outfit: 'casual', shirt, pants: '#263238', hair: b === 'f' ? '#3b2a1f' : '#121212', skin: '#c68e6a', hairStyle: b === 'f' ? 'recogido' : 'corto', ...extra });

export const MALL_STORES: MallStoreDef[] = [
  { id: 'drogueria', kind: 'drogueria', name: 'Droguería Vida Plena', color: '#00897b', ox: -24, oz: -18, rot: 0,
    staff: { name: 'Sandra Milena', role: 'Regente de farmacia', look: L('f', '#ffffff', { outfit: 'bata', skin: '#d9a77f' }), lines: [
      'Bienvenido a Droguería Vida Plena.',
      'Los medicamentos de venta con fórmula solo se entregan con prescripción. ¡No te automediques!',
      'En casa, guarda los medicamentos fuera del alcance de los niños y revisa las fechas de vencimiento.',
      'Una farmacia también gestiona riesgos: cadena de frío, incendio, hurto y la responsabilidad frente a los clientes.',
    ] } },
  { id: 'ropa', kind: 'ropa', name: 'Moda Urbana', color: '#212121', ox: -16, oz: -18, rot: 0,
    staff: { name: 'Kevin', role: 'Asesor de ventas', look: L('m', '#212121', { hairStyle: 'rapado', skin: '#8d5a3b' }), lines: [
      '¡Hola! Tenemos la nueva colección.',
      'La ropa es muy combustible: por eso la bodega tiene extintores, no hay enchufes sobrecargados y las salidas están despejadas.',
      'Un incendio o un hurto pueden cerrar un negocio pequeño: el seguro multirriesgo y el de lucro cesante ayudan a recuperarse, según la póliza.',
    ] } },
  { id: 'ceiba', kind: 'aseguradora', insurer: 'ceiba', name: 'Ceiba Seguros', color: '#1e5aa8', ox: -8, oz: -18, rot: 0,
    staff: { name: 'Mónica Duarte', role: 'Asesora · Ceiba Seguros (ficticia)', look: L('f', '#ffffff', { outfit: 'asesor', jacket: '#1e5aa8', hairStyle: 'largo', skin: '#e0b08a' }), lines: [] } },
  { id: 'optica', kind: 'optica', name: 'Óptica Visión Clara', color: '#37474f', ox: 0, oz: -18, rot: 0,
    staff: { name: 'Dr. Mauricio León', role: 'Optómetra', look: L('m', '#ffffff', { outfit: 'bata', hair: '#9e9e9e' }), lines: [
      'Bienvenido. Un examen visual al año es una buena práctica.',
      'En el trabajo, las gafas de seguridad protegen contra partículas, químicos y radiación: son elementos de protección personal obligatorios en muchas tareas.',
      'Y frente a las pantallas: aplica la regla 20-20-20, cada 20 minutos mira a 20 pies (6 m) durante 20 segundos.',
    ] } },
  { id: 'arrayan', kind: 'aseguradora', insurer: 'arrayan', name: 'Arrayán Seguros Generales', color: '#2e7d32', ox: 8, oz: -18, rot: 0,
    staff: { name: 'Andrés Galindo', role: 'Asesor · Arrayán (ficticia)', look: L('m', '#ffffff', { outfit: 'asesor', jacket: '#2e7d32', skin: '#a86f4c' }), lines: [] } },
  { id: 'celulares', kind: 'celulares', name: 'Celulares Conecta', color: '#283593', ox: 16, oz: -18, rot: 0,
    staff: { name: 'Daniela', role: 'Asesora de tecnología', look: L('f', '#283593', { hairStyle: 'largo', skin: '#f1c9a5' }), lines: [
      '¡Hola! ¿Buscas celular nuevo?',
      'Protege tus datos: usa contraseñas fuertes, activa la verificación en dos pasos y desconfía de mensajes que piden códigos o claves.',
      'Los negocios que manejan datos de clientes pueden considerar un ciberseguro; y para el equipo, un seguro contra hurto, según la póliza.',
    ] } },
  { id: 'panaderia', kind: 'panaderia', name: 'Panadería El Trigal', color: '#8d5524', ox: 24, oz: -18, rot: 0,
    staff: { name: 'Don Aurelio', role: 'Panadero', look: L('m', '#ffffff', { outfit: 'chef', hair: '#9e9e9e', beard: true }), lines: [
      '¡Pan calientico! ¿Un tinto con almojábana?',
      'En la panadería el mayor riesgo son las quemaduras con el horno y las bandejas: usamos guantes térmicos y mantenemos el piso seco.',
      'Todos mis trabajadores están afiliados a la ARL. Y el negocio tiene seguro multirriesgo para incendio y daños.',
    ] } },
  { id: 'medico', kind: 'medico', name: 'Consultorio Médico · Medicina general', color: '#0277bd', ox: -30, oz: -12, rot: Math.PI / 2,
    staff: { name: 'Dra. Paula Mejía', role: 'Médica general', look: L('f', '#ffffff', { outfit: 'bata', hairStyle: 'largo', skin: '#c68e6a' }), lines: [
      'Buenos días. La prevención también es salud: chequeos periódicos, vacunas al día y hábitos saludables.',
      'En Colombia la atención en salud la presta el sistema de salud a través de tu EPS; los seguros voluntarios de salud o de accidentes personales la complementan, según lo contratado.',
      'Si sufres un accidente de trabajo, repórtalo de inmediato a tu empleador y a la ARL: la atención y las prestaciones dependen de ese reporte.',
    ] } },
  { id: 'odontologia', kind: 'odontologia', name: 'Consultorio Odontológico Sonrisa Sana', color: '#00838f', ox: -30, oz: -4, rot: Math.PI / 2,
    staff: { name: 'Dr. Felipe Ruiz', role: 'Odontólogo', look: L('m', '#e0f7fa', { outfit: 'bata', skin: '#e0b08a' }), lines: [
      'Bienvenido. Cepíllate tres veces al día y visítanos dos veces al año.',
      'En el consultorio trabajamos con riesgo biológico: usamos guantes, tapabocas, careta, esterilizamos el instrumental y desechamos los cortopunzantes en guardianes.',
      'Los profesionales de la salud suelen contar con un seguro de responsabilidad civil profesional, según la póliza.',
    ] } },
  { id: 'laboratorio', kind: 'laboratorio', name: 'Laboratorio Clínico', color: '#6a1b9a', ox: -30, oz: 4, rot: Math.PI / 2,
    staff: { name: 'Lina Marcela', role: 'Bacterióloga', look: L('f', '#ffffff', { outfit: 'bata', hairStyle: 'recogido', skin: '#8d5a3b' }), lines: [
      'Hola. ¿Vienes por tus exámenes? Recuerda el ayuno si te lo indicaron.',
      'Aquí manejamos muestras biológicas: bioseguridad estricta, elementos de protección y manejo de residuos peligrosos.',
      'El personal de laboratorio debe estar afiliado a la ARL según su clase de riesgo y contar con esquema de vacunación.',
    ] } },
  { id: 'orquidea', kind: 'aseguradora', insurer: 'orquidea', name: 'Orquídea Seguros de Personas', color: '#8e24aa', ox: -30, oz: 12, rot: Math.PI / 2,
    staff: { name: 'Natalia Cárdenas', role: 'Asesora · Orquídea (ficticia)', look: L('f', '#ffffff', { outfit: 'asesor', jacket: '#8e24aa', hairStyle: 'largo', skin: '#d9a77f' }), lines: [] } },
];

/** Transforma un punto local del local (x, z) a coordenadas del centro comercial. */
export function toWorld(s: MallStoreDef, x: number, z: number): [number, number] {
  const c = Math.cos(s.rot), sn = Math.sin(s.rot);
  return [s.ox + x * c + z * sn, s.oz - x * sn + z * c];
}
function rectToWorld(s: MallStoreDef, x0: number, x1: number, z0: number, z1: number): Rect {
  const pts = [toWorld(s, x0, z0), toWorld(s, x1, z0), toWorld(s, x0, z1), toWorld(s, x1, z1)];
  return { x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])), z0: Math.min(...pts.map((p) => p[1])), z1: Math.max(...pts.map((p) => p[1])) };
}
/** Paredes laterales, frente con puerta y mostrador de cada local. */
export function storeColliders(): Rect[] {
  const r: Rect[] = [];
  const hw = STORE_W / 2;
  for (const s of MALL_STORES) {
    r.push(rectToWorld(s, -hw - 0.12, -hw + 0.12, -STORE_D, 0), rectToWorld(s, hw - 0.12, hw + 0.12, -STORE_D, 0));
    r.push(rectToWorld(s, -hw, -1.1, -0.12, 0.12), rectToWorld(s, 1.1, hw, -0.12, 0.12));
    r.push(rectToWorld(s, -2.4, 2.4, -4.1, -3.3)); // mostrador o escritorio
  }
  return r;
}

const colorsP = ['#e57373', '#64b5f6', '#ffd54f', '#81c784', '#ba68c8', '#ffb74d', '#4dd0e1'];

/** Mobiliario del interior según el tipo de local (coordenadas locales). */
function Interior({ s }: { s: MallStoreDef }) {
  const hw = STORE_W / 2;
  switch (s.kind) {
    case 'drogueria': return <>
      {[-hw + 0.45, hw - 0.45].map((x) => <group key={x} position={[x, 0, -2.8]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}><Prop def={{ type: 'shelfGoods', x: 0, z: 0 }} /></group>)}
      <B p={[0, 0.55, -3.7]} s={[4.6, 1.1, 0.7]} m={MAT.std('#eceff1', 0.4)} />
      <B p={[0, 1.6, -5.85]} s={[6, 2.6, 0.2]} m={MAT.std('#e0f2f1', 0.6)} />
      {Array.from({ length: 12 }, (_, i) => <B key={i} p={[-2.5 + (i % 6), 1.1 + Math.floor(i / 6) * 0.7, -5.65]} s={[0.6, 0.35, 0.3]} m={MAT.std(colorsP[i % 7], 0.6)} />)}
      <Label text="+ DROGUERÍA" p={[0, 3.2, -5.7]} w={2.6} h={0.4} bg="#00897b" fg="#fff" />
    </>;
    case 'ropa': return <>
      {[-2.4, 0, 2.4].map((x) => <group key={x} position={[x, 0, -1.6]}>
        <B p={[0, 1.6, 0]} s={[1.6, 0.04, 0.04]} m={MAT.std('#b0b6bb', 0.3, 0.8)} />
        {[-0.9, 0.9].map((dx) => <B key={dx} p={[dx * 0.85, 0.8, 0]} s={[0.04, 1.6, 0.04]} m={MAT.std('#b0b6bb', 0.3, 0.8)} />)}
        {Array.from({ length: 6 }, (_, i) => <B key={i} p={[-0.6 + i * 0.24, 1.15, 0]} s={[0.08, 0.85, 0.45]} m={MAT.fabric(colorsP[(i + x * 3 + 7) % 7])} />)}
      </group>)}
      <B p={[0, 0.5, -3.7]} s={[3, 1.0, 0.7]} m={MAT.std('#212121', 0.4)} />
      {[-2.6, 2.6].map((x) => <group key={x}><B p={[x, 1.2, -5.2]} s={[1.4, 2.4, 1.4]} m={MAT.fabric('#b0a090')} /><Label text="PROBADOR" p={[x, 2.6, -4.48]} w={1.2} h={0.22} bg="#212121" fg="#fff" /></group>)}
      <B p={[0, 1.4, -5.88]} s={[1.0, 2.0, 0.05]} m={MAT.std('#dfe7ec', 0.05, 0.9)} />
      <group position={[3.5, 0, -0.7]}><Prop def={{ type: 'extinguisher', x: 0, z: 0 }} /></group>
    </>;
    case 'optica': return <>
      {[-2, 2].map((x) => <group key={x}><B p={[x, 0.5, -1.8]} s={[1.6, 1.0, 0.8]} m={MAT.std('#eceff1', 0.4)} /><B p={[x, 1.15, -1.8]} s={[1.5, 0.3, 0.7]} m={MAT.glass('#cfe3ea', 0.3)} /></group>)}
      <B p={[0, 0.55, -3.7]} s={[3.6, 1.1, 0.7]} m={MAT.std('#cfd8dc', 0.4)} />
      <B p={[-2.6, 1.6, -5.85]} s={[1.0, 1.4, 0.05]} m={MAT.std('#ffffff', 0.5)} />
      <Label text="E  F P  T O Z  L P E D" p={[-2.6, 1.6, -5.8]} w={0.9} h={1.2} bg="#ffffff" fg="#111111" />
      <group position={[2.4, 0, -5.2]}><B p={[0, 0.5, 0]} s={[0.9, 1.0, 0.9]} m={MAT.std('#1565c0', 0.5)} /><B p={[0, 1.4, -0.3]} s={[0.3, 0.8, 0.3]} m={MAT.std('#90a4ae', 0.3, 0.6)} /></group>
    </>;
    case 'celulares': return <>
      {[-2.2, 2.2].map((x) => <group key={x}><B p={[x, 0.5, -1.6]} s={[1.8, 1.0, 1.0]} m={MAT.std('#fafafa', 0.3)} />{[-0.5, 0, 0.5].map((dx) => <B key={dx} p={[x + dx, 1.03, -1.6]} s={[0.22, 0.02, 0.4]} m={MAT.std('#111', 0.1, 0.4)} />)}</group>)}
      <B p={[0, 0.55, -3.7]} s={[3.6, 1.1, 0.7]} m={MAT.std('#283593', 0.4)} />
      <B p={[0, 2.0, -5.85]} s={[5, 1.8, 0.1]} m={MAT.emissive('#90caf9', 0.6)} shadow={false} />
      <Label text="TECNOLOGÍA · PROTEGE TUS DATOS" p={[0, 2.0, -5.78]} w={4.6} h={0.4} bg="#283593" fg="#fff" />
    </>;
    case 'panaderia': return <>
      <B p={[0, 0.55, -3.7]} s={[5, 1.1, 0.8]} m={MAT.std('#eceff1', 0.4)} />
      <B p={[0, 1.25, -3.7]} s={[4.8, 0.3, 0.7]} m={MAT.glass('#fff3e0', 0.3)} />
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} geometry={GEO.sphere} material={MAT.std('#d4a056', 0.7)} position={[-2 + (i % 5) * 1, 1.15, -3.85 + Math.floor(i / 5) * 0.3]} scale={[0.22, 0.1, 0.14]} />)}
      <B p={[0, 1.4, -5.6]} s={[2.4, 2.8, 0.7]} m={MAT.std('#616161', 0.4, 0.6)} />
      <B p={[0, 1.2, -5.24]} s={[1.6, 0.6, 0.02]} m={MAT.emissive('#ff8a3d', 1.2)} shadow={false} />
      {[-2.6, 2.6].map((x) => <group key={x} position={[x, 0, -1.4]}><Prop def={{ type: 'tableSet', x: 0, z: 0 }} /></group>)}
    </>;
    case 'aseguradora': {
      const ins = INSURER_BY_ID[s.insurer!];
      return <>
        <mesh geometry={rbox(4, 0.8, 1.0, 0.04)} material={MAT.std('#f5f5f5', 0.4)} position={[0, 0.4, -3.7]} castShadow />
        <B p={[0, 0.82, -3.7]} s={[4.1, 0.04, 1.1]} m={MAT.std(ins.color, 0.4)} />
        {[-1, 1].map((x) => <B key={x} p={[x, 1.1, -3.9]} s={[0.55, 0.36, 0.04]} m={MAT.emissive('#cfe3ff', 0.6)} />)}
        {[-1.2, 1.2].map((x) => <group key={x} position={[x, 0, -2.4]}><B p={[0, 0.45, 0]} s={[0.55, 0.08, 0.55]} m={MAT.std('#5a6e7a', 0.6)} /><B p={[0, 0.75, 0.25]} s={[0.55, 0.6, 0.06]} m={MAT.std('#5a6e7a', 0.6)} /></group>)}
        <B p={[0, 2.4, -5.88]} s={[6, 1.4, 0.05]} m={MAT.std(ins.color, 0.5)} />
        <Label text={ins.name.toUpperCase()} p={[0, 2.4, -5.84]} w={5.6} h={0.55} bg={ins.color} fg="#fff" />
        <Label text={ins.soat ? 'SOAT · AUTOS · PORTAFOLIO' : 'PORTAFOLIO DE SEGUROS'} p={[0, 1.75, -5.84]} w={3.4} h={0.3} bg="#ffffff" fg={ins.color} />
        <Plant p={[3.2, 0, -5.2]} size={1.1} pot="#5a5f63" />
      </>;
    }
    case 'medico': return <>
      <group position={[-2.2, 0, -4.4]} rotation={[0, Math.PI / 2, 0]}><Prop def={{ type: 'hospitalBed', x: 0, z: 0 }} /></group>
      <B p={[1.6, 0.4, -3.7]} s={[2.2, 0.8, 0.8]} m={MAT.std('#eceff1', 0.4)} />
      <B p={[1.6, 1.0, -3.85]} s={[0.5, 0.35, 0.04]} m={MAT.emissive('#cfe3ff', 0.6)} />
      <group position={[3.3, 0, -5.4]}><Prop def={{ type: 'handGel', x: 0, z: 0 }} /></group>
      <B p={[0, 1.9, -5.88]} s={[1.2, 0.9, 0.04]} m={MAT.std('#ffffff', 0.5)} />
      <Label text="LÁVATE LAS MANOS" p={[0, 1.9, -5.84]} w={1.1} h={0.3} bg="#ffffff" fg="#0277bd" />
      {[-2, -1].map((x) => <group key={x} position={[x + 3.6, 0, -1]}><B p={[0, 0.45, 0]} s={[0.5, 0.08, 0.5]} m={MAT.std('#90a4ae', 0.6)} /></group>)}
    </>;
    case 'odontologia': return <>
      <group position={[-1.2, 0, -4]}>
        <B p={[0, 0.5, 0]} s={[0.8, 0.5, 1.8]} m={MAT.std('#00acc1', 0.4)} />
        <B p={[0, 0.95, -0.75]} s={[0.8, 0.9, 0.2]} m={MAT.std('#00acc1', 0.4)} />
        <mesh geometry={GEO.cyl} material={MAT.std('#cfd8dc', 0.3, 0.7)} position={[0.8, 1.2, -0.4]} scale={[0.05, 2.4, 0.05]} />
        <mesh geometry={GEO.sphere} material={MAT.emissive('#ffffff', 1.4)} position={[0.5, 2.3, 0]} scale={[0.25, 0.12, 0.2]} />
      </group>
      <B p={[2.2, 0.45, -5.2]} s={[1.6, 0.9, 0.8]} m={MAT.std('#eceff1', 0.4)} />
      <group position={[3.2, 0, -4.2]}><Prop def={{ type: 'sharpsBin', x: 0, z: 0 }} /></group>
      <Label text="BIOSEGURIDAD" p={[0, 2.4, -5.84]} w={2} h={0.35} bg="#00838f" fg="#fff" />
    </>;
    case 'laboratorio': return <>
      <B p={[0, 0.45, -5.3]} s={[6.8, 0.9, 0.8]} m={MAT.std('#eceff1', 0.4)} />
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} geometry={GEO.cyl} material={MAT.std(['#e53935', '#8e24aa', '#1e88e5'][i % 3], 0.3)} position={[-2.5 + i * 0.5, 1.0, -5.3]} scale={[0.04, 0.2, 0.04]} />)}
      <B p={[1.8, 1.1, -5.3]} s={[0.8, 0.4, 0.5]} m={MAT.std('#cfd8dc', 0.3, 0.5)} />
      <group position={[-1.6, 0, -3]}><B p={[0, 0.45, 0]} s={[0.6, 0.08, 0.6]} m={MAT.std('#5c6bc0', 0.6)} /><B p={[0.4, 0.75, 0]} s={[0.1, 0.06, 0.6]} m={MAT.std('#5c6bc0', 0.6)} /></group>
      <group position={[3.2, 0, -4.2]}><Prop def={{ type: 'sharpsBin', x: 0, z: 0 }} /></group>
      <Label text="⚠ RIESGO BIOLÓGICO" p={[0, 2.4, -5.84]} w={2.4} h={0.35} bg="#ffd600" fg="#000" />
    </>;
  }
}

/** Local completo: frente de vidrio con puerta, letrero, interior y paredes. */
export function MallStore({ s }: { s: MallStoreDef }) {
  const hw = STORE_W / 2;
  const tint = s.kind === 'medico' || s.kind === 'odontologia' || s.kind === 'laboratorio' ? '#f3f7f8' : s.kind === 'aseguradora' ? '#eef1f4' : '#f6f2ea';
  return (
    <group position={[s.ox, 0, s.oz]} rotation={[0, s.rot, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -STORE_D / 2]} material={pbr(s.kind === 'ropa' || s.kind === 'aseguradora' ? 'wood' : 'porcelain', [3, 2], { tint })} receiveShadow><planeGeometry args={[STORE_W, STORE_D]} /></mesh>
      <B p={[0, STORE_H, -STORE_D / 2]} s={[STORE_W, 0.15, STORE_D]} m={MAT.std('#fafafa', 0.6)} />
      <B p={[0, STORE_H - 0.1, -STORE_D / 2]} s={[STORE_W * 0.6, 0.04, 0.4]} m={MAT.emissive('#fff6e0', 1.4)} shadow={false} />
      {[-hw, hw].map((x) => <B key={x} p={[x, STORE_H / 2, -STORE_D / 2]} s={[0.2, STORE_H, STORE_D]} m={MAT.std(tint, 0.8)} />)}
      <B p={[0, STORE_H / 2, -STORE_D]} s={[STORE_W, STORE_H, 0.2]} m={MAT.std(tint, 0.8)} />
      {/* frente de vidrio con puerta abierta al centro */}
      {[-1, 1].map((sx) => <B key={sx} p={[sx * (hw + 1.1) / 2, 1.5, 0]} s={[hw - 1.1, 3.0, 0.06]} m={MAT.glass('#cfe3ea', 0.22)} shadow={false} />)}
      <B p={[0, 3.3, 0]} s={[STORE_W, 0.6, 0.12]} m={MAT.std('#e8e4dc', 0.5)} />
      {[-1.1, 1.1].map((x) => <B key={x} p={[x, 1.5, 0]} s={[0.08, 3.0, 0.1]} m={MAT.blackMetal()} />)}
      <B p={[0, 4.0, 0.1]} s={[STORE_W - 0.2, 0.8, 0.15]} m={MAT.std(s.color, 0.4)} />
      <Label text={s.name} p={[0, 4.0, 0.19]} w={STORE_W - 0.6} h={0.6} bg={s.color} fg="#ffffff" />
      <Interior s={s} />
    </group>
  );
}

/** Personal de cada local (en coordenadas del centro comercial). */
export function StoreStaff() {
  const say = useGame((s) => s.say);
  return (
    <>
      {MALL_STORES.map((s) => {
        const [x, z] = toWorld(s, 0, -4.6);
        const talk = () => {
          if (s.kind === 'aseguradora') {
            const ins = INSURER_BY_ID[s.insurer!];
            say({
              speaker: s.staff.name, role: s.staff.role,
              lines: [`Bienvenido a ${ins.name}, ahora también en ${useGame.getState().exitTo?.mall ?? (useGame.getState().exitTo?.scene === 'barranquilla' ? 'Brisas del Caribe' : 'Guayacán Plaza')}. ${ins.profile}`],
              choices: [
                { text: ins.soat ? 'SOAT, seguro de autos y portafolio' : 'Ver nuestro portafolio', action: () => { useGame.setState({ dialog: null, insurerId: ins.id }); useGame.getState().openPanel('seguros'); } },
                { text: 'Comparar aseguradoras', action: () => { useGame.setState({ dialog: null }); useGame.getState().openPanel('insurers'); } },
                { text: 'Gracias', action: () => useGame.setState({ dialog: null }) },
              ],
            });
            return;
          }
          say({ speaker: s.staff.name, role: s.staff.role, lines: s.staff.lines });
        };
        return <Npc key={s.id} id={'npc-store-' + s.id} x={x} z={z} face={s.rot} name={s.staff.name} role={s.staff.role} shirt={s.staff.look.shirt ?? '#fff'} look={s.staff.look}
          marker={s.kind === 'aseguradora' ? { symbol: '$', color: s.color } : s.kind === 'medico' || s.kind === 'odontologia' || s.kind === 'laboratorio' ? { symbol: '+', color: s.color } : undefined}
          idleAction={s.kind === 'aseguradora' || s.kind === 'medico' ? 'work' : 'none'} onTalk={talk} />;
      })}
    </>
  );
}
