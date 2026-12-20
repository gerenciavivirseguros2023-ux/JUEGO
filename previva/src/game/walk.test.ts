import {it,expect} from 'vitest';
import {walkPath} from './walk';
import {buildLayout,toWorld,segToBox} from './layout';
import school from './content/sectors/colegio';

it('permite visitar las diez estaciones del colegio y regresar a la rectora',()=>{
 const layout=buildLayout(school);
 const bounds={x0:-18,x1:18,z0:-12,z1:12};
 const obstacles=layout.walls.map(w=>segToBox(w,.3));
 const bus=school.spots.find(s=>s.id==='e4')!;
 const [bx,bz]=toWorld(layout,bus.room,bus.x+bus.props[0].x,bus.z+bus.props[0].z);
 obstacles.push({x0:bx-4.5,x1:bx+4.5,z0:bz-1.3,z1:bz+1.3});
 expect(bz+1.3).toBeLessThan(12);
 expect(school.spots).toHaveLength(10);
 let start={x:-15,z:0};
 const manager=school.npcs.find(n=>n.manager)!;
 for(const spot of [manager,...school.spots,manager]){
   const [x,z]=toWorld(layout,spot.room!,spot.x,spot.z);
   const path=walkPath(start,{x,z,r:2.02},bounds,obstacles);
   expect(path.length,spot.id).toBeGreaterThan(0);
   const last=path[path.length-1];
   expect(Math.hypot(last[0]-x,last[1]-z)).toBeLessThan(1.4);
   start={x:last[0],z:last[1]};
 }
});
it('no cruza un muro continuo ni trata de recorrer ciudades enteras en la cuadrícula',()=>{
 const start={x:2,z:3},goal={x:8,z:3,r:2};
 expect(walkPath(start,goal,{x0:0,x1:10,z0:0,z1:10},[{x0:5,x1:5.3,z0:0,z1:10}])).toEqual([]);
 expect(walkPath(start,goal,{x0:0,x1:500,z0:0,z1:500},[])).toEqual([]);
});
