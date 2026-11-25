// Tipos mínimos de ez-tree (MIT, © 2024 Daniel Greenheck) usados por PREVIVA.
import * as THREE from 'three';
export class Tree extends THREE.Group {
  options: { seed: number; [k: string]: unknown };
  branchesMesh: THREE.Mesh;
  leavesMesh: THREE.Mesh;
  loadPreset(name: string): void;
  generate(): void;
  update(elapsedTime: number): void;
}
export const TreePreset: Record<string, unknown>;
