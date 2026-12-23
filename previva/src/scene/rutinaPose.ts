import type { Object3D } from 'three';
import { sentado, type Movimiento } from '../game/rutinas';
import { ajuste } from './ritmo';

export interface Demostracion {
  id: Movimiento;
  silla: boolean;
}

// Reconstruir la postura desde cero permite repetir o buscar cualquier instante.
export function demostrar(j: Record<string, Object3D>, demo: Demostracion, t: number, alto: number) {
  const seat = sentado(demo.id, demo.silla);
  j.hips.position.set(0, alto - (seat ? 0.41 : 0), 0);
  j.hips.rotation.set(0, 0, 0);
  j.spine.rotation.set(0, 0, 0);
  j.spine.scale.set(1, 1, 1);
  j.neck.rotation.set(0, 0, 0);
  j.head.rotation.set(0, 0, 0);
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1;
    const arm = j['shoulder' + side];
    arm.position.y = arm.userData.baseY ??= arm.position.y;
    arm.rotation.set(seat ? -0.25 : 0, 0, s * 0.16, 'XYZ');
    j['elbow' + side].rotation.set(seat ? -1.05 : -0.18, 0, 0, 'XYZ');
    j['wrist' + side].rotation.x = j['wrist' + side].rotation.z = 0;
    j['thigh' + side].rotation.set(seat ? -1.57 : 0, 0, 0.05 * s);
    j['knee' + side].rotation.set(seat ? 1.57 : 0, 0, 0);
    j['ankle' + side].rotation.set(0, 0, 0);
  }
  ajuste(j, demo, t);
}
