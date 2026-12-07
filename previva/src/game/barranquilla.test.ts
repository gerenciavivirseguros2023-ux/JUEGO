import { describe, it, expect } from 'vitest';
import { BAQ_STOPS, BAQ_STOP_IDS, BAQ_NPCS, ARL_CASE, ARL_SCENARIOS, arlCosts, BAQ, BAQ_INSURERS } from './content/barranquilla';
import { INSURER_BY_ID } from './content/insurers';

describe('Barranquilla', () => {
  it('las paradas de la ruta son únicas y quedan dentro del escenario', () => {
    expect(new Set(BAQ_STOP_IDS).size).toBe(BAQ_STOPS.length);
    for (const s of BAQ_STOPS) {
      expect(s.spot.x).toBeGreaterThan(BAQ.bounds.x0);
      expect(s.spot.x).toBeLessThan(BAQ.bounds.x1);
      expect(s.spot.z).toBeGreaterThan(BAQ.bounds.z0);
      expect(s.spot.z).toBeLessThan(BAQ.bounds.z1);
    }
  });
  it('cada parada con personaje apunta a una parada existente', () => {
    for (const n of BAQ_NPCS) if (n.stop) expect(BAQ_STOP_IDS).toContain(n.stop);
  });
  it('cada pregunta del caso ARL tiene exactamente una respuesta correcta', () => {
    for (const q of ARL_CASE) expect(q.options.filter((o) => o.ok)).toHaveLength(1);
    expect(ARL_SCENARIOS.map((s) => s.id)).toEqual(['aldia', 'mora', 'sin']);
  });
  it('el subsidio por incapacidad es el 100 % del salario diario por los días de incapacidad', () => {
    const c = arlCosts();
    const sub = c.items.find((i) => /Subsidio/.test(i.label))!;
    expect(sub.value).toBe(Math.round((1_900_000 / 30) * 20));
    expect(c.total).toBe(c.items.reduce((a, b) => a + b.value, 0));
  });
  it('las aseguradoras de Barranquilla son las ficticias del juego', () => {
    for (const id of BAQ_INSURERS) expect(INSURER_BY_ID[id]).toBeTruthy();
  });
});
