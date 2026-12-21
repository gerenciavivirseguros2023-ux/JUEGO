import { FeriaLink } from './FeriaPanel';
import { useState } from 'react';
import { CampusLink } from './Academia';
import { useGame } from '../game/store';
import { BrandLogo } from './common';
import { GAME, BRAND } from '../game/brand';
import { DISCLAIMER, INTERMEDIARY_NOTE } from '../game/content/insurance';
import type { Appearance, Specialty } from '../game/types';
import { AvatarPreview } from './AvatarPreview';
import { Graphics } from './Graphics';
import { AccountChip } from './Login';
import { useAuth } from '../game/auth';
import { ALL_CITIES } from '../game/content/capitals';
import { travelTo } from './BaqUI';

export function MainMenu({ webgl }: { webgl: boolean }) {
  const profile = useGame((s) => s.profile);
  const setScreen = useGame((s) => s.setScreen);
  const goScene = useGame((s) => s.goScene);
  return (
    <div className="menu-screen start-screen">
      <div className="menu-card">
        <AccountChip />
        <div className="menu-brand"><BrandLogo variant="light" height={64} /></div>
        <h1 className="title">{GAME.name}</h1>
        <p className="tagline">{GAME.tagline}</p>
        <p className="lead">Explora Colombia en 3D. Descubre peligros, toma decisiones y aprende a proteger a las personas.</p>
        {webgl && <Graphics />}
        {!webgl && <p className="warn-box">Tu navegador o dispositivo no tiene WebGL 2 disponible. Puedes jugar las misiones en el <b>Modo sin 3D</b>.</p>}
        <div className="menu-col">
          {profile && webgl && <button className="btn primary big" onClick={() => { setScreen('game'); void goScene('hq'); }}>Continuar como {profile.name || 'Explorador'}</button>}
          {webgl && <button className={'btn big ' + (profile ? '' : 'primary')} onClick={() => setScreen('create')}>{profile ? 'Nueva partida' : 'Comenzar'}</button>}
          <button className="btn" onClick={() => { if (!profile) useGame.setState({ profile: { name: '', specialty: 'explorador', appearance: { skin: '#c68e6a', hair: '#3b2a1f', hairStyle: 'corto', shirt: BRAND.green, pants: '#2f3b4c', vest: true } } }); setScreen('textmode'); }}>Modo sin 3D (accesible)</button>
          <FeriaLink/><CampusLink /><button className="btn big taller-btn" onClick={() => startTallerMadres(webgl)}>🎓 Soy madre comunitaria: aprender a inscribirme al curso de 50 horas del SG-SST</button>
        </div>
        <p className="motto">{BRAND.motto}</p>
        <p className="fine">{DISCLAIMER} {INTERMEDIARY_NOTE} Videojuego educativo con recursos originales; empresas y personajes ficticios.</p>
      </div>
    </div>
  );
}

const SKINS = ['#f1c9a5', '#e0b08a', '#c68e6a', '#a86f4c', '#8d5a3b', '#5c3b25'];
const HAIRS = ['#121212', '#3b2a1f', '#6d4c41', '#b5835a', '#d9c27a', '#9e9e9e'];
const SHIRTS = ['#ffffff', BRAND.green, '#1565c0', '#c9b8a2', '#c62828', '#6a1b9a', '#455a64'];
const PANTS = ['#2f3b4c', '#212121', '#5d4037', '#37474f', '#1b5e20'];

