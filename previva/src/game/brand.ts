// Identidad corporativa. Solo se usan los logotipos oficiales de Vivir Seguros ubicados en
// public/brand/ (ver public/brand/LEEME.txt). No se redibuja ni modifica el logotipo.
export const BRAND = {
  name: 'Vivir Seguros',
  motto: '¡Contigo siempre!',
  green: '#008330',
  brown: '#6b4a2f', // aproximación de pantalla para Pantone 4625 C; confirmar con el manual de marca
  gray: '#6d6e71',
  logoLight: 'brand/logo-fondo-claro.png',
  // sobre fondos oscuros el logo se muestra sobre una placa blanca (sin alterar el logotipo)
  logoDark: 'brand/logo-fondo-claro.png',
  logoVertical: 'brand/logo-vertical.png',
};

export const GAME = {
  name: 'PREVIVA',
  tagline: 'Explora · Identifica · Previene · Protege',
};

const cache: Record<string, Promise<string | null>> = {};

/** Devuelve el logo como data URL (para incrustarlo en informes descargables) o null si no existe. */
export function logoDataUrl(path: string): Promise<string | null> {
  if (!(path in cache)) {
    cache[path] = fetch(path)
      .then((r) => (r.ok && (r.headers.get('content-type') ?? '').startsWith('image') ? r.blob() : null))
      .then((b) => (b ? new Promise<string>((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result as string); fr.readAsDataURL(b); }) : null))
      .catch(() => null);
  }
  return cache[path];
}
