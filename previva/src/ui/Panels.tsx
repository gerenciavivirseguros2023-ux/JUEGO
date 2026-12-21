import { FeriaLink } from './FeriaPanel';
import { PausaAcceso } from './PausaPanel';
import { useMemo, useState } from 'react';
import { Graphics } from './Graphics';
import { Modal, closePanel } from './common';
import { Bar } from './ReportPanels';
import { RiskMatrix } from './HazardPanel';
import { CampusLink } from './Academia';
import { useGame, isUnlocked, isStreetUnlocked, getMissionDef, BADGES } from '../game/store';
import { STREET_MISSIONS, STREET_META } from '../game/content/street';
import { INSURANCE, INTERMEDIARY_NOTE, DISCLAIMER } from '../game/content/insurance';
import { CATEGORY_INFO, METHOD_STEPS, CONTROL_LABEL, LEVEL_ACTION, LEVEL_COLOR } from '../game/riskModel';
import { SECTOR_META, META_BY_ID, doorPosition, doorSide, loadSector, getLoadedSector } from '../game/content/sectors';
import { levelFromXp, PASS_SCORE } from '../game/scoring';
import { world } from '../game/world';
import type { HazardCategory, SectorId } from '../game/types';
import { DEFAULT_SETTINGS } from '../game/store';
import { GAME } from '../game/brand';

export function travelToSector(id: SectorId) {
  const meta = META_BY_ID[id];
  const [dx, dz] = doorPosition(meta);
  const side = doorSide(meta);
  void useGame.getState().goScene('city', { x: dx, z: dz + side * 2, yaw: side > 0 ? Math.PI : 0 });
}

export function InsuranceLibrary() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const list = INSURANCE.filter((c) => (c.name + c.risks + c.group).toLowerCase().includes(q.toLowerCase()));
  return (
    <Modal title="Biblioteca de soluciones aseguradoras" onClose={closePanel} wide>
      <p className="note">{INTERMEDIARY_NOTE} Las fichas son genéricas y educativas: no describen productos de ninguna aseguradora ni garantizan coberturas.</p>
      <button className="btn" onClick={() => useGame.getState().openPanel('insurers')}>🏢 Ver aseguradoras de la ciudad y sus portafolios (ficticias)</button>
      <input className="search" placeholder="Buscar ramo…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar ramo" />
      <div className="cards">
        {list.map((c) => (
          <article key={c.id} className={'ins-card ' + (open === c.id ? 'open' : '')}>
            <button className="ins-title" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}>
              <b>{c.name}</b><span className="muted"> · {c.group}</span>{c.mandatory && <span className="tag">obligatorio en casos de ley</span>}
            </button>
            {open === c.id && (
              <dl>
                {c.mandatory && (<><dt>Carácter obligatorio</dt><dd>{c.mandatory}</dd></>)}
                <dt>Riesgos que puede abordar</dt><dd>{c.risks}</dd>
                <dt>Ejemplo de utilización</dt><dd>{c.example}</dd>
                <dt>Personas o bienes que puede proteger</dt><dd>{c.protects}</dd>
                <dt>Prevención vs. transferencia financiera</dt><dd>{c.preventionVsTransfer}</dd>
                <dt>Posibles exclusiones</dt><dd>{c.exclusions}</dd>
                <dt>Advertencia</dt><dd>{c.warning}</dd>
              </dl>
            )}
          </article>
        ))}
      </div>
    </Modal>
  );
}

export function RiskLibrary() {
  const missions = useGame((s) => s.missions);
  const counts = useMemo(() => {
    const out: Partial<Record<HazardCategory, number>> = {};
    for (const meta of SECTOR_META) {
      const sec = getLoadedSector(meta.id);
      const m = missions[meta.id];
      if (!sec || !m) continue;
      for (const s of sec.spots) if (s.hazard && m.findings[s.id]) out[s.category] = (out[s.category] ?? 0) + 1;
    }
    return out;
  }, [missions]);
  return (
    <Modal title="Biblioteca de riesgos" onClose={closePanel} wide>
      <p className="note">Clasificación educativa de peligros inspirada en la GTC 45. Tus hallazgos registrados aparecen contados en cada categoría.</p>
      <div className="cards">
        {(Object.keys(CATEGORY_INFO) as HazardCategory[]).map((k) => (
          <article key={k} className="ins-card open">
            <b>{CATEGORY_INFO[k].name}</b> {counts[k] ? <span className="tag ok">{counts[k]} hallazgo(s)</span> : null}
            <p>{CATEGORY_INFO[k].desc}</p>
          </article>
        ))}
      </div>
      <h3>Niveles de riesgo y acción sugerida</h3>
      <ul>{Object.entries(LEVEL_ACTION).map(([l, a]) => <li key={l}><span className="level-pill sm" style={{ background: LEVEL_COLOR[l as keyof typeof LEVEL_COLOR] }}>{l}</span> {a}</li>)}</ul>
    </Modal>
  );
}

