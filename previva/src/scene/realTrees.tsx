// Árboles realistas generados con ez-tree (MIT): tronco y ramas con corteza fotográfica y follaje
// con hojas recortadas que se mueven con el viento. Se generan pocas variantes y se instancian.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Tree } from '../vendor/ez-tree/index.js';

export interface TreeVariant { branches: THREE.BufferGeometry; leaves: THREE.BufferGeometry; branchMat: THREE.Material; leafMat: THREE.Material; tree: Tree; height: number }

const cache = new Map<string, TreeVariant>();
export function treeVariant(preset: string, seed: number): TreeVariant {
  const key = preset + seed;
  const hit = cache.get(key);
  if (hit) return hit;
  const t = new Tree();
  t.loadPreset(preset);
  t.options.seed = seed;
  // follaje más denso, más grande y de un verde más vivo (clima templado de la sabana)
  const lv = t.options.leaves as { count: number; size: number; tint: number };
  lv.count = Math.round(lv.count * 1.5) || 2;
  lv.size *= 1.25;
  lv.tint = 0xcfe8a0;
  t.generate();
  t.branchesMesh.geometry.computeBoundingBox();
  t.leavesMesh.geometry.computeBoundingBox();
  const bb = t.branchesMesh.geometry.boundingBox!.clone().union(t.leavesMesh.geometry.boundingBox!);
  const v: TreeVariant = { branches: t.branchesMesh.geometry, leaves: t.leavesMesh.geometry, branchMat: t.branchesMesh.material as THREE.Material, leafMat: t.leavesMesh.material as THREE.Material, tree: t, height: bb.max.y - bb.min.y };
  cache.set(key, v);
  return v;
}

export const TREE_KINDS: [string, number][] = [['Oak Small', 11], ['Ash Small', 4], ['Oak Small', 27]];

/** Instancias de árboles realistas en las posiciones dadas (altura objetivo en metros). */
export function RealTrees({ positions, height = 7.5, y = 0 }: { positions: [number, number][]; height?: number; y?: number }) {
  const variants = useMemo(() => TREE_KINDS.map(([p, s]) => treeVariant(p, s)), []);
  const groups = useMemo(() => variants.map((_, k) => positions.filter((_, i) => i % variants.length === k)), [positions, variants]);
  return <>{variants.map((v, k) => <VariantInstances key={k} v={v} items={groups[k]} height={height} y={y} seed={k} />)}</>;
}

function VariantInstances({ v, items, height, y, seed }: { v: TreeVariant; items: [number, number][]; height: number; y: number; seed: number }) {
  const b = useRef<THREE.InstancedMesh>(null!);
  const l = useRef<THREE.InstancedMesh>(null!);
  useEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    items.forEach(([x, z], i) => {
      const s = (height / v.height) * (0.85 + (((i * 37 + seed * 11) % 10) / 30));
      m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, i * 1.7 + seed, 0)), new THREE.Vector3(s, s, s));
      b.current.setMatrixAt(i, m); l.current.setMatrixAt(i, m);
    });
    [b.current, l.current].forEach((r) => { r.instanceMatrix.needsUpdate = true; r.computeBoundingSphere(); });
  }, [items, height, y, v, seed]);
  useFrame((st) => { v.tree.update(st.clock.elapsedTime); });
  if (!items.length) return null;
  return (
    <group userData={{ noBatch: true }}>
      <instancedMesh ref={b} args={[v.branches, v.branchMat, items.length]} castShadow receiveShadow />
      <instancedMesh ref={l} args={[v.leaves, v.leafMat, items.length]} castShadow receiveShadow />
    </group>
  );
}
