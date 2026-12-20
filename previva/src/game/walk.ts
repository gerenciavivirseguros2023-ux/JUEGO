import type { Rect } from './layout';

type Point = {x:number; z:number};
// Only computed on demand. Use the same walls and furniture as Player.
// Stop within interaction distance instead of walking into the inspected object.
export function walkPath(start:Point, goal: Point & {r:number}, bounds:Rect, obstacles:Rect[]): [number,number][] {
  const step = .45;
  const width = Math.ceil((bounds.x1-bounds.x0)/step);
  const height = Math.ceil((bounds.z1-bounds.z0)/step);
  if (width*height>100000 || width<=0 || height<=0) return [];
  const pos = (i:number):[number,number] => [bounds.x0+step*(.5+i%width),bounds.z0+step*(.5+Math.floor(i/width))];
  const prev = new Int32Array(width*height).fill(-1);
  const queue:number[]=[];
  let first=-1, nearest=1.1;
  for(let i=0;i<prev.length;i++){
    const [x,z]=pos(i);
    if(x<bounds.x0+.38||x>bounds.x1-.38||z<bounds.z0+.38||z>bounds.z1-.38||
      obstacles.some(b=>x>b.x0-.47&&x<b.x1+.47&&z>b.z0-.47&&z<b.z1+.47)){
      prev[i]=-2;continue;
    }
    const d=Math.hypot(x-start.x,z-start.z);
    if(d<nearest){nearest=d;first=i}
  }
  if(first<0)return [];
  queue.push(first);prev[first]=first;
  for(let k=0;k<queue.length;k++){
    let i=queue[k];
    const [x,z]=pos(i);
    if(Math.hypot(x-goal.x,z-goal.z)<goal.r-.66){
      const path:[number,number][]=[pos(i)];
      while(i!==first){
        const p=prev[i];
        if(p!==first && i-p!==p-prev[p])path.push(pos(p));
        i=p;
      }
      if(path.length>1)path.push(pos(first));
      return path.reverse();
    }
    for(const j of [i-width,i+width,i-1,i+1]){
      if(prev[j]!==-1||Math.abs(j%width-i%width)>1)continue;
      prev[j]=i;queue.push(j);
    }
  }
  return [];
}
