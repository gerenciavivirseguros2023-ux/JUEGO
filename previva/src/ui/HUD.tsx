import { TouchGuide } from './TouchGuide';
import { useEffect, useRef, useState } from 'react';
import { useGame } from '../game/store';
import { world, input, interactNearest, fpsMeter } from '../game/world';
import { ROADS, CITY_HALF } from '../game/cityData';
import { SECTOR_META } from '../game/content/sectors';
import { STREET_MISSIONS } from '../game/content/street';
import { STATION_BY_ID } from '../game/metro';
import { buildLayout } from '../game/layout';
import { levelFromXp } from '../game/scoring';
import { BrandLogo } from './common';
import { BRAND } from '../game/brand';
import { CAPITAL_BY_ID } from '../game/content/capitals';

const capitalPlace = (id: string) => { const c = CAPITAL_BY_ID[id]; return c ? `${c.name}, ${c.dept} · ${c.temp} °C` : ''; };

export function HUD() {
  const { profile, xp, scene, sector, missions, nearby, settings, openPanel, panel, dialog } = useGame();
  const trackDef = (scene === 'city' ? STREET_MISSIONS.find((d) => missions[d.id]?.status === 'briefed') : undefined) ?? (scene !== 'city' && scene !== 'hq' ? sector ?? undefined : undefined);
  const lv = levelFromXp(xp);
  const m = trackDef ? missions[trackDef.id] : undefined;
  const found = trackDef && m ? trackDef.spots.filter((s) => s.hazard && m.findings[s.id]).length : 0;
  const inspected = m ? Object.keys(m.findings).length : 0;
  const metroSt = useGame((s) => s.metroStation);
  const place = scene === 'city' ? 'Bogotá D.C. · Distrito Vivir' : scene === 'hq' ? 'Centro Vivir Seguros' : scene === 'metro' ? `Metro · Estación ${STATION_BY_ID[metroSt]?.name ?? ''}` : scene === 'centrocomercial' ? (useGame.getState().exitTo?.mall ? `C.C. ${useGame.getState().exitTo?.mall}` : useGame.getState().exitTo?.scene === 'barranquilla' ? 'Barranquilla · C.C. Brisas del Caribe' : 'Centro Comercial Guayacán Plaza') : scene === 'capital' ? capitalPlace(useGame.getState().cityId) : scene === 'barranquilla' ? 'Barranquilla, Atlántico · 32 °C' : scene === 'bodega' ? 'Terminal Caribe Logística · Puerto' : scene === 'hogar' ? 'Hogar Comunitario Los Girasoles'  : scene === 'carretera' ? 'Vía a la sabana' : scene === 'aseguradora' ? 'Oficina de seguros' : sector?.company ?? '';
  const ring = 2 * Math.PI * 20;
  const manager = trackDef?.npcs.find((n) => n.manager);
  const objective = useGame((s) => s.objective);
  const [trackerOpen, setTrackerOpen] = useState(true);
  useEffect(() => {
    setTrackerOpen(true);
    const t = setTimeout(() => setTrackerOpen(false), 10000);
    const h = () => { setTrackerOpen(true); };
    window.addEventListener('previva:objetivo', h);
    return () => { clearTimeout(t); window.removeEventListener('previva:objetivo', h); };
  }, [objective?.id, trackDef?.id]);
  const objectives = trackDef ? [
    { done: !!m && m.status !== 'available', text: `Habla con ${manager?.name}` },
    { done: !!m && found >= trackDef.minRequired, text: `Registra ${trackDef.minRequired} peligros (${found}/${trackDef.minRequired})` },
    { done: m?.status === 'completed', text: 'Entrega el informe (Etapa 6)' },
  ] : [];
  return (
    <>
      <div className="hud-top">
        <div className="hud-card hud-id">
          <svg width="46" height="46" viewBox="0 0 46 46" className="lvl-ring" aria-label={`Nivel ${lv.level}`}>
            <circle cx="23" cy="23" r="20" className="ring-bg" />
            <circle cx="23" cy="23" r="20" className="ring-fg" strokeDasharray={ring} strokeDashoffset={ring * (1 - lv.into / lv.next)} />
            <text x="23" y="28" textAnchor="middle">{lv.level}</text>
          </svg>
          <div className="hud-id-text">
            <b>{profile?.name || 'Explorador'}</b>
            <small>{lv.into}/{lv.next} XP · {lv.rank}</small>
            <div className="xp"><div style={{ width: `${(lv.into / lv.next) * 100}%` }} /></div>
          </div>
          <BrandLogo variant="dark" height={22} />
        </div>
        <div className="hud-place" aria-live="polite"><span className="dot" />{place}</div>
        <div className="hud-btns">
          <button className="icon-btn" onClick={() => openPanel('map')} title="Mapa (M)" aria-label="Mapa"><Icon name="map" /></button>
          <button className="icon-btn" onClick={() => openPanel('inventory')} title="Maletín (I)" aria-label="Maletín"><Icon name="case" /></button>
          <button className="icon-btn" onClick={() => openPanel('missions')} title="Misiones" aria-label="Misiones"><Icon name="list" /></button>
          <button className="icon-btn" onClick={() => openPanel('pause')} title="Pausa (Esc)" aria-label="Pausa"><Icon name="pause" /></button>
        </div>
      </div>
      {trackDef && (
        <div className={'hud-card tracker' + (trackerOpen ? '' : ' collapsed')} onClick={() => setTrackerOpen(true)}>
          <div className="tracker-head"><span className="tag-mission">MISIÓN</span><b>{trackDef.missionName}</b></div>
          {m?.status === 'briefed' && <div className="tracker-meta">Zonas inspeccionadas {inspected}/{trackDef.spots.length}</div>}
          <ul>{objectives.map((o, i) => <li key={i} className={o.done ? 'done' : ''}><span className="chk" />{o.text}</li>)}</ul>
          {m?.status === 'completed' && <div className="tracker-meta ok">Completada · {m.score}/100</div>}
        </div>
      )}
      <Minimap />
      {nearby && !panel && !dialog && (
        <button className="prompt" onClick={() => interactNearest()}>
          <kbd>E</kbd> {nearby.label}
        </button>
      )}
      {settings.showFps && <Fps />}
    </>
  );
}

