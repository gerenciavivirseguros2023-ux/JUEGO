import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { registerInteractable, unregisterInteractable, world, type Interactable } from '../game/world';
import { useGame } from '../game/store';
import { Human, type HumanHandle, type HumanLook, type HumanAction } from './Human';
import { sunDirection, updateSun, useNight } from './environment';

export function useInteractable(i: Interactable | null, deps: unknown[]) {
  useEffect(() => {
    if (!i) return;
    registerInteractable(i);
    return () => unregisterInteractable(i.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Indicador flotante (? ! ✓ ►) visible a cierta distancia. */
export function Marker({ x, z, y = 2.6, symbol, color, range = 9, always = false }: { x: number; z: number; y?: number; symbol: string; color: string; range?: number; always?: boolean }) {
  const ref = useRef<THREE.Sprite>(null!);
  const material = useMemo(() => {
    return new THREE.SpriteMaterial({ map: blipTexture(symbol, color), depthTest: true, transparent: true });
  }, [symbol, color]);
  useFrame(({ clock }) => {
    const d = Math.hypot(world.player.x - x, world.player.z - z);
    const hl = world.highlightUntil > performance.now();
    const vis = always || hl || d < range;
    ref.current.visible = vis;
    if (vis) {
      const reduced = useGame.getState().settings.reducedMotion;
      ref.current.position.y = y + (reduced ? 0 : Math.sin(clock.elapsedTime * 2.5 + x) * 0.12);
      const s = hl && d >= range ? 0.75 : 0.42 + Math.min(0.25, d / 60);
      ref.current.scale.set(s, s, s);
    }
  });
  return <sprite ref={ref} material={material} position={[x, y, z]} />;
}

export function Lights({ size = 80, center = [0, 0] as [number, number], indoor = false }) {
  const quality = useGame((s) => s.settings.quality);
  const night = useNight();
  const light = useRef<THREE.DirectionalLight>(null!);
  const shadows = quality !== 'baja';
  const mapSize = quality === 'alta' ? 2048 : 1024;
  const dir = useMemo(() => new THREE.Vector3(), []);
  const still = useGame(s => s.settings.reducedMotion);
  useFrame(({ clock }) => {
    // la luz sigue al jugador para concentrar la resolución de sombras
    if (!light.current) return;
    const px = indoor ? center[0] : world.player.x;
    const pz = indoor ? center[1] : world.player.z;
    const day = sunDirection(dir, indoor || still || night ? 0 : clock.elapsedTime);
    if (!indoor) updateSun(light.current, day, night);
    light.current.position.set(px, 0, pz).addScaledVector(dir, 78);
    light.current.target.position.set(px, 0, pz);
    light.current.target.updateMatrixWorld();
  });
  const half = indoor ? size / 2 : 28;
  return (
    <>
      <hemisphereLight args={['#e6f2ff', '#8a7a60', indoor ? (quality === 'baja' ? 2.05 : 0.85) : night ? 0.26 : 0.65]} />
      <directionalLight
        ref={light}
        intensity={indoor ? 2.05 : 2.6}
        color="#fff1dc"
        castShadow={shadows}
        shadow-mapSize-width={mapSize}
        shadow-mapSize-height={mapSize}
        shadow-camera-left={-half}
        shadow-camera-right={half}
        shadow-camera-top={half}
        shadow-camera-bottom={-half}
        shadow-camera-near={1}
        shadow-camera-far={160}
        shadow-bias={indoor ? -0.00008 : -0.00015}
        shadow-normalBias={indoor ? 0.012 : 0.025}
      />
    </>
  );
}

export interface NpcProps {
  id: string;
  x: number;
  z: number;
  name: string;
  role: string;
  shirt: string;
  helmet?: boolean;
  marker?: { symbol: string; color: string } | null;
  onTalk: () => void;
  face?: number;
  /** apariencia completa (si se omite se deriva del id) */
  look?: HumanLook;
  /** actividad ambiental cuando no conversa */
  idleAction?: HumanAction;
}

/** Personaje no jugable: mira al jugador cuando está cerca y gesticula al conversar. */
export function Npc({ id, x, z, name, role, shirt, helmet, marker, onTalk, face = 0, look, idleAction = 'none' }: NpcProps) {
  const g = useRef<THREE.Group>(null!);
  const av = useRef<HumanHandle>(null);
  const lookRef = useRef<HumanLook | null>(null);
  const talk = useMemo(() => () => { world.talkTarget = { id, x, z }; world.talkLook = lookRef.current; onTalk(); }, [id, x, z, onTalk]);
  useInteractable({ id, x, z, r: 2.4, label: `Hablar con ${name} (${role})`, kind: 'npc', action: talk, mapColor: '#ffb300' }, [id, x, z, name, talk]);
  useFrame((_, dt) => {
    const dx = world.player.x - x, dz = world.player.z - z;
    const d = Math.hypot(dx, dz);
    const st = useGame.getState();
    const talking = !!st.dialog && world.talkTarget?.id === id;
    const engaged = talking || d < 4;
    const target = engaged ? Math.atan2(dx, dz) : face;
    let diff = target - g.current.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    g.current.rotation.y += diff * Math.min(1, dt * 4);
    if (av.current) {
      av.current.setAction(talking ? 'talk' : d < 4 ? 'none' : idleAction);
      if (engaged) av.current.lookAt(world.player.x, 1.6, world.player.z); else av.current.clearLook();
    }
  });
  const L = useMemo<HumanLook>(() => look ?? ({
    shirt, vest: !!helmet, helmet,
    body: id.charCodeAt(id.length - 1) % 2 ? 'f' : 'm',
    hair: ['#2b1d14', '#4a3222', '#121212', '#6d4c41'][id.length % 4],
    skin: ['#c68e6a', '#a86f4c', '#e0b08a', '#8d5a3b'][id.charCodeAt(0) % 4],
    hairStyle: (['corto', 'largo', 'recogido'] as const)[id.charCodeAt(1) % 3],
    outfit: helmet ? 'trabajo' : shirt === '#ffffff' ? 'bata' : 'casual',
  }), [id, shirt, helmet, look]);
  lookRef.current = L;
  return (
    <>
      <group ref={g} position={[x, world.groundY(x, z), z]} rotation={[0, face, 0]} userData={{ noBatch: true }}>
        <Human faceDetail ref={av} look={L} seed={id.length} />
      </group>
      {marker && <Marker x={x} z={z} y={2.35} symbol={marker.symbol} color={marker.color} range={30} />}
    </>
  );
}

/** Piso que permite el movimiento por puntos (clic/toque en el suelo). */
export function ClickGround({ w, d, cx = 0, cz = 0, onPick }: { w: number; d: number; cx?: number; cz?: number; onPick: (x: number, z: number) => void }) {
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[cx, 0.005, cz]}
      onClick={(e) => {
        if (world.dragged) return;
        if (!useGame.getState().settings.pointClick) return;
        e.stopPropagation();
        onPick(e.point.x, e.point.z);
      }}
    >
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial visible={false} />
    </mesh>
  );
}

/** Indicador del destino del movimiento por puntos. */
export function RouteMarker() {
  const ref = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => {
    const last = world.route[world.route.length - 1];
    ref.current.visible = !!last;
    if (last) {
      ref.current.position.set(last[0], 0.05, last[1]);
      const s = 0.8 + Math.sin(clock.elapsedTime * 5) * 0.15;
      ref.current.scale.set(s, s, s);
    }
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.35, 0.5, 20]} />
      <meshBasicMaterial color="#00c853" />
    </mesh>
  );
}

const blipCache = new Map<string, THREE.CanvasTexture>();
/** Ícono circular de misión (estilo "blip"): disco de color con borde blanco y símbolo. */
function blipTexture(symbol: string, color: string) {
  const k = symbol + color;
  let t = blipCache.get(k);
  if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 10;
  g.fillStyle = color; g.beginPath(); g.arc(64, 64, 50, 0, Math.PI * 2); g.fill();
  g.shadowBlur = 0; g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke();
  g.fillStyle = '#ffffff'; g.font = '700 64px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(symbol, 64, 68);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  blipCache.set(k, t);
  return t;
}
