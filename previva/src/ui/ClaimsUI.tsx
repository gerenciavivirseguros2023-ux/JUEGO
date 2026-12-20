// Interfaz de siniestros: procedimiento del accidente de tránsito, liquidación comparativa (al día,
// vencido, sin seguro), siniestros de las misiones, simulacro de sismo, agencia y protección personal.
import { useEffect, useMemo, useState } from 'react';
import { world } from '../game/world';
import { Modal, closePanel } from './common';
import { insuranceClass } from '../game/campus';
import { effectiveControls } from '../game/scoring';
import { useGame, BADGES } from '../game/store';
import { settle, totals, cop, type PolicyStatus, type Settlement, type LossItem } from '../game/claims';
import { accidentLosses, accidentConsequences, type AccidentOptions } from '../game/content/accident';
import { INSURANCE_BY_ID, DISCLAIMER } from '../game/content/insurance';
import { setAccidentStep } from '../scene/accidentScene';
import { sfx } from '../game/audio';

const STATUS_LABEL: Record<PolicyStatus, string> = { vigente: 'Al día', vencida: 'Vencida', sin: 'No tiene' };

function award(badge: string, record: { sector: string; company: string; score: number }) {
  const st = useGame.getState();
  if (!st.badges.includes(badge)) { useGame.setState({ badges: [...st.badges, badge] }); st.toast('Insignia obtenida: ' + badge, 'badge'); sfx('badge'); }
  useGame.setState({ history: [{ ...record, date: new Date().toISOString(), passed: true }, ...useGame.getState().history].slice(0, 50) });
}

/** Pregunta con opciones y retroalimentación inmediata. */
export function Quiz({ prompt, options, onRight }: { prompt: string; options: { text: string; ok: boolean; why: string }[]; onRight: () => void }) {
  const [pick, setPick] = useState<number | null>(null);
  const chosen = pick !== null ? options[pick] : null;
  return (
    <>
      <p><b>{prompt}</b></p>
      <div className="menu-col">
        {options.map((o, i) => <button key={i} className={'btn ' + (pick === i ? (o.ok ? 'primary' : 'danger') : '')} onClick={() => { setPick(i); sfx(o.ok ? 'success' : 'error'); }}>{o.text}</button>)}
      </div>
      {chosen && <p className={chosen.ok ? 'ok-text' : 'warn-text'}>{chosen.ok ? '✔ ' : '✖ '}{chosen.why}</p>}
      <div className="actions"><button className="btn primary" disabled={!chosen?.ok} onClick={onRight}>Continuar</button></div>
    </>
  );
}

export function AccHeridosPanel() {
  return (
    <Modal title="2. Verificar si hay heridos" onClose={closePanel}>
      <p className="note">El motociclista está consciente, se queja de dolor en la pierna y tiene el casco puesto.</p>
      <Quiz prompt="¿Qué haces?" onRight={() => { closePanel(); setAccidentStep('llamar'); useGame.getState().openPanel('accLlamar'); }} options={[
        { text: 'Le quito el casco y lo levanto para sacarlo de la vía', ok: false, why: 'No se debe mover a un lesionado ni quitarle el casco: puede tener lesiones de columna. Solo se mueve si hay un peligro inminente (por ejemplo, fuego).' },
        { text: 'Movemos los carros para despejar la vía', ok: false, why: 'Con un herido ya no es un choque simple: los vehículos no se mueven hasta que llegue la autoridad.' },
        { text: 'No lo muevo, le hablo para que esté tranquilo, lo protejo y pido ayuda', ok: true, why: 'Correcto: acompañar sin mover, proteger la escena y llamar a emergencias.' },
      ]} />
    </Modal>
  );
}

export function AccLlamarPanel() {
  return (
    <Modal title="3. Pedir ayuda" onClose={closePanel}>
      <Quiz prompt="¿A quién llamas primero?" onRight={() => { closePanel(); setAccidentStep('ambulancia'); useGame.getState().showHelp('Llamaste al 123. La ambulancia viene en camino (escucha la sirena).'); }} options={[
        { text: 'A la aseguradora, para que me digan qué hacer', ok: false, why: 'Primero la vida: la aseguradora se avisa después. La prioridad es la atención de la víctima.' },
        { text: 'A la línea de emergencias 123: dirección, número de heridos y su estado', ok: true, why: 'Correcto: el 123 coordina ambulancia y autoridad de tránsito.' },
        { text: 'A un familiar del motociclista', ok: false, why: 'Puede hacerse después; primero hay que activar la atención de emergencias.' },
      ]} />
    </Modal>
  );
}

