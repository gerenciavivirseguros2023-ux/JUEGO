// Barranquilla (Atlántico): datos del escenario, ruta de aprendizaje y caso de riesgos laborales.
// Lugares públicos reales (río Magdalena, Gran Malecón, Paseo Bolívar, puerto, Ventana al Mundo) recreados
// de forma simplificada. Empresas, comercios, aseguradoras y personas son ficticios.
// Los valores en pesos son ilustrativos. La normativa citada debe validarse con un abogado antes de campañas.

// ---------------- trazado (x: oeste→este, z: norte→sur; el río queda al oeste) ----------------
export const BAQ = {
  bounds: { x0: -99, x1: 138, z0: -127, z1: 122 },
  riverEdge: -100,
  malecon: { x0: -100, x1: -73, z0: -42, z1: 122 },
  avenida: { x0: -72, x1: -60 }, // avenida del Río (norte-sur, al lado del malecón)
  calle30: { z0: -46, z1: -34 }, // vía principal este-oeste (con bus articulado)
  paseo: { x0: -58, x1: 60, z0: 0, z1: 30, median0: 7, median1: 23 }, // Paseo Bolívar
  carrera: { x0: -13, x1: -3 }, // carrera hacia el mercado (norte-sur, al sur del paseo)
  port: { x0: -99, x1: -24, z0: -127, z1: -52, gateX: -44 },
  bodega: { x0: -52, x1: -28, z0: -118, z1: -88 }, // edificio de Terminal Caribe Logística
  market: { x0: 2, x1: 74, z0: 44, z1: 118 },
  shed: { x0: 34, x1: 72, z0: 60, z1: 102 }, // galería techada del mercado
  arroyo: { x0: 20, x1: 30, z0: -33, z1: -1 }, // calle que se vuelve arroyo con el aguacero
  mall: { x: 60, z: -82, w: 52, d: 26 },
  ventana: { x: 104, z: -10 },
  church: { x0: 64, x1: 82, z0: 4, z1: 26 },
};

export const BAQ_ARRIVAL = { x: -80, z: 60, yaw: -Math.PI / 2 };
export const BODEGA_DOOR = { x: -40, z: -86.4 };
export const BAQ_MALL_DOOR = { x: BAQ.mall.x, z: BAQ.mall.z + BAQ.mall.d / 2 + 1.4 };
export const PORT_GATE = { x: BAQ.port.gateX, z: BAQ.port.z1 };

export const BAQ_INSURERS = ['ceiba', 'arrayan', 'frailejon', 'guadua', 'orquidea', 'cordillera'];

// ---------------- ruta de aprendizaje ----------------
export interface BaqStop { id: string; title: string; place: string; spot: { x: number; z: number; yaw: number }; lesson: string }
export const BAQ_STOPS: BaqStop[] = [
  { id: 'malecon', title: 'El río y el malecón', place: 'Gran Malecón', spot: { x: -86, z: 30, yaw: Math.PI }, lesson: 'El Magdalena tiene corrientes fuertes: no es para bañarse. En el malecón, cuidado con ciclistas y patinetas.' },
  { id: 'calor', title: 'Calor y trabajo al sol', place: 'Malecón, puesto de raspao', spot: { x: -84, z: 82, yaw: Math.PI }, lesson: 'Hidratación, sombra y pausas: el golpe de calor es un riesgo real para quienes trabajan en la calle.' },
  { id: 'puerto', title: 'Entrar a un puerto', place: 'Portería del puerto', spot: { x: PORT_GATE.x + 3, z: PORT_GATE.z + 3, yaw: Math.PI }, lesson: 'Visitante con casco, chaleco y por el sendero peatonal. Las mercancías viajan con seguro de transporte.' },
  { id: 'bodega', title: 'Accidente de trabajo y ARL', place: 'Terminal Caribe Logística', spot: { x: BODEGA_DOOR.x, z: BODEGA_DOOR.z + 2.5, yaw: Math.PI }, lesson: 'Atender, reportar a la ARL dentro de los 2 días hábiles, investigar y corregir.' },
  { id: 'frutas', title: 'Vender en el mercado', place: 'Mercado, puesto de frutas', spot: { x: 10, z: 56, yaw: 0 }, lesson: 'Los trabajadores independientes pueden afiliarse a riesgos laborales. Un microseguro puede proteger la mercancía.' },
  { id: 'cables', title: 'Conexiones eléctricas', place: 'Mercado, poste de la esquina', spot: { x: 22, z: 74, yaw: 0 }, lesson: 'Los cables tomados del poste causan electrocuciones e incendios de puestos completos.' },
  { id: 'gas', title: 'Fritos y cilindros de gas', place: 'Mercado, puesto de fritos', spot: { x: 10, z: 96, yaw: 0 }, lesson: 'Cilindro lejos del fogón, regulador revisado y extintor a mano.' },
  { id: 'arroyo', title: 'Los arroyos', place: 'Calle de arroyo', spot: { x: 34, z: -13, yaw: -Math.PI / 2 }, lesson: 'Con aguacero nunca se cruza un arroyo, ni a pie ni en carro.' },
  { id: 'aseguradora', title: 'Asesoría en la ciudad', place: 'Oficinas de aseguradoras', spot: { x: 48, z: -21, yaw: Math.PI }, lesson: 'Compara coberturas, exclusiones y deducibles antes de comprar.' },
  { id: 'centrocomercial', title: 'Centro comercial', place: 'C.C. Brisas del Caribe', spot: { x: BAQ_MALL_DOOR.x, z: BAQ_MALL_DOOR.z + 2, yaw: Math.PI }, lesson: 'Ubica salidas de emergencia y el punto de encuentro donde estés.' },
];
export const BAQ_STOP_IDS = BAQ_STOPS.map((s) => s.id);

