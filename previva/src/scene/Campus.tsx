import { Canvas } from '@react-three/fiber';
import { useGame } from '../game/store';
import { Box, Label } from './kit';
import { Marker, useInteractable } from './common';
import { Prop } from './props';
import { Human } from './Human';
import type { Lesson } from '../game/campus';

const sites = { city: [-8, 13], capital: [-9, 9], barranquilla: [-81, 54] };
export function Campus({ scene }: { scene: keyof typeof sites }) {
  const [origin, z] = sites[scene],
    x = origin + (scene === 'city' ? -5 : 5);
  useInteractable(
    {
      id: 'universidad',
      x,
      z: z + 1,
      r: 2.6,
      kind: 'station',
      mapColor: '#5655c9',
      label: 'Universidad de Prevención',
      action: () => useGame.getState().openPanel('academia'),
    },
    [x, z],
  );
  return (
    <>
      <group position={[x, 0, z]}>
        <Box p={[0, 0.08, 0]} s={[4.9, 0.16, 2.8]} c="#39567b" />
        <Box p={[0, 1.64, -1.2]} s={[4.8, 3.2, 0.14]} c="#243e55" />
        <Box p={[0, 3.3, 0]} s={[5, 0.18, 3]} c="#f8efd9" />
        {[-2.25, 2.25].map((i) => (
          <Box key={i} p={[i, 1.6, 1]} s={[0.18, 3.2, 0.18]} c="#d59756" />
        ))}
        <Label
          text="UNIVERSIDAD DE PREVENCIÓN"
          p={[0, 2.92, 1.45]}
          w={4.94}
          h={0.58}
          bg="#343287"
          fg="#ffffff"
          both
        />
        <Label text="VIVIR SEGUROS" p={[0, 1.65, -1.08]} w={3.3} h={0.57} bg="#253e55" fg="#f8ca64" />
        <Prop def={{ type: 'bookshelf', x: -1.65, z: -0.65, scale: 0.65 }} />
        <Prop def={{ type: 'desk', x: 0, z: 0, scale: 0.9 }} />
        <Prop def={{ type: 'plant', x: 1.6, z: 0 }} />
      </group>
      <Marker x={x} z={z} y={3.9} range={32} symbol="U" color="#423b99" />
    </>
  );
}
const student = { shirt: '#137868', vest: false, hairStyle: 'recogido', body: 'f', outfit: 'casual' } as const;
export function Diorama({ lesson, ok, failed }: { lesson: Lesson; ok: boolean; failed: boolean }) {
  const compact = ['bus', 'stage', 'pool', 'forklift', 'trench', 'stairs', 'schoolFence', 'crowdBarrier'].includes(
    lesson.prop,
  );
  return (
    <div className="lab-stage" role="img" aria-label={lesson.title}>
      <Canvas
        dpr={[1, 1.25]}
        camera={{ position: [3.3, 3.3, 6], fov: 34 }}
        onCreated={({ camera }) => camera.lookAt(0, 0.95, 0)}
      >
        <hemisphereLight intensity={2.2} color="#fffaf1" groundColor="#d5e4eb" />
        <directionalLight position={[4, 7, 2]} intensity={2.1} />
        <Box p={[0, -0.12, 0]} s={[4.8, 0.22, 3.2]} c={failed ? '#fcae8c' : ok ? '#72d7a5' : '#d2c4aa'} />
        <Box p={[0, 1.25, -1.55]} s={[4.8, 2.5, 0.08]} c="#b4d5da" />
        <Box p={[-2.36, 0.85, 0]} s={[0.08, 1.7, 3.2]} c="#9bbfc5" />
        <group position={[-0.42, 0, -0.15]}>
          <Prop
            def={{
              type: lesson.prop,
              x: 0,
              z: 0,
              scale: lesson.prop === 'bus' ? 0.31 : compact ? 0.48 : lesson.prop === 'scaffold' ? 0.65 : 0.9,
            }}
          />
          {lesson.prop === 'computer' && <Prop def={{ type: 'desk', x: 0, z: 0, scale: 0.9 }} />}
        </group>
        <group position={[1.46, 0, 0.58]} rotation={[0, -0.7, 0]}>
          <Human look={student} />
        </group>
        {ok && <Prop def={{ type: 'cone', x: -1.5, z: 1.1 }} />}
        <Label
          text={failed ? 'DETENER' : ok ? 'CONTROL' : 'INSPECCIÓN'}
          p={[1.36, 1.95, -1.45]}
          w={1.7}
          h={0.4}
          bg={failed ? '#963820' : ok ? '#176849' : '#263b59'}
          fg="#ffffff"
        />
      </Canvas>
    </div>
  );
}
