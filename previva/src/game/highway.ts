// Geometría y reglas del trazado de la carretera (doble sentido, un carril por sentido).
import * as THREE from 'three';
import { HIGHWAY_POINTS, HIGHWAY_RETEN_U, HIGHWAY_EXIT_U } from './driving';

export interface HighwayData {
  pts: [number, number][];
  tan: [number, number][];
  curv: number[];
  limit: number[];
  noPass: boolean[];
  retenIdx: number;
  exitIdx: number;
}

let cache: HighwayData | null = null;

export function highwayData(): HighwayData {
  if (cache) return cache;
  const curve = new THREE.CatmullRomCurve3(HIGHWAY_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  const N = Math.round(curve.getLength() / 3);
  const P = curve.getSpacedPoints(N).slice(0, N);
  const pts = P.map((p) => [p.x, p.z] as [number, number]);
  const tan = pts.map((p, i) => {
    const q = pts[(i + 1) % N];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(q[0] - p[0]) / l, (q[1] - p[1]) / l] as [number, number];
  });
  const curv = tan.map((_t, i) => {
    const a = tan[(i - 6 + N) % N], b = tan[(i + 6) % N];
    return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 36; // rad/m
  });
  const retenIdx = Math.round(HIGHWAY_RETEN_U * N);
  const exitIdx = Math.round(HIGHWAY_EXIT_U * N);
  const curvy = curv.map((c) => c > 0.0042);
  // ampliar las zonas de curva para la señalización
  const zone = curvy.map((_, i) => { for (let k = -20; k <= 12; k++) if (curvy[(i + k + N) % N]) return true; return false; });
  const limit = zone.map((z, i) => {
    const toReten = (retenIdx - i + N) % N;
    if (toReten < 60 || (i - retenIdx + N) % N < 8) return 30;
    return z ? 60 : 90;
  });
  cache = { pts, tan, curv, limit, noPass: zone, retenIdx, exitIdx };
  return cache;
}

/** Punto de entrada a la carretera (carril derecho, mirando en el sentido del trazado). */
export function highwaySpawn() {
  const H = highwayData();
  const i = 3;
  const [tx, tz] = H.tan[i];
  return { x: H.pts[i][0] + -tz * 1.8, z: H.pts[i][1] + tx * 1.8, yaw: Math.atan2(tx, tz) };
}

/** Distancia aproximada al eje de la vía (usa una muestra de cada 4 puntos). */
export function distToRoad(x: number, z: number) {
  const H = highwayData();
  let best = Infinity;
  for (let i = 0; i < H.pts.length; i += 4) {
    const d = (H.pts[i][0] - x) ** 2 + (H.pts[i][1] - z) ** 2;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

export function terrainHeight(x: number, z: number, dRoad = distToRoad(x, z)) {
  const t = Math.max(0, Math.min(1, (dRoad - 12) / 70));
  const s = t * t * (3 - 2 * t);
  const n = Math.sin(x * 0.011) * Math.cos(z * 0.013) * 18 + Math.sin(x * 0.031 + z * 0.02) * 6 + Math.cos(z * 0.05) * 2;
  return s * Math.max(-2, n + 10);
}
