/* Painted maps and traversal share the same ground. No new routes across scenery. */
(() => {
 'use strict';
 const W=ForestWorld,$=id=>document.getElementById(id),metric=(a,b)=>Math.hypot((a.x-b.x)*1.5,a.y-b.y);
 const M=window.MapTraversal={mode:'clear',cache:null,
  lighting(){const key=$('world').dataset.forestQuest+':'+$('world').dataset.forestRestored;if(this.light?.key!==key)this.light={key,filter:getComputedStyle(ForestRenderer.terrain).filter};return this.light.filter;},
  set(mode){this.mode=mode==='painted'?'painted':'clear';try{localStorage.setItem('asterfall-ground-view',this.mode);}catch{}this.cache=null;ForestRenderer._openLayout=null;},
  overlay(){
   const l=OpenPaintedMaps.layout,c=DungeonRules.campaign,closed=!RegionGates.open(l.chapter,c.completed),key=l.key+':'+closed;
   if(this.cache?.key===key&&this.cache.floor===W.cells)return this.cache.canvas;
   const reachable=OpenPaintedMaps.reachable(closed),open=OpenPaintedMaps.reachable(false),canvas=document.createElement('canvas');canvas.width=300;canvas.height=200;const context=canvas.getContext('2d'),image=context.createImageData(300,200),pass=i=>i>=0&&i<60000&&[1,3].includes(W.cells[i])&&open[i];
   for(let i=0;i<60000;i++){
    const at=i*4,x=i%300,y=Math.floor(i/300),ground=pass(i),edge=ground&&(x===0||x===299||y===0||y===199||!pass(i-1)||!pass(i+1)||!pass(i-300)||!pass(i+300));
    const color=ground?(reachable[i]?edge?[235,211,151,135]:[229,213,165,12]:edge?[231,157,105,150]:[77,39,29,43]):[5,18,19,36];
    image.data.set(color,at);
   }
   context.putImageData(image,0,0);this.cache={key,floor:W.cells,canvas};return canvas;
  },
  click(chapter,start,goal,closed,route){
   MouseNavigation.lastResult=null;
   if(W.walkable(goal)){
    const path=route(chapter,start,goal,closed);MouseNavigation.lastResult={snapped:false,reason:path?'':'No connected route here. Use the marked crossing; sealed passages open through the story.'};return path;
   }
   // Small targeting forgiveness only. A distant cliff, roof or water click stays blocked.
   const reachable=OpenPaintedMaps.reachable(closed),cell=W.cell(goal);let best=null;
   for(let y=Math.max(1,cell.y-4);y<=Math.min(198,cell.y+4);y++)for(let x=Math.max(1,cell.x-4);x<=Math.min(298,cell.x+4);x++){
    if(!reachable[y*300+x])continue;const p=W.point(x,y),d=metric(goal,p);if(d<=1.6&&(!best||d<best.d))best={...p,d};
   }
   const path=best?route(chapter,start,best,closed):null;MouseNavigation.lastResult={snapped:!!path,reason:path?'':'The party can’t cross there. Choose open ground or another path.'};return path;
  }
 };
 try{M.mode=localStorage.getItem('asterfall-ground-view')==='painted'?'painted':'clear';}catch{}
 const label=document.createElement('label');label.textContent='Map ground';const select=document.createElement('select');select.id='map-ground-view';select.innerHTML='<option value="clear">Clear paths · show ground edges</option><option value="painted">Original painting</option>';select.value=M.mode;select.onchange=()=>M.set(select.value);label.append(select);$('movement-mode').after(label);
 const attach=ForestAdventure.attach;ForestAdventure.attach=function(...args){const result=attach.apply(this,args),board=$('forest-trail-board'),button=document.createElement('button');button.id='forest-panel-toggle';button.type='button';button.textContent='Hide route panel';button.setAttribute('aria-expanded','true');button.onclick=()=>{const compact=board.dataset.compact!=='true';board.dataset.compact=String(compact);button.textContent=compact?'Show route & preparations':'Hide route panel';button.setAttribute('aria-expanded',String(!compact));};board.prepend(button);return result;};

 // Discard unreachable specks, not legitimate paths or the separately sealed final area.
 const build=OpenPaintedMaps.build;let cleaning=false;
 OpenPaintedMaps.build=function(){build.call(this);const l=this.layout;if(cleaning||!l?.ready||l.traversalClean)return;cleaning=true;
  try{const open=this.reachable(false);let removed=0;for(let i=0;i<60000;i++)if([1,3].includes(W.cells[i])&&!open[i]){W.cells[i]=0;removed++;}l.traversalClean=true;l.removedSpecks=removed;if(removed)l.reach=null;
   for(const branch of DestinationRoutes.regions.find(r=>r.id===l.id)?.branches||[]){const n=FOREST_NODES.find(n=>n.id===branch.id);if(!n)continue;branch.gate=[n.x,n.y];const path=W.route(l.entry,n,true);if(path){branch.points=path.slice(-16).map(p=>[p.x,p.y]);branch.join=branch.points[0];}const feature=IntegratedMapArt.maps[l.id]?.features.find(f=>f.id===branch.id);if(feature)Object.assign(feature,{x:n.x,y:n.y});}
  }finally{cleaning=false;}
 };
 const paint=OpenPaintedMaps.paint;OpenPaintedMaps.paint=function(c,w,h){paint.call(this,c,w,h);if(M.mode==='clear')c.drawImage(M.overlay(),0,0,w,h);};
 const upgrade=OpenPaintedMaps.upgrade;OpenPaintedMaps.upgrade=function(){const c=DungeonRules.campaign,key=M.mode+':'+(c?RegionGates.open(c.viewChapter,c.completed):false);if(this.groundViewKey!==key){this.groundViewKey=key;ForestRenderer._openLayout=null;}return upgrade.call(this);};

 // Cardinal input can follow an angled tread instead of snagging on its raster edge.
 // Each candidate still passes the original continuous, gate-aware collision check.
 const move=W.move;
 W.move=function(p,dx,dy,seconds,barriers=[]){
  const result=move.call(this,p,dx,dy,seconds,barriers),length=Math.hypot(dx,dy);if(!length||!OpenPaintedMaps.enabled()||!this.walkable(p))return result;
  const budget=ExploreRules.speed*Math.min(.08,Math.max(0,seconds)),ux=dx/length,uy=dy/length,forward=q=>(q.x-p.x)*1.5*ux+(q.y-p.y)*uy;
  if(budget<=0||forward(result)>=budget*.45)return result;
  let best=result,score=forward(result);const amount=Math.min(budget,.24);
  for(const degrees of [20,-20,35,-35,50,-50,60,-60]){const a=degrees*Math.PI/180,x=ux*Math.cos(a)-uy*Math.sin(a),y=ux*Math.sin(a)+uy*Math.cos(a),q={x:p.x+x*amount/1.5,y:p.y+y*amount},value=forward(q);if(value>score&&this.stepClear(p,q,barriers)){best=q;score=value;}}
  // A raster stair corner sometimes needs a short sideways step before advancing.
  // Require a clear forward continuation within one cell; do not drift along a wall.
  if(score<budget*.1)for(const distance of [.15,.3,.45,.6])for(const sign of [-1,1]){
   const side={x:p.x-uy*distance*sign/1.5,y:p.y+ux*distance*sign},ahead={x:side.x+ux*.15/1.5,y:side.y+uy*.15};
   if(this.stepClear(p,side,barriers)&&this.stepClear(side,ahead,barriers)){const step=Math.min(amount,distance);return {x:p.x-uy*step*sign/1.5,y:p.y+ux*step*sign};}
  }
  return best;
 };
 const route=MouseNavigation.route;MouseNavigation.route=function(chapter,start,goal,closed){return OpenPaintedMaps.enabled()?M.click(chapter,start,goal,closed,route.bind(this)):route.call(this,chapter,start,goal,closed);};
 // The regional paintings were replaced after the original scripts were written.
 // Keep the plot and rewards, but locate scenes on the visible terraces and landings.
 const scenes={
  m0:[null,'The gate swings open. Something limps away into the trees. Lira lowers her bow. “Whatever hurt that wolf is still out there.”'],
  m1:[null,'Thornfang slips away. A courier holds up a torn strap. “The crossing guard turned us back. The mill is still waiting for its mail.”'],
  m4:[null,'Brom shifts the last stone. “No one has heard from the survey crew in days. We should keep an eye out for them.”'],
  m6:[null,'Seren lifts the warden’s crest. Thunder answers. The inscription names a Storm Drake as keeper of the city key.'],
  m8:[null,'The vines fall away. A city guard calls out. “We lost the book that tells us how to light the Beacon.”'],
  m2:['The sentinel holds the eastern landing of the river bridge. Seren reads its weathered oath: “Only those who understand the old words may cross.” Black roots have twisted the command.','The sentinel lays down its spear. The courier can cross again. A dark root still coils around the Guardian’s seal.'],
  m5:['The frost wolf blocks the central stair landing above the lower bridge. Ice gathers in its breath as Lira studies the narrow approach. “Stay on the tread. We have room to hold our ground.”','The wolf limps into the snow. A broken pick bears the expedition’s crest. Someone has been working here recently.'],
  m7:['At the northern summit court, the Storm Drake guards the way through a ruined stone arch. The Storm Key gleams between its horns. Thorin raises the Emerald Heart as thunder crosses the ridge.','The drake releases the Storm Key. Asterfall’s gates will open again.'],
  m9:['A shadow gathers in the northwestern library court. Loose pages spiral from the pavilion doorway around a book of golden letters. Seren recognizes the First Flame’s words.','The book names three things that can rekindle the Beacon. The party has the Heart and the Key. They still need the Living Ember.'],
  m10:['The southern relay court is cold and dark. An ember sentinel carries the last living spark in its chest. Thorin sets the Emerald Heart beside the old relay. “Give us the flame. We will carry it to the Beacon.”','Thorin cups the Living Ember in his hands. A shadow passes over the city as Nightroot senses the flame.'],
  m11:['Nightroot binds the Beacon above the northeastern court. Thorin places Heart, Key and Ember in their ancient sockets. The shadow that poisoned the forest rises to defend its stolen light.',null],
  m12:['Footprints cross the upper eastern wreck landing. A damaged boat lies below the coastal stairs, and no light answers from the western lantern. A saltfang marauder steps from the rocks.','The marauder drops a shard of blue glass. A sailor recognizes it. “The keeper’s lantern! We thought it was lost.”'],
  m13:['At Tideglass Landing, beside the lower boats, a keeper’s lantern flickers with a restless shadow. The specter repeats a warning: “The guardian is bound beyond the causeway.” Seren reaches for its old runes.','Seren steadies the flame. The keeper nods toward the stranded boats. “Without the tide clock, no one can sail.”'],
  m14:['A coral-armored sentinel blocks the southern shore crossing. Salt spray breaks over its scarred shell. Brom braces his hammer against the rail.','The sentinel yields. A roar shakes the shore. The sea guardian is still bound, and the lighthouse is dark.'],
  m15:['Across the western causeway, the Stormbound Leviathan coils around the Drowned Lantern. Black chains bind its wings above the lighthouse platform. Thorin lifts the Emerald Heart. “We will not leave you in these chains.”',null],
  m16:[null,'The caravan is safe. A driver tells Brom, “The huntress took our forge key. We need it back.”'],
  m17:[null,'The recovered key bears the shape of a bell. The driver remembers the old warning. “The Ashguard will never let it ring.”'],
  m18:[null,'The bell rings across the ravine. A spark answers in the dark. The Sunforge can be awakened.']
 };
 for(const [id,[arrival,victory]]of Object.entries(scenes)){if(arrival)FOREST_STORY.areas[id].arrival=arrival;if(victory)FOREST_STORY.areas[id].victory=victory;}
 for(const [id,name]of [['m10','Southern Relay Court'],['m13','Tideglass Landing'],['m14','Southern Shore Crossing']]){FOREST_NODES.find(n=>n.id===id).name=name;FOREST_ENCOUNTERS[Number(id.slice(1))].name=name;}
 FOREST_STORY.objectives=FOREST_STORY.objectives.map(text=>text.replaceAll('Beacon Causeway','Southern Relay Court').replaceAll('Tideglass Cavern','Tideglass Landing'));
 // Make existing entrance/exit anchors look deliberate on the painted tread.
 const landmark=ForestArt.landmark;ForestArt.landmark=function(c,n,at,done,time){const result=landmark.call(this,c,n,at,done,time);if(window.WorldDoors||!['dungeon','dungeon-exit'].includes(n.kind))return result;c.save();c.translate(at.x,at.y);c.strokeStyle=n.kind==='dungeon-exit'?'#a9e0db':'#e4cb8e';c.lineWidth=2;c.fillStyle='#0c2424d9';c.beginPath();c.ellipse(0,1,17,7,0,0,Math.PI*2);c.fill();c.stroke();for(const x of [-5,4]){c.beginPath();c.moveTo(x-3,-2);c.lineTo(x+2,1);c.lineTo(x-3,4);c.stroke();}c.restore();return result;};
})();
