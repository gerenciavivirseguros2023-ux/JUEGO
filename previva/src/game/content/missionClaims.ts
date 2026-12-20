// Siniestros de las misiones: qué pasa si el peligro identificado se materializa. Valores ilustrativos.
import type { LossItem } from '../claims';

type Loss = LossItem & { fixed?: boolean };
export interface MissionClaim {
  title: string;
  story: string;
  /** zona de la misión que origina el siniestro (sus controles definen si hubo prevención) */
  spotId: string;
  /** reducción de la pérdida cuando el jugador propuso controles adecuados */
  preventionCut: number;
  /** efecto visual en el escenario */
  fx: 'fuego' | 'polvo' | 'agua' | 'ninguno';
  losses: Loss[];
  lessons: string[];
}

const ded = (pct: number, min: number) => ({ pct, min });

export const MISSION_CLAIMS: Record<string, MissionClaim> = {
  hotel: {
    title: 'Incendio en la cocina del hotel', spotId: 'h3', preventionCut: 0.75, fx: 'fuego',
    story: 'Un sábado en la noche, la grasa acumulada en la campana se incendia mientras la freidora está encendida. El fuego daña la cocina, el humo llega al restaurante y el hotel debe cerrar el área por 20 días. Un cocinero sufre quemaduras.',
    losses: [
      { id: 'inc', label: 'Daños a la cocina, la campana y los equipos', line: 'incendio', who: 'Hotel', amount: 180_000_000, sumInsured: 120_000_000, realValue: 200_000_000, deductible: ded(0.05, 3_000_000), guarantee: { text: 'mantener extintores operativos e inspeccionados y limpiar periódicamente las campanas', met: false } },
      { id: 'lc', label: 'Pérdida de utilidad amparada por el cierre del restaurante (20 días)', line: 'lucro-cesante', who: 'Hotel', amount: 95_000_000, deductible: ded(0, 0) },
      { id: 'arl', label: 'Atención e incapacidad del cocinero quemado', line: 'arl', who: 'Trabajador', amount: 7_500_000, fixed: true },
      { id: 'rce', label: 'Reclamaciones de huéspedes afectados por el humo', line: 'rce', who: 'Terceros (huéspedes)', amount: 22_000_000, deductible: ded(0.1, 2_000_000) },
    ],
    lessons: [
      'Garantía: muchas pólizas exigen condiciones de seguridad (extintores, limpieza de campanas). Si no se cumplen, la aseguradora puede negar la indemnización.',
      'Infraseguro: si el valor asegurado es menor que el valor real, la indemnización se reduce en la misma proporción. Actualiza los valores asegurados.',
      'Revisa si se contrató lucro cesante, la causa cubierta, la utilidad asegurable y el período pactado.',
    ],
  },
  mina: {
    title: 'Derrumbe en la bocamina', spotId: 'm1', preventionCut: 0.85, fx: 'polvo',
    story: 'Después de una noche de lluvias, cae parte del techo de la bocamina. Dos trabajadores quedan atrapados y son rescatados con lesiones; uno queda con incapacidad permanente parcial. La operación se suspende 45 días.',
    losses: [
      { id: 'arl', label: 'Atención, rehabilitación e incapacidades de los trabajadores', line: 'arl', who: 'Trabajadores', amount: 85_000_000, fixed: true },
      { id: 'vg', label: 'Auxilio adicional pactado para los trabajadores (vida grupo)', line: 'vida-grupo', who: 'Trabajadores y familias', amount: 40_000_000 },
      { id: 'rm', label: 'Daños a la excavadora y a la banda transportadora', line: 'rotura-maquinaria', who: 'Mina', amount: 160_000_000, deductible: ded(0.1, 10_000_000), exclusion: undefined },
      { id: 'lc', label: 'Producción perdida durante la suspensión', line: 'lucro-cesante', who: 'Mina', amount: 320_000_000, deductible: ded(0, 0) },
    ],
    lessons: [
      'La ARL es obligatoria: atiende a los trabajadores, pero el empleador también puede responder si hubo culpa por no aplicar el sostenimiento y la prevención.',
      'La rotura de maquinaria suele cubrir daños accidentales internos; el daño por derrumbe depende de la póliza (todo riesgo o daños materiales).',
    ],
  },
  construccion: {
    title: 'Caída de altura y caída de objetos sobre el andén', spotId: 'c1', preventionCut: 0.9, fx: 'polvo',
    story: 'Un trabajador cae desde el andamio sin barandas y, en el mismo evento, caen tablas sobre un peatón en el andén. La obra se detiene y el contratante revisa el cumplimiento del contrato.',
    losses: [
      { id: 'arl', label: 'Atención e incapacidad del trabajador', line: 'arl', who: 'Trabajador', amount: 60_000_000, fixed: true },
      { id: 'rce', label: 'Lesiones del peatón y daños a un carro estacionado', line: 'rce', who: 'Terceros', amount: 75_000_000, deductible: ded(0.1, 5_000_000) },
      { id: 'trc', label: 'Daños a la obra (andamio y estructura)', line: 'trc', who: 'Constructora', amount: 48_000_000, deductible: ded(0.1, 5_000_000) },
      { id: 'cum', label: 'Multa por retraso en la entrega (incumplimiento del contrato)', line: 'cumplimiento', who: 'Contratante', amount: 90_000_000, exclusion: undefined },
    ],
    lessons: [
      'El seguro de cumplimiento protege al contratante (no al constructor): si la aseguradora paga, puede recobrarle al constructor.',
      'Sin protección contra caídas, además de la ARL, el empleador puede ser responsable por culpa patronal.',
    ],
  },
  colegio: {
    title: 'Accidente en el columpio', spotId: 'e1', preventionCut: 0.9, fx: 'ninguno',
    story: 'Durante el recreo, la cadena oxidada del columpio se rompe y un estudiante de 9 años se fractura el brazo. La familia reclama al colegio.',
    losses: [
      { id: 'ap', label: 'Gastos médicos del estudiante no cubiertos por su EPS', line: 'accidentes-escolares', who: 'Estudiante y familia', amount: 6_500_000 },
      { id: 'rce', label: 'Reclamación de la familia por perjuicios', line: 'rce', who: 'Familia del estudiante', amount: 30_000_000, deductible: ded(0.1, 2_000_000) },
    ],
    lessons: ['El seguro estudiantil complementa la atención de la EPS: cubre gastos y prestaciones según la póliza.', 'Si el accidente se debió a falta de mantenimiento, la familia puede reclamar al colegio: ahí actúa la RC.'],
  },
  transporte: {
    title: 'Volcamiento del camión por frenos y llantas en mal estado', spotId: 't2', preventionCut: 0.85, fx: 'ninguno',
    story: 'El camión que salió con llantas lisas y frenos pendientes de revisión se vuelca en una curva. El conductor resulta herido y la carga de un cliente se pierde.',
    losses: [
      { id: 'soat', label: 'Atención médica del conductor', line: 'soat', who: 'Conductor', amount: 12_000_000, uninsuredPayer: 'La ADRES atiende y luego cobra al propietario' },
      { id: 'arl', label: 'Incapacidad del conductor (accidente de trabajo)', line: 'arl', who: 'Conductor', amount: 9_000_000, fixed: true },
      { id: 'tm', label: 'Pérdida de la mercancía transportada', line: 'transporte-mercancias', who: 'Cliente / dueño de la carga', amount: 140_000_000, deductible: ded(0.1, 3_000_000), exclusion: undefined },
      { id: 'autos', label: 'Daños al camión', line: 'autos', who: 'Empresa transportadora', amount: 70_000_000, deductible: ded(0.1, 3_000_000), guarantee: { text: 'mantener el vehículo en buen estado mecánico y con revisión técnico-mecánica vigente', met: false } },
    ],
    lessons: ['Circular con el vehículo en mal estado puede ser una exclusión o un incumplimiento de garantía en el seguro del vehículo.', 'La carga se protege con el seguro de transporte de mercancías; el SOAT solo cubre a las personas.'],
  },
  fabrica: {
    title: 'Incendio en la bodega', spotId: 'f2', preventionCut: 0.8, fx: 'fuego',
    story: 'El calentador eléctrico junto al cartón y los textiles inicia un incendio en la bodega. Se pierde el inventario y la producción se detiene un mes.',
    losses: [
      { id: 'inc', label: 'Inventario y estanterías destruidos', line: 'incendio', who: 'Fábrica', amount: 260_000_000, sumInsured: 260_000_000, realValue: 260_000_000, deductible: ded(0.05, 5_000_000) },
      { id: 'lc', label: 'Utilidad perdida y gastos fijos durante un mes', line: 'lucro-cesante', who: 'Fábrica', amount: 180_000_000 },
      { id: 'rce', label: 'Daños a la bodega vecina', line: 'rce', who: 'Vecino', amount: 55_000_000, deductible: ded(0.1, 3_000_000) },
    ],
    lessons: ['Asegurar por el valor real evita el infraseguro.', 'Sin lucro cesante, la empresa paga salarios y deudas sin ingresos mientras se recupera.'],
  },
  clinica: {
    title: 'Caída de un paciente hospitalizado', spotId: 'k2', preventionCut: 0.85, fx: 'ninguno',
    story: 'Un paciente adulto mayor cae de la cama sin barandas elevadas y sufre fractura de cadera. La familia presenta una reclamación por mala práctica.',
    losses: [
      { id: 'rcp', label: 'Reclamación de la familia por responsabilidad en la atención', line: 'rc-profesional', who: 'Paciente y familia', amount: 120_000_000, deductible: ded(0.1, 10_000_000) },
      { id: 'rce', label: 'Gastos de defensa y conciliación', line: 'rce', who: 'Clínica', amount: 18_000_000, deductible: ded(0, 0) },
    ],
    lessons: ['La RC profesional responde por errores u omisiones en la atención, según la póliza.', 'Los protocolos de prevención de caídas son la primera barrera.'],
  },
  comercio: {
    title: 'Hurto en la bodega', spotId: 'v5', preventionCut: 0.8, fx: 'ninguno',
    story: 'De noche, entran por la puerta trasera sin cerradura de seguridad ni alarma y se llevan mercancía y equipos.',
    losses: [
      { id: 'sus', label: 'Mercancía hurtada sin incluir el computador', line: 'sustraccion', who: 'Comercio', amount: 38_000_000, deductible: ded(0.1, 1_500_000), guarantee: { text: 'tener cerraduras de seguridad y alarma operativa en los accesos', met: false } },
      { id: 'ee', label: 'Computador declarado con extensión de hurto', line: 'equipo-electronico', who: 'Comercio', amount: 4_500_000, deductible: ded(0.1, 500_000) },
    ],
    lessons: ['El seguro de sustracción suele exigir medidas de seguridad y huellas de violencia en el acceso.', 'Prevenir el hurto también evita la pérdida de clientes y datos.'],
  },
  calles: {
    title: 'Peatón cae en la alcantarilla destapada', spotId: 'u1', preventionCut: 0.9, fx: 'ninguno',
    story: 'Una señora cae en la alcantarilla sin tapa ni señalización y se fractura un tobillo.',
    losses: [
      { id: 'rce', label: 'Reclamación por lesiones y gastos', line: 'rce', who: 'Peatón', amount: 25_000_000, deductible: ded(0.1, 2_000_000) },
      { id: 'ap', label: 'Gastos médicos complementarios de la peatona', line: 'accidentes-personales', who: 'Peatón', amount: 3_500_000 },
    ],
    lessons: ['La entidad responsable del espacio público puede responder con su RC.', 'Un seguro de accidentes personales propio ayuda a cualquier persona.'],
  },
  evento: {
    title: 'Corto circuito en el evento', spotId: 'v2e', preventionCut: 0.85, fx: 'fuego',
    story: 'El cableado expuesto de la planta eléctrica genera un corto circuito y un conato de incendio; varias personas se lesionan en la evacuación.',
    losses: [
      { id: 'rce', label: 'Lesiones de asistentes durante la evacuación', line: 'rce', who: 'Asistentes', amount: 45_000_000, deductible: ded(0.1, 3_000_000) },
      { id: 'ap', label: 'Gastos médicos de los asistentes', line: 'accidentes-personales', who: 'Asistentes', amount: 8_000_000 },
    ],
    lessons: ['Los eventos masivos suelen requerir póliza de RC extracontractual exigida por la autoridad local.'],
  },
  rutaescolar: {
    title: 'Accidente del vehículo informal de la ruta', spotId: 'r4', preventionCut: 0.9, fx: 'ninguno',
    story: 'El vehículo informal que recogía estudiantes choca; tres niños resultan lesionados.',
    losses: [
      { id: 'soat', label: 'Atención médica de los niños', line: 'soat', who: 'Estudiantes', amount: 24_000_000, uninsuredPayer: 'La ADRES atiende y luego cobra al propietario' },
      { id: 'rcp', label: 'Responsabilidad civil frente a los pasajeros', line: 'rc-transporte-pasajeros', who: 'Familias', amount: 90_000_000, deductible: ded(0.1, 5_000_000) },
    ],
    lessons: ['Las empresas habilitadas de transporte de pasajeros deben tener pólizas de RC contractual y extracontractual; los informales no.'],
  },
  recreo: {
    title: 'El arco de fútbol se vuelca sobre un estudiante', spotId: 'ec2', preventionCut: 0.95, fx: 'ninguno',
    story: 'Un estudiante se cuelga del travesaño y el arco sin anclar se le cae encima; sufre trauma en el tórax.',
    losses: [
      { id: 'ap', label: 'Gastos médicos y rehabilitación del estudiante', line: 'accidentes-escolares', who: 'Estudiante y familia', amount: 14_000_000 },
      { id: 'rce', label: 'Reclamación de la familia al colegio', line: 'rce', who: 'Familia', amount: 60_000_000, deductible: ded(0.1, 3_000_000) },
    ],
    lessons: ['Anclar los arcos es una medida simple que evita accidentes graves.'],
  },
  informal: {
    title: 'Atropellamiento de un reciclador', spotId: 'in2', preventionCut: 0.8, fx: 'ninguno',
    story: 'Un carro atropella a un reciclador que iba por la calzada en contravía y sin reflectivos.',
    losses: [
      { id: 'soat', label: 'Atención médica del reciclador', line: 'soat', who: 'Reciclador', amount: 16_000_000, uninsuredPayer: 'La ADRES atiende y luego cobra al propietario del carro' },
      { id: 'arl', label: 'Incapacidad del reciclador (si está afiliado a la ARL como independiente)', line: 'arl', who: 'Reciclador', amount: 2_400_000 },
      { id: 'ap', label: 'Indemnización por accidentes personales (microseguro de la asociación)', line: 'accidentes-personales', who: 'Reciclador', amount: 5_000_000 },
    ],
    lessons: ['El SOAT del carro atiende al reciclador, pero sus ingresos durante la incapacidad dependen de que esté afiliado a la ARL.', 'Los microseguros de accidentes personales de bajo costo, contratados en grupo por la asociación, son una protección accesible.'],
  },
};
