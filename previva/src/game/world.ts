// Estado mutable de alta frecuencia (posiciones, entrada, colisiones). Se mantiene fuera de
// React/zustand para no re-renderizar la interfaz en cada fotograma.
import type { Rect } from './layout';

export interface Interactable {
  id: string;
  x: number;
  z: number;
  r: number;
  label: string;
  kind: 'npc' | 'spot' | 'door' | 'station' | 'exit';
  action: () => void;
  /** se muestra en el minimapa */
  mapColor?: string;
}

export const world = {
  colliders: [] as Rect[],
  interactables: new Map<string, Interactable>(),
  bounds: { x0: -200, x1: 200, z0: -200, z1: 200 } as Rect,
  player: { x: 0, z: 0, yaw: 0, speed: 0 },
  camera: { yaw: 0, pitch: 0.42, dist: 7 },
  /** ruta para el movimiento por puntos */
  route: [] as [number, number][],
  walkTarget: null as Interactable | null,
  /** personas/vehículos dinámicos para detener vehículos cerca del jugador */
  vehicles: [] as { x: number; z: number; hx?: number; hz?: number; siren?: boolean; len?: number; kind?: string }[],
  highlightUntil: 0,
  /** objetos que bloquean la cámara (paredes); se usa para acercar la cámara */
  occluders: [] as unknown[],
  /** true si el último gesto del puntero fue un arrastre (para no confundir con un clic) */
  dragged: false,
  /** NPC con quien se conversa (para el encuadre de cámara) */
  talkTarget: null as null | { id: string; x: number; z: number },
  /** apariencia del interlocutor (para el retrato del diálogo) */
  talkLook: null as unknown,
  /** destino actual de la misión (GPS) */
  objective: null as null | { x: number; z: number; label: string },
  /** vehículo del jugador (escuela de conducción) */
  drive: {
    inCar: false, x: 20, z: 33.6, yaw: Math.PI / 2, speed: 0, steer: 0,
    belt: false, lights: false, signal: 'none' as 'none' | 'left' | 'right',
    parked: { scene: 'city', x: 20, z: 33.6, yaw: Math.PI / 2 } as { scene: string; x: number; z: number; yaw: number },
  },
  /** trazado de la carretera (lo publica la escena de carretera) */
  /** escena cinemática (viaje en metro): el jugador no se controla ni mueve la cámara */
  cutscene: false,
  /** segundos restantes de movimiento sísmico (sacude la cámara) */
  shake: 0,
  /** siniestro en curso en el escenario (efecto visual) */
  incident: null as null | { x: number; z: number; fx: 'fuego' | 'polvo' | 'agua' | 'ninguno' },
  /** límite de velocidad vigente donde está el vehículo */
  limit: 50,
  highway: null as null | { pts: [number, number][]; tan: [number, number][]; limit: number[]; noPass: boolean[]; retenIdx: number; exitIdx: number },
  /** posiciones de los vehículos de tránsito (para detectar choques) */

  /** punto inspeccionado (para la cámara de inspección) */
  inspectTarget: null as null | { x: number; z: number },
  /** altura del suelo en (x, z) (andenes y plazas elevadas) */
  groundY: ((_x: number, _z: number) => 0) as (x: number, z: number) => number,
};

export const input = {
  keys: new Set<string>(),
  joy: { x: 0, y: 0 },
  run: false,
  lookDX: 0,
  lookDY: 0,
};

export function setColliders(list: Rect[]) {
  world.colliders = list;
}

export function registerInteractable(i: Interactable) {
  world.interactables.set(i.id, i);
}
export function unregisterInteractable(id: string) {
  world.interactables.delete(id);
}

export function resolveCollisions(x: number, z: number, r = 0.35): [number, number] {
  for (let iter = 0; iter < 2; iter++) {
    for (const b of world.colliders) {
      const cx = Math.max(b.x0, Math.min(x, b.x1));
      const cz = Math.max(b.z0, Math.min(z, b.z1));
      const dx = x - cx;
      const dz = z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          x = cx + (dx / d) * r;
          z = cz + (dz / d) * r;
        } else {
          // centro dentro de la caja: salir por el lado más cercano
          const l = x - b.x0, rr = b.x1 - x, t = z - b.z0, bt = b.z1 - z;
          const m = Math.min(l, rr, t, bt);
          if (m === l) x = b.x0 - r;
          else if (m === rr) x = b.x1 + r;
          else if (m === t) z = b.z0 - r;
          else z = b.z1 + r;
        }
      }
    }
  }
  const B = world.bounds;
  x = Math.max(B.x0 + r, Math.min(B.x1 - r, x));
  z = Math.max(B.z0 + r, Math.min(B.z1 - r, z));
  return [x, z];
}

export const fpsMeter = { fps: 0 };

export function interactNearest() {
  const n = nearestInteractable();
  if (n) n.action();
}

export function nearestInteractable(): Interactable | null {
  let best: Interactable | null = null;
  let bd = Infinity;
  const { x, z } = world.player;
  world.interactables.forEach((i) => {
    const d = Math.hypot(i.x - x, i.z - z);
    if (d < i.r && d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}
