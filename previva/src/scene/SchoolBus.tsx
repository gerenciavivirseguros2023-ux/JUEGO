import {CanvasTexture, CylinderGeometry, MeshStandardMaterial, SRGBColorSpace, TorusGeometry} from 'three';
import {Box,Label} from './kit';
import {M,MAT,rbox} from './furniture';

const backing=new CylinderGeometry(.48,.48,.12,24);
const tyre=new TorusGeometry(.407,.115,10,36);
const rim=new CylinderGeometry(.30,.30,.17,32);
const hub=new CylinderGeometry(.13,.13,.2,20);
const pin=new CylinderGeometry(.025,.025,.21,8);
const pi=Math.PI;

// Local X runs along the coach. All opaque parts share materials for static batching.
export function SchoolBus(){
 const gold=MAT.std('#ffb51b',.3,.24),rubber=MAT.std('#172029',.78),chrome=MAT.std('#c3ced6',.29,.75);
 const glass=M('school-coach-glazing',()=>{
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
  const g=canvas.getContext('2d')!;
  const sky=g.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,'#9bbccc');sky.addColorStop(.52,'#416075');sky.addColorStop(.55,'#243b4e');sky.addColorStop(1,'#15293a');
  g.fillStyle=sky;g.fillRect(0,0,256,256);
  g.fillStyle='#e3f8ff25';g.transform(1,0,-.46,1,0,0);
  g.fillRect(166,0,35,256);g.fillRect(214,0,10,256);
  const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;
  return new MeshStandardMaterial({map,roughness:.18,metalness:.19,emissive:'#193344',emissiveIntensity:.23});
 }),trim=MAT.std('#101e29',.38);
 return <group>
  <mesh geometry={rbox(8.88,1.21,2.42,.17)} material={gold} position={[0,1.19,0]} castShadow/>
  <mesh geometry={rbox(8.76,1.28,2.39,.22)} material={trim} position={[.02,2.23,0]} castShadow/>
  <mesh geometry={rbox(8.78,.3,2.43,.14)} material={gold} position={[.02,2.88,0]} castShadow/>
  <mesh geometry={rbox(8.48,.14,2.24,.065)} material={MAT.std('#eee9d8')} position={[0,3.02,0]}/>
  <Box p={[0,.58,0]} s={[8.25,.35,1.88]} c="#222222" m={rubber}/>
  {[-1,1].map(side=><group key={side} rotation={[0,side===1?0:pi,0]}>
    <Box p={[0,.74,1.209]} s={[8.6,.12,.035]} c="#222222" m={trim}/>
    <Box p={[0,1.56,1.21]} s={[8.56,.095,.04]} c="#222222" m={trim}/>
    {Array.from({length:8},(_,j)=>{
      const x=(j-3.5)*1.04;
      return <group key={j} position={[x,2.22,1.195]}>
       <mesh geometry={rbox(.95,1.0,.035,.017)} material={glass}/>
       <Box p={[0,.21,.024]} s={[.96,.032,.023]} c="#222222" m={trim}/>
       <Box p={[0,.406,.021]} s={[.89,.054,.009]} c="#6b94a9"/>
       <Box p={[-.455,0,.022]} s={[.015,.87,.009]} c="#222222" m={chrome}/>
       <Box p={[0,.63,0]} s={[.14,.055,.038]} c="#ff792d"/>
       <Box p={[0,-1.36,.02]} s={[.21,.058,.015]} c={j%2?'#ffffee':'#c93b21'}/>
      </group>
    })}
    <Label text="ESCOLAR" p={[0,1.21,1.226]} w={2.12} h={.49} bg="#ffb51b" fg="#141e2b"/>
    {[-2.71,2.71].map(x=><group key={x} position={[x,.53,1.174]}>
     <mesh position={[0,0,.01]} rotation={[pi/2,0,0]} geometry={backing} material={rubber}/>
     <mesh geometry={tyre} material={rubber} castShadow/>
     <mesh geometry={rim} material={chrome} rotation={[pi/2,0,0]}/>
     <mesh geometry={hub} material={trim} rotation={[pi/2,0,0]}/>
     {Array.from({length:8},(_,i)=><mesh key={i} geometry={pin} material={trim} position={[.21*Math.cos(i*pi/4),.21*Math.sin(i*pi/4),0]} rotation={[pi/2,0,0]}/>)}
    </group>)}
    <Box p={[-4*side,2.51,1.33]} s={[.09,.08,.4]} c="#222222" m={trim}/>
    <mesh geometry={rbox(.19,.43,.16,.06)} position={[-4*side,2.34,1.51]} material={trim}/>
    <Box p={[-3.9*side,2.34,1.51]} s={[.02,.34,.13]} c="#222222" m={chrome}/>
    <group position={[4.42,0,0]}>
     <Box p={[.007,.69,0]} s={[.17,.22,2.38]} c="#222222" m={trim}/>
     <Box p={[-.044,2.11,0]} s={[.04,.91,2.08]} c="#222222" m={glass}/>
     <Label text="ESCOLAR" p={[0,2.8,0]} r={[0,pi/2,0]} w={1.64} h={.25} bg="#ffcc46" fg="#131e22"/>
     <Label text="RUTA 07" p={[.103,.72,0]} r={[0,pi/2,0]} w={.57} h={.15} bg="#fffef6" fg="#102231"/>
     {[-1,1].map(z=><group key={z} position={[.02,1.08,z*.88]}>
       <Box s={[.04,.24,.4]} c="#222222" m={trim}/>
       <Box p={[.03,0,0]} s={[.03,.16,.3]} c={side===1?'#c92621':'#e4f8ff'}/>
       <Box p={[.03,.21,0]} s={[.03,.074,.3]} c="#ff7121"/>
     </group>)}
     {side===-1?<>{[0,1,2,3].map(i=><Box key={i} p={[.03,1+i*.09,0]} s={[.04,.056,1.2]} c="#222222" m={trim}/>)}
       {[-.53,.53].map(z=><Box key={z} p={[.028,1.83,z]} r={[.24,0,0]} s={[.027,.031,.85]} c="#222222" m={trim}/>)}</>:
       Array.from({length:12},(_,j)=><Box key={j} p={[.03,1.43,(j-5.5)*.171]} r={[.42,0,0]} s={[.03,.19,.155]} c={j%2?'#be2922':'#f8f7ef'}/>)}
    </group>
  </group>)}
  <Box p={[-3.67,1.58,-1.228]} s={[1,2.31,.052]} c="#222222" m={trim}/>
  {[-3.89,-3.45].map(x=><group key={x}>
   <Box p={[x,1.71,-1.263]} s={[.386,1.83,.016]} c="#222222" m={glass}/>
   <Box p={[x,1.57,-1.28]} s={[.4,.047,.023]} c="#222222" m={chrome}/>
  </group>)}
  <Box p={[-3.67,.49,-1.28]} s={[.95,.08,.096]} c="#222222" m={chrome}/>
 </group>
}
