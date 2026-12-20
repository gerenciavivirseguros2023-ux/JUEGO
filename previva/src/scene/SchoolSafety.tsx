import {Box,Cyl,Ball,Label} from './kit';
import {Prop} from './props';
import {useGame} from '../game/store';
import {effectiveControls} from '../game/scoring';
import type {InteriorLayout} from '../game/layout';
import type {SectorDef} from '../game/types';

const green='#087042',red='#be2328',white='#fffdfa',pi=Math.PI;

function Extinguisher(){
 return <>
  <Box p={[0,1.15,0]} s={[.5,1.03,.04]} c="#93242d"/>
  <Cyl p={[0,1.1,.17]} s={[.27,.61,.27]} c={red}/>
  <Ball p={[0,1.39,.17]} s={[.27,.18,.27]} c={red}/>
  <Cyl p={[0,.81,.17]} s={[.28,.065,.28]} c="#232527"/>
  <Box p={[0,1.51,.17]} s={[.3,.06,.06]} c="#17171b"/>
  <Box p={[-.17,1.25,.17]} s={[.042,.52,.04]} r={[0,0,-.21]} c="#222831"/>
  <Label text="EXTINTOR" p={[0,1.9,.05]} w={1.12} h={.33} bg={red} fg={white}/>
  <Label text="INSPECCIÓN" p={[0,1.15,.311]} w={.19} h={.17} bg={white} fg="#272622"/>
 </>
}

export function SchoolSafety({layout,sector}:{layout:InteriorLayout;sector:SectorDef}){
 const progress=useGame(s=>s.missions.colegio);
 const ok=(id:string)=>effectiveControls(sector.spots.find(s=>s.id===id)!,progress?.findings[id]);
 return <>
  {layout.rooms.filter(r=>r.def.side==='north').map(r=><group key={'win'+r.id} position={[r.x0+.16,1.68,r.cz-1.3]} rotation={[0,pi/2,0]}>
   <Box s={[4.85,1.55,.04]} c="#daedf3"/>
   {[-1.56,0,1.56].map(x=><group key={x}>
     <Box p={[x,0,.032]} s={[1.49,1.42,.025]} c="#89bbc9"/>
     <Box p={[x,.35,.05]} s={[1.5,.05,.03]} c="#eef7fa"/>
     <Box p={[x,-.71,.07]} s={[1.56,.075,.15]} c="#f9fdff"/>
   </group>)}
  </group>)}
  {/* The corridor leads west. The door signs face INTO the rooms. */}
  <Box p={[0,.013,0]} s={[34,.01,.12]} c={green} shadow={false}/>
  {[-15,-11,-7,-3,1,5,9,13,16].map(x=><group key={x} position={[x,.024,0]}>
   <Box s={[1.19,.012,.76]} c={green} shadow={false}/>
   {[-1,1].map(d=><Box key={d} p={[-.24,.014,.13*d]} r={[0,-d*.69,0]} s={[.45,.01,.095]} c={white} shadow={false}/>)}
   <Box p={[.04,.015,0]} s={[.75,.01,.09]} c={white} shadow={false}/>
  </group>)}
  {layout.rooms.map(r=>{
   const sign=r.def.side==='north'?-1:1;
   return <group key={r.id}>
    <Label text="SALIDA ↓" p={[r.cx,2.48,r.door[1]+sign*.205]} r={[0,sign<0?pi:0,0]} w={1.86} h={.41} bg={green} fg={white}/>
    <Box p={[r.cx,.011,sign*1.94]} s={[.095,.01,3.8]} c={green} shadow={false}/>
    <group position={[r.cx,.025,sign*3.28]} rotation={[0,sign===1?0:pi,0]}>
     {[-1,1].map(d=><Box key={d} p={[.13*d,0,0]} r={[0,-d*.92,0]} s={[.49,.01,.1]} c={green} shadow={false}/>)}
    </group>
    <Box p={[r.cx,2.68,r.door[1]]} s={[1.35,.06,.44]} c="#fff9de"/>
   </group>
  })}
  {[-14,-5,6,16].map(x=><group key={x}>
   <Label text="← SALIDA" p={[x,1.86,-1.84]} w={1.76} h={.47} bg={green} fg={white}/>
   <Label text="SALIDA →" p={[x,1.86,1.84]} r={[0,pi,0]} w={1.76} h={.47} bg={green} fg={white}/>
  </group>)}
  <group position={[-2.3,0,-2.21]} rotation={[0,pi,0]}><Extinguisher/></group>
  <group position={[-8.6,0,-1.82]}><Extinguisher/></group>
  <group position={[15.4,0,2.19]}>
   <Box p={[0,1.3,0]} s={[.38,.48,.12]} c={red}/>
   <Box p={[0,1.3,.07]} s={[.21,.15,.04]} c={white}/>
   <Ball p={[0,2.26,.035]} s={[.28,.25,.23]} c={red}/>
   <Label p={[0,1.86,.08]} w={1.3} h={.3} text="ALARMA" bg={red} fg={white}/>
  </group>
  <group position={[16.9,0,-2.26]} rotation={[0,pi,0]}>
   <Box p={[0,1.25,0]} s={[1,.8,.21]} c={white}/>
   <Box p={[0,1.25,.12]} s={[.46,.13,.025]} c={green}/>
   <Box p={[0,1.25,.12]} s={[.13,.46,.025]} c={green}/>
   <Label text="PRIMEROS AUXILIOS" p={[0,1.9,.12]} w={1.69} h={.32} bg={green} fg={white}/>
  </group>
  <group userData={{noBatch:true}}>
    {!ok('e7')&&<Prop def={{type:'boxes',x:-2.3,z:-3.04}}/>}
    <Label text={ok('e8')?'AVISO VERIFICADO':'FUERA DE SERVICIO'} p={[15.4,.79,2.28]} w={1.45} h={.27} bg={ok('e8')?green:red} fg={white}/>
    <Label text={ok('e9')?'DOTACIÓN REVISADA':'FALTA DOTACIÓN'} p={[16.9,.64,-2.4]} r={[0,pi,0]} w={1.37} h={.27} bg={ok('e9')?green:red} fg={white}/>
    {ok('e5')&&<Label text="SIMULACRO PROGRAMADO" p={[-10,1.45,5.56]} w={2.14} h={.56} bg={green} fg={white}/>}
  </group>
  <Label text="ZONA DE ASCENSO · ESPERA AQUÍ" p={[11,.023,6.5]} r={[-pi/2,0,pi]} w={5} h={.46} bg="#263640" fg="#ffdc66"/>
  <Box p={[11,.015,7.39]} s={[10,.01,.13]} c="#ffbf15" shadow={false}/>
  {Array.from({length:6},(_,i)=><Box key={i} p={[5.58,.014,4.9+i*.84]} s={[1.6,.012,.36]} c={white} shadow={false}/>)}
  <Label text="LABORATORIO · PROTECCIÓN OCULAR" p={[2,2.11,-11.82]} w={4.6} h={.46} bg="#1a5397" fg={white}/>
  <Label text="RUTA 07 · DOCUMENTOS PENDIENTES" p={[11,2.13,11.82]} r={[0,pi,0]} w={6} h={.52} bg="#25344a" fg={white}/>
 </>
}
