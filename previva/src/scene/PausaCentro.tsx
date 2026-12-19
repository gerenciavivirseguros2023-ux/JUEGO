import { useGame } from '../game/store'
import { centros, insignia } from '../game/pausas'
import { Marker, useInteractable } from './common'
import { Box, Label } from './kit'

export function PausaCentro({ scene }: {scene: keyof typeof centros}) {
  const [x,z] = centros[scene]
  const done = useGame(s => s.badges.includes(insignia))
  useInteractable({ id:'centro-pausas', x, z:z+1, r:2.8, kind:'station', mapColor:'#008573',
    label:'Centro de pausas activas', action:()=>useGame.getState().openPanel('pausas') },[x,z])
  return <>
    <group position={[x,0,z]}>
      <Box p={[0,0.065,0]} s={[4.6,0.15,2.7]} c="#168476"/>
      <Box p={[0,2.97,0]} s={[4.7,0.18,2.8]} c="#093e42"/>
      {[-2,2].map(i=><Box key={i} p={[i,1.5,-0.95]} s={[0.16,3,0.16]} c="#dea76d"/>)}
      <Label text="PAUSAS ACTIVAS" p={[0,2.65,1.36]} w={4.6} h={0.56} bg="#083d43" fg="#adffbe" both/>
      <Label text="VIVIR SEGUROS" p={[0,1.78,-0.97]} w={3.8} h={0.55} bg="#ffffff" fg="#086856" both/>
      {[-1,1].map(i=><Box key={i} p={[i,0.15,0.12]} s={[0.92,0.024,1.8]} c={i<0?'#aaf5ca':'#ffbe7e'}/>)}
    </group>
    <Marker x={x} z={z} y={3.65} range={27} symbol={done?'✓':'!'} color="#008573"/>
  </>
}
