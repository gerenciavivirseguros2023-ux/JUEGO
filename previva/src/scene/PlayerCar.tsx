// Vehículo del jugador: física sencilla tipo bicicleta (Ackermann), cámara de persecución y verificación
// de las normas de tránsito en ciudad y carretera. Las infracciones se explican en pantalla.
import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Vehicle, spinWheels } from './vehicles';
import { useInteractable } from './common';
import { world, input, resolveCollisions } from '../game/world';
import { useGame, BADGES } from '../game/store';
import {
  INTERSECTIONS, signalState, cityLimit, onSidewalk, wrongWay, CITY_EXIT, CITY_RETURN, lessonScore, type InfractionId,
} from '../game/driving';
import { sfx } from '../game/audio';
import { highwaySpawn } from '../game/highway';

const WHEELBASE = 2.6;
const MAX_FWD = 36; // m/s (≈130 km/h): se permite exceder el límite para poder cometer y aprender del error
const MAX_REV = 4;
const tmpV = new THREE.Vector3();
const lookV = new THREE.Vector3();

export const kmh = (ms: number) => Math.round(Math.abs(ms) * 3.6);

export function enterCar() {
  const d = world.drive;
  d.inCar = true;
  d.x = d.parked.x; d.z = d.parked.z; d.yaw = d.parked.yaw; d.speed = 0; d.steer = 0;
  sfx('door');
  const st = useGame.getState();
  if (st.drive.lesson === 'active' && st.drive.step === 'subir') st.setLessonStep('cinturon');
  if (!st.drive.soat) st.showHelp('Atención: el SOAT del vehículo no está vigente. Conducir sin SOAT es una infracción.');
}

export function exitCar() {
  const d = world.drive;
  if (Math.abs(d.speed) > 0.6) { useGame.getState().toast('Detén por completo el vehículo antes de bajar.', 'warn'); return; }
  d.inCar = false;
  d.belt = false;
  d.signal = 'none';
  d.parked = { scene: useGame.getState().scene, x: d.x, z: d.z, yaw: d.yaw };
  // el conductor baja por el lado izquierdo
  world.player.x = d.x - Math.cos(d.yaw) * 1.8;
  world.player.z = d.z + Math.sin(d.yaw) * 1.8;
  world.player.yaw = d.yaw;
  sfx('door');
}

