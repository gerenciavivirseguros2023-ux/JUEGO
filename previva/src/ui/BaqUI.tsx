// Paneles de Barranquilla: viaje entre ciudades, Ruta Barranquilla y caso de accidente de trabajo (ARL).
import { FeriaLink } from './FeriaPanel';
import { useMemo, useState } from 'react';
import { Modal, closePanel } from './common';
import { Quiz } from './ClaimsUI';
import { useGame } from '../game/store';
import { cop } from '../game/claims';
import { BAQ_STOPS, BAQ_ARRIVAL, ARL_CASE, ARL_SCENARIOS, arlCosts } from '../game/content/barranquilla';
import { HQ_DOOR } from '../game/cityData';
import { ALL_CITIES, REGION_NAME } from '../game/content/capitals';
import { sfx } from '../game/audio';

export function travelTo(city: string) {
  closePanel();
  sfx('door');
  const st = useGame.getState();
  if (city === 'barranquilla') void st.goScene('barranquilla', BAQ_ARRIVAL);
  else if (city === 'bogota') void st.goScene('city', { x: HQ_DOOR[0] + 3.6, z: HQ_DOOR[1] + 2.6, yaw: 0 });
  else { useGame.setState({ cityId: city }); void st.goScene('capital', { x: 0, z: 14, yaw: Math.PI }); }
}

/** Ciudad en la que está el jugador (para el selector). */
export function currentCity(): string {
  const st = useGame.getState();
  if (st.scene === 'barranquilla' || st.scene === 'bodega' || st.exitTo?.scene === 'barranquilla') return 'barranquilla';
  if (st.scene === 'capital' || st.exitTo?.scene === 'capital') return st.cityId;
  return 'bogota';
}

