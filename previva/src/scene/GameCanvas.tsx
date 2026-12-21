import { useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../game/store';
import { SPECIAL_SCENES } from '../game/types';
import { input, world, fpsMeter } from '../game/world';
import { Player } from './Player';
import { Market } from './Feria';
import { Campus } from './Campus';
import { PausaCentro } from './PausaCentro';
import City from './City';
import HQ from './HQ';
import Interior from './Interior';
import Highway from './Highway';
import InsuranceOffice from './InsuranceOffice';
import MetroScene from './MetroScene';
import { IncidentFX } from './incidentFx';
import MallInterior from './MallInterior';
import Barranquilla from './Barranquilla';
import Bodega from './Bodega';
import CapitalCity from './CapitalCity';
import Hogar from './Hogar';
import { PlayerCar } from './PlayerCar';
import { ObjectiveBeacon } from './Objective';
import { AdaptiveResolution, CameraFov, maxDpr } from './environment';
import { PostFX } from './PostFX';
import { setLowShading, setTextureResolution } from './textures';


function FpsProbe() {
  const acc = useRef({ t: 0, n: 0 });
  useFrame((_, dt) => {
    acc.current.t += dt;
    acc.current.n++;
    if (acc.current.t > 0.5) {
      fpsMeter.fps = Math.round(acc.current.n / acc.current.t);
      acc.current = { t: 0, n: 0 };
    }
  });
  return null;
}

type Spawn = ReturnType<typeof useGame.getState>['spawn'];
function SceneSwitch({ lastSpawn }: { lastSpawn: React.MutableRefObject<Spawn | null> }) {
  const scene = useGame((s) => s.scene);
  const cityId = useGame(s=>s.cityId);
  const sector = useGame((s) => s.sector);
  const loading = useGame((s) => s.loading.active);
  if (loading) return null;
  return (
    <>
      {scene === 'city' && <City />}
      {scene === 'hq' && <HQ />}
      {scene === 'carretera' && <Highway />}
      {scene === 'aseguradora' && <InsuranceOffice />}
      {scene === 'metro' && <MetroScene />}
      {scene === 'centrocomercial' && <MallInterior />}
      {scene === 'barranquilla' && <Barranquilla />}
      {scene === 'bodega' && <Bodega />}
      {scene === 'capital' && <CapitalCity />}
      {scene === 'hogar' && <Hogar />}
      {!(SPECIAL_SCENES as readonly string[]).includes(scene) && sector && <Interior key={sector.id} sector={sector} />}
      {(scene === 'city' || scene === 'carretera') && <PlayerCar key={scene} />}
      {(scene === 'city' || scene === 'barranquilla' || scene === 'capital') && <><PausaCentro scene={scene} /><Campus scene={scene}/><Market key={scene+cityId} city={scene==="capital"?cityId:scene==="city"?"bogota":"barranquilla"}/></>}
      <Player lastSpawn={lastSpawn} />
      <ObjectiveBeacon />
      <IncidentFX />
    </>
  );
}

export default function GameCanvas() {
  const studio = useGame(s => s.panel==='feria'||s.panel === 'pausas'||s.panel==='academia');
  const quality = useGame((s) => s.settings.quality);
  const lastSpawn = useRef<Spawn | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; moved: number } | null>(null);

  // materiales según la calidad, antes de montar la escena
  setLowShading(quality === 'baja');
  setTextureResolution(quality === 'alta' ? 1024 : quality === 'media' ? 512 : 256);
  const dpr = maxDpr(quality);

  // Arrastre con mouse o dedo para girar la cámara (zona libre de la pantalla)
  const onDown = (e: React.PointerEvent) => {
    if (drag.current) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    world.dragged = false;
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.x = e.clientX; d.y = e.clientY;
    d.moved += Math.abs(dx) + Math.abs(dy);
    if (d.moved > 6) world.dragged = true;
    input.lookDX += dx;
    input.lookDY += dy;
  };
  const onUp = (e: React.PointerEvent) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      world.camera.dist = Math.max(3, Math.min(14, world.camera.dist + Math.sign(e.deltaY) * 0.6));
    };
    el.addEventListener('wheel', wheel, { passive: true });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  return (
    <div ref={wrap} className="canvas-wrap" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onContextMenu={(e) => e.preventDefault()}>
      <Canvas
        key={quality}
        frameloop={studio ? 'never' : 'always'}
        shadows={quality === 'baja' ? false : { type: THREE.PCFSoftShadowMap }}
        dpr={dpr}
        gl={{ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
        camera={{ fov: window.innerWidth < 540 ? 71 : 60, near: 0.1, far: quality === 'baja' ? 220 : quality === 'media' ? 400 : 700, position: [0, 6, 10] }}
        onCreated={({ gl, scene, camera }) => {
          (window as unknown as { __PREVIVA__?: Record<string, unknown> }).__PREVIVA__ && Object.assign((window as unknown as { __PREVIVA__: Record<string, unknown> }).__PREVIVA__, { gl, scene3d: scene, camera });
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 0.92;
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <SceneSwitch lastSpawn={lastSpawn} />
        <FpsProbe />
        <AdaptiveResolution />
        <CameraFov />
        {quality !== 'baja' && <PostFX hq={quality === 'alta'} />}
      </Canvas>
    </div>
  );
}
