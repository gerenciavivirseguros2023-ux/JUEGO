// Datos geométricos de la ciudad (compartidos entre la escena 3D, el minimapa y el mapa).
export const ROADS = [-90, -30, 30, 90];
export const ROAD_W = 10;
export const CITY_HALF = 128;
export const BUILDING = { w: 30, d: 20 };
export const HQ_BLOCK: [number, number] = [0, 0];
export const HQ_DOOR: [number, number] = [0, 12];

/** Edificios de relleno (decorativos) generados de forma determinística. */
export function fillerBuildings() {
  const out: { x: number; z: number; w: number; d: number; h: number; c: string }[] = [];
  const colors = ['#e8d5b7', '#d7ccc8', '#cfd8dc', '#f1e3c6', '#bcaaa4', '#e0e0e0', '#c5cae9', '#ffe0b2'];
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = -3; i <= 3; i++) {
    for (const side of [-1, 1]) {
      // filas exteriores norte/sur y este/oeste
      const a = i * 34;
      const b = side * 112;
      const h = 6 + rnd() * 18;
      const w = 14 + rnd() * 10;
      const c = colors[Math.floor(rnd() * colors.length)];
      out.push({ x: a, z: b, w, d: 14, h, c });
      out.push({ x: b, z: a, w: 14, d: w, h: 6 + rnd() * 16, c: colors[Math.floor(rnd() * colors.length)] });
    }
  }
  return out;
}

export function treePositions(): [number, number][] {
  const out: [number, number][] = [];
  for (const R of ROADS) {
    for (let t = -118; t <= 118; t += 16) {
      if (ROADS.some((x) => Math.abs(t - x) < 9)) continue;
      for (const side of [-1, 1]) {
        out.push([t, R + side * 7.8]);
        out.push([R + side * 7.8, t]);
      }
    }
  }
  for (const p of [[-11, 15], [11, 15], [-14, -14], [14, -14], [-19, 4], [19, 4]] as [number, number][]) out.push(p);
  return out;
}
