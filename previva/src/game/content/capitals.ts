// Capitales de Colombia: datos de cada ciudad (sitios emblemáticos, clima, entorno, personas y lecciones de
// prevención y seguros según sus riesgos). Recreaciones simplificadas con fines educativos: los sitios públicos
// se representan de forma reconocible, no exacta. Personas, comercios y aseguradoras son ficticios.

export type Region = 'andino' | 'andinoFrio' | 'paisa' | 'caribe' | 'pacifico' | 'llanos' | 'amazonia' | 'insular';
export type Slot = 'plaza' | 'north' | 'NW' | 'NE' | 'SW' | 'far' | 'farW' | 'farE' | 'river' | 'sea';
export type LandmarkKind =
  | 'cathedral' | 'statue' | 'equestrian' | 'fountain' | 'clockTower' | 'christHill' | 'crossesHill' | 'hillChurch'
  | 'volcano' | 'metrocable' | 'metroViaduct' | 'wall' | 'fortress' | 'cat' | 'cableBridge' | 'stoneBridge' | 'intlBridge'
  | 'stage' | 'pier' | 'stilts' | 'rockDomes' | 'rockArch' | 'sculpture' | 'coffee' | 'badlands' | 'beachTowers' | 'colonialRow'
  | 'building' | 'park' | 'stadium' | 'moriches' | 'roundSculptures' | 'waterfall' | 'islet' | 'artisans' | 'carnival' | 'boats';

export interface Landmark {
  kind: LandmarkKind;
  slot: Slot;
  label: string;
  /** color principal (fachadas, esculturas) */
  color?: string;
  /** variante de estilo según el tipo */
  style?: 'colonial' | 'gothic' | 'modern' | 'white' | 'tall' | 'brick' | 'snow' | 'woman' | 'group' | 'figure' | 'abstract';
}

export type HatKind = 'vueltiao' | 'gorra' | 'aguadeno' | 'llanero';
export interface CityNpc {
  stop: 'guia' | 'trabajo' | 'hogar';
  name: string;
  role: string;
  body: 'm' | 'f';
  hat?: HatKind;
  outfit?: 'casual' | 'trabajo' | 'asesor' | 'chef' | 'bata';
  title: string;
  lesson: string;
  lines: string[];
}

export interface CityDef {
  id: string;
  name: string;
  dept: string;
  region: Region;
  lat: number;
  lon: number;
  /** temperatura media aproximada (°C) */
  temp: number;
  env: {
    river?: string;
    sea?: string;
    mountains?: 'green' | 'high' | 'low';
    volcano?: { name: string; snow?: boolean; smoke?: boolean };
    jungle?: boolean;
    savanna?: boolean;
    /** llueve con frecuencia (aguaceros periódicos) */
    rainy?: boolean;
  };
  walls: string[];
  /** torres de vidrio en el horizonte (ciudades grandes) */
  towers?: number;
  landmarks: Landmark[];
  npcs: CityNpc[];
  shops: string[];
}

const W_COLONIAL = ['#f4efe4', '#efe3c8', '#f2d7b6', '#e9dccb', '#f6e7c1'];
const W_CARIBE = ['#f6e7c1', '#cde7e4', '#f3c6a5', '#d5e8c8', '#f7d9e3', '#fbe3a8', '#c9e2f2'];
const W_ANDINO = ['#efe6d8', '#e3d5c3', '#d9e2e8', '#f2e2cf', '#e8dcdc', '#dfe7d8'];
const W_WHITE = ['#fbfaf6', '#f7f5ef', '#f4f1ea'];
const W_LLANO = ['#f3e2c0', '#e8d6b0', '#f6ead2', '#e0efd8', '#f3d1b0'];
const W_SELVA = ['#e8f0d8', '#f3e6c4', '#d8eadf', '#f4dcc2', '#e1e8f0'];