/** Selector de ciudad: mapa esquemático de Colombia con las 32 capitales y lista por regiones. */
export function CityPicker({ onPick, current }: { onPick: (id: string) => void; current?: string }) {
  const visited = useGame((s) => s.citiesVisited ?? {});
  const [q, setQ] = useState('');
  const proj = (lat: number, lon: number) => [(lon + 79.5) * 26, (12.8 - lat) * 26] as [number, number];
  const groups = useMemo(() => {
    const g = new Map<string, typeof ALL_CITIES>();
    for (const c of ALL_CITIES) { const k = REGION_NAME[c.region].split(' (')[0]; g.set(k, [...(g.get(k) ?? []), c]); }
    return [...g.entries()];
  }, []);
  const match = (c: (typeof ALL_CITIES)[number]) => !q || (c.name + ' ' + c.dept).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
  return (
    <div className="city-picker">
      <svg viewBox="0 0 340 460" className="co-map" role="img" aria-label="Mapa esquemático de Colombia con las capitales">
        <rect x="0" y="0" width="340" height="460" rx="14" fill="#e3f2fd" />
        <text x="120" y="22" fontSize="11" fill="#0277bd">Mar Caribe</text>
        <text x="12" y="240" fontSize="11" fill="#0277bd" transform="rotate(-90 12 240)">Océano Pacífico</text>
        <rect x="8" y="8" width="44" height="34" rx="6" fill="#fff" stroke="#90caf9" />
        <text x="30" y="20" fontSize="6.5" textAnchor="middle" fill="#0277bd">San Andrés</text>
        {ALL_CITIES.map((c) => {
          const [x, y] = c.id === 'sanandres' ? [30, 32] : proj(c.lat, c.lon);
          const on = current === c.id;
          return (
            <g key={c.id} style={{ cursor: 'pointer' }} onClick={() => onPick(c.id)}>
              <circle cx={x} cy={y} r={on ? 6 : 4.4} fill={on ? '#c62828' : visited[c.id] ? '#2e7d32' : '#f2b705'} stroke="#fff" strokeWidth={1.4} />
              <text x={x + 6} y={y + 3} fontSize="7.5" fill="#263238">{c.name.replace(' D.C.', '')}</text>
            </g>
          );
        })}
      </svg>
      <div className="city-list">
        <input className="city-search" placeholder="Buscar ciudad o departamento…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar ciudad" />
        {groups.map(([region, list]) => list.some(match) && (
          <div key={region}>
            <h4>{region}</h4>
            <div className="city-chips">
              {list.filter(match).map((c) => (
                <button key={c.id} className={'btn small ' + (current === c.id ? 'primary' : '')} onClick={() => onPick(c.id)} title={`${c.dept} · ${c.temp} °C`}>
                  {visited[c.id] ? '✓ ' : ''}{c.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ViajePanel() {
  const here = currentCity();
  return (
    <Modal title="✈ Elegir ciudad" onClose={closePanel} wide>
      <p className="note">Viaja a cualquiera de las 32 capitales de Colombia (Bogotá y las capitales de los departamentos). Cada ciudad tiene sus sitios emblemáticos, su clima, su gente y lecciones de prevención y seguros según sus riesgos. Punto rojo: dónde estás; verde: ciudades visitadas.</p>
      <FeriaLink/>
      <CityPicker current={here} onPick={(id) => { if (id !== here) travelTo(id); }} />
      <p className="note">Antes de viajar: revisa si tu tarjeta de crédito o tu póliza incluye <b>asistencia en viaje</b> (urgencias médicas, equipaje, regreso anticipado). Las coberturas dependen de cada póliza.</p>
    </Modal>
  );
}

export function BaqRutaPanel() {
  const stops = useGame((s) => s.baqStops ?? {});
  const goScene = useGame((s) => s.goScene);
  const scene = useGame((s) => s.scene);
  const done = BAQ_STOPS.filter((s) => stops[s.id]).length;
  return (
    <Modal title={`Ruta Barranquilla · ${done}/${BAQ_STOPS.length}`} onClose={closePanel} wide>
      <p className="note">Visita cada parada y habla con las personas marcadas con <b>!</b>. Al completarlas obtienes la insignia <b>Explorador del Caribe</b>.</p>
      <ol className="route-list">
        {BAQ_STOPS.map((s) => (
          <li key={s.id} className={stops[s.id] ? 'done' : ''}>
            <span className="route-check" aria-hidden="true">{stops[s.id] ? '✓' : '○'}</span>
            <div><b>{s.title}</b> <small className="muted">· {s.place}</small><br /><small>{s.lesson}</small></div>
            <button className="btn small" onClick={() => { closePanel(); void goScene('barranquilla', s.spot); }} disabled={scene !== 'barranquilla' && scene !== 'bodega' && scene !== 'centrocomercial' && scene !== 'aseguradora'}>Ir</button>
          </li>
        ))}
      </ol>
    </Modal>
  );
}

export function ArlCasoPanel() {
  const [i, setI] = useState(0);
  const [scenario, setScenario] = useState('aldia');
  const costs = arlCosts();
  const finish = () => {
    closePanel();
    const st = useGame.getState();
    useGame.setState({ arlStep: 'fin' });
    st.setObjective(null);
    st.visitStop('bodega');
    st.toast('Caso de accidente de trabajo gestionado correctamente', 'ok');
  };
  const sc = ARL_SCENARIOS.find((s) => s.id === scenario)!;
  return (
    <Modal title="Accidente de trabajo: ¿cuándo actúa la ARL?" onClose={() => closePanel()} wide>
      {i < ARL_CASE.length ? (
        <>
          <p className="muted">Paso {i + 1} de {ARL_CASE.length}</p>
          <Quiz key={i} prompt={ARL_CASE[i].q} options={ARL_CASE[i].options} onRight={() => setI(i + 1)} />
        </>
      ) : (
        <>
          <p className="note">Así quedaron los costos de la atención de Ramón (valores ilustrativos). Cambia la situación de la empresa para ver quién paga.</p>
          <div className="seg" role="radiogroup">
            {ARL_SCENARIOS.map((s) => <button key={s.id} role="radio" aria-checked={scenario === s.id} className={'btn ' + (scenario === s.id ? 'primary' : '')} onClick={() => setScenario(s.id)}>{s.title}</button>)}
          </div>
          <table className="settle-table">
            <thead><tr><th>Concepto</th><th>Valor</th><th>Paga</th></tr></thead>
            <tbody>
              {costs.items.map((it) => <tr key={it.label}><td>{it.label}</td><td>{cop(it.value)}</td><td>{sc.who}</td></tr>)}
              <tr className="total"><td><b>Total</b></td><td><b>{cop(costs.total)}</b></td><td><b>{sc.who}</b></td></tr>
            </tbody>
          </table>
          <p className={sc.tone === 'ok' ? 'ok-text' : 'warn-text'}>{sc.text}</p>
          <ul>
            <li>El reporte del accidente (FURAT) se envía a la ARL y a la EPS dentro de los <b>2 días hábiles</b> siguientes.</li>
            <li>La ARL paga la atención y el subsidio por incapacidad temporal (100 % del salario base de cotización).</li>
            <li>Los trabajadores independientes (vendedores, recicladores, transportadores) pueden afiliarse por su cuenta.</li>
            <li>La ARL no reemplaza la prevención: la escalera fija y el piso antideslizante evitan el próximo accidente.</li>
          </ul>
          <div className="actions"><button className="btn primary" onClick={finish}>Terminar el caso</button></div>
        </>
      )}
    </Modal>
  );
}