export function TrainingPanel() {
  const resetPractice = () => useGame.setState({ practice: {} });
  return (
    <Modal title="Sala de entrenamiento — método de 6 etapas" onClose={closePanel} wide footer={<><button className="btn" onClick={resetPractice}>Reiniciar prácticas</button><button className="btn primary" onClick={closePanel}>Practicar ahora</button></>}>
      <ol className="method">{METHOD_STEPS.map((s) => <li key={s.n}><b>{s.name}.</b> {s.desc}</li>)}</ol>
      <h3>Valoración educativa del riesgo</h3>
      <div className="matrix-row"><RiskMatrix p={2} c={2} /><p className="muted">Nivel = Probabilidad × Consecuencia. 1–2 Bajo · 3–4 Medio · 6 Alto · 9 Crítico. Es una simplificación didáctica y no sustituye una evaluación técnica formal.</p></div>
      <h3>Jerarquía de controles</h3>
      <ol>{(['eliminacion', 'sustitucion', 'ingenieria', 'administrativo', 'epp'] as const).map((k) => <li key={k}>{CONTROL_LABEL[k].replace(/^\d\. /, '')}</li>)}</ol>
      <p>En la sala hay dos puntos de práctica marcados con “?”. Uno es un peligro y el otro una buena práctica. ¡Inspecciónalos!</p>
    </Modal>
  );
}

function MissionLink({ name, color, unlocked = true, onTravel, children }: {
  name: string; color: string; unlocked?: boolean; onTravel: () => void; children: React.ReactNode;
}) {
  const action = unlocked ? 'Ir' : 'Ir en modo libre';
  function travel() {
    const game = useGame.getState();
    if (game.loading.active) return;
    if (world.drive.inCar) {
      closePanel();
      game.toast('Detén el vehículo y baja con E o con el botón de la puerta antes de viajar.', 'info');
      return;
    }
    if (!unlocked) {
      game.updateSettings({ unlockAll: true });
      game.toast('Modo libre activado. Puedes volver a la ruta guiada desde Misiones.', 'info');
    }
    onTravel();
  }
  return (
    <button type="button" className="mission" aria-label={action + ' · ' + name} onClick={travel}>
      <span className="sw" style={{ background: color }} />
      <span className="grow">{children}</span>
      <span className="btn">{action}</span>
    </button>
  );
}

export function MissionsPanel() {
  const missions = useGame((s) => s.missions);
  const settings = useGame((s) => s.settings);
  return (
    <Modal title="Panel de misiones" onClose={closePanel} wide>
      <label className="check"><input type="checkbox" checked={settings.unlockAll}
        onChange={e => useGame.getState().updateSettings({unlockAll: e.target.checked})} />
        Modo libre · acceder a todas las misiones</label>
      <p className="note">Toca una tarjeta para viajar. {settings.unlockAll
        ? 'Desmarca la casilla para volver a la ruta guiada.'
        : '«Ir en modo libre» abre todas las misiones sin cambiar tus notas.'} Al llegar, usa E o toca el botón de interacción.</p>
      <FeriaLink/><CampusLink /><PausaAcceso />
      <div className="mission-list">
        {SECTOR_META.map((m) => {
          const pr = missions[m.id];
          const unlocked = isUnlocked({ missions, settings }, m.id);
          const status = !unlocked ? 'Ruta guiada' : pr?.status === 'completed' ? `${(pr.score??0)>=PASS_SCORE?'Aprobada':'Por mejorar'} · ${pr.score}/100 (mejor ${pr.bestScore})` : pr?.status === 'briefed' ? `En curso · ${Object.keys(pr.findings).length} zonas inspeccionadas` : 'Disponible';
          return (
            <MissionLink key={m.id} unlocked={unlocked} name={m.missionName} color={m.roof}
              onTravel={() => travelToSector(m.id)}>
              <b>{m.missionName}</b> <span className="muted">· {m.name}</span>
                <span className="muted"><small>{status}{!unlocked && ` — primero aprueba con 80/100: ${m.unlockAfter.map((u) => META_BY_ID[u].name).join(' y ')}`}</small></span>
                <span className="muted"><small>Insignia: {m.badge} (≥ {PASS_SCORE} puntos y controles verificados)</small></span>
            </MissionLink>
          );
        })}
      </div>
      <h3>Misiones urbanas (mundo abierto)</h3>
      <div className="mission-list">
        {STREET_MISSIONS.map((def) => {
          const meta = STREET_META.find((m) => m.id === (def.id as string))!;
          const pr = missions[def.id];
          const unlocked = isStreetUnlocked({ missions, settings }, def.id);
          const giver = def.npcs.find((n) => n.manager)!;
          const status = !unlocked ? `Ruta guiada — primero aprueba con 80/100: ${meta.unlockAfter.map((u) => getMissionDef(u)?.missionName ?? META_BY_ID[u as SectorId]?.missionName ?? u).join(', ')}` : pr?.status === 'completed' ? `${(pr.score??0)>=PASS_SCORE?'Aprobada':'Por mejorar'} · ${pr.score}/100` : pr?.status === 'briefed' ? `En curso · ${Object.keys(pr.findings).length}/${def.spots.length} zonas` : `Disponible · habla con ${giver.name}`;
          return (
            <MissionLink key={def.id} unlocked={unlocked} name={def.missionName} color={def.accent}
              onTravel={() => { void useGame.getState().goScene('city', { x: meta.giver.x + Math.sin(meta.giver.face) * 2, z: meta.giver.z + Math.cos(meta.giver.face) * 2, yaw: meta.giver.face + Math.PI }); }}>
              <b>{def.missionName}</b> <span className="muted">· {def.name}</span><span className="muted"><small>{status}</small></span>
            </MissionLink>
          );
        })}
      </div>
      <h3>Escuela de conducción</h3>
      <div className="mission-list">
        <DriveMissionRow />
      </div>
    </Modal>
  );
}

