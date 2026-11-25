// Interfaz de la escuela de conducción: velocímetro, avisos de infracción (no bloquean la vista),
// documentos del vehículo, oficina de seguros (SOAT y seguro de autos genérico), retén e informe.
import { useEffect, useRef, useState } from 'react';
import { Modal, closePanel } from './common';
import { useGame } from '../game/store';
import { world, input } from '../game/world';
import { INFRACTIONS, lessonScore } from '../game/driving';
import { exitCar } from '../scene/PlayerCar';
import { sfx } from '../game/audio';
import { DISCLAIMER } from '../game/content/insurance';
import { METRO_STATIONS, STATION_BY_ID } from '../game/metro';
import { rideState, RIDE_SECONDS } from '../scene/MetroRide';
import { INSURERS, INSURER_BY_ID, INSURERS_NOTE, lineName } from '../game/content/insurers';

const VEHICLE = { placa: 'VSG-123', clase: 'Automóvil particular', modelo: '2021', cilindraje: '1.600 cc', servicio: 'Particular' };

/** Velocímetro, señal de límite e indicadores (cinturón, luces, direccionales). */
export function DriveHUD() {
  const [s, setS] = useState({ inCar: false, kmh: 0, limit: 50, belt: false, lights: false, signal: 'none', rev: false });
  const blink = useRef(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      const d = world.drive;
      blink.current++;
      setS({ inCar: d.inCar, kmh: Math.round(Math.abs(d.speed) * 3.6), limit: world.limit, belt: d.belt, lights: d.lights, signal: d.signal, rev: d.speed < -0.2 });
    }, 120);
    return () => window.clearInterval(id);
  }, []);
  if (!s.inCar) return null;
  const over = s.kmh > s.limit + 4;
  const on = blink.current % 4 < 2;
  return (
    <div className="drivehud" aria-label="Tablero del vehículo">
      <div className="limit-sign" title="Límite de velocidad"><span>{s.limit}</span></div>
      <div className={'speedo ' + (over ? 'over' : '')}>
        <b>{s.kmh}</b><small>km/h</small>
        <i>{s.rev ? 'R' : s.kmh === 0 ? 'N' : 'D'}</i>
      </div>
      <div className="dash-icons">
        <span className={'di ' + (s.signal === 'left' && on ? 'blink' : '')} title="Direccional izquierda (Z)">◀</span>
        <span className={'di ' + (s.belt ? 'ok' : 'bad')} title="Cinturón (B)">🔒{s.belt ? '' : '!'}</span>
        <span className={'di ' + (s.lights ? 'ok' : '')} title="Luces (L)">💡</span>
        <span className={'di ' + (s.signal === 'right' && on ? 'blink' : '')} title="Direccional derecha (C)">▶</span>
      </div>
    </div>
  );
}

/** Aviso de infracción: explica el error y la norma. Se oculta solo (8 s) y se puede cerrar. */
export function InfractionBanner() {
  const inf = useGame((s) => s.infraction);
  const panel = useGame((s) => s.panel);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!inf) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 8000);
    return () => clearTimeout(t);
  }, [inf?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!inf || !show || panel) return null;
  const info = INFRACTIONS[inf.code];
  return (
    <div className="infraction" role="alert" key={inf.id}>
      <div className="inf-head"><span className="inf-icon">⚠</span><b>{info.title}</b><span className="inf-pts">−{info.points}</span>
        <button className="x" onClick={() => setShow(false)} aria-label="Cerrar aviso">✕</button></div>
      <div className="inf-detail">{inf.detail}</div>
      <div className="inf-why"><b>¿Por qué?</b> {info.why}</div>
      <div className="inf-norm">{info.norm}</div>
    </div>
  );
}

/** Controles táctiles adicionales cuando se conduce. */
export function DriveTouch() {
  const [inCar, setInCar] = useState(false);
  useEffect(() => { const id = window.setInterval(() => setInCar(world.drive.inCar), 250); return () => window.clearInterval(id); }, []);
  const blocked = useGame((s) => !!s.panel || !!s.dialog);
  if (!inCar || blocked) return null;
  const key = (k: string) => ({
    onPointerDown: (e: React.PointerEvent) => { e.stopPropagation(); input.keys.add(k); },
    onPointerUp: () => input.keys.delete(k), onPointerLeave: () => input.keys.delete(k), onPointerCancel: () => input.keys.delete(k),
  });
  const send = (k: string) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k }));
  return (
    <div className="drive-touch" onPointerDown={(e) => e.stopPropagation()}>
      <button className="tbtn" onClick={() => send('z')} aria-label="Direccional izquierda">◀</button>
      <button className="tbtn" onClick={() => send('b')} aria-label="Cinturón">🔒</button>
      <button className="tbtn" onClick={() => send('l')} aria-label="Luces">💡</button>
      <button className="tbtn" onClick={() => send('c')} aria-label="Direccional derecha">▶</button>
      <button className="tbtn brake" {...key(' ')} aria-label="Freno">⏹</button>
      <button className="tbtn" onClick={() => exitCar()} aria-label="Bajar del vehículo">🚪</button>
    </div>
  );
}