export const CAPITALS: CityDef[] = [
  // ======================= Región Pacífica y suroccidente =======================
  {
    id: 'cali', name: 'Cali', dept: 'Valle del Cauca', region: 'pacifico', lat: 3.45, lon: -76.53, temp: 25,
    env: { river: 'Río Cali', mountains: 'green' }, walls: W_CARIBE, towers: 6,
    shops: ['Salsa y Sabor', 'Empanadas El Valle', 'Lulada La Ermita', 'Chontaduro Don Pacho', 'Pandebono Caleño', 'Almacén San Antonio'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Iglesia La Ermita', style: 'gothic', color: '#f2f2f2' },
      { kind: 'cat', slot: 'NW', label: 'El Gato del Río' },
      { kind: 'christHill', slot: 'farW', label: 'Cristo Rey' },
      { kind: 'crossesHill', slot: 'farE', label: 'Cerro de las Tres Cruces' },
      { kind: 'park', slot: 'NE', label: 'Bulevar del Río' },
      { kind: 'statue', slot: 'plaza', label: 'Plaza de Caycedo', color: '#7a6a52' },
    ],
    npcs: [
      { stop: 'guia', name: 'Jhon Edwar Mina', role: 'Guía del Bulevar del Río', body: 'm', title: 'Sismo y río', lesson: 'Cali está en zona de amenaza sísmica alta; el jarillón del río Cauca protege a miles de familias.',
        lines: ['¡Bienvenido a la Sucursal del Cielo! Aquí tiene el Gato del Río y, allá arriba, el Cristo Rey y las Tres Cruces.', 'Cali está en zona de amenaza sísmica alta. Asegure muebles altos, tenga un kit de emergencia y practique el simulacro con su familia.', 'Al oriente, el jarillón del río Cauca protege barrios enteros de las inundaciones. Construir o botar escombros sobre él es ponerse en riesgo a todos.', 'Si su vivienda tiene crédito, el banco exige seguro contra incendio y terremoto. Si no, igual vale la pena asegurarla.'] },
      { stop: 'trabajo', name: 'Leidy Viviana Caicedo', role: 'Profesora de salsa', body: 'f', title: 'Academias y eventos', lesson: 'Un evento masivo necesita plan de emergencias y póliza de responsabilidad civil.',
        lines: ['En mi academia enseñamos salsa caleña: ¡pasos rapidísimos!', 'Calentamos siempre antes de bailar: torceduras y desgarros son las lesiones más comunes.', 'Cuando organizamos un festival pedimos permiso, hacemos plan de emergencias y contratamos responsabilidad civil extracontractual por si un asistente se lesiona.'] },
      { stop: 'hogar', name: 'Don Aurelio Riascos', role: 'Vendedor de chontaduro', body: 'm', hat: 'gorra', title: 'Hurto y comercio', lesson: 'El seguro de sustracción cubre el hurto con violencia o forzamiento, según la póliza.',
        lines: ['¡Chontaduro con sal y miel! Lo traigo del Pacífico, de Buenaventura.', 'Mi hija tiene una tienda: le instalamos rejas, cámaras y una póliza multirriesgo que incluye sustracción.', 'Ojo: la sustracción sin violencia ni forzamiento, como un descuido, normalmente no se cubre. Lean las condiciones.'] },
    ],
  },
  {
    id: 'quibdo', name: 'Quibdó', dept: 'Chocó', region: 'pacifico', lat: 5.69, lon: -76.66, temp: 27,
    env: { river: 'Río Atrato', jungle: true, rainy: true, mountains: 'low' }, walls: W_SELVA,
    shops: ['Almacén El Atrato', 'Pescadería San Pacho', 'Borojó y Bebidas', 'Ferretería Chocoana', 'Droguería del Pacífico', 'Artesanías Emberá'],
    landmarks: [
      { kind: 'cathedral', slot: 'river', label: 'Catedral San Francisco de Asís', style: 'white', color: '#f7f5ef' },
      { kind: 'boats', slot: 'river', label: 'Malecón del Atrato' },
      { kind: 'stilts', slot: 'SW', label: 'Casas palafíticas' },
      { kind: 'carnival', slot: 'NE', label: 'Fiestas de San Pacho', color: '#1e88e5' },
      { kind: 'fountain', slot: 'plaza', label: 'Parque Centenario' },
    ],
    npcs: [
      { stop: 'guia', name: 'Yarlenis Palacios', role: 'Guía del malecón', body: 'f', title: 'Lluvias e inundaciones', lesson: 'Quibdó es de las ciudades más lluviosas del mundo: el río Atrato crece y las inundaciones son frecuentes.',
        lines: ['¡Bienvenido a Quibdó! Este es el malecón del río Atrato, con la catedral de San Francisco de Asís mirando al río.', 'Aquí llueve casi todos los días. Cuando el Atrato crece, los barrios ribereños se inundan: subimos los electrodomésticos y tenemos lista la mochila de emergencia.', 'Una póliza de hogar puede cubrir daños por inundación, según sus condiciones. Muchas familias no saben que pueden tenerla.', 'En octubre son las Fiestas de San Pacho: con tanta gente en la calle, los organizadores necesitan plan de emergencias.'] },
      { stop: 'trabajo', name: 'Eliécer Mosquera', role: 'Motorista de panga', body: 'm', hat: 'gorra', outfit: 'trabajo', title: 'Transporte fluvial', lesson: 'Chaleco salvavidas para todos y seguro para los pasajeros del transporte fluvial.',
        lines: ['Llevo pasajeros y carga por el Atrato en mi panga. El río es nuestra carretera.', 'Nadie se sube sin chaleco salvavidas, y no cargo más de la capacidad, así me ofrezcan más plata.', 'El transporte de pasajeros debe tener sus pólizas de responsabilidad civil. Y yo, como trabajador independiente, cotizo a riesgos laborales.'] },
      { stop: 'hogar', name: 'Doña Eusebia Rentería', role: 'Vendedora de borojó', body: 'f', title: 'Salud y mosquitos', lesson: 'Prevenir el dengue y la malaria: toldillo, repelente y eliminar criaderos.',
        lines: ['¡Jugo de borojó, de lulo chocoano! Dicen que el borojó da mucha energía, ¡ajá!', 'Con tanta lluvia hay zancudos. Usamos toldillo, repelente y no dejamos agua estancada en tarros ni llantas.', 'Tengo un seguro de accidentes personales que me cubre gastos médicos si me accidento. Es barato y me da tranquilidad.'] },
    ],
  },
  {
    id: 'pasto', name: 'Pasto', dept: 'Nariño', region: 'andinoFrio', lat: 1.21, lon: -77.28, temp: 13,
    env: { volcano: { name: 'Volcán Galeras', smoke: true }, mountains: 'high' }, walls: W_COLONIAL,
    shops: ['Barniz de Pasto Mopa-Mopa', 'Cuy Asado El Galeras', 'Lanas Nariñenses', 'Panadería La Catedral', 'Helados de Paila', 'Almacén El Carnaval'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral de Pasto', style: 'colonial', color: '#efe3c8' },
      { kind: 'volcano', slot: 'far', label: 'Volcán Galeras' },
      { kind: 'cathedral', slot: 'NE', label: 'Iglesia de Cristo Rey', style: 'gothic', color: '#d9d2c4' },
      { kind: 'carnival', slot: 'NW', label: 'Carnaval de Negros y Blancos', color: '#e53935' },
      { kind: 'statue', slot: 'plaza', label: 'Plaza de Nariño', color: '#5d4a2e' },
    ],
    npcs: [
      { stop: 'guia', name: 'Andrés Bastidas', role: 'Guía de la Plaza de Nariño', body: 'm', outfit: 'asesor', title: 'El volcán Galeras', lesson: 'El Galeras es un volcán activo: hay que conocer el nivel de alerta y la ruta de evacuación.',
        lines: ['¡Bienvenido a Pasto, la Ciudad Sorpresa! Allá al fondo está el volcán Galeras, que vigila el Servicio Geológico Colombiano.', 'Es un volcán activo. Conozca los niveles de alerta, la ruta de evacuación de su barrio y tenga a mano mascarillas por si cae ceniza.', 'Para su casa, revise si la póliza de hogar incluye eventos de la naturaleza como erupción volcánica y caída de ceniza, y si es por el valor real.'] },
      { stop: 'trabajo', name: 'Doña Rosario Erazo', role: 'Artesana del barniz de Pasto', body: 'f', outfit: 'asesor', title: 'Talleres artesanales', lesson: 'Ventilación y elementos de protección en talleres; ARL para los trabajadores.',
        lines: ['Hago barniz de Pasto con la resina del mopa-mopa: se calienta, se estira y se pega sobre la madera.', 'Trabajamos con calor, cuchillas y solventes. Tenemos buena ventilación, guantes y botiquín.', 'Mis dos ayudantes están afiliados a la ARL. En el Carnaval de Negros y Blancos vendemos mucho, y nunca dejamos el taller sin revisar las conexiones.'] },
      { stop: 'hogar', name: 'Camilo Burbano', role: 'Constructor de carrozas', body: 'm', title: 'Carnaval seguro', lesson: 'Trabajo en alturas al armar carrozas y responsabilidad civil en los desfiles.',
        lines: ['Armamos carrozas gigantes para el Carnaval de Negros y Blancos, en enero. ¡Patrimonio de la humanidad!', 'Para trabajar en lo alto de la carroza usamos arnés y andamio certificado: una caída de cuatro metros es gravísima.', 'Los organizadores contratan responsabilidad civil y coordinan con los organismos de socorro: con miles de personas en la calle, la prevención es lo primero.'] },
    ],
  },
  {
    id: 'popayan', name: 'Popayán', dept: 'Cauca', region: 'andino', lat: 2.44, lon: -76.61, temp: 19,
    env: { volcano: { name: 'Volcán Puracé', smoke: true }, mountains: 'green' }, walls: W_WHITE,
    shops: ['Almacén La Ciudad Blanca', 'Empanadas de Pipián', 'Tamales de Pipián Doña Inés', 'Librería El Morro', 'Droguería Caldas', 'Platería Colonial'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral Basílica Nuestra Señora de la Asunción', style: 'white', color: '#fbfaf6' },
      { kind: 'clockTower', slot: 'NE', label: 'Torre del Reloj' },
      { kind: 'stoneBridge', slot: 'NW', label: 'Puente del Humilladero' },
      { kind: 'hillChurch', slot: 'farW', label: 'Morro de Tulcán' },
      { kind: 'colonialRow', slot: 'SW', label: 'Centro histórico', style: 'white' },
      { kind: 'volcano', slot: 'far', label: 'Volcán Puracé' },
    ],
    npcs: [
      { stop: 'guia', name: 'María Fernanda Velasco', role: 'Guía del centro histórico', body: 'f', outfit: 'asesor', title: 'Lección del terremoto de 1983', lesson: 'El terremoto de 1983 destruyó buena parte del centro: hoy se construye con norma sismorresistente.',
        lines: ['¡Bienvenido a Popayán, la Ciudad Blanca! Por aquí pasan las procesiones de Semana Santa, patrimonio de la humanidad.', 'En 1983 un terremoto destruyó gran parte del centro histórico. La ciudad se reconstruyó y aprendió.', 'Hoy las obras deben cumplir la norma sismorresistente NSR-10. Y una casa asegurada contra terremoto se puede reconstruir sin perderlo todo.'] },
      { stop: 'trabajo', name: 'Libardo Muñoz', role: 'Restaurador de fachadas', body: 'm', outfit: 'trabajo', title: 'Restaurar en alturas', lesson: 'Andamios certificados y arnés en trabajos de fachada.',
        lines: ['Pintamos y restauramos las fachadas blancas del centro.', 'Trabajamos en andamio certificado, con arnés y línea de vida. Y señalizamos el andén para que nada le caiga a un peatón.', 'El contratista tiene póliza de responsabilidad civil: si un balde cae y daña un carro, responde la póliza según sus condiciones.'] },
      { stop: 'hogar', name: 'Doña Inés Collazos', role: 'Tamalera', body: 'f', outfit: 'chef', title: 'Cocina y gas', lesson: 'Revisión periódica de la instalación de gas y detector en la cocina.',
        lines: ['¡Tamales y empanadas de pipián, como los de la abuela!', 'Cocino desde la madrugada. Cada año hago revisar la instalación de gas, y tengo extintor y detector de gas.', 'Mi negocio tiene una póliza que cubre incendio y daños a la mercancía. Con eso duermo tranquila.'] },
    ],
  },
  {
    id: 'mocoa', name: 'Mocoa', dept: 'Putumayo', region: 'amazonia', lat: 1.15, lon: -76.65, temp: 24,
    env: { river: 'Río Mocoa', jungle: true, rainy: true, mountains: 'green' }, walls: W_SELVA,
    shops: ['Almacén El Putumayo', 'Frutas Amazónicas', 'Artesanías Kamëntšá', 'Ferretería La Andina', 'Droguería San Miguel', 'Café de la Montaña'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral de Mocoa', style: 'modern', color: '#f3e6c4' },
      { kind: 'waterfall', slot: 'farW', label: 'Cascada del Fin del Mundo' },
      { kind: 'park', slot: 'NE', label: 'Parque General Santander' },
      { kind: 'sculpture', slot: 'plaza', label: 'Monumento a la vida', style: 'abstract', color: '#2e7d32' },
    ],
    npcs: [
      { stop: 'guia', name: 'Sandra Jojoa', role: 'Líder comunitaria de gestión del riesgo', body: 'f', title: 'Avenida torrencial de 2017', lesson: 'Sistemas de alerta temprana y rutas de evacuación salvan vidas ante avenidas torrenciales.',
        lines: ['En marzo de 2017, una avenida torrencial de los ríos Mocoa, Mulato y Sangoyaco arrasó barrios enteros. Perdimos a muchos vecinos.', 'Hoy hay sistemas de alerta temprana: si suena la sirena o hay lluvia muy fuerte por horas, evacuamos hacia las zonas altas, sin esperar.', 'Nunca construya en la ronda del río. Y si su casa está asegurada, revise que la póliza cubra eventos de la naturaleza.'] },
      { stop: 'trabajo', name: 'Fredy Chindoy', role: 'Guía de ecoturismo', body: 'm', hat: 'gorra', title: 'Turismo de naturaleza', lesson: 'Seguro de accidentes para turistas y protocolos en senderos.',
        lines: ['Llevo turistas a la Cascada del Fin del Mundo. El sendero es hermoso, pero resbaloso.', 'No salimos con lluvia fuerte: las quebradas crecen en minutos. Llevamos botiquín, radio y lazo.', 'Mi agencia tiene seguro de accidentes para cada turista. Es requisito para trabajar bien.'] },
      { stop: 'hogar', name: 'Don Héctor Ortega', role: 'Comerciante', body: 'm', title: 'Reconstruir con seguro', lesson: 'La reconstrucción es más rápida con póliza: sin ella, se depende de ayudas.',
        lines: ['Mi local se lo llevó el agua en 2017 y no tenía ningún seguro.', 'Me tocó empezar de cero con ayudas y préstamos. Hoy tengo póliza para el negocio y la renuevo antes de que venza.', 'Un seguro no evita el desastre, pero le permite levantarse más rápido.'] },
    ],
  },
  // ======================= Región Andina — Eje Cafetero y Antioquia =======================
  {
    id: 'medellin', name: 'Medellín', dept: 'Antioquia', region: 'paisa', lat: 6.25, lon: -75.56, temp: 22,
    env: { river: 'Río Medellín', mountains: 'high' }, walls: ['#c96a3a', '#d98055', '#e4a07a', '#efe6d8', '#f2e2cf'], towers: 8,
    shops: ['Bandeja Paisa La Arriera', 'Arepas de Chócolo', 'Confecciones El Poblado', 'Café de la Montaña', 'Almacén Junín', 'Flores de Santa Elena'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral Metropolitana', style: 'brick', color: '#a5522c' },
      { kind: 'metrocable', slot: 'NW', label: 'Metrocable' },
      { kind: 'metroViaduct', slot: 'NE', label: 'Metro de Medellín' },
      { kind: 'hillChurch', slot: 'farE', label: 'Pueblito Paisa (Cerro Nutibara)' },
      { kind: 'roundSculptures', slot: 'plaza', label: 'Plaza Botero' },
      { kind: 'park', slot: 'SW', label: 'Parque de los Deseos' },
    ],
    npcs: [
      { stop: 'guia', name: 'Valentina Restrepo', role: 'Guía del metro', body: 'f', outfit: 'asesor', title: 'Laderas y deslizamientos', lesson: 'En las laderas, el agua mal manejada causa deslizamientos: hay que reportar grietas y fugas.',
        lines: ['¡Bienvenido a Medellín! El Metro y el Metrocable unen el valle con las comunas de las laderas. La cultura metro es respetar y cuidar.', 'En las laderas, el mayor riesgo son los deslizamientos. Una fuga de agua o un canal tapado puede desestabilizar la montaña.', 'Si ve grietas en paredes o en el terreno, avise a la alcaldía. Y si tiene póliza de hogar, revise si cubre deslizamiento.'] },
      { stop: 'trabajo', name: 'Gloria Estela Zapata', role: 'Operaria de confección', body: 'f', title: 'Confección y ergonomía', lesson: 'Pausas activas y sillas adecuadas previenen lesiones; la ARL acompaña al empleador.',
        lines: ['Trabajo en un taller de confección: Medellín es la capital de la moda.', 'Pasamos horas en la máquina. Hacemos pausas activas, tenemos sillas ajustables y buena luz. El túnel carpiano es un riesgo real.', 'La empresa nos tiene afiliadas a la ARL, que nos ayudó con el programa de prevención de lesiones.'] },
      { stop: 'hogar', name: 'Don Jairo Ochoa', role: 'Silletero de Santa Elena', body: 'm', hat: 'aguadeno', title: 'Feria de las Flores', lesson: 'En eventos masivos: puntos de encuentro, hidratación y responsabilidad civil.',
        lines: ['Cada agosto bajamos con las silletas cargadas de flores en la Feria de las Flores. ¡Pesan como cuarenta kilos!', 'Entrenamos la espalda, cargamos con buena postura y descansamos en el desfile.', 'Si tiene un vehículo en la ciudad, recuerde: el SOAT es obligatorio y las autoridades lo verifican en el RUNT.'] },
    ],
  },
  {
    id: 'manizales', name: 'Manizales', dept: 'Caldas', region: 'paisa', lat: 5.07, lon: -75.52, temp: 17,
    env: { volcano: { name: 'Nevado del Ruiz', snow: true, smoke: true }, mountains: 'high' }, walls: W_ANDINO,
    shops: ['Café Nevado', 'Almacén Cable Aéreo', 'Obleas de la Feria', 'Droguería Chipre', 'Ferretería La Ladera', 'Panadería La Catedral'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral Basílica de Manizales', style: 'tall', color: '#9e9e9e' },
      { kind: 'volcano', slot: 'far', label: 'Nevado del Ruiz', style: 'snow' },
      { kind: 'metrocable', slot: 'NW', label: 'Cable aéreo' },
      { kind: 'equestrian', slot: 'plaza', label: 'Plaza de Bolívar' },
      { kind: 'coffee', slot: 'SW', label: 'Paisaje Cultural Cafetero' },
    ],
    npcs: [
      { stop: 'guia', name: 'Santiago Giraldo', role: 'Guía de Chipre', body: 'm', hat: 'aguadeno', title: 'El Nevado del Ruiz', lesson: 'Armero (1985) enseñó que las alertas se atienden: hay que conocer el nivel de actividad del volcán.',
        lines: ['¡Bienvenido a Manizales! Desde aquí se ve el Nevado del Ruiz, un volcán activo que vigila el Servicio Geológico Colombiano.', 'En 1985 su erupción causó la tragedia de Armero. La lección: las alertas se atienden y las rutas de evacuación se practican.', 'Manizales está en montaña: los deslizamientos en temporada de lluvias son el otro gran riesgo. Asegure su vivienda contra eventos de la naturaleza.'] },
      { stop: 'trabajo', name: 'Luz Mery Arango', role: 'Recolectora de café', body: 'f', hat: 'aguadeno', title: 'Trabajo en el campo', lesson: 'Los recolectores también deben estar afiliados a riesgos laborales.',
        lines: ['Recojo café en las fincas de la ladera. Es trabajo duro, en pendiente y con sol o lluvia.', 'Las caídas, las cortadas y las picaduras son los accidentes más comunes. Uso botas de caucho y manga larga.', 'El caficultor que nos contrata debe afiliarnos a la ARL. Si es por días, también hay formas de cotizar.'] },
      { stop: 'hogar', name: 'Doña Beatriz Salazar', role: 'Vecina de la ladera', body: 'f', outfit: 'asesor', title: 'Muros y canales', lesson: 'Canales limpios y muros técnicos reducen el riesgo de deslizamiento.',
        lines: ['Vivo en una casa en la ladera. Antes del invierno limpiamos canales y bajantes.', 'Si vemos grietas en el muro o el terreno húmedo, llamamos de una vez a la oficina de gestión del riesgo.', 'Nuestro conjunto tiene póliza de áreas comunes que incluye terremoto y deslizamiento, según sus condiciones.'] },
    ],
  },
  {
    id: 'pereira', name: 'Pereira', dept: 'Risaralda', region: 'paisa', lat: 4.81, lon: -75.69, temp: 21,
    env: { river: 'Río Otún', mountains: 'green' }, walls: W_ANDINO, towers: 3,
    shops: ['Café Otún', 'Almacén La Perla', 'Arepas Paisas', 'Droguería Risaralda', 'Calzado del Eje', 'Panadería El Lago'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral Nuestra Señora de la Pobreza', style: 'colonial', color: '#e9dccb' },
      { kind: 'cableBridge', slot: 'farW', label: 'Viaducto César Gaviria Trujillo' },
      { kind: 'sculpture', slot: 'plaza', label: 'Bolívar Desnudo', style: 'figure', color: '#5d4a2e' },
      { kind: 'coffee', slot: 'SW', label: 'Paisaje Cultural Cafetero' },
      { kind: 'park', slot: 'NE', label: 'Parque El Lago' },
    ],
    npcs: [
      { stop: 'guia', name: 'Carolina Montoya', role: 'Guía de la Plaza de Bolívar', body: 'f', title: 'Sismo en el Eje Cafetero', lesson: 'El Eje Cafetero es zona sísmica: el seguro de terremoto y las construcciones seguras son claves.',
        lines: ['¡Bienvenido a Pereira, la Perla del Otún! Esta escultura es el Bolívar Desnudo, del maestro Rodrigo Arenas Betancourt.', 'Al fondo está el viaducto que une Pereira con Dosquebradas.', 'El Eje Cafetero es zona sísmica: lo vivimos en 1999. Asegure su casa contra terremoto y tenga un plan familiar de emergencias.'] },
      { stop: 'trabajo', name: 'Óscar Iván Ríos', role: 'Mototaxista convertido en mensajero', body: 'm', hat: 'gorra', title: 'Motos y domicilios', lesson: 'Casco, chaleco, SOAT vigente y ARL para quienes trabajan en moto.',
        lines: ['Hago domicilios en moto. La moto es mi herramienta de trabajo.', 'Casco certificado bien abrochado, chaleco, guantes y respeto las velocidades. La mayoría de muertos en las vías son motociclistas.', 'Tengo el SOAT al día y cotizo a riesgos laborales como independiente. Un accidente sin ARL deja a la familia desprotegida.'] },
      { stop: 'hogar', name: 'Doña Amparo Henao', role: 'Dueña de una finca cafetera', body: 'f', hat: 'aguadeno', title: 'Finca y agroturismo', lesson: 'Una finca con turistas necesita responsabilidad civil y una póliza para la vivienda.',
        lines: ['Recibimos turistas en la finca para enseñarles el proceso del café.', 'Tenemos barandas en los caminos, botiquín y señalizamos el beneficiadero.', 'Contratamos una póliza de responsabilidad civil por si un visitante se lesiona, y otra para la casa contra incendio y terremoto.'] },
    ],
  },
  {
    id: 'armenia', name: 'Armenia', dept: 'Quindío', region: 'paisa', lat: 4.53, lon: -75.68, temp: 21,
    env: { mountains: 'green' }, walls: W_ANDINO,
    shops: ['Café del Quindío', 'Almacén La Ciudad Milagro', 'Trucha Asada', 'Droguería Cafetera', 'Artesanías del Eje', 'Panadería La Fogata'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral de la Inmaculada Concepción', style: 'modern', color: '#e0e0e0' },
      { kind: 'sculpture', slot: 'plaza', label: 'Monumento al Esfuerzo', style: 'group', color: '#5d4a2e' },
      { kind: 'coffee', slot: 'SW', label: 'Paisaje Cultural Cafetero' },
      { kind: 'park', slot: 'NE', label: 'Parque de la Vida' },
    ],
    npcs: [
      { stop: 'guia', name: 'Jorge Hernán Arias', role: 'Guía de la ciudad', body: 'm', hat: 'aguadeno', title: 'El terremoto de 1999', lesson: 'El sismo de 1999 dejó la lección: construir bien y asegurar la vivienda.',
        lines: ['¡Bienvenido a Armenia, la Ciudad Milagro! Este es el Monumento al Esfuerzo, homenaje a los fundadores.', 'El 25 de enero de 1999 un terremoto destruyó gran parte de la ciudad. Nos levantamos, pero muchas familias no tenían seguro.', 'Hoy repetimos el mensaje: construcción sismorresistente, simulacros y póliza de hogar con terremoto.'] },
      { stop: 'trabajo', name: 'Marleny Cardona', role: 'Barista', body: 'f', outfit: 'chef', title: 'Cafeterías', lesson: 'Quemaduras y cortes: protocolos y botiquín en la cocina.',
        lines: ['Preparo café de origen del Quindío. ¡Pruebe un filtrado!', 'Con la máquina de espresso y el agua hirviendo, las quemaduras son el accidente más común. Usamos guantes y orden en la barra.', 'El negocio tiene ARL para los empleados y una póliza que protege los equipos contra daños.'] },
      { stop: 'hogar', name: 'Juan Pablo Quintero', role: 'Estudiante', body: 'm', title: 'Seguro estudiantil', lesson: 'El seguro estudiantil de accidentes cubre gastos médicos por accidentes según la póliza.',
        lines: ['En mi colegio pagamos un seguro estudiantil de accidentes al inicio del año.', 'Cuando me torcí el tobillo en educación física, la póliza cubrió la atención médica.', 'No reemplaza a la EPS, pero ayuda con lo que la EPS no cubre, según las condiciones.'] },
    ],
  },
  {
    id: 'ibague', name: 'Ibagué', dept: 'Tolima', region: 'andino', lat: 4.44, lon: -75.23, temp: 24,
    env: { volcano: { name: 'Nevado del Tolima', snow: true }, mountains: 'green', river: 'Río Combeima' }, walls: W_ANDINO,
    shops: ['Lechona Tolimense', 'Tamales del Tolima', 'Almacén Musical', 'Instrumentos La Bandola', 'Droguería Combeima', 'Panadería El Conservatorio'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral Primada de Ibagué', style: 'colonial', color: '#f2d7b6' },
      { kind: 'building', slot: 'NE', label: 'Conservatorio del Tolima', style: 'colonial', color: '#f6e7c1' },
      { kind: 'building', slot: 'NW', label: 'Panóptico de Ibagué', style: 'brick', color: '#a1887f' },
      { kind: 'volcano', slot: 'far', label: 'Nevado del Tolima', style: 'snow' },
      { kind: 'statue', slot: 'plaza', label: 'Plaza de Bolívar', color: '#5d4a2e' },
    ],
    npcs: [
      { stop: 'guia', name: 'Daniela Lozano', role: 'Música del Conservatorio', body: 'f', title: 'Ciudad Musical', lesson: 'Los instrumentos valiosos se pueden asegurar contra daño y hurto.',
        lines: ['¡Bienvenido a Ibagué, la Ciudad Musical de Colombia! El Conservatorio del Tolima formó a generaciones de músicos.', 'Mi violín vale más que una moto. Lo aseguré contra daño accidental y hurto, también cuando viajo.', 'Lea bien la póliza: exige guardarlo en su estuche y no dejarlo en el carro.'] },
      { stop: 'trabajo', name: 'Edwin Varón', role: 'Guía del cañón del Combeima', body: 'm', hat: 'gorra', title: 'Crecientes súbitas', lesson: 'Los ríos de montaña crecen en minutos: no acampar en la orilla.',
        lines: ['Llevo caminantes por el cañón del Combeima, camino al Nevado del Tolima.', 'El Combeima puede crecer de repente con lluvia arriba en la montaña: nunca acampamos en la orilla.', 'Los turistas viajan con seguro de accidentes y yo con mi ARL de independiente.'] },
      { stop: 'hogar', name: 'Doña Fanny Bonilla', role: 'Lechonera', body: 'f', outfit: 'chef', title: 'Cocinas grandes', lesson: 'Hornos y gas: mantenimiento y póliza para el negocio.',
        lines: ['¡Lechona tolimense con arepa y tamal! Asamos en horno grande desde la madrugada.', 'El horno y el gas se revisan cada mes. Tengo dos extintores y el personal sabe usarlos.', 'El negocio tiene póliza contra incendio y responsabilidad civil por si un cliente se enferma o se lesiona.'] },
    ],
  },
  {
    id: 'neiva', name: 'Neiva', dept: 'Huila', region: 'andino', lat: 2.93, lon: -75.28, temp: 28,
    env: { river: 'Río Magdalena', mountains: 'low' }, walls: W_LLANO,
    shops: ['Asado Huilense', 'Achiras del Huila', 'Almacén El Sanjuanero', 'Droguería Opita', 'Sombreros Suaza', 'Bizcochos de Achira'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral de la Inmaculada Concepción', style: 'gothic', color: '#c8b8a0' },
      { kind: 'sculpture', slot: 'river', label: 'Monumento a La Gaitana', style: 'woman', color: '#5d4a2e' },
      { kind: 'boats', slot: 'river', label: 'Malecón del río Magdalena' },
      { kind: 'badlands', slot: 'farE', label: 'Desierto de la Tatacoa (al norte)' },
      { kind: 'statue', slot: 'plaza', label: 'Parque Santander', color: '#5d4a2e' },
    ],
    npcs: [
      { stop: 'guia', name: 'Yuly Andrea Perdomo', role: 'Guía del malecón', body: 'f', title: 'Calor y río', lesson: 'Golpe de calor e inmersión en el río: prevención básica en tierra caliente.',
        lines: ['¡Bienvenido a Neiva! Esta es La Gaitana, la cacica que resistió a los conquistadores.', 'Aquí hace mucho calor: tome agua, use sombrero y busque la sombra al mediodía.', 'El río Magdalena tiene corrientes peligrosas: no se bañe donde no hay salvavidas.'] },
      { stop: 'trabajo', name: 'Robinson Cerquera', role: 'Trabajador de una arrocera', body: 'm', hat: 'gorra', outfit: 'trabajo', title: 'Agroindustria', lesson: 'Máquinas, ruido y polvo: protección auditiva y respiratoria con ARL.',
        lines: ['Trabajo en un molino de arroz. Hay bandas, ruido y mucho polvo.', 'Uso protección auditiva, tapabocas adecuado y nunca meto la mano en una máquina en movimiento.', 'La empresa nos tiene en ARL y hace exámenes médicos periódicos.'] },
      { stop: 'hogar', name: 'Don Ernesto Polanía', role: 'Organizador del San Pedro', body: 'm', hat: 'vueltiao', title: 'Festival del Bambuco', lesson: 'Eventos con pólvora: solo con permisos; nunca manipularla en casa.',
        lines: ['En junio celebramos el Festival del Bambuco en San Juan y San Pedro. ¡Hay reinado y desfile!', 'La pólvora solo la manejan expertos con permiso. En casa, ni a los niños ni a los adultos.', 'El comité organizador contrata responsabilidad civil y coordina con bomberos y Cruz Roja.'] },
    ],
  },
  {
    id: 'tunja', name: 'Tunja', dept: 'Boyacá', region: 'andinoFrio', lat: 5.53, lon: -73.36, temp: 13,
    env: { mountains: 'high' }, walls: W_COLONIAL,
    shops: ['Almojábanas Boyacenses', 'Ruanas de Nobsa', 'Cuchuco de Trigo', 'Almacén El Pozo', 'Droguería Santiago', 'Quesos Paipa'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral Basílica Santiago de Tunja', style: 'colonial', color: '#d8cdb5' },
      { kind: 'equestrian', slot: 'plaza', label: 'Plaza de Bolívar' },
      { kind: 'colonialRow', slot: 'SW', label: 'Casas coloniales', style: 'white' },
      { kind: 'stoneBridge', slot: 'NW', label: 'Puente de Boyacá (réplica)' },
      { kind: 'park', slot: 'NE', label: 'Pozo de Donato' },
    ],
    npcs: [
      { stop: 'guia', name: 'Camila Rojas', role: 'Guía de la Plaza de Bolívar', body: 'f', outfit: 'asesor', title: 'Heladas y frío', lesson: 'Las heladas dañan cultivos: existen seguros agropecuarios con apoyo del Estado.',
        lines: ['¡Bienvenido a Tunja! Esta plaza es de las más grandes de Colombia, y cerca está el Puente de Boyacá, donde se selló la independencia en 1819.', 'Aquí hace frío y en temporada seca caen heladas que queman los cultivos de papa.', 'Los campesinos pueden tomar seguro agropecuario contra heladas y otros eventos; el Estado subsidia parte de la prima.'] },
      { stop: 'trabajo', name: 'Wilson Pulido', role: 'Minero de carbón', body: 'm', outfit: 'trabajo', title: 'Minería de carbón', lesson: 'Gases y derrumbes: la minería subterránea exige controles estrictos y ARL.',
        lines: ['Boyacá es tierra de minería de carbón. Bajo a la mina con casco, lámpara, autorrescatador y detector de gases.', 'El metano puede explotar. Por eso la mina debe tener ventilación y medición permanente.', 'Todo minero debe estar afiliado a la ARL con la clase de riesgo correcta. La minería informal mata a muchos.'] },
      { stop: 'hogar', name: 'Doña Gilma Sanabria', role: 'Tejedora de ruanas', body: 'f', outfit: 'asesor', title: 'Calefacción segura', lesson: 'Monóxido de carbono: nunca usar estufas de carbón o gas en espacios cerrados.',
        lines: ['Tejo ruanas de lana virgen. ¡Con este frío se venden todas!', 'Ojo con las estufas de carbón o de gas en cuartos cerrados: el monóxido de carbono no huele y mata.', 'Ventile siempre y haga revisar el calentador. Mi póliza de hogar también cubre incendio.'] },
    ],
  },
  {
    id: 'bucaramanga', name: 'Bucaramanga', dept: 'Santander', region: 'andino', lat: 7.12, lon: -73.12, temp: 24,
    env: { mountains: 'green' }, walls: W_ANDINO, towers: 5,
    shops: ['Hormigas Culonas', 'Mute Santandereano', 'Calzado Bucaramanga', 'Almacén Cabecera', 'Droguería La Ciudad Bonita', 'Oblea y Bocadillo'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral de la Sagrada Familia', style: 'gothic', color: '#d9d2c4' },
      { kind: 'park', slot: 'NE', label: 'Parque Santander' },
      { kind: 'badlands', slot: 'farW', label: 'Escarpe y cañón del Chicamocha' },
      { kind: 'statue', slot: 'plaza', label: 'Parque García Rovira', color: '#5d4a2e' },
      { kind: 'park', slot: 'SW', label: 'Parque de los Niños' },
    ],
    npcs: [
      { stop: 'guia', name: 'Natalia Serrano', role: 'Guía de la Ciudad de los Parques', body: 'f', title: 'Erosión y escarpe', lesson: 'La erosión del escarpe amenaza viviendas: no construir al borde.',
        lines: ['¡Bienvenido a Bucaramanga, la Ciudad de los Parques! Hay más de cien parques en la ciudad.', 'La ciudad está sobre una meseta con un escarpe que se erosiona. Construir al borde es muy peligroso.', 'La región también es sísmica: el nido sísmico de Bucaramanga produce muchos temblores. Asegure su vivienda contra terremoto.'] },
      { stop: 'trabajo', name: 'Fabián Duarte', role: 'Fabricante de calzado', body: 'm', title: 'Talleres de calzado', lesson: 'Pegantes y solventes: ventilación, guantes y ARL.',
        lines: ['Bucaramanga es famosa por su calzado. En mi taller cortamos, cosemos y pegamos.', 'Los pegantes tienen solventes: trabajamos con extracción de aire y guantes.', 'Mis cinco trabajadores están en ARL. Y la bodega tiene póliza contra incendio, porque el cuero y los químicos se prenden fácil.'] },
      { stop: 'hogar', name: 'Doña Cecilia Mantilla', role: 'Vendedora de hormigas culonas', body: 'f', hat: 'gorra', title: 'Sismos frecuentes', lesson: 'Plan familiar de emergencia: punto de encuentro y kit.',
        lines: ['¡Hormigas culonas tostadas, tradición santandereana!', 'Aquí tiembla seguido. En mi casa tenemos el kit de emergencia: agua, linterna, radio, botiquín y documentos en bolsa plástica.', 'Y el punto de encuentro de la familia es el parque de la esquina.'] },
    ],
  },
  {
    id: 'cucuta', name: 'Cúcuta', dept: 'Norte de Santander', region: 'andino', lat: 7.89, lon: -72.5, temp: 28,
    env: { river: 'Río Táchira', mountains: 'low' }, walls: W_LLANO, towers: 2,
    shops: ['Pastelitos Cucuteños', 'Mute de Cúcuta', 'Almacén La Frontera', 'Droguería del Norte', 'Variedades Santander', 'Calzado La Sexta'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral de San José', style: 'colonial', color: '#efe3c8' },
      { kind: 'intlBridge', slot: 'river', label: 'Puente Internacional Simón Bolívar' },
      { kind: 'equestrian', slot: 'plaza', label: 'Parque Santander' },
      { kind: 'park', slot: 'NE', label: 'Templo Histórico (Villa del Rosario)' },
    ],
    npcs: [
      { stop: 'guia', name: 'Kelly Rangel', role: 'Guía de la frontera', body: 'f', title: 'Ciudad de frontera', lesson: 'Viajeros y migrantes: documentos, salud y asistencia médica.',
        lines: ['¡Bienvenido a Cúcuta! Este es el Puente Internacional Simón Bolívar, que nos une con Venezuela.', 'Por aquí pasan miles de personas cada día. Muchas familias migrantes buscan afiliarse al sistema de salud cuando regularizan su situación.', 'Si usted viaja al exterior, revise que tenga asistencia médica en viaje: una urgencia afuera puede costar muchísimo.'] },
      { stop: 'trabajo', name: 'Javier Villamizar', role: 'Conductor de carga', body: 'm', hat: 'gorra', outfit: 'trabajo', title: 'Transporte de carga', lesson: 'Seguro de transporte de mercancías y responsabilidad civil para transportadores.',
        lines: ['Manejo tractomula entre Cúcuta y el centro del país.', 'Descanso cada cierto tiempo: la fatiga causa muchos accidentes. Reviso frenos y llantas antes de salir.', 'La carga viaja con seguro de transporte de mercancías y el vehículo con responsabilidad civil. Sin eso, ninguna empresa me contrata.'] },
      { stop: 'hogar', name: 'Doña Mireya Peñaranda', role: 'Pastelera', body: 'f', outfit: 'chef', title: 'Calor y alimentos', lesson: 'Cadena de frío: con calor los alimentos se dañan rápido.',
        lines: ['¡Pastelitos de pollo y de carne, recién hechos!', 'Con 35 grados la comida se daña en un momento. Mantengo la nevera bien y no dejo nada al sol.', 'Mi negocio tiene responsabilidad civil por si un cliente se intoxica. Pero la higiene es la mejor póliza.'] },
    ],
  },
  // ======================= Región Caribe =======================
  {
    id: 'cartagena', name: 'Cartagena', dept: 'Bolívar', region: 'caribe', lat: 10.39, lon: -75.51, temp: 28,
    env: { sea: 'Mar Caribe' }, walls: ['#f6c945', '#f28b54', '#5bb5d6', '#e25b7b', '#9bd36a', '#fbfaf6'], towers: 6,
    shops: ['Cocadas de las Palenqueras', 'Arepa de Huevo', 'Esmeraldas Coloniales', 'Almacén Getsemaní', 'Sombreros El Portal', 'Jugos de Corozo'],
    landmarks: [
      { kind: 'clockTower', slot: 'plaza', label: 'Torre del Reloj' },
      { kind: 'wall', slot: 'NW', label: 'Murallas de Cartagena' },
      { kind: 'fortress', slot: 'farE', label: 'Castillo San Felipe de Barajas' },
      { kind: 'cathedral', slot: 'north', label: 'Catedral de Santa Catalina', style: 'colonial', color: '#f2d7b6' },
      { kind: 'colonialRow', slot: 'SW', label: 'Balcones del centro histórico', style: 'colonial' },
      { kind: 'beachTowers', slot: 'sea', label: 'Bocagrande' },
    ],
    npcs: [
      { stop: 'guia', name: 'Rosmery Cassiani', role: 'Palenquera', body: 'f', title: 'Turismo y calor', lesson: 'Turistas: hidratación, protector solar y asistencia médica en viaje.',
        lines: ['¡Cocadas, alegrías y frutas, mi amor! Soy palenquera, de San Basilio de Palenque.', 'Muchos turistas se insolan caminando por las murallas al mediodía. Agua, sombrero y protector solar.', 'Los visitantes deberían viajar con asistencia médica. Una urgencia sin seguro arruina las vacaciones.'] },
      { stop: 'trabajo', name: 'Kevin Julio', role: 'Lanchero', body: 'm', hat: 'gorra', title: 'Paseos en lancha', lesson: 'Chalecos, capacidad máxima y pólizas del transporte marítimo turístico.',
        lines: ['Llevo turistas a las islas del Rosario en lancha.', 'Todos con chaleco salvavidas, nunca más pasajeros de la capacidad, y si la Capitanía cierra el puerto por mar de leva, no salimos.', 'La empresa debe tener sus pólizas. Un turista debe preguntar antes de subirse.'] },
      { stop: 'hogar', name: 'Don Alcides Marimón', role: 'Dueño de una casa colonial', body: 'm', hat: 'vueltiao', title: 'Casas patrimoniales', lesson: 'Humedad, salitre e incendio: mantenimiento y póliza para inmuebles antiguos.',
        lines: ['Mi casa tiene más de doscientos años. El salitre y la humedad se comen las paredes y la madera.', 'Revisamos el cableado viejo: un corto en una casa de madera es un incendio seguro.', 'Asegurar un inmueble patrimonial requiere avalúo del valor de reconstrucción. Si se asegura por menos, hay infraseguro.'] },
    ],
  },
  {
    id: 'santamarta', name: 'Santa Marta', dept: 'Magdalena', region: 'caribe', lat: 11.24, lon: -74.2, temp: 28,
    env: { sea: 'Bahía de Santa Marta', mountains: 'high' }, walls: W_CARIBE, towers: 3,
    shops: ['Pescado Frito El Rodadero', 'Cayeye Samario', 'Almacén La Bahía', 'Artesanías Arhuacas', 'Droguería del Camellón', 'Jugos La Sierra'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral Basílica de Santa Marta', style: 'white', color: '#fbfaf6' },
      { kind: 'pier', slot: 'sea', label: 'Camellón de la Bahía' },
      { kind: 'beachTowers', slot: 'sea', label: 'El Rodadero' },
      { kind: 'building', slot: 'NE', label: 'Quinta de San Pedro Alejandrino', style: 'white', color: '#fbfaf6' },
      { kind: 'artisans', slot: 'SW', label: 'Artesanías de la Sierra Nevada' },
      { kind: 'statue', slot: 'plaza', label: 'Parque de los Novios', color: '#5d4a2e' },
    ],
    npcs: [
      { stop: 'guia', name: 'Marlon Vives', role: 'Salvavidas', body: 'm', hat: 'gorra', title: 'Playas seguras', lesson: 'Bañarse solo donde hay salvavidas y respetar las banderas.',
        lines: ['¡Bienvenido a Santa Marta, la ciudad más antigua de Colombia! Esta es la bahía y allá el Camellón.', 'Báñese solo donde hay salvavidas y mire las banderas: roja es no entrar al mar.', 'La mayoría de ahogamientos ocurren por confianza o después de tomar alcohol.'] },
      { stop: 'trabajo', name: 'Luz Dary Pinto', role: 'Brigadista forestal', body: 'f', outfit: 'trabajo', title: 'Incendios forestales', lesson: 'En temporada seca, una fogata o una colilla puede quemar la Sierra.',
        lines: ['En temporada seca hay incendios forestales en los cerros y en la Sierra Nevada.', 'Nunca haga fogatas ni bote colillas o vidrios en el monte. Una chispa basta.', 'Las fincas y hoteles cercanos al bosque deberían revisar si su póliza cubre incendio forestal que llegue a sus instalaciones.'] },
      { stop: 'hogar', name: 'Doña Nancy Dávila', role: 'Vecina de un barrio alto', body: 'f', title: 'Agua y sequía', lesson: 'Ahorrar y almacenar agua de forma segura; tanques tapados contra el dengue.',
        lines: ['En Santa Marta el agua escasea en tiempo seco. Llenamos tanques cuando llega.', 'Los tanques van tapados: el agua quieta destapada es criadero de zancudos del dengue.', 'Y ojo con las conexiones eléctricas de las motobombas: que estén bien instaladas y lejos del agua.'] },
    ],
  },
  {
    id: 'riohacha', name: 'Riohacha', dept: 'La Guajira', region: 'caribe', lat: 11.54, lon: -72.91, temp: 29,
    env: { sea: 'Mar Caribe' }, walls: W_LLANO,
    shops: ['Mochilas Wayuu', 'Friche Guajiro', 'Almacén El Muelle', 'Chirrinchi y Dulces', 'Droguería La Guajira', 'Pescadería Riohacha'],
    landmarks: [
      { kind: 'pier', slot: 'sea', label: 'Muelle turístico de Riohacha' },
      { kind: 'cathedral', slot: 'north', label: 'Catedral Nuestra Señora de los Remedios', style: 'white', color: '#fbfaf6' },
      { kind: 'artisans', slot: 'SW', label: 'Artesanas wayuu' },
      { kind: 'statue', slot: 'plaza', label: 'Parque Almirante Padilla', color: '#5d4a2e' },
    ],
    npcs: [
      { stop: 'guia', name: 'Yasmina Epiayú', role: 'Artesana wayuu', body: 'f', title: 'Viento, sol y agua', lesson: 'Sequía y escasez de agua: el agua segura es salud.',
        lines: ['Bienvenido a Riohacha. Tejo mochilas wayuu: cada diseño cuenta una historia de mi familia.', 'Aquí el sol y el viento son fuertes y el agua escasea. El agua para tomar debe ser hervida o tratada.', 'En mi comunidad organizamos un ahorro colectivo para emergencias. Un microseguro de vida también nos ayudaría.'] },
      { stop: 'trabajo', name: 'Alexander Brito', role: 'Pescador artesanal', body: 'm', hat: 'gorra', title: 'Pesca artesanal', lesson: 'Chaleco, radio y aviso de salida: la pesca es de alto riesgo.',
        lines: ['Salgo a pescar en cayuco antes del amanecer.', 'Siempre aviso a dónde voy y a qué hora vuelvo, llevo chaleco y no salgo si la Capitanía avisa mal tiempo.', 'Los pescadores podemos cotizar a riesgos laborales como independientes. Casi nadie lo sabe.'] },
      { stop: 'hogar', name: 'Don Rafael Brugés', role: 'Dueño de un restaurante', body: 'm', hat: 'vueltiao', title: 'Negocios frente al mar', lesson: 'El salitre daña equipos eléctricos: mantenimiento y póliza de equipos.',
        lines: ['Mi restaurante está frente al mar. El salitre daña neveras y aires acondicionados.', 'Hacemos mantenimiento cada tres meses y tenemos los equipos asegurados contra daño.', 'Con la temporada de huracanes en el Caribe, revisamos también que la póliza incluya vientos fuertes.'] },
    ],
  },
  {
    id: 'valledupar', name: 'Valledupar', dept: 'Cesar', region: 'caribe', lat: 10.46, lon: -73.25, temp: 28,
    env: { river: 'Río Guatapurí', mountains: 'high' }, walls: W_CARIBE,
    shops: ['Acordeones El Cacique', 'Almacén La Leyenda', 'Chivo Guisado', 'Droguería El Cesar', 'Mochilas Arhuacas', 'Queso Costeño'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral Nuestra Señora del Rosario', style: 'white', color: '#fbfaf6' },
      { kind: 'sculpture', slot: 'NE', label: 'Monumento a La Pilonera Mayor', style: 'woman', color: '#5d4a2e' },
      { kind: 'stage', slot: 'plaza', label: 'Plaza Alfonso López' },
      { kind: 'artisans', slot: 'SW', label: 'Artesanías arhuacas' },
      { kind: 'park', slot: 'NW', label: 'Balneario Hurtado' },
    ],
    npcs: [
      { stop: 'guia', name: 'Iván Daza', role: 'Acordeonero', body: 'm', hat: 'vueltiao', title: 'Festival Vallenato', lesson: 'Eventos masivos: plan de emergencias, hidratación y responsabilidad civil.',
        lines: ['¡Bienvenido a Valledupar, la cuna del vallenato! En esta plaza se corona al Rey Vallenato cada año.', 'En el festival se reúnen miles de personas: los organizadores necesitan plan de emergencias y póliza de responsabilidad civil.', 'Y usted, tome agua y no maneje si se tomó unos tragos.'] },
      { stop: 'trabajo', name: 'Yeinis Oñate', role: 'Ganadera', body: 'f', hat: 'vueltiao', title: 'Ganadería', lesson: 'Seguro agropecuario y ARL en las fincas.',
        lines: ['Tenemos una finca ganadera. El trabajo con animales grandes tiene sus riesgos: patadas, caídas, cortadas.', 'Los vaqueros están afiliados a la ARL. Y aseguramos el ganado con una póliza agropecuaria.', 'Con la sequía, el seguro y la reserva de agua y pasto hacen la diferencia.'] },
      { stop: 'hogar', name: 'Doña Esther Mendoza', role: 'Bañista del Guatapurí', body: 'f', title: 'Ríos de montaña', lesson: 'El Guatapurí puede crecer de repente por lluvias en la Sierra.',
        lines: ['El río Guatapurí baja frío de la Sierra Nevada. ¡Es delicioso!', 'Pero si llueve en la sierra, crece de repente aunque aquí haga sol. Hay que salirse al primer aviso.', 'Nunca deje a los niños solos en el agua.'] },
    ],
  },
  {
    id: 'monteria', name: 'Montería', dept: 'Córdoba', region: 'caribe', lat: 8.75, lon: -75.88, temp: 28,
    env: { river: 'Río Sinú' }, walls: W_CARIBE,
    shops: ['Sombreros Vueltiaos Tuchín', 'Mote de Queso', 'Almacén La Ronda', 'Bollos y Butifarras', 'Droguería del Sinú', 'Queso Costeño'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral San Jerónimo', style: 'white', color: '#f4f1ea' },
      { kind: 'boats', slot: 'river', label: 'Ronda del Sinú y planchones' },
      { kind: 'park', slot: 'NE', label: 'Parque Lineal Ronda del Sinú' },
      { kind: 'sculpture', slot: 'plaza', label: 'Monumento al sombrero vueltiao', style: 'abstract', color: '#ece0bf' },
    ],
    npcs: [
      { stop: 'guia', name: 'Luis Fernando Petro', role: 'Guía de la Ronda del Sinú', body: 'm', hat: 'vueltiao', title: 'Inundaciones del Sinú', lesson: 'Temporada de lluvias: el Sinú crece y las veredas bajas se inundan.',
        lines: ['¡Bienvenido a Montería! Esta es la Ronda del Sinú, y esos son los planchones que cruzan el río.', 'En temporada de lluvias el Sinú crece y las zonas bajas se inundan. Las alertas se atienden.', 'Las fincas ganaderas aseguran sus animales y cultivos con seguro agropecuario.'] },
      { stop: 'trabajo', name: 'Ana Milena Doria', role: 'Planchonera', body: 'f', hat: 'gorra', title: 'Cruzar el río', lesson: 'Capacidad máxima y chalecos en el transporte fluvial.',
        lines: ['Mi familia maneja un planchón: cruzamos gente y motos de una orilla a otra.', 'No sobrecargamos y tenemos chalecos para todos.', 'Como trabajadora independiente, cotizo a riesgos laborales. El río no perdona errores.'] },
      { stop: 'hogar', name: 'Don Teófilo Lora', role: 'Artesano del vueltiao', body: 'm', hat: 'vueltiao', title: 'Artesanía y comercio', lesson: 'Un microseguro protege la mercancía de los pequeños comercios.',
        lines: ['Este sombrero vueltiao se teje con caña flecha. Uno fino lleva semanas de trabajo.', 'Guardamos la mercancía en un local con buena instalación eléctrica: un incendio acaba con meses de trabajo.', 'Con la asociación de artesanos tomamos un microseguro para la mercancía.'] },
    ],
  },
  {
    id: 'sincelejo', name: 'Sincelejo', dept: 'Sucre', region: 'caribe', lat: 9.3, lon: -75.4, temp: 28,
    env: { mountains: 'low' }, walls: W_CARIBE,
    shops: ['Bollos de Yuca', 'Almacén Majagual', 'Queso Sabanero', 'Droguería Sucre', 'Hamacas San Jacinto', 'Suero Costeño'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral San Francisco de Asís', style: 'white', color: '#fbfaf6' },
      { kind: 'park', slot: 'NE', label: 'Parque Santander' },
      { kind: 'artisans', slot: 'SW', label: 'Hamacas de San Jacinto' },
      { kind: 'fountain', slot: 'plaza', label: 'Plaza Majagual' },
    ],
    npcs: [
      { stop: 'guia', name: 'Wendy Arrieta', role: 'Guía de la Plaza Majagual', body: 'f', title: 'Calor y salud', lesson: 'Hidratación y atención a personas mayores en olas de calor.',
        lines: ['¡Bienvenido a Sincelejo, la Perla de la Sabana!', 'En olas de calor, cuide a los abuelos y a los niños: agua frecuente, ropa fresca y nada de sol al mediodía.', 'Un mareo con piel seca y caliente puede ser golpe de calor: busque atención médica.'] },
      { stop: 'trabajo', name: 'Eder Tovar', role: 'Mototaxista', body: 'm', hat: 'gorra', title: 'Moto y SOAT', lesson: 'El SOAT cubre la atención de los heridos en accidentes de tránsito; el casco salva vidas.',
        lines: ['Trabajo en moto llevando gente. Es el sustento de mi casa.', 'Llevo casco para mí y otro para el pasajero, bien abrochados. Y el SOAT siempre al día.', 'El SOAT cubre la atención médica de los heridos, incluido el pasajero. Sin él, la deuda puede ser enorme.'] },
      { stop: 'hogar', name: 'Doña Ledys Barrios', role: 'Tejedora de hamacas', body: 'f', title: 'Talleres en casa', lesson: 'Orden, buena luz y extintor en los talleres familiares.',
        lines: ['Tejemos hamacas en el telar de la casa, como nos enseñaron las abuelas.', 'Los hilos y el algodón se prenden fácil: el taller está lejos de la cocina y tengo extintor.', 'Con una póliza pequeña protegí el telar y la mercancía.'] },
    ],
  },
  {
    id: 'sanandres', name: 'San Andrés', dept: 'San Andrés, Providencia y Santa Catalina', region: 'insular', lat: 12.58, lon: -81.7, temp: 28,
    env: { sea: 'Mar de los siete colores' }, walls: ['#ffd54f', '#4fc3f7', '#f48fb1', '#aed581', '#ffffff', '#ffb74d'],
    shops: ['Rondón Isleño', 'Coco Bread', 'Almacén Duty Free', 'Buceo Siete Colores', 'Droguería Isleña', 'Artesanías Raizales'],
    landmarks: [
      { kind: 'islet', slot: 'sea', label: 'Johnny Cay' },
      { kind: 'pier', slot: 'sea', label: 'Muelle de la Peatonal' },
      { kind: 'cathedral', slot: 'north', label: 'Primera Iglesia Bautista', style: 'white', color: '#fbfaf6' },
      { kind: 'park', slot: 'NE', label: 'Peatonal Spratt Bight' },
    ],
    npcs: [
      { stop: 'guia', name: 'Shirley Archbold', role: 'Guía raizal', body: 'f', title: 'Huracanes', lesson: 'Temporada de huracanes: plan de emergencia y póliza de hogar con vientos fuertes.',
        lines: ['Welcome! ¡Bienvenido a San Andrés! Mire el mar de los siete colores y allá Johnny Cay.', 'En 2020 el huracán Iota destruyó casi toda Providencia. Aprendimos que hay que prepararse: techos asegurados, refugio identificado y kit.', 'Revise que la póliza de hogar cubra huracán y vientos fuertes, y por el valor real de reconstrucción.'] },
      { stop: 'trabajo', name: 'Ray Hooker', role: 'Instructor de buceo', body: 'm', hat: 'gorra', title: 'Buceo y turismo', lesson: 'Certificación, equipo revisado y seguro de accidentes para buzos.',
        lines: ['Enseño buceo en los arrecifes. ¡No toque el coral!', 'Nadie baja sin chequeo del equipo, compañero de buceo y respeto por los tiempos de descompresión.', 'La escuela tiene responsabilidad civil y los buzos viajan con seguro de accidentes.'] },
      { stop: 'hogar', name: 'Miss Elena Forbes', role: 'Cocinera de rondón', body: 'f', outfit: 'chef', title: 'Viajar asegurado', lesson: 'Asistencia en viaje para turistas: urgencias y traslados aéreos son costosos.',
        lines: ['¡Rondón con pescado, caracol y coco! El plato de la isla.', 'Muchos turistas se lastiman en moto o en el mar. Un traslado al continente en avión ambulancia cuesta muchísimo.', 'Por eso recomiendo viajar con asistencia médica y alquilar motos solo con casco.'] },
    ],
  },
  // ======================= Orinoquía y Amazonía =======================
  {
    id: 'villavicencio', name: 'Villavicencio', dept: 'Meta', region: 'llanos', lat: 4.14, lon: -73.63, temp: 27,
    env: { savanna: true, mountains: 'green' }, walls: W_LLANO, towers: 2,
    shops: ['Mamona a la Llanera', 'Almacén El Joropo', 'Talabartería El Llano', 'Droguería Meta', 'Arpas y Cuatros', 'Cachama Asada'],
    landmarks: [
      { kind: 'sculpture', slot: 'NE', label: 'Monumento a los Fundadores', style: 'group', color: '#5d4a2e' },
      { kind: 'cathedral', slot: 'north', label: 'Catedral Nuestra Señora del Carmen', style: 'modern', color: '#f3e2c0' },
      { kind: 'moriches', slot: 'far', label: 'Llanos Orientales' },
      { kind: 'statue', slot: 'plaza', label: 'Parque Los Libertadores', color: '#5d4a2e' },
    ],
    npcs: [
      { stop: 'guia', name: 'Edilberto Rey', role: 'Llanero', body: 'm', hat: 'llanero', title: 'La vía al Llano', lesson: 'Antes de viajar, revisar el estado de la vía: los cierres por derrumbes son frecuentes.',
        lines: ['¡Bienvenido a Villavicencio, la puerta del Llano! Este es el Monumento a los Fundadores.', 'La vía Bogotá–Villavicencio tiene tramos con derrumbes en invierno. Antes de viajar, consulte el estado de la vía.', 'Viaje con SOAT al día, revisión técnico-mecánica y, si puede, póliza de autos con asistencia en carretera.'] },
      { stop: 'trabajo', name: 'Yurley Baquero', role: 'Trabajadora petrolera', body: 'f', outfit: 'trabajo', title: 'Industria petrolera', lesson: 'Trabajo en caliente, espacios confinados y alturas: permisos y ARL de riesgo alto.',
        lines: ['Trabajo en un campo petrolero del Meta.', 'Cada tarea peligrosa necesita permiso de trabajo: en caliente, en alturas o en espacios confinados.', 'Estamos afiliados a la ARL en la clase de riesgo que corresponde, y la empresa tiene pólizas de responsabilidad civil y ambientales.'] },
      { stop: 'hogar', name: 'Doña Clemencia Parrado', role: 'Cocinera de mamona', body: 'f', outfit: 'chef', title: 'Asados al aire libre', lesson: 'Fogones de leña: distancia de techos y materiales que arden.',
        lines: ['¡Mamona a la llanera, asada en vara durante horas!', 'El fogón de leña está lejos del techo de palma y tengo baldes de agua y extintor.', 'En temporada seca hay quemas en la sabana: nunca se queme basura al aire libre.'] },
    ],
  },
  {
    id: 'yopal', name: 'Yopal', dept: 'Casanare', region: 'llanos', lat: 5.34, lon: -72.39, temp: 27,
    env: { savanna: true, river: 'Río Cravo Sur' }, walls: W_LLANO,
    shops: ['Almacén Casanare', 'Talabartería La Iguana', 'Carne a la Llanera', 'Droguería Yopal', 'Sombreros Llaneros', 'Pan de Arroz'],
    landmarks: [
      { kind: 'park', slot: 'NE', label: 'Parque La Iguana' },
      { kind: 'cathedral', slot: 'north', label: 'Catedral San José', style: 'modern', color: '#f6ead2' },
      { kind: 'moriches', slot: 'far', label: 'Sabanas del Casanare' },
      { kind: 'sculpture', slot: 'plaza', label: 'Monumento al Llanero', style: 'figure', color: '#5d4a2e' },
    ],
    npcs: [
      { stop: 'guia', name: 'Yenny Chaparro', role: 'Guía del Parque La Iguana', body: 'f', hat: 'llanero', title: 'Inundación y sequía', lesson: 'El Casanare vive inundaciones en invierno y sequías en verano: seguros agropecuarios.',
        lines: ['¡Bienvenido a Yopal! En el Parque La Iguana verá iguanas, chigüiros y aves.', 'Aquí el invierno inunda la sabana y el verano la seca: en 2014 murieron miles de animales por la sequía.', 'Los productores pueden tomar seguro agropecuario y planear reservas de agua.'] },
      { stop: 'trabajo', name: 'Nelson Pérez', role: 'Vaquero', body: 'm', hat: 'llanero', title: 'Trabajo de llano', lesson: 'Caídas de caballo y ganado: casco y ARL para los trabajadores de finca.',
        lines: ['Trabajo de vaquero: arreo, vacunación y trabajo de llano.', 'Una caída de caballo puede ser grave. Usamos buenas sillas, revisamos los aperos y no trabajamos solos.', 'El dueño de la finca nos tiene afiliados a la ARL.'] },
      { stop: 'hogar', name: 'Doña Ofelia Ríos', role: 'Vecina del Cravo Sur', body: 'f', title: 'Crecientes del río', lesson: 'No construir en la ronda; tener plan de evacuación.',
        lines: ['Vivo cerca del río Cravo Sur. En invierno crece mucho.', 'Tenemos la mochila lista y sabemos a dónde ir si suena la alerta.', 'La póliza de hogar puede cubrir inundación; la mía la incluye, según las condiciones.'] },
    ],
  },
  {
    id: 'arauca', name: 'Arauca', dept: 'Arauca', region: 'llanos', lat: 7.08, lon: -70.76, temp: 28,
    env: { savanna: true, river: 'Río Arauca' }, walls: W_LLANO,
    shops: ['Almacén La Frontera', 'Carne Llanera', 'Cachama Frita', 'Droguería Arauca', 'Joropo y Arpa', 'Variedades El Puente'],
    landmarks: [
      { kind: 'intlBridge', slot: 'river', label: 'Puente Internacional José Antonio Páez' },
      { kind: 'cathedral', slot: 'north', label: 'Catedral Santa Bárbara', style: 'modern', color: '#f3e2c0' },
      { kind: 'moriches', slot: 'far', label: 'Llanos araucanos' },
      { kind: 'statue', slot: 'plaza', label: 'Parque Santander', color: '#5d4a2e' },
    ],
    npcs: [
      { stop: 'guia', name: 'Adriana Cisneros', role: 'Guía del río Arauca', body: 'f', title: 'Río de frontera', lesson: 'Crecientes del río y transporte fluvial seguro.',
        lines: ['¡Bienvenido a Arauca! Este puente nos une con Venezuela sobre el río Arauca.', 'En invierno el río crece: atienda las alertas de la gestión del riesgo.', 'Si viaja por el río, chaleco salvavidas siempre.'] },
      { stop: 'trabajo', name: 'Hernando Silva', role: 'Arpista y profesor', body: 'm', hat: 'llanero', title: 'Música y eventos', lesson: 'Responsabilidad civil en presentaciones y cuidado de instrumentos.',
        lines: ['Toco arpa llanera en festivales de joropo.', 'Los escenarios deben tener estructura certificada: una tarima mal armada es un peligro.', 'Mi arpa está asegurada contra daño en los viajes.'] },
      { stop: 'hogar', name: 'Doña Zoraida Méndez', role: 'Ganadera', body: 'f', hat: 'llanero', title: 'Ganado asegurado', lesson: 'Seguro agropecuario para el ganado.',
        lines: ['Tenemos ganado en la sabana.', 'Con el seguro agropecuario protegemos los animales ante eventos como sequías o inundaciones, según la póliza.', 'Y los trabajadores de la finca están en ARL.'] },
    ],
  },
  {
    id: 'puertocarreno', name: 'Puerto Carreño', dept: 'Vichada', region: 'llanos', lat: 6.19, lon: -67.49, temp: 28,
    env: { savanna: true, river: 'Río Orinoco' }, walls: W_LLANO,
    shops: ['Almacén Orinoco', 'Pesca Deportiva', 'Cachama y Bagre', 'Droguería Vichada', 'Artesanías Sikuani', 'Variedades La Bandera'],
    landmarks: [
      { kind: 'hillChurch', slot: 'farE', label: 'Cerro La Bandera' },
      { kind: 'boats', slot: 'river', label: 'Río Orinoco' },
      { kind: 'cathedral', slot: 'north', label: 'Catedral de Puerto Carreño', style: 'modern', color: '#f6ead2' },
      { kind: 'moriches', slot: 'far', label: 'Sabanas del Vichada' },
    ],
    npcs: [
      { stop: 'guia', name: 'Milena Gaitán', role: 'Guía del Orinoco', body: 'f', hat: 'gorra', title: 'Lejos de todo', lesson: 'En zonas apartadas, la asistencia médica de traslado es vital.',
        lines: ['¡Bienvenido a Puerto Carreño, donde el río Meta se une al Orinoco!', 'Estamos lejos de los grandes hospitales: una emergencia grave requiere traslado aéreo.', 'Un seguro con asistencia de traslado puede marcar la diferencia.'] },
      { stop: 'trabajo', name: 'Javier Ponare', role: 'Guía de pesca deportiva', body: 'm', hat: 'gorra', title: 'Pesca y turismo', lesson: 'Chaleco, comunicación y seguro de accidentes para turistas.',
        lines: ['Llevo turistas a pescar pavón en el Orinoco y sus raudales.', 'Chaleco para todos, radio satelital y nunca de noche.', 'Los turistas viajan con seguro de accidentes; es lo responsable.'] },
      { stop: 'hogar', name: 'Doña Marina Amaya', role: 'Tendera', body: 'f', title: 'Mercancía que llega lejos', lesson: 'Seguro de transporte para la mercancía que llega por río o carretera.',
        lines: ['Todo lo que vendo llega por río o por carreteras destapadas.', 'Aseguro la mercancía en el transporte: si se moja o se pierde, la póliza responde según sus condiciones.', 'Y en la tienda, buena instalación eléctrica y extintor.'] },
    ],
  },
  {
    id: 'inirida', name: 'Inírida', dept: 'Guainía', region: 'amazonia', lat: 3.87, lon: -67.92, temp: 27,
    env: { river: 'Río Inírida', jungle: true, rainy: true }, walls: W_SELVA,
    shops: ['Artesanías Curripaco', 'Almacén Guainía', 'Mañoco y Casabe', 'Droguería Inírida', 'Pescados del Inírida', 'Variedades El Puerto'],
    landmarks: [
      { kind: 'rockDomes', slot: 'far', label: 'Cerros de Mavecure' },
      { kind: 'boats', slot: 'river', label: 'Puerto sobre el río Inírida' },
      { kind: 'cathedral', slot: 'north', label: 'Catedral de Inírida', style: 'modern', color: '#e8f0d8' },
      { kind: 'park', slot: 'NE', label: 'Parque principal' },
    ],
    npcs: [
      { stop: 'guia', name: 'Yorman Yavinape', role: 'Guía indígena', body: 'm', hat: 'gorra', title: 'Turismo responsable', lesson: 'Respeto a las comunidades y seguro de accidentes en expediciones.',
        lines: ['Bienvenido a Inírida. A unas horas en lancha están los Cerros de Mavecure, sagrados para nuestro pueblo.', 'El turismo debe respetar a las comunidades y la naturaleza.', 'En las expediciones, chaleco, botiquín y seguro de accidentes para cada visitante.'] },
      { stop: 'trabajo', name: 'Luisa Camico', role: 'Enfermera rural', body: 'f', outfit: 'bata', title: 'Salud en zonas apartadas', lesson: 'Las ARL y los seguros también protegen a quien trabaja en zonas remotas.',
        lines: ['Atiendo comunidades a las que solo se llega por río.', 'Viajo con chaleco, comunicación y protocolo de seguridad. Mi trabajo tiene riesgos biológicos y de transporte.', 'Estoy afiliada a la ARL y la institución tiene póliza para el transporte del personal.'] },
      { stop: 'hogar', name: 'Doña Rosa Pérez', role: 'Productora de casabe', body: 'f', title: 'Cocina con leña', lesson: 'Humo y quemaduras: cocinas ventiladas.',
        lines: ['Hago casabe y mañoco con yuca brava. ¡Hay que quitarle el veneno bien!', 'Cocino con leña en un espacio ventilado: el humo en la casa enferma los pulmones.', 'Los niños lejos del budare caliente.'] },
    ],
  },
  {
    id: 'sanjose', name: 'San José del Guaviare', dept: 'Guaviare', region: 'amazonia', lat: 2.57, lon: -72.64, temp: 26,
    env: { river: 'Río Guaviare', jungle: true, rainy: true }, walls: W_SELVA,
    shops: ['Almacén Guaviare', 'Ecoturismo La Lindosa', 'Pescados del Guaviare', 'Droguería San José', 'Frutas Amazónicas', 'Variedades El Malecón'],
    landmarks: [
      { kind: 'rockArch', slot: 'farW', label: 'Puerta de Orión' },
      { kind: 'boats', slot: 'river', label: 'Malecón del río Guaviare' },
      { kind: 'cathedral', slot: 'north', label: 'Catedral de San José', style: 'modern', color: '#f3e6c4' },
      { kind: 'park', slot: 'NE', label: 'Parque principal' },
    ],
    npcs: [
      { stop: 'guia', name: 'Diana Rincón', role: 'Guía de ecoturismo', body: 'f', hat: 'gorra', title: 'Naturaleza y deforestación', lesson: 'Incendios y deforestación: cuidar la selva es cuidar el agua.',
        lines: ['¡Bienvenido a San José del Guaviare! Cerca están la Puerta de Orión y la Serranía de La Lindosa, con pinturas rupestres milenarias.', 'La deforestación y las quemas amenazan la selva: se pierde el agua y aumentan los riesgos.', 'En los recorridos usamos guías certificados y seguro de accidentes.'] },
      { stop: 'trabajo', name: 'Jhonatan Cárdenas', role: 'Motorista', body: 'm', hat: 'gorra', title: 'Transporte por río', lesson: 'Chalecos y capacidad en el transporte fluvial.',
        lines: ['Llevo carga y pasajeros por el Guaviare.', 'Chaleco salvavidas para todos y nada de sobrecupo.', 'Coticé a riesgos laborales como independiente: si me pasa algo, mi familia queda protegida.'] },
      { stop: 'hogar', name: 'Doña Amparo Ruiz', role: 'Productora de frutas', body: 'f', title: 'Cultivos y clima', lesson: 'Seguro agropecuario para cultivos.',
        lines: ['Cultivo arazá y cacao amazónico.', 'Con las lluvias fuertes o la sequía se puede perder la cosecha.', 'Con la cooperativa estamos averiguando el seguro agropecuario con subsidio a la prima.'] },
    ],
  },
  {
    id: 'mitu', name: 'Mitú', dept: 'Vaupés', region: 'amazonia', lat: 1.25, lon: -70.23, temp: 26,
    env: { river: 'Río Vaupés', jungle: true, rainy: true }, walls: W_SELVA,
    shops: ['Artesanías Cubeo', 'Almacén Vaupés', 'Mañoco y Fariña', 'Droguería Mitú', 'Pescado Moqueado', 'Variedades El Raudal'],
    landmarks: [
      { kind: 'boats', slot: 'river', label: 'Raudales del río Vaupés' },
      { kind: 'cathedral', slot: 'north', label: 'Catedral de Mitú', style: 'modern', color: '#e8f0d8' },
      { kind: 'stilts', slot: 'SW', label: 'Malocas y casas ribereñas' },
      { kind: 'park', slot: 'NE', label: 'Parque principal' },
    ],
    npcs: [
      { stop: 'guia', name: 'Fernando Rodríguez', role: 'Líder cubeo', body: 'm', title: 'La selva y el río', lesson: 'En lugares apartados, la prevención es la primera atención.',
        lines: ['Bienvenido a Mitú. Aquí no llegan carreteras desde el centro del país: se llega en avión o por río.', 'Los raudales del Vaupés son bellos y peligrosos: solo se cruzan con motoristas expertos.', 'Como el hospital grande está lejos, prevenir accidentes es lo más importante.'] },
      { stop: 'trabajo', name: 'Marcela Tucano', role: 'Maestra', body: 'f', outfit: 'asesor', title: 'Escuelas rurales', lesson: 'Seguro estudiantil y rutas escolares por río seguras.',
        lines: ['Soy maestra en un internado. Muchos niños llegan por río.', 'Las canoas que los traen llevan chalecos y no van sobrecargadas.', 'Los estudiantes tienen seguro estudiantil de accidentes.'] },
      { stop: 'hogar', name: 'Doña Lucía Cuéllar', role: 'Comerciante', body: 'f', title: 'Todo llega en avión', lesson: 'Seguro de transporte para mercancías que llegan por vía aérea.',
        lines: ['La mercancía llega en avión de carga: todo cuesta más.', 'Si se pierde una caja, el seguro de transporte responde según la póliza.', 'Y en la tienda, nada de cables sueltos: un incendio aquí es muy difícil de apagar.'] },
    ],
  },
  {
    id: 'leticia', name: 'Leticia', dept: 'Amazonas', region: 'amazonia', lat: -4.21, lon: -69.94, temp: 27,
    env: { river: 'Río Amazonas', jungle: true, rainy: true }, walls: W_SELVA,
    shops: ['Artesanías Ticuna', 'Almacén Tres Fronteras', 'Pirarucú Asado', 'Droguería Amazonas', 'Frutas de la Selva', 'Variedades El Muelle'],
    landmarks: [
      { kind: 'boats', slot: 'river', label: 'Muelle sobre el río Amazonas' },
      { kind: 'stilts', slot: 'SW', label: 'Casas palafíticas' },
      { kind: 'park', slot: 'NE', label: 'Parque Santander (loros al atardecer)' },
      { kind: 'cathedral', slot: 'north', label: 'Catedral Nuestra Señora de la Paz', style: 'modern', color: '#f3e6c4' },
      { kind: 'sculpture', slot: 'plaza', label: 'Monumento a las Tres Fronteras', style: 'abstract', color: '#2e7d32' },
    ],
    npcs: [
      { stop: 'guia', name: 'Arnulfo Coello', role: 'Guía ticuna', body: 'm', hat: 'gorra', title: 'El río más grande', lesson: 'Viajar por la selva con guías autorizados, vacunas y seguro.',
        lines: ['¡Bienvenido a Leticia, donde se encuentran Colombia, Brasil y Perú! Este es el río Amazonas.', 'Al atardecer, miles de loros llegan al Parque Santander. ¡No se lo pierda!', 'Para visitar la selva: vacuna contra la fiebre amarilla, guía autorizado y seguro de viaje con asistencia médica.'] },
      { stop: 'trabajo', name: 'Patricia Ahue', role: 'Bióloga de un parque natural', body: 'f', outfit: 'trabajo', title: 'Trabajo en campo', lesson: 'Riesgos biológicos y de transporte: protocolos y ARL.',
        lines: ['Hago monitoreo de delfines rosados y aves.', 'Trabajamos con picaduras, serpientes y viajes en lancha: botiquín, suero antiofídico en la base y comunicación satelital.', 'Mi contrato incluye ARL. Para trabajo de campo es indispensable.'] },
      { stop: 'hogar', name: 'Doña Nilda Ramos', role: 'Dueña de un hostal', body: 'f', title: 'Hostales y turistas', lesson: 'Responsabilidad civil y póliza para el inmueble en negocios turísticos.',
        lines: ['Tengo un hostal de madera cerca del muelle.', 'La madera arde: no se permite fumar adentro, tengo extintores y el cableado es nuevo.', 'Tengo póliza de responsabilidad civil por los huéspedes y otra para el inmueble.'] },
    ],
  },
  {
    id: 'florencia', name: 'Florencia', dept: 'Caquetá', region: 'amazonia', lat: 1.61, lon: -75.61, temp: 26,
    env: { river: 'Río Hacha', jungle: true, rainy: true, mountains: 'green' }, walls: W_SELVA,
    shops: ['Almacén Caquetá', 'Queso Caqueteño', 'Cachama Amazónica', 'Droguería Florencia', 'Variedades El Hacha', 'Café Amazónico'],
    landmarks: [
      { kind: 'cathedral', slot: 'north', label: 'Catedral Nuestra Señora de Lourdes', style: 'gothic', color: '#efe3c8' },
      { kind: 'park', slot: 'NE', label: 'Parque Santander' },
      { kind: 'boats', slot: 'river', label: 'Río Hacha' },
      { kind: 'statue', slot: 'plaza', label: 'Plaza principal', color: '#5d4a2e' },
    ],
    npcs: [
      { stop: 'guia', name: 'Liliana Trujillo', role: 'Guía de la ciudad', body: 'f', title: 'Puerta de la Amazonía', lesson: 'Lluvias intensas: drenajes limpios y atención a las alertas.',
        lines: ['¡Bienvenido a Florencia, la puerta de oro de la Amazonía colombiana!', 'Con las lluvias fuertes, el río Hacha y las quebradas crecen rápido.', 'Mantenga limpios los desagües y conozca la ruta de evacuación de su barrio.'] },
      { stop: 'trabajo', name: 'Óscar Cuéllar', role: 'Productor lechero', body: 'm', hat: 'gorra', title: 'Ganadería y queso', lesson: 'ARL para trabajadores rurales y seguro agropecuario.',
        lines: ['El Caquetá es tierra de ganado y de queso.', 'Mis trabajadores están en ARL y aseguro el ganado con póliza agropecuaria.', 'Y estamos trabajando en ganadería sin deforestar: el bosque protege el agua.'] },
      { stop: 'hogar', name: 'Doña Martha Ospina', role: 'Vecina', body: 'f', title: 'Vivienda segura', lesson: 'Póliza de hogar con eventos de la naturaleza.',
        lines: ['Mi casa está en una zona alta, lejos de la quebrada.', 'Tenemos póliza de hogar que incluye eventos de la naturaleza, según las condiciones.', 'El seguro ayuda a recuperarse, pero lo primero es vivir en un lugar seguro.'] },
    ],
  },
];