// ---------------- personajes con diálogo ----------------
export interface BaqNpc {
  id: string; x: number; z: number; face: number; name: string; role: string; stop?: string;
  look: { body: 'm' | 'f'; outfit?: 'asesor' | 'explorador' | 'casual' | 'trabajo' | 'bata' | 'chef'; shirt: string; pants: string; hairStyle?: 'corto' | 'largo' | 'recogido' | 'rizado' | 'rapado'; hair: string; skin: string; beard?: boolean; vest?: boolean; helmet?: boolean; badge?: boolean; hat?: 'vueltiao' | 'gorra' };
  stand?: string;
  lines: string[];
}

export const BAQ_NPCS: BaqNpc[] = [
  { id: 'baq-guia', x: -86, z: 30, face: 0, name: 'Carlos Barrios', role: 'Guía del malecón', stop: 'malecon',
    look: { body: 'm', outfit: 'casual', shirt: '#ffffff', pants: '#d7ccc8', hair: '#121212', skin: '#6b4430', hairStyle: 'rapado', hat: 'vueltiao' },
    lines: [
      '¡Ajá, bienvenido a Barranquilla! Este es el Gran Malecón, sobre el río Magdalena, el más largo de Colombia.',
      'Aquí la gente camina, trota, monta bicicleta y come a la orilla del río. Respete el carril de bicicletas: muchos golpes pasan por caminar distraído por ahí.',
      'El río se ve tranquilo, pero tiene corrientes fuertes y remolinos. No es para bañarse. Si alguien cae al agua, no se lance: grite, pida ayuda al 123 y tírele algo que flote.',
      'Los kioscos de comida tienen seguro de responsabilidad civil: si un cliente se lesiona por una falla del negocio, la póliza puede responder según sus condiciones.',
    ] },
  { id: 'baq-raspao', x: -84, z: 82, face: 0, name: 'Sandra Polo', role: 'Vendedora de raspao', stop: 'calor', stand: 'fruitCart',
    look: { body: 'f', outfit: 'casual', shirt: '#ff7043', pants: '#37474f', hair: '#121212', skin: '#5c3b25', hairStyle: 'rizado', hat: 'gorra' },
    lines: [
      '¡Raspao de tamarindo, de kola y de mora! Con este calor de 34 grados se vende solo.',
      'Pero el sol también cobra: hace dos años me dio un golpe de calor. Mareo, dolor de cabeza, dejé de sudar… terminé en urgencias.',
      'Ahora tomo agua cada rato aunque no tenga sed, uso gorra y manga larga clara, y me corro a la sombra de las palmeras al mediodía.',
      'Me afilié a riesgos laborales como independiente. Si me enfermo por el trabajo o me accidento, no quedo desamparada.',
    ] },
  { id: 'baq-portero', x: PORT_GATE.x + 3, z: PORT_GATE.z + 1.6, face: 0, name: 'Don Abel Mercado', role: 'Portería del puerto', stop: 'puerto',
    look: { body: 'm', outfit: 'trabajo', shirt: '#1e3a5f', pants: '#263238', hair: '#9e9e9e', skin: '#8d5a3b', vest: true, badge: true },
    lines: [
      'Buenas. Esto es zona portuaria: aquí entran y salen barcos, contenedores, grúas y tractocamiones todo el día.',
      'Como visitante tiene que usar casco y chaleco, y caminar solo por el sendero peatonal amarillo. Nunca pase por debajo de una carga suspendida.',
      'Cada contenedor que ve viaja asegurado: el seguro de transporte de mercancías protege la carga por pérdida o daño durante el trayecto, según la póliza.',
      'La bodega de Terminal Caribe Logística queda al fondo. Pregunte por la ingeniera Ingrid, la coordinadora de seguridad y salud en el trabajo.',
    ] },
  { id: 'baq-frutas', x: 10, z: 56, face: Math.PI, name: 'Doña Ofelia', role: 'Vendedora de frutas', stop: 'frutas', stand: 'fruitCart',
    look: { body: 'f', outfit: 'casual', shirt: '#fdd835', pants: '#4e342e', hair: '#2b1d14', skin: '#6b4430', hairStyle: 'recogido' },
    lines: [
      '¡Mango, guanábana, níspero, corozo pa’l jugo! Llevo treinta años en el mercado, mijo.',
      'Aquí casi todos somos independientes. Yo me afilié a salud, pensión y riesgos laborales: si me corto con el cuchillo o me caigo cargando huacales, tengo con qué responder.',
      'También pagamos entre varios vecinos un microseguro para la mercancía. Hace unos años un incendio quemó diez puestos en una noche y los que no tenían nada quedaron en ceros.',
      'Y el carro de mercado nunca en la mitad del andén: la gente se tropieza y el lío es para uno.',
    ] },
  { id: 'baq-cables', x: 22, z: 74, face: Math.PI, name: 'Rafael “Rafa” Ospino', role: 'Electricista del mercado', stop: 'cables',
    look: { body: 'm', outfit: 'trabajo', shirt: '#546e7a', pants: '#263238', hair: '#121212', skin: '#8d5a3b', helmet: true, vest: true },
    lines: [
      'Mire ese poste: esa maraña de cables son conexiones piratas que bajan a los puestos. Le dicen “chazas pegadas al poste”.',
      'Eso se recalienta, hace corto y se prende. Una chispa con los toldos de plástico y se quema la cuadra entera. Y si llueve, cualquiera se electrocuta.',
      'La solución es una acometida legal con tablero, breakers y polo a tierra. Cuesta, pero un incendio cuesta mucho más.',
      'Ojo: muchas pólizas de incendio pueden objetar el pago si el siniestro viene de una conexión ilegal. Lean las exclusiones.',
    ] },
  { id: 'baq-fritos', x: 10, z: 96, face: Math.PI, name: 'Yeimy Charris', role: 'Vendedora de fritos', stop: 'gas', stand: 'arepaGrill',
    look: { body: 'f', outfit: 'chef', shirt: '#ffffff', pants: '#1a237e', hair: '#121212', skin: '#5c3b25', hairStyle: 'recogido' },
    lines: [
      '¡Arepa ’e huevo, carimañola, empanada! Todo recién frito, ¡ajá!',
      'El aceite caliente es peligroso: quemaduras en manos y brazos. Uso guante largo y nunca dejo el fogón solo.',
      'El cilindro de gas lo tengo a dos metros, parado, a la sombra, con regulador y manguera revisados. Si huele a gas, cierro la válvula y no prendo nada.',
      'Y aquí está mi extintor. Si se prende el aceite, jamás se le echa agua: se tapa la olla y se apaga el fuego.',
    ] },
  { id: 'baq-carretillero', x: 26, z: 108, face: Math.PI / 2, name: 'Jader Pacheco', role: 'Carretillero', stand: 'recycleCart',
    look: { body: 'm', outfit: 'casual', shirt: '#43a047', pants: '#3e2723', hair: '#121212', skin: '#4a2f1f', hairStyle: 'rapado' },
    lines: [
      'Muevo bultos de plátano y yuca desde los camiones hasta los puestos. Son como 50 kilos por viaje.',
      'Aprendí a cargar con las piernas y no con la espalda, y a no torcerme con el bulto encima. Ya tengo dos compañeros con hernia.',
      'Con el pago del día cotizo a riesgos laborales como independiente. Una lesión de espalda sin protección deja a la familia sin comida.',
    ] },
  { id: 'baq-defensa', x: 33, z: -16, face: -Math.PI / 2, name: 'Liliana Rada', role: 'Voluntaria de gestión del riesgo', stop: 'arroyo',
    look: { body: 'f', outfit: 'trabajo', shirt: '#ff6f00', pants: '#263238', hair: '#2b1d14', skin: '#8d5a3b', hairStyle: 'recogido', vest: true, badge: true },
    lines: [
      'Esta calle parece normal, pero cuando cae un aguacero fuerte se convierte en un arroyo: el agua baja con muchísima fuerza hacia el río.',
      'En la ciudad se han canalizado muchos arroyos, pero todavía quedan calles peligrosas. Con lluvia fuerte, la regla es una sola: no cruce, espere a que baje.',
      'Unos 15 centímetros de agua en movimiento pueden tumbar a una persona, y unos 60 centímetros pueden arrastrar un carro.',
      'Recuerde: el SOAT no paga los daños del carro. Eso depende de una póliza de autos y de sus condiciones; varias pueden objetar si el conductor entra a un arroyo a sabiendas. Y para la casa, revise si su póliza de hogar cubre inundación.',
    ] },
];

