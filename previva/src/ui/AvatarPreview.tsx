import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Human, type HumanHandle } from '../scene/Human';
import type { Appearance } from '../game/types';

function Env() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = pm.fromScene(room, 0.04);
    scene.environment = target.texture;
    return () => { scene.environment = null; target.dispose(); room.dispose(); pm.dispose(); };
  }, [gl, scene]);
  return null;
}

function Turntable({ look }: { look: Appearance }) {
  const g = useRef<THREE.Group>(null!);
  const h = useRef<HumanHandle>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current += dt;
    g.current.rotation.y = Math.sin(t.current * 0.45) * 0.7;
    h.current?.setAction(Math.floor(t.current / 5) % 3 === 1 ? 'wave' : 'none');
  });
  return <group ref={g} position={[0, -0.95, 0]}><Human faceDetail ref={h} look={{ ...look, badge: true }} /></group>;
}

export function AvatarPreview({ look }: { look: Appearance }) {
  return (
    <Canvas shadows dpr={[1, 1.75]} camera={{ position: [0, 0.15, 3.9], fov: 34 }} onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; }}>
      <Env />
      <directionalLight position={[2, 4, 3]} intensity={1.8} castShadow />
      <directionalLight position={[-3, 2, -2]} intensity={0.6} color="#cfe8ff" />
      <Turntable look={look} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.95, 0]} receiveShadow><circleGeometry args={[0.9, 48]} /><meshStandardMaterial color="#e3ebe5" roughness={0.6} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.948, 0]}><ringGeometry args={[0.86, 0.9, 64]} /><meshStandardMaterial color="#008330" emissive="#008330" emissiveIntensity={0.6} /></mesh>
    </Canvas>
  );
}
