import { describe, it, expect } from 'vitest';
import { highwayData, highwaySpawn } from './highway';
import { signalState, wrongWay, cityLimit, onSidewalk, INTERSECTIONS, CITY_EXIT, CITY_RETURN } from './driving';

describe('escuela de conducción', () => {
  it('trazado de carretera con tramos rectos y curvas', () => {
    const H = highwayData();
    const n = H.pts.length;
    const curvy = H.noPass.filter(Boolean).length / n;
    console.log('muestras', n, 'curvas', curvy.toFixed(2), 'límites', [...new Set(H.limit)].join(','));
    expect(n).toBeGreaterThan(300);
    expect(curvy).toBeGreaterThan(0.15);
    expect(curvy).toBeLessThan(0.75);
    expect(H.limit[H.retenIdx - 10]).toBe(30);
    const s = highwaySpawn();
    expect(Number.isFinite(s.x + s.z + s.yaw)).toBe(true);
  });
  it('semáforos alternan ejes (nunca verde en ambos)', () => {
    for (let t = 0; t < 40; t += 0.5) expect(signalState('x', t) === 'verde' && signalState('z', t) === 'verde').toBe(false);
  });
  it('circulación por la derecha', () => {
    expect(wrongWay(10, 32.5, 1, 0)).toBe(false); // hacia el este por el carril sur
    expect(wrongWay(10, 27.5, 1, 0)).toBe(true);
    expect(wrongWay(27.6, 50, 0, 1)).toBe(false); // hacia el sur por el carril oeste
    expect(wrongWay(32.4, 50, 0, 1)).toBe(true);
    expect(wrongWay(CITY_EXIT[0], CITY_EXIT[1], 0, 1)).toBe(false);
    expect(wrongWay(CITY_RETURN.x, CITY_RETURN.z, 0, -1)).toBe(false);
  });
  it('límites y zonas', () => {
    expect(cityLimit(0, 30)).toBe(50);
    expect(cityLimit(-30, 0)).toBe(30);
    expect(onSidewalk(20, 33.6)).toBe(false);
    expect(onSidewalk(20, 37)).toBe(true);
    expect(INTERSECTIONS.filter((i) => i.kind === 'semaforo').length).toBe(4);
  });
});
