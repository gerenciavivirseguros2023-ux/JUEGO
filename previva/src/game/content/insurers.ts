// Aseguradoras FICTICIAS para la simulación. Sus nombres, colores y portafolios son inventados y
// representan, de forma genérica, los tipos de compañía que existen en el mercado colombiano
// (integrales, de seguros generales, de riesgos laborales y personas, cooperativas, de personas y
// empresariales). No usan logos ni marcas reales y no describen productos reales.
import { INSURANCE_BY_ID } from './insurance';

export interface Insurer {
  id: string;
  name: string;
  short: string;
  profile: string;
  color: string;
  accent: string;
  lines: string[]; // ids de la biblioteca genérica de ramos
  soat: boolean;
  autos: boolean;
  autoNotes?: string[];
  advisor: { name: string; look: 'f' | 'm' };
}

export const INSURERS: Insurer[] = [
  {
    id: 'ceiba', name: 'Ceiba Seguros', short: 'Ceiba', color: '#1e5aa8', accent: '#90caf9',
    profile: 'Grupo asegurador integral: seguros generales, de personas, salud y riesgos laborales para familias y empresas.',
    lines: ['soat', 'autos', 'hogar', 'multirriesgo', 'vida-individual', 'salud', 'arl', 'rce', 'ciber', 'transporte-mercancias'],
    soat: true, autos: true,
    autoNotes: ['Plan con responsabilidad civil, daños, hurto y asistencia en viaje (según la póliza).', 'Deducibles y exclusiones definidos en la póliza.'],
    advisor: { name: 'Laura Méndez', look: 'f' },
  },
  {
    id: 'arrayan', name: 'Arrayán Seguros Generales', short: 'Arrayán', color: '#2e7d32', accent: '#a5d6a7',
    profile: 'Compañía de seguros generales con experiencia en SOAT, cumplimiento para contratos y responsabilidad civil.',
    lines: ['soat', 'autos', 'cumplimiento', 'rce', 'manejo', 'trc', 'rc-transporte-pasajeros'],
    soat: true, autos: true,
    autoNotes: ['Plan básico de responsabilidad civil y pérdida total, o plan completo con pérdidas parciales (según la póliza).'],
    advisor: { name: 'Andrés Galindo', look: 'm' },
  },
  {
    id: 'frailejon', name: 'Frailejón Riesgos Laborales y Vida', short: 'Frailejón', color: '#00838f', accent: '#80deea',
    profile: 'Entidad especializada en riesgos laborales y seguros de personas para empleadores y trabajadores.',
    lines: ['arl', 'vida-grupo', 'accidentes-personales', 'accidentes-escolares', 'vida-individual'],
    soat: false, autos: false,
    advisor: { name: 'Marcela Rojas', look: 'f' },
  },
  {
    id: 'guadua', name: 'Guadua Seguros Cooperativos', short: 'Guadua', color: '#6d4c41', accent: '#d7ccc8',
    profile: 'Aseguradora de origen cooperativo para pequeñas empresas, comercios, hogares y el sector solidario.',
    lines: ['soat', 'autos', 'multirriesgo', 'incendio', 'terremoto', 'sustraccion', 'hogar', 'vida-grupo', 'equipo-electronico'],
    soat: true, autos: true,
    autoNotes: ['Plan para vehículos de trabajo y familiares con asistencia (según la póliza).'],
    advisor: { name: 'Jhon Fredy Ospina', look: 'm' },
  },
  {
    id: 'orquidea', name: 'Orquídea Seguros de Personas', short: 'Orquídea', color: '#8e24aa', accent: '#e1bee7',
    profile: 'Compañía de seguros de personas: vida, salud y accidentes para individuos, familias y colectivos.',
    lines: ['vida-individual', 'vida-grupo', 'salud', 'accidentes-personales', 'accidentes-escolares'],
    soat: false, autos: false,
    advisor: { name: 'Natalia Cárdenas', look: 'f' },
  },
  {
    id: 'cordillera', name: 'Cordillera Seguros Empresariales', short: 'Cordillera', color: '#37474f', accent: '#b0bec5',
    profile: 'Seguros para grandes riesgos: ingeniería, maquinaria, transporte, responsabilidad profesional, ambiental y cibernética.',
    lines: ['trc', 'trm', 'rotura-maquinaria', 'lucro-cesante', 'ambiental', 'transporte-mercancias', 'rc-profesional', 'ciber', 'cumplimiento'],
    soat: false, autos: false,
    advisor: { name: 'Sergio Valencia', look: 'm' },
  },
];

export const INSURER_BY_ID = Object.fromEntries(INSURERS.map((i) => [i.id, i])) as Record<string, Insurer>;

export const INSURERS_NOTE =
  'Aseguradoras ficticias creadas para esta simulación educativa: cualquier parecido con entidades reales es coincidencia. Los portafolios son genéricos; para conocer productos reales consulta a un intermediario autorizado como Vivir Seguros.';

export const lineName = (id: string) => INSURANCE_BY_ID[id]?.name ?? id;
