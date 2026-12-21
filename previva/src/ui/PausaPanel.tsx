import { Laura } from '../scene/Laura';
import {
  perfiles,
  programa,
  sentado,
  alterna,
  etapas,
  guia,
  registro,
  soportes,
  type Etapa,
} from '../game/rutinas';
import type { Demostracion } from '../scene/rutinaPose';
import clip0 from '../art/pausas/0.mp3';
import clip1 from '../art/pausas/1.mp3';
import clip2 from '../art/pausas/2.mp3';
import clip3 from '../art/pausas/3.mp3';
import clip4 from '../art/pausas/4.mp3';
import clip5 from '../art/pausas/5.mp3';
import clip6 from '../art/pausas/6.mp3';
import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Human, type HumanLook } from '../scene/Human';
import { useGame } from '../game/store';
import { world } from '../game/world';
import { ALL_CITIES } from '../game/content/capitals';
import { cuidado, ejercicios, insignia, pauta, premio, ronda, segundos } from '../game/pausas';
import { currentCity } from './BaqUI';
import { Modal, closePanel } from './common';
import './pausa.css';

const laura: HumanLook = {
  body: 'f',
  hairStyle: 'recogido',
  skin: '#b47650',
  shirt: '#007662',
  pants: '#143448',
  outfit: 'casual',
};
const intro = '¡Hola! Soy Laura. ¿Hacemos una pausa juntos? ' + pauta + ' ' + cuidado;
const pregunta =
  '¡Muy bien! Ahora, una pregunta. Según la guía de esta misión, ¿cada cuánto conviene hacer una pausa activa durante el trabajo?';

const final = '¡Lo lograste! Gracias por compartir esta pausa con nosotros. ' + pauta;
const clips = new Map([
  [intro, clip0],
  [pregunta, clip4],
  [pauta, clip5],
  [final, clip6],
  ...ejercicios.map((m, i): [string, string] => [m.titulo + '. ' + m.voz, [clip1, clip2, clip3][i]]),
]);

const archivos = import.meta.glob<string>('../art/pausas/guia/*.mp3', { eager: true, import: 'default' });
function addClip(id: string, text: string) {
  clips.set(text, archivos['../art/pausas/guia/' + id + '.mp3']);
}
for (const e of etapas) {
  addClip(e.id, e.voz);
  if (e.silla) addClip(e.id + '-s', e.silla);
}
const avisos = {
  lado: 'Mantén el lado derecho, sin forzar.',
  cambio: 'Vuelve despacio al centro. Pasamos al otro lado.',
  soltar: 'Ahora relaja y respira.',
  parpadea: 'Parpadea suavemente y relaja la mirada.',
  lejos: 'Vuelve a mirar a lo lejos.',
  contar: 'Sigue alternando y cuenta hasta diez.',
  mismo: 'Ahora toca la rodilla del mismo lado.',
  atras: 'Cruza otra vez y cuenta hacia atrás.',
  tomar: 'Toma aire.',
  soltarAire: 'Suelta el aire.',
};
for (const [id, text] of Object.entries(avisos)) addClip(id, text);
function aviso(e: Etapa, silla: boolean, t: number) {
  if (alterna(e.id, silla))
    return t === 15 ? avisos.lado : t === 30 ? avisos.cambio : t === 50 ? avisos.soltar : null;
  if (e.id === 'aire' && t >= 10) return t % 10 === 0 ? avisos.tomar : t % 10 === 4 ? avisos.soltarAire : null;
  if (e.id === 'vista' && !silla) return t === 20 ? avisos.parpadea : t === 40 ? avisos.lejos : null;
  if (e.id === 'cruce' && !silla)
    return t === 15 ? avisos.contar : t === 30 ? avisos.mismo : t === 45 ? avisos.atras : null;
}
function texto(e: Etapa, silla: boolean) {
  return (silla && e.silla) || e.voz;
}
function Reloj({ s }: { s: number }) {
  return (
    <>
      {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}
    </>
  );
}
function Apoyo() {
  return (
    <group position={[0, 0, 0.45]}>
      <mesh position={[0, 1, 0]}>
        <boxGeometry args={[0.73, 0.045, 0.05]} />
        <meshStandardMaterial color="#975d36" />
      </mesh>
      {[-0.34, 0.34].map((x) => (
        <mesh key={x} position={[x, 0.5, 0]}>
          <boxGeometry args={[0.038, 1, 0.04]} />
          <meshStandardMaterial color="#34545a" />
        </mesh>
      ))}
    </group>
  );
}
function Silla() {
  return (
    <group position={[0, 0.4, -0.005]}>
      <mesh>
        <boxGeometry args={[0.48, 0.055, 0.45]} />
        <meshStandardMaterial color="#255164" />
      </mesh>
      <mesh position={[0, 0.24, -0.22]}>
        <boxGeometry args={[0.48, 0.49, 0.04]} />
        <meshStandardMaterial color="#255164" />
      </mesh>
      {[-0.19, 0.19].flatMap((x) =>
        [-0.17, 0.17].map((z) => (
          <mesh key={x + ',' + z} position={[x, -0.2, z]}>
            <boxGeometry args={[0.035, 0.4, 0.035]} />
            <meshStandardMaterial color="#344453" />
          </mesh>
        )),
      )}
    </group>
  );
}
export function PausaAcceso() {
  const done = useGame((s) => s.badges.includes(insignia));
  if (world.drive.inCar) return null;
  return (
    <div className="pa-link">
      <div>
        <b>Centro de pausas activas</b>
        <small>{done ? '✓ Misión completada' : 'Misión de bienestar · 60 XP'}</small>
      </div>
      <button className="btn primary" onClick={() => useGame.getState().openPanel('pausas')}>
        {done ? 'Volver a practicar' : 'Iniciar misión'}
      </button>
    </div>
  );
}