/** Lista completa para el selector de ciudades (incluye Bogotá y Barranquilla, que tienen escenario propio). */
export const ALL_CITIES: { id: string; name: string; dept: string; region: Region; lat: number; lon: number; temp: number }[] = [
  { id: 'bogota', name: 'Bogotá D.C.', dept: 'Distrito Capital', region: 'andinoFrio', lat: 4.71, lon: -74.07, temp: 14 },
  { id: 'barranquilla', name: 'Barranquilla', dept: 'Atlántico', region: 'caribe', lat: 10.96, lon: -74.8, temp: 28 },
  ...CAPITALS.map(({ id, name, dept, region, lat, lon, temp }) => ({ id, name, dept, region, lat, lon, temp })),
];
export const CAPITAL_BY_ID: Record<string, CityDef> = Object.fromEntries(CAPITALS.map((c) => [c.id, c]));

export const REGION_NAME: Record<Region, string> = {
  andino: 'Región Andina', andinoFrio: 'Región Andina', paisa: 'Región Andina (Eje Cafetero y Antioquia)', caribe: 'Región Caribe',
  pacifico: 'Región Pacífica', llanos: 'Orinoquía', amazonia: 'Amazonía', insular: 'Región Insular',
};

/** Paradas de cada capital: tres personajes, una aseguradora y el centro comercial. */
export const CITY_STOP_IDS = ['guia', 'trabajo', 'hogar', 'aseguradora', 'centrocomercial'] as const;
export const cityStopKey = (city: string, stop: string) => `${city}:${stop}`;
