import { expect, it } from 'vitest';
import { jobs, workshops, childhood, lessons, budget, simulate, nameOf, plans } from './campus';
import { SECTOR_META } from './content/sectors';
import { Scorm12Adapter } from './lms/lmsAdapter';

it('todos los casos y amparos tienen opciones válidas', () => {
  expect([jobs.length, workshops.length, childhood.length + 1]).toEqual([15, 10, 10]);
  expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
  for (const l of lessons) {
    expect(nameOf(l.line)).not.toBe(nameOf(l.wrong));
    expect(l.evidence).toBeTruthy();
  }
  for (const p of plans) expect(nameOf(p.line)).toBeTruthy();
});
it('compara el mismo incendio con y sin vigencia y dependencia de incendios', () => {
  const all = [0, 1, 2, 3, 4, 5];
  expect(budget(all)).toBe(8000000);
  expect(simulate(all, 0, true).paid).toBe(0);
  expect(simulate([2], 0, false).paid).toBe(0);
  const r = simulate(all, 0, false);
  expect(r.paid).toBeGreaterThan(0);
  expect(r.paid + r.retained).toBe(81000000);
});
it('Moodle recupera el progreso y exige aprobar los ocho sectores', () => {
  const data: Record<string, string> = {};
  const api = {
    LMSInitialize: () => 'true',
    LMSFinish: () => 'true',
    LMSCommit: () => 'true',
    LMSGetValue: (k: string) => data[k] ?? '',
    LMSSetValue: (k: string, v: string) => {
      data[k] = v;
      return 'true';
    },
  };
  const a = new Scorm12Adapter(api);
  a.init();
  for (const m of SECTOR_META.slice(1)) a.reportMission(m.id, 100, true);
  a.reportMission('hotel', 98, false);
  expect(data['cmi.core.lesson_status']).toBe('incomplete');
  const b = new Scorm12Adapter(api);
  b.init();
  expect(b.bestScore('hotel')).toBe(79);
  b.reportMission('hotel', 100, true);
  expect(data['cmi.core.lesson_status']).toBe('passed');
  expect(data['cmi.core.score.raw']).toBe('100');
});