function Sala({
  clock,
  demo,
  player,
  preview = false,
  wide = false,
}: {
  clock: { current: number };
  demo?: Demostracion;
  player: { current: HTMLAudioElement | null };
  preview?: boolean;
  wide?: boolean;
}) {
  const seat = demo && sentado(demo.id, demo.silla);
  const rail =
    demo && !seat && ['rodillas', 'talones', 'gemelos', 'planta', 'cadera', 'descarga'].includes(demo.id);
  return (
    <div className={preview ? 'pa-room pa-preview' : 'pa-studio'} aria-label="Laura demuestra el ejercicio en 3D">
      <Canvas dpr={[1, 1.8]} camera={{ position: [0, 1, 4], fov: 26 }} gl={{ alpha: true, antialias: true }}>
        <hemisphereLight intensity={1.65} color="#fffafa" groundColor="#e2d2c3" />
        <directionalLight position={[-3, 4, 4]} intensity={2.05} color="#fff4e9" />
        <directionalLight position={[2, 3, -3]} intensity={2.55} color="#e6ffff" />
        <directionalLight position={[2, 1, 4]} intensity={0.8} />
        <Laura
          wide={wide}
          clock={clock}
          demo={demo}
          preview={preview}
          player={player}
          fallback={<Human key={demo?.id ?? 'base'} faceDetail look={laura} exercise={clock} demo={demo} />}
        />
        <group
          rotation={[
            0,
            seat ? -0.56 : demo && ['rodillas', 'gemelos', 'cadera', 'descarga'].includes(demo.id) ? -0.77 : -0.18,
            0,
          ]}
        >
          {seat && <Silla />}
          {rail && <Apoyo />}
          {Array.from({ length: 12 }, (_, i) => (
            <mesh
              key={i}
              position={[0, 0.001 * i, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[0.53 - i * 0.027, 0.38 - i * 0.021, 1]}
            >
              <circleGeometry args={[1, 48]} />
              <meshBasicMaterial transparent opacity={0.035} color="#151615" depthWrite={false} />
            </mesh>
          ))}
        </group>
      </Canvas>
    </div>
  );
}

function captions(line: string) {
  const parts: string[] = [];
  for (const word of line.split(' ')) {
    const prev = parts[parts.length - 1];
    if (!prev || prev.length + word.length > 68 || (/[.!?]$/.test(prev) && prev.length > 31)) parts.push(word);
    else parts[parts.length - 1] += ' ' + word;
  }
  return parts;
}
export function PausaPanel() {
  const [phase, setPhase] = useState<'intro' | 'play' | 'quiz' | 'done'>('intro');
  const [active, run] = useState(false);
  const [duration, setDuration] = useState(ronda);
  const clock = useRef(0);
  const [elapsed, setElapsed] = useState(0);
  const [hint, setHint] = useState(false);
  const [audio, setAudio] = useState(useGame.getState().settings.sound);
  const [error, setError] = useState(false);
  const [earned, setEarned] = useState(false);
  const city = ALL_CITIES.find((c) => c.id === currentCity())?.name;
  const [perfil, elegir] = useState(0);
  const [silla, adaptar] = useState(false);
  const [seguro, confirmar] = useState(false);
  const [checks, marcar] = useState<boolean[]>([]);
  const inicio = useRef(new Date());
  const fin = useRef(new Date());
  const plan = programa(perfil);
  const largo = duration === 540;
  const intervalo = largo ? 60 : segundos;
  const etapa = plan[Math.min(8, Math.floor(elapsed / 60))];
  const actual = phase === 'play' && largo;
  useEffect(() => {
    document.querySelector('.pa-panel .modal-body')?.scrollTo(0, 0);
  }, [phase]);
  const step = Math.floor(elapsed / segundos) % ejercicios.length;
  const move = ejercicios[step];
  const message =
    phase === 'intro'
      ? intro
      : phase === 'quiz'
        ? pregunta
        : phase === 'done'
          ? final
          : actual
            ? texto(etapa, silla)
            : move.titulo + '. ' + move.voz;
  const speech = useRef<SpeechSynthesisUtterance | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);
  const request = useRef(0);
  const pausedAt = useRef<string | null>(null);

  function stop(pause = false) {
    request.current++;
    const sound = player.current;
    pausedAt.current = pause && sound && !sound.error && !speech.current ? sound.src : null;
    sound?.pause();
    if (speech.current) {
      speech.current = null;
      window.speechSynthesis?.cancel();
    }
  }

  function fallback(text: string, id: number) {
    if (id !== request.current) return;
    try {
      const synth = window.speechSynthesis;
      const voices = synth.getVoices().filter((v) => /^es([-_]|$)/i.test(v.lang));
      const voice =
        voices.find((v) => /natural|neural|premium|enhanced/i.test(v.name)) ??
        voices.find((v) => /^es[-_]CO$/i.test(v.lang)) ??
        voices[0];
      const line = new SpeechSynthesisUtterance(text);
      if (voice) line.voice = voice;
      line.lang = voice?.lang ?? 'es-CO';
      line.rate = 0.95;
      speech.current = line;
      line.onerror = () => {
        if (id === request.current) setError(true);
      };
      synth.speak(line);
    } catch {
      setError(true);
    }
  }

  // Reutilizar el reproductor que el usuario inició con un toque en el celular.
  function speak(text: string, resume = false) {
    const previous = pausedAt.current;
    stop();
    setError(false);
    const id = request.current;
    const url = clips.get(text);
    if (!url) return fallback(text, id);
    try {
      const sound = (player.current ??= new Audio());
      if (resume && previous === new URL(url, document.baseURI).href) {
        if (sound.ended) return;
      } else {
        sound.src = url;
      }
      sound.play().catch(() => fallback(text, id));
    } catch {
      fallback(text, id);
    }
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        run(false);
        if (!pausedAt.current) stop(true);
      }
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);
  useEffect(() => {
    if (!active) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const prev = Math.floor(clock.current);
      const before = Math.floor(prev / intervalo);
      clock.current = Math.min(duration, clock.current + (now - last) / 1000);
      last = now;
      setElapsed(Math.floor(clock.current));
      const index = Math.floor(clock.current / intervalo);
      if (clock.current >= duration) {
        clearInterval(timer);
        fin.current = new Date();
        run(false);
        setPhase('quiz');
        stop();
        if (audio) speak(pregunta);
      } else if (index !== before && audio) {
        const next = ejercicios[index % ejercicios.length];
        speak(largo ? texto(plan[index], silla) : next.titulo + '. ' + next.voz);
      } else if (largo && audio && Math.floor(clock.current) !== prev) {
        const cue = aviso(plan[index], silla, Math.floor(clock.current) % 60);
        if (cue && (!player.current || player.current.paused)) speak(cue);
      }
    }, 40);
    return () => clearInterval(timer);
  }, [active, duration, audio]);
  function start(length: number) {
    if (world.drive.inCar || !seguro) return;
    expand();
    inicio.current = new Date();
    marcar([]);
    setHint(false);
    stop();
    clock.current = 0;
    setElapsed(0);
    setDuration(length);
    setPhase('play');
    run(true);
    if (audio) speak(length === 540 ? plan[0].voz : ejercicios[0].titulo + '. ' + ejercicios[0].voz);
  }
  function answer(ok: boolean) {
    stop();
    if (!ok) {
      setHint(true);
      if (audio) speak(pauta);
      return;
    }
    const { badges, xp } = useGame.getState();
    setEarned(!badges.includes(insignia));
    useGame.setState(premio(badges, xp));
    setHint(false);
    setPhase('done');
    if (audio) speak(final);
  }
  function descargar() {
    const content = registro(perfil, inicio.current, fin.current, checks, silla);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    a.download =
      'Pausa-' + String.fromCharCode(65 + perfil) + '-' + inicio.current.toISOString().slice(0, 10) + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  const [read, show] = useState(false);
  const ownScreen = useRef(false);
  function expand() {
    if (!document.fullscreenEnabled || document.fullscreenElement) return;
    ownScreen.current = true;
    void document.documentElement.requestFullscreen().catch(() => {
      ownScreen.current = false;
    });
  }
  useEffect(() => {
    if (phase !== 'play') return;
    return () => {
      if (ownScreen.current && document.fullscreenElement === document.documentElement)
        void document.exitFullscreen().catch(() => {});
      ownScreen.current = false;
    };
  }, [phase]);
  const line = actual ? texto(etapa, silla) : move.voz;
  const parts = captions(line);
  const [caption, setCaption] = useState(0);
  const [cue, setCue] = useState('');
  const [wide, fullBody] = useState(false);
  useEffect(() => {
    if (phase !== 'play') return;
    const update = () => {
      const a = player.current;
      const prompt =
        audio &&
        a &&
        !a.paused &&
        Object.values(avisos).find((v) => a.src === new URL(clips.get(v)!, document.baseURI).href);
      setCue(prompt || '');
      const fraction =
        audio && a && a.src === new URL(clips.get(message)!, document.baseURI).href && a.duration
          ? a.currentTime / a.duration
          : (clock.current % intervalo) / Math.min(intervalo, parts.length * 4);
      const n = fraction * line.length;
      let pos = 0;
      const i = parts.findIndex((p) => (pos += p.length + 1) > n);
      setCaption(i < 0 ? parts.length - 1 : i);
    };
    update();
    const timer = setInterval(update, 100);
    return () => clearInterval(timer);
  }, [message, audio, phase]);
  useEffect(() => {
    show(false);
    fullBody(false);
  }, [phase]);
  if (phase === 'play') {
    const toggle = () => {
      if (active) stop(true);
      else if (audio) speak(message, true);
      run(!active);
      show(false);
    };
    return (
      <div className="pa-live" role="dialog" aria-modal="true" aria-label="Pausa activa con Laura">
        <header>
          <div>
            <small>
              LAURA　/　
              {actual
                ? 'PASO ' + (Math.floor(elapsed / 60) + 1) + ' DE 9'
                : 'RONDA ' + (1 + Math.floor(elapsed / ronda)) + ' DE ' + duration / ronda}
            </small>
            <h2>{actual ? etapa.titulo : move.titulo}</h2>
          </div>
          <b>
            <Reloj s={duration - elapsed} />
          </b>
          {document.fullscreenEnabled && (
            <button
              aria-label="Pantalla completa"
              onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
                else expand();
              }}
            >
              ⛶
            </button>
          )}
          <button aria-label="Cerrar" onClick={closePanel}>
            ×
          </button>
          <progress max={duration} value={elapsed} aria-label="Avance de la rutina" />
        </header>
        <div className="pa-view">
          <Sala wide={wide} player={player} clock={clock} demo={actual ? { id: etapa.id, silla } : undefined} />
          {actual &&
            ['inicio', 'cierre', 'aire', 'vista', 'cuello', 'hombros', 'apertura', 'munecas', 'agarre'].includes(
              etapa.id,
            ) && (
              <button className="pa-lens" onClick={() => fullBody(!wide)}>
                {wide ? 'Acercar' : 'Cuerpo entero'}
              </button>
            )}
        </div>
        <footer aria-hidden={read} style={{visibility: read ? "hidden" : "visible"}}>
          <div className="pa-direct">
            <strong>
              {active ? (actual ? guia(etapa, silla, elapsed % 60) : 'Sigue el movimiento') : 'En pausa'}
            </strong>
            <b>{intervalo - (elapsed % intervalo)} s</b>
          </div>
          <button
            className="pa-sub"
            aria-label="Leer instrucciones completas"
            onClick={() => {
              if (active) toggle();
              show(true);
            }}
          >
            {cue || parts[caption] || parts[0]} <span>＋</span>
          </button>
          {error && <small>Audio no disponible. Toca el texto para leer la guía.</small>}
          <nav>
            <button className="pa-go" onClick={toggle}>
              {active ? 'Pausar' : 'Continuar'}
            </button>
            <button
              aria-label={audio ? 'Silenciar voz' : 'Activar voz'}
              aria-pressed={audio}
              onClick={() => {
                stop();
                if (!audio) speak(message);
                setAudio(!audio);
              }}
            >
              {audio ? 'Silenciar' : 'Con voz'}
            </button>
            <button
              aria-label="Repetir audio"
              onClick={() => {
                setAudio(true);
                speak(message);
              }}
            >
              Repetir
            </button>
            <button
              onClick={() => {
                stop();
                run(false);
                clock.current = 0;
                setElapsed(0);
                confirmar(false);
                setPhase('intro');
              }}
            >
              Detener
            </button>
          </nav>
        </footer>
        {read && (
          <div className="pa-transcript" role="dialog" aria-label="Instrucciones completas">
            <section>
              <h2>{actual ? etapa.titulo : move.titulo}</h2>
              <p>{line}</p>
              {actual && (
                <p>
                  {etapa.beneficio}{' '}
                  {etapa.id === 'inicio' &&
                    'Pide ajustes en privado. Puedes descansar en silencio por salud, creencias o preferencias.'}
                </p>
              )}
              <button autoFocus onClick={toggle}>Continuar</button>
              <button onClick={() => show(false)}>Cerrar guía</button>
            </section>
          </div>
        )}
      </div>
    );
  }
  return (
    <Modal title="Centro de pausas activas" wide onClose={closePanel} className="pa-panel">
      <div className={'pa-grid pa-' + phase}>
        <div className="pa-stage">
          <Sala preview player={player} clock={clock} demo={{ id: 'inicio', silla: false }} />
        </div>
        <section>
          <strong>{city} · Bienestar laboral</strong>
          {phase === 'intro' && (
            <>
              <h3>Muévete con Laura</h3>
              <div className="pa-choice">
                {perfiles.map((name, i) => (
                  <button
                    key={name}
                    className="btn"
                    aria-pressed={perfil === i}
                    onClick={() => {
                      elegir(i);
                      confirmar(false);
                    }}
                  >
                    <b>{'ABCD'[i]}</b>
                    {name}
                  </button>
                ))}
              </div>
              <label className="pa-check">
                <input type="checkbox" checked={silla} onChange={(e) => adaptar(e.target.checked)} /> Guía en silla
                con apoyo estable
              </label>
              <details>
                <summary>Ver rutina y guía para SST</summary>
                <p>
                  Una pausa orientativa cada dos horas de labor continua. Programa dentro de la jornada remunerada,
                  sin descontar almuerzo ni recuperar tiempo. Ajusta la frecuencia al riesgo y al concepto médico.
                </p>
                <p>
                  Antes de iniciar, revisa en privado lesiones, cirugías recientes, mareo o embarazo. Ofrece
                  alternativas por salud, conciencia, creencias y cultura. Sin rebotes, hiperextensión ni dolor.
                  Ante síntomas graves, activa el protocolo de emergencias.
                </p>
                <p>1 min de seguridad · 5 de movimiento · 2 de coordinación y respiración · 1 de cierre.</p>
                {plan.slice(1, 6).map((e) => (
                  <p key={e.id}>
                    <b>
                      {e.titulo} · {e.dosis}
                    </b>
                    <br />
                    {e.voz}
                    <br />
                    En silla · {e.silla}
                    <br />
                    {e.beneficio}
                  </p>
                ))}
                <p>
                  Complementa los controles ergonómicos. Ley 1355 de 2009, art. 5 · Decreto 1072 de 2015, SG-SST ·
                  Ley 2101 de 2021, art. 6 · Resolución 1843 de 2025, responsabilidades de empleadores y
                  trabajadores.
                </p>
              </details>
              <p className="pa-safe">
                {perfil === 3
                  ? 'Estaciona en zona segura, aplica el freno y asegura el equipo. Nunca practiques en marcha ni en semáforos. Si hay sueño, detente y descansa.'
                  : perfil === 1
                    ? 'Deja las cargas, detén y asegura los equipos. Despeja el piso.'
                    : 'Busca espacio libre y un apoyo firme.'}{' '}
                Respeta tus restricciones. Puedes observar. Si hay dolor o mareo, detente.
              </p>
              <label className="pa-check">
                <input type="checkbox" checked={seguro} onChange={(e) => confirmar(e.target.checked)} />{' '}
                {perfil === 3
                  ? 'Estoy fuera de operación y el equipo está asegurado'
                  : 'Estoy en un lugar seguro para empezar'}
              </label>
              <button
                className="btn primary pa-start"
                disabled={!seguro || world.drive.inCar}
                onClick={() => start(540)}
              >
                Iniciar {'ABCD'[perfil]} · 9 min
              </button>
              <details>
                <summary>Prácticas generales de pie · 1 y 5 min</summary>
                <p>
                  {pauta} {cuidado}
                </p>
                <div className="pa-actions">
                  <button
                    className="btn primary"
                    disabled={world.drive.inCar || !seguro}
                    onClick={() => start(ronda)}
                  >
                    Práctica · 1 min
                  </button>
                  <button className="btn" disabled={world.drive.inCar || !seguro} onClick={() => start(5 * ronda)}>
                    Rutina · 5 min
                  </button>
                </div>
              </details>
            </>
          )}
          {phase === 'quiz' && (
            <>
              <h3>Reto final</h3>
              <p>{pregunta}</p>
              <div className="pa-actions">
                {['Solo al final del día', 'Cada dos horas', 'Solo cuando haya dolor'].map((v, i) => (
                  <button key={v} className="btn" onClick={() => answer(i === 1)}>
                    {v}
                  </button>
                ))}
              </div>
              {hint && <p role="alert">Inténtalo de nuevo. {pauta}</p>}
            </>
          )}
          {phase === 'done' && (
            <>
              <h3>¡Misión cumplida!</h3>
              <b>
                {insignia}
                {earned ? ' · +60 XP' : ' · ✓'}
              </b>
              <p>{pauta}</p>
              {largo && (
                <div className="pa-audit">
                  <b>{perfiles[perfil]} · 9 min</b>
                  <details>
                    <summary>Comprobaciones del líder de SST</summary>
                    {soportes.map((v, i) => (
                      <label className="pa-check" key={v}>
                        <input
                          type="checkbox"
                          checked={!!checks[i]}
                          onChange={() => {
                            const copy = checks.slice();
                            copy[i] = !copy[i];
                            marcar(copy);
                          }}
                        />
                        {v}
                      </label>
                    ))}
                  </details>
                  <button className="btn pa-start" onClick={descargar}>
                    Descargar registro SG-SST · CSV
                  </button>
                  <small>Registro orientativo sin datos médicos. La asistencia se valida por separado.</small>
                </div>
              )}
              <div className="pa-actions">
                <button className="btn primary" onClick={closePanel}>
                  Volver al juego
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    stop();
                    clock.current = 0;
                    setElapsed(0);
                    confirmar(false);
                    setPhase('intro');
                  }}
                >
                  Repetir
                </button>
              </div>
            </>
          )}
          <div className="pa-sound">
            <button
              className="btn"
              aria-pressed={audio}
              onClick={() => {
                stop();
                if (!audio) speak(message);
                setAudio(!audio);
              }}
            >
              {audio ? 'Silenciar voz' : 'Activar voz'}
            </button>
            {audio && (
              <button className="btn" onClick={() => speak(message)}>
                {phase === 'intro' ? 'Escuchar guía' : 'Repetir audio'}
              </button>
            )}
          </div>
          {audio && error && (
            <small role="status">
              Voz no disponible. Activa una voz en español en tu dispositivo o sigue el texto.
            </small>
          )}
        </section>
      </div>
    </Modal>
  );
}
