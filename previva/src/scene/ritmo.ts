import type { Object3D } from 'three';
import { alterna, sentado } from '../game/rutinas';
import type { Demostracion } from './rutinaPose';

// Interpolación con velocidad nula en los dos extremos.
export function suave(t: number, a: number, b: number) {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
export function tramo(t: number, a: number, b: number, c: number, d: number) {
  return suave(t, a, b) * (1 - suave(t, c, d));
}
export function ciclo(t: number, inicio: number, fin: number, n: number) {
  if (t <= inicio || t >= fin) return 0;
  const f = (((t - inicio) * n) / (fin - inicio)) % 1;
  return tramo(f, 0, 0.39, 0.49, 1);
}
export function lateral(t: number, inicio: number) {
  // Derecha, reposo en el centro y después izquierda.
  return tramo(t, 33, 35, 50, 52) - tramo(t, inicio, 15, 30, 32);
}
export function gestoBreve(j: Record<string, Object3D>, time: number) {
  const step = Math.floor(time / 20) % 3,
    t = time % 20;
  const arms = tramo(t, 4.2, 6.4, 8.45, 10.8) + ciclo(t, 12, 19.7, 2);
  const bend = tramo(t, 4.2, 5.95, 7.15, 9.18) + ciclo(t, 11, 19.6, 2);
  const passage = tramo(t, 1.65, 3.3, 18.4, 20);
  const pace = step === 2 ? passage * Math.sin((t - 3.8) * Math.PI) : 0;
  j.hips.position.x = -0.034 * pace;
  j.spine.rotation.y = 0.054 * pace;
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1,
      lift = Math.max(0, s * pace) ** 2;
    j['thigh' + side].rotation.x = -0.63 * lift;
    j['knee' + side].rotation.x = 0.99 * lift;
    j['ankle' + side].rotation.x = -0.36 * lift;
    const arm = j['shoulder' + side];
    arm.position.y += step === 0 ? -0.012 * tramo(t, 2.25, 3.5, 17, 20) : 0;
    arm.rotation.set(
      step === 0 ? -1.42 * arms : step === 1 ? -0.12 * bend : 0.34 * s * pace,
      0,
      s * (step === 1 ? 0.095 : 0.145),
    );
    j['elbow' + side].rotation.x = -0.15 - (step === 1 ? 2.13 * bend : step === 2 ? 0.35 * passage : 0);
  }
}
export function manos({ id, silla }: Demostracion, t: number) {
  if (id === 'munecas') return silla ? ciclo(t, 3, 58, 14) : ciclo(t, 50, 60, 5);
  if (id === 'descarga') return ciclo(t, 31, 59, 10);
  if (id === 'agarre') return silla ? ciclo(t, 2, 59, 12) : ciclo(t, 1.9, 21, 10);
  return 0;
}
export function ajuste(j: Record<string, Object3D>, demo: Demostracion, t: number) {
  const { id, silla } = demo,
    seat = sentado(id, silla);
  const bilateral = alterna(id, silla);
  const lat = lateral(t, id === 'hombros' ? 12 : 11.5);
  const series = t % 30;
  const sway = Math.sin(((series - 1) * Math.PI * 8) / 28) * tramo(series, 1, 2, 28, 29);
  const squat = id === 'rodillas' && !seat ? ciclo(t, 1.2, 29, 5) + ciclo(t, 31, 59, 5) : 0;
  const walk =
    id === 'marcha' ? Math.sin((t - 1.5) * Math.PI) * tramo(t, silla ? 1.4 : 0.4, 2.8, 38.6, 40) : 0;
  const armSwing = walk * suave(t, 2.2, 3.5);
  if (id === 'marcha') {
    j.hips.position.x = -0.03 * walk;
    j.spine.rotation.y = 0.05 * armSwing;
  }
  if (id === 'peso') j.hips.position.x = (silla ? 0.032 : 0.084) * sway;
  if (id === 'aire') {
    const breath = tramo(t % 10, 0, 4, 4, 10);
    j.spine.scale.set(1 + 0.023 * breath, 1 + 0.011 * breath, 1 + 0.067 * breath);
  }
  if (id === 'respaldo' || id === 'pelvis') {
    const move = ciclo(t, id === 'pelvis' ? 3 : 3.3, id === 'pelvis' ? 59 : 40, id === 'pelvis' ? 16 : 10);
    j.spine.rotation.x = 0.12 * move - (id === 'respaldo' ? 0.06 * suave(t, 40, 42) : 0);
    j.hips.rotation.x = 0.027 * move;
  }
  if (id === 'rodillas' && !seat) {
    j.hips.position.y -= 0.092 * squat;
    j.hips.position.z = -0.155 * squat;
    j.spine.rotation.x = 0.3 * squat;
  }
  if (id === 'descarga') j.spine.rotation.x = silla ? 0 : 0.18 * tramo(t, 0.3, 3.6, 30, 32);
  if (id === 'cuello' || id === 'hombros') {
    const show = id === 'cuello' ? tramo(t, 1.2, 3.9, 5.8, 8) : 0;
    j.neck.rotation.z = silla ? 0 : -lat * 0.27 + show * 0.135;
  }
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1,
      arm = j['shoulder' + side],
      elbow = j['elbow' + side],
      hand = j['wrist' + side];
    const thigh = j['thigh' + side],
      knee = j['knee' + side],
      foot = j['ankle' + side];
    const right = side === 'R';
    const preview = bilateral && id !== 'hombros' ? tramo(t, id === 'gluteo' ? 3 : 1.2, 5.1, 7.4, 10.8) : 0;
    const show = right ? preview : 0;
    const reach = Math.max(0, s * lat) + show * 0.72;
    const hold = bilateral ? Math.abs(lat) + preview * 0.72 : 0;
    const h = bilateral ? reach : 0;
    if (!seat && ['rodillas', 'talones', 'gemelos', 'planta', 'cadera'].includes(id)) {
      arm.rotation.x = -0.58 - 0.23 * squat;
      elbow.rotation.x = -1.17 - 0.15 * squat;
    }
    if (id === 'posterior' || id === 'isquios' || (seat && id === 'gemelos')) {
      if (!silla) j.spine.rotation.x = 0.24 * hold;
      if (seat) {
        knee.rotation.x -= 0.85 * h;
        foot.rotation.x += 0.45 * h;
      } else {
        thigh.rotation.x = -0.39 * h;
        knee.rotation.x = 0.04 * h;
        foot.rotation.x = 0.14 * h;
      }
    }
    if (id === 'cadera' && seat) knee.rotation.x += 0.35 * h;
    if (!seat && (id === 'cadera' || id === 'gemelos')) {
      thigh.rotation.x = 0.37 * h - 0.36 * (hold - h);
      knee.rotation.x = 0.44 * (hold - h);
      foot.rotation.x = -0.08 * (hold - h) - (id === 'cadera' ? 0 : 0.36 * h);
    }
    if (id === 'gluteo') {
      thigh.rotation.z = s * (0.07 + (silla ? 0.15 * ciclo(t, 2, 59, 8) : 0.5 * h));
      thigh.rotation.y = -s * 0.94 * h;
      thigh.rotation.x -= 0.44 * h;
      j.spine.rotation.x = 0.13 * hold;
    }
    if (id === 'marcha') {
      const step = Math.max(0, s * walk) ** 2;
      thigh.rotation.x = (seat ? -1.57 : 0) - step * (seat ? 0.25 : 0.62);
      knee.rotation.x = (seat ? 1.57 : 0) + step * (seat ? 0 : 0.94);
      foot.rotation.x = seat ? 0 : -0.32 * step;
      arm.rotation.x = (seat ? -0.26 : 0) + 0.33 * s * armSwing;
      arm.position.y += 0.023 * ciclo(t, 40, 58, 4);
    }
    if (id === 'cuello' && silla) arm.position.y -= 0.012 * tramo(t, 2, 4, 58, 60);
    if (id === 'hombros') arm.position.y += silla ? 0.032 * ciclo(t, 1.3, 58, 12) : 0.04 * ciclo(t, 0, 12, 5);
    if (id === 'apertura') {
      const prep = tramo(t, 0.3, 2.15, 58, 60);
      elbow.rotation.set(
        -0.18 - (seat ? 0.87 : 0) - prep * (seat ? 0.43 : 1.34),
        s * 0.8 * (ciclo(t, 2.35, 29, 6) + ciclo(t, 31, 58, 6)),
        0,
        'YXZ',
      );
      arm.rotation.z = s * (0.15 - 0.07 * prep);
    }
    if (id === 'munecas' && !silla) {
      const both = tramo(t, 50, 51.8, 58.5, 60);
      arm.rotation.x = -1.24 * reach - 0.89 * both;
      hand.rotation.x = 0.43 * (Math.max(0, s * lat) + show * suave(t, 2.7, 4));
    }
    if (id === 'rodillas' && !silla) {
      thigh.rotation.x = -0.71 * squat;
      knee.rotation.x = 1.01 * squat;
      foot.rotation.x = -0.3 * squat;
    }
    if (id === 'rodillas' && silla) {
      const step = Math.max(0, s * Math.sin(((t - 2) * Math.PI) / 5.5)) ** 2 * tramo(t, 2, 3, 56, 59);
      knee.rotation.x = 1.57 - 1.16 * step;
      foot.rotation.x = 0.55 * step;
    }
    if (id === 'talones') {
      const lift = ciclo(t, 1.8, 29, 10) + ciclo(t, 31, 59, 10);
      foot.rotation.x = 0.36 * lift;
      if (!seat) j.hips.position.y += 0.03 * lift;
      else knee.rotation.x = 1.57 + 0.095 * lift;
    }
    if (id === 'planta') foot.rotation.x = -0.19 * ciclo(t, 1, silla ? 59 : 30, silla ? 18 : 10);
    if (id === 'agarre') {
      const angle = silla ? 0 : tramo(t, 47, 48, 58, 60);
      hand.rotation.x = angle * 0.25 * Math.sin(t * 2);
      hand.rotation.z = angle * s * 0.18 * Math.cos(t * 2);
    }
    if (id === 'descarga') {
      const release = suave(t, 30, 32);
      arm.rotation.x = seat ? -0.32 : -0.69 + 0.2 * release;
      elbow.rotation.x = -0.84 - 0.1 * release;
    }
    if (silla && ['apertura', 'munecas', 'descarga'].includes(id)) {
      // Mantener los antebrazos sobre la mesa durante las variantes con apoyo.
      arm.rotation.set(-0.34, 0, s * 0.1);
      elbow.rotation.x = -1.37;
      hand.rotation.x = -0.32;
      if (id === 'apertura') {
        elbow.rotation.y *= 0.63;
        // Compensar la inclinación del húmero al abrir los brazos sobre el tablero.
        elbow.rotation.x -= 0.98 * Math.abs(elbow.rotation.y);
      }
    }
    if (id === 'alerta' || id === 'cruce') {
      const a = id === 'alerta' ? 20 : 0,
        b = id === 'alerta' ? 54 : 60;
      const phase = id === 'alerta' ? ((t - a) * 10) / (b - a) : (t * 10) / 15;
      const beat = -Math.sin(phase * Math.PI) * tramo(t, a, a + 1, b - 1, b);
      const cross = id === 'alerta' || t < 30 || t >= 45;
      const engage = Math.max(0, s * beat) ** 2;
      if (!silla) {
        const lift = Math.max(0, (cross ? -1 : 1) * s * beat) ** 2;
        j.spine.rotation.y = (cross ? -0.23 : -0.045) * beat;
        j.spine.rotation.x = 0.22 * beat * beat;
        arm.rotation.set(
          (seat ? -0.36 : 0) - (seat ? 0.35 : 0.81) * engage,
          -s * (cross ? 0.86 : 0.23) * engage,
          s * (0.12 - 0.09 * engage),
          'YXZ',
        );
        elbow.rotation.x = (seat ? -0.59 : -0.24) - 0.22 * engage;
        if (!seat) {
          thigh.rotation.x = -1.02 * lift;
          knee.rotation.x = 1.31 * lift;
          foot.rotation.x = -0.29 * lift;
        }
      }
    }
  }
}

// Oposición dedo a dedo y secuencias de coordinación en la variante sentada.
export function dedo(demo: Demostracion | undefined, t: number, index: number, right: boolean) {
  if (!demo) return 0;
  const { id, silla } = demo;
  const touch = id === 'agarre' && !silla;
  if (!touch && !(silla && (id === 'cruce' || id === 'alerta'))) return 0;
  const start = touch ? 21 : id === 'alerta' ? 20 : 0;
  const end = touch ? 47 : id === 'alerta' ? 54 : 60;
  if (t < start || t >= end) return 0;
  const phase = ((t - start) * (touch ? 12 : id === 'alerta' ? 10 : 40)) / (end - start);
  const i = Math.floor(phase) % 4;
  const reverse = id === 'cruce' && t >= 30;
  const target = reverse ? 3 - i : i;
  const active = touch || right === (Math.floor(phase) % 2 === 0);
  return active && (index === target || index === -1) ? tramo(phase % 1, 0, 0.39, 0.57, 1) : 0;
}
