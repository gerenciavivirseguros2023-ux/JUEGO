import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ALL_CITIES, CAPITAL_BY_ID } from '../game/content/capitals';
import { feria, stops, tourism, marketLocation, nameOfCity, type Culture } from '../game/content/feria';
import { world } from '../game/world';
import { playStudy } from '../game/soundscape';
import { useGame } from '../game/store';
import { closePanel, Modal } from './common';
import { Dish, Dress } from '../scene/Feria';
import { StaticBatch } from '../scene/batch';
import './feria.css';

export function FeriaLink() {
  return (
    <button className="btn feria-link" onClick={() => useGame.getState().openPanel('feria')}>
      Sabores y ritmos · 32 capitales
    </button>
  );
}

function Exhibit({ data: d, cloth }: { data: Culture; cloth: boolean }) {
  const [spin, set] = useState(0.26);
  const drag = useRef<number | null>(null);
  return (
    <div
      className="feria-art"
      role="img"
      aria-label={cloth ? d.textile : d.food}
      onPointerDown={(e) => {
        drag.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (drag.current !== null) {
          const dx = e.clientX - drag.current;
          drag.current = e.clientX;
          set((a) => a + dx * 0.015);
        }
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    >
      <Canvas frameloop="demand" dpr={[1, 1.5]} camera={{ position: [0, 0, 3.7], fov: 34 }} gl={{ antialias: true, alpha: true }}>
        <hemisphereLight args={['#fffdf7', '#f7d1b1', 1.8]} />
        <directionalLight position={[-3, 5, 4]} intensity={2.35} />
        <directionalLight position={[2, 1, -2]} intensity={1.35} />
        <group rotation={[cloth ? 0 : 0.57, 0, 0]}>
          <group rotation={[0, spin, 0]}>
            {cloth ? (
              <group position={[0, -0.91, 0]}>
                <Dress data={d} />
              </group>
            ) : (
              <group position={[0, d.dish === 'bebida' ? -0.46 : -0.22, 0]} scale={1.58}>
                <StaticBatch key={d.city}>
                  <Dish data={d} />
                </StaticBatch>
              </group>
            )}
          </group>
        </group>
      </Canvas>
      <button type="button" onClick={() => set((a) => a + Math.PI / 2)}>
        ↻ Girar
      </button>
    </div>
  );
}

export function FeriaPanel({ webgl }: { webgl: boolean }) {
  const { scene, cityId, screen, stamps = {} } = useGame();
  const current = scene === 'capital' ? cityId : scene === 'barranquilla' ? 'barranquilla' : 'bogota';
  const [id, select] = useState(current);
  const [tab, choose] = useState(0);
  const [playing, play] = useState(false);
  const [notice, notify] = useState('');
  const [rare, filter] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  const d = feria[id],
    city = ALL_CITIES.find((c) => c.id === id)!;
  const collection = rare
    ? stops.filter((x) =>
        [
          'bucaramanga',
          'leticia',
          'mitu',
          'inirida',
          'sanjose',
          'riohacha',
          'sanandres',
          'quibdo',
          'mocoa',
          'yopal',
          'puertocarreno',
          'manizales',
          'cali',
          'neiva',
        ].includes(x.city),
      )
    : stops;
  const idx = collection.indexOf(d);
  function silence() {
    stop.current?.();
    stop.current = null;
    play(false);
  }
  function change(n: string) {
    silence();
    notify('');
    select(n);
  }
  useEffect(
    () => () => {
      stop.current?.();
    },
    [],
  );
  useEffect(() => {
    const hide = () => {
      if (document.hidden) silence();
    };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
  function listen() {
    if (playing) {
      silence();
      return;
    }
    try {
      stop.current = playStudy(d, () => play(false));
      play(true);
    } catch {
      notify('Este navegador no pudo iniciar el audio.');
    }
  }
  const saved = Object.keys(stamps).length;
  const visit = (landmark: boolean) => {
    if (world.drive.inCar) {
      notify('Estaciona y baja del vehículo antes de viajar.');
      return;
    }
    const loc = marketLocation(id);
    let spawn = { x: loc.x, z: loc.z + 3.35, yaw: Math.PI };
    if (landmark) {
      spawn =
        id === 'barranquilla'
          ? { x: 104, z: 5, yaw: Math.PI }
          : id === 'bogota'
            ? { x: 3.6, z: 15, yaw: Math.PI / 2 }
            : id === 'quibdo'
              ? { x: -92, z: -21, yaw: Math.PI }
              : { x: 0, z: -20, yaw: Math.PI };
    }
    if (!['bogota', 'barranquilla'].includes(id)) useGame.setState({ cityId: id });
    void useGame
      .getState()
      .goScene(id === 'bogota' ? 'city' : id === 'barranquilla' ? 'barranquilla' : 'capital', spawn);
  };
  const landmark =
    id === 'bogota'
      ? 'Cerros orientales'
      : id === 'barranquilla'
        ? 'Ventana al Mundo'
        : CAPITAL_BY_ID[id]?.landmarks.find(
            (l) => l.slot === 'north' || (id === 'quibdo' && l.kind === 'cathedral'),
          )?.label;
  const number = stops.indexOf(d);
  const options = [d, stops[(number + 7) % 32], stops[(number + 19) % 32]];
  const turn = (number * 7 + 2) % 3;
  return (
    <Modal title="Sabores y ritmos de Colombia" wide className="feria" onClose={closePanel}>
      <div className="feria-nav">
        <button
          className="btn"
          aria-label="Capital anterior"
          onClick={() => change(collection[(idx + collection.length - 1) % collection.length].city)}
        >
          ‹
        </button>
        <select aria-label="Capital de la feria" value={id} onChange={(e) => change(e.target.value)}>
          {collection.map((r) => (
            <option key={r.city} value={r.city}>
              {stamps[r.city] ? '✓ ' : ''}
              {nameOfCity(r.city)}
            </option>
          ))}
        </select>
        <button
          className="btn"
          aria-label="Capital siguiente"
          onClick={() => change(collection[(idx + 1) % collection.length].city)}
        >
          ›
        </button>
        <button
          className="btn"
          aria-pressed={rare}
          onClick={() => {
            filter(!rare);
            if (!rare) change('leticia');
          }}
        >
          {rare ? 'Ver las 32 capitales' : '14 sabores poco conocidos'}
        </button>
      </div>
      <div className="feria-top" style={{ backgroundColor: d.color }}>
        <div>
          <small>{city.dept.toUpperCase()}</small>
          <h3>{city.name}</h3>
        </div>
        <b>Pasaporte · {saved}/32</b>
      </div>
      <div className="feria-tabs">
        {['Cocina', 'Traje', 'Lugares', 'Reto'].map((v, i) => (
          <button
            className="btn"
            key={v}
            aria-pressed={tab === i}
            onClick={() => {
              choose(i);
              notify('');
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="feria-content">
        {tab < 2 && webgl && <Exhibit data={d} cloth={tab === 1} />}
        <div className="feria-story">
          {tab === 0 ? (
            <>
              <small>EN LA MESA</small>
              <h3>{d.food}</h3>
              <p>{d.describe}</p>
              <b>También en la región</b>
              <p>{d.other}</p>
            </>
          ) : tab === 1 ? (
            <>
              <small>VESTUARIO ILUSTRATIVO</small>
              <h3>Hilos de {city.name}</h3>
              <p>{d.textile}</p>
              <p>{d.custom}</p>
            </>
          ) : tab === 2 ? (
            <>
              <small>UN PASEO POR LA REGIÓN</small>
              <h3>{d.place}</h3>
              <p>{d.custom}</p>
              <p>
                Los escenarios son interpretaciones a escala libre. Algunas excursiones se describen en la guía.
              </p>
              <a href={tourism[id]} target="_blank" rel="noopener noreferrer">
                Ver destino en Colombia Travel ↗
              </a>
            </>
          ) : (
            <>
              <small>SELLO DE {city.name.toUpperCase()}</small>
              <h3>{stamps[id] ? '✓ Sello conseguido' : '¿Qué especialidad acabas de conocer?'}</h3>
              <p>{d.describe}</p>
              {stamps[id] ? (
                <p>
                  {d.food} · {city.name}
                </p>
              ) : (
                options
                  .map((_, k) => options[(k + turn) % 3])
                  .map((o) => (
                    <button
                      className="btn"
                      key={o.city}
                      onClick={() => {
                        if (o !== d) {
                          notify(
                            'En la feria, ese plato se presenta en ' +
                              nameOfCity(o.city) +
                              '. Inténtalo otra vez.',
                          );
                          return;
                        }
                        useGame.setState((s) => ({ stamps: { ...s.stamps, [id]: true } }));
                        notify('¡Guardaste el sello de ' + city.name + '!');
                      }}
                    >
                      {o.food}
                    </button>
                  ))
              )}
            </>
          )}
          {notice && <p role="status">{notice}</p>}
        </div>
      </div>
      <div className="feria-music">
        <button className="btn" aria-pressed={playing} onClick={listen}>
          {playing ? '■ Detener' : '▶ Escuchar'}
        </button>
        <div>
          <b>{d.sound}</b>
          <small>Miniatura instrumental original inspirada en la región.</small>
        </div>
      </div>
      {screen === 'game' && webgl && (
        <div className="feria-actions">
          <button className="btn primary" onClick={() => visit(false)}>
            Ir a la feria de {city.name}
          </button>
          {landmark && (
            <button className="btn" onClick={() => visit(true)}>
              Visitar · {landmark}
            </button>
          )}
        </div>
      )}
      <p className="note">
        Una selección de costumbres de la capital y su entorno. Los trajes y sonidos son recreaciones educativas.
        Cada comunidad tiene expresiones propias.
      </p>
    </Modal>
  );
}
