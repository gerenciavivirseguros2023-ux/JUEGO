// Contenido de asesoría: casos de clientes de la agencia, simulacro de sismo y protección personal.
// Educativo y genérico; valores ilustrativos. No describe productos reales.
import type { LossItem } from '../claims';

export interface ClientCase {
  id: string;
  name: string;
  profile: string;
  needs: string[];
  options: string[]; // ramos disponibles para elegir
  required: string[]; // imprescindibles (obligatorios o esenciales)
  recommended: string[]; // recomendables
  notRelevant: string[]; // no aplican
  question: { prompt: string; options: { text: string; ok: boolean; why: string }[] };
  closing: string;
}

export const CLIENT_CASES: ClientCase[] = [
  {
    id: 'familia', name: 'Familia Gómez Rojas',
    profile: 'Pareja con dos hijos. Apartamento propio en un conjunto (propiedad horizontal) con crédito hipotecario, un carro particular y empleos formales.',
    needs: ['Proteger el carro y a terceros en la vía', 'Proteger los muebles y enseres del apartamento', 'Que la familia no quede con la deuda si falta quien paga el crédito'],
    options: ['soat', 'autos', 'hogar', 'vida-individual', 'accidentes-personales', 'trc', 'cumplimiento', 'rotura-maquinaria'],
    required: ['soat', 'autos', 'hogar', 'vida-individual'], recommended: ['accidentes-personales'], notRelevant: ['trc', 'cumplimiento', 'rotura-maquinaria'],
    question: { prompt: 'La copropiedad ya asegura los bienes comunes. ¿Qué le falta asegurar a la familia en su apartamento?', options: [
      { text: 'Nada: el seguro del conjunto cubre todo', ok: false, why: 'El seguro de la copropiedad cubre los bienes comunes; los contenidos del apartamento y sus mejoras privadas requieren un seguro de hogar propio.' },
      { text: 'Los contenidos y mejoras de su apartamento (seguro de hogar)', ok: true, why: 'Correcto: muebles, enseres y mejoras privadas se protegen con su propio seguro de hogar.' },
    ] },
    closing: 'Recomienda además revisar que el valor asegurado del hogar corresponda al valor real de los bienes.',
  },
  {
    id: 'tienda', name: 'Tienda de barrio Doña Rosa',
    profile: 'Tienda con una empleada, mercancía por unos $40 millones, nevera, caja registradora y atención en horario extendido.',
    needs: ['Incendio o daños en el local', 'Hurto de mercancía y dinero', 'Accidentes de la empleada', 'Lesiones de clientes dentro del local'],
    options: ['multirriesgo', 'sustraccion', 'arl', 'rce', 'lucro-cesante', 'trc', 'transporte-mercancias', 'ambiental'],
    required: ['multirriesgo', 'arl'], recommended: ['sustraccion', 'rce', 'lucro-cesante'], notRelevant: ['trc', 'transporte-mercancias', 'ambiental'],
    question: { prompt: 'Doña Rosa quiere asegurar la mercancía por $20 millones "para pagar menos", aunque tiene $40 millones. ¿Qué le explicas?', options: [
      { text: 'Está bien: le pagarán hasta $20 millones en cualquier caso', ok: false, why: 'No: con infraseguro, en una pérdida parcial la indemnización se reduce en proporción (aquí, a la mitad).' },
      { text: 'Debe asegurar por el valor real; si no, hay infraseguro y en este ejemplo se aplica la regla proporcional', ok: true, why: 'Correcto: asegurar por el valor real evita la regla proporcional.' },
    ] },
    closing: 'La ARL de la empleada es obligatoria para el empleador.',
  },
  {
    id: 'transportador', name: 'Don Luis, transportador independiente',
    profile: 'Dueño de un camión con el que transporta mercancía de varios clientes por carretera.',
    needs: ['Atender víctimas de accidentes', 'Daños al camión y a terceros', 'Pérdida o daño de la carga de sus clientes', 'Su propia protección si se accidenta'],
    options: ['soat', 'autos', 'transporte-mercancias', 'arl', 'accidentes-personales', 'hogar', 'ciber', 'trc'],
    required: ['soat', 'autos', 'transporte-mercancias'], recommended: ['arl', 'accidentes-personales'], notRelevant: ['hogar', 'ciber', 'trc'],
    question: { prompt: '¿El SOAT cubre la mercancía si el camión se vuelca?', options: [
      { text: 'Sí, el SOAT cubre todo lo del accidente', ok: false, why: 'El SOAT cubre a las personas lesionadas, no los vehículos ni las cargas.' },
      { text: 'No: la carga se protege con el seguro de transporte de mercancías', ok: true, why: 'Correcto.' },
    ] },
    closing: 'Verifica el contrato, la duración y la actividad para establecer si debe afiliarse al sistema de riesgos laborales. Ser independiente no determina por sí solo la respuesta.',
  },
  {
    id: 'copropiedad', name: 'Conjunto Residencial Los Cerezos',
    profile: 'Copropiedad de 120 apartamentos, con ascensores, portería, zonas comunes y un administrador que maneja las cuotas.',
    needs: ['Proteger la estructura y los bienes comunes ante incendio y terremoto', 'Responder por daños a visitantes', 'Protegerse de un mal manejo del dinero de las cuotas'],
    options: ['incendio', 'terremoto', 'rce', 'manejo', 'cumplimiento', 'transporte-mercancias', 'rc-profesional', 'accidentes-escolares'],
    required: ['incendio', 'terremoto'], recommended: ['rce', 'manejo'], notRelevant: ['cumplimiento', 'transporte-mercancias', 'rc-profesional', 'accidentes-escolares'],
    question: { prompt: '¿Es obligatorio asegurar los bienes comunes?', options: [
      { text: 'No, es opcional', ok: false, why: 'La Ley 675 de 2001 (art. 15) obliga a asegurar contra incendio y terremoto los bienes comunes susceptibles de ser asegurados.' },
      { text: 'Sí: contra incendio y terremoto (Ley 675 de 2001, art. 15)', ok: true, why: 'Correcto: y las indemnizaciones se destinan primero a la reconstrucción.' },
    ] },
    closing: 'Recomienda actualizar el avalúo para evitar infraseguro.',
  },
  {
    id: 'recicladores', name: 'Asociación de recicladores de oficio',
    profile: '40 recicladores asociados que trabajan en la calle con carretas; muchos ganan menos de un salario mínimo.',
    needs: ['Atención y prestaciones si se accidentan trabajando', 'Un apoyo económico de bajo costo ante accidentes o fallecimiento'],
    options: ['arl', 'accidentes-personales', 'vida-grupo', 'trc', 'ciber', 'rotura-maquinaria'],
    required: ['arl'], recommended: ['accidentes-personales', 'vida-grupo'], notRelevant: ['trc', 'ciber', 'rotura-maquinaria'],
    question: { prompt: '¿Cómo pueden acceder a protección de bajo costo?', options: [
      { text: 'Cada uno por su cuenta, sin opción grupal', ok: false, why: 'La afiliación colectiva a través de la asociación y los microseguros grupales reducen costos y trámites.' },
      { text: 'Afiliación colectiva a la ARL por la asociación y microseguros grupales de accidentes y vida', ok: true, why: 'Correcto: la asociación puede afiliar y contratar coberturas grupales.' },
    ] },
    closing: 'Los microseguros (accidentes personales, exequias, vida grupo) son coberturas sencillas y de bajo costo para poblaciones vulnerables.',
  },
];

