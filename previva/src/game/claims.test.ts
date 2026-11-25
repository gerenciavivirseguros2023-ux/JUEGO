import { describe, it, expect } from 'vitest';
import { settle, totals } from './claims';
import { accidentLosses } from './content/accident';
import { MISSION_CLAIMS } from './content/missionClaims';
import { CLIENT_CASES } from './content/advisory';
import { INSURANCE_BY_ID } from './content/insurance';

const base = { id: 'x', label: 'Daños', line: 'incendio', who: 'Empresa', amount: 100 };

describe('motor de siniestros', () => {
  it('póliza vencida o inexistente: no paga', () => {
    expect(settle(base, 'vencida').paid).toBe(0);
    expect(settle(base, 'sin').retained).toBe(100);
  });
  it('deducible por porcentaje con mínimo', () => {
    const s = settle({ ...base, deductible: { pct: 0.1, min: 20 } }, 'vigente');
    expect(s.paid).toBe(80);
  });
  it('infraseguro: regla proporcional', () => {
    const s = settle({ ...base, sumInsured: 500, realValue: 1000 }, 'vigente');
    expect(s.paid).toBe(50);
  });
  it('exclusión y garantía incumplida: no paga', () => {
    expect(settle({ ...base, exclusion: 'alcohol' }, 'vigente').paid).toBe(0);
    expect(settle({ ...base, guarantee: { text: 'extintores', met: false } }, 'vigente').paid).toBe(0);
    expect(settle({ ...base, guarantee: { text: 'extintores', met: true } }, 'vigente').paid).toBe(100);
  });
});

describe('siniestro vial', () => {
  it('con todo al día la aseguradora paga y sin seguros el responsable asume todo', () => {
    const ok = totals(accidentLosses({ soat: 'vigente', autos: 'vigente', alcohol: false }).map(({ item, status }) => settle(item, status)));
    const none = accidentLosses({ soat: 'sin', autos: 'sin', alcohol: false }).map(({ item, status }) => settle(item, status));
    expect(ok.paid).toBeGreaterThan(ok.retained);
    expect(none.filter((s) => s.item.line === 'soat').every((s) => !s.covered && /ADRES/.test(s.payer))).toBe(true);
  });
  it('el alcohol excluye el seguro de autos pero no el SOAT', () => {
    const l = accidentLosses({ soat: 'vigente', autos: 'vigente', alcohol: true }).map(({ item, status }) => settle(item, status));
    expect(l.filter((s) => s.item.line === 'autos').every((s) => !s.covered)).toBe(true);
    expect(l.filter((s) => s.item.line === 'soat').every((s) => s.covered)).toBe(true);
  });
});

describe('contenido de siniestros y asesoría', () => {
  it('ramos válidos', () => {
    for (const c of Object.values(MISSION_CLAIMS)) for (const l of c.losses) expect(INSURANCE_BY_ID[l.line], l.line).toBeTruthy();
    for (const c of CLIENT_CASES) for (const o of c.options) expect(INSURANCE_BY_ID[o], o).toBeTruthy();
  });
});
