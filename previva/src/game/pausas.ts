// Pauta orientativa para la jornada, no una prescripción individual.
// https://intranet.cali.gov.co/pausas-activas/
export const pauta = 'Como guía, haz una pausa activa cada dos horas de trabajo. Puedes moverte antes si lo necesitas. Sigue las indicaciones de tu empresa.'
export const cuidado = 'Busca espacio libre. Muévete despacio, sin forzar. Si sientes dolor o mareo, detente. También puedes observar.'
export const ejercicios = [
  { titulo: 'Brazos al frente', voz: 'Vamos a empezar. Apoya bien los pies y relaja los hombros. Lleva los brazos al frente, hasta donde te resulte cómodo. Ahora, bájalos despacio. Respira con naturalidad y repite a tu ritmo.' },
  { titulo: 'Flexión de codos', voz: 'Vamos a flexionar los codos. Mantenlos junto al cuerpo. Acerca las manos a los hombros. Y ahora, bájalas poco a poco. Relaja los hombros y repite conmigo.' },
  { titulo: 'Marcha suave', voz: 'Si tienes buen equilibrio, vamos a marchar en el sitio. Levanta un poquito una rodilla, apoya el pie y cambia de lado. Si prefieres, puedes hacerlo sentado en una silla firme, sin ruedas.' }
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
