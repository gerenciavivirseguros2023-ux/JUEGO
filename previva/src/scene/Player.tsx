import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Avatar, type AvatarHandle } from './Avatar';
import { world, input, resolveCollisions, nearestInteractable } from '../game/world';
import { useGame } from '../game/store';
import { sfx } from '../game/audio';

const WALK = 3.4;
const RUN = 6.2;
const tmpV = new THREE.Vector3();
const tmpT = new THREE.Vector3();
const ray = new THREE.Raycaster();
const camPos = new THREE.Vector3();
const lookPos = new THREE.Vector3();
const desiredLook = new THREE.Vector3();
let camInit = false;

type Spawn = ReturnType<typeof useGame.getState>['spawn'];
export function Player({ lastSpawn }: { lastSpawn: React.MutableRefObject<Spawn | null> }) {
  const group = useRef<THREE.Group>(null!);
  const avatar = useRef<AvatarHandle>(null);
  const profile = useGame((s) => s.profile);
  const spawn = useGame((s) => s.spawn);
  const scene = useGame((s) => s.scene);
  const { camera } = useThree();
  const nearT = useRef(0);
  const stepT = useRef(0);

  useEffect(() => {
    // Un cambio de calidad recrea Canvas sin cambiar el destino de la misión.
    if (lastSpawn.current === spawn) {
      group.current.position.set(world.player.x, world.groundY(world.player.x, world.player.z), world.player.z);
      camInit = false;
      return;
    }
    lastSpawn.current = spawn;
    world.walkTarget=null;
    if (world.drive.inCar) {
      // el vehículo cambia de escenario con el jugador adentro
      world.drive.x = spawn.x; world.drive.z = spawn.z; world.drive.yaw = spawn.yaw; world.drive.speed = Math.min(world.drive.speed, 8);
    }
    world.player.x = spawn.x;
    world.player.z = spawn.z;
    world.player.yaw = spawn.yaw;
    world.camera.yaw = spawn.yaw + Math.PI;
    world.camera.dist = scene === 'city' ? 7.5 : scene === 'centrocomercial' ? 7 : scene === 'hq' ? 5.6 : 6;
    world.camera.pitch = ['city','capital','barranquilla','carretera'].includes(scene) ? 0.28 : scene === 'hq' ? 0.405 : 0.56;
    world.route = [];
    camInit = false;
  }, [spawn, scene, lastSpawn]);

  useFrame((_, rawDt) => {
    if (world.cutscene) { group.current.visible = false; if (useGame.getState().nearby) useGame.getState().setNearby(null); return; }
    if (world.drive.inCar) { group.current.visible = false; if (useGame.getState().nearby) useGame.getState().setNearby(null); return; }
    group.current.visible = true;
    const dt = Math.min(rawDt, 0.05);
    // tiempo real para el desplazamiento (hasta 0,25 s), integrado en subpasos para no atravesar paredes
    const moveDt = Math.min(rawDt, 0.25);
    const st = useGame.getState();
    const blocked = !!st.panel || !!st.dialog || st.loading.active;
    const sens = st.settings.sensitivity;
    // cámara
    if(input.lookDX || input.lookDY)world.walkTarget=null;
    const target=world.walkTarget;
    if(target && !blocked && !world.route.length){
      const dx=target.x-world.player.x,dz=target.z-world.player.z;
      const yaw=Math.atan2(-dx,-dz);
      const delta=yaw-world.camera.yaw;
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
      if(st.settings.reducedMotion||Math.hypot(dx,dz)>target.r||Math.abs(turn)<.03)world.walkTarget=null;
      else world.camera.yaw+=turn*Math.min(1,rawDt*5);
    }
    world.camera.yaw -= input.lookDX * 0.005 * sens;
    world.camera.pitch += input.lookDY * 0.004 * sens * (st.settings.invertY ? -1 : 1);
    world.camera.pitch = Math.max(0.12, Math.min(1.25, world.camera.pitch));
    input.lookDX = 0;
    input.lookDY = 0;
    if (!blocked) {
      if (input.keys.has('q')) world.camera.yaw += dt * 1.8;
      if (input.keys.has('r')) world.camera.yaw -= dt * 1.8;
    }

    // entrada de movimiento
    let mx = 0, mz = 0;
    if (!blocked) {
      const k = input.keys;
      if (k.has('w') || k.has('arrowup')) mz += 1;
      if (k.has('s') || k.has('arrowdown')) mz -= 1;
      if (k.has('a') || k.has('arrowleft')) mx -= 1;
      if (k.has('d') || k.has('arrowright')) mx += 1;
      mx += input.joy.x;
      mz += input.joy.y;
    }
    const cy = world.camera.yaw;
    const fx = -Math.sin(cy), fz = -Math.cos(cy);
    const rx = Math.cos(cy), rz = -Math.sin(cy);
    let vx = fx * mz + rx * mx;
    let vz = fz * mz + rz * mx;
    let mag = Math.hypot(vx, vz);
    const running = input.keys.has('shift') || input.run;
    let speed = 0;
    if (mag > 0.05) {
      world.walkTarget=null;
      world.route = [];
      const m = Math.min(1, mag);
      vx /= mag; vz /= mag;
      speed = (running ? RUN : WALK) * m;
    } else if (world.route.length && !blocked) {
      const [tx, tz] = world.route[0];
      const dx = tx - world.player.x, dz = tz - world.player.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.4) world.route.shift();
      else { vx = dx / d; vz = dz / d; speed = Math.min(WALK, d * 3); mag = 1; }
    }
    if (speed > 0) {
      const px = world.player.x, pz = world.player.z;
      const steps = Math.max(1, Math.ceil(moveDt / 0.03));
      const h = moveDt / steps;
      let nx = px, nz = pz;
      for (let i = 0; i < steps; i++) [nx, nz] = resolveCollisions(nx + vx * speed * h, nz + vz * speed * h);
      const moved = Math.hypot(nx - px, nz - pz);
      // si la ruta se atasca contra una pared, abandonarla
      if (world.route.length && moved < speed * moveDt * 0.15) world.route.shift();
      world.player.x = nx;
      world.player.z = nz;
      const targetYaw = Math.atan2(vx, vz);
      let d = targetYaw - world.player.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      world.player.yaw += d * Math.min(1, dt * 12);
      stepT.current += moveDt * speed;
      if (stepT.current > 1.6) { stepT.current = 0; sfx('step'); }
    }
    // personaje mirando hacia el NPC o el punto inspeccionado
    const talkT = st.dialog ? world.talkTarget : null;
    const inspT = st.panel === 'hazard' ? world.inspectTarget : null;
    const focus = talkT ?? inspT;
    if (focus && speed === 0) {
      const ty = Math.atan2(focus.x - world.player.x, focus.z - world.player.z);
      let d = ty - world.player.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      world.player.yaw += d * Math.min(1, dt * 6);
    }
    if (!st.dialog) world.talkTarget = null;
    if (st.panel !== 'hazard') world.inspectTarget = null;
    world.player.speed = speed;
    avatar.current?.setSpeed(speed);
    avatar.current?.setAction(talkT ? 'talk' : inspT ? 'inspect' : st.panel && st.panel !== 'pause' ? 'interact' : 'none');
    if (talkT) avatar.current?.lookAt(talkT.x, 1.6, talkT.z); else avatar.current?.clearLook();
    const gy = world.groundY(world.player.x, world.player.z);
    group.current.position.set(world.player.x, group.current.position.y + (gy - group.current.position.y) * Math.min(1, dt * 14), world.player.z);
    group.current.rotation.y = world.player.yaw;

    // cámara en tercera persona con prevención de oclusión
    tmpT.set(world.player.x, 1.6, world.player.z);
    const { pitch } = world.camera;
    let dist = world.camera.dist;
    tmpV.set(Math.sin(cy) * Math.cos(pitch), Math.sin(pitch), Math.cos(cy) * Math.cos(pitch));
    if (world.occluders.length) {
      ray.set(tmpT, tmpV);
      ray.camera = camera;
      ray.far = dist;
      const hit = ray.intersectObjects(world.occluders as THREE.Object3D[], true).find((h) => !(h.object as THREE.Sprite).isSprite);
      if (hit) dist = Math.max(1.2, hit.distance - 0.3);
    }
    // In narrow rooms keep the camera above the near wall and its door lintel.
    if(st.sector?.kind==='building' && !focus){
      const player=world.player;
      const boundary=world.colliders;
      const dx=tmpV.x,dz=tmpV.z;
      let clearance=dist;
      for(const wall of boundary){
        if(wall.x1-wall.x0>.32 && wall.z1-wall.z0>.32) continue;
        const tx1=(wall.x0-player.x)/(dx||1e-8),tx2=(wall.x1-player.x)/(dx||1e-8);
        const tz1=(wall.z0-player.z)/(dz||1e-8),tz2=(wall.z1-player.z)/(dz||1e-8);
        const near=Math.max(Math.min(tx1,tx2),Math.min(tz1,tz2));
        if(near>0&&near<=Math.min(Math.max(tx1,tx2),Math.max(tz1,tz2)))clearance=Math.min(clearance,near);
      }
      if(clearance<dist){
        dist=Math.max(1.2,clearance-.24);
        tmpV.y+=Math.max(0,3.55-dist)*.58/dist;
      }
    }
    const desired = tmpV.multiplyScalar(dist).add(tmpT);
    desiredLook.copy(tmpT);
    // encuadres cinematográficos: conversación (sobre el hombro) e inspección (enfoque en el peligro)
    if (talkT) {
      const mx2 = (world.player.x + talkT.x) / 2, mz2 = (world.player.z + talkT.z) / 2;
      const ax = talkT.x - world.player.x, az = talkT.z - world.player.z;
      const len = Math.hypot(ax, az) || 1;
      const sx = -az / len, sz = ax / len; // perpendicular
      desired.set(world.player.x - (ax / len) * 1.6 + sx * 1.1, 1.85, world.player.z - (az / len) * 1.6 + sz * 1.1);
      desiredLook.set(mx2 + (ax / len) * 0.5, 1.5, mz2 + (az / len) * 0.5);
    } else if (inspT) {
      const ax = inspT.x - world.player.x, az = inspT.z - world.player.z;
      const len = Math.hypot(ax, az) || 1;
      desired.set(world.player.x - (ax / len) * 1.3 - (az / len) * 1.4, 2.7, world.player.z - (az / len) * 1.3 + (ax / len) * 1.4);
      desiredLook.set(inspT.x, 0.6, inspT.z);
    }
    const reduced = st.settings.reducedMotion;
    const k = reduced ? 1 : 1 - Math.exp(-dt * (focus ? 3.5 : 9));
    if (!camInit) { camPos.copy(desired); lookPos.copy(desiredLook); camInit = true; }
    camPos.lerp(desired, k);
    lookPos.lerp(desiredLook, reduced ? 1 : 1 - Math.exp(-dt * (focus ? 3.5 : 14)));
    camera.position.copy(camPos);
    if (world.shake > 0) {
      world.shake = Math.max(0, world.shake - dt);
      const a = Math.min(1, world.shake / 2) * 0.22;
      camera.position.x += (Math.random() - 0.5) * a; camera.position.y += (Math.random() - 0.5) * a; camera.position.z += (Math.random() - 0.5) * a;
    }
    camera.lookAt(lookPos);

    // detección de interacción cercana
    nearT.current += dt;
    if (nearT.current > 0.12) {
      nearT.current = 0;
      const n = nearestInteractable();
      const cur = st.nearby;
      if ((n?.id ?? null) !== (cur?.id ?? null) || (n && cur && n.label !== cur.label)) st.setNearby(n ? { id: n.id, label: n.label } : null);
    }
  });

  return (
    <group ref={group}>
      <Avatar ref={avatar} look={{ ...profile?.appearance, vest: scene === 'mina' || scene === 'construccion' || !!profile?.appearance.vest }} badge helmet={scene === 'mina' || scene === 'construccion'} />
      <ContactShadow />
    </group>
  );
}

/** Sombra de contacto suave bajo el personaje (gradiente radial). */
const contactTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
export function ContactShadow({ size = 1.1 }: { size?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} renderOrder={1}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={contactTex} transparent depthWrite={false} />
    </mesh>
  );
}