// ---------------- Simulacro de sismo: copropiedad ----------------
export const QUAKE_LOSSES = (status: 'vigente' | 'vencida' | 'sin', infra: boolean, hogar: 'vigente' | 'sin'): { item: LossItem; status: 'vigente' | 'vencida' | 'sin' }[] => [
  { status, item: { id: 'bc', label: 'Daños en fachada, escaleras y zonas comunes del conjunto', line: 'terremoto', who: 'Copropiedad', amount: 420_000_000, sumInsured: infra ? 6_000_000_000 : 10_000_000_000, realValue: 10_000_000_000, deductible: { pct: 0.03, min: 15_000_000 }, uninsuredPayer: 'Los propietarios, con cuotas extraordinarias' } },
  { status, item: { id: 'asc', label: 'Ascensores averiados', line: 'terremoto', who: 'Copropiedad', amount: 90_000_000, sumInsured: infra ? 600_000_000 : 1_000_000_000, realValue: 1_000_000_000, deductible: { pct: 0.03, min: 15_000_000 }, uninsuredPayer: 'Los propietarios, con cuotas extraordinarias' } },
  { status: hogar, item: { id: 'cont', label: 'Muebles, televisor y enseres de un apartamento', line: 'hogar', who: 'Familia propietaria', amount: 14_000_000, deductible: { pct: 0.03, min: 1_000_000 }, uninsuredPayer: 'La familia, con sus ahorros' } },
];

// ---------------- Protección personal ----------------
export interface PersonalCover { id: string; label: string; monthly: number; mandatory?: string }
export const PERSONAL_COVERS: PersonalCover[] = [
  { id: 'eps', label: 'Salud: afiliación a EPS (sistema de salud)', monthly: 0, mandatory: 'Obligatoria (aporte según ingresos)' },
  { id: 'arl', label: 'ARL (riesgos laborales)', monthly: 0, mandatory: 'Obligatoria para empleados (la paga el empleador)' },
  { id: 'soat', label: 'SOAT de la moto', monthly: 0, mandatory: 'Obligatorio para circular' },
  { id: 'vida', label: 'Seguro de vida', monthly: 45_000 },
  { id: 'ap', label: 'Accidentes personales', monthly: 18_000 },
  { id: 'hogar', label: 'Seguro de hogar (contenidos)', monthly: 30_000 },
  { id: 'exequias', label: 'Exequias (microseguro)', monthly: 12_000 },
  { id: 'salud', label: 'Salud complementaria (voluntaria)', monthly: 120_000 },
];
export interface LifeEvent { id: string; title: string; cost: number; coveredBy: string[]; note: string }
export const LIFE_EVENTS: LifeEvent[] = [
  { id: 'hosp', title: 'Hospitalización por una apendicitis', cost: 9_000_000, coveredBy: ['eps', 'salud'], note: 'La EPS cubre la atención; la salud complementaria mejora acceso y comodidades (cuotas moderadoras y copagos aparte).' },
  { id: 'moto', title: 'Te caes en la moto y te fracturas una pierna', cost: 12_000_000, coveredBy: ['soat', 'ap'], note: 'El SOAT atiende la atención médica; accidentes personales te da un dinero adicional para tus gastos.' },
  { id: 'robo', title: 'Roban el televisor y el computador de tu casa', cost: 5_500_000, coveredBy: ['hogar'], note: 'El seguro de hogar puede cubrir el hurto según la póliza (deducible y exclusiones).' },
  { id: 'laboral', title: 'Accidente en el trabajo con 30 días de incapacidad', cost: 4_000_000, coveredBy: ['arl'], note: 'La ARL paga la atención y la incapacidad por accidente de trabajo.' },
  { id: 'funeral', title: 'Fallece un familiar cercano', cost: 6_500_000, coveredBy: ['exequias', 'vida'], note: 'El microseguro exequial cubre los servicios funerarios; el de vida, a los beneficiarios.' },
];
