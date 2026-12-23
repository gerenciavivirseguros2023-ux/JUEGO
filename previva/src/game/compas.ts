import { alterna, type Etapa } from './rutinas';

// Los tiempos corresponden al inicio de cada frase en las pistas editadas.
// El texto de la ficha completa permanece disponible al pausar.
type Frases = [number, string][];
const pasos: Record<string, Frases> = {
  '1': [
    [0, 'Vamos a empezar. Apoya bien los pies y relaja los hombros.'],
    [4, 'Lleva los brazos al frente, hasta donde te resulte cómodo.'],
    [8, 'Ahora, bájalos despacio.'],
    [11, 'Respira con naturalidad y repite a tu ritmo.'],
  ],
  '2': [
    [0, 'Vamos a flexionar los codos. Mantenlos junto al cuerpo.'],
    [4, 'Acerca las manos a los hombros.'],
    [7, 'Y ahora, bájalas poco a poco.'],
    [9, 'Relaja los hombros y repite conmigo.'],
  ],
  '3': [
    [0, 'Si tienes buen equilibrio, vamos a marchar en el sitio.'],
    [4, 'Levanta un poquito una rodilla, apoya el pie y cambia de lado.'],
    [8, 'Si prefieres, puedes hacerlo sentado en una silla firme, sin ruedas.'],
  ],
  vista: [
    [0, 'Aparta los ojos de la pantalla.'],
    [2, 'Mira un objeto a unos seis metros durante veinte segundos.'],
    [20, 'Parpadea suavemente y relaja la mirada.'],
    [40, 'Vuelve a mirar a lo lejos.'],
  ],
  marcha: [
    [0, 'Marcha suavemente en el sitio, sin saltar.'],
    [2.5, 'Acompaña el paso con los brazos.'],
    [40, 'Al terminar, relaja los hombros.'],
  ],
  descarga: [
    [0, 'Apoya los antebrazos en una superficie firme a una altura cómoda.'],
    [4, 'Descansa el tronco sin encorvarte.'],
    [30, 'Después incorpórate y abre y cierra las manos.'],
  ],
  'descarga-s': [
    [0, 'Apoya la espalda y los antebrazos.'],
    [30, 'Después abre y cierra las manos suavemente.'],
  ],
  respaldo: [
    [0, 'Con el vehículo estacionado y asegurado, apoya los pies.'],
    [3, 'Mueve la pelvis ligeramente hacia adelante y atrás.'],
    [40, 'Descansa sobre el respaldo.'],
  ],
  planta: [
    [0, 'Con apoyo estable, eleva los dedos sin levantar los talones.'],
    [30, 'Relaja y luego separa suavemente los dedos dentro del calzado.'],
  ],
  agarre: [
    [0, 'Con las manos fuera de los controles, abre los dedos y relájalos.'],
    [21, 'Toca con el pulgar cada uno de los otros dedos.'],
    [47, 'Mueve suavemente las muñecas.'],
  ],
  alerta: [
    [0, 'Identifica tres objetos de distintos colores.'],
    [20, 'Después toca cada rodilla con la mano contraria mientras cuentas de diez a uno.'],
    [54, 'Si tienes sueño, no conduzcas.'],
  ],
  'alerta-s': [
    [0, 'Identifica tres sonidos.'],
    [20, 'Alterna los dedos mientras cuentas de diez a uno.'],
    [54, 'Si tienes sueño, no conduzcas.'],
  ],
  cruce: [
    [0, 'Alterna la mano derecha sobre la rodilla izquierda y la izquierda sobre la derecha.'],
    [4.4, 'Sigue las indicaciones a tu ritmo.'],
    [6.7, 'Si te equivocas, continúa sin prisa.'],
    [15, 'Sigue alternando y cuenta hasta diez.'],
    [30, 'Ahora toca la rodilla del mismo lado.'],
    [45, 'Cruza otra vez y cuenta hacia atrás.'],
  ],
  aire: [
    [0, 'Relaja los hombros.'],
    [1.2, 'Deja que el abdomen se expanda suavemente al tomar aire.'],
    [4.3, 'Suelta el aire sin retenerlo.'],
    [6.2, 'Si el conteo te incomoda, respira a tu ritmo.'],
  ],
  hombros: [
    [0, 'Eleva un poco los hombros y suéltalos al exhalar.'],
    [2.7, 'Repite cinco veces.'],
    [12, 'Después acerca una oreja al hombro sin forzar.'],
  ],
};
export function subtitulo(e: Etapa, silla: boolean, t: number, corto?: number) {
  const key = corto !== undefined ? String(corto + 1) : e.id + (silla && e.silla ? '-s' : '');
  if (key === 'aire' && t >= 10) return t % 10 < 4 ? 'Toma aire.' : 'Suelta el aire.';
  const bilateral = corto === undefined && alterna(e.id, silla);
  if (bilateral) {
    if (t >= 50) return key === 'munecas' ? 'Abre y cierra las manos.' : 'Ahora relaja y respira.';
    if (t >= 35) return 'Mantén el lado izquierdo, sin forzar.';
    if (t >= 30) return 'Vuelve despacio al centro. Pasamos al otro lado.';
    if (t >= 15) return 'Mantén el lado derecho, sin forzar.';
  }
  const cues = pasos[key];
  if (cues) {
    let i = 0;
    while (i + 1 < cues.length && cues[i + 1][0] <= t) i++;
    return cues[i][1];
  }
  const line = (silla && e.silla) || e.voz;
  const script = bilateral
    ? line.replace(/(?:\. (?:Vuelve|Luego cambia|Cambia|Alterna|Regresa)| y cambia de pierna).*$/i, '.')
    : line;
  const sentences = script.match(/[^.!?]+[.!?]?/g) ?? [script];
  let start = 0;
  for (const sentence of sentences) {
    start += sentence.length / 15 + 0.18;
    if (t < start) return sentence.trim();
  }
  return sentences[sentences.length - 1].trim();
}

// Mientras se reproduce la locución, su reloj gobierna también la postura.
// Tras la última frase la rutina sigue hasta completar el tiempo previsto.
export function avance(t: number, dt: number, intervalo: number, voz: number | null) {
  const base = Math.floor(t / intervalo) * intervalo;
  if (voz === null) return t + dt;
  return Math.min(base + intervalo, Math.max(t, base + voz));
}