function DriveMissionRow() {
  const drive = useGame((s) => s.drive);
  const status = drive.lesson === 'active' ? 'En curso' : drive.lesson === 'done' ? `Completada · ${drive.score ?? 0}/100 (mejor ${drive.bestScore ?? 0})` : 'Disponible · habla con Carlos Medina, el instructor';
  return (
    <MissionLink name={'Conducción Segura'} color={'#ef6c00'}
              onTravel={() => { void useGame.getState().goScene('city', { x: 16.6, z: 35.2, yaw: 0 }); }}>
              <b>Conducción Segura</b> <span className="muted">· ciudad, carretera, retén y SOAT</span><span className="muted"><small>{status}</small></span>
            </MissionLink>
  );
}

import { insignia } from '../game/pausas';
const ALL_BADGES = [insignia, BADGES.explorador, ...SECTOR_META.map((m) => m.badge), ...STREET_MISSIONS.map((m) => m.badge), BADGES.conductor, BADGES.experto, BADGES.consultor];

export function PerformancePanel() {
  const { xp, badges, missions, profile } = useGame();
  const lv = levelFromXp(xp);
  const done = [...SECTOR_META, ...STREET_MISSIONS.map((d) => ({ id: d.id as SectorId, missionName: d.missionName }))].filter((m) => missions[m.id]?.breakdown);
  const openReport = async (id: SectorId) => {
    if (!getMissionDef(id)) await loadSector(id);
    useGame.setState({ reportSector: id, panel: 'report' });
  };
  return (
    <Modal title="Panel de desempeño" onClose={closePanel} wide>
      <p><b>{profile?.name || 'Explorador'}</b> · {specialtyName(profile?.specialty)} · {lv.rank} · Nivel {lv.level} · {xp} XP</p>
      <Bar label={lv.level===10?'Nivel máximo':`Progreso al nivel ${lv.level + 1}`} v={lv.into} max={lv.next} />
      <h3>Insignias</h3>
      <div className="badges">{ALL_BADGES.map((b) => <div key={b} className={'badge ' + (badges.includes(b) ? 'on' : '')}>{badges.includes(b) ? '🏅' : '🔒'} {b}</div>)}</div>
      <h3>Misiones</h3>
      {done.length === 0 && <p className="muted">Aún no has completado misiones.</p>}
      {done.map((m) => {
        const b = missions[m.id]!.breakdown!;
        return (
          <div key={m.id} className="perf">
            <b>{m.missionName}</b> — {missions[m.id]!.score}/100 <button className="link" onClick={() => openReport(m.id)}>ver informe</button>
            <Bar label="Identificación" v={b.identificacion} max={25} /><Bar label="Valoración" v={b.valoracion} max={20} />
            <Bar label="Prevención" v={b.prevencion} max={25} /><Bar label="Protección" v={b.proteccion} max={15} /><Bar label="Informe" v={b.informe} max={15} />
          </div>
        );
      })}
    </Modal>
  );
}

