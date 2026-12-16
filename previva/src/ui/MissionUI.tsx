// Avisos de misión al estilo de los juegos de mundo abierto: aparecen un momento, se desvanecen solos,
// se pueden cerrar y nunca bloquean la vista ni los controles (pointer-events solo en el botón cerrar).
import { useEffect, useRef, useState } from 'react';
import { useGame } from '../game/store';

/** Título grande de misión (inicio / superada). Dura ~4 s. */
export function MissionBanner() {
  const banner = useGame((s) => s.banner);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!banner) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), banner.kind === 'passed' || banner.kind === 'retry' ? 5000 : 4000);
    return () => clearTimeout(t);
  }, [banner?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!banner || !show) return null;
  return (
    <div className={'mbanner ' + banner.kind} key={banner.id} onClick={() => setShow(false)} role="status" aria-live="polite">
      {banner.kind === 'start' && <div className="mbanner-kicker">NUEVA MISIÓN</div>}
      <div className="mbanner-title">{banner.title}</div>
      {banner.subtitle && <div className="mbanner-sub">{banner.subtitle}</div>}
    </div>
  );
}

/** Objetivo actual como subtítulo: visible 9 s, cerrable con ✕ y reaparece con la tecla J. */
export function ObjectiveSubtitle() {
  const objective = useGame((s) => s.objective);
  const dialog = useGame((s) => s.dialog);
  const panel = useGame((s) => s.panel);
  const [visible, setVisible] = useState(false);
  const timer = useRef<number>();
  const showFor = (ms: number) => {
    setVisible(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setVisible(false), ms);
  };
  useEffect(() => { if (objective) showFor(9000); else setVisible(false); }, [objective?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const h = () => { if (useGame.getState().objective) showFor(7000); };
    window.addEventListener('previva:objetivo', h);
    return () => { window.removeEventListener('previva:objetivo', h); window.clearTimeout(timer.current); };
  }, []);
  if (!objective || !visible || dialog || panel) return null;
  return (
    <div className="objective" role="status" aria-live="polite">
      <span className="objective-text">{objective.text}</span>
      <button className="x" onClick={() => setVisible(false)} aria-label="Ocultar objetivo (J para verlo de nuevo)">✕</button>
    </div>
  );
}

/** Cuadro de ayuda pequeño (arriba a la izquierda), se oculta solo a los 10 s. */
export function HelpBox() {
  const help = useGame((s) => s.help);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!help) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 10000);
    return () => clearTimeout(t);
  }, [help?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!help || !visible) return null;
  return (
    <div className="helpbox" role="note">
      <span>{help.text}</span>
      <button className="x" onClick={() => setVisible(false)} aria-label="Cerrar ayuda">✕</button>
    </div>
  );
}

const shownHelp = new Set<string>();
/** Muestra una ayuda contextual la primera vez que se entra a cada tipo de escenario en la sesión. */
export function useContextHelp() {
  const scene = useGame((s) => s.scene);
  const loading = useGame((s) => s.loading.active);
  const screen = useGame((s) => s.screen);
  useEffect(() => {
    if (loading || screen !== 'game') return;
    // las ciudades del viaje y sus interiores muestran su propia ayuda
    if (['barranquilla', 'bodega', 'capital', 'hogar', 'centrocomercial', 'aseguradora', 'metro', 'carretera'].includes(scene)) return;
    const kind = scene === 'city' ? 'city' : scene === 'hq' ? 'hq' : 'sector';
    if (shownHelp.has(kind)) return;
    shownHelp.add(kind);
    const touch = window.matchMedia?.('(pointer: coarse)').matches;
    const text = kind === 'city'
      ? `Sigue la ruta amarilla del minimapa y la baliza de luz hasta tu objetivo. Los personajes con ! tienen misiones. ${touch ? 'Toca el minimapa para ver el mapa.' : 'M: mapa · J: ver objetivo.'}`
      : kind === 'sector'
        ? `Busca al responsable (!) para iniciar la misión. Las zonas por inspeccionar aparecen con ?. ${touch ? '' : 'E: interactuar · J: ver objetivo.'}`
        : `${touch ? 'Usa el joystick para moverte.' : 'WASD para moverte, mouse para la cámara, E para interactuar.'} Habla con VIVA en la recepción.`;
    const t = setTimeout(() => useGame.getState().showHelp(text), 1200);
    return () => clearTimeout(t);
  }, [scene, loading, screen]);
}
