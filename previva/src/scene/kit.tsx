// Kit de primitivas low-poly con geometrías y materiales compartidos (reutilización = menos memoria y draw setup).
import * as THREE from 'three';
import { useMemo } from 'react';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { isLowShading } from './textures';
/** Caja con bisel: suaviza aristas y capta reflejos (evita el aspecto de cubo plano). */
const SOFT_BOX = new RoundedBoxGeometry(1, 1, 1, 1, 0.06);

const matCache = new Map<string, THREE.Material>();
export function mat(color: string, opts: { emissive?: string; transparent?: number; metal?: boolean } = {}): THREE.Material {
  const key = color + JSON.stringify(opts) + (isLowShading() ? 'L' : '');
  let m = matCache.get(key);
  if (!m) {
    const Ctor = isLowShading() && !opts.emissive ? (THREE.MeshLambertMaterial as unknown as typeof THREE.MeshStandardMaterial) : THREE.MeshStandardMaterial;
    const sm = new Ctor({
      color,
      ...(isLowShading() ? {} : { roughness: opts.metal ? 0.3 : 0.62, metalness: opts.metal ? 0.7 : 0 }),
    });
    if (opts.emissive) {
      sm.emissive = new THREE.Color(opts.emissive);
      sm.emissiveIntensity = 0.8;
    }
    if (opts.transparent !== undefined) {
      sm.transparent = true;
      sm.opacity = opts.transparent;
      sm.depthWrite = false;
    }
    m = sm;
    matCache.set(key, m);
  }
  return m;
}

export const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
  cone: new THREE.ConeGeometry(0.5, 1, 8),
  sphere: new THREE.IcosahedronGeometry(0.5, 1),
  plane: new THREE.PlaneGeometry(1, 1),
  disc: new THREE.CircleGeometry(0.5, 16),
  torus: new THREE.TorusGeometry(0.5, 0.08, 6, 16),
};

type V3 = [number, number, number];

interface P {
  p?: V3;
  s?: V3;
  r?: V3;
  c: string;
  shadow?: boolean;
  m?: THREE.Material;
}

export function Box({ p = [0, 0, 0], s = [1, 1, 1], r, c, shadow = true, m }: P) {
  return <mesh geometry={SOFT_BOX} material={m ?? mat(c)} position={p} scale={s} rotation={r} castShadow={shadow} receiveShadow />;
}
export function Cyl({ p = [0, 0, 0], s = [1, 1, 1], r, c, shadow = true, m }: P) {
  return <mesh geometry={GEO.cyl} material={m ?? mat(c)} position={p} scale={s} rotation={r} castShadow={shadow} receiveShadow />;
}
export function Cone({ p = [0, 0, 0], s = [1, 1, 1], r, c, shadow = true, m }: P) {
  return <mesh geometry={GEO.cone} material={m ?? mat(c)} position={p} scale={s} rotation={r} castShadow={shadow} />;
}
export function Ball({ p = [0, 0, 0], s = [1, 1, 1], r, c, shadow = true, m }: P) {
  return <mesh geometry={GEO.sphere} material={m ?? mat(c)} position={p} scale={s} rotation={r} castShadow={shadow} />;
}
/** Disco plano sobre el piso (charcos, manchas). */
export function Flat({ p = [0, 0.02, 0], s = [1, 1, 1], c, m }: P) {
  return <mesh geometry={GEO.disc} material={m ?? mat(c)} position={p} scale={s} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />;
}

// ---------- Texto en 3D mediante CanvasTexture (sin fuentes externas) ----------
const texCache = new Map<string, THREE.CanvasTexture>();
export function textTexture(text: string, bg = '#ffffff', fg = '#1b5e20', w = 512, h = 128): THREE.CanvasTexture {
  const key = [text, bg, fg, w, h].join('|');
  let t = texCache.get(key);
  if (t) return t;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  let size = Math.floor(h * 0.5);
  g.font = `700 ${size}px system-ui, sans-serif`;
  while (g.measureText(text).width > w * 0.92 && size > 10) {
    size -= 2;
    g.font = `700 ${size}px system-ui, sans-serif`;
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2);
  t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}

export function Label({ text, p, w = 2, h = 0.5, bg, fg, r, both }: { text: string; p: V3; w?: number; h?: number; bg?: string; fg?: string; r?: V3; both?: boolean }) {
  const tex = useMemo(() => textTexture(text, bg, fg, 512, Math.round(512 * (h / w))), [text, bg, fg, w, h]);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ map: tex, side: both ? THREE.DoubleSide : THREE.FrontSide }), [tex, both]);
  return <mesh geometry={GEO.plane} material={m} position={p} scale={[w, h, 1]} rotation={r} />;
}
