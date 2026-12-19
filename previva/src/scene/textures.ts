// Texturas PBR procedurales (albedo + normal + rugosidad) generadas en el navegador con Canvas.
// El canal R contiene oclusión, G rugosidad y B la máscara de metal.
import * as THREE from 'three';

export type Surface =
  | 'porcelain' | 'marble' | 'wood' | 'woodDark' | 'carpet' | 'plaster' | 'concrete' | 'asphalt'
  | 'pavers' | 'grass' | 'dirt' | 'rock' | 'tilesKitchen' | 'tilesPool' | 'metal' | 'fabric' | 'stoneDeck' | 'gravel' | 'brick';

let RES = 512;
let LOW = false;
/** Calidad baja: sombreado simplificado (Lambert, sin mapas normales ni de rugosidad). */
export function setLowShading(v: boolean) { if (v !== LOW) { LOW = v; matCache.clear(); } }
export function isLowShading() { return LOW; }
export function setTextureResolution(r: number) {
  if (r !== RES) { RES = r; cache.clear(); matCache.clear(); }
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296);
}

/** Ruido de valor 2D con octavas (tileable). */
function makeNoise(size: number, seed: number) {
  const r = rng(seed);
  const grids = [4, 8, 16, 32, 64].map((g) => ({ g, v: Array.from({ length: g * g }, r) }));
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number, oct = 5) => {
    let sum = 0, amp = 1, norm = 0;
    for (let o = 0; o < Math.min(oct, grids.length); o++) {
      const { g, v } = grids[o];
      const fx = (x / size) * g, fy = (y / size) * g;
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = smooth(fx - x0), ty = smooth(fy - y0);
      const at = (i: number, j: number) => v[((j % g) + g) % g * g + (((i % g) + g) % g)];
      const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
      sum += (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty) * amp;
      norm += amp;
      amp *= 0.5;
    }
    return sum / norm;
  };
}

interface Maps { albedo: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture }
const cache = new Map<Surface, Maps>();

