// Escuela de conducción PREVIVA: reglas de tránsito colombianas (simulación educativa) y catálogo de
// infracciones con su explicación. Lógica pura: no depende del 3D ni de la interfaz.
import { ROADS } from './cityData';

export type InfractionId =
  | 'velocidad' | 'semaforo' | 'pare' | 'cinturon' | 'direccional' | 'contravia' | 'anden'
  | 'colision' | 'adelantar' | 'salida' | 'reten' | 'sinSoat' | 'peaton' | 'emergencia';

export interface InfractionInfo { title: string; why: string; norm: string; points: number }

export const INFRACTIONS: Record<InfractionId, InfractionInfo> = {
  velocidad: { title: 'Exceso de velocidad', why: 'A mayor velocidad aumenta la distancia de frenado y la gravedad de las lesiones en un choque. Ajusta la velocidad al límite señalizado y a las condiciones de la vía.', norm: 'Ley 2251 de 2022: máximo 50 km/h en vías urbanas y 30 km/h en zonas escolares y residenciales; en carretera, el límite señalizado.', points: 10 },
  semaforo: { title: 'Pasar el semáforo en rojo', why: 'La luz roja obliga a detenerse antes de la línea de pare. Cruzar en rojo es una de las principales causas de choques en intersecciones.', norm: 'Ley 769 de 2002 (Código Nacional de Tránsito): obligación de detenerse ante la luz roja del semáforo.', points: 20 },
  pare: { title: 'No detenerse en la señal de PARE', why: 'La señal PARE exige detenerse por completo antes de la intersección, mirar a ambos lados y ceder el paso.', norm: 'Ley 769 de 2002 (Código Nacional de Tránsito): señal reglamentaria de PARE.', points: 15 },
  cinturon: { title: 'Conducir sin cinturón de seguridad', why: 'El cinturón reduce de forma importante el riesgo de muerte y lesiones graves. Es obligatorio para el conductor y los pasajeros.', norm: 'Ley 769 de 2002 (Código Nacional de Tránsito): uso obligatorio del cinturón de seguridad.', points: 15 },
  direccional: { title: 'Girar sin usar la direccional', why: 'Las direccionales avisan tus intenciones a conductores, motociclistas y peatones con anticipación.', norm: 'Ley 769 de 2002 (Código Nacional de Tránsito): señalizar los giros y cambios de carril.', points: 5 },
  contravia: { title: 'Conducir en contravía', why: 'En Colombia se circula por la derecha. Invadir el carril contrario expone a choques frontales, los más graves.', norm: 'Ley 769 de 2002 (Código Nacional de Tránsito): transitar por el carril derecho.', points: 20 },
  anden: { title: 'Transitar por el andén', why: 'Los andenes son exclusivos para peatones. Subir el vehículo al andén pone en riesgo a las personas más vulnerables.', norm: 'Ley 769 de 2002 (Código Nacional de Tránsito): prohibido transitar sobre andenes y zonas peatonales.', points: 15 },
  colision: { title: 'Choque por pérdida de control', why: 'Mantén la distancia de seguridad, reduce la velocidad y anticipa los obstáculos.', norm: 'Ley 769 de 2002: deber de conducción prudente y distancia de seguridad.', points: 20 },
  adelantar: { title: 'Adelantar en línea continua', why: 'La línea amarilla continua indica que no hay visibilidad suficiente para adelantar (curvas, pendientes). Adelantar ahí puede causar un choque frontal.', norm: 'Ley 769 de 2002 y Manual de Señalización Vial: prohibido adelantar con línea continua.', points: 15 },
  salida: { title: 'Salida de la vía', why: 'Salirse de la calzada suele ocurrir por exceso de velocidad en curvas o distracción. Reduce antes de la curva, no dentro de ella.', norm: 'Ley 769 de 2002: deber de conducción prudente.', points: 10 },
  reten: { title: 'No atender la señal del agente de tránsito', why: 'En un control de tránsito debes detenerte cuando el agente lo indique y presentar los documentos.', norm: 'Ley 769 de 2002 (Código Nacional de Tránsito): obedecer las indicaciones de los agentes de tránsito.', points: 25 },
  sinSoat: { title: 'Conducir sin SOAT vigente', why: 'El SOAT es obligatorio: garantiza la atención de las víctimas de accidentes de tránsito. Sin él el vehículo puede ser inmovilizado y recibirás una multa.', norm: 'Ley 769 de 2002 y Estatuto Orgánico del Sistema Financiero: obligatoriedad del SOAT.', points: 25 },
  emergencia: { title: 'No ceder el paso a un vehículo de emergencia', why: 'Ambulancias, bomberos y policía en servicio de emergencia (con sirena y luces) deben pasar sin demora: cada minuto cuenta para salvar vidas. Oríllate a la derecha y detente hasta que pase.', norm: 'Ley 769 de 2002 (Código Nacional de Tránsito), art. 64: cesión de paso a vehículos de emergencia.', points: 15 },
  peaton: { title: 'No ceder el paso al peatón', why: 'Los peatones tienen prelación. Reduce la velocidad y detente si una persona está cerca de tu trayectoria.', norm: 'Ley 769 de 2002 (Código Nacional de Tránsito): prelación del peatón.', points: 10 },
};

