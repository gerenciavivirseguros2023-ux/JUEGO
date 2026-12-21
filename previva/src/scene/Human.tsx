import { demostrar, type Demostracion } from './rutinaPose'
import { segundos, ronda } from '../game/pausas';
import { useDetails } from './details';
// Personaje humano procedural con jerarquía de articulaciones (esqueleto), rostro, manos, cabello,
// vestimenta y animación procedural mezclada: reposo, caminar, correr, girar, interactuar,
// conversar e inspeccionar. Cada segmento corporal es UNA malla con colores por vértice
// (≈16 draw calls por persona) para mantener el rendimiento en WebGL.
import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Appearance } from '../game/types';
import { isLowShading } from './textures';

export type HumanAction = 'none' | 'interact' | 'talk' | 'inspect' | 'wave' | 'work';

export interface HumanHandle {
  setSpeed: (v: number) => void;
  setAction: (a: HumanAction) => void;
  /** objetivo de la mirada en coordenadas del mundo (null = mirar al frente) */
  lookAt: (x: number, y: number, z: number) => void;
  clearLook: () => void;
}

export interface HumanLook extends Partial<Appearance> {
  helmet?: boolean;
  badge?: boolean;
  outfit?: 'asesor' | 'explorador' | 'casual' | 'trabajo' | 'bata' | 'chef';
  /** sombrero vueltiao (Caribe colombiano) o gorra */
  hat?: 'vueltiao' | 'gorra' | 'aguadeno' | 'llanero';
}

export const DEFAULT_HUMAN: Required<Omit<HumanLook, 'helmet' | 'badge' | 'hat'>> = {
  skin: '#c68e6a', hair: '#3b2a1f', hairStyle: 'corto', shirt: '#ffffff', pants: '#2f3b4c', vest: false,
  body: 'm', jacket: '#1f2a33', outfit: 'explorador',
} as never;

// ---------------- construcción de geometría ----------------
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();

type Part = THREE.BufferGeometry;
function prep(g: THREE.BufferGeometry, color: string, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]): Part {
  const geo = g.index ? g.toNonIndexed() : g.clone();
  geo.deleteAttribute('uv');
  tmpM.compose(tmpP.set(...p), tmpQ.setFromEuler(tmpE.set(...r)), tmpS.set(...s));
  geo.applyMatrix4(tmpM);
  const c = new THREE.Color(color);

  const n = geo.getAttribute('position').count;
  const nor = geo.getAttribute('normal');
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    // oclusión ambiental falsa: las caras que miran hacia abajo se oscurecen (da volumen)
    const k = 0.72 + 0.28 * Math.max(0, Math.min(1, nor.getY(i) * 0.55 + 0.55));
    col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const merge = (parts: Part[]) => { const g = mergeGeometries(parts, false)!; g.computeBoundingSphere(); return g; };

const G = {
  sphere: new THREE.SphereGeometry(1, 14, 10),
  sphereLo: new THREE.SphereGeometry(1, 8, 6),
  cap: (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 3, 10),
  cyl: (rt: number, rb: number, h: number, seg = 14) => new THREE.CylinderGeometry(rt, rb, h, seg),
  box: (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d),
  lathe: (pts: [number, number][], seg = 20) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg),
  hemi: new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
};

function mix(a: string, b: string, t: number) {
  return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}

function shade(c: string, k: number) {
  const col = new THREE.Color(c);
  col.multiplyScalar(k);
  return '#' + col.getHexString();
}

interface Built {
  dims: { hipH: number; thigh: number; shin: number; upper: number; fore: number; shoulder: number; chestTop: number; hipW: number };
  geo: Record<string, THREE.BufferGeometry>;
}

const builtCache = new Map<string, Built>();