export function specialtyName(s?: string) {
  return s === 'asesor' ? 'Asesor de protección' : s === 'gestor' ? 'Gestor de prevención' : 'Explorador de riesgos';
}

export function HistoryPanel() {
  const history = useGame((s) => s.history);
  return (
    <Modal title="Historial de visitas empresariales" onClose={closePanel}>
      {history.length === 0 ? <p className="muted">Todavía no hay visitas registradas.</p> : (
        <table className="table">
          <thead><tr><th>Fecha</th><th>Empresa</th><th>Puntaje</th></tr></thead>
          <tbody>{history.map((h, i) => <tr key={i}><td>{new Date(h.date).toLocaleDateString('es-CO')}</td><td>{h.company}<br /><small className="muted">{getMissionDef(h.sector)?.name ?? h.sector}</small></td><td>{h.score} {h.passed ? '✔' : ''}</td></tr>)}</tbody>
        </table>
      )}
    </Modal>
  );
}

export function InventoryPanel() {
  const { missions, sector, badges, scene } = useGame();
  const [cool, setCool] = useState(false);
  const evidences = SECTOR_META.flatMap((m) => {
    const sec = getLoadedSector(m.id);
    const pr = missions[m.id];
    if (!sec || !pr) return [];
    return Object.values(pr.findings).map((f) => ({ sector: m.name, title: sec.spots.find((s) => s.id === f.spotId)?.title ?? f.spotId, hazard: sec.spots.find((s) => s.id === f.spotId)?.hazard }));
  });
  const cur = sector && missions[sector.id];
  const detector = () => {
    world.highlightUntil = performance.now() + 8000;
    setCool(true);
    setTimeout(() => setCool(false), 8000);
    closePanel();
  };
  return (
    <Modal title="Maletín de herramientas" onClose={closePanel} wide>
      <div className="tools">
        <div className="tool">
          <b>🔍 Detector de zonas</b>
          <p className="muted">Resalta durante 8 s todos los puntos de inspección del lugar, incluso lejanos.</p>
          <button className="btn" disabled={cool || scene === 'city'} onClick={detector}>Usar</button>
        </div>
        <div className="tool">
          <b>📋 Lista de verificación</b>
          {cur && sector ? (
            <p>{sector.missionName}: {Object.keys(cur.findings).length}/{sector.spots.length} zonas inspeccionadas · mínimo {sector.minRequired} peligros.</p>
          ) : <p className="muted">Entra a una empresa para ver su lista.</p>}
        </div>
        <div className="tool"><b>🏅 Insignias</b><p>{badges.length ? badges.join(', ') : 'Ninguna aún'}</p></div>
      </div>
      <h3>Evidencias registradas ({evidences.length})</h3>
      <ul className="fb-list">{evidences.map((e, i) => <li key={i} className={e.hazard ? 'good' : ''}><small className="muted">{e.sector}</small> · {e.title}</li>)}</ul>
    </Modal>
  );
}

export function SettingsPanel() {
  const { settings, updateSettings, wipe } = useGame();
  const [confirm, setConfirm] = useState(false);
  const bytes = useMemo(() => {
    try {
      const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      return entries.reduce((a, e) => a + (e.transferSize || e.encodedBodySize || 0), 0);
    } catch { return 0; }
  }, []);
  return (
    <Modal title="Configuración" onClose={() => useGame.getState().openPanel('pause')}>
      <div className="form">
        <Graphics />
        <label className="check"><input type="checkbox" checked={settings.pointClick} onChange={(e) => updateSettings({ pointClick: e.target.checked })} /> Movimiento por puntos (clic o toque en el piso / “Ir a” desde el mapa)</label>
        <label>Sensibilidad de cámara: {settings.sensitivity.toFixed(1)}
          <input type="range" min={0.3} max={2.5} step={0.1} value={settings.sensitivity} onChange={(e) => updateSettings({ sensitivity: +e.target.value })} />
        </label>
        <label>Campo de visión: {settings.fov ?? 60}°
          <input type="range" min={45} max={80} step={1} value={settings.fov ?? 60} onChange={(e) => updateSettings({ fov: +e.target.value })} />
        </label>
        <label className="check"><input type="checkbox" checked={settings.ambientSound ?? true} onChange={(e) => updateSettings({ ambientSound: e.target.checked })} /> Sonidos ambientales (ciudad, oficinas, mina)</label>
        <label className="check"><input type="checkbox" checked={settings.invertY} onChange={(e) => updateSettings({ invertY: e.target.checked })} /> Invertir eje vertical</label>
        <label className="check"><input type="checkbox" checked={settings.sound} onChange={(e) => updateSettings({ sound: e.target.checked })} /> Sonido</label>
        <label className="check"><input type="checkbox" checked={settings.largeText} onChange={(e) => updateSettings({ largeText: e.target.checked })} /> Texto grande</label>
        <label className="check"><input type="checkbox" checked={settings.reducedMotion} onChange={(e) => updateSettings({ reducedMotion: e.target.checked })} /> Reducir animaciones y movimientos de cámara</label>
        <label className="check"><input type="checkbox" checked={settings.showFps} onChange={(e) => updateSettings({ showFps: e.target.checked })} /> Mostrar FPS</label>
        <label className="check"><input type="checkbox" checked={settings.unlockAll} onChange={(e) => updateSettings({ unlockAll: e.target.checked })} /> Modo docente: desbloquear todos los sectores</label>
        <button className="btn" onClick={() => updateSettings(DEFAULT_SETTINGS)}>Restaurar valores</button>
        <p className="note">Datos descargados en esta sesión (aprox.): <b>{(bytes / 1024 / 1024).toFixed(2)} MB</b>. El progreso se guarda solo en este navegador (localStorage).</p>
        {!confirm ? <button className="btn danger" onClick={() => setConfirm(true)}>Borrar progreso</button> : (
          <div className="row"><span>¿Seguro? Se perderán misiones, XP e insignias.</span><button className="btn danger" onClick={() => { wipe(); }}>Sí, borrar</button><button className="btn" onClick={() => setConfirm(false)}>Cancelar</button></div>
        )}
      </div>
    </Modal>
  );
}

