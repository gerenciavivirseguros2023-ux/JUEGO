import { expect, test } from 'vitest';
import { Object3D } from 'three';
import { etapas, type Movimiento } from './rutinas';
import { demostrar } from '../scene/rutinaPose';
import { gestoBreve, dedo } from '../scene/ritmo';
import { avance, subtitulo } from './compas';

const keys = [
  'hips',
  'spine',
  'neck',
  'head',
  ...['thigh', 'knee', 'ankle', 'shoulder', 'elbow', 'wrist'].flatMap((k) => [k + 'L', k + 'R']),
];
const j = Object.fromEntries(keys.map((k) => [k, new Object3D()]));
function pose(id: Movimiento, t: number, silla = false) {
  demostrar(j, { id, silla }, t, 0.92);
  return j;
}
test('el reloj sigue la voz, espera en una interrupción y sigue tras la última frase', () => {
  expect(avance(71, 0.04, 60, 11)).toBe(71);
  expect(avance(71, 0.04, 60, 12.3)).toBeCloseTo(72.3);
  expect(avance(71, 0.04, 60, null)).toBeCloseTo(71.04);
  expect(avance(39.9, 0.04, 20, 20.1)).toBe(40);
});
test('cada postura y su texto coinciden con el lado anunciado', () => {
  const e = etapas.find((e) => e.id === 'cuello')!;
  expect(pose('cuello', 20).neck.rotation.z).toBeGreaterThan(0);
  expect(subtitulo(e, false, 20)).toContain('derecho');
  expect(pose('cuello', 32.5).neck.rotation.z).toBeCloseTo(0);
  expect(subtitulo(e, false, 32)).toContain('centro');
  expect(pose('cuello', 40).neck.rotation.z).toBeLessThan(0);
  expect(subtitulo(e, false, 40)).toContain('izquierdo');
  expect(pose('cuello', 40, true).neck.rotation.z).toBe(0);
  expect(pose('cuello', 55).neck.rotation.z).toBeCloseTo(0);
});
test('respiración, coordinación y agarre empiezan en sus tiempos', () => {
  expect(pose('aire', 14).spine.scale.z).toBeGreaterThan(1.06);
  expect(pose('aire', 20).spine.scale.z).toBe(1);
  expect(pose('alerta', 12).spine.rotation.y).toBeCloseTo(0);
  expect(Math.abs(pose('alerta', 21.7).spine.rotation.y)).toBeGreaterThan(0.2);
  const hand = { id: 'agarre', silla: false } as const;
  expect(dedo(hand, 12, 0, true)).toBe(0);
  expect(dedo(hand, 22, 0, true)).toBeGreaterThan(0.9);
  expect(dedo(hand, 22, 3, true)).toBe(0);
});
test('rutina breve prepara, eleva y baja sin adelantar la repetición', () => {
  const x = (t: number) => {
    pose('inicio', 0);
    gestoBreve(j, t);
    return j.shoulderL.rotation.x;
  };
  expect(x(2)).toBeCloseTo(0);
  expect(x(7)).toBeLessThan(-1);
  expect(x(11)).toBeCloseTo(0);
});
test('sin deformaciones acumuladas al repetir los pasos en ambas modalidades', () => {
  for (const { id } of etapas)
    for (const silla of [false, true])
      for (const t of [0, 4, 16, 31, 39, 51, 59.9]) {
        const snap = () =>
          Object.values(pose(id, t, silla)).flatMap((o) => [...o.position, ...o.quaternion, ...o.scale]);
        const a = snap();
        expect(a.every(Number.isFinite)).toBe(true);
        pose('apertura', 12);
        expect(snap()).toEqual(a);
      }
});
