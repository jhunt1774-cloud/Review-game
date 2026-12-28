'use strict';
// Test-side navigator only. Read the existing world geometry, then issue
// ordinary pointer presses on visible terrain. No state changes or game
// commands are available to this helper. The player never receives a route.
function pick(request){
 const $=id=>document.getElementById(id),s=HearthvaleActions.current?.()||ForestFastPlay.state,c=s.campaign;
 if(s.phase!=='world'||$('game').dataset.scene!=='world'||document.querySelector('dialog[open]:not(#studio-trails)'))return {done:true};
 const road=$('studio-trails')?.open,el=road?$('studio-trails').querySelector('canvas'):$('forest-map');
 const box=el.getBoundingClientRect(),r=c.forestQuest?.road;
 let id=request,goal,from,route,screen,point,area;
 const seek=(x,y)=>({x,y});
 const node=id=>FOREST_NODES.find(n=>n.id===id);
 const dist=(a,b)=>Math.hypot((a.x-b.x)*1.5,a.y-b.y);
 const aimable=a=>{
  if(!a||!isFinite(a.x+a.y)||a.x<4||a.x>innerWidth-4||a.y<4||a.y>innerHeight-4)return false;
  const hit=document.elementFromPoint(a.x,a.y);
  return hit===el||el.contains(hit)
 };
 if(road){
  if($('studio-trails').querySelector('section:not([hidden])'))return {done:true};
  area=r.area;const map=StudioTrails[area],vault=area==='dungeon'&&!r.charm;
  if(!id)id=vault?(TwinVault.won(s)?'box':'keeper'):map.encounters.find(k=>!r.done.includes(area+':'+k))||'exit';
  const w=Object.assign(Object.create(ForestWorld),{init(){},cells:NavigationFloors.get('studio-'+area).slice(),chapter:0});
  if(area==='dungeon')TwinVault.init(w);
  from=seek(r.x,r.y);
  goal=id==='yard'?seek(22.5,33.25):id==='keeper'?TwinVault.approach:id==='box'?TwinVault.chest:seek(...map.points[id]);
  const vw=Math.min(area==='interior'?1190:1040,1200*el.width/el.height),vh=vw*el.height/el.width;
  const ox=Math.max(0,Math.min(1800-vw,from.x*18-vw/2)),oy=Math.max(0,Math.min(1200-vh,from.y*12-vh/2));
  screen=(p,dx=0,dy=0)=>seek(box.x+(p.x*18+dx-ox)*box.width/vw,box.y+(p.y*12+dy-oy)*box.height/vh);
  const offsets={village:[[-33,-25],[-40,-20]],mountain:[[25,-25],[-32,-22]],dungeon:[[-34,-25],[34,-25]],ruins:[[-35,-30],[-21,-13]],interior:[[-59,-20],[59,-32]]};
  const d=offsets[area][map.encounters.indexOf(id)];
  point=d?screen(goal,...d):id==='yard'?screen(goal,-57,-52):id==='keeper'?screen(TwinVault.foe,0,-50):id==='box'?screen(goal,0,-26):screen(goal,0,-3);
  route=()=>w.route(from,goal,false)
 }else{
  area=c.dungeon?.id||c.viewChapter;
  const t=c.heartJourney?JourneyGuide.target(c):null;
  const branch=window.GuildRoads?.place(c);
  if(!id)id=c.heartJourney?t?.id:window.RavenValley?
   ['valley-timber-yard','valley-mill-sluice','valley-quarry-glass','valley-ridge-beacon'].find(k=>!c.completed.includes(k))||'ridge-trail':
   !ForestAdventure.gorgeClear(c)?ForestAdventure.next(c):!r?.completed?'mill-crossing':!c.completed.includes('m3')?'m3':!r.fragment?'guardian-chest':'wildwood-trail';
  goal=branch&&id===branch.id?branch:t&&id===t.id?t:node(id)||{
   'mill-crossing':MillRoad.landing,'wildwood-trail':seek(1502/15.36,397/10.24),'ridge-trail':seek(84.5,14.5),'guardian-chest':node('m3')
  }[id];
  from=c.explorePosition||node(c.location)||MapRoutes.graphs[c.viewChapter].points.get('entry');
  if(!goal||!from)throw Error('Missing test location '+id+' in '+area);
  const terrain=window.WildwoodBoard,raised=terrain?.raised?.();
  screen=p=>seek(box.left+p.x*box.width/100,box.top+(raised?terrain.projectY(p.x,p.y):p.y)*box.height/100);
  const size={width:box.width,height:box.height};
  // Look for a real hit on the painted actor or door, not a removed caption.
  const check=(dx,dy)=>{
   const q=seek(goal.x+dx*100/box.width,goal.y+dy*100/box.height),a=screen(q);
   if(aimable(a)&&window.WorldDoors?.hover(q,{size})?.id===id)point=a
  };
  for(const dy of [-26,-10,0,-46,-66,12,-88])for(const dx of [0,-22,22,42,-42,63,-63,85,-85,-112,112,-136,136])if(!point)check(dx,dy);
  if(!point&&aimable(screen(goal))){
   const actor=window.WorldDoors?.hover(goal,{size});
   if(!actor||actor.id===id)point=screen(goal)
  }
  route=()=>MouseNavigation.route(c.viewChapter,from,goal,!RegionGates.open(c.viewChapter,c.completed))
 }
 const meta={area,id,x0:from.x,y0:from.y};
 if(aimable(point))return {...meta,...point,final:true};
 // Continue in short segments as the camera pans. Choose a point shy of the
 // edge of the viewport, avoiding panels, controls and covered scenery.
 let a=from,last=null;
 for(const b of route()||[]){
  const length=Math.ceil(dist(a,b));
  for(let j=1;j<=length;j++){
   const mid=seek(a.x+(b.x-a.x)*j/length,a.y+(b.y-a.y)*j/length),q=screen(mid);
   if(q.x>22&&q.x<innerWidth-22&&q.y>68&&q.y<innerHeight-18&&dist(mid,from)>1&&aimable(q)){
    // Intermediate clicks are footsteps. Avoid starting an optional visit
    // when a lantern or other painted hit box sits along the main road.
    const hit=!road&&window.WorldDoors?.hover(mid,{size:{width:box.width,height:box.height}});
    if(!hit)last=q
   }
  }
  a=b
 }
 if(!last)throw Error('No visible route '+JSON.stringify({meta,goal:[goal.x,goal.y],point}));
 return {...meta,...last}
}
async function explore(p,id,one=false){
 let prev;
 for(let i=0;i<12;i++){
  await p.waitForFunction(()=>!JourneyGuide.traveling&&document.getElementById('game').dataset.scene==='world'&&
   document.querySelector('#trail-walk[data-moving="false"]')?.getClientRects().length,null,{timeout:23000});
  const a=await p.evaluate(pick,id);
  if(a.done||prev&&(a.area!==prev.area||a.id!==prev.id))return;
  if(prev&&Math.hypot(a.x0-prev.x0,a.y0-prev.y0)<.02)throw Error('No movement '+JSON.stringify(a));
  if(process.env.SHOW_STEPS)console.log('Click',a.area,a.id,a.x.toFixed(1),a.y.toFixed(1),a.final?'art':'path');
  await p.mouse.click(a.x,a.y);
  if(one)return;
  if(a.final){
   // Movement can end before the next scene is interactive.
   await p.waitForTimeout(200);return
  }
  prev=a;
  await p.waitForTimeout(245);
  await p.waitForFunction(()=>!document.querySelector('#trail-walk[data-moving="true"]')?.getClientRects().length,null,{timeout:26000});
  if(!await p.isVisible('#trail-walk'))return;
  await p.waitForTimeout(180)
 }
 throw Error('Too many moves to '+id)
}
explore.classic=async(e,send,wait,id)=>{
 for(let i=0;i<12;i++){
  const point=await e('('+pick.toString()+')('+JSON.stringify(id)+')');
  if(point.done)return;
  for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,x:point.x,y:point.y,button:'left',clickCount:1});
  if(point.final)return;
  await wait('MouseNavigation.path.length===0',22000);
  await new Promise(r=>setTimeout(r,150))
 }
 throw Error('Too many steps to '+id)
};
explore.pick=pick;
module.exports=explore;