// ---------------- frases del malecón y del centro (personajes ambientales) ----------------
export const BAQ_KIOSKS = [
  { name: 'Kiosco La Brisa', bg: '#00897b' },
  { name: 'Pescao Frito El Manglar', bg: '#1565c0' },
  { name: 'Arepa ’e Huevo La Mona', bg: '#e65100' },
  { name: 'Jugos Bocas de Ceniza', bg: '#f9a825' },
  { name: 'Cocteles El Caimán', bg: '#6a1b9a' },
];

export const BAQ_SHOPS: { name: string; bg: string; awning: string }[] = [
  { name: 'Almacén El Progreso', bg: '#0d47a1', awning: '#90caf9' },
  { name: 'Telas La Costeña', bg: '#ad1457', awning: '#f8bbd0' },
  { name: 'Calzado El Prado', bg: '#4e342e', awning: '#d7ccc8' },
  { name: 'Óptica del Centro', bg: '#37474f', awning: '#b0bec5' },
  { name: 'Droguería La Caribeña', bg: '#00897b', awning: '#80cbc4' },
  { name: 'Panadería La Bola de Oro', bg: '#8d5524', awning: '#ffcc80' },
  { name: 'Variedades San Nicolás', bg: '#c62828', awning: '#ef9a9a' },
  { name: 'Ferretería El Puerto', bg: '#e65100', awning: '#ffb74d' },
  { name: 'Celulares Bahía', bg: '#283593', awning: '#9fa8da' },
  { name: 'Sastrería Guayabera Fina', bg: '#1b5e20', awning: '#c5e1a5' },
  { name: 'Restaurante Arroz de Lisa', bg: '#795548', awning: '#ffe0b2' },
  { name: 'Joyería El Paseo', bg: '#4a148c', awning: '#ce93d8' },
  { name: 'Helados La Brisa', bg: '#0277bd', awning: '#81d4fa' },
  { name: 'Librería Caribe', bg: '#3e2723', awning: '#bcaaa4' },
  { name: 'Peluquería Mi Tumbao', bg: '#d81b60', awning: '#f48fb1' },
  { name: 'Distribuidora Magdalena', bg: '#2e7d32', awning: '#a5d6a7' },
];