function DocRow({ ok, name, detail }: { ok: boolean | null; name: string; detail: string }) {
  return (
    <li className={'docrow ' + (ok === null ? 'na' : ok ? 'ok' : 'bad')}>
      <span className="doc-st">{ok === null ? '–' : ok ? '✔' : '✖'}</span>
      <div><b>{name}</b><div className="muted">{detail}</div></div>
    </li>
  );
}

/** Revisión de documentos antes de conducir. */
export function DocsPanel() {
  const drive = useGame((s) => s.drive);
  const close = () => {
    const st = useGame.getState();
    if (st.drive.lesson === 'active' && st.drive.step === 'documentos') st.setLessonStep(st.drive.soat ? 'subir' : 'oficina');
    closePanel();
  };
  return (
    <Modal title="Documentos para conducir en Colombia" onClose={close} footer={<button className="btn primary" onClick={close}>{drive.soat ? 'Todo en regla: ir al vehículo' : 'Entendido: ir a comprar el SOAT'}</button>}>
      <p className="note">Vehículo de práctica: {VEHICLE.clase} · placa {VEHICLE.placa} · modelo {VEHICLE.modelo} · {VEHICLE.cilindraje}.</p>
      <ul className="doclist">
        <DocRow ok name="Licencia de conducción (categoría B1)" detail="Vigente. Autoriza conducir automóviles particulares." />
        <DocRow ok name="Licencia de tránsito (tarjeta de propiedad)" detail="Identifica el vehículo y a su propietario." />
        <DocRow ok={drive.soat && !drive.soatFake} name="SOAT — Seguro Obligatorio de Accidentes de Tránsito" detail={drive.soatFake ? 'Consulta en el RUNT: NO REGISTRA SOAT VIGENTE. El documento que compraste en la calle es falso: no tienes cobertura.' : drive.soat ? 'Vigente por un año: verificado en el RUNT. Renuévalo antes del vencimiento.' : 'VENCIDO. Sin SOAT vigente no se puede circular: multa e inmovilización del vehículo.'} />
        <DocRow ok={null} name="Revisión técnico-mecánica y de emisiones" detail="No aplica todavía: los vehículos particulares nuevos la presentan a partir del 6.º año de matriculados." />
        <DocRow ok name="Documento de identidad (cédula)" detail="Para identificarte ante la autoridad de tránsito." />
      </ul>
      <p className="muted small">Las autoridades pueden verificar licencias, SOAT y revisión técnico-mecánica en el RUNT. Conserva los documentos vigentes y a la mano. {DISCLAIMER}</p>
    </Modal>
  );
}

/** Portafolio de una aseguradora ficticia (ramos de la biblioteca genérica). */
function Portfolio({ id }: { id: string }) {
  const ins = INSURER_BY_ID[id];
  return (
    <details className="portfolio">
      <summary>Portafolio de {ins.name}</summary>
      <p className="muted small">{ins.profile}</p>
      <div className="chips">{ins.lines.map((l) => <span key={l} className="chip">{lineName(l)}</span>)}</div>
    </details>
  );
}

