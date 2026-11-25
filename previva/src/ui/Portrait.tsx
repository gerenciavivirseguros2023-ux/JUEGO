// Retrato vectorial del interlocutor, generado a partir de la apariencia del personaje 3D.
import type { HumanLook } from '../scene/Human';

export function Portrait({ look, size = 88, talking = false }: { look?: HumanLook | null; size?: number; talking?: boolean }) {
  const L = { skin: '#c68e6a', hair: '#3b2a1f', hairStyle: 'corto', shirt: '#ffffff', outfit: 'casual', body: 'm', ...look } as Required<HumanLook>;
  const jacket = L.outfit === 'asesor' ? L.jacket ?? '#263238' : L.outfit === 'bata' || L.outfit === 'chef' ? '#f4f6f7' : L.shirt;
  const f = L.body === 'f';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-hidden className={'portrait' + (talking ? ' talking' : '')}>
      <defs>
        <radialGradient id="pbg" cx="50%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#2f8f57" />
          <stop offset="100%" stopColor="#0f3b22" />
        </radialGradient>
        <linearGradient id="shade" x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.18" />
          <stop offset="0.5" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="18" fill="url(#pbg)" />
      {/* hombros */}
      <path d={f ? 'M18 100 C20 80 32 74 50 74 C68 74 80 80 82 100 Z' : 'M12 100 C14 78 30 72 50 72 C70 72 86 78 88 100 Z'} fill={jacket} />
      {L.outfit === 'asesor' && <path d="M42 74 L50 92 L58 74 Z" fill={L.shirt} />}
      {L.outfit === 'asesor' && <path d="M48 78 L52 78 L53 96 L50 99 L47 96 Z" fill="#008330" />}
      {(L.vest || L.outfit === 'trabajo') && <path d="M24 100 C26 84 34 78 42 77 L44 100 Z M76 100 C74 84 66 78 58 77 L56 100 Z" fill="#c6e800" />}
      {(L.vest || L.outfit === 'trabajo') && <rect x="26" y="90" width="48" height="3" fill="#eef2f3" />}
      {L.badge && <rect x="60" y="84" width="9" height="5" rx="1" fill="#008330" />}
      {/* cuello y cabeza */}
      <rect x="43" y="58" width="14" height="18" rx="6" fill={L.skin} />
      <rect x="43" y="58" width="14" height="18" rx="6" fill="#000" opacity="0.12" />
      {L.hairStyle === 'largo' && !L.helmet && <path d="M28 40 C28 24 72 24 72 40 L74 74 L26 74 Z" fill={L.hair} />}
      <ellipse cx="50" cy="42" rx="17" ry="21" fill={L.skin} />
      <ellipse cx="50" cy="42" rx="17" ry="21" fill="url(#shade)" />
      <ellipse cx="33" cy="44" rx="3" ry="5" fill={L.skin} />
      <ellipse cx="67" cy="44" rx="3" ry="5" fill={L.skin} />
      {/* cabello o casco */}
      {L.helmet ? (
        <>
          <path d="M30 36 C30 16 70 16 70 36 Z" fill="#f9c80e" />
          <rect x="27" y="34" width="46" height="4" rx="2" fill="#f2b705" />
        </>
      ) : (
        <>
          <path d={L.hairStyle === 'largo' ? 'M32 40 C30 18 70 18 68 40 C64 30 44 28 36 32 Z' : 'M33 38 C31 19 69 19 67 38 C63 28 45 26 37 31 Z'} fill={L.hair} />
          {L.hairStyle === 'recogido' && <circle cx="50" cy="20" r="7" fill={L.hair} />}
        </>
      )}
      {/* rostro */}
      <path d="M40 37 L46 36" stroke={L.hair} strokeWidth="2" strokeLinecap="round" />
      <path d="M54 36 L60 37" stroke={L.hair} strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="43" cy="42" rx="2.4" ry="2" fill="#1d1d1d" className="eye" />
      <ellipse cx="57" cy="42" rx="2.4" ry="2" fill="#1d1d1d" className="eye" />
      <path d="M50 44 L48.5 50 L51 50.5" stroke="#000" strokeOpacity="0.25" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path className="mouth" d="M45 55 Q50 58.5 55 55" stroke="#7a2e2e" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
