import type { Object3D } from 'three';
import { alterna, sentado, type Movimiento } from '../game/rutinas';

export interface Demostracion {
  id: Movimiento;
  silla: boolean;
}
export function demostrar(j: Record<string, Object3D>, { id, silla }: Demostracion, t: number, alto: number) {
  const seat = sentado(id, silla);
  const turn = t >= 15 && t < 30 ? -1 : t >= 35 && t < 50 ? 1 : 0;
  const hold =
    alterna(id, silla) && turn
      ? Math.min(1, (t < 30 ? t - 15 : t - 35) * 1.3, (t < 30 ? 30 - t : 50 - t) * 1.3)
      : 0;
  const pulse = (n: number) => 0.5 - 0.5 * Math.cos((t * Math.PI * 2 * n) / 60);
  const sway = Math.sin(t * Math.PI * 0.27);
  const walk = id === 'marcha' && t < 40 ? Math.sin(t * Math.PI) : 0;
  const lift = id === 'talones' ? pulse(20) : 0;
  const squat = id === 'rodillas' && !seat ? pulse(10) : 0;
  const lean = id === 'peso' ? sway : 0;
  const stretch = id === 'posterior' || id === 'isquios';
  const split = id === 'cadera' || id === 'gemelos';
  j.hips.position.set(
    lean * (seat ? 0.028 : 0.09),
    alto - (seat ? 0.41 : 0) - 0.076 * squat + (seat ? 0 : 0.06 * lift),
    -0.15 * squat,
  );
  j.hips.rotation.set(0, 0, 0);
  j.spine.rotation.x =
    0.26 * squat + (stretch && !silla ? 0.24 * hold : 0) + (id === 'descarga' && !seat && t < 30 ? 0.18 : 0);
  if (id === 'pelvis' || (id === 'respaldo' && t < 40)) j.spine.rotation.x = 0.07 * sway;
  j.spine.scale.z = 1 + (id === 'aire' ? 0.05 * (t % 10 < 4 ? (t % 10) / 4 : (10 - (t % 10)) / 6) : 0.01 * sway);
  j.neck.rotation.z = ['cuello', 'hombros'].includes(id) ? turn * 0.25 * hold : 0;
  j.head.rotation.y = j.neck.rotation.y = 0;
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1;
    const h = turn === s ? hold : 0;
    const arm = j['shoulder' + side],
      elbow = j['elbow' + side],
      wrist = j['wrist' + side];
    const thigh = j['thigh' + side],
      knee = j['knee' + side],
      foot = j['ankle' + side];
    const step = Math.max(s * walk, 0) ** 2;
    thigh.rotation.set((seat ? -1.57 : 0) - 0.62 * squat - step * (seat ? 0.22 : 0.64), 0, 0.05 * s);
    knee.rotation.set((seat ? 1.57 : 0) + 0.97 * squat + (seat ? 0 : step * 0.96), 0, 0);
    foot.rotation.set(-0.35 * squat - (seat ? 0 : step * 0.32) + lift * 0.36, 0, 0);
    arm.rotation.set(seat ? -0.25 : walk * s * 0.33, 0, s * 0.16);
    elbow.rotation.set(seat ? -1.05 : -0.18, 0, 0);
    wrist.rotation.x = 0;
    arm.position.y = arm.userData.baseY ??= arm.position.y;
    if ((id === 'hombros' && (silla || t < 15)) || (id === 'marcha' && t >= 40) || (id === 'cuello' && silla))
      arm.position.y += 0.04 * pulse(20);
    if (!seat && ['rodillas', 'talones', 'gemelos', 'planta', 'cadera', 'descarga'].includes(id)) {
      arm.rotation.x = -0.58 - 0.23 * squat;
      elbow.rotation.x = -1.17 - 0.15 * squat;
    }
    if (id === 'apertura') {
      elbow.rotation.set(-1.57, s * 0.77 * pulse(12), 0, 'YXZ');
    }
    if (id === 'munecas' || id === 'agarre' || (id === 'descarga' && t >= 30)) {
      arm.rotation.x = seat ? -0.3 : id === 'munecas' ? -1.25 : -0.54;
      elbow.rotation.x = seat ? -1.1 : id === 'munecas' ? -0.15 : -0.96;
      wrist.rotation.x = silla ? 0 : id === 'munecas' && t < 50 ? h * 0.43 : 0.13 * sway;
    }
    if (stretch || (split && seat)) {
      if (seat) {
        knee.rotation.x -= 0.85 * h;
        foot.rotation.x += 0.45 * h;
      } else {
        thigh.rotation.x = -0.39 * h;
        knee.rotation.x = 0.04 * h;
        foot.rotation.x = 0.14 * h;
      }
    } else if (split) {
      thigh.rotation.x = 0.37 * h - 0.36 * (hold - h);
      knee.rotation.x = 0.44 * (hold - h);
      foot.rotation.x = -0.09 * (hold - h) - (id === 'cadera' ? 0 : 0.36 * h);
    }
    if (id === 'rodillas' && seat) {
      knee.rotation.x -= 1.21 * Math.max(0, s * Math.sin((t * Math.PI) / 6)) ** 2;
    }
    if (id === 'planta') foot.rotation.x = -0.24 * pulse(20);
    if (id === 'gluteo') {
      thigh.rotation.z = s * (0.07 + (silla ? 0.15 * pulse(8) : 0.5 * h));
      thigh.rotation.y = -s * 0.94 * h;
      thigh.rotation.x -= 0.44 * h;
    }
    if ((id === 'cruce' || (id === 'alerta' && t >= 20)) && !silla) {
      const reach = Math.max(0, s * Math.sin(t * Math.PI * 0.8)) ** 2;
      const cross = id === 'alerta' || t < 30 || t >= 45;
      arm.rotation.set(-reach * 0.86, -s * (cross ? 0.82 : 0.22) * reach, s * 0.08, 'YXZ');
      elbow.rotation.x = -0.31 - 0.42 * reach;
      if (!seat) {
        const up = Math.max(0, (cross ? -1 : 1) * s * Math.sin(t * Math.PI * 0.8)) ** 2;
        thigh.rotation.x = -0.98 * up;
        knee.rotation.x = 1.23 * up;
        foot.rotation.x = -0.25 * up;
      }
    }
  }
}
