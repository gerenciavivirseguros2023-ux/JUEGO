import { describe, it, expect } from 'vitest';
import { CAPITALS, ALL_CITIES, CAPITAL_BY_ID } from './content/capitals';

describe('Capitales de Colombia', () => {
  it('están las 32 capitales (Bogotá y las de los 32 departamentos, con Bogotá también capital de Cundinamarca)', () => {
    expect(ALL_CITIES).toHaveLength(32);
    expect(new Set(ALL_CITIES.map((c) => c.id)).size).toBe(32);
    expect(new Set(ALL_CITIES.map((c) => c.dept)).size).toBe(32);
  });
  it('cada capital tiene sitios emblemáticos, tres personajes con lecciones y comercio', () => {
    for (const c of CAPITALS) {
      expect(c.landmarks.length, c.id).toBeGreaterThanOrEqual(3);
      expect(c.npcs.map((n) => n.stop).sort(), c.id).toEqual(['guia', 'hogar', 'trabajo']);
      for (const n of c.npcs) expect(n.lines.length, `${c.id}:${n.stop}`).toBeGreaterThanOrEqual(3);
      expect(c.shops.length, c.id).toBeGreaterThanOrEqual(4);
    }
  });
  it('las coordenadas están dentro de Colombia', () => {
    for (const c of ALL_CITIES) {
      expect(c.lat).toBeGreaterThan(-4.5); expect(c.lat).toBeLessThan(13);
      expect(c.lon).toBeGreaterThan(-82); expect(c.lon).toBeLessThan(-66.8);
    }
  });
  it('las ciudades con sitios sobre el río o el mar tienen ese entorno', () => {
    for (const c of CAPITALS) {
      if (c.landmarks.some((l) => l.slot === 'river')) expect(c.env.river, c.id).toBeTruthy();
      if (c.landmarks.some((l) => l.slot === 'sea')) expect(c.env.sea, c.id).toBeTruthy();
    }
    expect(CAPITAL_BY_ID.pasto.env.volcano?.name).toBe('Volcán Galeras');
  });
  it('no se mencionan marcas reales de aseguradoras', () => {
    const txt = JSON.stringify(CAPITALS).toLowerCase();
    for (const w of ['sura', 'positiva', 'seguros bolívar', 'allianz', 'mapfre', 'axa colpatria', 'liberty', 'colmena']) expect(new RegExp(`(^|[^a-záéíóúñ])${w}([^a-záéíóúñ]|$)`).test(txt), w).toBe(false);
  });
});