function buildHuman(L: Required<Omit<HumanLook, 'helmet' | 'badge' | 'hat'>> & { helmet: boolean; badge: boolean; hat?: HumanLook['hat'] }, face?: THREE.BufferGeometry): Built {
  const key = JSON.stringify(L) + (face ? '-detail' : '');
  const hit = builtCache.get(key);
  if (hit) return hit;
  const f = L.body === 'f';
  const sc = f ? 0.95 : 1;
  const thigh = 0.42 * sc, shin = 0.41 * sc, hipH = thigh + shin + 0.1;
  const upper = 0.29 * sc, fore = 0.26 * sc;
  const shoulder = f ? 0.155 : 0.178;
  const chestTop = 0.52 * sc;
  const hipW = f ? 0.095 : 0.09;
  const skin = L.skin, skinD = shade(L.skin, 0.93);
  const out = L.outfit;
  const top = out === 'bata' || out === 'chef' ? '#f4f6f7' : L.shirt;
  const jacket = out === 'asesor' ? (L as unknown as { jacket?: string }).jacket ?? '#1f2a33' : null;
  const vestOn = L.vest || out === 'trabajo';
  const sleeve = jacket ?? top;
  const pants = L.pants;
  const shoe = out === 'trabajo' ? '#4e342e' : '#1c1c1e';

  // pelvis
  const pelvisPts: [number, number][] = f
    ? [[0.001, -0.12], [0.13, -0.1], [0.16, -0.03], [0.158, 0.05], [0.145, 0.12], [0.001, 0.12]]
    : [[0.001, -0.12], [0.13, -0.1], [0.152, -0.03], [0.15, 0.05], [0.145, 0.12], [0.001, 0.12]];
  const pelvis = merge([
    prep(G.lathe(pelvisPts), pants, [0, 0, 0], [0, 0, 0], [1, 1, 0.7]),
    prep(G.cyl(0.149, 0.149, 0.03, 18), out === 'asesor' ? '#1a1a1a' : '#4e342e', [0, 0.105, 0], [0, 0, 0], [1, 1, 0.71]),
    prep(G.box(0.03, 0.022, 0.01), '#b0a070', [0, 0.105, 0.106]),
  ]);

  // torso (abdomen + pecho)
  const torsoPts: [number, number][] = f
    ? [[0.001, 0], [0.142, 0], [0.128, 0.12], [0.148, 0.26], [0.16, 0.34], [0.148, 0.43], [0.09, chestTop - 0.01], [0.001, chestTop]]
    : [[0.001, 0], [0.145, 0], [0.148, 0.12], [0.17, 0.28], [0.185, 0.4], [0.168, 0.47], [0.1, chestTop - 0.01], [0.001, chestTop]];
  const torsoParts: Part[] = [prep(G.lathe(torsoPts, 24), jacket ?? top, [0, 0, 0], [0, 0, 0], [1, 1, 0.7])];
  // cuello de camisa
  torsoParts.push(prep(G.cyl(0.07, 0.085, 0.05, 16), shade(top, 0.92), [0, chestTop - 0.01, 0.005]));
  if (jacket) {
    // solapas
    const zf = (y: number) => { // profundidad frontal del torso a la altura y
      for (let i = 1; i < torsoPts.length; i++) if (torsoPts[i][1] >= y) { const [x0, y0] = torsoPts[i - 1], [x1, y1] = torsoPts[i]; return (x0 + (x1 - x0) * ((y - y0) / (y1 - y0))) * 0.7; }
      return 0.1;
    };
    // camisa visible al frente (V del cuello), corbata verde institucional y solapas
    torsoParts.push(prep(G.box(0.075, 0.2, 0.01), top, [0, chestTop - 0.11, zf(chestTop - 0.11) - 0.002], [-0.12, 0, 0]));
    torsoParts.push(prep(G.box(0.026, 0.17, 0.008), '#008330', [0, chestTop - 0.14, zf(chestTop - 0.14) + 0.006], [-0.1, 0, 0]));
    for (const sx of [-1, 1]) torsoParts.push(prep(G.box(0.04, 0.2, 0.01), shade(jacket, 0.78), [sx * 0.058, chestTop - 0.12, zf(chestTop - 0.12) + 0.004], [-0.1, 0, -sx * 0.3]));
    for (const by of [0.14, 0.22]) torsoParts.push(prep(G.sphereLo, '#cfd8dc', [0.02, by, zf(by) + 0.004], [0, 0, 0], [0.008, 0.008, 0.005]));
  }
  if (vestOn) {
    const vPts = torsoPts.slice(1, -2).map(([x, y]) => [x * 1.06, y] as [number, number]);
    torsoParts.push(prep(G.lathe(vPts, 24), '#c6e800', [0, 0, 0], [0, 0, 0], [1, 1, 0.66]));
    torsoParts.push(prep(G.cyl(0.183, 0.18, 0.03, 24, ), '#e9eef0', [0, 0.17, 0], [0, 0, 0], [1, 1, 0.68]));
    torsoParts.push(prep(G.cyl(0.19, 0.188, 0.03, 24), '#e9eef0', [0, 0.3, 0], [0, 0, 0], [1, 1, 0.68]));
  }
  if (L.badge) torsoParts.push(prep(G.box(0.06, 0.035, 0.008), '#008330', [0.085, chestTop - 0.12, 0.125 + (vestOn ? 0.01 : 0)]));
  if (out === 'bata') torsoParts.push(prep(G.lathe(torsoPts.map(([x, y]) => [x * 1.09, y - 0.18] as [number, number]).slice(0, -1), 24), '#ffffff', [0, 0, 0], [0, 0, 0], [1, 1, 0.68]));
  const torso = merge(torsoParts);

  // cuello
  const neck = merge([prep(G.cyl(0.048, 0.055, 0.1, 12), skinD, [0, 0.04, 0])]);

  // cabeza
  const hp: Part[] = [];
  // ----- rostro con facciones naturales -----
  const lip = mix(L.skin, f ? '#b5546a' : '#9a5a52', f ? 0.45 : 0.32);
  const brow = shade(L.hair === '#9e9e9e' ? '#7a7a7a' : L.hair, 0.85);
  if (face) {
    hp.push(prep(face,skin,[0,0,0],[0,0,0],[f ? 0.965 : 1,1,1]));
  } else {
  hp.push(prep(G.sphere, skin, [0, 0.11, 0], [0, 0, 0], [0.09, 0.118, 0.103])); // cráneo
  hp.push(prep(G.sphere, skin, [0, 0.135, 0.022], [0, 0, 0], [0.082, 0.05, 0.077])); // frente
  hp.push(prep(G.sphere, skin, [0, 0.06, 0.02], [0.2, 0, 0], [f ? 0.07 : 0.076, 0.062, 0.08])); // mandíbula
  hp.push(prep(G.sphere, skin, [0, 0.026, 0.05], [0, 0, 0], [f ? 0.026 : 0.031, 0.024, 0.032])); // mentón
  hp.push(prep(G.sphere, skin, [0, 0.134, 0.082], [0, 0, 0], [0.066, 0.011, 0.02])); // arco superciliar
  }
  for (const sx of [-1, 1]) {
    hp.push(prep(G.sphere, mix(skin, '#d9837a', f ? 0.05 : 0.02), [sx * 0.045, 0.088, 0.062], [0, 0, 0], [0.025, 0.017, 0.022])); // pómulos
    hp.push(prep(G.sphere, skinD, [sx * 0.091, 0.105, -0.004], [0, sx * 0.25, 0], [0.012, 0.03, 0.022])); // orejas
    hp.push(prep(G.sphere, shade(skin, 0.75), [sx * 0.096, 0.105, 0.0], [0, sx * 0.25, 0], [0.005, 0.018, 0.012])); // concha de la oreja
    // cejas en arco (dos tramos)
    hp.push(prep(G.box(0.024, f ? 0.0045 : 0.0065, 0.008), brow, [sx * 0.022, 0.147, 0.097], [0.15, 0, sx * 0.08]));
    hp.push(prep(G.box(0.024, f ? 0.004 : 0.006, 0.008), brow, [sx * 0.045, 0.146, 0.092], [0.15, sx * 0.3, -sx * 0.22]));
    hp.push(prep(G.sphere, skinD, [sx * 0.0105, 0.076, 0.104], [0, 0, 0], [0.0072, 0.006, 0.007])); // aletas de la nariz
  }
  hp.push(prep(G.sphere, skin, [0, 0.104, 0.1], [0.3, 0, 0], [0.011, 0.03, 0.014])); // tabique
  hp.push(prep(G.sphere, skin, [0, 0.08, 0.111], [0, 0, 0], [0.014, 0.012, 0.013])); // punta de la nariz
  hp.push(prep(G.sphere, lip, [0, 0.056, 0.098], [0, 0, 0], [0.021, 0.0062, 0.009])); // labio superior
  hp.push(prep(G.sphere, mix(lip, L.skin, 0.2), [0, 0.046, 0.097], [0, 0, 0], [0.019, 0.0078, 0.01])); // labio inferior
  hp.push(prep(G.sphere, skinD, [0, 0.066, 0.101], [0, 0, 0], [0.006, 0.006, 0.004])); // surco nasolabial
  // cabello
  const hair = L.hairStyle;
  if (!L.helmet) {
    if (hair === 'rapado') {
      hp.push(prep(G.hemi, shade(L.hair, 1.1), [0, 0.125, -0.004], [-0.3, 0, 0], [0.095, 0.105, 0.106]));
    } else {
      hp.push(prep(G.hemi, L.hair, [0, 0.13, -0.006], [-0.42, 0, 0], [0.097, 0.11, 0.108]));
      hp.push(prep(G.sphere, L.hair, [0, 0.11, -0.032], [0, 0, 0], [0.093, 0.1, 0.088]));
      // flequillo / línea de nacimiento del cabello
      hp.push(prep(G.sphere, L.hair, [0, 0.185, 0.045], [0.5, 0, 0], [0.085, 0.03, 0.05]));
      for (const sx of [-1, 1]) hp.push(prep(G.sphere, L.hair, [sx * 0.083, 0.145, 0.0], [0, 0, 0], [0.022, 0.05, 0.06])); // patillas
    }
    if (hair === 'largo') {
      hp.push(prep(G.sphere, L.hair, [0, 0.03, -0.065], [0.1, 0, 0], [0.098, 0.17, 0.06]));
      for (const sx of [-1, 1]) hp.push(prep(G.sphere, L.hair, [sx * 0.082, 0.05, -0.022], [0, 0, sx * 0.05], [0.028, 0.13, 0.055]));
    } else if (hair === 'recogido') {
      hp.push(prep(G.sphere, L.hair, [0, 0.13, -0.12], [0, 0, 0], [0.045, 0.045, 0.045]));
      hp.push(prep(G.cyl(0.02, 0.02, 0.02, 10), shade(L.hair, 0.6), [0, 0.13, -0.088], [Math.PI / 2, 0, 0]));
    } else if (hair === 'rizado') {
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2, el = 0.35 + (i % 3) * 0.28;
        hp.push(prep(G.sphereLo, L.hair, [Math.cos(a) * 0.088 * Math.cos(el), 0.12 + Math.sin(el) * 0.085, Math.sin(a) * 0.095 * Math.cos(el) - 0.02], [0, 0, 0], [0.04, 0.04, 0.04]));
      }
    }
    if (L.beard && L.body !== 'f') {
      hp.push(prep(G.sphere, shade(L.hair, 0.95), [0, 0.045, 0.032], [0.25, 0, 0], [0.078, 0.062, 0.08]));
      hp.push(prep(G.box(0.05, 0.01, 0.012), shade(L.hair, 0.9), [0, 0.066, 0.1])); // bigote
    }
    if (L.hat === 'vueltiao') {
      // ala con franjas concéntricas negras sobre caña flecha clara, copa con franjas
      const cream = '#ece0bf', black = '#1d1a16';
      const rings: [number, string, number][] = [[0.205, cream, 0.008], [0.178, black, 0.0095], [0.152, cream, 0.011], [0.128, black, 0.0125]];
      rings.forEach(([r, c, h]) => hp.push(prep(G.cyl(r, r, h, 24), c, [0, 0.192, 0.004])));
      hp.push(prep(G.cyl(0.074, 0.1, 0.105, 18), cream, [0, 0.25, 0.004]));
      hp.push(prep(G.cyl(0.1, 0.103, 0.022, 18), black, [0, 0.212, 0.004]));
      hp.push(prep(G.cyl(0.085, 0.09, 0.016, 18), black, [0, 0.27, 0.004]));
      hp.push(prep(G.cyl(0.075, 0.075, 0.006, 18), black, [0, 0.303, 0.004]));
    } else if (L.hat === 'aguadeno' || L.hat === 'llanero') {
      // aguadeño: paja blanca con cinta negra; llanero (pelo e' guama): fieltro oscuro de ala ancha
      const body = L.hat === 'aguadeno' ? '#f2ede0' : '#4e3b2a', band = L.hat === 'aguadeno' ? '#1d1a16' : '#2a1f16';
      hp.push(prep(G.cyl(0.2, 0.2, 0.01, 24), body, [0, 0.192, 0.004]));
      hp.push(prep(G.cyl(0.078, 0.098, 0.11, 18), body, [0, 0.252, 0.004]));
      hp.push(prep(G.cyl(0.1, 0.101, 0.026, 18), band, [0, 0.214, 0.004]));
      hp.push(prep(G.sphere, body, [0, 0.305, 0.004], [0, 0, 0], [0.078, 0.022, 0.078]));
    } else if (L.hat === 'gorra') {
      hp.push(prep(G.hemi, '#c62828', [0, 0.15, -0.004], [-0.15, 0, 0], [0.104, 0.1, 0.108]));
      hp.push(prep(G.box(0.15, 0.008, 0.1), '#b71c1c', [0, 0.165, 0.12], [0.12, 0, 0]));
    }
  } else {
    hp.push(prep(G.hemi, '#f9c80e', [0, 0.13, 0], [-0.1, 0, 0], [0.115, 0.125, 0.125]));
    hp.push(prep(G.cyl(0.13, 0.13, 0.012, 20), '#f2b705', [0, 0.14, 0.02], [0, 0, 0], [1, 1, 1.12]));
  }
  const head = merge(hp);
  // ojos (malla aparte para parpadear)
  const ep: Part[] = [];
  const iris = L.skin > '#d' ? '#5b7a4a' : L.skin > '#b' ? '#5a3d26' : '#3a2616';
  for (const sx of [-1, 1]) {
    ep.push(prep(G.sphereLo, '#efe9e2', [sx * 0.033, 0, 0], [0, 0, 0], [0.0155, 0.0105, 0.0085])); // esclerótica
    ep.push(prep(G.sphereLo, iris, [sx * 0.033, -0.0005, 0.0062], [0, 0, 0], [0.0074, 0.0074, 0.004]));
    ep.push(prep(G.sphereLo, '#0b0b0b', [sx * 0.033, -0.0005, 0.0092], [0, 0, 0], [0.0034, 0.0034, 0.0016]));
    ep.push(prep(G.sphereLo, '#ffffff', [sx * 0.033 + 0.002, 0.0025, 0.0102], [0, 0, 0], [0.0013, 0.0013, 0.0008])); // brillo
    ep.push(prep(G.sphereLo, shade(L.skin, 0.88), [sx * 0.033, 0.0112, 0.001], [0.35, 0, 0], [0.017, 0.0042, 0.0112])); // párpado superior
    ep.push(prep(G.sphereLo, shade(L.skin, 0.95), [sx * 0.033, -0.0108, 0.001], [-0.25, 0, 0], [0.016, 0.0028, 0.0095])); // párpado inferior
    if (f) ep.push(prep(G.box(0.03, 0.0022, 0.004), '#1a1210', [sx * 0.034, 0.0098, 0.0088], [0, 0, sx * -0.12])); // pestañas
  }
  const eyes = merge(ep);
  const mouth = merge([prep(G.box(0.03, 0.0035, 0.004), '#4a1c1c', [0, 0, 0])]);

  // brazos
  const ua = f ? 0.88 : 1;
  const upperG = merge([
    prep(G.cyl(0.052 * ua, 0.042 * ua, upper, 14), sleeve, [0, -upper / 2, 0]),
    prep(G.sphere, sleeve, [0, -0.015, 0], [0, 0, 0], [0.05 * ua, 0.052 * ua, 0.052 * ua]),
    prep(G.sphere, out === 'casual' || out === 'trabajo' ? skin : sleeve, [0, -upper, 0], [0, 0, 0], [0.042 * ua, 0.042 * ua, 0.042 * ua]),
    ...(out === 'casual' || out === 'trabajo' ? [prep(G.cyl(0.044 * ua, 0.04 * ua, upper * 0.45, 14), skin, [0, -upper * 0.78, 0])] : []),
  ]);
  const foreSkin = out === 'casual' || out === 'trabajo' ? skin : sleeve;
  const foreParts: Part[] = [
    prep(G.cyl(0.043 * ua, 0.031 * ua, fore, 14), foreSkin, [0, -fore / 2, 0]),
    prep(G.sphere, out === 'casual' || out === 'trabajo' ? skin : sleeve, [0, 0, 0], [0, 0, 0], [0.043 * ua, 0.045, 0.043 * ua]),
    prep(G.sphere, foreSkin, [0, -fore * 0.3, 0.004], [0, 0, 0], [0.046 * ua, 0.07, 0.044 * ua]),
  ];
  if (jacket) foreParts.push(prep(G.cyl(0.041, 0.041, 0.02, 12), top, [0, -fore + 0.03, 0]));
  const foreG = merge(foreParts);
  const handParts: Part[] = [
    prep(G.sphere, skin, [0, -0.045, 0], [0, 0, 0], [0.034, 0.048, 0.016]),
    prep(G.sphere, skin, [0, -0.1, 0.006], [0.2, 0, 0], [0.03, 0.04, 0.013]),
    prep(G.cap(0.01, 0.035), skin, [0.03, -0.045, 0.014], [0.4, 0, 0.55]),
  ];
  const handG = merge(handParts);

  // piernas
  const thighG = merge([
    prep(G.cyl(f ? 0.096 : 0.094, 0.062, thigh, 16), pants, [0, -thigh / 2, 0]),
    prep(G.sphere, pants, [0, -0.01, 0], [0, 0, 0], [0.094, 0.07, 0.094]),
    prep(G.sphere, pants, [0, -thigh, 0.004], [0, 0, 0], [0.062, 0.062, 0.063]),
  ]);
  const shinG = merge([
    prep(G.cyl(0.06, 0.042, shin, 14), pants, [0, -shin / 2, 0]),
    prep(G.sphere, pants, [0, 0, 0.004], [0, 0, 0], [0.062, 0.064, 0.064]),
    prep(G.sphere, pants, [0, -shin * 0.33, -0.008], [0, 0, 0], [0.052, 0.1, 0.05]),
    prep(G.cyl(0.042, 0.042, 0.04, 12), pants, [0, -shin + 0.02, 0]),
  ]);
  const footG = merge([
    prep(G.box(0.095, 0.075, 0.24), shoe, [0, -0.035, 0.045]),
    prep(G.sphere, shoe, [0, -0.04, 0.155], [0, 0, 0], [0.048, 0.037, 0.05]),
    prep(G.box(0.1, 0.018, 0.26), '#f0f0f0', [0, -0.069, 0.05]),
  ]);
  const built: Built = {
    dims: { hipH, thigh, shin, upper, fore, shoulder, chestTop, hipW },
    geo: { pelvis, torso, neck, head, eyes, mouth, upper: upperG, fore: foreG, hand: handG, thigh: thighG, shin: shinG, foot: footG },
  };
  builtCache.set(key, built);
  return built;
}