export interface InfractionRecord { id: InfractionId; at: string; detail: string; scene: string }

export function lessonScore(list: InfractionRecord[]) {
  return Math.max(0, 100 - list.reduce((a, r) => a + INFRACTIONS[r.id].points, 0));
}

// ---------------- Ciudad: intersecciones, semáforos, PARE y zonas ----------------
export interface Intersection { x: number; z: number; kind: 'semaforo' | 'pare' }

/** Intersecciones con semáforo (anillo interior) y con PARE de cuatro vías (las que tocan el anillo exterior). */
export const INTERSECTIONS: Intersection[] = ROADS.flatMap((x) => ROADS.map((z) => ({ x, z })))
  .filter((p) => !(Math.abs(p.x) === 90 && Math.abs(p.z) === 90))
  .map((p) => ({ ...p, kind: Math.abs(p.x) === 30 && Math.abs(p.z) === 30 ? 'semaforo' : 'pare' }) as Intersection);

export const SIGNAL_CYCLE = 20;
/** Fase del semáforo para quien se desplaza a lo largo del eje 'x' (vías horizontales) o 'z' (verticales). */
export function signalState(axis: 'x' | 'z', t: number): 'verde' | 'amarillo' | 'rojo' {
  const p = ((t % SIGNAL_CYCLE) + SIGNAL_CYCLE) % SIGNAL_CYCLE;
  const ew = p < 8 ? 'verde' : p < 10 ? 'amarillo' : 'rojo';
  const ns = p < 10 ? 'rojo' : p < 18 ? 'verde' : 'amarillo';
  return axis === 'x' ? ew : ns;
}

/** Zona escolar alrededor del Colegio (manzana -60, 0). */
export function inSchoolZone(x: number, z: number) {
  return Math.abs(x + 60) <= 36 && Math.abs(z) <= 36;
}

export function cityLimit(x: number, z: number) {
  return inSchoolZone(x, z) ? 30 : 50;
}

/** ¿Está el punto sobre una manzana (andén o plaza) y no sobre la calzada? */
export function onSidewalk(x: number, z: number) {
  return [-60, 0, 60].some((bx) => [-60, 0, 60].some((bz) => Math.abs(x - bx) < 24.6 && Math.abs(z - bz) < 24.6));
}

/** Lado correcto de la vía (circulación por la derecha). Devuelve null si no está claramente en una vía. */
export function wrongWay(x: number, z: number, hx: number, hz: number): boolean | null {
  for (const R of ROADS) {
    if (Math.abs(z - R) < 4.8 && Math.abs(hx) > 0.75 && !ROADS.some((c) => Math.abs(x - c) < 6)) return hx > 0 ? z < R - 0.3 : z > R + 0.3;
    if (Math.abs(x - R) < 4.8 && Math.abs(hz) > 0.75 && !ROADS.some((c) => Math.abs(z - c) < 6)) return hz > 0 ? x > R + 0.3 : x < R - 0.3;
  }
  return null;
}

// ---------------- Carretera ----------------
/** Trazado cerrado de la carretera (metros). */
export const HIGHWAY_POINTS: [number, number][] = [
  [0, 0], [180, -30], [360, -10], [520, 60], [600, 200], [560, 360], [430, 450], [260, 470], [100, 430], [-20, 330], [-70, 190], [-50, 70],
];
export const HIGHWAY_RETEN_U = 0.42;
export const HIGHWAY_EXIT_U = 0.965;
export const LANE_W = 3.6;
export const CITY_EXIT: [number, number] = [27.6, 116];
export const CITY_RETURN = { x: 32.4, z: 108, yaw: Math.PI };

// ---------------- Lección guiada ----------------
export type LessonStep = 'instructor' | 'documentos' | 'oficina' | 'subir' | 'cinturon' | 'luces' | 'semaforo' | 'pare' | 'salida' | 'carretera' | 'reten' | 'regreso' | 'fin';

export const LESSON_TEXT: Record<LessonStep, string> = {
  instructor: 'Habla con el instructor de la escuela de conducción (!) junto al andén.',
  documentos: 'Revisa los documentos del vehículo con el instructor.',
  oficina: 'El SOAT está vencido: camina a la oficina de seguros de al lado y cómpralo.',
  subir: 'Acércate al vehículo y presiona F (o E) para subir.',
  cinturon: 'Abróchate el cinturón de seguridad: tecla B.',
  luces: 'Enciende las luces (L) para ser visto, en especial en carretera.',
  semaforo: 'Avanza hasta el semáforo: si está en rojo, detente antes de la línea. Luego gira a la DERECHA usando la direccional derecha (C).',
  pare: 'Sigue derecho hacia el sur a máximo 50 km/h y detente por completo en la señal de PARE.',
  salida: 'Continúa al sur hasta la salida a la carretera.',
  carretera: 'En carretera: máximo 90 km/h y 60 en curvas. No adelantes con línea amarilla continua. Atento al retén.',
  reten: 'Detente en el retén y atiende al agente de tránsito.',
  regreso: 'Sigue la carretera hasta la entrada a la ciudad.',
  fin: 'Lección terminada.',
};
