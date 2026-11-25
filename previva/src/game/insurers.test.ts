import { describe, it, expect } from 'vitest';
import { INSURERS } from './content/insurers';
import { INSURANCE_BY_ID } from './content/insurance';

describe('aseguradoras ficticias', () => {
  it('portafolios con ramos válidos de la biblioteca genérica', () => {
    for (const i of INSURERS) for (const l of i.lines) expect(INSURANCE_BY_ID[l], `${i.id}:${l}`).toBeTruthy();
  });
  it('coherencia SOAT/autos con el portafolio', () => {
    for (const i of INSURERS) {
      expect(i.lines.includes('soat')).toBe(i.soat);
      expect(i.lines.includes('autos')).toBe(i.autos);
    }
    expect(INSURERS.filter((i) => i.soat).length).toBeGreaterThanOrEqual(2);
  });
  it('nombres ficticios (sin marcas reales del mercado)', () => {
    const real = /sura|estado|positiva|bol[ií]var|mapfre|allianz|axa|liberty|previsora|equidad|solidaria|mundial|colpatria|hdi|sbs|chubb|zurich|qbe|alfa|colmena|metlife|cardif|berkley|generali|aig|c[oó]ndor/i;
    for (const i of INSURERS) expect(real.test(i.name), i.name).toBe(false);
  });
});