/** Oficina de seguros: compra del SOAT y oferta de un seguro de autos voluntario de la aseguradora ficticia visitada. */
export function SegurosPanel() {
  const drive = useGame((s) => s.drive);
  const setDrive = useGame((s) => s.setDrive);
  const ins = INSURER_BY_ID[useGame((s) => s.insurerId)] ?? INSURER_BY_ID.ceiba;
  const [stage, setStage] = useState<'nosoat' | 'soat' | 'oferta' | 'listo'>(!ins.soat ? 'nosoat' : drive.soat ? (drive.autoPolicy === null && ins.autos ? 'oferta' : 'listo') : 'soat');
  const done = () => {
    const st = useGame.getState();
    if (st.drive.soat && st.drive.lesson === 'active' && (st.drive.step === 'oficina' || st.drive.step === 'documentos' || st.drive.step === 'instructor')) st.setLessonStep('subir');
    closePanel();
  };
  const sellers = INSURERS.filter((i) => i.soat);
  return (
    <Modal title={ins.name} onClose={done} wide>
      <p className="note">Vehículo: {VEHICLE.clase} · placa {VEHICLE.placa} · modelo {VEHICLE.modelo} · {VEHICLE.cilindraje}. Te atiende: {ins.advisor.name}.</p>
      {stage === 'nosoat' && (
        <>
          <h3>Esta aseguradora no expide SOAT</h3>
          <p>{ins.profile}</p>
          <p>Puedes adquirir el SOAT en: <b>{sellers.map((i) => i.name).join(', ')}</b>. Todas están en esta misma calle.</p>
          <div className="actions"><button className="btn primary" onClick={done}>Entendido</button></div>
        </>
      )}
      {stage === 'soat' && (
        <>
          <h3>SOAT — obligatorio</h3>
          <div className="two-col">
            <div><h4>Qué atiende</h4><ul>
              <li>Atención médica, quirúrgica, farmacéutica y hospitalaria de las víctimas de un accidente de tránsito.</li>
              <li>Indemnización por incapacidad permanente y por muerte, y gastos funerarios.</li>
              <li>Gastos de transporte de las víctimas al centro de atención.</li>
              <li>Protege a conductor, pasajeros y peatones, en los términos y topes que fija la normativa.</li>
            </ul></div>
            <div><h4>Qué NO cubre</h4><ul>
              <li>Daños materiales al propio vehículo.</li>
              <li>Daños a otros vehículos, bienes o propiedades de terceros.</li>
              <li>Hurto del vehículo.</li>
              <li>No reemplaza la conducción segura ni la prevención.</li>
            </ul></div>
          </div>
          <p className="muted small">La tarifa del SOAT está regulada y es la misma en cualquier aseguradora autorizada para el mismo tipo de vehículo. En esta simulación no se muestran precios.</p>
          <div className="actions"><button className="btn primary" onClick={() => { setDrive({ soat: true, soatFake: false }); sfx('success'); useGame.getState().toast(`SOAT expedido por ${ins.short} y vigente ✔`, 'ok'); setStage(ins.autos && useGame.getState().drive.autoPolicy === null ? 'oferta' : 'listo'); }}>Comprar SOAT (obligatorio)</button></div>
        </>
      )}
      {stage === 'oferta' && (
        <>
          <h3>Seguro de autos — voluntario</h3>
          <p>«Ya tienes tu SOAT. Te cuento sobre el <b>seguro de autos voluntario de {ins.name}</b>, que complementa al SOAT protegiendo tu vehículo y tu patrimonio.»</p>
          <div className="two-col">
            <div><h4>Coberturas habituales (según la póliza)</h4><ul>
              <li>Responsabilidad civil extracontractual: daños a bienes y lesiones a terceros.</li>
              <li>Pérdida parcial o total por daños al vehículo.</li>
              <li>Pérdida parcial o total por hurto.</li>
              <li>Asistencia en viaje (grúa, conductor elegido, etc., según el plan).</li>
              {(ins.autoNotes ?? []).map((n) => <li key={n}><i>{n}</i></li>)}
            </ul></div>
            <div><h4>Lo que debes revisar</h4><ul>
              <li>Deducibles: la parte de cada pérdida que asumes tú.</li>
              <li>Exclusiones: por ejemplo, conducir bajo efectos del alcohol, sin licencia o con un uso distinto al declarado.</li>
              <li>Valor asegurado, vigencia y condiciones de la póliza.</li>
              <li>Compara: otras aseguradoras con seguro de autos son {INSURERS.filter((i) => i.autos && i.id !== ins.id).map((i) => i.short).join(', ')}.</li>
            </ul></div>
          </div>
          <p className="muted small">Ficha educativa genérica de una aseguradora ficticia: no corresponde a un producto real ni garantiza coberturas. Como intermediario, un asesor de seguros te ayuda a comparar alternativas.</p>
          <div className="actions">
            <button className="btn" onClick={() => { setDrive({ autoPolicy: false }); setStage('listo'); }}>Ahora no, gracias</button>
            <button className="btn primary" onClick={() => { setDrive({ autoPolicy: true }); sfx('success'); setStage('listo'); }}>Me interesa: solicitar asesoría</button>
          </div>
        </>
      )}
      {stage === 'listo' && (
        <>
          <h3>¡Listo!</h3>
          <ul className="doclist">
            <DocRow ok={drive.soat} name="SOAT" detail={drive.soat ? 'Vigente. Obligatorio para circular.' : 'Pendiente.'} />
            <DocRow ok={drive.autoPolicy ? true : null} name="Seguro de autos voluntario" detail={drive.autoPolicy ? 'Solicitud de asesoría registrada (simulación).' : 'No contratado. Es voluntario.'} />
          </ul>
          <p className="muted small">Recuerda: el seguro transfiere parte del riesgo financiero, pero no evita el accidente. La prevención es lo primero.</p>
          <div className="actions"><button className="btn primary" onClick={done}>Volver al vehículo</button></div>
        </>
      )}
      <Portfolio id={ins.id} />
      <p className="muted small">{INSURERS_NOTE}</p>
    </Modal>
  );
}