export function HelpPanel() {
  return (
    <Modal title="Controles y ayuda" onClose={() => useGame.getState().openPanel('pause')}>
      <table className="table">
        <tbody>
          <tr><td><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / flechas</td><td>Desplazarse</td></tr>
          <tr><td><kbd>Shift</kbd></td><td>Correr</td></tr>
          <tr><td>Arrastrar mouse · rueda</td><td>Girar cámara · acercar/alejar</td></tr>
          <tr><td><kbd>Q</kbd> / <kbd>R</kbd></td><td>Girar cámara con teclado</td></tr>
          <tr><td><kbd>E</kbd></td><td>Interactuar / avanzar diálogo</td></tr>
          <tr><td><kbd>M</kbd></td><td>Mapa</td></tr>
          <tr><td><kbd>I</kbd></td><td>Maletín (inventario)</td></tr>
          <tr><td><kbd>Esc</kbd></td><td>Pausa / cerrar ventana</td></tr>
          <tr><td>Conducción</td><td><kbd>W</kbd>/<kbd>S</kbd> acelerar y frenar · <kbd>A</kbd>/<kbd>D</kbd> dirección · <kbd>Espacio</kbd> freno · <kbd>B</kbd> cinturón · <kbd>L</kbd> luces · <kbd>Z</kbd>/<kbd>C</kbd> direccionales · <kbd>F</kbd> subir/bajar</td></tr>
          <tr><td>Celular</td><td>Joystick (izquierda), arrastrar para cámara, botones contextuales</td></tr>
          <tr><td>Accesibilidad</td><td>Movimiento por puntos en Configuración y “Modo sin 3D” desde el menú principal</td></tr>
        </tbody>
      </table>
      <p className="note">{DISCLAIMER}</p>
    </Modal>
  );
}

export function PausePanel() {
  const openPanel = useGame((s) => s.openPanel);
  return (
    <Modal title={`${GAME.name} — Pausa`} onClose={closePanel}>
      <div className="menu-col">
        <button className="btn primary" onClick={closePanel}>Continuar</button>
        <button className="btn" onClick={() => openPanel('missions')}>Misiones</button>
        <button className="btn" onClick={() => openPanel('insurance')}>Biblioteca de seguros</button>
        <button className="btn" onClick={() => openPanel('proteccion')}>Mi protección personal</button>
        <button className="btn" onClick={() => openPanel('insurers')}>Aseguradoras (ficticias)</button>
        <button className="btn" onClick={() => openPanel('risks')}>Biblioteca de riesgos</button>
        <button className="btn" onClick={() => openPanel('performance')}>Desempeño</button>
        <button className="btn" onClick={() => openPanel('settings')}>Configuración</button>
        <button className="btn" onClick={() => openPanel('help')}>Controles y ayuda</button>
        <button className="btn" onClick={() => useGame.setState({ panel: null, screen: 'menu' })}>Menú principal</button>
        <p className="muted"><small>El progreso se guarda automáticamente en este navegador.</small></p>
      </div>
    </Modal>
  );
}

export { SECTOR_META };