export function CharacterCreator() {
  const newGame = useGame((s) => s.newGame);
  const setScreen = useGame((s) => s.setScreen);
  const [startCity, setStartCity] = useState('bogota');
  const [name, setName] = useState(() => (useAuth.getState().user?.name ?? '').split(' ')[0].slice(0, 24));
  const [specialty, setSpecialty] = useState<Specialty>('explorador');
  const [look, setLook] = useState<Appearance>({ skin: SKINS[2], hair: HAIRS[1], hairStyle: 'corto', shirt: '#ffffff', pants: PANTS[0], vest: true, body: 'm', outfit: 'explorador', jacket: '#00602a' });
  const sw = (key: keyof Appearance, colors: string[]) => (
    <div className="swatches" role="radiogroup">
      {colors.map((c) => <button key={c} role="radio" aria-checked={look[key] === c} aria-label={c} className={'swatch ' + (look[key] === c ? 'on' : '')} style={{ background: c }} onClick={() => setLook({ ...look, [key]: c })} />)}
    </div>
  );
  return (
    <div className="menu-screen">
      <div className="menu-card wide creator">
        <div className="creator-preview"><AvatarPreview look={look} /></div>
        <div className="creator-form">
          <h2>Crea tu Explorador de Riesgos</h2>
          <label>Nombre (opcional)
            <input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Ana, Carlos…" />
          </label>
          <fieldset>
            <legend>Especialidad</legend>
            <div className="seg">
              {([['explorador', 'Explorador'], ['asesor', 'Asesor'], ['gestor', 'Gestor de prevención']] as [Specialty, string][]).map(([k, l]) => (
                <button key={k} className={'btn ' + (specialty === k ? 'primary' : '')} onClick={() => setSpecialty(k)}>{l}</button>
              ))}
            </div>
            <small className="muted">{specialty === 'explorador' ? 'Recorre y descubre peligros en todos los sectores.' : specialty === 'asesor' ? 'Enfocado en relacionar soluciones de protección con los riesgos.' : 'Enfocado en controles preventivos y SG-SST.'}</small>
          </fieldset>
          <label>Personaje</label>
          <div className="seg">
            {([['m', 'Hombre'], ['f', 'Mujer']] as const).map(([k, l]) => <button key={k} className={'btn ' + (look.body === k ? 'primary' : '')} onClick={() => setLook({ ...look, body: k, hairStyle: k === 'f' && look.hairStyle === 'corto' ? 'largo' : look.hairStyle })}>{l}</button>)}
          </div>
          <label>Vestimenta</label>
          <div className="seg">
            {([['explorador', 'Explorador de campo (chaleco)'], ['asesor', 'Asesor (traje corporativo)']] as const).map(([k, l]) => <button key={k} className={'btn ' + (look.outfit === k ? 'primary' : '')} onClick={() => setLook({ ...look, outfit: k, vest: k === 'explorador' })}>{l}</button>)}
          </div>
          {look.outfit === 'asesor' && <><label>Chaqueta</label>{sw('jacket', ['#00602a', '#263238', '#6b4a2f', '#1f3b5c', '#4a4a4a'])}</>}
          <label>Tono de piel</label>{sw('skin', SKINS)}
          <label>Cabello</label>{sw('hair', HAIRS)}
          <div className="seg">
            {(['corto', 'largo', 'recogido', 'rizado', 'rapado'] as const).map((h) => <button key={h} className={'btn ' + (look.hairStyle === h ? 'primary' : '')} onClick={() => setLook({ ...look, hairStyle: h })}>{h}</button>)}
          </div>
          <label>Camisa</label>{sw('shirt', SHIRTS)}
          <label>Pantalón</label>{sw('pants', PANTS)}
          <label className="check"><input type="checkbox" checked={look.vest} onChange={(e) => setLook({ ...look, vest: e.target.checked })} /> Chaleco reflectivo</label>
          {look.body !== 'f' && <label className="check"><input type="checkbox" checked={!!look.beard} onChange={(e) => setLook({ ...look, beard: e.target.checked })} /> Barba</label>}
          <label>Ciudad de inicio
            <select value={startCity} onChange={(e) => setStartCity(e.target.value)} aria-label="Ciudad de inicio">
              {ALL_CITIES.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.dept}</option>)}
            </select>
          </label>
          <small className="muted">En Bogotá está el Centro Vivir Seguros con las misiones de inspección. Puedes viajar a cualquier capital desde el mapa.</small>
          <div className="row end">
            <button className="btn" onClick={() => setScreen('menu')}>Volver</button>
            <button className="btn primary big" onClick={() => newGame({ name: name.trim(), specialty, appearance: look }, startCity === 'bogota' ? undefined : () => travelTo(startCity))}>Comenzar aventura</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Acceso directo al taller Posipedia: entra al hogar comunitario y abre el paso a paso. */
function startTallerMadres(webgl: boolean) {
  const st = useGame.getState();
  if (!st.profile) useGame.setState({ profile: { name: '', specialty: 'explorador', appearance: { skin: '#a86f4c', hair: '#2b1d14', hairStyle: 'recogido', shirt: '#ef6c00', pants: '#37474f', vest: false, body: 'f', outfit: 'casual' } }, tutorialSeen: true });
  useGame.setState({ exitTo: null });
  if (!webgl) { st.setScreen('textmode'); st.openPanel('posipedia'); return; }
  st.setScreen('game');
  void st.goScene('hogar').then(() => setTimeout(() => useGame.getState().openPanel('posipedia'), 600));
}
