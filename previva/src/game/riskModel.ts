// Modelo educativo de valoración de riesgos.
// Simplificación didáctica inspirada en la lógica de la GTC 45 (probabilidad x consecuencia).
// NO sustituye una evaluación técnica formal realizada por personal competente.
import type { ControlLevel, HazardCategory, Level3 } from './types';

export const PROB_LABELS: Record<Level3, string> = { 1: 'Baja', 2: 'Media', 3: 'Alta' };
export const PROB_HELP: Record<Level3, string> = {
  1: 'Poco probable: existen controles y la exposición es ocasional.',
  2: 'Posible: la situación puede ocurrir algunas veces; los controles son parciales.',
  3: 'Probable: la exposición es frecuente y no hay controles efectivos.',
};
export const CONS_LABELS: Record<Level3, string> = { 1: 'Leve', 2: 'Grave', 3: 'Muy grave' };
export const CONS_HELP: Record<Level3, string> = {
  1: 'Lesión menor sin incapacidad o daño material pequeño, fácil de recuperar.',
  2: 'Lesión con incapacidad, daño material importante o interrupción parcial.',
  3: 'Lesión permanente o mortal, varias personas afectadas o interrupción prolongada.',
};

export type RiskLevel = 'Bajo' | 'Medio' | 'Alto' | 'Crítico';

export function riskValue(p: Level3, c: Level3): number {
  return p * c;
}

export function riskLevel(p: Level3, c: Level3): RiskLevel {
  const v = p * c;
  if (v >= 9) return 'Crítico';
  if (v >= 6) return 'Alto';
  if (v >= 3) return 'Medio';
  return 'Bajo';
}

export const LEVEL_ORDER: RiskLevel[] = ['Bajo', 'Medio', 'Alto', 'Crítico'];

export const LEVEL_ACTION: Record<RiskLevel, string> = {
  Bajo: 'Mantener controles y vigilar periódicamente.',
  Medio: 'Mejorar controles en un plazo definido.',
  Alto: 'Intervenir con prioridad; restringir la actividad hasta controlar.',
  Crítico: 'Intervención inmediata; suspender la actividad expuesta hasta controlar.',
};

export const LEVEL_COLOR: Record<RiskLevel, string> = {
  Bajo: '#2e9d57',
  Medio: '#d8a514',
  Alto: '#e46a1b',
  Crítico: '#c62828',
};

export const CONTROL_LABEL: Record<ControlLevel, string> = {
  eliminacion: '1. Eliminación',
  sustitucion: '2. Sustitución',
  ingenieria: '3. Control de ingeniería',
  administrativo: '4. Control administrativo',
  epp: '5. Elemento de protección personal',
  inadecuado: 'Medida inadecuada',
};

export const CONTROL_RANK: Record<ControlLevel, number> = {
  eliminacion: 5,
  sustitucion: 4,
  ingenieria: 3,
  administrativo: 2,
  epp: 1,
  inadecuado: 0,
};

export const CATEGORY_INFO: Record<HazardCategory, { name: string; desc: string }> = {
  locativo: { name: 'Locativo', desc: 'Condiciones de pisos, superficies, orden y aseo, almacenamiento y estructuras que pueden causar caídas o golpes.' },
  electrico: { name: 'Eléctrico', desc: 'Contacto directo o indirecto con energía eléctrica, cortocircuitos y arcos eléctricos.' },
  mecanico: { name: 'Mecánico', desc: 'Partes móviles de máquinas, herramientas, proyección de partículas y atrapamientos.' },
  fisico: { name: 'Físico', desc: 'Ruido, vibración, iluminación, temperaturas extremas y radiaciones.' },
  quimico: { name: 'Químico', desc: 'Polvos, gases, vapores, líquidos y sustancias peligrosas.' },
  biologico: { name: 'Biológico', desc: 'Virus, bacterias, hongos, fluidos corporales y residuos con riesgo biológico.' },
  biomecanico: { name: 'Biomecánico', desc: 'Posturas, movimientos repetitivos, esfuerzos y manipulación de cargas.' },
  psicosocial: { name: 'Psicosocial', desc: 'Carga mental, jornadas, organización del trabajo y condiciones de la tarea.' },
  alturas: { name: 'Trabajo en alturas', desc: 'Exposición a caídas de un nivel a otro (en Colombia, la regulación se activa desde 2,0 m).' },
  publico: { name: 'Público', desc: 'Hurto, atracos, situaciones de orden público y acceso no autorizado.' },
  transito: { name: 'Tránsito', desc: 'Accidentes de tránsito, maquinaria en movimiento y desplazamientos.' },
  tecnologico: { name: 'Tecnológico', desc: 'Explosión, fugas, derrames y fallas de equipos críticos.' },
  natural: { name: 'Fenómenos naturales', desc: 'Sismos, inundaciones, deslizamientos, vendavales y tormentas eléctricas.' },
  incendio: { name: 'Incendio', desc: 'Materiales combustibles, fuentes de calor e ignición y fallas en sistemas de extinción.' },
  informacion: { name: 'Información y ciberseguridad', desc: 'Accesos no autorizados, filtración de datos personales y ataques informáticos.' },
  ambiental: { name: 'Ambiental', desc: 'Afectación al agua, aire, suelo y comunidades vecinas.' },
  continuidad: { name: 'Continuidad del negocio', desc: 'Eventos que detienen la operación y afectan ingresos, clientes y empleos.' },
};

export const METHOD_STEPS = [
  { n: 1, name: 'Explorar', desc: 'Ingresa a las instalaciones, conversa con las personas y entiende la operación.' },
  { n: 2, name: 'Identificar', desc: 'Inspecciona objetos y situaciones; distingue un peligro real de una buena práctica.' },
  { n: 3, name: 'Valorar', desc: 'Estima probabilidad y consecuencia para obtener un nivel de riesgo educativo.' },
  { n: 4, name: 'Prevenir', desc: 'Elige controles priorizando: eliminación, sustitución, ingeniería, administrativos y EPP.' },
  { n: 5, name: 'Proteger', desc: 'Relaciona ramos de seguros que podrían ayudar con las consecuencias económicas del riesgo residual.' },
  { n: 6, name: 'Informar', desc: 'Prioriza hallazgos, toma decisiones responsables y genera el informe.' },
];
