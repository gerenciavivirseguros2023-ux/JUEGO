import { expect, it } from 'vitest';
import { ALL_CITIES } from './content/capitals';
import { stops, tourism, marketLocation } from './content/feria';
import { patterns } from './soundscape';

it('una feria y una especialidad principal distinta por cada capital', () => {
  expect(stops).toHaveLength(32);
  expect(stops.map((d) => d.city).sort()).toEqual(ALL_CITIES.map((c) => c.id).sort());
  expect(new Set(stops.map((d) => d.food)).size).toBe(32);
});
it('cada parada ofrece guía, indumentaria, música y dos sabores', () => {
  for (const d of stops) {
    expect(new URL(tourism[d.city]).protocol).toBe('https:');
    for (const key of ['place', 'custom', 'textile', 'sound', 'food', 'describe', 'other'] as const)
      expect(d[key].trim().length).toBeGreaterThan(2);
    const [speed, beat, notes] = patterns[d.music];
    expect(speed).toBeGreaterThan(0);
    expect(beat.length).toBeGreaterThan(0);
    expect(notes.length).toBeGreaterThan(0);
    expect(Object.values(marketLocation(d.city)).every(Number.isFinite)).toBe(true);
  }
});
