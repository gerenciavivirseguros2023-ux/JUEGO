import { expect, it } from 'vitest';
import { etapas, guia, perfiles, programa, registro, soportes } from './rutinas';

it('mantiene cuatro sesiones de nueve minutos y veinte ejercicios adaptables', () => {
  const ids = new Set<string>();
  expect(perfiles).toHaveLength(4);
  perfiles.forEach((_, i) => {
    const steps = programa(i);
    expect(steps).toHaveLength(9);
    expect(steps.slice(-3).map((e) => e.id)).toEqual(['cruce', 'aire', 'cierre']);
    for (const e of steps.slice(1, 6)) {
      ids.add(e.id);
      expect(e.silla.length).toBeGreaterThan(15);
      expect(e.voz.length).toBeGreaterThan(15);
    }
  });
  expect(ids.size).toBe(20);
});
it('cada instrucción principal y en silla tiene locución', () => {
  const clips = import.meta.glob('../art/pausas/guia/*.mp3');
  for (const e of etapas) {
    expect(clips['../art/pausas/guia/' + e.id + '.mp3']).toBeDefined();
    if (e.silla) expect(clips['../art/pausas/guia/' + e.id + '-s.mp3']).toBeDefined();
  }
});
it('marca ambos lados, descanso visual y seis ciclos de respiración', () => {
  const p = programa(0);
  const minute = (i: number) => Array.from({ length: 60 }, (_, t) => guia(p[i], false, t));
  expect(minute(1).filter((v) => v.includes('derecho'))).toHaveLength(15);
  expect(minute(1).filter((v) => v.includes('izquierdo'))).toHaveLength(15);
  expect(minute(5).filter((v) => v.includes('Mira'))).toHaveLength(40);
  expect(minute(7).filter((v) => v.includes('Inhala'))).toHaveLength(24);
  expect(minute(7).filter((v) => v.includes('Exhala'))).toHaveLength(36);
});
it('deja los soportes pendientes hasta verificación individual', () => {
  const csv = registro(3, new Date(0), new Date(540000), [true], true);
  expect(csv.match(/Pendiente/g)).toHaveLength(soportes.length - 1);
  expect(csv).toContain('En silla');
  expect(csv).toContain('Conducción');
  expect(csv).not.toContain('embarazo');
});