const SKIN_STD = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
const FACE_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.57 });
const SKIN_LOW = new THREE.MeshLambertMaterial({ vertexColors: true });

// ---------------- componente ----------------
export const Human = forwardRef<HumanHandle, { look?: HumanLook; faceDetail?: boolean; seed?: number; exercise?: {current:number}; demo?:Demostracion }>(function Human({ look, faceDetail = false, seed = 0, exercise, demo }, ref) {
  const L = useMemo(() => ({ ...DEFAULT_HUMAN, ...look, helmet: !!look?.helmet, badge: !!look?.badge }) as Required<Omit<HumanLook, 'helmet' | 'badge' | 'hat'>> & { helmet: boolean; badge: boolean; hat?: HumanLook['hat'] }, [look]);
  const face = useDetails(faceDetail)?.Face.geometry;
  const B = useMemo(() => buildHuman(L,face), [L,face]);
  const SKIN_MAT = isLowShading() ? SKIN_LOW : SKIN_STD;
  const d = B.dims;
  const J = useRef<Record<string, THREE.Object3D>>({});
  const reg = (name: string) => (o: THREE.Object3D | null) => { if (o) J.current[name] = o; };
  const st = useRef({ speed: 0, action: 'none' as HumanAction, ph: seed * 1.7, t: seed * 3.1, w: { move: 0, run: 0, talk: 0, interact: 0, inspect: 0, wave: 0, work: 0 }, blinkT: 2 + seed, look: null as THREE.Vector3 | null, lastYaw: 0, turn: 0 });
  useImperativeHandle(ref, () => ({
    setSpeed: (v) => (st.current.speed = v),
    setAction: (a) => (st.current.action = a),
    lookAt: (x, y, z) => { st.current.look = (st.current.look ?? new THREE.Vector3()).set(x, y, z); },
    clearLook: () => { st.current.look = null; },
  }), []);

  const tmpV = useMemo(() => new THREE.Vector3(), []);
  const elapsed = useRef(0);
  useFrame((state, rawDt) => {
    let dt = Math.min(rawDt, 0.05);
    const s = st.current;
    const j = J.current;
    if (!j.hips) return;
    // nivel de detalle: los personajes lejanos no se dibujan ni se animan
    const distance2 = state.camera.position.distanceToSquared(j.root.getWorldPosition(tmpV));
    const farAway = distance2 > 85 * 85;
    j.root.visible = !farAway;
    if (farAway) return;
    // El desplazamiento del padre sigue a velocidad completa.
    if (distance2 > 20*20) {
      elapsed.current += dt;
      if (elapsed.current < (distance2 > 40*40 ? 1/12 : 1/24)) return;
      dt = elapsed.current;
    }
    elapsed.current = 0;
    s.t += dt;
    // giro en el lugar: detectar cambio de orientación del grupo padre
    const root = j.root;
    const yaw = root.parent ? root.parent.rotation.y : 0;
    let dy = yaw - s.lastYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    s.lastYaw = yaw;
    s.turn += ((Math.abs(dy) / Math.max(dt, 1e-3)) - s.turn) * Math.min(1, dt * 8);
    const turning = s.speed < 0.3 && s.turn > 1.2;
    const effSpeed = turning ? 1.1 : s.speed;
    const k = (target: number, cur: number, rate = 6) => cur + (target - cur) * Math.min(1, dt * rate);
    const w = s.w;
    w.move = k(Math.min(1, effSpeed / 1.4), w.move, 8);
    w.run = k(Math.max(0, Math.min(1, (s.speed - 3.6) / 2.4)), w.run, 5);
    for (const a of ['talk', 'interact', 'inspect', 'wave', 'work'] as const) w[a] = k(s.action === a ? 1 : 0, w[a], a === 'inspect' ? 4 : 6);
    const stride = 1.35 + w.run * 1.0;
    s.ph += (Math.max(effSpeed, 0) / stride) * Math.PI * 2 * dt;
    const ph = s.ph, t = s.t;
    const mv = w.move * (1 - w.inspect);
    const ampT = 0.42 + w.run * 0.38, ampA = 0.32 + w.run * 0.45;
    const sinP = Math.sin(ph), cosP = Math.cos(ph);

    // piernas
    for (const [side, off] of [['L', 0], ['R', Math.PI]] as const) {
      const p = ph + off;
      const sw = Math.sin(p) * ampT * mv;
      const knee = (0.08 + Math.max(0, -Math.cos(p)) * (0.75 + w.run * 0.6)) * mv;
      const inspT = side === 'L' ? -1.15 : -0.35, inspK = side === 'L' ? 1.9 : 1.15;
      j['thigh' + side].rotation.x = -sw * (1) + inspT * w.inspect;
      j['thigh' + side].rotation.z = (side === 'L' ? 0.03 : -0.03) * (1 - mv);
      j['knee' + side].rotation.x = knee + inspK * w.inspect;
      j['ankle' + side].rotation.x = (-Math.sin(p) * 0.25 - knee * 0.2) * mv + (side === 'L' ? -0.6 : -0.75) * w.inspect;
    }
    // pelvis
    const breath = Math.sin(t * 1.7);
    j.hips.position.y = d.hipH - Math.abs(cosP) * (0.035 + w.run * 0.03) * mv - 0.38 * w.inspect + 0.004 * breath * (1 - mv);
    j.hips.position.x = Math.sin(t * 0.45) * 0.012 * (1 - mv) * (1 - w.inspect);
    j.hips.rotation.y = sinP * 0.09 * mv;
    j.hips.rotation.z = Math.sin(t * 0.45) * 0.02 * (1 - mv);
    // torso
    j.spine.rotation.x = 0.06 * mv + 0.2 * w.run + 0.32 * w.inspect + 0.05 * w.work;
    j.spine.rotation.y = -sinP * 0.12 * mv + Math.sin(t * 0.7) * 0.03 * w.talk;
    j.spine.scale.set(1 + breath * 0.008, 1, 1 + breath * 0.012);
    // brazos
    for (const [side, sgn] of [['L', 1], ['R', -1]] as const) {
      const p = side === 'L' ? ph + Math.PI : ph;
      const swing = Math.sin(p) * ampA * mv;
      let ux = -swing, uz = sgn * (0.09 + 0.04 * (1 - mv)), ex = -(0.18 + 0.15 * mv + w.run * 1.05);
      // gestos al conversar (alternan brazos)
      const g = Math.sin(t * 2.1 + (side === 'L' ? 0 : 1.7));
      ux += w.talk * (-0.35 + g * 0.18) * (side === 'R' ? 1 : 0.6);
      ex += w.talk * (-0.85 + Math.sin(t * 3.3 + sgn) * 0.2) * (side === 'R' ? 1 : 0.7);
      uz += w.talk * sgn * 0.12;
      if (side === 'R') {
        ux += w.interact * -1.25; ex += w.interact * 0.15;
        ux += w.wave * -0.4; uz += w.wave * -2.2; ex += w.wave * (-0.5 + Math.sin(t * 9) * 0.35);
        ux += w.inspect * -0.55; ex += w.inspect * -1.55;
        ux += w.work * (-0.9 + Math.sin(t * 4) * 0.15); ex += w.work * -0.6;
      } else {
        ux += w.inspect * -0.25; ex += w.inspect * -0.4; uz += w.inspect * 0.15;
        ux += w.work * -0.8; ex += w.work * -0.7;
      }
      j['shoulder' + side].rotation.set(ux, 0, uz);
      j['elbow' + side].rotation.x = ex;
      j['wrist' + side].rotation.x = -0.1 + w.interact * (side === 'R' ? 0.5 : 0);
    }
    // Los dos instructores comparten un reloj. La marcha alterna los apoyos.
    if (exercise && !demo) {
      const time = exercise.current % ronda;
      const step = Math.floor(time / segundos);
      const wave = (1 - Math.cos(time * Math.PI / 2)) / 2;
      const pulse = Math.sin(time * Math.PI);
      j.hips.rotation.z = 0;
      j.hips.position.x = step === 2 ? -0.044 * pulse : 0;
      for (const side of ['L','R'] as const) {
        const sign = side === 'L' ? 1 : -1;
        const lift = step === 2 ? Math.max(0, sign * pulse) ** 2 : 0;
        j['thigh'+side].rotation.x = -0.66 * lift;
        j['knee'+side].rotation.x = 1.03 * lift;
        j['ankle'+side].rotation.x = -0.37 * lift;
        j['shoulder'+side].rotation.set(step === 0 ? -1.42 * wave : step === 2 ? 0.28 * sign * pulse : 0, 0, sign * 0.14);
        j['elbow'+side].rotation.x = -0.14 - (step === 1 ? 2.02 * wave : step === 2 ? 0.36 * pulse * pulse : 0);
      }
    }
    // cabeza: mirada y asentimiento
    let hy = Math.sin(t * 0.37) * 0.15 * (1 - mv) * (1 - w.talk), hx = -0.04 * mv + 0.32 * w.inspect + Math.sin(t * 3.1) * 0.04 * w.talk;
    if (s.look) {
      j.head.getWorldPosition(tmpV);
      const rootYaw = (root.parent?.rotation.y ?? 0) + j.hips.rotation.y + j.spine.rotation.y;
      const ty = Math.atan2(s.look.x - tmpV.x, s.look.z - tmpV.z);
      let rel = ty - rootYaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      hy = Math.max(-1, Math.min(1, rel));
      const dist = Math.hypot(s.look.x - tmpV.x, s.look.z - tmpV.z);
      hx = Math.max(-0.4, Math.min(0.4, -Math.atan2(s.look.y - tmpV.y, dist))) + Math.sin(t * 3.1) * 0.04 * w.talk;
    }
    j.neck.rotation.y = k(hy * 0.4, j.neck.rotation.y, 5);
    j.head.rotation.y = k(hy * 0.6, j.head.rotation.y, 5);
    j.head.rotation.x = k(hx, j.head.rotation.x, 5);
    if (demo && exercise) demostrar(j,demo,exercise.current % 60,d.hipH)
    // parpadeo y boca
    s.blinkT -= dt;
    let eyeS = 1;
    if (s.blinkT < 0) { eyeS = 0.1; if (s.blinkT < -0.12) s.blinkT = 2.5 + Math.random() * 3; }
    j.eyes.scale.y = eyeS;
    j.mouth.scale.y = 1 + w.talk * Math.abs(Math.sin(t * 13)) * 2.5;
    // LOD: ocultar detalle facial lejos de la cámara
    const far = distance2 > 900;
    j.eyes.visible = !far; j.mouth.visible = !far;
  });

  const m = (name: string, geoKey: string) => <mesh ref={reg(name)} geometry={B.geo[geoKey]} material={face && geoKey === 'head' ? FACE_MAT : SKIN_MAT} castShadow receiveShadow />;
  return (
    <group ref={reg('root')}>
      <group ref={reg('hips')} position={[0, d.hipH, 0]}>
        {m('pelvisM', 'pelvis')}
        <group ref={reg('spine')} position={[0, 0.1, 0]}>
          {m('torsoM', 'torso')}
          <group ref={reg('neck')} position={[0, d.chestTop - 0.02, 0.005]}>
            {m('neckM', 'neck')}
            <group ref={reg('head')} position={[0, 0.066, 0.005]}>
              {m('headM', 'head')}
              <group ref={reg('eyes')} position={[0, 0.115, 0.088]}><mesh geometry={B.geo.eyes} material={SKIN_MAT} /></group>
              <group ref={reg('mouth')} position={[0, 0.051, 0.1]}><mesh geometry={B.geo.mouth} material={SKIN_MAT} /></group>
            </group>
          </group>
          {(['L', 'R'] as const).map((side) => (
            <group key={side} ref={reg('shoulder' + side)} position={[(side === 'L' ? 1 : -1) * d.shoulder, d.chestTop - 0.07, -0.005]}>
              {m('upper' + side, 'upper')}
              <group ref={reg('elbow' + side)} position={[0, -d.upper, 0]}>
                {m('fore' + side, 'fore')}
                <group ref={reg('wrist' + side)} position={[0, -d.fore, 0]} rotation={[0, side === 'L' ? -0.15 : 0.15, 0]} scale={[side === 'L' ? -1 : 1, 1, 1]}>
                  {m('hand' + side, 'hand')}
                </group>
              </group>
            </group>
          ))}
        </group>
        {(['L', 'R'] as const).map((side) => (
          <group key={side} ref={reg('thigh' + side)} position={[(side === 'L' ? 1 : -1) * d.hipW, -0.03, 0]}>
            {m('thighM' + side, 'thigh')}
            <group ref={reg('knee' + side)} position={[0, -d.thigh, 0]}>
              {m('shinM' + side, 'shin')}
              <group ref={reg('ankle' + side)} position={[0, -d.shin, 0]}>
                {m('footM' + side, 'foot')}
              </group>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
});