function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Genera altura [0..1], color y rugosidad por píxel para cada superficie. */
function sample(kind: Surface, x: number, y: number, S: number, n: ReturnType<typeof makeNoise>, n2: ReturnType<typeof makeNoise>): { h: number; c: [number, number, number]; r: number } {
  const u = x / S, v = y / S;
  switch (kind) {
    case 'porcelain': case 'marble': {
      const tiles = kind === 'marble' ? 2 : 2;
      const tu = (u * tiles) % 1, tv = (v * tiles) % 1;
      const grout = Math.min(tu, tv, 1 - tu, 1 - tv) < 0.006 ? 1 : 0;
      const vein = Math.abs(Math.sin((u * 3 + n(x, y, 4) * 4) * Math.PI * 2));
      const veinMask = kind === 'marble' ? Math.pow(1 - vein, 18) : Math.pow(1 - vein, 40) * 0.5;
      const base = kind === 'marble' ? [236, 233, 228] : [214, 210, 203];
      const k = 1 - veinMask * 0.35 + (n2(x, y, 3) - 0.5) * 0.05;
      const c: [number, number, number] = grout ? [150, 146, 140] : [base[0] * k, base[1] * k, base[2] * k];
      return { h: grout ? 0 : 0.9, c, r: grout ? 0.9 : 0.18 + veinMask * 0.1 };
    }
    case 'wood': case 'woodDark': {
      const planks = 6;
      const pu = u * planks;
      const idx = Math.floor(pu);
      const off = (idx * 0.37) % 1;
      const pv = (v + off) % 1;
      const seam = (pu % 1 < 0.015 || pv < 0.006) ? 1 : 0;
      const grain = Math.sin((pv * 40 + n(x * 0.3, y * 3, 4) * 6 + idx * 2) * Math.PI) * 0.5 + 0.5;
      const tint = 0.85 + ((idx * 53) % 10) / 50;
      const base = kind === 'woodDark' ? [92, 62, 40] : [168, 122, 80];
      const k = tint * (0.82 + grain * 0.18);
      return { h: seam ? 0.1 : 0.7 + grain * 0.1, c: seam ? [base[0] * 0.5, base[1] * 0.5, base[2] * 0.5] : [base[0] * k, base[1] * k, base[2] * k], r: 0.45 + grain * 0.15 };
    }
    case 'carpet': {
      const f = n(x * 4, y * 4, 3);
      const k = 0.85 + f * 0.2;
      return { h: f, c: [92 * k, 98 * k, 104 * k], r: 0.95 };
    }
    case 'fabric': {
      const w = (Math.sin(x * 1.6) * Math.sin(y * 1.6)) * 0.5 + 0.5;
      const k = 0.9 + w * 0.1;
      return { h: w, c: [200 * k, 200 * k, 200 * k], r: 0.9 };
    }
    case 'plaster': {
      const f = n(x, y, 5);
      const k = 0.94 + f * 0.08;
      return { h: f * 0.5, c: [240 * k, 236 * k, 228 * k], r: 0.85 };
    }
    case 'concrete': {
      const f = n(x, y, 5), p = n2(x * 3, y * 3, 3) > 0.8 ? 0.85 : 1;
      const k = (0.82 + f * 0.25) * p;
      return { h: f * 0.6, c: [176 * k, 174 * k, 170 * k], r: 0.9 };
    }
    case 'asphalt': {
      const f = n(x * 2, y * 2, 4), g = n2(x * 6, y * 6, 2);
      const k = 0.75 + f * 0.25 + (g > 0.75 ? 0.15 : 0);
      return { h: f * 0.4 + g * 0.3, c: [64 * k, 66 * k, 70 * k], r: 0.85 };
    }
    case 'brick': {
      const bu = u * 4, bv = v * 12;
      const row = Math.floor(bv);
      const cu = (bu + (row % 2) * 0.5) % 1, cv = bv % 1;
      const gap = cu < 0.04 || cv < 0.1 ? 1 : 0;
      const tint = 0.85 + (((Math.floor(bu + (row % 2) * 0.5) * 31 + row * 17) % 10) / 50);
      return { h: gap ? 0.1 : 0.85, c: gap ? [170, 160, 150] : [150 * tint, 70 * tint, 50 * tint], r: 0.85 };
    }
    case 'pavers': {
      const bu = u * 8, bv = v * 16;
      const row = Math.floor(bv);
      const cu = (bu + (row % 2) * 0.5) % 1, cv = bv % 1;
      const gap = cu < 0.05 || cv < 0.08 ? 1 : 0;
      const tint = 0.88 + (((Math.floor(bu + (row % 2) * 0.5) * 31 + row * 17) % 10) / 60);
      const f = n(x, y, 4);
      return { h: gap ? 0.1 : 0.8 + f * 0.1, c: gap ? [110, 106, 100] : [196 * tint, 186 * tint, 172 * tint], r: gap ? 0.95 : 0.75 };
    }
    case 'grass': {
      const f = n(x * 2, y * 2, 5), b = n2(x * 8, y * 8, 2);
      const k = 0.7 + f * 0.35;
      return { h: b, c: [78 * k, 132 * k, 58 * k], r: 0.95 };
    }
    case 'dirt': case 'gravel': {
      const f = n(x, y, 5), g = n2(x * 8, y * 8, 2);
      const stones = kind === 'gravel' ? (g > 0.6 ? 0.25 : 0) : (g > 0.82 ? 0.2 : 0);
      const k = 0.75 + f * 0.3 + stones;
      return { h: f * 0.5 + stones * 2, c: [150 * k, 118 * k, 86 * k], r: 0.95 };
    }
    case 'rock': {
      const f = n(x, y, 5), cr = Math.abs(n2(x, y, 4) - 0.5) < 0.02 ? 0.5 : 1;
      const k = (0.65 + f * 0.4) * cr;
      return { h: f * cr, c: [128 * k, 112 * k, 96 * k], r: 0.9 };
    }
    case 'stoneDeck': {
      const tu = (u * 4) % 1, tv = (v * 4) % 1;
      const grout = Math.min(tu, tv, 1 - tu, 1 - tv) < 0.02 ? 1 : 0;
      const f = n(x, y, 5);
      const k = 0.85 + f * 0.2;
      return { h: grout ? 0 : 0.7 + f * 0.2, c: grout ? [140, 134, 124] : [222 * k, 210 * k, 188 * k], r: 0.8 };
    }
    case 'tilesKitchen': case 'tilesPool': {
      const t = kind === 'tilesPool' ? 12 : 8;
      const tu = (u * t) % 1, tv = (v * t) % 1;
      const grout = Math.min(tu, tv, 1 - tu, 1 - tv) < 0.04 ? 1 : 0;
      const base = kind === 'tilesPool' ? [70, 170, 200] : [205, 210, 212];
      const k = 0.95 + n2(x, y, 2) * 0.08;
      return { h: grout ? 0 : 0.85, c: grout ? [160, 164, 166] : [base[0] * k, base[1] * k, base[2] * k], r: grout ? 0.9 : 0.15 };
    }
    case 'metal': {
      const f = n(x * 0.2, y * 8, 3);
      const k = 0.85 + f * 0.15;
      return { h: f * 0.2, c: [180 * k, 184 * k, 188 * k], r: 0.35 + f * 0.2 };
    }
  }
}