// ---------------- caso de accidente de trabajo (bodega portuaria) ----------------
export interface ArlQuestion { q: string; options: { text: string; ok: boolean; why: string }[] }
export const ARL_CASE: ArlQuestion[] = [
  { q: 'Ramón resbaló al bajar de una estiba y se lastimó el tobillo. ¿Qué se hace primero?',
    options: [
      { text: 'Subirlo a una moto y llevarlo rápido a la clínica más cercana', ok: false, why: 'Moverlo sin valoración puede empeorar una fractura, y la atención debe darse en la red de la ARL.' },
      { text: 'Asegurar la zona, avisar al brigadista para los primeros auxilios y llamar a la línea de atención de la ARL', ok: true, why: 'Primero la persona: zona segura, primeros auxilios y la ARL indica dónde atenderlo.' },
      { text: 'Pedirle que termine el turno y que vaya a la EPS después', ok: false, why: 'Un accidente de trabajo se atiende de inmediato y lo cubre la ARL, no la EPS.' },
    ] },
  { q: '¿Cuándo debe la empresa reportar el accidente?',
    options: [
      { text: 'Solo si la incapacidad pasa de un mes', ok: false, why: 'Todo accidente de trabajo se reporta, aunque parezca leve.' },
      { text: 'Dentro de los 2 días hábiles siguientes, con el formato de reporte (FURAT), a la ARL y a la EPS', ok: true, why: 'Es la obligación del empleador. Reportar tarde complica la atención y puede generar sanciones.' },
      { text: 'Mejor no reportarlo para no dañar los indicadores', ok: false, why: 'Ocultar un accidente deja al trabajador sin cobertura y expone a la empresa a sanciones.' },
    ] },
  { q: 'Ramón queda con 20 días de incapacidad. ¿Quién le paga mientras se recupera?',
    options: [
      { text: 'Nadie: son días no trabajados', ok: false, why: 'La incapacidad por accidente de trabajo tiene un subsidio económico.' },
      { text: 'La ARL: paga la atención médica y un subsidio del 100 % de su salario base de cotización', ok: true, why: 'En riesgos laborales, la ARL asume las prestaciones asistenciales y el subsidio por incapacidad temporal.' },
      { text: 'La EPS, como cualquier enfermedad', ok: false, why: 'El origen es laboral: responde la ARL.' },
    ] },
  { q: '¿Y después de atenderlo?',
    options: [
      { text: 'Investigar el accidente con el COPASST dentro de los 15 días y corregir la causa (escalera fija, piso antideslizante, capacitación)', ok: true, why: 'Investigar evita que se repita. La ARL puede asesorar a la empresa en las medidas.' },
      { text: 'Buscar al culpable y descontarle el día', ok: false, why: 'La investigación busca causas y controles, no culpables.' },
      { text: 'Nada más, ya se reportó', ok: false, why: 'Sin corregir la causa, el próximo accidente puede ser más grave.' },
    ] },
];

