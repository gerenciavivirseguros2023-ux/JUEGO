// Puntos de práctica de la Sala de Entrenamiento (no afectan el puntaje de las misiones).
import type { SpotDef } from '../types';
import { c, ins } from './helpers';

export const PRACTICE_SPOTS: SpotDef[] = [
  {
    id: 'p1', room: 'training', x: 0, z: 0, hazard: true, category: 'locativo',
    props: [{ type: 'puddle', x: 0, z: 0, solid: false }, { type: 'boxes', x: 1.2, z: -0.4 }],
    title: 'Derrame de líquido en el pasillo sin señalización',
    decoy: 'Piso recién encerado y seco',
    expected: { p: 3, c: 2 },
    explanation: 'Práctica: un derrame en zona de tránsito puede causar caídas. Probabilidad alta (tránsito frecuente) y consecuencia grave (posible incapacidad) = riesgo Alto.',
    controls: [
      c('p1a', 'Limpiar el derrame de inmediato y señalizar mientras se seca', 'administrativo', true),
      c('p1b', 'Corregir la fuente del derrame (por ejemplo, reparar el envase o tubería)', 'eliminacion', true),
      c('p1c', 'Esperar a que se seque solo', 'inadecuado', false),
    ],
    insurance: [ins('rce', 'Visitantes lesionados podrían reclamar si existe responsabilidad.'), ins('arl', 'Trabajadores lesionados en su labor.')],
  },
  {
    id: 'p2', room: 'training', x: 0, z: 0, hazard: false, category: 'incendio',
    props: [{ type: 'extinguisher', x: 0, z: 0 }, { type: 'sign', x: 0, z: -0.3, label: 'EXTINTOR' }],
    title: 'Buena práctica: extintor señalizado y accesible',
    decoy: 'Peligro: extintor obstaculiza la ruta de evacuación',
    expected: { p: 1, c: 1 },
    explanation: 'Práctica: reconocer controles adecuados también es parte de la inspección.',
    controls: [], insurance: [],
  },
];