function Icon({ name }: { name: 'map' | 'case' | 'list' | 'pause' }) {
  const p: Record<string, string> = {
    map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
    case: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
    list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
    pause: 'M8 5v14M16 5v14',
  };
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={p[name]} /></svg>;
}

function Fps() {
  const [f, setF] = useState(0);
  useEffect(() => { const t = setInterval(() => setF(fpsMeter.fps), 500); return () => clearInterval(t); }, []);
  return <div className="fps">{f} FPS</div>;
}

/** Minimapa circular orientado según la cámara (rumbo arriba), con brújula y cono de visión. */
function Minimap() {
  const ref = useRef<HTMLCanvasElement>(null);
  const scene = useGame((s) => s.scene);
  const sector = useGame((s) => s.sector);
  useEffect(() => {
    const cv = ref.current!;
    const g = cv.getContext('2d')!;
    const layout = sector ? buildLayout(sector) : null;
    let raf = 0, last = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 66) return;
      last = t;
      const W = cv.width, H = cv.height, R = W / 2 - 3;
      const st = useGame.getState();
      g.clearRect(0, 0, W, H);
      g.save();
      g.beginPath(); g.arc(W / 2, H / 2, R, 0, Math.PI * 2); g.clip();
      g.fillStyle = scene === 'city' ? '#5e7f52' : scene === 'barranquilla' || scene === 'capital' ? '#c9c08f' : '#1f2925';
      g.fillRect(0, 0, W, H);
      const scale = scene === 'city' || scene === 'barranquilla' || scene === 'capital' ? 1.15 : 3.4;
      const px = world.player.x, pz = world.player.z;
      // rotar el mapa para que la dirección de la cámara quede arriba
      const heading = world.camera.yaw;
      g.translate(W / 2, H / 2);
      g.rotate(heading);
      const tx = (x: number) => (x - px) * scale;
      const tz = (z: number) => (z - pz) * scale;
      if (scene === 'city') {
        g.fillStyle = '#c9c3b6';
        for (const bx of [-60, 0, 60]) for (const bz of [-60, 0, 60]) g.fillRect(tx(bx - 25), tz(bz - 25), 50 * scale, 50 * scale);
        g.fillStyle = '#3d4247';
        for (const r of ROADS) { g.fillRect(tx(-CITY_HALF), tz(r - 5), CITY_HALF * 2 * scale, 10 * scale); g.fillRect(tx(r - 5), tz(-CITY_HALF), 10 * scale, CITY_HALF * 2 * scale); }
        g.fillStyle = BRAND.green; g.fillRect(tx(-14), tz(-10), 28 * scale, 20 * scale);
        for (const m of SECTOR_META) { g.fillStyle = m.roof; g.fillRect(tx(m.block[0] - 15), tz(m.block[1] - 10), 30 * scale, 20 * scale); }
      } else if (scene === 'capital') {
        const cc = CAPITAL_BY_ID[st.cityId];
        if (cc?.env.river) { g.fillStyle = '#5a7f95'; g.fillRect(tx(-500), tz(-500), 388 * scale, 1000 * scale); }
        if (cc?.env.sea) { g.fillStyle = '#2a8fb0'; g.fillRect(tx(-500), tz(112), 1000 * scale, 400 * scale); }
        g.fillStyle = '#d8cdb0'; g.fillRect(tx(-22), tz(-22), 44 * scale, 44 * scale);
        g.fillStyle = '#3d4247';
        for (const r of [-26, 26]) { g.fillRect(tx(-118), tz(r - 4), 236 * scale, 8 * scale); g.fillRect(tx(r - 4), tz(-118), 8 * scale, 236 * scale); }
        g.fillStyle = '#d9b77a'; g.fillRect(tx(-20), tz(48), 40 * scale, 52 * scale);
        g.fillStyle = '#00695c'; g.fillRect(tx(54), tz(64), 44 * scale, 24 * scale);
        g.fillStyle = '#8d6e63'; g.fillRect(tx(-11), tz(-65), 22 * scale, 30 * scale);
      } else if (scene === 'barranquilla') {
        g.fillStyle = '#8a7a55'; g.fillRect(tx(-400), tz(-400), (400 - 100) * scale, 800 * scale);
        g.fillStyle = '#e6d7b4'; g.fillRect(tx(-100), tz(-42), 27 * scale, 164 * scale);
        g.fillStyle = '#3d4247';
        g.fillRect(tx(-72), tz(-46), 12 * scale, 168 * scale); g.fillRect(tx(-72), tz(-46), 210 * scale, 12 * scale);
        g.fillRect(tx(-58), tz(0), 118 * scale, 7 * scale); g.fillRect(tx(-58), tz(23), 118 * scale, 7 * scale); g.fillRect(tx(-13), tz(30), 10 * scale, 92 * scale);
        g.fillStyle = '#a8a294'; g.fillRect(tx(-99), tz(-127), 75 * scale, 75 * scale);
        g.fillStyle = '#d9b77a'; g.fillRect(tx(2), tz(44), 72 * scale, 74 * scale);
        g.fillStyle = '#00838f'; g.fillRect(tx(34), tz(-95), 52 * scale, 26 * scale);
      } else if (layout) {
        for (const r of layout.rooms) { g.fillStyle = r.def.floor ?? '#999'; g.fillRect(tx(r.x0), tz(r.z0), (r.x1 - r.x0) * scale, (r.z1 - r.z0) * scale); }
        g.strokeStyle = '#f2f2f2'; g.lineWidth = 2;
        for (const w of layout.walls) { g.beginPath(); g.moveTo(tx(w.x1), tz(w.z1)); g.lineTo(tx(w.x2), tz(w.z2)); g.stroke(); }
      } else {
        g.fillStyle = '#e9ece6'; g.fillRect(tx(-15), tz(-11), 30 * scale, 22 * scale);
        g.strokeStyle = '#9aa'; g.lineWidth = 1.5; g.strokeRect(tx(-15), tz(-11), 30 * scale, 22 * scale);
      }
      if (world.route.length) {
        g.beginPath(); g.moveTo(0,0);
        for(const [x,z] of world.route)g.lineTo(tx(x),tz(z));
        g.strokeStyle='#22372b';g.lineWidth=6;g.stroke();
        g.strokeStyle='#ffdb48';g.lineWidth=3;g.stroke();
      }
      // marcadores
      const briefed = scene === 'city' || (st.sector ? st.missions[st.sector.id]?.status === 'briefed' : true);
      world.interactables.forEach((i) => {
        if (!i.mapColor) return;
        if (i.kind === 'spot' && scene !== 'hq' && !briefed) return;
        let x = tx(i.x), z = tz(i.z);
        const d = Math.hypot(x, z);
        const edge = i.kind === 'door' && d > R - 8;
        if (edge) { x = (x / d) * (R - 8); z = (z / d) * (R - 8); }
        g.save(); g.translate(x, z); g.rotate(-heading);
        g.fillStyle = i.mapColor; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1.5;
        if (i.kind === 'door') { g.beginPath(); g.moveTo(0, -7); g.lineTo(6, 0); g.lineTo(0, 7); g.lineTo(-6, 0); g.closePath(); g.fill(); g.stroke(); }
        else if (i.kind === 'npc') { g.beginPath(); g.arc(0, 0, 4.5, 0, Math.PI * 2); g.fill(); g.stroke(); }
        else if (i.kind === 'spot') { g.fillRect(-4, -4, 8, 8); g.strokeRect(-4, -4, 8, 8); g.fillStyle = '#000'; g.font = 'bold 8px system-ui'; g.textAlign = 'center'; g.fillText(i.mapColor === '#2e7d32' ? '✓' : '?', 0, 3); }
        else { g.beginPath(); g.arc(0, 0, 3.5, 0, Math.PI * 2); g.fill(); }
        g.restore();
      });
      // ruta GPS hacia el objetivo (por las calles en la ciudad)
      const o = world.objective;
      if (o) {
        const pts: [number, number][] = [[px, pz]];
        if (scene === 'city') {
          const near = (v: number) => ROADS.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
          const rz = near(pz), rx = near(o.x);
          pts.push([px, rz], [rx, rz], [rx, o.z]);
        }
        pts.push([o.x, o.z]);
        g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 7; g.lineJoin = 'round'; g.lineCap = 'round';
        g.beginPath(); pts.forEach(([x, z], k) => (k ? g.lineTo(tx(x), tz(z)) : g.moveTo(tx(x), tz(z)))); g.stroke();
        g.strokeStyle = '#f2c94c'; g.lineWidth = 4;
        g.beginPath(); pts.forEach(([x, z], k) => (k ? g.lineTo(tx(x), tz(z)) : g.moveTo(tx(x), tz(z)))); g.stroke();
        let ox = tx(o.x), oz = tz(o.z); const od = Math.hypot(ox, oz);
        if (od > R - 10) { ox = (ox / od) * (R - 10); oz = (oz / od) * (R - 10); }
        g.save(); g.translate(ox, oz); g.rotate(-heading);
        g.fillStyle = '#f2c94c'; g.strokeStyle = '#3a2a00'; g.lineWidth = 2;
        g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#3a2a00'; g.font = 'bold 9px system-ui'; g.textAlign = 'center'; g.fillText('★', 0, 3);
        g.restore();
      }
      g.restore();
      // cono de visión y jugador (siempre hacia arriba)
      g.save();
      g.translate(W / 2, H / 2);
      const rel = -(world.player.yaw - (heading + Math.PI));
      const cone = g.createRadialGradient(0, 0, 4, 0, 0, 42);
      cone.addColorStop(0, 'rgba(255,255,255,.35)'); cone.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = cone; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 42, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); g.closePath(); g.fill();
      g.rotate(rel);
      g.fillStyle = '#ffffff'; g.strokeStyle = '#0b3d20'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3); g.lineTo(-7, 7); g.closePath(); g.fill(); g.stroke();
      g.restore();
      // anillo y brújula
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3;
      g.beginPath(); g.arc(W / 2, H / 2, R, 0, Math.PI * 2); g.stroke();
      const nx = W / 2 + Math.sin(heading) * (R - 2), ny = H / 2 - Math.cos(heading) * (R - 2);
      g.fillStyle = '#0b3d20'; g.beginPath(); g.arc(nx, ny, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.font = 'bold 11px system-ui'; g.textAlign = 'center'; g.fillText('N', nx, ny + 4);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [scene, sector]);
  return <canvas ref={ref} className="minimap" width={176} height={176} onClick={() => useGame.getState().openPanel('map')} aria-label="Minimapa: toca para abrir el mapa" />;
}