export function AccSoatPanel() {
  const done = () => { closePanel(); setAccidentStep('agente'); useGame.getState().showHelp('El agente de tránsito viene en camino. Espéralo y habla con él.'); };
  return (
    <Modal title="4. Atención de la víctima — el SOAT empieza a actuar" onClose={done} wide footer={<button className="btn primary" onClick={done}>Entendido</button>}>
      <p><b>Paramédica Johana:</b> «Lo vamos a llevar a la clínica más cercana. La atención no se le puede negar ni cobrar a la víctima.»</p>
      <div className="timeline">
        <div className="tl-item now"><b>Ahora</b><span>Atención prehospitalaria y traslado en ambulancia → <b>SOAT del vehículo involucrado</b>.</span></div>
        <div className="tl-item"><b>En la clínica</b><span>Urgencias, cirugía, hospitalización y medicamentos → la clínica factura al SOAT, hasta los topes legales.</span></div>
        <div className="tl-item"><b>Si supera el tope</b><span>Continúa la EPS de la víctima (o su ARL, si estaba trabajando).</span></div>
        <div className="tl-item"><b>Sin SOAT o vencido</b><span>La víctima igual se atiende: paga la <b>ADRES</b> y luego cobra todo al propietario del vehículo.</span></div>
      </div>
      <p className="muted small">El SOAT cubre a las víctimas sin importar quién tuvo la culpa. No cubre daños a vehículos ni bienes.</p>
    </Modal>
  );
}

export function AccAvisoPanel() {
  const done = () => { closePanel(); setAccidentStep('liquidacion'); useGame.getState().openPanel('siniestroVial'); };
  return (
    <Modal title="6. Aviso a la aseguradora — el seguro de autos empieza a actuar" onClose={closePanel} wide>
      <p><b>Don Ramiro:</b> «¿Y ahora qué hago con mi seguro?»</p>
      <ol className="steps-list">
        <li><b>Avisar a la aseguradora o al asesor (Vivir Seguros) lo antes posible</b>, máximo dentro del plazo de la póliza y de la ley. Un aviso tardío puede afectar la reclamación.</li>
        <li><b>Reunir pruebas:</b> fotos de los vehículos, de la vía y de las señales; datos del tercero (nombre, documento, placa) y de testigos; el informe del agente (IPAT).</li>
        <li><b>No aceptar responsabilidad ni pagar en el sitio</b> sin hablar con la aseguradora: ella atiende la responsabilidad civil frente al motociclista, según la póliza.</li>
        <li><b>Asistencia:</b> grúa y traslado del carro al taller autorizado, si la póliza lo incluye.</li>
        <li><b>Reclamación:</b> la aseguradora revisa la cobertura, aplica el deducible y paga. El asegurado debe demostrar la ocurrencia del siniestro y la cuantía de la pérdida.</li>
      </ol>
      <p className="muted small">Plazos y requisitos según la póliza y el Código de Comercio. Información educativa: valide los detalles con su asesor.</p>
      <div className="actions"><button className="btn primary" onClick={done}>Ver la liquidación del siniestro</button></div>
    </Modal>
  );
}

