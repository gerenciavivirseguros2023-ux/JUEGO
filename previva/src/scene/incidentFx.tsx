// Efectos visuales de siniestros en el escenario: fuego con humo, polvo de derrumbe o agua.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { world } from '../game/world';

const N = 26;
export function IncidentFX() {
  const g = useRef<THREE.Group>(null!);
  const flames = useRef<THREE.Mesh[]>([]);
  const smoke = useRef<THREE.Mesh[]>([]);
  const light = useRef<THREE.PointLight>(null!);
  const seeds = useMemo(() => Array.from({ length: N }, (_, i) => ({ a: (i * 2.399) % (Math.PI * 2), r: 0.2 + ((i * 37) % 10) / 14, s: 0.5 + ((i * 13) % 10) / 12, o: i / N })), []);
  const fireMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  const smokeMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3d3d3d', transparent: true, opacity: 0.45, depthWrite: false }), []);
  const dustMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b9a789', transparent: true, opacity: 0.5, depthWrite: false }), []);
  useFrame((st) => {
    const inc = world.incident;
    g.current.visible = !!inc && inc.fx !== 'ninguno';
    if (!inc || inc.fx === 'ninguno') return;
    g.current.position.set(inc.x, world.groundY(inc.x, inc.z), inc.z);
    const t = st.clock.elapsedTime;
    const fire = inc.fx === 'fuego';
    flames.current.forEach((m, i) => {
      m.visible = fire;
      const k = (t * 1.6 + seeds[i].o) % 1;
      m.position.set(Math.cos(seeds[i].a) * seeds[i].r * (1 - k), k * 1.6, Math.sin(seeds[i].a) * seeds[i].r * (1 - k));
      const sc = (1 - k) * 0.55 * seeds[i].s;
      m.scale.set(sc, sc * 1.8, sc);
    });
    smoke.current.forEach((m, i) => {
      const k = (t * 0.35 + seeds[i].o) % 1;
      m.material = fire ? smokeMat : dustMat;
      m.position.set(Math.cos(seeds[i].a) * (0.3 + k * 1.6), 1 + k * (fire ? 4.5 : 2), Math.sin(seeds[i].a) * (0.3 + k * 1.6));
      const sc = 0.4 + k * (fire ? 1.6 : 1.2);
      m.scale.setScalar(sc);
    });
    smokeMat.opacity = 0.45; dustMat.opacity = 0.5;
    light.current.intensity = fire ? 18 + Math.sin(t * 23) * 5 + Math.sin(t * 7) * 3 : 0;
  });
  return (
    <group ref={g} visible={false} userData={{ noBatch: true }}>
      {seeds.map((_, i) => <mesh key={'f' + i} ref={(m) => { if (m) flames.current[i] = m; }} material={fireMat}><coneGeometry args={[0.5, 1, 7]} /></mesh>)}
      {seeds.slice(0, 14).map((_, i) => <mesh key={'s' + i} ref={(m) => { if (m) smoke.current[i] = m; }} material={smokeMat}><sphereGeometry args={[0.6, 8, 6]} /></mesh>)}
      <pointLight ref={light} position={[0, 1.2, 0]} color="#ff8a3d" distance={12} intensity={0} />
    </group>
  );
}