/** Costos ilustrativos del caso de Ramón (salario base $1.900.000, 20 días de incapacidad). */
export function arlCosts() {
  const salary = 1_900_000;
  const subsidio = Math.round((salary / 30) * 20);
  const items = [
    { label: 'Urgencias, radiografías y yeso', value: 2_350_000 },
    { label: 'Consultas de control y fisioterapia', value: 1_480_000 },
    { label: 'Subsidio por incapacidad (20 días al 100 %)', value: subsidio },
  ];
  const total = items.reduce((a, b) => a + b.value, 0);
  return { items, total };
}

export const ARL_SCENARIOS = [
  { id: 'aldia', title: 'Empresa afiliada y al día', tone: 'ok', who: 'La ARL', text: 'Atiende a Ramón en su red, paga el subsidio y asesora a la empresa en prevención. La empresa no asume los costos de la atención.' },
  { id: 'mora', title: 'Empresa afiliada pero en mora', tone: 'warn', who: 'La ARL, con cobro a la empresa', text: 'La mora no desafilia automáticamente al trabajador: la ARL lo atiende, pero le cobra a la empresa los aportes atrasados con intereses y la empresa se expone a sanciones.' },
  { id: 'sin', title: 'Trabajador sin afiliar', tone: 'bad', who: 'La empresa, de su bolsillo', text: 'La empresa debe pagar toda la atención, la incapacidad y lo que resulte (incluso una pensión si hubiera invalidez), además de multas.' },
];
