/* Show walking status and the chosen destination without drawing a trail. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const button=document.createElement('button');button.id='stop-walking';button.type='button';button.hidden=true;button.textContent='Stop walking · Esc';button.title='Cancel the current walk or take over with WASD / arrows.';$('crypt-interact').before(button);
 const G=window.RouteGuide={cache:null,cancelVersion:0,
  stop(){if(!MouseNavigation.path.length)return;MouseNavigation.clear();$('explore-tip').textContent='Walking stopped. Choose another destination, or use WASD / arrows.';},
  sync(){
   const points=MouseNavigation.path;button.hidden=!points.length;
   if(!points.length){this.cache=null;$('mouse-destination').hidden=true;return null;}
   if(this.cache?.points!==points||this.cache.length!==points.length){
    const newRoute=this.cache?.points!==points;
    this.cache={points,length:points.length,end:points.at(-1)};
    $('mouse-destination').style.left=this.cache.end.x+'%';$('mouse-destination').style.top=this.cache.end.y+'%';$('mouse-destination').hidden=false;
    if(newRoute&&!$('world').hidden){const c=DungeonRules.campaign,end=this.cache.end,near=FOREST_NODES.filter(n=>DungeonRules.visible(n)&&(n.global||n.chapter===c.viewChapter)).map(n=>n.global?{...n,...MapRoutes.graphs[c.viewChapter].points.get('merchant')}:n).map(n=>({n,d:Math.hypot((n.x-end.x)*1.5,n.y-end.y)})).sort((a,b)=>a.d-b.d)[0];$('explore-tip').textContent='Walking to '+(near?.d<1.2?near.n.name:'chosen ground')+' · Esc to stop.';}
   }
   return this.cache;
  }
 };
 button.onclick=()=>G.stop();
 document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||event.defaultPrevented||$('world').hidden||!MouseNavigation.path.length||document.querySelector('dialog[open]')||$('audio-settings').open||event.target?.closest?.('input,select,textarea,[contenteditable=true]'))return;
  event.preventDefault();G.stop();
 });
 const clear=MouseNavigation.clear;MouseNavigation.clear=function(...args){G.cancelVersion++;const result=clear.apply(this,args);G.sync();return result;};
 const advance=MouseNavigation.advance;MouseNavigation.advance=function(...args){const moving=this.path.length>0,version=G.cancelVersion,result=advance.apply(this,args);if(moving&&!this.path.length&&version===G.cancelVersion&&!$('world').hidden)$('explore-tip').textContent=$('crypt-interact')&&!$('crypt-interact').hidden?'Destination reached. Press E to interact.':'Destination reached.';G.sync();return result;};
 const scene=OpenPaintedMaps.scene;OpenPaintedMaps.scene=function(...args){scene.apply(this,args);G.sync();};
 // Mode changes and modal transitions already clear navigation; discard stale UI too.
 const bind=DungeonRules.bind;DungeonRules.bind=function(...args){const result=bind.apply(this,args);G.sync();return result;};
})();
