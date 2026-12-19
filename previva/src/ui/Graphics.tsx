import { useGame } from '../game/store';

const levels = [
  ['baja','Baja','Menos efectos para celulares y equipos modestos.'],
  ['media','Media','Sombras suaves y bordes más definidos.'],
  ['alta','Alta','Más detalle en sombras, materiales y reflejos.'],
] as const;
export function Graphics() {
  const quality = useGame(s => s.settings.quality);
  const night = useGame(s => s.settings.night);
  const change = useGame(s => s.updateSettings);
  return <div className="graphics">
    <div className="graphics-row" role="group" aria-label="Calidad gráfica">
      <strong>Calidad gráfica</strong>
      <div>{levels.map(([id,name]) => <button type="button" key={id} aria-pressed={quality === id}
        onClick={() => change({quality:id})}>{name}</button>)}</div>
    </div>
    <small aria-live="polite">{levels.find(([id]) => id === quality)?.[2]}</small>
    <div className="graphics-row" role="group" aria-label="Luz exterior">
      <strong>Luz exterior</strong>
      <div>{[false,true].map(value => <button type="button" key={String(value)} aria-pressed={!!night === value}
        onClick={() => change({night:value})}>{value ? 'Noche' : 'Día'}</button>)}</div>
    </div>
  </div>;
}
