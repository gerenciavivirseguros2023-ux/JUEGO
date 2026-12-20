import { useState } from 'react';
import { Modal, BrandLogo, closePanel } from './common';
import { MISSION_CLAIMS } from '../game/content/missionClaims';
import { useGame } from '../game/store';
import { buildReportHtml, downloadHtml, openPrintable } from '../game/report';
import { logoDataUrl, BRAND } from '../game/brand';
import { DISCLAIMER, INTERMEDIARY_NOTE } from '../game/content/insurance';
import { riskLevel, LEVEL_COLOR } from '../game/riskModel';
import { PASS_SCORE } from '../game/scoring';
import { getMissionDef } from '../game/store';

/** Etapa 6 — Informar: priorizar hallazgos y tomar una decisión responsable. */
export function DebriefPanel() {
  const debriefId = useGame((s) => s.debriefId);
  const sector = getMissionDef(debriefId ?? '')!;
  const m = useGame((s) => s.missions[debriefId ?? ''])!;
  const complete = useGame((s) => s.completeMission);
  const [prio, setPrio] = useState<string[]>([]);
  const [decision, setDecision] = useState<number | null>(null);
  const found = sector.spots.filter((s) => s.hazard && m.findings[s.id] && m.findings[s.id].identify !== 'none');
  const toggle = (id: string) => setPrio(prio.includes(id) ? prio.filter((x) => x !== id) : prio.length < 3 ? [...prio, id] : prio);
  return (
    <Modal title={`Etapa 6 — Informar · ${sector.company}`} onClose={closePanel} wide>
      <p className="note">Para aprobar necesitas 80/100, un mínimo de 80 % en prevención y protección por separado y corregir las decisiones inseguras.</p>
      <h3>1. ¿Qué tres hallazgos atenderías primero?</h3>
      <p className="note">Prioriza según el nivel de riesgo (probabilidad y consecuencia) y la posibilidad de lesiones graves.</p>
      <div className="options">
        {found.map((s) => {
          const f = m.findings[s.id];
          const lvl = riskLevel(f.p, f.c);
          return (
            <label key={s.id} className={'option ' + (prio.includes(s.id) ? 'sel' : '')}>
              <input type="checkbox" checked={prio.includes(s.id)} onChange={() => toggle(s.id)} />
              <span>{s.title} <span className="level-pill sm" style={{ background: LEVEL_COLOR[lvl] }}>tu valoración: {lvl}</span></span>
            </label>
          );
        })}
      </div>
      <h3>2. Decisión responsable</h3>
      <p className="lead">{sector.decision.prompt}</p>
      <div className="options">
        {sector.decision.options.map((o, i) => (
          <label key={i} className={'option ' + (decision === i ? 'sel' : '')}>
            <input type="radio" name="decision" checked={decision === i} onChange={() => setDecision(i)} />
            <span>{o.text}</span>
          </label>
        ))}
      </div>
      {decision !== null && <p className={'verdict ' + (sector.decision.options[decision].good ? 'ok' : 'bad')}>{sector.decision.options[decision].feedback}</p>}
      <div className="row end">
        <button className="btn primary" disabled={prio.length === 0 || decision === null} onClick={() => { complete(sector.id, decision!, prio); useGame.setState({ panel: 'report' }); }}>Generar informe de la misión</button>
      </div>
    </Modal>
  );
}

export function ReportPanel() {
  const id = useGame((s) => s.reportSector);
  const m = useGame((s) => (id ? s.missions[id] : undefined));
  const profile = useGame((s) => s.profile);
  const sector = id ? getMissionDef(id) : undefined;
  const [busy, setBusy] = useState(false);
  if (!id || !m || !sector || !m.breakdown) return <Modal title="Informe" onClose={closePanel}><p>No hay informe disponible.</p></Modal>;
  const b = m.breakdown;
  const passed = (m.score ?? 0) >= PASS_SCORE;
  const html = async () => buildReportHtml(sector, m, profile, await logoDataUrl(BRAND.logoLight));
  return (
    <Modal title="Informe de evaluación" onClose={closePanel} wide footer={
      <>
        <button className="btn" disabled={busy} onClick={async () => { setBusy(true); const h = await html(); if (!openPrintable(h)) downloadHtml(`informe-${sector.id}.html`, h); setBusy(false); }}>🖨️ Abrir versión imprimible</button>
        <button className="btn" disabled={busy} onClick={async () => { setBusy(true); downloadHtml(`informe-previva-${sector.id}.html`, await html()); setBusy(false); }}>⬇️ Descargar HTML</button>
        {MISSION_CLAIMS[id] && <button className="btn" onClick={() => useGame.setState({ claimSector: id, panel: 'claimSim' })}>🔥 ¿Y si ocurre el siniestro?</button>}
        <button className="btn primary" onClick={closePanel}>Continuar</button>
      </>
    }>
      <div className="report-head">
        <BrandLogo height={42} />
        <div>
          <h3>{sector.company}</h3>
          <div className="muted">{sector.economicSector} · Misión “{sector.missionName}”</div>
        </div>
      </div>
      {!passed && <div className="warn-box">Para aprobar necesitas 80 puntos, 20/25 en prevención y 12/15 en protección. Si hay decisiones pendientes, el máximo es 79.
      <ul>{b.pendientes?.map(reason=><li key={reason}>{reason}</li>)}</ul>
      <button className="btn" onClick={()=>{const st=useGame.getState();useGame.setState({missions:{...st.missions,[id]:{...m,status:'briefed'}},panel:null});st.setObjective('Revisa las zonas y vuelve con el responsable.') }}>Revisar sin perder hallazgos</button></div>}
      {passed && sector.outro.map((l, i) => <p key={i} className="lead">“{l}”</p>)}
      <div className="score-row">
        <div className={'score-big ' + (passed ? 'ok' : 'warn')}>{m.score}<small>/100</small><div>{passed ? 'Aprobado' : 'Por mejorar (aprobación: 80)'}</div></div>
        <Bar label="Identificación" v={b.identificacion} max={25} />
        <Bar label="Valoración" v={b.valoracion} max={20} />
        <Bar label="Prevención" v={b.prevencion} max={25} />
        <Bar label="Protección" v={b.proteccion} max={15} />
        <Bar label="Informe y decisiones" v={b.informe} max={15} />
        {b.penalizacion > 0 && <div className="muted">Correcciones: -{b.penalizacion}</div>}
      </div>
      <h4>Hallazgos registrados</h4>
      <ul className="fb-list">
        {sector.spots.filter((s) => s.hazard).map((s) => {
          const lvl = riskLevel(s.expected.p, s.expected.c);
          return <li key={s.id} className={m.findings[s.id] ? 'good' : 'bad'}><span className="level-pill sm" style={{ background: LEVEL_COLOR[lvl] }}>{lvl}</span> {s.title}{!m.findings[s.id] && ' — no inspeccionado'}</li>;
        })}
      </ul>
      <p className="note"><b>{DISCLAIMER}</b> {INTERMEDIARY_NOTE}</p>
    </Modal>
  );
}

export function Bar({ label, v, max }: { label: string; v: number; max: number }) {
  return (
    <div className="bar-row">
      <span>{label}</span>
      <div className="bar"><div style={{ width: `${Math.round((v / max) * 100)}%` }} /></div>
      <b>{v}/{max}</b>
    </div>
  );
}