export function PlayerCar() {
  const scene = useGame((s) => s.scene);
  const g = useRef<THREE.Group>(null!);
  const body = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const st = useRef({
    clock: 0, wrongT: 0, overT: 0, cool: {} as Record<string, number>, box: -1, entryYaw: 0, entrySignal: 'none' as string,
    stopped: {} as Record<number, boolean>, emT: 0, emHelp: -999, prevIdx: 0, retenDone: false, movedNoSoat: false, camInit: false, signalBlink: 0,
  });
  const lights = useRef<THREE.Group>(null!);
  const blinkL = useRef<THREE.Mesh>(null!), blinkR = useRef<THREE.Mesh>(null!);

  const parkedHere = !world.drive.inCar && world.drive.parked.scene === scene;
  useInteractable(parkedHere ? {
    id: 'car-player', x: world.drive.parked.x, z: world.drive.parked.z, r: 3.4, label: 'Subir al vehículo (F)', kind: 'station', mapColor: '#29b6f6',
    action: () => enterCar(),
  } : null, [parkedHere, scene, world.drive.parked.x, world.drive.parked.z]);

  const infr = (code: InfractionId, detail: string, cooldown = 10) => {
    const s = st.current;
    if ((s.cool[code] ?? -999) > s.clock - cooldown) return;
    s.cool[code] = s.clock;
    useGame.getState().addInfraction(code, detail);
  };

  useFrame((_, rawDt) => {
    if (!g.current) return;
    const dt = Math.min(rawDt, 0.25);
    const s = st.current;
    s.clock += dt;
    const d = world.drive;
    const game = useGame.getState();
    if (!d.inCar) {
      if (d.parked.scene === scene) { g.current.visible = true; g.current.position.set(d.parked.x, world.groundY(d.parked.x, d.parked.z) * 0, d.parked.z); g.current.rotation.y = d.parked.yaw; }
      else g.current.visible = false;
      s.camInit = false;
      return;
    }
    g.current.visible = true;
    const blocked = !!game.panel || game.loading.active;
    // ---- entrada ----
    let throttle = 0, steerIn = 0;
    if (!blocked) {
      const k = input.keys;
      if (k.has('w') || k.has('arrowup')) throttle += 1;
      if (k.has('s') || k.has('arrowdown')) throttle -= 1;
      if (k.has('a') || k.has('arrowleft')) steerIn += 1;
      if (k.has('d') || k.has('arrowright')) steerIn -= 1;
      throttle += input.joy.y; steerIn -= input.joy.x;
      if (k.has(' ')) throttle = -2;
    }
    if (blocked) throttle = -2; // con una ventana abierta el vehículo se detiene
    throttle = Math.max(-2, Math.min(1, throttle));
    steerIn = Math.max(-1, Math.min(1, steerIn));
    // ---- física ----
    const steps = Math.max(1, Math.ceil(dt / 0.02));
    const h = dt / steps;
    let collided = false;
    for (let i = 0; i < steps; i++) {
      if (throttle > 0) d.speed += (d.speed < 0 ? 9 : 3.6 * (1 - d.speed / (MAX_FWD + 4))) * throttle * h;
      else if (throttle < 0) d.speed += d.speed > 0.2 ? 9 * throttle * h * 0.6 : (throttle < -1.5 ? 0 : -2.5 * h);
      d.speed -= Math.sign(d.speed) * Math.min(Math.abs(d.speed), (0.35 + Math.abs(d.speed) * 0.012) * h);
      d.speed = Math.max(-MAX_REV, Math.min(MAX_FWD, d.speed));
      const maxSteer = 0.6 / (1 + Math.abs(d.speed) / 12);
      d.steer += (steerIn * maxSteer - d.steer) * Math.min(1, h * 6);
      d.yaw += (d.speed / WHEELBASE) * Math.tan(d.steer) * h;
      let nx = d.x + Math.sin(d.yaw) * d.speed * h;
      let nz = d.z + Math.cos(d.yaw) * d.speed * h;
      if (scene === 'city') {
        // dos círculos (delantero y trasero) contra los edificios y obstáculos
        const fx = Math.sin(d.yaw) * 1.25, fz = Math.cos(d.yaw) * 1.25;
        const [ax, az] = resolveCollisions(nx + fx, nz + fz, 1.0);
        const [bx, bz] = resolveCollisions(nx - fx, nz - fz, 1.0);
        const cx = (ax + bx) / 2, cz = (az + bz) / 2;
        if (Math.hypot(cx - nx, cz - nz) > 0.02) { collided = true; nx = cx; nz = cz; }
      }
      d.x = nx; d.z = nz;
    }
    const spd = Math.abs(d.speed);
    if (collided && spd > 4) infr('colision', `Impacto a ${kmh(d.speed)} km/h contra un obstáculo.`, 4);
    if (collided) d.speed *= 0.3;
    // vehículos de tránsito
    for (const v of world.vehicles) if (Math.hypot(v.x - d.x, v.z - d.z) < 3.4 && ((v.x - d.x) * Math.sin(d.yaw) + (v.z - d.z) * Math.cos(d.yaw)) * Math.sign(d.speed || 1) > 0) { if (spd > 2) infr('colision', 'Choque con otro vehículo: guarda la distancia de seguridad.', 4); d.speed = 0; }
    // vehículos de emergencia con sirena detrás: hay que orillarse y ceder el paso
    let emBehind = false;
    for (const v of world.vehicles) {
      if (!v.siren) continue;
      const dx = v.x - d.x, dz = v.z - d.z;
      const fwd = dx * Math.sin(d.yaw) + dz * Math.cos(d.yaw), lat = Math.abs(dx * Math.cos(d.yaw) - dz * Math.sin(d.yaw));
      if (fwd < -2 && fwd > -22 && lat < 2.2 && (v.hx ?? 0) * Math.sin(d.yaw) + (v.hz ?? 0) * Math.cos(d.yaw) > 0.6) emBehind = true;
    }
    if (emBehind) {
      if (s.clock - s.emHelp > 30) { s.emHelp = s.clock; game.showHelp('🚨 Vehículo de emergencia detrás: oríllate a la derecha y detente para cederle el paso.'); }
      s.emT = spd > 1.5 ? s.emT + dt : Math.max(0, s.emT - dt * 2);
      if (s.emT > 5) { s.emT = 0; infr('emergencia', 'Un vehículo de emergencia con sirena venía detrás y no le cediste el paso.', 20); }
    } else s.emT = 0;
    // peatones: el vehículo nunca atropella; frena y se registra la falta de prelación
    world.interactables.forEach((it) => {
      if (it.kind !== 'npc') return;
      const dx = it.x - d.x, dz = it.z - d.z;
      const dist = Math.hypot(dx, dz);
      const ahead = (dx * Math.sin(d.yaw) + dz * Math.cos(d.yaw)) * Math.sign(d.speed || 1);
      if (dist < 4.5 && ahead > 0 && spd > 2.8) infr('peaton', 'Había un peatón muy cerca de tu trayectoria.', 10);
      if (dist < 2.4 && ahead > 0) d.speed = 0;
    });
    const hx = Math.sin(d.yaw) * Math.sign(d.speed || 1), hz = Math.cos(d.yaw) * Math.sign(d.speed || 1);
    // ---- normas comunes ----
    if (spd > 1.5 && !d.belt) infr('cinturon', 'El vehículo está en movimiento y el cinturón no está abrochado (B).', 25);
    if (spd > 2 && !game.drive.soat && !s.movedNoSoat) { s.movedNoSoat = true; infr('sinSoat', 'El vehículo circula con el SOAT vencido.', 999); }
    let limit = 50;
    if (scene === 'city') {
      limit = cityLimit(d.x, d.z);
      if (onSidewalk(d.x, d.z) && spd > 1) infr('anden', 'El vehículo está sobre el andén o una zona peatonal.', 8);
      const ww = wrongWay(d.x, d.z, hx, hz);
      s.wrongT = ww && spd > 3 ? s.wrongT + dt : 0;
      if (s.wrongT > 1.5) infr('contravia', 'Circulas por el carril izquierdo: en Colombia se conduce por la derecha.', 10);
      // intersecciones
      const tsec = performance.now() / 1000;
      let inBox = -1;
      INTERSECTIONS.forEach((p, i) => {
        const dx = Math.abs(d.x - p.x), dz = Math.abs(d.z - p.z);
        if (dx < 5.2 && dz < 5.2) inBox = i;
        else if (dx < 15 && dz < 15 && spd < 0.4) s.stopped[i] = true;
        else if (dx > 22 || dz > 22) s.stopped[i] = false;
      });
      if (inBox !== s.box) {
        if (inBox >= 0 && spd > 0.5) {
          const p = INTERSECTIONS[inBox];
          const axis = Math.abs(hx) > Math.abs(hz) ? 'x' : 'z';
          if (p.kind === 'semaforo' && signalState(axis, tsec) === 'rojo') infr('semaforo', 'Entraste a la intersección con el semáforo en rojo.', 6);
          if (p.kind === 'pare' && !s.stopped[inBox]) infr('pare', 'No hiciste la detención completa antes de la intersección con PARE.', 6);
          s.entryYaw = d.yaw; s.entrySignal = d.signal;
        } else if (s.box >= 0) {
          let dy = d.yaw - s.entryYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          if (Math.abs(dy) > 0.9) {
            const need = dy < 0 ? 'right' : 'left';
            if (s.entrySignal !== need) infr('direccional', `Giraste a la ${need === 'right' ? 'derecha' : 'izquierda'} sin poner la direccional (${need === 'right' ? 'C' : 'Z'}).`, 5);
            d.signal = 'none';
            if (game.drive.lesson === 'active' && game.drive.step === 'semaforo' && need === 'right') game.setLessonStep('pare');
          }
        }
        s.box = inBox;
      }
      // pasos de la lección
      const step = game.drive.step;
      if (game.drive.lesson === 'active' && (step === 'cinturon' || step === 'luces') && spd > 2) game.setLessonStep('semaforo');
      if (game.drive.lesson === 'active') {
        if (step === 'semaforo' && Math.abs(d.x - 27.6) < 3 && d.z > 40 && d.z < 70 && hz > 0.7) game.setLessonStep('pare');
        if (step === 'pare' && Math.abs(d.x - 30) < 5 && d.z > 96) game.setLessonStep('salida');
      }
      if (Math.hypot(d.x - CITY_EXIT[0], d.z - CITY_EXIT[1]) < 6 && hz > 0.3) {
        if (game.drive.lesson === 'active' && (step === 'salida' || step === 'pare')) game.setLessonStep('carretera');
        void game.goScene('carretera', highwaySpawn());
        return;
      }
    } else if (scene === 'carretera' && world.highway) {
      const H = world.highway;
      const n = H.pts.length;
      // búsqueda local del punto más cercano del trazado
      let best = s.prevIdx, bd = Infinity;
      for (let k = -25; k <= 25; k++) {
        const i = (s.prevIdx + k + n) % n;
        const dd = (H.pts[i][0] - d.x) ** 2 + (H.pts[i][1] - d.z) ** 2;
        if (dd < bd) { bd = dd; best = i; }
      }
      if (bd > 900) for (let i = 0; i < n; i++) { const dd = (H.pts[i][0] - d.x) ** 2 + (H.pts[i][1] - d.z) ** 2; if (dd < bd) { bd = dd; best = i; } }
      const prev = s.prevIdx;
      s.prevIdx = best;
      const [tx, tz] = H.tan[best];
      const lat = (d.x - H.pts[best][0]) * -tz + (d.z - H.pts[best][1]) * tx; // + = derecha del sentido del trazado
      const along = hx * tx + hz * tz;
      limit = H.limit[best];
      const wrongSide = along > 0.3 ? lat < -0.2 : along < -0.3 ? lat > 0.2 : false;
      if (Math.abs(lat) > 5.2) { d.speed *= 1 - dt * 1.5; if (spd > 3) infr('salida', 'El vehículo salió de la calzada.', 10); }
      s.wrongT = wrongSide && spd > 3 ? s.wrongT + dt : 0;
      if (wrongSide && H.noPass[best] && spd > 3 && s.wrongT > 0.6) infr('adelantar', 'Invadiste el carril contrario donde la línea amarilla es continua.', 10);
      else if (s.wrongT > 6) infr('contravia', 'Llevas demasiado tiempo en el carril contrario.', 10);
      // retén
      const rd = Math.hypot(H.pts[H.retenIdx][0] - d.x, H.pts[H.retenIdx][1] - d.z);
      if (!s.retenDone && rd < 14 && spd < 0.4) {
        s.retenDone = true;
        if (game.drive.lesson === 'active') game.setLessonStep('reten');
        game.openPanel('reten');
      }
      const crossed = (a: number, b: number, idx: number) => (a < idx && b >= idx && b - a < 30);
      if (!s.retenDone && crossed(prev, best, H.retenIdx + 4) && spd > 1.5) { s.retenDone = true; infr('reten', 'Pasaste el control de tránsito sin detenerte ante la señal del agente.', 999); if (game.drive.lesson === 'active') game.setLessonStep('regreso'); }
      if (game.drive.lesson === 'active' && game.drive.step === 'carretera' && rd < 150) game.setLessonStep('reten');
      if (crossed(prev, best, H.exitIdx)) {
        s.retenDone = false;
        void game.goScene('city', CITY_RETURN);
        if (game.drive.lesson === 'active') {
          const lessonDone = ['regreso', 'reten', 'carretera'].includes(game.drive.step);
          if (lessonDone) finishLesson();
        }
        return;
      }
    }
    // velocidad
    s.overT = kmh(d.speed) > limit + 4 ? s.overT + dt : 0;
    if (s.overT > 1.2) infr('velocidad', `${kmh(d.speed)} km/h en una vía con límite de ${limit} km/h.`, 12);
    world.limit = limit;
    // ---- visual ----
    g.current.position.set(d.x, 0, d.z);
    g.current.rotation.y = d.yaw;
    spinWheels(body.current, d.speed * dt, d.steer);
    s.signalBlink += dt;
    const on = Math.floor(s.signalBlink * 2.5) % 2 === 0;
    if (blinkL.current) blinkL.current.visible = d.signal === 'left' && on;
    if (blinkR.current) blinkR.current.visible = d.signal === 'right' && on;
    if (lights.current) lights.current.visible = d.lights;
    // el jugador "está" en el auto (para tránsito, minimapa y objetivos)
    world.player.x = d.x; world.player.z = d.z; world.player.yaw = d.yaw; world.player.speed = spd;
    // ---- cámara de persecución ----
    const dist = 7.5 + spd * 0.06;
    tmpV.set(d.x - Math.sin(d.yaw) * dist, 2.9 + spd * 0.02, d.z - Math.cos(d.yaw) * dist);
    lookV.set(d.x + Math.sin(d.yaw) * 4, 1.2, d.z + Math.cos(d.yaw) * 4);
    if (!s.camInit) { camera.position.copy(tmpV); s.camInit = true; }
    const k = game.settings.reducedMotion ? 1 : 1 - Math.exp(-dt * 5);
    camera.position.lerp(tmpV, k);
    camera.lookAt(lookV);
  });

  return (
    <group ref={g} userData={{ noBatch: true }}>
      <Vehicle detail ref={body} kind="sedan" color="#1e5aa8" />
      <group ref={lights}>
        {[-0.6, 0.6].map((x) => <mesh key={x} position={[x, 0.7, 2.3]}><sphereGeometry args={[0.12, 8, 6]} /><meshBasicMaterial color="#fff6d0" /></mesh>)}
      </group>
      <mesh ref={blinkL} position={[0.85, 0.75, 2.1]}><sphereGeometry args={[0.11, 8, 6]} /><meshBasicMaterial color="#ffab00" /></mesh>
      <mesh ref={blinkR} position={[-0.85, 0.75, 2.1]}><sphereGeometry args={[0.11, 8, 6]} /><meshBasicMaterial color="#ffab00" /></mesh>
    </group>
  );
}

export function finishLesson() {
  const st = useGame.getState();
  const d = st.drive;
  const score = lessonScore(d.infractions);
  st.setDrive({ lesson: 'done', step: 'fin', score, bestScore: Math.max(d.bestScore ?? 0, score) });
  const passed = score >= 80 && d.retenOk;
  if (passed && !st.badges.includes(BADGES.conductor)) { useGame.setState({ badges: [...st.badges, BADGES.conductor] }); st.toast('Insignia obtenida: ' + BADGES.conductor, 'badge'); }
  useGame.setState({ history: [{ sector: 'conduccion', company: 'Escuela de conducción PREVIVA', date: new Date().toISOString(), score, passed }, ...st.history].slice(0, 50) });
  st.showBanner(passed ? 'LECCIÓN SUPERADA' : 'LECCIÓN COMPLETADA', `Conducción segura · ${score}/100`, passed ? 'passed' : 'retry');
  st.setObjective(null);
  setTimeout(() => useGame.getState().openPanel('driveReport'), 5600);
}
