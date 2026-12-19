// Pauta orientativa para la jornada, no una prescripción individual.
// https://intranet.cali.gov.co/pausas-activas/
export const pauta = 'Como guía, haz una pausa activa cada dos horas de trabajo. Puedes moverte antes si lo necesitas. Sigue las indicaciones de tu empresa.'
export const cuidado = 'Busca espacio libre. Muévete despacio, sin forzar. Si sientes dolor o mareo, detente. También puedes observar.'
export const ejercicios = [
  { titulo: 'Brazos al frente', voz: 'Con los pies apoyados, eleva los brazos hacia el frente hasta donde te resulte cómodo. Baja lentamente y repite. Respira con naturalidad.' },
  { titulo: 'Flexión de codos', voz: 'Mantén los codos junto al cuerpo. Acerca las manos a los hombros y bájalas despacio. Relaja los hombros y repite.' },
  { titulo: 'Marcha suave', voz: 'Si tienes buen equilibrio, marcha en el sitio. Levanta un poco una rodilla, apoya el pie y alterna. Si lo prefieres, marcha sentado en una silla firme sin ruedas.' }
] as const
export const segundos = 20
export const ronda = ejercicios.length * segundos
export const insignia = 'Embajador de pausas activas'
export const centros = {
  city: [-8, 13], barranquilla: [-81, 54], capital: [-9, 9]
} as const
export function premio(badges: string[], xp: number) {
  return badges.includes(insignia) ? { badges, xp } : { badges: [...badges, insignia], xp: xp + 60 }
}
