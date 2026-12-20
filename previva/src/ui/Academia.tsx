import { useEffect, useState } from 'react';
import { Modal, closePanel } from './common';
import { useGame } from '../game/store';
import {
  jobs,
  workshops,
  childhood,
  lessons,
  weekIndex,
  insuranceClass,
  nameOf,
  type Lesson,
} from '../game/campus';
import { INSURANCE_BY_ID } from '../game/content/insurance';
import { Diorama } from '../scene/Campus';
import { Budget } from './Budget';
import { Classroom } from './Classroom';
import { levelFromXp, ranks } from '../game/scoring';
import './academia.css';

const tabs = ['Talleres', 'Empresas', 'Primera infancia', 'Presupuesto', 'Aula y equipos', 'Carrera'];
export function CampusLink() {
  return (
    <button className="btn primary campus-link" onClick={() => useGame.getState().openPanel('academia')}>
      Universidad de Prevención
    </button>
  );
}
export function Academia({ webgl }: { webgl: boolean }) {
  const [tab, set] = useState(0);
  const [play, choose] = useState<Lesson | null>(null);
  const marks = useGame((s) => s.campus);
  const xp = useGame((s) => s.xp);
  const lv = levelFromXp(xp);
  const list = [workshops, jobs, [jobs[0], ...childhood]][tab] ?? [];
  const count = lessons.filter((l) => marks?.[l.id] === 100).length;
  const weekly = lessons[weekIndex()];
  const canRender = useGame((s) => s.screen) !== 'textmode' && webgl;
  const begin = (l: Lesson) => {
    choose(l);
    document.querySelector('.academia .modal-body')?.scrollTo(0, 0);
  };
  const complete = (score: number) => {
    if (!play) return;
    const s = useGame.getState();
    const best = Math.max(score, s.campus?.[play.id] ?? 0);
    const campus = { ...s.campus, [play.id]: best };
    const badges = new Set(s.badges);
    if ([jobs[0], ...childhood].every((x) => campus[x.id] === 100)) badges.add('Guardián de la Primera Infancia');
    if (workshops.every((x) => campus[x.id] === 100)) badges.add('Universidad de Prevención');
    if (jobs.every((x) => campus[x.id] === 100)) badges.add('Inspector de empresas');
    useGame.setState({
      campus,
      badges: [...badges],
      xp: s.xp + (score === 100 && s.campus?.[play.id] !== 100 ? 60 : 0),
      history: [
        {
          sector: 'aula-' + play.id,
          company: play.title,
          date: new Date().toISOString(),
          score,
          passed: score === 100,
        },
        ...s.history,
      ].slice(0, 50),
    });
  };
  return (
    <Modal title="Universidad de Prevención" onClose={closePanel} wide className="academia">
      {play ? (
        <Drill key={play.id} lesson={play} webgl={canRender} onFinish={complete} back={() => choose(null)} />
      ) : (
        <>
          <div className="lab-hero">
            <div>
              <small>PREVIVA · NIVEL {lv.level}</small>
              <h3>{lv.rank}</h3>
              {count} de {lessons.length} casos dominados · {xp} XP
            </div>
            <button className="btn" onClick={() => begin(weekly)}>
              Reto semanal · {weekly.title}
            </button>
          </div>
          <div className="lab-row">
            {tabs.map((n, i) => (
              <button
                key={n}
                className={'btn ' + (tab === i ? 'primary' : '')}
                aria-pressed={tab === i}
                onClick={() => set(i)}
              >
                {n}
              </button>
            ))}
          </div>
          {tab < 3 && (
            <>
              <p>
                {tab === 2
                  ? 'Pequeños seguros, grandes cuidados. Resuelve los diez casos sin errores para ganar la insignia Guardián de la Primera Infancia.'
                  : 'Primero controla el peligro. Luego decide cómo proteger a las personas y los bienes. Cada caso perfecto suma 60 XP una sola vez.'}
              </p>
              <div className="lab-cards">
                {list.map((l, i) => (
                  <button key={l.id} onClick={() => begin(l)}>
                    <small>
                      {String(i + 1).padStart(2, '0')} ·{' '}
                      {marks?.[l.id] === 100
                        ? '✓ Dominado'
                        : marks?.[l.id] !== undefined
                          ? 'Reintentar'
                          : 'Disponible'}
                    </small>
                    <b>{l.title}</b>
                    {l.story}
                  </button>
                ))}
              </div>
              {tab === 0 && canRender && (
                <button className="btn" onClick={() => useGame.getState().openPanel('pausas')}>
                  Practicar con Laura y Mateo
                </button>
              )}
            </>
          )}
          {tab === 3 && <Budget />}
          {tab === 4 && <Classroom webgl={canRender} />}
          {tab === 5 && (
            <>
              <h3>Tu carrera en prevención</h3>
              <p>Los niveles son reconocimientos del juego. No acreditan competencia profesional.</p>
              <ol>
                {ranks.map((r, i) => (
                  <li key={r}>
                    {lv.level > i ? '✓ ' : ''}
                    {r} · {i * 300} XP
                  </li>
                ))}
              </ol>
              <button className="btn" onClick={() => begin(lessons[Math.floor(Math.random() * lessons.length)])}>
                Ruleta de casos
              </button>
            </>
          )}
          <p className="note">
            Simulación educativa. Verifica las condiciones reales de cada póliza, la actividad, el vínculo laboral
            y el plan de emergencias del lugar.
          </p>
        </>
      )}
    </Modal>
  );
}

