// Lógica de evaluación PURA y desacoplada de la interfaz (permite integrar SCORM 1.2 u otro LMS después).
import type { Finding, ScoreBreakdown, SectorDef, SpotDef } from './types';
import { LEVEL_ORDER, riskLevel, riskValue } from './riskModel';

export const PASS_SCORE = 80;

export interface FindingScore {
  identify: number;
  valuation: number;
  prevention: number;
  protection: number;
}

function setScore(selected: string[], good: string[]): number {
  if (good.length === 0) return selected.length === 0 ? 1 : 0;
  const hits = selected.filter((s) => good.includes(s)).length;
  const wrong = selected.filter((s) => !good.includes(s)).length;
  return Math.max(0, Math.min(1, hits / good.length - 0.5 * wrong));
}

export function scoreFinding(spot: SpotDef, f: Finding): FindingScore {
  const identify = f.identify === 'correct' ? 1 : 0;
  if (!spot.hazard) return { identify, valuation: 0, prevention: 0, protection: 0 };
  const exp = LEVEL_ORDER.indexOf(riskLevel(spot.expected.p, spot.expected.c));
  const got = LEVEL_ORDER.indexOf(riskLevel(f.p, f.c));
  const d = Math.abs(exp - got);
  const valuation = d === 0 ? 1 : d === 1 ? 0.5 : 0;
  const prevention = setScore(
    f.controls,
    spot.controls.filter((c) => c.good).map((c) => c.id),
  );
  const protection = setScore(
    f.insurance,
    spot.insurance.map((i) => i.id),
  );
  return { identify, valuation, prevention, protection };
}

/** Los tres hallazgos de mayor nivel esperado (desempate por consecuencia). */
export function expectedPriorities(sector: SectorDef, n = 3): string[] {
  return sector.spots
    .filter((s) => s.hazard)
    .slice()
    .sort((a, b) => {
      const dv = riskValue(b.expected.p, b.expected.c) - riskValue(a.expected.p, a.expected.c);
      return dv !== 0 ? dv : b.expected.c - a.expected.c;
    })
    .slice(0, n)
    .map((s) => s.id);
}

/** Puntaje de prioridades: un hallazgo elegido cuenta si su nivel es >= al del 3.º esperado. */
export function priorityScore(sector: SectorDef, chosen: string[]): number {
  const exp = expectedPriorities(sector);
  const threshold = Math.min(
    ...exp.map((id) => {
      const s = sector.spots.find((x) => x.id === id)!;
      return riskValue(s.expected.p, s.expected.c);
    }),
  );
  const ok = chosen.filter((id) => {
    const s = sector.spots.find((x) => x.id === id);
    return s && s.hazard && riskValue(s.expected.p, s.expected.c) >= threshold;
  }).length;
  return Math.min(1, ok / exp.length);
}

export function scoreMission(
  sector: SectorDef,
  findings: Record<string, Finding>,
  decision: number | undefined,
  priorities: string[],
): ScoreBreakdown {
  const hazards = sector.spots.filter((s) => s.hazard);
  const distractors = sector.spots.filter((s) => !s.hazard);
  let idH = 0,
    val = 0,
    prev = 0,
    prot = 0,
    idD = 0,
    corrections = 0;
  for (const s of hazards) {
    const f = findings[s.id];
    if (!f) continue;
    const sc = scoreFinding(s, f);
    idH += sc.identify;
    val += sc.valuation;
    prev += sc.prevention;
    prot += sc.protection;
    corrections += f.corrections;
  }
  for (const s of distractors) {
    const f = findings[s.id];
    if (!f) continue;
    idD += f.identify === 'correct' ? 1 : 0;
    corrections += f.corrections;
  }
  const nH = Math.max(1, hazards.length);
  const identificacion = 20 * (idH / nH) + (distractors.length ? 5 * (idD / distractors.length) : 5);
  const valoracion = 20 * (val / nH);
  const prevencion = 25 * (prev / nH);
  const proteccion = 15 * (prot / nH);
  const decisionOk = decision !== undefined && sector.decision.options[decision]?.good ? 1 : 0;
  const informe = 8 * priorityScore(sector, priorities) + 7 * decisionOk;
  const penalizacion = Math.min(10, corrections);
  const raw = identificacion + valoracion + prevencion + proteccion + informe - penalizacion;
  const r1 = (x: number) => Math.round(x * 10) / 10;
  return {
    identificacion: r1(identificacion),
    valoracion: r1(valoracion),
    prevencion: r1(prevencion),
    proteccion: r1(proteccion),
    informe: r1(informe),
    penalizacion,
    total: Math.max(0, Math.min(100, Math.round(raw))),
  };
}

export function xpForMission(score: number, hazardsFound: number): number {
  return Math.round(score * 2 + hazardsFound * 10);
}

export const XP_PER_LEVEL = 300;
export function levelFromXp(xp: number) {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  return { level, into: xp % XP_PER_LEVEL, next: XP_PER_LEVEL };
}
