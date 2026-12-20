import { describe, it, expect } from 'vitest';
import hotel from './content/sectors/hotel';
import mina from './content/sectors/mina';
import construccion from './content/sectors/construccion';
import colegio from './content/sectors/colegio';
import transporte from './content/sectors/transporte';
import fabrica from './content/sectors/fabrica';
import clinica from './content/sectors/clinica';
import comercio from './content/sectors/comercio';
import { INSURANCE_BY_ID } from './content/insurance';
import { buildLayout, toWorld, roomAt, routeTo } from './layout';
import { scoreMission, scoreFinding, expectedPriorities, PASS_SCORE } from './scoring';
import { riskLevel } from './riskModel';
import { SECTOR_META } from './content/sectors';
import type { Finding, SectorDef } from './types';

const ALL: SectorDef[] = [hotel, mina, construccion, colegio, transporte, fabrica, clinica, comercio];

function perfect(sector: SectorDef): Record<string, Finding> {
  const out: Record<string, Finding> = {};
  for (const s of sector.spots) {
    out[s.id] = {
      spotId: s.id, identify: 'correct', p: s.expected.p, c: s.expected.c,
      controls: s.controls.filter((c) => c.good).map((c) => c.id),
      insurance: s.insurance.map((i) => i.id), corrections: 0,
    };
  }
  return out;
}

describe('contenido de los sectores', () => {
  it('hotel tiene al menos 10 peligros y mina cubre las 13 exposiciones', () => {
    expect(hotel.spots.filter((s) => s.hazard).length).toBeGreaterThanOrEqual(10);
    expect(mina.spots.filter((s) => s.hazard).length).toBeGreaterThanOrEqual(13);
  });
  for (const sector of ALL) {
    describe(sector.id, () => {
      const layout = buildLayout(sector);
      it('ids únicos, salas y seguros existentes', () => {
        const ids = sector.spots.map((s) => s.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const s of sector.spots) {
          expect(sector.rooms.some((r) => r.id === s.room), s.id).toBe(true);
          for (const i of s.insurance) expect(INSURANCE_BY_ID[i.id], `${s.id}:${i.id}`).toBeTruthy();
          if (s.hazard) {
            expect(s.controls.some((c) => c.good), s.id).toBe(true);
            expect(s.insurance.length, s.id).toBeGreaterThan(0);
          }
        }
        for (const d of sector.insuranceDistractors) expect(INSURANCE_BY_ID[d], d).toBeTruthy();
        expect(sector.npcs.filter((n) => n.manager).length).toBe(1);
        expect(sector.decision.options.filter((o) => o.good).length).toBe(1);
        expect(sector.spots.filter((s) => s.hazard).length).toBeGreaterThanOrEqual(sector.minRequired);
      });
      it('puntos de inspección y NPC dentro de su sala', () => {
        for (const s of [...sector.spots, ...sector.npcs]) {
          const [x, z] = toWorld(layout, s.room, s.x, s.z);
          expect(roomAt(layout, x, z)?.id, `${s.id} en ${s.room}`).toBe(s.room);
        }
      });
      it('una misión perfecta obtiene 100 y aprueba', () => {
        const pr = expectedPriorities(sector);
        const good = sector.decision.options.findIndex((o) => o.good);
        const b = scoreMission(sector, perfect(sector), good, pr);
        expect(b.total).toBe(100);
        expect(b.total).toBeGreaterThanOrEqual(PASS_SCORE);
      });
    });
  }
});

describe('evaluación', () => {
  it('las decisiones afectan el puntaje', () => {
    const f = perfect(hotel);
    const good = hotel.decision.options.findIndex((o) => o.good);
    const bad = hotel.decision.options.findIndex((o) => !o.good);
    const pr = expectedPriorities(hotel);
    const best = scoreMission(hotel, f, good, pr).total;
    expect(scoreMission(hotel, f, bad, pr).total).toBeLessThan(best);
    const worse = { ...f, h1: { ...f.h1, identify: 'none' as const, controls: [], insurance: [] } };
    expect(scoreMission(hotel, worse, good, pr).total).toBeLessThan(best);
    const corrected = { ...f, h2: { ...f.h2, corrections: 3 } };
    expect(scoreMission(hotel, corrected, good, pr).total).toBe(best - 3);
  });
  it('elegir “comprar un seguro en vez de prevenir” penaliza la prevención', () => {
    const s = hotel.spots[0];
    const base = perfect(hotel)[s.id];
    const withBad = { ...base, controls: [...base.controls.slice(0, 2), '_seguro_en_vez'] };
    expect(scoreFinding(s, withBad).prevention).toBeLessThan(scoreFinding(s, base).prevention);
  });
  it('sin hallazgos el puntaje es bajo', () => {
    expect(scoreMission(hotel, {}, undefined, []).total).toBeLessThan(10);
  });
  it('matriz de riesgo coherente', () => {
    expect(riskLevel(1, 1)).toBe('Bajo');
    expect(riskLevel(1, 3)).toBe('Medio');
    expect(riskLevel(2, 3)).toBe('Alto');
    expect(riskLevel(3, 3)).toBe('Crítico');
  });
  it('rutas por puntos pasan por las puertas', () => {
    const L = buildLayout(hotel);
    const target = toWorld(L, 'cocina', 0, 0);
    const r = routeTo(L, L.spawn, target, false);
    expect(r[r.length - 1]).toEqual(target);
    expect(r.length).toBeGreaterThan(1);
  });
  it('desbloqueos: todos los sectores son alcanzables desde el hotel', () => {
    const done = new Set<string>();
    let changed = true;
    while (changed) {
      changed = false;
      for (const m of SECTOR_META) if (!done.has(m.id) && m.unlockAfter.every((u) => done.has(u))) { done.add(m.id); changed = true; }
    }
    expect(done.size).toBe(SECTOR_META.length);
  });
});

it('no se aprueba sin protección, con un control peligroso o una mala decisión final', () => {
  const f = perfect(hotel);
  const good = hotel.decision.options.findIndex(o => o.good);
  const pr = expectedPriorities(hotel);
  const spot = hotel.spots.find(s => s.hazard && s.controls.some(c => !c.good))!;
  expect(scoreMission(hotel, f, hotel.decision.options.findIndex(o => !o.good), pr).total).toBeLessThan(PASS_SCORE);
  f[spot.id].controls.push(spot.controls.find(c => !c.good)!.id);
  expect(scoreMission(hotel, f, good, pr).total).toBeLessThan(PASS_SCORE);
  f[spot.id].controls.pop();
  for (const entry of Object.values(f)) entry.insurance = [];
  expect(scoreMission(hotel, f, good, pr).total).toBeLessThan(PASS_SCORE);
});
