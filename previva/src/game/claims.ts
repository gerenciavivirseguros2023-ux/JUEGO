// Motor de liquidación de siniestros (simulación educativa). Valores ilustrativos en pesos colombianos:
// no son tarifas, topes ni condiciones reales de ninguna aseguradora.
export type PolicyStatus = 'vigente' | 'vencida' | 'sin';

export interface LossItem {
  id: string;
  label: string;
  /** ramo de la biblioteca genérica que respondería */
  line: string;
  /** quién sufre la pérdida */
  who: string;
  amount: number;
  /** valor asegurado (si es menor que el valor real hay infraseguro) */
  sumInsured?: number;
  realValue?: number;
  deductible?: { pct: number; min: number };
  /** exclusión que aplica en el escenario (si existe, no hay cobertura) */
  exclusion?: string;
  /** garantía de la póliza y si se cumplió */
  guarantee?: { text: string; met: boolean };
  /** quién paga si no hay póliza o está vencida */
  uninsuredPayer?: string;
  /** monto adicional que se cobra al responsable si no hay seguro (por ejemplo, el recobro de la ADRES) */
  note?: string;
}

export interface Settlement {
  item: LossItem;
  status: PolicyStatus;
  covered: boolean;
  paid: number;
  retained: number;
  reasons: string[];
  payer: string;
}

export const cop = (n: number) => '$' + Math.round(n).toLocaleString('es-CO');

/** Liquida un ítem de pérdida según el estado de la póliza y sus condiciones. */
export function settle(item: LossItem, status: PolicyStatus): Settlement {
  const base: Settlement = { item, status, covered: false, paid: 0, retained: item.amount, reasons: [], payer: item.uninsuredPayer ?? 'El responsable, con su propio patrimonio' };
  if (status === 'sin') { base.reasons.push('No existe póliza para este riesgo.'); return base; }
  if (status === 'vencida') { base.reasons.push('La póliza estaba vencida el día del siniestro: no había contrato vigente y no hay cobertura.'); return base; }
  if (item.exclusion) { base.reasons.push(`Exclusión: ${item.exclusion}`); base.payer = 'El asegurado (la póliza excluye este evento)'; return base; }
  if (item.guarantee && !item.guarantee.met) { base.reasons.push(`Garantía incumplida: ${item.guarantee.text}`); base.payer = 'El asegurado (incumplió una garantía de la póliza)'; return base; }
  let indemn = item.amount;
  if (item.realValue && item.sumInsured && item.sumInsured < item.realValue) {
    const prop = item.sumInsured / item.realValue;
    indemn = item.amount * prop;
    base.reasons.push(`Infraseguro: se aseguró ${cop(item.sumInsured)} de un valor real de ${cop(item.realValue)}; la indemnización se reduce en la misma proporción (${Math.round(prop * 100)} %).`);
  }
  if (item.deductible) {
    const ded = Math.min(indemn, Math.max(item.deductible.pct * item.amount, item.deductible.min));
    indemn -= ded;
    base.reasons.push(`Deducible: ${Math.round(item.deductible.pct * 100)} % de la pérdida, mínimo ${cop(item.deductible.min)} (${cop(ded)}).`);
  }
  if (item.sumInsured) indemn = Math.min(indemn, item.sumInsured);
  base.covered = true;
  base.paid = Math.max(0, Math.round(indemn));
  base.retained = item.amount - base.paid;
  base.payer = base.retained > 0 ? 'La aseguradora paga; el asegurado asume la diferencia' : 'La aseguradora';
  if (!base.reasons.length) base.reasons.push('Cubierto según las condiciones de la póliza.');
  return base;
}

export function totals(list: Settlement[]) {
  return list.reduce((a, s) => ({ paid: a.paid + s.paid, retained: a.retained + s.retained, loss: a.loss + s.item.amount }), { paid: 0, retained: 0, loss: 0 });
}
