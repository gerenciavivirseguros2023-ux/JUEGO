// Kit original de Previva en metros. Regenerar con node tools/art.mjs.
import * as T from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { writeFile } from 'node:fs/promises';
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const scene = new T.Scene();
function part(name, geo, color, metalness, roughness) {
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({color, metalness, roughness}));
  m.name = name;
  scene.add(m);
}
const slats=[], frame=[];
function plank(list,x,y,z,w,h,d,tilt=0) {
  list.push(new RoundedBoxGeometry(w,h,d,1,0.009).rotateX(tilt).translate(x,y,z));
}
for(let i=0;i<5;i++) plank(slats,0,.45,.21-i*.105,1.94,.048,.092);
for(let i=0;i<4;i++) plank(slats,0,.556+i*.102,-.225-i*.018,1.94,.087,.044,-.17);
for(const x of [-.73,.73]){
  for(const z of [-.17,.17]) plank(frame,x,.215,z,.055,.43,.06);
  plank(frame,x,.4,0,.065,.06,.515);
  plank(frame,x,.65,-.279,.042,.505,.044,-.17);
  plank(frame,x,.538,.192,.036,.25,.035);
  plank(frame,x,.66,0,.057,.038,.49);
}
part('Teak',mergeGeometries(slats),'#aa6337',0,.51);
part('Frame',mergeGeometries(frame),'#35434a',.73,.31);
// Llanta de aleación. Eje local X, diámetro escalado por el radio del neumático.
const alloy=[new T.CylinderGeometry(.17,.17,.31,18).rotateZ(Math.PI/2).toNonIndexed()];
for(const sign of [-1,1]){
  alloy.push(new T.TorusGeometry(.596,.035,6,32).rotateY(Math.PI/2).translate(sign*.148,0,0).toNonIndexed());
  for(let j=0;j<10;j++){
    const a=j*Math.PI/5;
    alloy.push(new T.BoxGeometry(.027,.505,.063).rotateX(j%2?.12:-.12).translate(sign*.147,.349,0).rotateX(a).toNonIndexed());
  }
}
part('Alloy',mergeGeometries(alloy),'#bdc7cf',.84,.26);
// Superficie facial continua, con arco frontal, órbitas, mejillas y mentón.
const rings=[[0,.009,.046,.056],[.009,.033,.016,.079],[.024,.053,-.015,.09],
 [.046,.067,-.044,.098],[.068,.075,-.071,.1],[.09,.082,-.089,.102],
 [.105,.085,-.098,.101],[.116,.087,-.102,.101],[.127,.087,-.103,.102],
 [.14,.086,-.102,.103],[.16,.083,-.096,.095],[.18,.076,-.084,.082],
 [.20,.061,-.068,.064],[.218,.038,-.043,.04],[.226,.001,-.002,.002]];
const positions=[], indices=[];
for(let j=0;j<rings.length;j++){
  const [y,w,back,front]=rings[j];
  for(let i=0;i<40;i++){
    const theta=i*Math.PI/20, x=w*Math.sin(theta), c=Math.cos(theta);
    const hill=(u,v,s,t)=>Math.exp(-(((Math.abs(x)-u)/s)**2+((y-v)/t)**2));
    const dz=.007*hill(.045,.09,.021,.02)-.006*hill(.033,.116,.018,.01)+.004*hill(.032,.136,.025,.012);
    const z=(front+back)/2+(front-back)/2*(c>0?Math.pow(c,.68):c)+Math.max(c,0)*dz;
    positions.push(x,y,z);
    if(j){const a=(j-1)*40+i,b=(j-1)*40+(i+1)%40; indices.push(a,b,a+40,b,b+40,a+40);}
  }
}
const head=new T.BufferGeometry();
head.setAttribute('position',new T.Float32BufferAttribute(positions,3));
head.setIndex(indices);head.computeVertexNormals();
part('Face',head,'#ffffff',0,.58);
await writeFile('public/models/previva-detail.glb',new Uint8Array(await new GLTFExporter().parseAsync(scene,{binary:true})));
