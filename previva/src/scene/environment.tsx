import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment } from '@react-three/drei/core/Environment';
import * as THREE from 'three';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { useGame } from '../game/store';

const hdriCache = new Map<string, Promise<THREE.DataTexture | null>>();
const HDRI: Record<'city' | 'lobby', () => Promise<{ default: string }>> = {
  city: () => import('@pmndrs/assets/hdri/city.exr.js'),
  lobby: () => import('@pmndrs/assets/hdri/lobby.exr.js'),
};
function loadHdri(name: keyof typeof HDRI) {
  let pr = hdriCache.get(name);
  if (!pr) {
    pr = HDRI[name]().then((m) => new EXRLoader().loadAsync(m.default)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; return t; }).catch((error) => {
      console.warn('Previva: entorno HDR no disponible', name, error);
      hdriCache.delete(name);
      return null;
    });
    hdriCache.set(name, pr);
  }
  return pr;
}

// Se reutiliza la imagen. Three administra el PMREM de cada contexto WebGL.
function LocalHDR({ name, intensity }: { name: keyof typeof HDRI; intensity: number }) {
  const [map, setMap] = useState<THREE.DataTexture | null>(null);
  useEffect(() => {
    let active = true;
    void loadHdri(name).then(texture => { if (active) setMap(texture); });
    return () => { active = false; };
  }, [name]);
  return map ? <Environment map={map} background={false} environmentIntensity={intensity} /> : null;
}

export function IndoorEnvironment({ intensity = 0.9, background = '#1b2420' }: { intensity?: number; background?: string }) {
  const quality = useGame(s => s.settings.quality);
  const scene = useThree(s => s.scene);
  useLayoutEffect(() => {
    const old = scene.background;
    scene.background = new THREE.Color(background);
    return () => { scene.background = old; };
  }, [scene, background]);
  return <>
    {quality !== 'baja' && <LocalHDR name="lobby" intensity={intensity * 0.9} />}
  </>;
}

// Recorrido diurno de 12 minutos. El cielo y el foco leen el mismo reloj.
export const useNight = () => useGame(s => !!s.settings.night);
const warm = new THREE.Color('#ffcf9a');
const daylight = new THREE.Color('#fff5e5');
const haze = new THREE.Color('#ebcdb0');
const air = new THREE.Color('#d3e2ec');
export function sunDirection(out: THREE.Vector3, seconds: number) {
  const phase = seconds * Math.PI / 360 + 0.86;
  const day = 0.5 + 0.5 * Math.cos(phase);
  const azimuth = 0.92 + Math.sin(phase) * 1.15;
  out.setFromSphericalCoords(1, 1.19 - day * 0.54, azimuth);
  return day;
}

export function OutdoorEnvironment() {
  const night = useNight();
  const quality = useGame(s => s.settings.quality);
  const still = useGame(s => s.settings.reducedMotion);
  const sky = useMemo(() => {
    const obj = new Sky();
    obj.scale.setScalar(900);
    const u = obj.material.uniforms;
    u.turbidity.value = 4.5;
    u.rayleigh.value = 1.45;
    u.mieCoefficient.value = 0.004;
    u.mieDirectionalG.value = 0.82;
    return obj;
  }, []);
  const fog = useMemo(() => new THREE.FogExp2(air, quality === 'alta' ? 0.0036 : quality === 'media' ? 0.005 : 0.009), [quality]);
  // Los escenarios montan este componente dentro de StaticBatch, no en la raíz.
  const scene = useThree(s => s.scene);
  useLayoutEffect(() => {
    const old = scene.fog;
    scene.fog = fog;
    return () => { scene.fog = old; };
  }, [scene, fog]);
  useEffect(() => () => { sky.geometry.dispose(); sky.material.dispose(); }, [sky]);
  useFrame(({ clock }) => {
    const u = sky.material.uniforms;
    const day = sunDirection(u.sunPosition.value, still ? 0 : clock.elapsedTime);
    if (night) {
      u.sunPosition.value.set(-0.8,-0.19,0.55);
      fog.color.set('#233449');
      return;
    }
    fog.color.copy(haze).lerp(air, day);
    u.turbidity.value = 6.5 - day * 2;
  });
  return <>
    <primitive object={sky} />
    {quality !== 'baja' && <LocalHDR name="city" intensity={night ? 0.25 : 0.68} />}
  </>;
}

export function updateSun(light: THREE.DirectionalLight, day: number, night: boolean) {
  if (night) {
    light.intensity = 0.75;
    light.color.set('#a3c7ff');
    return;
  }
  light.color.copy(warm).lerp(daylight, day);
  light.intensity = 1.65 + day * 1.05;
}

export function maxDpr(quality: string) {
  return Math.min(window.devicePixelRatio || 1, quality === 'alta' ? 1.5 : quality === 'media' ? 1.15 : 0.85);
}

export function AdaptiveResolution() {
  const quality = useGame(s => s.settings.quality);
  const setDpr = useThree(s => s.setDpr);
  const max = maxDpr(quality);
  const min = Math.min(max, quality === 'baja' ? 0.5 : 0.7);
  const meter = useRef({ time: 0, frames: 0, fast: 0 });
  useLayoutEffect(() => { setDpr(max); }, [max, setDpr]);
  useFrame(({ viewport }, dt) => {
    if (document.hidden || dt > 1) return;
    const m = meter.current;
    m.time += dt;
    m.frames++;
    if (m.time < 2) return;
    const fps = m.frames / m.time;
    m.frames = m.time = 0;
    m.fast = fps > 58 ? m.fast + 1 : 0;
    if (fps < 51 && viewport.dpr > min) setDpr(Math.max(min, viewport.dpr - 0.15));
    if (m.fast >= 3 && viewport.dpr < max) {
      setDpr(Math.min(max, viewport.dpr + 0.05));
      m.fast = 0;
    }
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

