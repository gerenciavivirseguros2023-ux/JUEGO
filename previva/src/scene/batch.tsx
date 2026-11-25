// Agrupación estática (static batching): fusiona las mallas inmóviles que comparten material en una
// sola malla por material y deja de recalcular sus matrices cada cuadro. Reduce drásticamente las
// llamadas de dibujo en escenas con mucho mobiliario. Los subárboles con userData.noBatch (objetos
// animados) y los personajes se excluyen.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function normalizeGeo(g: THREE.BufferGeometry, m: THREE.Matrix4): THREE.BufferGeometry | null {
  const src = g.index ? g.toNonIndexed() : g.clone();
  if (!src.getAttribute('position') || !src.getAttribute('normal')) return null;
  for (const k of Object.keys(src.attributes)) if (!['position', 'normal', 'uv'].includes(k)) src.deleteAttribute(k);
  if (!src.getAttribute('uv')) src.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(src.getAttribute('position').count * 2), 2));
  // las geometrías cuantizadas o con tipos distintos se convierten a Float32
  for (const k of ['position', 'normal', 'uv']) {
    const a = src.getAttribute(k) as THREE.BufferAttribute;
    if (!(a.array instanceof Float32Array) || a.normalized) {
      const out = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) out[i * a.itemSize + c] = a.getComponent(i, c);
      src.setAttribute(k, new THREE.BufferAttribute(out, a.itemSize));
    }
  }
  src.morphAttributes = {};
  src.applyMatrix4(m);
  return src;
}

export function StaticBatch({ children, enabled = true }: { children: ReactNode; enabled?: boolean }) {
  const root = useRef<THREE.Group>(null!);
  useLayoutEffect(() => {
    if (!enabled) return;
    const g = root.current;
    let raf = 0;
    const merged: THREE.Mesh[] = [];
    const hidden: THREE.Object3D[] = [];
    // esperar un cuadro para que los componentes hijos terminen de montar sus mallas
    raf = requestAnimationFrame(() => {
      g.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
      const buckets = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; cast: boolean }>();
      const visit = (o: THREE.Object3D) => {
        if (o.userData.noBatch || !o.visible) return;
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && !(o as THREE.SkinnedMesh).isSkinnedMesh && !Array.isArray(mesh.material)) {
          const mat = mesh.material as THREE.Material;
          if (!mat.transparent) {
            const m = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
            const geo = normalizeGeo(mesh.geometry, m);
            if (geo) {
              let b = buckets.get(mat);
              if (!b) { b = { geos: [], cast: false }; buckets.set(mat, b); }
              b.geos.push(geo);
              b.cast ||= mesh.castShadow;
              mesh.visible = false;
              hidden.push(mesh);
            }
          }
        }
        for (const c of o.children) visit(c);
      };
      for (const c of g.children) visit(c);
      buckets.forEach((b, mat) => {
        if (b.geos.length < 2) { // nada que fusionar: restaurar
          return;
        }
        const geo = mergeGeometries(b.geos, false);
        if (!geo) return;
        geo.computeBoundingSphere();
        const mm = new THREE.Mesh(geo, mat);
        mm.castShadow = b.cast;
        mm.receiveShadow = true;
        mm.userData.batched = true;
        g.add(mm);
        merged.push(mm);
      });
      // restaurar las mallas cuyo material quedó con una sola geometría
      const mergedMats = new Set(merged.map((m) => m.material));
      for (const h of hidden) if (!mergedMats.has((h as THREE.Mesh).material as THREE.Material)) h.visible = true;
    });
    return () => {
      cancelAnimationFrame(raf);
      merged.forEach((m) => { g.remove(m); m.geometry.dispose(); });
      hidden.forEach((h) => (h.visible = true));
    };
  }, [enabled]);
  return <group ref={root}>{children}</group>;
}
