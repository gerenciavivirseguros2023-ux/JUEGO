import { describe, it, expect } from 'vitest';
import { STREET_MISSIONS } from './content/street';
import { INSURANCE_BY_ID } from './content/insurance';
import { scoreMission, expectedPriorities } from './scoring';
import type { Finding } from './types';

describe('misiones urbanas', () => {
  for (const def of STREET_MISSIONS) {
    it(`${def.id}: contenido válido y misión perfecta = 100`, () => {
      const f: Record<string, Finding> = {};
      for (const s of def.spots) {
        for (const i of s.insurance) expect(INSURANCE_BY_ID[i.id], i.id).toBeTruthy();
        f[s.id] = { spotId: s.id, identify: 'correct', p: s.expected.p, c: s.expected.c, controls: s.controls.filter((c) => c.good).map((c) => c.id), insurance: s.insurance.map((i) => i.id), corrections: 0 };
      }
      expect(def.spots.filter((s) => s.hazard).length).toBeGreaterThanOrEqual(def.minRequired);
      expect(def.npcs.filter((n) => n.manager).length).toBe(1);
      const b = scoreMission(def, f, def.decision.options.findIndex((o) => o.good), expectedPriorities(def));
      expect(b.total).toBe(100);
    });
  }
});
