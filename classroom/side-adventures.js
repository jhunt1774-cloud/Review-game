// Optional, independently saved exploration branches across three regions.
(()=>{'use strict';
const surfaces=MapRoutes.graphs.slice();
const specs=[
 {id:'amber-hollow',chapter:0,name:'Amber Hollow',entryProp:0,base:0,join:'entry',offset:[13,-10],clue:'Rain feeds the flowers. Flowers feed the hive. Touch Rain, Bloom, then Honey.',order:['Rain','Bloom','Honey'],support:'The ranger’s shelter',puzzle:'The apiary sluice',guard:'Thornroot Prowler',boss:'Amberwood Keeper',rigs:['crypt-thorn','root-keeper'],weak:['fire','blunt'],hp:[205,325],damage:[21,25],items:['Apiarist axe','Ranger’s amber bow','Honeycomb guard coat','Amberdrop charm']},
 {id:'clockwork-garden',chapter:2,name:'Clockwork Conservatory',entryProp:8,base:8,join:'entry',offset:[13,-10],clue:'Steam turns the gear. The gear powers the lamp. Touch Steam, Gear, then Light.',order:['Steam','Gear','Light'],support:'The repair station',puzzle:'The dormant engine',guard:'Brassbound Custodian',boss:'Overgrown Glasswarden',rigs:['crystal-warden','coral-sentinel'],weak:['blunt','fire'],hp:[520,760],damage:[35,41],items:['Botanist’s focusing staff','Clockmaker’s maul','Conservator plate','Brassleaf pendant']},
 {id:'lantern-grotto',chapter:3,name:'Lantern Haven',entryProp:12,base:12,join:'entry',offset:[14,-10],clue:'At dusk the lantern lights. At midnight the tide falls. At dawn the vault opens. Touch Dusk, Midnight, then Dawn.',order:['Dusk','Midnight','Dawn'],support:'The stranded quartermaster',puzzle:'The tide clock',guard:'Lantern Smuggler',boss:'Haven Tidewarden',rigs:['saltfang','reef-warden'],weak:['piercing','fire'],hp:[650,920],damage:[40,46],items:['Smuggler’s tide bow','Lanternfire staff','Deepwater brigandine','Moon-tide compass']}
];
const byNode=new Map();
for(const s of specs){const id=s.id,p=k=>id+'-'+k,join=surfaces[s.chapter].points.get(s.join),entry={x:Math.min(94,join.x+s.offset[0]),y:Math.max(8,join.y+s.offset[1])};s.surfaceEntry=entry;s.joinPoint=join;const length=Math.hypot(entry.x-join.x,entry.y-join.y);surfaces[s.chapter].points.set(p('entrance'),{id:p('entrance'),...entry});surfaces[s.chapter].edges.set(p('entrance'),[{id:s.join,cost:length}]);surfaces[s.chapter].edges.get(s.join).push({id:p('entrance'),cost:length});
 // Each region gets a different branch shape, with a physically sealed final vault.
 const left=s.chapter===2?32:23,right=s.chapter===3?84:77;
 s.graph=MapRoutes.build([
  [[p('exit'),50,94],['entry',50,87],['arrival',50,77],['fork',50,65]],
  [['fork',50,65],['west',left,65],[p('support'),left,51],['west-upper',left,37],[p('puzzle'),43,37]],
  [['fork',50,65],['east',right,65],[p('guard'),right,51],[p('cache'),right,35]],
  [[p('puzzle'),43,37],['gate-a',50,29],['gate-b',50,22],[p('boss'),50,12]],
  [['gate-b',50,22],[p('secret'),26,19]],
  ...(s.chapter===0?[[[p('puzzle'),43,37],['orchard-loop',58,44],[p('cache'),right,35]]]:s.chapter===2?[[['fork',50,65],['courtyard',53,49],[p('puzzle'),43,37]],[[p('cache'),right,35],['courtyard',53,49]]]:[[['east',right,65],['dock-turn',89,76],['dock-end',91,46],[p('cache'),right,35]]])
 ]);s.rooms=['entry','arrival','fork',p('support'),p('puzzle'),p('guard'),p('cache'),p('boss'),p('secret')];
 const definitions=[['entrance','dungeon',s.name],['exit','dungeon-exit','Return to the region'],['support','side-event',s.support],['puzzle','puzzle',s.puzzle],['cache','dungeon-cache','Guarded supply cache'],['secret','dungeon-cache','Hidden expedition chest'],['guard','battle',s.guard],['boss','battle',s.boss]];
 for(const [key,kind,name]of definitions){const inside=key!=='entrance',at=inside?s.graph.points.get(p(key)):entry,index=s.chapter*4+(key==='boss'?1:0),n={id:p(key),kind,name,description:s.name+' · explore branching paths, recover equipment and awaken the vault.',chapter:s.chapter,stage:s.chapter*4,hidden:inside,dungeon:inside?id:null,radius:inside?2.2:1.8,...at};n.id=p(key);if(kind==='battle'){const i=key==='boss'?1:0;n.optional=true;n.encounter=index;n.enemy={name,enemy:name,hp:s.hp[i],damage:s.damage[i],xp:80+s.chapter*25+i*40,gold:40+s.chapter*20+i*25,treasure:name+' expedition seal',effect:i?'hammer':'claw'};FOREST_STORY.areas[n.id]={speaker:i?'Brom':'Lira',arrival:i?'The inner vault’s guardian rises. Read its attacks and exploit its weakness.':'A guardian blocks the supply route. Defeat it, then search the chest beyond.',danger:'Optional expedition. Weak to '+s.weak[i]+'. Use the enemy cues for timed defense.',victory:'The guardian falls silent. Search the remaining branches or leave through the return trail.'};}FOREST_NODES.push(n);byNode.set(n.id,{spec:s,key});}
 const stats=s.chapter===0?[4,5,14,.02]:s.chapter===2?[10,11,26,.05]:[12,13,32,.06],roles=s.chapter===0?[0,2]:s.chapter===2?[3,1]:[2,3];
 for(const [i,key]of ['support','cache','secret','boss'].entries())EquipmentLoot.catalog.push({source:p(key),id:p('item-'+i),name:s.items[i],slot:i<2?'weapon':i===2?'armor':'accessory',role:i<2?roles[i]:null,rarity:s.chapter===0?i===3?'rare':'uncommon':i===3?'epic':'rare',damage:i<2?stats[i]:0,hp:i>=2?stats[2]:0,guard:i===2?stats[3]:0,skill:i===3?stats[3]:0});
 QuestBoard.quests.push({id:p('contract'),chapter:s.chapter,name:'Explore '+s.name,giver:'Expedition quartermaster',story:'Recover the hidden equipment and clear this optional expedition.',goals:[{id:p('puzzle'),label:'Solve the '+s.puzzle.toLowerCase()},{id:p('secret'),label:'Find the hidden chest'},{id:p('boss'),label:'Defeat '+s.boss}],gold:80+s.chapter*30,xp:60+s.chapter*20});
}
window.SideAdventures={specs,active:null,byNode,
 allowed(c,n){const info=byNode.get(n.id);if(!info)return false;const {spec:s,key}=info,p=k=>s.id+'-'+k;if(['entrance','exit'].includes(key))return true;if(c.completed.includes(n.id))return false;if(key==='boss'||key==='secret')return c.completed.includes(p('puzzle'));if(key==='cache')return c.completed.includes(p('guard'));return true;},
 interact(state,n,ui){const info=byNode.get(n.id),{spec:s,key}=info,c=state.campaign,p=k=>s.id+'-'+k;if(!this.allowed(c,n))return;
  if(key==='entrance'){c.dungeon={id:s.id,returnPosition:{...c.explorePosition},returnLocation:c.location};c.location='entry';c.explorePosition={x:50,y:87,chapter:s.chapter};ui.world();ui.notice(s.name,'The way forward is sealed. Restore the mechanism to open the vault.');return;}
  if(key==='exit'){delete c.dungeon;c.location=p('entrance');const a=s.surfaceEntry,b=s.joinPoint,d=Math.hypot(b.x-a.x,b.y-a.y);c.explorePosition={x:a.x+(b.x-a.x)/d*3.7,y:a.y+(b.y-a.y)/d*3.7,chapter:s.chapter};ui.world();ui.notice('Back on the trail','Your discoveries and cleared encounters remain saved.');return;}
  if(key==='puzzle'){let picks=[],solved=false;const dialog=MineExpansion.modal(s.puzzle,s.clue,s.order.slice().reverse().map(symbol=>({label:symbol,act:()=>false})),state,ui);const buttons=dialog.panel.children;for(const b of buttons){if(!s.order.includes(b.textContent))continue;b.onclick=()=>{if(solved)return;picks.push(b.textContent);if(b.textContent!==s.order[picks.length-1]){picks=[];dialog.status.textContent='The mechanism resets. Read the clue and try again.';return;}dialog.status.textContent=picks.join(' → ');if(picks.length===3){solved=true;DungeonRules.reward(state,n.id,45+s.chapter*15,15,0,1,s.puzzle+' restored');ui.save();dialog.status.textContent='The inner vault opens. Step back to explore it.';}};}return;}
  if(key==='support'){MineExpansion.modal(s.support,'Choose one expedition benefit. Either choice also grants '+s.items[0]+'.',[{label:'Recover supplies · 2 potions and crafting materials',act:()=>{if(!DungeonRules.reward(state,n.id,40,10,2,0,s.items[0]))return false;c.progression.materials.ore+=3+s.chapter;c.progression.materials.essence+=2;ui.save();return true;}},{label:'Rest here · heal living heroes by 30%',act:()=>{if(!DungeonRules.reward(state,n.id,40,10,0,0,s.items[0]))return false;state.hp=state.hp.map((hp,i)=>hp>0?Math.min(RosterSystem.max(state,i),hp+Math.ceil(RosterSystem.max(state,i)*.3)):0);ui.save();return true;}}],state,ui);return;}
  if(DungeonRules.reward(state,n.id,key==='secret'?90:55,30+s.chapter*10,1,key==='secret'?2:1,s.items[key==='secret'?2:1])){ui.save();ui.world();ui.notice(n.name,'Equipment added to your pack, plus XP, gold, a potion and forge runes.'+(window.ReviewGear?.active?' Gear checked automatically.':' Equip at camp.'));}
 }
};
const bind=DungeonRules.bind,visible=DungeonRules.visible,allowed=DungeonRules.allowed,handles=DungeonRules.handles,interact=DungeonRules.interact,decorate=DungeonRules.decorate,valid=DungeonRules.validContext;
DungeonRules.bind=function(c){const previous=SideAdventures.active,s=specs.find(s=>s.id===c?.dungeon?.id&&s.chapter===c.viewChapter);if(previous)MapRoutes.graphs[previous.chapter]=surfaces[previous.chapter];SideAdventures.active=s||null;if(!s)return bind.call(this,c);MineExpansion.active=false;this.campaign=c;this.active=true;this.rooms=s.rooms;MapRoutes.graphs[0]=this.mainGraph;MapRoutes.graphs[1]=MineExpansion.surface;MapRoutes.graphs[s.chapter]=s.graph;if(this.context!==s.id){this.context=s.id;MineExpansion.reset();}ForestWorld.classic=false;};
DungeonRules.visible=function(n){return SideAdventures.active?n.dungeon===SideAdventures.active.id:visible.call(this,n);};
DungeonRules.allowed=function(c,n){return byNode.has(n.id)?SideAdventures.allowed(c,n):allowed.call(this,c,n);};
DungeonRules.handles=function(n){return n.kind==='side-event'||handles.call(this,n);};
DungeonRules.interact=function(s,n,ui){return byNode.has(n.id)?SideAdventures.interact(s,n,ui):interact.call(this,s,n,ui);};
DungeonRules.validContext=c=>specs.some(s=>s.id===c.dungeon.id&&s.chapter===c.viewChapter)?!!c.dungeon.returnPosition&&Number.isFinite(c.dungeon.returnPosition.x)&&Number.isFinite(c.dungeon.returnPosition.y):valid(c);
DungeonRules.decorate=function(c){const s=SideAdventures.active;if(!s)return decorate.call(this,c);document.getElementById('world-title').textContent=s.name+' · side expedition';document.getElementById('world-objective').textContent=c.completed.includes(s.id+'-boss')?'Vault cleared. Explore the terraces or return to the surface.':'Explore both branches. Restore the mechanism to open the inner vault.';for(const id of ['chapter-picker','world-style','camp-rest'])document.getElementById(id).disabled=true;document.getElementById('explore-tip').textContent='Select a landmark or press E when you’re near it.';};
const open=RegionGates.open,gate=RegionGates.gate,remaining=RegionGates.remaining,safe=RegionGates.safePosition;
RegionGates.open=(chapter,completed)=>SideAdventures.active?completed.includes(SideAdventures.active.id+'-puzzle'):open(chapter,completed);
RegionGates.gate=chapter=>SideAdventures.active?{a:'gate-a',b:'gate-b',x:50,y:25.5,radius:4}:gate(chapter);
RegionGates.remaining=(chapter,completed)=>SideAdventures.active?completed.includes(SideAdventures.active.id+'-puzzle')?[]:[{name:SideAdventures.active.puzzle}]:remaining(chapter,completed);
RegionGates.safePosition=(chapter,p,completed)=>SideAdventures.active?p:safe(chapter,p,completed);
const river=ForestWorld.river;ForestWorld.river=function(p){return SideAdventures.active?false:river.call(this,p);};
const scene=JourneyArt.resolve;JourneyArt.resolve=function(id,restored){const info=byNode.get(id);return info&&info.key!=='entrance'?{chapter:info.spec.chapter,tile:0,path:'assets/battle-'+info.spec.id+'.webp',ground:72}:scene.call(this,id,restored);};
const enemy=EnemyRoster.resolve;EnemyRoster.resolve=function(index,id){const info=byNode.get(id);return info&&['guard','boss'].includes(info.key)?{...EXPANDED_ENEMIES[info.spec.rigs[info.key==='boss'?1:0]],id:'battle-enemy'}:enemy.call(this,index,id);};
const profile=TacticalRules.profile;TacticalRules.profile=function(index,id,hp,max){const info=byNode.get(id);return info&&['guard','boss'].includes(info.key)?{weak:info.spec.weak[info.key==='boss'?1:0],resist:null,name:info.spec.name,hint:'Read the attack cues and use the highlighted weapon weakness.',armor:false}:profile.call(this,index,id,hp,max);};
})();
// Same four inputs in each area. Nothing here uses the question bank, the
// combat timer, or the teacher's score. Saving only happens on completion.
(()=>{
 'use strict';
 const locks={
  'crypt-runes':{
   title:'Three Lights rune lock',order:[0,1,2,0],
   clue:'Wake the three lamps. Begin with the highest one. Make two quarter turns clockwise, then return to the first lamp.',
   tip:'A quarter turn moves one position around a clock.',
   open:'The roots part. The sanctuary opens and a distant latch clicks.'
  },
  'amber-hollow-puzzle':{
   title:'The apiary sluice',order:[2,3,1,2],
   clue:'Carry water to the hives. Begin and end where rain falls. Water both banks in between, sunset before sunrise.',
   tip:'The sun sets in the west and rises in the east.',
   open:'Water reaches the hives. The path to the Amberwood Keeper is open.'
  },
  'frostmine-lock':{
   title:'Prism vault lock',order:[1,2,3,1],
   clue:'Guide the beam to the miners. Start at sunrise. Dip toward the ground, then visit sunset. Finish opposite sunset.',
   tip:'Think of a day on a map. East is where the sun rises.',
   open:'The inner vault opens. A lock clicks in the distance. Watch for the Colossus.'
  },
  'clockwork-garden-puzzle':{
   title:'The dormant engine',order:[0,1,2,3],
   clue:'Restart the engine. Begin at twelve on a clock face. Advance three hours at a time, without repeating a mark.',
   tip:'A clock hand turns full circle in twelve hours.',
   open:'The gears turn again. The path to the Glasswarden is open.'
  },
  'lantern-grotto-puzzle':{
   title:'The tide clock',order:[3,0,1,3],
   clue:'Warn the fleet. Flash toward sunset, then the North Star. Flash across the sky from your first light, then back to the first.',
   tip:'North is at the top. The rising and setting sun are on opposite horizons.',
   open:'The tide clock is running. The way to the Tidewarden is open.'
  }
 };
 for(const node of FOREST_NODES){
  if(node.kind==='puzzle'&&locks[node.id])node.name=locks[node.id].title
 }
 const keys=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];
 const symbols=['↑','→','↓','←'],directions=['Up','Right','Down','Left'];
 const make=(tag,txt)=>{const el=document.createElement(tag);el.textContent=txt;return el};
 window.SequenceLock={
  title:id=>locks[id]?.title,
  open(s,ui,{id,title,xp=45,gold=10,treasure='Gate mechanism restored',message='The gate opens. Continue exploring.'}){
   GameExploration.stop();
   let panel=document.getElementById('sequence-lock');
   if(!panel){
    panel=make('dialog','');panel.id='sequence-lock';panel.className='crypt-puzzle sequence-lock';
    panel.setAttribute('aria-labelledby','lock-title');panel.setAttribute('aria-describedby','lock-copy');
    document.getElementById('game').append(panel)
   }
   panel.replaceChildren();
   const lock=locks[id],order=lock.order;
   const h=make('h2',lock?.title||title);h.id='lock-title';
   const copy=make('p',lock.clue);copy.id='lock-copy';
   const help=make('p',lock.tip);help.id='lock-tip';help.hidden=true;
   const status=make('p','');status.setAttribute('role','status');status.setAttribute('aria-atomic','true');
   const row=make('div','');row.className='lock-runes';row.setAttribute('role','group');
   row.setAttribute('aria-label','Choose four directions with the buttons or arrow keys');
   const hint=make('button','Clue'),undo=make('button','Undo'),back=make('button','Step back');
   hint.setAttribute('aria-controls',help.id);hint.setAttribute('aria-expanded','false');
   hint.onclick=()=>{help.hidden=!help.hidden;hint.setAttribute('aria-expanded',String(!help.hidden))};
   let solved=false;
   const picked=[];
   const buttons=symbols.map((symbol,i)=>{
    const b=make('button',symbol);b.setAttribute('aria-label',directions[i]+' rune');
    b.setAttribute('aria-keyshortcuts',keys[i]);b.onclick=()=>input(i);row.append(b);return b
   });
   function describe(){
    undo.disabled=!picked.length;
    status.textContent=picked.length?'Your marks  ·  '+picked.map(i=>directions[i]).join('  ·  '):'Choose four directions. Use the buttons or arrow keys.'
   }
   function input(i){
    if(solved||!panel.open)return;
    picked.push(i);describe();
    if(picked.length<order.length)return;
    // Judge the whole attempt. No individual key reveals a correct prefix.
    if(picked.some((v,j)=>v!==order[j])){
     status.textContent=picked.map(v=>symbols[v]).join('  ')+'  ·  Still locked. Try a new set of four.';
     picked.length=0;undo.disabled=true;return
    }
    solved=true;buttons.forEach(b=>b.disabled=true);
    const paid=DungeonRules.reward(s,id,xp,gold,0,1,treasure);
    if(paid)ui.save();
    status.textContent=lock.open+(paid?' +'+xp+' XP · +'+gold+' gold · +1 forge rune':'');
    help.hidden=hint.hidden=undo.hidden=true;back.textContent='Continue';back.focus()
   }
   undo.onclick=()=>{if(!solved){picked.pop();describe()}};
   const close=()=>{panel.close();ui.world()};
   back.onclick=close;panel.oncancel=e=>{e.preventDefault();close()};
   panel.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const i=keys.indexOf(e.key);
    if(i<0&&e.key!=='Backspace')return;
    e.preventDefault();e.stopPropagation();
    if(e.repeat||solved)return;
    if(i<0)undo.click();else input(i)
   };
   describe();
   panel.append(h,copy,help,status,row,hint,undo,back);panel.showModal()
  }
 };
 DungeonRules.puzzle=function(s,ui){SequenceLock.open(s,ui,{id:'crypt-runes',title:'Rootbound rune lock',xp:40,treasure:'Three Lights awakened',message:'The sanctuary gate opens. Stone shifts and a hidden chamber opens.'});};
 MineExpansion.puzzle=function(s,ui){SequenceLock.open(s,ui,{id:'frostmine-lock',title:'Prism vault lock',xp:50,treasure:'Prism vault opened',message:'The inner vault opens. A crack in the rock opens into a passage.'});};
 const interact=SideAdventures.interact;SideAdventures.interact=function(s,n,ui){if(n.kind==='puzzle'&&this.active){const area=this.active;return SequenceLock.open(s,ui,{id:n.id,title:area.puzzle,xp:45+area.chapter*15,gold:15,treasure:area.puzzle+' restored',message:'The inner vault gate opens.'});}return interact.call(this,s,n,ui);};
 const close=DungeonRules.closePuzzle;DungeonRules.closePuzzle=function(){close.call(this);const p=document.getElementById('sequence-lock');if(p?.open)p.close();};
})();

