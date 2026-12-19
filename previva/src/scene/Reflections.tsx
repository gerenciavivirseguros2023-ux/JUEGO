import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { useGame } from '../game/store';
import { BAQ } from '../game/content/barranquilla';

let capturing = false;
function LocalReflection({ road }: { road: boolean }) {
  const plane = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(road ? 2.9 : BAQ.mall.w-8, road ? 5.8 : 12);
    const mirror = new Reflector(geometry, {textureWidth: 256, textureHeight: 256, clipBias: 0.003, multisample: 0});
    const mat = mirror.material as THREE.ShaderMaterial;
    mat.transparent = true;
    mat.depthWrite = false;
    mat.uniforms.strength = { value: 0 };
    mat.vertexShader = 'varying vec2 localUv;\n' + mat.vertexShader.replace('vUv = textureMatrix', 'localUv = uv; vUv = textureMatrix');
    mat.fragmentShader = 'varying vec2 localUv; uniform float strength;\n' + mat.fragmentShader.replace(
      'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',
      road ? `vec2 q=localUv*2.-1.;
        float r=length(q)+.1*sin(12.*q.x+q.y*4.)+.045*sin(q.y*29.+q.x*7.)+.025*sin(q.x*41.);
        gl_FragColor=vec4(base.rgb*vec3(.61,.69,.73),strength*(1.-smoothstep(.45,.94,r)));`
      : 'gl_FragColor=vec4(base.rgb*vec3(.71,.85,.94),strength);');
    const capture = mirror.onBeforeRender.bind(mirror);
    let last = -Infinity;
    mirror.onBeforeRender = (...args) => {
      const now = performance.now();
      if (capturing || now-last < 125 || args[1].overrideMaterial) return;
      capturing = true;
      try { capture(...args); last = now; } finally { capturing = false; }
    };
    mirror.raycast = () => {};
    if (road) {
      mirror.rotation.x = -Math.PI/2;
      mirror.position.set(-69.7,0.038,60);
    } else mirror.position.set(BAQ.mall.x,7.5,BAQ.mall.z+BAQ.mall.d/2+0.11);
    return mirror;
  }, [road]);
  useEffect(() => () => { plane.geometry.dispose(); plane.dispose(); }, [plane]);
  useFrame(({camera}) => {
    const distance = camera.position.distanceTo(plane.position);
    const range = road ? 26 : 40;
    const rain = useGame.getState().baqRain > performance.now();
    const alpha = (road ? (rain ? 0.27 : 0.09) : 0.27) * (1-THREE.MathUtils.smoothstep(distance,range*.65,range));
    plane.visible = alpha > 0 && (road || camera.position.z > plane.position.z);
    (plane.material as THREE.ShaderMaterial).uniforms.strength.value = alpha;
  });
  return <primitive object={plane} />;
}

export function Reflections() {
  const enabled = useGame(s => s.settings.quality === 'alta');
  return enabled ? <><LocalReflection road /><LocalReflection road={false} /></> : null;
}
