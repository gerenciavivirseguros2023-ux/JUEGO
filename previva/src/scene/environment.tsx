// Iluminación basada en imagen (IBL) sin descargas: el mapa de entorno se genera en la GPU a partir
// de una sala virtual (interiores) o de un cielo físico de Preetham (exteriores). Esto da reflejos
// y luz ambiental coherentes a los materiales PBR.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { useGame } from '../game/store';
import { fpsMeter } from '../game/world';

export const SUN_DIR = new THREE.Vector3(0.55, 0.72, 0.42).normalize();

// ---------------- Iluminación con cielos fotográficos HDR (CC0, @pmndrs/assets) ----------------
const hdriCache = new Map<string, Promise<THREE.DataTexture | null>>();
const HDRI: Record<string, () => Promise<{ default: string }>> = {
  city: () => import('@pmndrs/assets/hdri/city.exr.js'),
  lobby: () => import('@pmndrs/assets/hdri/lobby.exr.js'),
};
function loadHdri(name: keyof typeof HDRI) {
  let pr = hdriCache.get(name);
  if (!pr) {
    pr = HDRI[name]().then((m) => new EXRLoader().loadAsync(m.default)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; return t; }).catch(() => null);
    hdriCache.set(name, pr);
  }
  return pr;
}
/** Reemplaza el entorno de la escena por el HDR fotográfico cuando termina de cargar. */
function useHdriEnvironment(name: keyof typeof HDRI, intensity: number, enabled: boolean) {
  const { gl, scene } = useThree();
  useEffect(() => {
    if (!enabled) return;
    let alive = true, rt: THREE.WebGLRenderTarget | null = null;
    void loadHdri(name).then((t) => {
      if (!alive || !t) return;
      const pm = new THREE.PMREMGenerator(gl);
      rt = pm.fromEquirectangular(t);
      pm.dispose();
      scene.environment = rt.texture;
      scene.environmentIntensity = intensity;
    });
    return () => { alive = false; rt?.dispose(); };
  }, [gl, scene, name, intensity, enabled]);
}

export function IndoorEnvironment({ intensity = 0.9, background = '#1b2420' }: { intensity?: number; background?: string }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const rt = pm.fromScene(room, 0.03);
    scene.environment = useGame.getState().settings.quality === 'baja' ? null : rt.texture;
    scene.environmentIntensity = intensity;
    scene.background = new THREE.Color(background);
    return () => { scene.environment = null; rt.dispose(); pm.dispose(); room.dispose?.(); };
  }, [gl, scene, intensity, background]);
  useHdriEnvironment('lobby', intensity * 0.9, useGame((st) => st.settings.quality) !== 'baja');
  return null;
}

export function OutdoorEnvironment() {
  const { gl, scene } = useThree();
  const quality = useGame((s) => s.settings.quality);
  const sky = useMemo(() => {
    const s = new Sky();
    s.scale.setScalar(900);
    const u = s.material.uniforms;
    u.turbidity.value = 6;
    u.rayleigh.value = 1.6;
    u.mieCoefficient.value = 0.004;
    u.mieDirectionalG.value = 0.82;
    u.sunPosition.value.copy(SUN_DIR).multiplyScalar(400);
    return s;
  }, []);
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const tmp = new THREE.Scene();
    const s2 = new Sky();
    s2.scale.setScalar(900);
    Object.entries(sky.material.uniforms).forEach(([k, v]) => { (s2.material.uniforms as Record<string, { value: unknown }>)[k].value = (v.value as { clone?: () => unknown }).clone ? (v.value as { clone: () => unknown }).clone() : v.value; });
    tmp.add(s2);
    const rt = pm.fromScene(tmp, 0, 0.1, 1000);
    scene.environment = quality === 'baja' ? null : rt.texture;
    scene.environmentIntensity = 0.8;
    scene.background = null;
    scene.fog = new THREE.Fog('#d3e2ec', quality === 'baja' ? 90 : 170, quality === 'baja' ? 220 : quality === 'media' ? 380 : 560);
    return () => { scene.environment = null; scene.fog = null; rt.dispose(); pm.dispose(); };
  }, [gl, scene, sky, quality]);
  useHdriEnvironment('city', 0.75, quality !== 'baja');
  return <primitive object={sky} />;
}

/** Ajusta la resolución interna según los FPS medidos (resolución adaptativa). */
export function AdaptiveResolution() {
  const quality = useGame((s) => s.settings.quality);
  const setDpr = useThree((s) => s.setDpr);
  const max = quality === 'baja' ? 0.9 : quality === 'media' ? Math.min(1.25, window.devicePixelRatio) : Math.min(2, window.devicePixelRatio);
  const min = quality === 'baja' ? 0.5 : 0.7;
  const cur = useRef(max);
  const t = useRef(0);
  useEffect(() => { cur.current = max; setDpr(max); }, [max, setDpr]);
  useFrame((_, dt) => {
    t.current += dt;
    if (t.current < 2) return;
    t.current = 0;
    const f = fpsMeter.fps;
    if (f && f < 28 && cur.current > min) { cur.current = Math.max(min, cur.current - 0.15); setDpr(cur.current); }
    else if (f > 55 && cur.current < max) { cur.current = Math.min(max, cur.current + 0.1); setDpr(cur.current); }
  });
  return null;
}

/** Campo de visión configurable con transición suave. */
export function CameraFov() {
  const fov = useGame((s) => s.settings.fov ?? 60);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useFrame((_, dt) => {
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov += (fov - camera.fov) * Math.min(1, dt * 6);
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

/** Postproceso para calidad Alta: oclusión ambiental (GTAO) y resplandor suave de luces y letreros. */
export function PostFX({ hq = true }: { hq?: boolean }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const composer = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: hq ? 4 : 0 });
    const c = new EffectComposer(gl, rt);
    c.addPass(new RenderPass(scene, camera));
    const ao = new GTAOPass(scene, camera, 1, 1);
    ao.blendIntensity = 0.85;
    ao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.5, scale: 1.1, samples: hq ? 16 : 8 });
    c.addPass(ao);
    c.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.18, 0.3, 2.2));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, hq]);
  useEffect(() => { composer.setPixelRatio(dpr); composer.setSize(size.width, size.height); }, [composer, size, dpr]);
  useEffect(() => () => composer.dispose(), [composer]);
  useFrame(() => composer.render(), 1);
  return null;
}
