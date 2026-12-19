// Escena de laboratorio visual (?lab=humanos) para revisar personajes y animaciones. No afecta al juego.
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Human, type HumanHandle, type HumanAction } from './Human';
import { Vehicle, type VehicleKind } from './vehicles';
import { RealTrees, treeVariant, TREE_KINDS } from './realTrees';
import { pbr } from './textures';

function Env() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  }, [gl, scene]);
  return null;
}

function Actor({ x, action, speed, look }: { x: number; action: HumanAction; speed: number; look: Parameters<typeof Human>[0]['look'] }) {
  const r = useRef<HumanHandle>(null);
  useEffect(() => { r.current?.setAction(action); r.current?.setSpeed(speed); }, [action, speed]);
  return <group position={[x, 0, 0]}><Human faceDetail ref={r} look={look} seed={x} /></group>;
}

function VehicleLab() {
  const kinds: VehicleKind[] = ['sedan', 'hatch', 'taxi', 'suv', 'pickup', 'policia', 'transito', 'defensa', 'ambulancia', 'bomberos', 'bus'];
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas shadows dpr={[1, 2]} camera={{ position: [-3, 2.6, 7.5], fov: 50 }} onCreated={({ gl, camera }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; camera.lookAt(-4, 0.6, -1); }}>
        <color attach="background" args={['#d9dee2']} />
        <Env />
        <directionalLight position={[8, 12, 6]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} />
        <hemisphereLight args={['#ffffff', '#8a7a5a', 0.5]} />
        {kinds.map((k, i) => <group key={k} position={[(i % 6) * 4.2 - 10, 0, i < 6 ? -2 : -14]} rotation={[0, 0.6, 0]}><Vehicle kind={k} color={['#c62828', '#1e3a5f', '#eceff1', '#212121', '#90a4ae', '#0b6b3a'][i % 6]} flashing /></group>)}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial color="#8a8f94" /></mesh>
      </Canvas>
    </div>
  );
}

function FaceLab() {
  const looks: Parameters<typeof Human>[0]['look'][] = [
    { body: 'f', outfit: 'asesor', shirt: '#ffffff', jacket: '#00602a', pants: '#2b2b30', hair: '#2b1d14', hairStyle: 'largo', skin: '#d9a77f' },
    { body: 'm', outfit: 'casual', shirt: '#c62828', pants: '#3e4a5a', skin: '#8d5a3b', hair: '#121212', beard: true },
    { body: 'f', outfit: 'casual', shirt: '#03a9f4', pants: '#1a237e', skin: '#f1c9a5', hair: '#b5835a', hairStyle: 'recogido' },
    { body: 'm', outfit: 'asesor', shirt: '#e8eef5', jacket: '#263238', pants: '#263238', hair: '#9e9e9e', skin: '#c68e6a' },
    { body: 'f', outfit: 'casual', shirt: '#8e24aa', pants: '#212121', skin: '#6b4430', hair: '#121212', hairStyle: 'rizado' },
  ];
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 1.6, 1.55], fov: 40 }} onCreated={({ gl, camera }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; camera.lookAt(0, 1.55, 0); }}>
        <color attach="background" args={['#d9dee2']} />
        <Env />
        <directionalLight position={[2, 3, 4]} intensity={2.2} />
        <hemisphereLight args={['#ffffff', '#8a7a5a', 0.5]} />
        {looks.map((l, i) => <Actor key={i} x={(i - 2) * 0.48} action="none" speed={0} look={l} />)}
      </Canvas>
    </div>
  );
}

function TreeLab() {
  const pos = useMemo(() => [[-8, 0], [0, -2], [8, 0], [-4, 7], [4, 7], [12, 8]] as [number, number][], []);
  useEffect(() => {
    TREE_KINDS.forEach(([p, sd]) => { const v = treeVariant(p, sd); console.log('arbol', p, sd, 'tri ramas', (v.branches.index?.count ?? 0) / 3, 'tri hojas', (v.leaves.index?.count ?? v.leaves.getAttribute('position').count) / 3, 'alto', v.height.toFixed(1)); });
  }, []);
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 4, 22], fov: 45 }} onCreated={({ gl, camera }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; camera.lookAt(0, 3.5, 0); }}>
        <color attach="background" args={['#bcd3e6']} />
        <Env />
        <directionalLight position={[8, 14, 6]} intensity={2.4} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} />
        <hemisphereLight args={['#ffffff', '#6a7a4a', 0.6]} />
        <RealTrees positions={pos} height={8} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={pbr('grass', [10, 10])}><planeGeometry args={[80, 80]} /></mesh>
      </Canvas>
    </div>
  );
}

export default function Lab() {
  if (new URLSearchParams(location.search).get('lab') === 'arboles') return <TreeLab />;
  if (new URLSearchParams(location.search).get('lab') === 'rostros') return <FaceLab />;
  if (new URLSearchParams(location.search).get('lab') === 'vehiculos') return <VehicleLab />;
  const cast: { action: HumanAction; speed: number; look: Parameters<typeof Human>[0]['look'] }[] = [
    { action: 'none', speed: 0, look: { body: 'f', outfit: 'asesor', shirt: '#ffffff', jacket: '#00602a', pants: '#2b2b30', hair: '#2b1d14', hairStyle: 'largo', skin: '#d9a77f', badge: true } },
    { action: 'none', speed: 1.6, look: { body: 'm', outfit: 'explorador', shirt: '#2e6fb0', pants: '#2f3b4c', vest: true, skin: '#a86f4c', badge: true } },
    { action: 'talk', speed: 0, look: { body: 'm', outfit: 'asesor', shirt: '#e8eef5', jacket: '#263238', pants: '#263238', hair: '#121212', skin: '#e0b08a' } },
    { action: 'inspect', speed: 0, look: { body: 'f', outfit: 'trabajo', shirt: '#ef6c00', pants: '#37474f', vest: true, helmet: true, skin: '#8d5a3b', hairStyle: 'recogido' } },
    { action: 'none', speed: 5.6, look: { body: 'm', outfit: 'casual', shirt: '#c62828', pants: '#3e4a5a', skin: '#c68e6a', hair: '#6d4c41', beard: true } },
    { action: 'talk', speed: 0, look: { body: 'f', outfit: 'casual', shirt: '#03a9f4', pants: '#1a237e', skin: '#8d5a3b', hair: '#121212', hairStyle: 'rizado' } },
  ];
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 1.5, 5.2], fov: 38 }} onCreated={({ gl, camera }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; camera.lookAt(0, 1, 0); }}>
        <color attach="background" args={['#d9dee2']} />
        <Env />
        <directionalLight position={[3, 6, 4]} intensity={2} castShadow shadow-mapSize={[2048, 2048]} />
        <hemisphereLight args={['#ffffff', '#8a7a5a', 0.4]} />
        {cast.map((c, i) => <Actor key={i} x={(i - 2.5) * 1.1} {...c} />)}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[20, 20]} /><meshStandardMaterial color="#b8bcc0" /></mesh>
      </Canvas>
    </div>
  );
}