export function Drill({
  lesson: l,
  webgl,
  onFinish,
  back,
  seconds = 0,
}: {
  lesson: Lesson;
  webgl: boolean;
  onFinish: (points: number, errors: string[]) => void;
  back: () => void;
  seconds?: number;
}) {
  const [step, move] = useState(0);
  const [feedback, show] = useState<boolean | null>(null);
  const [mistakes, miss] = useState<string[]>([]);
  const [done, finish] = useState(false);
  const [end, restart] = useState(() => Date.now() + seconds * 1000);
  const [left, time] = useState(seconds);
  const [order, shuffle] = useState(() => Array.from({ length: 3 }, () => Math.random() < 0.5));
  const phases = ['Prevención', 'Protección', 'Verificación'];
  const [ask, right, wrong, why] = [
    [l.story, l.action, l.trap, l.action],
    [
      l.loss + '. ¿Qué protección revisarías primero?',
      nameOf(l.line),
      nameOf(l.wrong),
      insuranceClass(l.line) + '. ' + INSURANCE_BY_ID[l.line].risks,
    ],
    [
      '¿Qué comprobarías antes de dar el caso por resuelto?',
      l.evidence,
      'Dar por hecho que el nombre de la protección basta para garantizar el pago.',
      l.evidence,
    ],
  ][step];
  const expired = !!seconds && left === 0;
  const grade = Math.round((100 * (3 - mistakes.length)) / 3);
  useEffect(() => {
    if (!seconds || done) return;
    const id = setInterval(() => time(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 250);
    return () => clearInterval(id);
  }, [end, done, seconds]);
  useEffect(() => {
    if (expired && !done) {
      finish(true);
      onFinish(0, [...mistakes, 'Tiempo']);
    }
  }, [expired, done, onFinish, mistakes]);
  function next() {
    if (seconds && Date.now() >= end) {
      time(0);
      return;
    }
    if (!feedback) {
      show(null);
      return;
    }
    if (step < 2) {
      move(step + 1);
      show(null);
      return;
    }
    finish(true);
    onFinish(grade, mistakes);
  }
  return (
    <div className="lab-drill">
      {webgl && <Diorama lesson={l} ok={step > 0 || feedback === true} failed={feedback === false} />}
      <section>
        <small>
          {l.title} {seconds > 0 && !done ? ' · ' + left + ' s' : ''}
        </small>
        {done ? (
          <>
            <h3>
              {expired ? 'Tiempo agotado' : grade === 100 ? '¡Caso dominado!' : 'Practica otra vez'} ·{' '}
              {expired ? 0 : grade}/100
            </h3>
            <p>
              {expired
                ? 'El equipo puede iniciar otro turno.'
                : mistakes.length
                  ? 'Repasa ' + mistakes.join(', ') + '. Cuenta la primera respuesta de cada etapa.'
                  : 'Identificaste el control, la protección y la evidencia.'}
            </p>
            <p>{l.evidence}</p>
            {!seconds && (
              <button
                className="btn primary"
                onClick={() => {
                  finish(false);
                  move(0);
                  show(null);
                  miss([]);
                  restart(Date.now());
                  shuffle(order.map((x) => !x));
                }}
              >
                Volver a intentar
              </button>
            )}
          </>
        ) : (
          <>
            <h3>
              {step + 1} / 3 · {phases[step]}
            </h3>
            <p>{ask}</p>
            {feedback === null ? (
              (order[step] ? [right, wrong] : [wrong, right]).map((v) => (
                <button
                  key={v}
                  className="btn lab-answer"
                  onClick={() => {
                    if (seconds && Date.now() >= end) {
                      time(0);
                      return;
                    }
                    if (v !== right && !mistakes.includes(phases[step])) miss([...mistakes, phases[step]]);
                    show(v === right);
                  }}
                >
                  {v}
                </button>
              ))
            ) : (
              <>
                <p role="status" className={feedback ? 'lab-result' : 'warn-box'}>
                  <b>{feedback ? 'Bien. ' : step === 0 ? 'Actividad detenida. ' : 'Revisa tu decisión. '}</b>
                  {!feedback && step === 0
                    ? 'Se mantiene la exposición. El equipo no puede continuar hasta corregirla. '
                    : ''}
                  {!feedback && step === 1 ? (
                    <>
                      {nameOf(l.wrong)} se refiere a {INSURANCE_BY_ID[l.wrong].risks} Para este daño revisa{' '}
                      {nameOf(l.line)}.{' '}
                    </>
                  ) : null}
                  {why}
                </p>
                <button className="btn primary" onClick={next}>
                  {!feedback ? 'Corregir' : step === 2 ? 'Ver resultado' : 'Siguiente'}
                </button>
              </>
            )}
          </>
        )}
        <button className="btn" onClick={back}>
          {seconds ? 'Volver al aula' : 'Volver a los casos'}
        </button>
      </section>
    </div>
  );
}
