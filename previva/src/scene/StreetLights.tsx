import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Placement } from './cityKit';
import { useNight } from './environment';

// Dos lotes para toda la avenida. Las luces no agregan pases de sombras.
function Lamps({ items, height, ground, arm }: LampProps) {
  const bulbs = useRef<THREE.InstancedMesh>(null!);
  const pools = useRef<THREE.InstancedMesh>(null!);
  const map = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d')!;
    const gradient = ctx.createRadialGradient(64,64,0,64,64,64);
    gradient.addColorStop(0,'#ffdf98');
    gradient.addColorStop(.54,'#ffca7260');
    gradient.addColorStop(1,'#ffc88300');
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,128,128);
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    items.forEach(({x,z,rot=0},i) => {
      const dx = -arm*Math.cos(rot), dz = arm*Math.sin(rot);
      bulbs.current.setMatrixAt(i,m.makeRotationY(rot).setPosition(x+dx,height,z+dz));
      pools.current.setMatrixAt(i,m.makeRotationX(-Math.PI/2).setPosition(x+dx,ground,z+dz));
    });
    for (const group of [bulbs.current,pools.current]) {
      group.instanceMatrix.needsUpdate = true;
      group.computeBoundingSphere();
    }
    return () => map.dispose();
  }, [items, height, ground, arm, map]);
  return <group userData={{noBatch:true}}>
    <instancedMesh ref={bulbs} args={[undefined,undefined,items.length]}>
      <boxGeometry args={[.58,.075,.24]} />
      <meshBasicMaterial color={[3.2,2.3,1.4]} />
    </instancedMesh>
    <instancedMesh ref={pools} args={[undefined,undefined,items.length]}>
      <planeGeometry args={[8,8]} />
      <meshBasicMaterial map={map} transparent opacity={0.18} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
    </instancedMesh>
  </group>;
}
type LampProps = {items: Placement[]; height:number; ground:number; arm:number};
export function StreetLights(props: LampProps) {
  const night = useNight();
  return night ? <Lamps {...props} /> : null;
}
