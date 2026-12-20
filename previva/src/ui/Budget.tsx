import { useState } from 'react';
import { plans, events, budget, simulate, nameOf } from '../game/campus';
import { cop } from '../game/claims';

export function Budget() {
  const [selected, set] = useState<number[]>([]);
  const [event, roll] = useState<number | null>(null);
  const [expired, toggle] = useState(false);
  const [hard, challenge] = useState(false);
  const cap = hard ? 5000000 : 8000000;
  const out = event === null ? null : simulate(selected, event, expired);
  return (
    <>
      <h3>Restaurante El Buen Sabor</h3>
      <p>
        Elige los amparos del año. Son ejemplos ficticios en pesos colombianos. La afiliación laboral se gestiona
        por separado y no compite por este presupuesto.
      </p>
      <label>
        <input
          type="checkbox"
          checked={hard}
          onChange={() => {
            set([]);
            challenge(!hard);
            roll(null);
          }}
        />{' '}
        Reto de presupuesto limitado · $5 millones
      </label>
      <div className="lab-total">
        Disponible {cop(cap - budget(selected))} de {cop(cap)}
      </div>
      <div className="lab-plans">
        {plans.map((p, i) => (
          <label key={p.line} className="option">
            <input
              type="checkbox"
              checked={selected.includes(i)}
              disabled={!selected.includes(i) && budget(selected) + p.price > cap}
              onChange={() => set(selected.includes(i) ? selected.filter((n) => n !== i) : [...selected, i])}
            />
            <span>
              <b>
                {nameOf(p.line)} · {cop(p.price)}
              </b>
              <br />
              {p.label}
              <br />
              <small>
                Límite {cop(p.limit)} · Deducible {cop(p.ded)}
              </small>
            </span>
          </label>
        ))}
      </div>
      <div className="lab-row">
        <button className="btn primary" onClick={() => roll(Math.floor(Math.random() * events.length))}>
          Simular un imprevisto
        </button>
        <label>
          <input type="checkbox" checked={expired} onChange={() => toggle(!expired)} /> Pólizas vencidas
        </label>
      </div>
      {out && (
        <section className="lab-result" aria-live="polite">
          <h3>{['Incendio y cierre', 'Daño eléctrico', 'Hurto', 'Prestación por fallecimiento'][event!]}</h3>
          <p>
            {event === 3 ? 'Capital sin contratar o sin vigencia' : 'Pérdida sin cubrir'}{' '}
            <b>{cop(out.retained)}</b> · Pago simulado <b>{cop(out.paid)}</b>
          </p>
          {out.rows.map((r) => (
            <p key={r.item.id}>
              <b>
                {r.item.label} · {cop(r.item.amount)}
              </b>
              <br />
              {r.reasons.join(' ')} Pago estimado {cop(r.paid)}.
            </p>
          ))}
          <p>
            Cambia los amparos para comparar el mismo evento. ¿Qué diferencia asumirías y qué medida tomarías antes
            de contratar?
          </p>
        </section>
      )}
    </>
  );
}
