import { useEffect, useMemo, useState, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Object3D, Vector3, Quaternion, SkinnedMesh, MathUtils, PerspectiveCamera } from 'three';
import { demostrar, type Demostracion } from './rutinaPose';
import { sentado } from '../game/rutinas';
import { amplitud } from './vozLaura';

type Props = {
  wide: boolean;
  clock: { current: number };
  demo?: Demostracion;
  player: MutableRefObject<HTMLAudioElement | null>;
  preview: boolean;
};
let loaded: Promise<Object3D> | undefined;
function load() {
  return (loaded ??= new GLTFLoader()
    .loadAsync('models/laura.glb')
    .then((g) => g.scene)
    .catch((err) => {
      loaded = undefined;
      throw err;
    }));
}
// Conversión de los ángulos de las rutinas a los ejes locales de cada hueso.
function rig(root: Object3D) {
  const j: Record<string, Object3D> = {};
  const meshes: SkinnedMesh[] = [];
  const bones: Record<string, Object3D> = {};
  root.traverse((o) => {
    bones[o.name] = o;
    if (o instanceof SkinnedMesh) {
      o.frustumCulled = false;
      meshes.push(o);
    }
  });
  root.updateMatrixWorld(true);
  const links: Array<() => void> = [];
  const down = new Vector3(0, -1, 0);
  function connect(part: string, bone: string, child?: string, previous = new Quaternion()) {
    const target = bones[bone],
      control = (j[part] = new Object3D());
    const base = target.quaternion.clone();
    const parent = target.parent!.getWorldQuaternion(new Quaternion());
    const local = parent.clone().invert();
    const fix = new Quaternion();
    if (child) {
      const direction = bones[child]
        .getWorldPosition(new Vector3())
        .sub(target.getWorldPosition(new Vector3()))
        .normalize();
      fix.setFromUnitVectors(direction.applyQuaternion(previous), down);
    }
    const bind = fix.clone().multiply(parent).multiply(base);
    links.push(() => target.quaternion.copy(local).multiply(control.quaternion).multiply(bind));
    return fix.multiply(previous);
  }
  connect('hips', 'Hips');
  connect('spine', 'Spine1');
  connect('neck', 'Neck');
  connect('head', 'Head');
  for (const [k, name] of [
    ['L', 'Left'],
    ['R', 'Right'],
  ]) {
    const up = connect('shoulder' + k, name + 'Arm', name + 'ForeArm');
    connect('elbow' + k, name + 'ForeArm', name + 'Hand', up);
    connect('wrist' + k, name + 'Hand');
    const thigh = connect('thigh' + k, name + 'UpLeg', name + 'Leg');
    const shin = connect('knee' + k, name + 'Leg', name + 'Foot', thigh);
    connect('ankle' + k, name + 'Foot');
    const ankle = j['ankle' + k];
    const offset = shin.invert(),
      rotate = links.pop()!;
    links.push(() => {
      ankle.quaternion.multiply(offset);
      rotate();
    });
  }
  const fingers = Object.values(bones)
    .filter((b) => /Hand(Index|Middle|Ring|Pinky)[123]$/.test(b.name))
    .map((b) => ({ bone: b, base: b.quaternion.clone() }));
  const hip = bones.Hips.position.clone();
  const shoulders = [bones.LeftShoulder.position.clone(), bones.RightShoulder.position.clone()];
  return {
    j,
    meshes,
    apply(curl: number) {
      for (const { bone, base } of fingers) {
        bone.quaternion.copy(base);
        bone.rotateX(curl);
      }
      for (const rotate of links) rotate();
      bones.Hips.position.copy(j.hips.position).z += hip.z;
      bones.LeftShoulder.position.copy(shoulders[0]).y += j.shoulderL.position.y;
      bones.RightShoulder.position.copy(shoulders[1]).y += j.shoulderR.position.y;
      bones.Spine2.scale.z = j.spine.scale.z;
    },
    height: hip.y,
  };
}
function seatHands(demo: Demostracion) {
  return (
    sentado(demo.id, demo.silla) &&
    [
      'pelvis',
      'isquios',
      'respaldo',
      'gluteo',
      'rodillas',
      'talones',
      'gemelos',
      'planta',
      'aire',
      'peso',
      'vista',
      'inicio',
      'cierre',
      'cuello',
    ].includes(demo.id)
  );
}
const rigs = new WeakMap<Object3D, ReturnType<typeof rig>>();
function Modelo({ root, demo, clock, player }: Props & { root: Object3D }) {
  const { j, meshes, apply, height } = useMemo(() => {
    let current = rigs.get(root);
    if (!current) {
      current = rig(root);
      rigs.set(root, current);
    }
    return current;
  }, [root]);
  const state = useMemo(() => ({ mouth: 0, src: '', env: '' }), []);
  useFrame(({ clock: wall }, dt) => {
    const t = clock.current,
      now = wall.elapsedTime;
    demostrar(j, demo ?? { id: 'inicio', silla: false }, t % 60, height);
    if (!demo) {
      const step = Math.floor(t / 20) % 3;
      const wave = (1 - Math.cos((t * Math.PI) / 2)) / 2,
        pulse = Math.sin(t * Math.PI);
      for (const k of ['L', 'R']) {
        const s = k === 'L' ? 1 : -1,
          lift = step === 2 ? Math.max(0, s * pulse) ** 2 : 0;
        j['thigh' + k].rotation.x = -0.66 * lift;
        j['knee' + k].rotation.x = 1.03 * lift;
        j['ankle' + k].rotation.x = -0.37 * lift;
        j['shoulder' + k].rotation.x = step === 0 ? -1.42 * wave : step === 2 ? 0.28 * s * pulse : 0;
        j['elbow' + k].rotation.x = -0.14 - (step === 1 ? 2.02 * wave : step === 2 ? 0.36 * pulse * pulse : 0);
      }
    }
    const sound = player.current;
    if (sound && sound.src !== state.src) {
      state.src = sound.src;
      const name = decodeURIComponent(sound.src.split('/').pop() ?? '').replace(
        /(-[a-zA-Z0-9_-]{8})?\.mp3.*$/,
        '',
      );
      state.env = amplitud[name] ?? '';
    }
    const intensity =
      sound && !sound.paused ? parseInt(state.env[Math.floor(sound.currentTime * 24)] ?? '0', 16) / 15 : 0;
    state.mouth = MathUtils.damp(state.mouth, intensity, 30, dt);
    const blink = Math.max(0, 1 - Math.abs((now % 4.17) - 3.8) * 10);
    for (const mesh of meshes) {
      const w = mesh.morphTargetInfluences;
      if (!w) continue;
      w[0] = w[1] = blink;
      w[2] = 0.07 + 0.1 * state.mouth;
      w[3] = 0.18 + 0.03 * Math.sin(now * 2);
      w[4] = 0.42 * state.mouth;
      w[5] = 0.105 * state.mouth * (1 + Math.sin(now * 12));
      w[6] = 0.12 * state.mouth * (1 + Math.cos(now * 15));
    }
    j.head.rotation.set(
      0.026 * Math.sin(now * 2.2) + 0.022 * state.mouth,
      0.037 * Math.sin(now * 1.2),
      0.018 * Math.sin(now),
    );
    if (demo?.id !== 'aire') j.spine.scale.z = 1 + 0.018 * Math.sin(now * 1.62);
    if (demo && seatHands(demo)) {
      for (const k of ['L', 'R']) {
        j['shoulder' + k].rotation.set(-0.35, 0, k === 'L' ? 0.06 : -0.06);
        j['elbow' + k].rotation.set(-0.66, 0, 0);
      }
    }
    const grip = demo && ['agarre', 'munecas', 'descarga'].includes(demo.id);
    apply(grip ? 0.17 + 0.14 * Math.sin(t * 2.1) : 0.065);
  });
  return <primitive object={root} dispose={null} />;
}
export function Laura(props: Props & { fallback: React.ReactNode }) {
  const { demo, preview } = props;
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const { width, height } = useThree((s) => s.size);
  const [root, set] = useState<Object3D>();
  useEffect(() => {
    let live = true;
    load()
      .then((o) => {
        if (live) set(o);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const seat = demo && sentado(demo.id, demo.silla);
  const close =
    preview ||
    (!props.wide && demo && ['inicio', 'cierre', 'aire', 'vista', 'cuello', 'hombros'].includes(demo.id));
  const upper = !props.wide && demo && ['apertura', 'munecas', 'agarre'].includes(demo.id);
  const yaw = close
    ? 0
    : seat
      ? -0.56
      : demo && ['rodillas', 'gemelos', 'cadera', 'posterior', 'descarga'].includes(demo.id)
        ? -0.77
        : -0.18;
  const span = close ? 0.84 : upper ? 1.12 : seat ? 1.55 : 1.85;
  const center = (close ? 1.28 : upper ? 1.14 : seat ? 0.59 : 0.81) - (seat && (close || upper) ? 0.41 : 0);
  useFrame(() => {
    const extent = Math.max(span, ((close ? 0.64 : upper ? 1.26 : seat ? 1.14 : 1.08) * height) / width);
    camera.position.set(0, center, extent / (2 * Math.tan((camera.fov * Math.PI) / 360)));
    camera.lookAt(0, center, 0);
  });
  return <group rotation={[0, yaw, 0]}>{root ? <Modelo {...props} root={root} /> : props.fallback}</group>;
}
