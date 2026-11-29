// Use the Blender mine export only in the linked teacher playtest.
(()=>{
 'use strict';
 if(new URLSearchParams(location.search).get('playtest')!=='frostpeak-vault')return;
 const mine='frostmine', sealY=20.4;
 const destinations={
  entry:'Timber portal', 'frostmine-exit':'Pass exit', 'frostmine-brace':'Lower landing',
  'frostmine-rescue':'Miner shelter', 'frostmine-secret':'Supply camp',
  'frostmine-guard':'East lower turn', 'frostmine-cache':'East shelf',
  'frostmine-wisp':'East upper turn', 'frostmine-forge':'Hoist alcove',
  'frostmine-lock':'Vault terrace', 'frostmine-overseer':'Vault door',
 };
 let pending,floor,anchors;
 window.FrostpeakCampaignMine={
  load(){
   if(pending)return pending;
   pending=fetch('assets/frostpeak-mine-floor.json').then(response=>{
    if(!response.ok)throw Error('The Frostpeak mine floor could not load. Try opening the playtest again.');
    return response.json();
   }).then(record=>{
    const cells=Uint8Array.from(atob(record.floor),value=>value.charCodeAt(0));
    if(record.w!==ForestWorld.width||record.h!==ForestWorld.height||cells.length!==record.w*record.h)
     throw Error('The Frostpeak mine floor does not match the campaign grid.');
    const points=Object.fromEntries(Object.entries(destinations).map(([id,name])=>{
     const {x,y}=record.marks[name];
     return [id,{x:x*100,y:y*100}];
    }));
    anchors={...points,'gate-a':{x:50,y:21.8},'gate-b':{x:50,y:19}};
    floor=cells;
   }).catch(error=>{pending=null;throw error;});
   return pending;
  }
 };
 const active=(id,c=DungeonRules.campaign)=>!!floor&&id===mine&&c?.dungeon?.id===mine&&!!c.playtest;
 const bind=DungeonRules.bind;
 DungeonRules.bind=function(c){
  const changed=active(mine)!==active(mine,c);
  const result=bind.call(this,c);
  if(changed)OpenPaintedMaps.layout=null;
  return result;
 };
 const geography=SideGeography.get;
 SideGeography.get=function(id=OpenPaintedMaps.key()){
  const original=geography.call(this,id);
  if(!active(id))return original;
  return {...original,exitDirection:'south',description:'Follow the west ramp to the miners or the east ramp to the hoist. Both meet at the north vault. The southern portal returns to Frostpeak.'};
 };
 const asset=OpenPaintedMaps.sceneAsset;
 OpenPaintedMaps.sceneAsset=function(){
  return active(this.layout.id)?'assets/frostpeak-mine-painted-preview.webp':asset.call(this);
 };
 const prepare=SideGeography.prepare;
 SideGeography.prepare=function(id,graph,nodes){
  prepare.call(this,id,graph,nodes);
  if(!active(id))return;
  for(const [name,position] of Object.entries(anchors)) {
   const point=graph.points.get(name),node=nodes.find(candidate=>candidate.id===name);
   if(point)Object.assign(point,position);
   if(node)Object.assign(node,position);
  }
 };
 const align=PaintedBoundaries.align;
 PaintedBoundaries.align=function(layout){
  if(!active(layout.id))return align.call(this,layout);
  Object.assign(layout.gate,{x:50,y:sealY});
 };
 const value=p=>p.x<0||p.x>=100||p.y<0||p.y>=100?0:floor[ForestWorld.cell(p).y*ForestWorld.width+ForestWorld.cell(p).x];
 const terrain=PaintedBoundaries.terrain,zone=PaintedBoundaries.zone;
 PaintedBoundaries.terrain=function(id,p){return active(id)?value(p):terrain.call(this,id,p);};
 PaintedBoundaries.zone=function(id,p){return active(id)?(value(p)?(p.y<sealY?'island':'main'):'blocked'):zone.call(this,id,p);};
 const get=NavigationFloors.get;
 NavigationFloors.get=function(id,...args){return active(id)?floor.slice():get.call(this,id,...args);};
 const blocked=ForestWorld.blocked;
 ForestWorld.blocked=function(a,b,barriers=[]){
  if(!active(OpenPaintedMaps.key()))return blocked.call(this,a,b,barriers);
  return barriers.length>0&&(a.y<sealY)!==(b.y<sealY);
 };
})();
