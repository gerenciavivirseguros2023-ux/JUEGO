import { useAuth, signInGoogle, signOutGoogle, authReady } from '../game/auth';
import { BrandLogo } from './common';
import { GAME, BRAND } from '../game/brand';
import { DISCLAIMER } from '../game/content/insurance';

function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export function LoginScreen() {
  const { status, busy, error } = useAuth();
  return (
    <div className="menu-screen start-screen">
      <div className="menu-card login-card">
        <div className="menu-brand"><BrandLogo variant="light" height={64} /></div>
        <h1 className="title">{GAME.name}</h1>
        <p className="tagline">{GAME.tagline}</p>
        {status === 'checking' ? (
          <p className="lead" aria-live="polite">Cargando…</p>
        ) : !authReady() ? (
          <><p className="warn-box" role="alert">{error}</p>
          <button className="btn primary" onClick={() => location.reload()}>Reintentar conexión</button></>
        ) : (
          <>
            <p className="lead">Ingresa con Google para jugar. Tu personaje, progreso e insignias se guardan en este navegador.</p>
            <button className="btn big google-btn" disabled={busy} onClick={() => void signInGoogle()}>
              <GoogleG /> {busy ? 'Conectando con Google…' : 'Ingresar con Google'}
            </button>
            {error && <p className="warn-box" role="alert">{error}</p>}
            <p className="fine">
              Al ingresar, Vivir Seguros recibe de Google solo tu nombre, tu correo y tu foto de perfil, que se usan únicamente para identificarte dentro del juego (Ley 1581 de 2012, protección de datos personales). Tu contraseña nunca pasa por el juego.
            </p>
          </>
        )}
        <p className="motto">{BRAND.motto}</p>
        <p className="fine">{DISCLAIMER}</p>
      </div>
    </div>
  );
}

export function AccountChip() {
  const { status, user } = useAuth();
  if (status !== 'signedIn' || !user) return null;
  return (
    <div className="account-chip">
      {user.photo ? <img src={user.photo} alt="" referrerPolicy="no-referrer" width={32} height={32} /> : <span className="avatar-fallback">{(user.name || user.email || '?').slice(0, 1).toUpperCase()}</span>}
      <span className="account-name"><b>{user.name || 'Jugador'}</b><small>{user.email}</small></span>
      <button className="btn small" onClick={() => void signOutGoogle()}>Cerrar sesión</button>
    </div>
  );
}
