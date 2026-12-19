import { memo, useLayoutEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, HueSaturation, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing';
import { type EffectComposer as Composer, SMAAPreset, ToneMappingMode } from 'postprocessing';
import { HalfFloatType } from 'three';

// Sin HDR renderizable se conserva la salida ACES directa de GameCanvas.
export function PostFX({ hq }: { hq: boolean }) {
  const hdr = useThree(s => s.gl.extensions.has('EXT_color_buffer_float'));
  return hdr ? <Pipeline hq={hq} /> : null;
}

const Pipeline = memo(function Pipeline({ hq }: { hq: boolean }) {
  const composer = useRef<Composer>(null);
  return (
    <EffectComposer ref={composer} multisampling={0} frameBufferType={HalfFloatType}>
      <SyncResolution composer={composer} />
      {hq ? <N8AO halfRes depthAwareUpsampling aoRadius={0.65} distanceFalloff={0.7}
        intensity={1.2} aoSamples={8} denoiseSamples={4} denoiseRadius={6} /> : <></>}
      <Bloom mipmapBlur levels={hq ? 5 : 3} luminanceThreshold={1.35}
        luminanceSmoothing={0.28} intensity={hq ? 0.19 : 0.12} />
      <HueSaturation saturation={-0.035} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA preset={hq ? SMAAPreset.HIGH : SMAAPreset.LOW} />
    </EffectComposer>
  );
});

// El compositor 2.x observa el tamaño CSS. Un cambio de DPR no lo modifica.
function SyncResolution({ composer }: { composer: React.RefObject<Composer> }) {
  const dpr = useThree(s => s.viewport.dpr);
  const size = useThree(s => s.size);
  useLayoutEffect(() => {
    composer.current?.setSize(size.width, size.height);
  }, [composer, dpr, size]);
  return null;
}
