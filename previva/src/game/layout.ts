// Generador geométrico de interiores a partir de los datos del sector.
// Cálculo puro (sin Three.js) para poder probarlo y reutilizarlo en el minimapa.
import type { RoomDef, SectorDef } from './types';

export interface Rect { x0: number; z0: number; x1: number; z1: number }
export interface Seg { x1: number; z1: number; x2: number; z2: number }
export interface RoomRect extends Rect { id: string; name: string; cx: number; cz: number; door: [number, number]; def: RoomDef }

export interface InteriorLayout {
  W: number;
  D: number;
  roomDepth: number;
  rooms: RoomRect[];
  walls: Seg[];
  wallHeight: number;
  exit: [number, number];
  spawn: [number, number];
}

const DOOR = 2.0;

function splitSeg(s: Seg, gaps: { at: number; w: number }[]): Seg[] {
  const horizontal = s.z1 === s.z2;
  const a = horizontal ? Math.min(s.x1, s.x2) : Math.min(s.z1, s.z2);
  const b = horizontal ? Math.max(s.x1, s.x2) : Math.max(s.z1, s.z2);
  const sorted = gaps.slice().sort((p, q) => p.at - q.at);
  const out: Seg[] = [];
  let cur = a;
  for (const g of sorted) {
    const g0 = g.at - g.w / 2;
    const g1 = g.at + g.w / 2;
    if (g0 > cur) out.push(horizontal ? { x1: cur, z1: s.z1, x2: g0, z2: s.z1 } : { x1: s.x1, z1: cur, x2: s.x1, z2: g0 });
    cur = Math.max(cur, g1);
  }
  if (cur < b) out.push(horizontal ? { x1: cur, z1: s.z1, x2: b, z2: s.z1 } : { x1: s.x1, z1: cur, x2: s.x1, z2: b });
  return out;
}

export function buildLayout(sector: SectorDef): InteriorLayout {
  const north = sector.rooms.filter((r) => r.side === 'north');
  const south = sector.rooms.filter((r) => r.side === 'south');
  const sum = (rs: RoomDef[]) => rs.reduce((a, r) => a + r.width, 0);
  const W = Math.max(sum(north), sum(south));
  const D = sector.depth;
  const c = sector.corridor;
  const rd = (D - c) / 2;
  const rooms: RoomRect[] = [];
  const place = (rs: RoomDef[], side: 'north' | 'south') => {
    let x = -W / 2;
    for (const r of rs) {
      const z0 = side === 'north' ? -D / 2 : c / 2;
      const z1 = z0 + rd;
      const cx = x + r.width / 2;
      const cz = (z0 + z1) / 2;
      rooms.push({
        id: r.id, name: r.name, x0: x, x1: x + r.width, z0, z1, cx, cz,
        door: [cx, side === 'north' ? -c / 2 : c / 2],
        def: r,
      });
      x += r.width;
    }
  };
  place(north, 'north');
  place(south, 'south');

  const walls: Seg[] = [];
  const yard = sector.kind === 'yard';
  // perímetro
  walls.push({ x1: -W / 2, z1: -D / 2, x2: W / 2, z2: -D / 2 });
  walls.push({ x1: -W / 2, z1: D / 2, x2: W / 2, z2: D / 2 });
  walls.push({ x1: W / 2, z1: -D / 2, x2: W / 2, z2: D / 2 });
  walls.push(...splitSeg({ x1: -W / 2, z1: -D / 2, x2: -W / 2, z2: D / 2 }, [{ at: 0, w: c }]));
  if (!yard) {
    const nGaps = rooms.filter((r) => r.def.side === 'north').map((r) => ({ at: r.cx, w: r.def.id === 'piscina' ? 4 : DOOR }));
    const sGaps = rooms.filter((r) => r.def.side === 'south').map((r) => ({ at: r.cx, w: r.def.id === 'piscina' ? 4 : DOOR }));
    walls.push(...splitSeg({ x1: -W / 2, z1: -c / 2, x2: W / 2, z2: -c / 2 }, nGaps));
    walls.push(...splitSeg({ x1: -W / 2, z1: c / 2, x2: W / 2, z2: c / 2 }, sGaps));
    for (const r of rooms) {
      if (r.x1 < W / 2 - 0.01) walls.push({ x1: r.x1, z1: r.z0, x2: r.x1, z2: r.z1 });
    }
  }
  return {
    W, D, roomDepth: rd, rooms, walls,
    wallHeight: yard ? 1.3 : 2.7,
    exit: [-W / 2 + 0.6, 0],
    spawn: [-W / 2 + 3, 0],
  };
}

export function roomById(layout: InteriorLayout, id: string): RoomRect {
  const r = layout.rooms.find((x) => x.id === id);
  if (!r) throw new Error('Sala no encontrada: ' + id);
  return r;
}

export function toWorld(layout: InteriorLayout, roomId: string, x: number, z: number): [number, number] {
  const r = roomById(layout, roomId);
  return [r.cx + x, r.cz + z];
}

export function roomAt(layout: InteriorLayout, x: number, z: number): RoomRect | undefined {
  return layout.rooms.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
}

/** Ruta por waypoints (sala -> puerta -> pasillo -> puerta -> sala) para el modo de movimiento por puntos. */
export function routeTo(layout: InteriorLayout, from: [number, number], target: [number, number], yard: boolean): [number, number][] {
  if (yard) return [target];
  const a = roomAt(layout, from[0], from[1]);
  const b = roomAt(layout, target[0], target[1]);
  const pts: [number, number][] = [];
  if (a && (!b || a.id !== b.id)) {
    pts.push([a.door[0], a.door[1] + (a.def.side === 'north' ? -0.8 : 0.8)]);
    pts.push([a.door[0], 0]);
  }
  if (b && (!a || a.id !== b.id)) {
    pts.push([b.door[0], 0]);
    pts.push([b.door[0], b.door[1] + (b.def.side === 'north' ? -0.8 : 0.8)]);
  }
  pts.push(target);
  return pts;
}

export function segToBox(s: Seg, t = 0.25): Rect {
  return {
    x0: Math.min(s.x1, s.x2) - t / 2,
    x1: Math.max(s.x1, s.x2) + t / 2,
    z0: Math.min(s.z1, s.z2) - t / 2,
    z1: Math.max(s.z1, s.z2) + t / 2,
  };
}