/** Comparador de las aseguradoras ficticias del juego. */
export function InsurersPanel() {
  const [sel, setSel] = useState<string>(INSURERS[0].id);
  const ins = INSURER_BY_ID[sel];
  return (
    <Modal title="Aseguradoras de la ciudad (ficticias)" onClose={closePanel} wide>
      <p className="note">{INSURERS_NOTE}</p>
      <div className="ins-tabs" role="tablist">
        {INSURERS.map((i) => (
          <button key={i.id} role="tab" aria-selected={sel === i.id} className={'ins-tab ' + (sel === i.id ? 'on' : '')} style={{ borderColor: i.color }} onClick={() => setSel(i.id)}>
            <span className="sw" style={{ background: i.color }} />{i.short}
          </button>
        ))}
      </div>
      <h3 style={{ color: ins.color }}>{ins.name}</h3>
      <p>{ins.profile}</p>
      <p className="small"><b>SOAT:</b> {ins.soat ? 'sí lo expide' : 'no lo expide'} · <b>Seguro de autos:</b> {ins.autos ? 'sí' : 'no'}</p>
      <div className="chips">{ins.lines.map((l) => <span key={l} className="chip">{lineName(l)}</span>)}</div>
      <table className="grades" style={{ marginTop: 12 }}>
        <caption>Comparativo de ramos por aseguradora</caption>
        <thead><tr><th>Ramo</th>{INSURERS.map((i) => <th key={i.id}>{i.short}</th>)}</tr></thead>
        <tbody>
          {['soat', 'autos', 'arl', 'vida-individual', 'salud', 'hogar', 'multirriesgo', 'cumplimiento', 'rce', 'trc', 'ciber'].map((l) => (
            <tr key={l}><td>{lineName(l).split(' — ')[0]}</td>{INSURERS.map((i) => <td key={i.id}>{i.lines.includes(l) ? '✔' : '–'}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">{DISCLAIMER}</p>
    </Modal>
  );
}

const RETEN_DOCS = [
  { id: 'licCond', name: 'Licencia de conducción', need: true },
  { id: 'licTran', name: 'Licencia de tránsito', need: true },
  { id: 'soat', name: 'SOAT vigente', need: true },
  { id: 'cedula', name: 'Cédula de ciudadanía', need: true },
  { id: 'rtm', name: 'Certificado de revisión técnico-mecánica', need: false, note: 'No aplica: el vehículo tiene menos de 6 años de matriculado.' },
  { id: 'poliza', name: 'Póliza de seguro de autos voluntario', need: false, note: 'Es voluntaria: no es exigible en un control.' },
  { id: 'factura', name: 'Factura de compra del vehículo', need: false, note: 'No es un documento de porte obligatorio.' },
];

/** Retén: verificación de documentos y prueba de alcoholemia. */
export function RetenPanel() {
  const drive = useGame((s) => s.drive);
  const [stage, setStage] = useState<'docs' | 'alcohol' | 'fin'>('docs');
  const [sel, setSel] = useState<Record<string, boolean>>({});
  const [checked, setChecked] = useState(false);
  const [blow, setBlow] = useState(0);
  const blowing = useRef<number | null>(null);
  const correct = RETEN_DOCS.every((d) => !!sel[d.id] === d.need);
  const finish = () => {
    const st = useGame.getState();
    st.setDrive({ retenOk: drive.soat && !drive.soatFake });
    if (st.drive.lesson === 'active') st.setLessonStep('regreso');
    closePanel();
  };
  useEffect(() => () => { if (blowing.current) window.clearInterval(blowing.current); }, []);
  const startBlow = () => {
    if (blowing.current || blow >= 100) return;
    blowing.current = window.setInterval(() => setBlow((b) => { const n = Math.min(100, b + 100 / 30); if (n >= 100 && blowing.current) { window.clearInterval(blowing.current); blowing.current = null; sfx('success'); } return n; }), 100);
  };
  const stopBlow = () => { if (blowing.current && blow < 100) { window.clearInterval(blowing.current); blowing.current = null; } };
  return (
    <Modal title="Control de tránsito" onClose={stage === 'fin' ? finish : undefined} wide>
      {stage === 'docs' && (
        <>
          <p><b>Agente Ramírez:</b> «Buenos días, control de tránsito. Por favor, apague el motor y preséntenos sus documentos.»</p>
          <p className="muted">Selecciona los documentos que debes presentar:</p>
          <ul className="doclist pick">
            {RETEN_DOCS.map((d) => (
              <li key={d.id} className={'docrow ' + (checked ? (!!sel[d.id] === d.need ? 'ok' : 'bad') : '')}>
                <label><input type="checkbox" checked={!!sel[d.id]} onChange={(e) => { setSel({ ...sel, [d.id]: e.target.checked }); setChecked(false); }} /> <b>{d.name}</b></label>
                {checked && d.note && <div className="muted small">{d.note}</div>}
                {checked && d.id === 'soat' && !drive.soat && <div className="muted small">Tu SOAT está vencido.</div>}
              </li>
            ))}
          </ul>
          {checked && !correct && <p className="warn-text">Revisa la selección: presenta licencia de conducción, licencia de tránsito, SOAT y cédula. La revisión técnico-mecánica aplica solo cuando el vehículo la requiere.</p>}
          {checked && correct && drive.soatFake && <p className="warn-text"><b>Agente (consulta el RUNT):</b> «La placa VSG-123 no registra SOAT vigente. Este documento es falso. Usted circula sin SOAT: multa e inmovilización del vehículo, y el uso de un documento falso puede tener consecuencias penales. Si hubiera un accidente, la víctima sería atendida por la ADRES y le cobrarían todo a usted. Compre el SOAT solo en canales autorizados y verifíquelo en el RUNT.»</p>}
          {checked && correct && !drive.soat && <p className="warn-text"><b>Agente:</b> «Su SOAT no está vigente. Conducir sin SOAT es una infracción: se impone multa y el vehículo puede ser inmovilizado. En la vida real no podría continuar.»</p>}
          <div className="actions">
            {!checked || !correct
              ? <button className="btn primary" onClick={() => setChecked(true)}>Entregar documentos</button>
              : <button className="btn primary" onClick={() => setStage('alcohol')}>Continuar</button>}
          </div>
        </>
      )}
      {stage === 'alcohol' && (
        <>
          <p><b>Agente Torres:</b> «Vamos a realizar la prueba de alcoholemia. Sople de forma continua por la boquilla hasta que el equipo lo indique.»</p>
          <div className="alco">
            <div className="alco-bar"><div style={{ width: blow + '%' }} /></div>
            {blow < 100
              ? <button className="btn primary big" onPointerDown={startBlow} onPointerUp={stopBlow} onPointerLeave={stopBlow} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') startBlow(); }} onKeyUp={stopBlow}>Mantén presionado para soplar</button>
              : <div className="alco-res">Resultado: <b>0 mg de etanol / 100 ml de sangre</b> — NEGATIVO ✔</div>}
          </div>
          <table className="grades">
            <caption>Grados de alcoholemia (Ley 1696 de 2013)</caption>
            <thead><tr><th>Grado</th><th>mg de etanol / 100 ml de sangre</th></tr></thead>
            <tbody>
              <tr><td>Grado cero</td><td>20 – 39</td></tr>
              <tr><td>Primer grado</td><td>40 – 99</td></tr>
              <tr><td>Segundo grado</td><td>100 – 149</td></tr>
              <tr><td>Tercer grado</td><td>150 o más</td></tr>
            </tbody>
          </table>
          <p className="muted small">Desde el grado cero hay sanciones: multa, suspensión de la licencia e inmovilización del vehículo, más severas según el grado y la reincidencia. Negarse a la prueba también se sanciona. Si vas a beber, no conduzcas.</p>
          <div className="actions"><button className="btn primary" disabled={blow < 100} onClick={() => setStage('fin')}>Continuar</button></div>
        </>
      )}
      {stage === 'fin' && (
        <>
          <p><b>Agente Ramírez:</b> {drive.soat ? '«Todo en orden. Gracias por su colaboración, siga con precaución y respete los límites de velocidad.»' : '«Prueba negativa, pero recuerde: sin SOAT vigente el vehículo debe ser inmovilizado. Regularice su situación.»'}</p>
          <div className="actions"><button className="btn primary" onClick={finish}>Continuar el recorrido</button></div>
        </>
      )}
    </Modal>
  );
}

/** Informe de la lección de conducción. */
export function DriveReportPanel() {
  const drive = useGame((s) => s.drive);
  const score = drive.score ?? lessonScore(drive.infractions);
  const passed = score >= 80 && drive.retenOk;
  const grouped = drive.infractions.reduce<Record<string, { n: number; detail: string }>>((a, r) => { a[r.id] = { n: (a[r.id]?.n ?? 0) + 1, detail: r.detail }; return a; }, {});
  return (
    <Modal title="Informe de conducción" onClose={closePanel} wide footer={<button className="btn primary" onClick={closePanel}>Cerrar</button>}>
      <div className="drive-score"><b className={passed ? 'ok' : 'bad'}>{score}/100</b><span>{passed ? 'Lección superada · insignia «Conductor Responsable»' : 'Practica de nuevo con el instructor para superar la lección (mínimo 80 y retén atendido).'}</span></div>
      <p className="muted">Mejor puntaje: {drive.bestScore ?? score}/100 · SOAT: {drive.soat ? 'vigente' : 'vencido'} · Retén: {drive.retenOk ? 'atendido correctamente' : 'no superado'}</p>
      {Object.keys(grouped).length === 0
        ? <p>¡Sin infracciones! Excelente conducción preventiva.</p>
        : (
          <ul className="inf-list">
            {Object.entries(grouped).map(([id, g]) => {
              const info = INFRACTIONS[id as keyof typeof INFRACTIONS];
              return <li key={id}><b>{info.title}</b> ×{g.n} <span className="muted">(−{info.points} c/u)</span><div>{info.why}</div><div className="muted small">{info.norm}</div></li>;
            })}
          </ul>
        )}
      <p className="muted small">{DISCLAIMER}</p>
    </Modal>
  );
}

/** Elección de destino al abordar el metro. */
export function MetroDestPanel() {
  const current = useGame((s) => s.metroStation);
  const go = (to: string) => { useGame.setState({ panel: null, metroRide: { from: current, to } }); };
  return (
    <Modal title="Metro · Línea 1 — ¿A qué estación viajas?" onClose={closePanel}>
      <p className="note">Estás en la estación <b>{STATION_BY_ID[current]?.name}</b>. Recuerda: deja salir antes de entrar, avanza al interior del vagón y sujétate de las barras.</p>
      <div className="menu-col">
        {METRO_STATIONS.filter((st) => st.id !== current).map((st) => (
          <button key={st.id} className="btn primary" onClick={() => go(st.id)}>🚇 {st.name} <small style={{ opacity: 0.8 }}>· cerca de: {st.near}</small></button>
        ))}
        <button className="btn" onClick={closePanel}>Seguir en el andén</button>
      </div>
    </Modal>
  );
}

/** Indicador del viaje en metro: próxima estación, tiempo restante y progreso. */
export function MetroRideHUD() {
  const riding = useGame((s) => !!s.metroRide);
  const [v, setV] = useState({ t: 0, next: '', stop: '' as string | null, stopped: false });
  useEffect(() => {
    if (!riding) return;
    const id = window.setInterval(() => setV({ t: rideState.t, next: rideState.next, stop: rideState.stopName, stopped: rideState.stopped }), 250);
    return () => window.clearInterval(id);
  }, [riding]);
  if (!riding) return null;
  const left = Math.max(0, Math.ceil(RIDE_SECONDS - v.t));
  const nextName = v.t < 39 && v.stop ? v.stop : v.next;
  return (
    <div className="ridehud" role="status" aria-live="polite">
      <div className="ride-top"><span className="ride-line">L1</span><b>{v.stopped ? `Estación ${v.stop}` : `Próxima: ${nextName}`}</b><span className="ride-time">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span></div>
      <div className="ride-bar"><div style={{ width: `${Math.min(100, (v.t / RIDE_SECONDS) * 100)}%` }} /></div>
      <small>Destino: {v.next} · arrastra o usa Q/R para mirar por las ventanas</small>
    </div>
  );
}
