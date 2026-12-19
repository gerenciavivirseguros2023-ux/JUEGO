// Inicio de sesión con Google (Firebase Authentication, plan Spark: sin costo).
// La configuración pública del proyecto se lee en tiempo de ejecución desde /__/firebase/init.json,
// que Firebase Hosting sirve automáticamente. En desarrollo, pruebas o la versión de un solo archivo
// ese archivo no existe y el juego funciona sin inicio de sesión.
import { create } from 'zustand';
import type { Auth, User } from 'firebase/auth';
import { useGame } from './store';

export interface Player { uid: string; name: string; email: string; photo: string | null }
type Status = 'checking' | 'disabled' | 'signedOut' | 'signedIn';

interface AuthState { status: Status; user: Player | null; error: string | null; busy: boolean }
export const useAuth = create<AuthState>(() => ({ status: 'checking', user: null, error: null, busy: false }));

let auth: Auth | null = null;
const SAVE = 'previva-save-v1';

function toPlayer(u: User): Player {
  return { uid: u.uid, name: u.displayName ?? '', email: u.email ?? '', photo: u.photoURL };
}

/** Cada cuenta tiene su propia partida en este dispositivo. La primera vez se conserva la partida previa sin cuenta. */
async function loadSaveOf(uid: string | null) {
  const key = uid ? `${SAVE}-${uid}` : SAVE;
  try {
    if (uid && localStorage.getItem(key) === null && localStorage.getItem(SAVE) !== null && !localStorage.getItem(SAVE + '-claimed')) {
      localStorage.setItem(key, localStorage.getItem(SAVE)!);
      localStorage.setItem(SAVE + '-claimed', uid);
    }
  } catch { /* almacenamiento bloqueado: se juega en memoria */ }
  let has = false;
  try { has = localStorage.getItem(key) !== null; } catch { has = false; }
  useGame.persist.setOptions({ name: key });
  if (has) await useGame.persist.rehydrate();
  else useGame.getState().wipe(); // cuenta nueva: partida limpia (se guarda con su propia clave)
}

let started: Promise<void> | null = null;
export function initAuth() {
  return (started ??= startAuth().catch(() => useAuth.setState({
    status: 'signedOut', busy: false, error: 'No pudimos conectar con el servicio de inicio de sesión. Revisa tu conexión y vuelve a intentarlo.',
  })));
}
export function authReady() { return auth !== null; }

async function startAuth() {
  const off = location.protocol === 'file:';
  let cfg: Record<string, string> | null = null;
  if (!off) {
    try {
      const r = await fetch('/__/firebase/init.json', { cache: 'no-store' });
      if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) cfg = await r.json();
    } catch { cfg = null; }
  }
  if (!cfg?.apiKey) {
    if (/\.(web\.app|firebaseapp\.com)$/.test(location.hostname)) throw new Error('Firebase Hosting');
    useAuth.setState({ status: 'disabled' });
    return;
  }
  const [{ initializeApp }, fa] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
  const app = initializeApp({ apiKey: cfg.apiKey, authDomain: cfg.authDomain, projectId: cfg.projectId, appId: cfg.appId, messagingSenderId: cfg.messagingSenderId });
  auth = fa.getAuth(app);
  auth.languageCode = 'es';
  await fa.setPersistence(auth, fa.browserLocalPersistence).catch(() => undefined);
  fa.getRedirectResult(auth).catch((e) => useAuth.setState({ error: friendly(e) }));
  fa.onAuthStateChanged(auth, async (u) => {
    if (u) {
      await loadSaveOf(u.uid);
      useAuth.setState({ status: 'signedIn', user: toPlayer(u), busy: false, error: null });
    } else {
      useGame.setState({ screen: 'menu', panel: null, dialog: null });
      useAuth.setState({ status: 'signedOut', user: null, busy: false });
    }
  });
}

function friendly(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  if (code.includes('popup-closed') || code.includes('cancelled-popup')) return 'Se cerró la ventana de Google antes de terminar. Inténtalo de nuevo.';
  if (code.includes('unauthorized-domain')) return 'Este dominio no está autorizado para iniciar sesión. Avísale al administrador del juego.';
  if (code.includes('operation-not-allowed')) return 'El inicio de sesión con Google aún no está activado en el proyecto. Avísale al administrador del juego.';
  if (code.includes('network')) return 'Sin conexión a internet. Revisa tu red e inténtalo de nuevo.';
  return 'No fue posible iniciar sesión. Inténtalo de nuevo.';
}

export async function signInGoogle() {
  if (!auth) return;
  const fa = await import('firebase/auth');
  const provider = new fa.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  useAuth.setState({ busy: true, error: null });
  try {
    await fa.signInWithPopup(auth, provider);
  } catch (e) {
    const code = (e as { code?: string })?.code ?? '';
    if (code.includes('popup-blocked') || code.includes('operation-not-supported')) {
      await fa.signInWithRedirect(auth, provider);
      return;
    }
    useAuth.setState({ busy: false, error: friendly(e) });
  }
}

export async function signOutGoogle() {
  if (!auth) return;
  const fa = await import('firebase/auth');
  await fa.signOut(auth);
}
