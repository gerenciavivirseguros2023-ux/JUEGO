import { useEffect, useState, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isLowShading } from './textures';
import type { Placement } from './cityKit';

type Parts = Record<'Face' | 'Teak' | 'Frame' | 'Alloy', THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>>;
let ready: Parts | null = null;
let loading: Promise<Parts | null> | null = null;
export function useDetails(enabled = true) {
  const active = enabled && !isLowShading();
  const [parts, set] = useState(ready);
  useEffect(() => {
    if (!active || parts) return;
    let alive = true;
    loading ??= new GLTFLoader().loadAsync('models/previva-detail.glb').then(({ scene }) => {
      const kit = {} as Parts;
      for (const name of ['Face', 'Teak', 'Frame', 'Alloy'] as const) {
        const mesh = scene.getObjectByName(name) as Parts[typeof name];
        if (!mesh?.isMesh) throw new Error(name);
        kit[name] = mesh;
      }
      ready = kit;
      return kit;
    }).catch(error => {
      console.warn('Previva usa las geometrías de respaldo', error);
      return null;
    });
    void loading.then(result => { if (alive) set(result); });
    return () => { alive = false; };
  }, [active, parts]);
  return active ? parts : null;
}

function Instances({ part, items }: { part: Parts['Teak']; items: Placement[] }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    items.forEach(({ x, y, z, rot }, i) => {
      matrix.makeRotationY(rot ?? 0).setPosition(x, y ?? 0.1, z);
      ref.current.setMatrixAt(i, matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [items]);
  return <instancedMesh dispose={null} ref={ref} args={[part.geometry, part.material, items.length]} receiveShadow castShadow />;
}
export function Benches({ items, children }: { items: Placement[]; children: React.ReactNode }) {
  const kit = useDetails();
  return kit ? <>
    <Instances part={kit.Teak} items={items} />
    <Instances part={kit.Frame} items={items} />
  </> : <>{children}</>;
}
