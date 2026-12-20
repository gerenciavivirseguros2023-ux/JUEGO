import {useState} from 'react';
import {useGame} from '../game/store';
import {world,interactNearest,nearestInteractable} from '../game/world';
import {walkPath} from '../game/walk';
import type {SectorDef} from '../game/types';

export function TouchGuide({sector}:{sector:SectorDef|null}){
 const [help,show]=useState(false);
 const state=useGame();
 const {nearby,panel,dialog,loading,missions}=state;
 if(panel||dialog||loading.active||world.drive.inCar)return null;
 const m=sector&&missions[sector.id];
 const manager=sector?.npcs.find(n=>n.manager);
 const here=sector?.spots.find(s=>'spot-'+s.id===nearby?.id&&!m?.findings[s.id]);
 const next=here&&m?.status==='briefed'?here:m?.status==='briefed'?sector?.spots.find(s=>!m.findings[s.id]):null;
 const room=sector?.rooms.find(r=>r.id===(next?.room??manager?.room));
 const done=m?.status==='completed';
 const target=next?'spot-'+next.id:manager?'npc-'+manager.id:'';
 const count=sector&&m?.status==='briefed'?Object.keys(m.findings).filter(k=>sector.spots.some(s=>s.id===k)).length:0;
 const hint=next?'Inspecciona · '+room?.name:manager?(done?'Ver resultado · '+manager.role:m?.status==='briefed'?'Entrega el informe · '+manager.role:'Busca a '+manager.name.split(' ').slice(-2).join(' ')+(room?' · '+room.name:'')):'Abre el mapa y elige un destino';
 function guide(){
   if(!target){state.openPanel('map');return}
   if(nearestInteractable()?.id===target){interactNearest();return}
   const dest=world.interactables.get(target);
   const route=dest&&walkPath(world.player,{...dest,r:Math.min(dest.r,2.02)},world.bounds,world.colliders);
   if(route?.length){world.route=route;world.walkTarget=dest??null;show(false)}
   else state.openPanel('map');
 }
 return <div className="touch-guide">
  <div className="guide-line">
   <button className="guide-step" onClick={guide}>
    <strong>{target?(nearby?.id===target?'Toca para interactuar':'Ir al objetivo'):'Mapa'} {m?.status==='briefed'&&sector&&' · '+count+'/'+sector.spots.length}</strong>
    <span>{hint}</span>
   </button>
   <button className="guide-help" aria-expanded={help} aria-label="Cómo jugar" onClick={()=>show(!help)}>{help?'×':'?'}</button>
  </div>
  {help&&<section><b>{sector?.missionName??'Cómo desplazarte'}</b>
   <p>Arrastra el círculo izquierdo para andar. Desliza sobre el escenario para mirar. Toca Correr para cambiar de velocidad. La línea amarilla del minimapa muestra tu recorrido.</p>
   <p>{sector?'Toca Ir al objetivo para caminar. Mueve el círculo para detener la ruta. Busca ★ para hablar y ? para inspeccionar.':'Abre Misiones para elegir una visita. Toca el minimapa para consultar el plano.'}</p>
   {sector?.id==='colegio'&&<p>Las flechas verdes indican la evacuación del colegio. El botón de objetivo guía la inspección.</p>}
   <button className="btn" onClick={()=>state.openPanel('missions')}>Misiones</button>
  </section>}
 </div>
}
