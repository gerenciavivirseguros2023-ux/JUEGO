// Etapas 2 a 5 del método: Identificar, Valorar, Prevenir y Proteger.
import { useMemo, useState } from 'react';
import { Modal } from './common';
import { useGame } from '../game/store';
import type { ControlOption, Finding, Level3, SpotDef } from '../game/types';
import { insuranceClass } from '../game/campus';
import { INSURANCE_BY_ID } from '../game/content/insurance';
import { INSURANCE_INSTEAD } from '../game/content/helpers';
import {
  PROB_LABELS, PROB_HELP, CONS_LABELS, CONS_HELP, riskLevel, LEVEL_COLOR, LEVEL_ACTION, CONTROL_LABEL, CATEGORY_INFO,
} from '../game/riskModel';
import { scoreFinding } from '../game/scoring';
import { sfx } from '../game/audio';

type Step = 'identify' | 'value' | 'prevent' | 'protect' | 'feedback';

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function shuffle<T>(arr: T[], seed: string): T[] {
  const a = arr.slice();
  let h = hash(seed);
  for (let i = a.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildControlOptions(spot: SpotDef): ControlOption[] {
  return shuffle([...spot.controls, INSURANCE_INSTEAD], spot.id + 'c');
}
export function buildInsuranceOptions(spot: SpotDef, distractors: string[]): string[] {
  const good = spot.insurance.map((i) => i.id);
  const extra = shuffle(distractors.filter((d) => !good.includes(d)), spot.id + 'd').slice(0, Math.max(2, 5 - good.length));
  return shuffle([...good, ...extra], spot.id + 'i');
}
export function buildIdentifyOptions(spot: SpotDef) {
  const opts: { key: Finding['identify']; text: string }[] = [
    { key: 'correct', text: spot.title },
    { key: 'decoy', text: spot.decoy },
  ];
  if (spot.hazard) opts.push({ key: 'none', text: 'No observo un peligro relevante en esta zona' });
  return shuffle(opts, spot.id + 'id');
}

export function HazardPanel({ spot, sectorKey, distractors, onClose }: { spot: SpotDef; sectorKey: string; distractors: string[]; onClose: () => void }) {
  const existing = useGame((s) => (sectorKey === 'practice' ? s.practice[spot.id] : s.missions[sectorKey as keyof typeof s.missions]?.findings[spot.id]));
  const saveFinding = useGame((s) => s.saveFinding);
  const [step, setStep] = useState<Step>(existing ? 'feedback' : 'identify');
  const [identify, setIdentify] = useState<Finding['identify'] | null>(existing?.identify ?? null);
  const [p, setP] = useState<Level3>(existing?.p ?? 2);
  const [c, setC] = useState<Level3>(existing?.c ?? 2);
  const [controls, setControls] = useState<string[]>(existing?.controls ?? []);
  const [insurance, setInsurance] = useState<string[]>(existing?.insurance ?? []);
  const [corrections, setCorrections] = useState(existing?.corrections ?? 0);
  const [infoCard, setInfoCard] = useState<string | null>(null);

  const idOpts = useMemo(() => buildIdentifyOptions(spot), [spot]);
  const ctrlOpts = useMemo(() => buildControlOptions(spot), [spot]);
  const insOpts = useMemo(() => buildInsuranceOptions(spot, distractors), [spot, distractors]);

  const finish = (f: Partial<Finding> = {}) => {
    const finding: Finding = { spotId: spot.id, identify: identify ?? 'none', p, c, controls, insurance, corrections, ...f };
    saveFinding(sectorKey as never, finding);
    const sc = scoreFinding(spot, finding);
    sfx(sc.identify ? 'success' : 'error');
    setStep('feedback');
  };

  const afterIdentify = () => {
    if (!identify) return;
    if (!spot.hazard || identify === 'none') finish({ controls: [], insurance: [] });
    else setStep('value');
  };

  const correct = () => {
    setCorrections(corrections + (sectorKey === 'practice' ? 0 : 1));
    setIdentify(null);
    setControls([]);
    setInsurance([]);
    setStep('identify');
  };

  const steps: { k: Step; n: string }[] = [
    { k: 'identify', n: '2 · Identificar' }, { k: 'value', n: '3 · Valorar' }, { k: 'prevent', n: '4 · Prevenir' }, { k: 'protect', n: '5 · Proteger' }, { k: 'feedback', n: 'Resultado' },
  ];
  const level = riskLevel(p, c);
  const toggle = (arr: string[], set: (v: string[]) => void, id: string, max: number) => {
    if (arr.includes(id)) set(arr.filter((x) => x !== id));
    else if (arr.length < max) set([...arr, id]);
  };

  return (
    <Modal title={sectorKey === 'practice' ? 'Práctica de inspección' : 'Inspección de la zona'} onClose={onClose} side>
      <ol className="stepper" aria-label="Etapas">
        {steps.map((s) => <li key={s.k} className={s.k === step ? 'on' : ''}>{s.n}</li>)}
      </ol>

      {step === 'identify' && (
        <section>
          <p className="lead">Observa la escena con atención. ¿Qué describe mejor la situación?</p>
          <div className="options">
            {idOpts.map((o) => (
              <label key={o.key} className={'option ' + (identify === o.key ? 'sel' : '')}>
                <input type="radio" name="identify" checked={identify === o.key} onChange={() => setIdentify(o.key)} />
                <span>{o.text}</span>
              </label>
            ))}
          </div>
          <div className="row end"><button className="btn primary" disabled={!identify} onClick={afterIdentify}>Continuar</button></div>
        </section>
      )}

      {step === 'value' && (
        <section>
          <p className="lead">Valora el riesgo: <b>{spot.title}</b></p>
          <p className="note">Metodología educativa simplificada (probabilidad × consecuencia), inspirada en la lógica de la GTC 45. No sustituye una evaluación técnica formal realizada por personal competente.</p>
          <div className="grid2">
            <fieldset>
              <legend>Probabilidad</legend>
              {([1, 2, 3] as Level3[]).map((v) => (
                <label key={v} className={'option ' + (p === v ? 'sel' : '')}>
                  <input type="radio" name="p" checked={p === v} onChange={() => setP(v)} />
                  <span><b>{PROB_LABELS[v]}</b><br /><small>{PROB_HELP[v]}</small></span>
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Consecuencia</legend>
              {([1, 2, 3] as Level3[]).map((v) => (
                <label key={v} className={'option ' + (c === v ? 'sel' : '')}>
                  <input type="radio" name="c" checked={c === v} onChange={() => setC(v)} />
                  <span><b>{CONS_LABELS[v]}</b><br /><small>{CONS_HELP[v]}</small></span>
                </label>
              ))}
            </fieldset>
          </div>
          <div className="matrix-row">
            <RiskMatrix p={p} c={c} />
            <div>
              <div className="level-pill" style={{ background: LEVEL_COLOR[level] }}>Nivel: {level}</div>
              <p className="muted">{LEVEL_ACTION[level]}</p>
            </div>
          </div>
          <div className="row end"><button className="btn primary" onClick={() => setStep('prevent')}>Continuar</button></div>
        </section>
      )}

      {step === 'prevent' && (
        <section>
          <p className="lead">Elige hasta 3 medidas de control (Etapa 4 — Prevenir).</p>
          <p className="note">Prioriza: 1. Eliminación · 2. Sustitución · 3. Ingeniería · 4. Administrativos · 5. Elementos de protección personal.</p>
          <div className="options">
            {ctrlOpts.map((o) => (
              <label key={o.id} className={'option ' + (controls.includes(o.id) ? 'sel' : '')}>
                <input type="checkbox" checked={controls.includes(o.id)} onChange={() => toggle(controls, setControls, o.id, 3)} />
                <span>{o.text}</span>
              </label>
            ))}
          </div>
          <div className="row end"><span className="muted">{controls.length}/3</span><button className="btn primary" disabled={!controls.length} onClick={() => setStep('protect')}>Continuar</button></div>
        </section>
      )}

      {step === 'protect' && (
        <section>
          <p className="lead">¿Qué ramos de seguros podrían ayudar a gestionar las consecuencias económicas del <b>riesgo residual</b>? (hasta 4)</p>
          <p className="note">Un seguro no evita el evento ni reemplaza la prevención. Su alcance depende de la póliza: límites, deducibles, exclusiones y condiciones.</p>
          <div className="options">
            {insOpts.map((id) => {
              const card = INSURANCE_BY_ID[id];
              return (
                <div key={id} className={'option ' + (insurance.includes(id) ? 'sel' : '')}>
                  <label className="grow">
                    <input type="checkbox" checked={insurance.includes(id)} onChange={() => toggle(insurance, setInsurance, id, 4)} />
                    <span><b>{card.name}</b> <small className="muted">· {card.group} · {insuranceClass(id)}</small>{card.mandatory && <span className="tag">obligatorio en casos de ley</span>}</span>
                  </label>
                  <button className="link" onClick={() => setInfoCard(infoCard === id ? null : id)}>{infoCard === id ? 'ocultar' : 'ver ficha'}</button>
                  {infoCard === id && <div className="card-mini"><p>{card.risks}</p><p><small>Ejemplo: {card.example}</small></p></div>}
                </div>
              );
            })}
          </div>
          <div className="row end"><button className="btn primary" onClick={() => finish()}>Registrar hallazgo</button></div>
        </section>
      )}

      {step === 'feedback' && existing && <Feedback spot={spot} f={existing} />}
      {step === 'feedback' && (
        <div className="row end">
          <button className="btn" onClick={correct}>Corregir decisiones{sectorKey !== 'practice' ? ' (-1 punto)' : ''}</button>
          <button className="btn primary" onClick={onClose}>Continuar explorando</button>
        </div>
      )}
    </Modal>
  );
}

export function RiskMatrix({ p, c }: { p: Level3; c: Level3 }) {
  return (
    <table className="matrix" aria-label="Matriz de riesgo">
      <tbody>
        {([3, 2, 1] as Level3[]).map((pp) => (
          <tr key={pp}>
            <th scope="row">{PROB_LABELS[pp]}</th>
            {([1, 2, 3] as Level3[]).map((cc) => {
              const l = riskLevel(pp, cc);
              return <td key={cc} style={{ background: LEVEL_COLOR[l], outline: pp === p && cc === c ? '3px solid #111' : 'none' }} title={l}>{pp * cc}</td>;
            })}
          </tr>
        ))}
        <tr><th />{([1, 2, 3] as Level3[]).map((cc) => <th key={cc} scope="col">{CONS_LABELS[cc]}</th>)}</tr>
      </tbody>
    </table>
  );
}

function Feedback({ spot, f }: { spot: SpotDef; f: Finding }) {
  const sc = scoreFinding(spot, f);
  const exp = riskLevel(spot.expected.p, spot.expected.c);
  const got = riskLevel(f.p, f.c);
  const allCtrls = [...spot.controls, INSURANCE_INSTEAD];
  return (
    <section className="feedback">
      <div className={'verdict ' + (sc.identify ? 'ok' : 'bad')}>
        {sc.identify ? '✔ Identificación correcta' : '✘ Identificación incorrecta'}
        <span className="muted"> · {CATEGORY_INFO[spot.category].name}</span>
      </div>
      <p><b>{spot.hazard ? 'Situación: ' : ''}{spot.title}</b></p>
      <p>{spot.explanation}</p>
      {spot.reference && <p className="note">Referencia: {spot.reference}</p>}
      {spot.hazard && (
        <>
          {f.identify !== 'none' ? (
            <>
              <h4>Valoración</h4>
              <p>Tu nivel: <span className="level-pill sm" style={{ background: LEVEL_COLOR[got] }}>{got}</span> · Referencia educativa: <span className="level-pill sm" style={{ background: LEVEL_COLOR[exp] }}>{exp}</span> ({PROB_LABELS[spot.expected.p]} × {CONS_LABELS[spot.expected.c]}) — {Math.round(sc.valuation * 100)}%</p>
              <h4>Prevención — {Math.round(sc.prevention * 100)}%</h4>
              <ul className="fb-list">
                {allCtrls.map((o) => {
                  const chosen = f.controls.includes(o.id);
                  if (!chosen && !o.good) return null;
                  return (
                    <li key={o.id} className={o.good ? 'good' : 'bad'}>
                      {chosen ? (o.good ? '✔ ' : '✘ ') : '○ '}{o.text} <small>({CONTROL_LABEL[o.level]}){!chosen && o.good ? ' — también recomendada' : ''}</small>
                      {o.feedback && chosen && <div className="muted"><small>{o.feedback}</small></div>}
                    </li>
                  );
                })}
              </ul>
              <h4>Protección — {Math.round(sc.protection * 100)}%</h4>
              <ul className="fb-list">
                {spot.insurance.map((i) => (
                  <li key={i.id} className="good">{f.insurance.includes(i.id) ? '✔ ' : '○ '}<b>{INSURANCE_BY_ID[i.id].name}</b>: {i.why}</li>
                ))}
                {f.insurance.filter((id) => !spot.insurance.some((i) => i.id === id)).map((id) => (
                  <li key={id} className="bad">✘ <b>{INSURANCE_BY_ID[id].name}</b>: no es pertinente para esta situación.</li>
                ))}
              </ul>
              <p className="note">Recuerda: la pertinencia de un seguro depende de la póliza contratada, sus límites, deducibles, exclusiones y de la evaluación de la aseguradora. Ningún seguro sustituye la obligación de prevenir.</p>
            </>
          ) : (
            <p className="note">Esta zona sí presenta un peligro. Usa “Corregir decisiones” para completar su valoración, controles y protección.</p>
          )}
        </>
      )}
    </section>
  );
}