export function TouchControls() {
  const nearby = useGame((s) => s.nearby);
  const blocked = useGame((s) => !!s.panel || !!s.dialog);
  const [inCar,setInCar]=useState(world.drive.inCar);
  useEffect(()=>{const timer=setInterval(()=>setInCar(world.drive.inCar),250);return ()=>clearInterval(timer)},[]);
  const [run, setRun] = useState(false);
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const active = useRef<number | null>(null);
  const move = (e: React.PointerEvent) => {
    if (active.current !== e.pointerId) return;
    const r = base.current!.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const max = r.width / 2;
    const d = Math.hypot(dx, dy);
    if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
    knob.current!.style.transform = `translate(${dx}px, ${dy}px)`;
    input.joy.x = dx / max;
    input.joy.y = -dy / max;
  };
  const end = (e: React.PointerEvent) => {
    if (active.current !== e.pointerId) return;
    active.current = null;
    knob.current!.style.transform = '';
    input.joy.x = 0; input.joy.y = 0;
  };
  const sector=useGame(s=>s.sector);
  useEffect(()=>{
    if(blocked||inCar)setRun(false);
    return ()=>{active.current=null;input.joy.x=0;input.joy.y=0;input.run=false};
  },[blocked,inCar]);
  if (blocked || inCar) return null;
  return (
    <>
      <TouchGuide sector={sector}/>
      <div
        ref={base}
        className="joy"
        onPointerDown={(e) => { e.stopPropagation(); active.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
        onPointerMove={(e) => { e.stopPropagation(); move(e); }}
        onPointerUp={(e) => { e.stopPropagation(); end(e); }}
        onPointerCancel={end} onLostPointerCapture={end}
        aria-label="Joystick de movimiento"
      >
        <span className="move-caption">Mover</span><div ref={knob} className="knob" />
      </div>
      <div className="touch-btns" onPointerDown={(e) => e.stopPropagation()}>
        <button className={'tbtn ' + (run ? 'on' : '')} onClick={() => { input.run = !run; setRun(!run); }} aria-pressed={run}>{run?'Andar':'Correr'}</button>
        <button className="tbtn big" disabled={!nearby} onClick={() => interactNearest()} aria-label={nearby?.label??'Acércate para interactuar'}>{nearby?.id.startsWith('spot-')?'Revisar':nearby?.id.startsWith('npc-')?'Hablar':nearby?'Usar':'Acción'}</button>
      </div>
    </>
  );
}