function build(kind: Surface): Maps {
  // Las fotos locales sustituyen el material temporal en cuanto se decodifican.
  // Limitar solo ese respaldo evita calcular millones de píxeles al entrar.
  const S = PHOTO[kind] ? (LOW ? 64 : 128) : Math.max(128, RES/2);
  const n = makeNoise(S, kind.length * 1013);
  const n2 = makeNoise(S, kind.length * 7919 + 3);
  const H = new Float32Array(S * S);
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const ca = mk(), cn = mk(), cr = mk();
  const ga = ca.getContext('2d')!, gn = cn.getContext('2d')!, gr = cr.getContext('2d')!;
  const ia = ga.createImageData(S, S), inn = gn.createImageData(S, S), ir = gr.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const s = sample(kind, x, y, S, n, n2);
      const i = y * S + x;
      H[i] = s.h;
      ia.data[i * 4] = Math.min(255, s.c[0]); ia.data[i * 4 + 1] = Math.min(255, s.c[1]); ia.data[i * 4 + 2] = Math.min(255, s.c[2]); ia.data[i * 4 + 3] = 255;
      const rv = Math.round(Math.max(0, Math.min(1, s.r)) * 255);
      ir.data[i * 4] = rv; ir.data[i * 4 + 1] = rv; ir.data[i * 4 + 2] = kind === 'metal' ? 255 - Math.max(0, rv - 110) * 0.6 : 255; ir.data[i * 4 + 3] = 255;
    }
  }
  const strength = kind === 'plaster' || kind === 'carpet' ? 1.5 : 3;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const at = (i: number, j: number) => H[((j + S) % S) * S + ((i + S) % S)];
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * S + x) * 4;
      const cavity = Math.max(0, (at(x+2,y)+at(x-2,y)+at(x,y+2)+at(x,y-2))/4-at(x,y));
      ir.data[i] = 255 - Math.min(85, cavity * 520);
      inn.data[i] = (-dx / len * 0.5 + 0.5) * 255;
      inn.data[i + 1] = (dy / len * 0.5 + 0.5) * 255;
      inn.data[i + 2] = (1 / len * 0.5 + 0.5) * 255;
      inn.data[i + 3] = 255;
    }
  }
  ga.putImageData(ia, 0, 0); gn.putImageData(inn, 0, 0); gr.putImageData(ir, 0, 0);
  const tex = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.generateMipmaps = true;
    return t;
  };
  return { albedo: tex(ca, true), normal: tex(cn, false), rough: tex(cr, false) };
}

export function maps(kind: Surface): Maps {
  let m = cache.get(kind);
  if (!m) { m = build(kind); cache.set(kind, m); }
  return m;
}

// ---------------- Texturas fotográficas (Poly Haven, CC0) ----------------
// Se cargan en segundo plano desde public/textures y reemplazan a las procedurales cuando llegan.
// `scale`: cuántas veces más se repite la foto respecto del patrón procedural (ajusta el tamaño real).
const PHOTO: Partial<Record<Surface, { scale: number; rough: number; tint?: string; normal?: number }>> = {
  asphalt: { scale: 1.2, rough: 0.92 }, pavers: { scale: 1.6, rough: 0.85 }, plaster: { scale: 1.5, rough: 0.9, normal: 0.5 },
  concrete: { scale: 1.0, rough: 0.88 }, grass: { scale: 1.4, rough: 0.95, tint: '#b8d48a' }, porcelain: { scale: 1.0, rough: 0.25 },
  marble: { scale: 1.0, rough: 0.2 }, wood: { scale: 1.2, rough: 0.55 }, woodDark: { scale: 1.2, rough: 0.6, tint: '#9a7a62' },
  tilesKitchen: { scale: 1.0, rough: 0.3 }, stoneDeck: { scale: 1.0, rough: 0.8 }, gravel: { scale: 1.3, rough: 0.95 },
  dirt: { scale: 1.2, rough: 0.97 }, rock: { scale: 1.0, rough: 0.9 }, brick: { scale: 1.0, rough: 0.85 },
};
const photoCache = new Map<string, Promise<THREE.Texture | null>>();
const loader = typeof document !== 'undefined' ? new THREE.TextureLoader() : null;
function photoTex(kind: Surface, part: 'diff' | 'nor'): Promise<THREE.Texture | null> {
  const k = kind + part;
  let pr = photoCache.get(k);
  if (!pr) {
    pr = new Promise((res) => {
      if (!loader) return res(null);
      loader.load(`textures/${kind}_${part}.webp`, (t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
        if (part === 'diff') t.colorSpace = THREE.SRGBColorSpace;
        res(t);
      }, undefined, () => res(null));
    });
    photoCache.set(k, pr);
  }
  return pr;
}
/** Aplica la textura fotográfica (si existe) a un material ya creado, conservando la repetición. */
// Estima microrrelieve a partir de la normal de la foto. No se interpreta el
// color de la superficie como altura. Una imagen ORM compartida por superficie.
const photoORM = new Map<Surface, THREE.Texture>();
function deriveORM(kind: Surface, normal: THREE.Texture, roughness: number) {
  const hit = photoORM.get(kind);
  if (hit) return hit;
  const c = document.createElement('canvas');
  const n = c.width = c.height = Math.min(512, normal.image.width);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(normal.image, 0, 0, n, n);
  const pixels = ctx.getImageData(0,0,n,n);
  const d = pixels.data;
  const src = d.slice();
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const at = (a:number,b:number) => ((b+n)%n*n+(a+n)%n)*4;
    const i = at(x,y);
    const concavity = src[at(x-2,y)] - src[at(x+2,y)] + src[at(x,y+2)+1] - src[at(x,y-2)+1];
    const slope = Math.hypot(src[i]-128, src[i+1]-128) / 128;
    d[i] = 255 - Math.min(76, Math.max(0, concavity * 0.7));
    d[i+1] = 255 * Math.min(1, roughness * (0.93 + 0.42*slope));
    d[i+2] = 255;
  }
  ctx.putImageData(pixels,0,0);
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  photoORM.set(kind,map);
  return map;
}
function upgradeToPhoto(m: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial, kind: Surface, repeat: [number, number], tint?: string, normalScale?: number) {
  const ph = PHOTO[kind];
  if (!ph) return;
  const rx = repeat[0] * ph.scale, ry = repeat[1] * ph.scale;
  void photoTex(kind, 'diff').then((t) => {
    if (!t) return;
    const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true;
    m.map = c;
    if (!tint && ph.tint) m.color.set(ph.tint);
    m.needsUpdate = true;
  });
  if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
    const sm = m as THREE.MeshStandardMaterial;
    void photoTex(kind, 'nor').then((t) => {
      if (!t) return;
      const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true;
      sm.normalMap = c;
      const ns = normalScale ?? ph.normal ?? 1;
      sm.normalScale.set(ns, ns);
      const orm = deriveORM(kind,t,ph.rough).clone();
      orm.repeat.set(rx,ry);
      orm.needsUpdate = true;
      sm.roughnessMap = sm.aoMap = orm;
      if (sm.metalness > 0) sm.metalnessMap = orm;
      sm.roughness = 1;
      sm.needsUpdate = true;
    });
  }
}

