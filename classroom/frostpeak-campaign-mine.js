// Use the Blender Frostpeak maps in the explicitly selected campaign preview or teacher playtest.
(()=>{
 'use strict';
 const params=new URLSearchParams(location.search), teacherPreview=params.get('playtest')==='frostpeak-vault';
 const campaignSlot=params.get('maps')==='frostpeak'?'web-wizardry-frostpeak-campaign-v1':null;
 if(!teacherPreview&&!campaignSlot)return;
 const mine='frostmine', pass='region-1';
 const maps={
  [mine]:{
   asset:'frostpeak-mine', seal:p=>p.y<20.4, sealCenter:{x:50,y:20.4},
   gates:{'gate-a':{x:50,y:21.8},'gate-b':{x:50,y:19}},
   destinations:{
    entry:'Timber portal', 'frostmine-exit':'Pass exit', 'frostmine-brace':'Lower landing',
    'frostmine-rescue':'Miner shelter', 'frostmine-secret':'Supply camp',
    'frostmine-guard':'East lower turn', 'frostmine-cache':'East shelf',
    'frostmine-wisp':'East upper turn', 'frostmine-forge':'Hoist alcove',
    'frostmine-lock':'Vault terrace', 'frostmine-overseer':'Vault door',
   }
  },
  [pass]:{
   asset:'frostpeak', seal:p=>p.x>26&&p.x<40&&p.y<20, sealCenter:{x:32.3,y:20},
   gates:{h32:{x:32.3,y:22},h33:{x:32.2,y:17.5}},
   destinations:{
    entry:'Trailhead', merchant:'Climbing station', m4:'Ruined arch', m5:'West ledge',
    m6:'Watchtower', m7:'High pasture', mine:'Middle switchback', cache2:'Meadow bend',
    spring2:'Station fork', 'frostmine-entrance':'Mine entrance', 'world-expedition':'Climbing station',
    'loot-frost-lore':'Journal', 'loot-crystal-cache':'East lookout',
    'frostcrest-discovery-camp':'Meadow fork', 'frostcrest-discovery-winch':'Upper switchback',
    'frostcrest-discovery-cairn':'Watchtower approach', 'frostcrest-discovery-den':'Lower switchback',
   }
  },
 };
 let pending;
 async function loadMap(map){
  const response=await fetch('assets/'+map.asset+'-floor.json');
  if(!response.ok)throw Error('The Frostpeak walking floor could not load. Try opening the playtest again.');
  const record=await response.json(), cells=Uint8Array.from(atob(record.floor),value=>value.charCodeAt(0));
  if(record.w!==ForestWorld.width||record.h!==ForestWorld.height||cells.length!==record.w*record.h)
   throw Error('The Frostpeak walking floor does not match the campaign grid.');
  const points=Object.fromEntries(Object.entries(map.destinations).map(([id,name])=>{
   const {x,y}=record.marks[name];
   return [id,{x:x*100,y:y*100}];
  }));
  map.anchors={...points,...map.gates};
  map.floor=cells;
 }
 window.FrostpeakCampaignMine={
  campaignSlot,
  get ready(){return Object.values(maps).every(map=>map.floor);},
  load(){
   pending??=Promise.all(Object.values(maps).map(loadMap)).catch(error=>{pending=null;throw error;});
   return pending;
  }
 };
 const context=c=>c?.viewChapter===1&&(c.playtest?teacherPreview:campaignSlot&&window.GameProgress?.activeSlot()===campaignSlot)?(c.dungeon?.id||pass):null;
 const active=(id,c=DungeonRules.campaign)=>maps[id]?.floor&&id===context(c)?maps[id]:null;
 const bind=DungeonRules.bind;
 DungeonRules.bind=function(c){
  const changed=active(OpenPaintedMaps.key())!==active(context(c),c);
  const result=bind.call(this,c);
  if(changed)OpenPaintedMaps.layout=null;
  return result;
 };
 const geography=SideGeography.get;
 SideGeography.get=function(id=OpenPaintedMaps.key()){
  const original=geography.call(this,id);
  if(id!==mine||!active(id))return original;
  const {x,y}=maps[mine].anchors.entry;
  return {...original,entry:[x,y],exitDirection:'south',description:'Follow the west ramp to the miners or the east ramp to the hoist. Both meet at the north vault. The southern portal returns to Frostpeak.'};
 };
 const asset=OpenPaintedMaps.sceneAsset;
 OpenPaintedMaps.sceneAsset=function(){
  const map=active(this.layout.id);
  return map?'assets/'+map.asset+'-painted-preview.webp':asset.call(this);
 };
 // The map builder applies shared authored anchors through SideGeography last.
 const prepare=SideGeography.prepare;
 SideGeography.prepare=function(id,graph,nodes){
  prepare.call(this,id,graph,nodes);
  const map=active(id);
  if(!map)return;
  for(const [name,position] of Object.entries(map.anchors)) {
   const point=graph.points.get(name),node=nodes.find(candidate=>candidate.id===name);
   if(point)Object.assign(point,position);
   if(node)Object.assign(node,position);
  }
 };
 const align=PaintedBoundaries.align;
 PaintedBoundaries.align=function(layout){
  const map=active(layout.id);
  if(!map)return align.call(this,layout);
  Object.assign(layout.gate,map.sealCenter);
 };
 const value=(map,p)=>{
  if(p.x<0||p.x>=100||p.y<0||p.y>=100)return 0;
  const {x,y}=ForestWorld.cell(p);
  return map.floor[y*ForestWorld.width+x];
 };
 const terrain=PaintedBoundaries.terrain,zone=PaintedBoundaries.zone;
 PaintedBoundaries.terrain=function(id,p){const map=active(id);return map?value(map,p):terrain.call(this,id,p);};
 PaintedBoundaries.zone=function(id,p){const map=active(id);return map?(value(map,p)?(map.seal(p)?'island':'main'):'blocked'):zone.call(this,id,p);};
 const get=NavigationFloors.get;
 NavigationFloors.get=function(id,...args){const map=active(id);return map?map.floor.slice():get.call(this,id,...args);};
 const blocked=ForestWorld.blocked;
 ForestWorld.blocked=function(a,b,barriers=[]){
  const map=active(OpenPaintedMaps.key());
  if(!map)return blocked.call(this,a,b,barriers);
  return barriers.length>0&&map.seal(a)!==map.seal(b);
 };
 const openLock=SequenceLock.open;
 SequenceLock.open=function(state,ui,options){
  const result=openLock.call(this,state,ui,options);
  if(options.id!=='frostmine-lock'||!active(mine,state.campaign))return result;
  const panel=document.getElementById('sequence-lock');
  const back=Array.from(panel.querySelectorAll('button')).find(button=>button.textContent==='Step back');
  const onward=document.createElement('button');
  onward.type='button';
  onward.id='frostpeak-face-prismheart';
  onward.textContent='Walk to Prismheart';
  onward.hidden=true;
  back.before(onward);
  const sync=()=>{onward.hidden=!state.campaign.completed.includes(options.id);};
  for(const rune of panel.querySelectorAll('.lock-runes button'))rune.addEventListener('click',sync);
  const onKey=panel.onkeydown;
  panel.onkeydown=function(event){onKey.call(this,event);sync();};
  onward.onclick=()=>{
   const campaign=state.campaign;
   if(!campaign.completed.includes(options.id))return;
   back.click();
   const boss=FOREST_NODES.find(node=>node.id==='frostmine-overseer');
   const route=MouseNavigation.route(1,campaign.explorePosition,boss,false);
   if(route)MouseNavigation.path=route;
  };
  return result;
 };
})();
