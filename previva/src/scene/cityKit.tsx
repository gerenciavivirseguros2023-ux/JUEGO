// Kit urbano KayKit City Builder Bits (CC0, Kay Lousberg) empaquetado en public/models/city-kit.glb.
// Se descarga solo al entrar a la ciudad y se reutiliza mediante instancias (InstancedMesh).
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface KitPart { geometry: THREE.BufferGeometry; material: THREE.Material }
export interface CityKit { parts: Record<string, KitPart[]>; root: THREE.Object3D; bounds: Record<string, THREE.Box3> }

let promise: Promise<CityKit> | null = null;
export function loadCityKit(): Promise<CityKit> {
  if (!promise) {
    // GLB en Firebase/servidor; glTF JSON incrustado como alternativa para hospedajes que no sirven .glb
    const loader = new GLTFLoader();
    promise = loader.loadAsync('models/city-kit.glb').catch(() => loader.loadAsync('models/city-kit.json')).then((gltf) => {
      const root = gltf.scene;
      root.updateMatrixWorld(true);
      const parts: Record<string, KitPart[]> = {};
      const bounds: Record<string, THREE.Box3> = {};
      for (const node of root.children) {
        const list: KitPart[] = [];
        const inv = new THREE.Matrix4().copy(node.matrixWorld).invert();
        node.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          const g = m.geometry.clone();
          g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
          const mat = (m.material as THREE.MeshStandardMaterial).clone();
          if (mat.map) { mat.map.anisotropy = 8; mat.map.colorSpace = THREE.SRGBColorSpace; }
          // Respetar los factores PBR y las texturas definidos por el artista.
          if (mat.normalMap) mat.normalMap.anisotropy = 4;
          list.push({ geometry: g, material: mat });
          m.castShadow = true;
          m.receiveShadow = true;
        });
        parts[node.name] = list;
        bounds[node.name] = new THREE.Box3().setFromObject(node).applyMatrix4(inv);
      }
      return { parts, root, bounds };
    });
  }
  return promise;
}

export function useCityKit(): CityKit | null {
  const [kit, setKit] = useState<CityKit | null>(null);
  useEffect(() => {
    let alive = true;
    loadCityKit().then((k) => alive && setKit(k)).catch(() => alive && setKit(null));
    return () => { alive = false; };
  }, []);
  return kit;
}

export interface Placement { x: number; z: number; rot?: number; s?: number; y?: number }

/** Dibuja muchas copias de un modelo del kit con una llamada de dibujo por submalla. */
export function KitInstances({ kit, name, items, shadow = true }: { kit: CityKit; name: string; items: Placement[]; shadow?: boolean }) {
  const parts = kit.parts[name] ?? [];
  return <>{parts.map((p, i) => <PartInstances key={i} part={p} items={items} shadow={shadow} />)}</>;
}

function PartInstances({ part, items, shadow }: { part: KitPart; items: Placement[]; shadow: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    items.forEach((it, i) => {
      const sc = it.s ?? 1;
      m.compose(v.set(it.x, it.y ?? 0, it.z), q.setFromEuler(e.set(0, it.rot ?? 0, 0)), s.set(sc, sc, sc));
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={ref} args={[part.geometry, part.material, items.length]} castShadow={shadow} receiveShadow frustumCulled />;
}

/** Copia independiente (por ejemplo, autos con ruedas que giran). */
export function useKitClone(kit: CityKit | null, name: string) {
  return useMemo(() => {
    if (!kit) return null;
    const src = kit.root.children.find((c) => c.name === name);
    if (!src) return null;
    const c = src.clone(true);
    c.position.set(0, 0, 0);
    c.rotation.set(0, 0, 0);
    c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    return c;
  }, [kit, name]);
}