const matCache = new Map<string, THREE.MeshStandardMaterial | THREE.MeshLambertMaterial>();
/**
 * Material PBR con repetición en metros (tamaño de la textura = `scale` metros).
 * Las texturas se clonan por repetición, pero comparten la imagen en GPU.
 */
export function pbr(kind: Surface, repeat: [number, number] = [1, 1], opts: { tint?: string; metalness?: number; normalScale?: number; envIntensity?: number } = {}) {
  const key = `${kind}|${repeat.join('x')}|${opts.tint ?? ''}|${opts.metalness ?? ''}|${opts.normalScale ?? ''}|${opts.envIntensity ?? ''}`;
  let m = matCache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (m) return m;
  const base = maps(kind);
  const rep = (t: THREE.Texture) => { const c = t.clone(); c.repeat.set(repeat[0], repeat[1]); c.needsUpdate = true; return c; };
  if (LOW) {
    const lm = new THREE.MeshLambertMaterial({ map: rep(base.albedo), color: opts.tint ? new THREE.Color(opts.tint) : new THREE.Color('#ffffff') });
    matCache.set(key, lm);
    upgradeToPhoto(lm, kind, repeat, opts.tint);
    return lm as unknown as THREE.MeshStandardMaterial;
  }
  const orm = rep(base.rough);
  m = new THREE.MeshStandardMaterial({
    map: rep(base.albedo),
    normalMap: rep(base.normal),
    roughnessMap: orm, aoMap: orm, aoMapIntensity: 0.68,
    metalnessMap: kind === 'metal' || opts.metalness ? orm : null,
    roughness: 1,
    metalness: opts.metalness ?? (kind === 'metal' ? 0.8 : 0),
    color: opts.tint ? new THREE.Color(opts.tint) : new THREE.Color('#ffffff'),
    envMapIntensity: opts.envIntensity ?? 1,
  });
  if (kind === 'asphalt') {
    // Una segunda escala disimula la repetición de las grietas al conducir.
    m.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        vec2 coarseUv = mat2(0.31,0.14,-0.14,0.31) * vMapUv;
        vec3 wear = texture2D(map,coarseUv).rgb;
        diffuseColor.rgb = mix(diffuseColor.rgb, wear * diffuse, 0.22);
      `);
    };
  }
  const ns = opts.normalScale ?? 0.8;
  m.normalScale.set(ns, ns);
  matCache.set(key, m);
  upgradeToPhoto(m, kind, repeat, opts.tint, opts.normalScale);
  return m;
}

export function hexToRgb(c: string) { return hex(c); }