/** Tabla de liquidación de un conjunto de pérdidas. */
export function SettlementTable({ list }: { list: Settlement[] }) {
  const t = totals(list);
  return (
    <>
      <table className="grades settle">
        <thead><tr><th>Pérdida</th><th>Seguro</th><th>Estado</th><th>Paga el seguro</th><th>Queda a cargo de…</th></tr></thead>
        <tbody>
          {list.map((s) => (
            <tr key={s.item.id} className={s.covered ? 'cov' : 'nocov'}>
              <td><b>{s.item.label}</b><div className="muted small">{s.item.who} · {cop(s.item.amount)}</div></td>
              <td>{(INSURANCE_BY_ID[s.item.line]?.name ?? s.item.line).split(' — ')[0].split(' (')[0]}</td>
              <td>{STATUS_LABEL[s.status]}</td>
              <td className="num">{cop(s.paid)}</td>
              <td><span className="num">{s.retained > 0 ? cop(s.retained) : '—'}</span><div className="muted small">{s.payer}</div>{s.reasons.map((r) => <div key={r} className="small reason">{r}</div>)}{s.item.note && <div className="small reason">{s.item.note}</div>}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan={3}><b>Total de la pérdida: {cop(t.loss)}</b></td><td className="num"><b>{cop(t.paid)}</b></td><td className="num"><b>{cop(t.retained)}</b> sin cubrir</td></tr></tfoot>
      </table>
    </>
  );
}

const PRESETS: { label: string; o: AccidentOptions }[] = [
  { label: '✔ Todo al día', o: { soat: 'vigente', autos: 'vigente', alcohol: false } },
  { label: 'SOAT vencido', o: { soat: 'vencida', autos: 'vigente', alcohol: false } },
  { label: 'Sin seguro de autos', o: { soat: 'vigente', autos: 'sin', alcohol: false } },
  { label: 'Seguro de autos vencido', o: { soat: 'vigente', autos: 'vencida', alcohol: false } },
  { label: 'Sin ningún seguro', o: { soat: 'sin', autos: 'sin', alcohol: false } },
  { label: 'Conductor con alcohol', o: { soat: 'vigente', autos: 'vigente', alcohol: true } },
];

export function SiniestroVialPanel() {
  const [o, setO] = useState<AccidentOptions>(PRESETS[0].o);
  const step = useGame((s) => s.accidentStep);
  const list = useMemo(() => accidentLosses(o).map(({ item, status }) => settle(item, status)), [o]);
  const cons = accidentConsequences(o);
  const finish = () => {
    closePanel();
    if (useGame.getState().accidentStep !== 'fin') {
      setAccidentStep('fin');
      award(BADGES.siniestros, { sector: 'siniestro-vial', company: 'Siniestro vial — Avenida norte', score: 100 });
      useGame.getState().showBanner('SINIESTRO ATENDIDO', 'Primero la vida, luego la autoridad y después el seguro', 'passed');
    }
  };
  return (
    <Modal title="7. Reclamación y liquidación del siniestro vial" onClose={finish} wide footer={<button className="btn primary" onClick={finish}>{step === 'fin' ? 'Cerrar' : 'Terminar la práctica'}</button>}>
      <p className="note">Compara qué pasa con las mismas pérdidas según el estado de los seguros del carro. Valores ilustrativos en pesos colombianos; no son tarifas ni topes reales.</p>
      <div className="ins-tabs">{PRESETS.map((p) => <button key={p.label} className={'ins-tab ' + (JSON.stringify(p.o) === JSON.stringify(o) ? 'on' : '')} onClick={() => setO(p.o)}>{p.label}</button>)}</div>
      <div className="sel-row">
        <label>SOAT: <select value={o.soat} onChange={(e) => setO({ ...o, soat: e.target.value as PolicyStatus })}>{(['vigente', 'vencida', 'sin'] as const).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></label>
        <label>Seguro de autos: <select value={o.autos} onChange={(e) => setO({ ...o, autos: e.target.value as PolicyStatus })}>{(['vigente', 'vencida', 'sin'] as const).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></label>
        <label className="check"><input type="checkbox" checked={o.alcohol} onChange={(e) => setO({ ...o, alcohol: e.target.checked })} /> Conductor bajo efecto del alcohol</label>
      </div>
      <SettlementTable list={list} />
      <h4>Consecuencias</h4>
      <ul>{cons.map((c) => <li key={c}>{c}</li>)}</ul>
      <p className="muted small">{DISCLAIMER}</p>
    </Modal>
  );
}

// ---------------- Siniestros de las misiones ----------------
import { MISSION_CLAIMS } from '../game/content/missionClaims';
import { getMissionDef } from '../game/store';

export function ClaimSimPanel() {
  const id = useGame((s) => s.claimSector);
  const m = useGame((s) => (id ? s.missions[id] : undefined));
  const [status, setStatus] = useState<PolicyStatus>('vigente');
  const def = id ? getMissionDef(id) : undefined;
  const sc = id ? MISSION_CLAIMS[id] : undefined;
  useEffect(() => {
    if (!sc) return;
    const it = world.interactables.get('spot-' + sc.spotId);
    if (it) world.incident = { x: it.x, z: it.z, fx: sc.fx };
    if (sc.fx === 'polvo') world.shake = 2.5;
    return () => { world.incident = null; };
  }, [sc]);
  if (!id || !def || !sc) return <Modal title="Siniestro" onClose={closePanel}><p>No hay simulación de siniestro para esta misión.</p></Modal>;
  const findings = Object.values(m?.findings ?? {});
  const chosen = new Set(findings.flatMap((f) => f.insurance));
  // prevención: ¿el jugador propuso controles adecuados para el peligro que origina el siniestro?
  const spot = def.spots.find((s) => s.id === sc.spotId);
  const f = m?.findings[sc.spotId];
  const prevented = !!spot && effectiveControls(spot, f);
  const [verified, verify] = useState(false);
  const factor = prevented ? 1 - sc.preventionCut : 1;
  const items: { item: LossItem; status: PolicyStatus }[] = sc.losses.map((l) => ({ item: { ...l, amount: Math.round(l.amount * (l.fixed ? 1 : factor)), guarantee: l.guarantee ? { ...l.guarantee, met: prevented && verified } : undefined, uninsuredPayer: l.uninsuredPayer ?? (l.line === 'arl' ? 'El empleador (afiliar a la ARL es obligatorio) o el trabajador sin protección' : undefined) }, status: chosen.has(l.line) ? (l.line === 'arl' ? 'vigente' : status) : 'sin' }));
  const list = items.map(({ item, status: st }) => settle(item, st));
  return (
    <Modal title={`Siniestro: ${sc.title}`} onClose={closePanel} wide>
      <p className="note">{sc.story}</p>
      <p>{prevented ? <b className="ok-text">✔ La prevención funcionó: con los controles que propusiste, la pérdida se redujo un {Math.round(sc.preventionCut * 100)} %.</b> : <b className="warn-text">✖ Faltaron controles o hubo una decisión insegura. Se simula la pérdida completa.</b>}</p>
      <p className="small">Para este ejercicio se simula que los amparos elegidos fueron contratados. La afiliación laboral se analiza aparte y no vence con las pólizas. Los porcentajes son ficticios.</p>
      {sc.losses.filter(l=>l.guarantee).map(l=><label className="check" key={l.id}><input type="checkbox" disabled={!prevented} checked={verified} onChange={e=>verify(e.target.checked)}/>Simular evidencia de cumplimiento de esta garantía contractual: {l.guarantee!.text}. Primero completa los controles.</label>)}
      <div className="sel-row"><label>Estado de las pólizas contratadas: <select value={status} onChange={(e) => setStatus(e.target.value as PolicyStatus)}><option value="vigente">Al día</option><option value="vencida">Vencidas (no se renovaron)</option></select></label></div>
      <SettlementTable list={list} />
      <ul>{sc.lessons.map((l) => <li key={l}>{l}</li>)}</ul>
      <p className="muted small">Valores ilustrativos. {DISCLAIMER}</p>
    </Modal>
  );
}

// ---------------- Simulacro de sismo ----------------
import { QUAKE_LOSSES, CLIENT_CASES, PERSONAL_COVERS, LIFE_EVENTS } from '../game/content/advisory';

export function SismoPanel() {
  const [stage, setStage] = useState<'quiz' | 'liq'>('quiz');
  const [status, setStatus] = useState<PolicyStatus>('vigente');
  const [infra, setInfra] = useState(false);
  const [hogar, setHogar] = useState<'vigente' | 'sin'>('sin');
  const list = useMemo(() => QUAKE_LOSSES(status, infra, hogar).map(({ item, status: st }) => settle(item, st)), [status, infra, hogar]);
  const finish = () => { useGame.setState({ quake: 'done', panel: null }); useGame.getState().setObjective(null); award(BADGES.siniestros, { sector: 'simulacro-sismo', company: 'Simulacro de sismo — Conjunto Los Cerezos', score: 100 }); };
  return (
    <Modal title="Simulacro de sismo en Bogotá" onClose={closePanel} wide>
      {stage === 'quiz' ? (
        <Quiz prompt="Ya estás en el punto de encuentro. Durante el temblor, ¿qué era lo correcto?" onRight={() => setStage('liq')} options={[
          { text: 'Salir corriendo por las escaleras mientras tiembla', ok: false, why: 'Correr durante el sismo causa caídas y golpes. Se evacúa cuando termina el movimiento.' },
          { text: 'Agacharse, cubrirse y sujetarse; evacuar al terminar, sin usar ascensores, hasta el punto de encuentro', ok: true, why: 'Correcto: es el protocolo recomendado. Luego se verifica que todos estén bien y no se regresa hasta que lo autoricen.' },
          { text: 'Ubicarse junto a las ventanas para ver qué pasa', ok: false, why: 'Los vidrios pueden romperse: aléjate de ventanas y objetos que puedan caer.' },
        ]} />
      ) : (
        <>
          <p className="note">El sismo dañó el Conjunto Residencial Los Cerezos. La Ley 675 de 2001 obliga a asegurar los bienes comunes contra incendio y terremoto; los contenidos de cada apartamento son responsabilidad de cada familia (seguro de hogar).</p>
          <div className="sel-row">
            <label>Póliza de bienes comunes: <select value={status} onChange={(e) => setStatus(e.target.value as PolicyStatus)}><option value="vigente">Al día</option><option value="vencida">Vencida</option><option value="sin">No la contrataron</option></select></label>
            <label className="check"><input type="checkbox" checked={infra} onChange={(e) => setInfra(e.target.checked)} /> Valor asegurado desactualizado (infraseguro)</label>
            <label>Seguro de hogar de la familia: <select value={hogar} onChange={(e) => setHogar(e.target.value as 'vigente' | 'sin')}><option value="vigente">Al día</option><option value="sin">No tiene</option></select></label>
          </div>
          <SettlementTable list={list} />
          <ul>
            <li>Sin la póliza de bienes comunes, la reconstrucción se paga con <b>cuotas extraordinarias</b> de todos los propietarios.</li>
            <li>El deducible de terremoto suele ser un porcentaje del valor, por eso parte de la pérdida siempre la asume la copropiedad.</li>
            <li>Las construcciones sismorresistentes (NSR-10) y los simulacros salvan vidas: el seguro solo repara lo material.</li>
          </ul>
          <div className="actions"><button className="btn primary" onClick={finish}>Terminar el simulacro</button></div>
        </>
      )}
    </Modal>
  );
}

// ---------------- Agencia Vivir Seguros: atención de clientes ----------------
export function AgenciaPanel() {
  const [i, setI] = useState(0);
  const [sel, setSel] = useState<Record<string, boolean>>({});
  const [checked, setChecked] = useState(false);
  const [qok, setQok] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  const c = CLIENT_CASES[i];
  const name = (id: string) => (INSURANCE_BY_ID[id]?.name ?? id).split(' — ')[0];
  const evalCase = () => {
    let pts = 0;
    const max = c.required.length * 2 + c.recommended.length + c.notRelevant.length;
    c.required.forEach((r) => { if (sel[r]) pts += 2; });
    c.recommended.forEach((r) => { if (sel[r]) pts += 1; });
    c.notRelevant.forEach((r) => { if (!sel[r]) pts += 1; });
    return Math.round((pts / max) * 100);
  };
  const next = () => {
    const sc = evalCase();
    const all = [...scores, sc];
    setScores(all);
    if (i + 1 < CLIENT_CASES.length) { setI(i + 1); setSel({}); setChecked(false); setQok(false); }
    else {
      const avg = Math.round(all.reduce((a, b) => a + b, 0) / all.length);
      if (avg >= 70) award(BADGES.asesor, { sector: 'agencia', company: 'Agencia Vivir Seguros — asesoría a clientes', score: avg });
      useGame.getState().showBanner('ASESORÍA TERMINADA', `Promedio: ${avg}/100`, avg >= 70 ? 'passed' : 'retry');
      closePanel();
    }
  };
  return (
    <Modal title={`Agencia Vivir Seguros · Cliente ${i + 1} de ${CLIENT_CASES.length}: ${c.name}`} onClose={closePanel} wide>
      <p className="note">{c.profile}</p>
      <p><b>Necesidades:</b> {c.needs.join(' · ')}</p>
      <p className="small">Elige los ramos que recomendarías (los obligatorios y los esenciales primero). Vivir Seguros asesora y compara entre aseguradoras.</p>
      <div className="chips pick-chips">{c.options.map((o) => (
        <label key={o} className={'chip ' + (checked ? (c.required.includes(o) ? 'req' : c.recommended.includes(o) ? 'rec' : 'no') : '') + (sel[o] ? ' on' : '')}>
          <input type="checkbox" checked={!!sel[o]} disabled={checked} onChange={(e) => setSel({ ...sel, [o]: e.target.checked })} /> {name(o)}
        </label>
      ))}</div>
      {!checked ? <div className="actions"><button className="btn primary" onClick={() => setChecked(true)}>Revisar con el asesor senior</button></div> : (
        <>
          <p><b>Resultado: {evalCase()}/100.</b> Prioridades de este caso: {c.required.map(o=>name(o)+' ('+insuranceClass(o)+')').join(', ')}. Recomendables: {c.recommended.map(name).join(', ') || '—'}. No aplican: {c.notRelevant.map(name).join(', ')}.</p>
          {!qok ? <Quiz prompt={c.question.prompt} options={c.question.options} onRight={() => setQok(true)} /> : (
            <>
              <p className="ok-text">✔ {c.closing}</p>
              <div className="actions"><button className="btn primary" onClick={next}>{i + 1 < CLIENT_CASES.length ? 'Siguiente cliente' : 'Terminar la jornada'}</button></div>
            </>
          )}
        </>
      )}
      <p className="muted small">Ejercicio educativo: una asesoría real considera más información y la oferta de cada aseguradora.</p>
    </Modal>
  );
}

// ---------------- Mi protección personal ----------------
export function ProteccionPanel() {
  const [sel, setSel] = useState<Record<string, boolean>>({ eps: true, arl: true, soat: true });
  const [run, setRun] = useState(false);
  const monthly = PERSONAL_COVERS.filter((c) => sel[c.id]).reduce((a, c) => a + c.monthly, 0);
  const results = LIFE_EVENTS.map((e) => ({ e, covered: e.coveredBy.some((id) => sel[id]) }));
  const out = results.filter((r) => !r.covered).reduce((a, r) => a + r.e.cost, 0);
  return (
    <Modal title="Mi protección personal" onClose={closePanel} wide>
      <p className="note">Arma tu protección y simula un año con algunos imprevistos. Valores ilustrativos; las primas reales dependen de la edad, la aseguradora y el plan.</p>
      <div className="cover-list">{PERSONAL_COVERS.map((c) => (
        <label key={c.id} className="check"><input type="checkbox" checked={!!sel[c.id]} onChange={(e) => { setSel({ ...sel, [c.id]: e.target.checked }); setRun(false); }} /> {c.label} <span className="muted small">{c.mandatory ?? `${cop(c.monthly)} al mes`}</span></label>
      ))}</div>
      <p>Costo voluntario: <b>{cop(monthly)} al mes</b> ({cop(monthly * 12)} al año).</p>
      <div className="actions"><button className="btn primary" onClick={() => setRun(true)}>Simular un año</button></div>
      {run && (
        <>
          <table className="grades settle"><thead><tr><th>Imprevisto</th><th>Costo</th><th>¿Protegido?</th></tr></thead><tbody>
            {results.map(({ e, covered }) => <tr key={e.id} className={covered ? 'cov' : 'nocov'}><td><b>{e.title}</b><div className="small reason">{e.note}</div></td><td className="num">{cop(e.cost)}</td><td>{covered ? '✔ Sí' : '✖ Lo pagas tú'}</td></tr>)}
          </tbody></table>
          <p><b>Pagaste de tu bolsillo: {cop(out)}</b> · Pagaste en seguros voluntarios: {cop(monthly * 12)}.</p>
          <p className="small">La protección adecuada depende de tus riesgos y tu presupuesto. Un asesor te ayuda a priorizar: primero lo obligatorio, luego lo que más daño haría a tus finanzas.</p>
        </>
      )}
    </Modal>
  );
}
