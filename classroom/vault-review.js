// Loaded only by the local Studio vault inspection page. Never import a classroom save.
(()=>{
 const Q=ForestAdventure,$=id=>document.getElementById(id);
 Q.slot='web-wizardry-twin-vault-preview-v1';
 const variant=document.documentElement.dataset.vaultScale;
 if(variant)Q.slot+='-scale-'+variant+(variant==='D'?'-seal-motion':'');
 const chapter=document.documentElement.hasAttribute('data-raven-road');
 if(chapter)Q.slot='web-wizardry-studio-raven-road-preview-v1';
 const full=document.documentElement.hasAttribute('data-full-quest');
 if(full)Q.slot='web-wizardry-studio-quest-preview-v1';
 const bridge=document.documentElement.hasAttribute('data-guardian-start');
 if(bridge)Q.slot='web-wizardry-studio-guardian-preview-v1';
 Q.refreshTitle();
 if(chapter&&location.hash!=='#fresh'&&JSON.parse(localStorage.getItem(Q.slot)||'null')?.campaign?.heartJourney){
  window.HeartCampaign=true;
  if(location.hash==='#continue')history.replaceState(null,'',location.href.split('#')[0]);
  addEventListener('load',()=>{
   Q.refreshTitle();
   if($('forest-quest-continue').disabled){
    const backup=localStorage.getItem(Q.slot+'-ridge');
    if(backup&&confirm('Unable to load this crossing. Restore the ridge checkpoint?')){
     localStorage.setItem(Q.slot,backup);location.reload();
    }
    return
   }
   $('forest-quest-continue').click()
  },{once:true});
  return
 }
 document.title='Vault of the Twin Ravens | '+(variant?variant+' - '+TwinVault.profile.label:'Studio preview');
 if(full)document.title='Forest Path | The Emerald Heart';
 else if(chapter)document.title='Mill Road | The Secret of the Twin Ravens';
 const start=Q.prologue;
 Q.prologue=function(s,...args){
  if(!full&&!s.campaign.forestQuest.road){
   const c=s.campaign;
   c.completed=['m0','m1','m2'];
   c.location='m2';c.explorePosition={x:81,y:46,chapter:0};
   c.forestQuest.road=chapter?{area:'village',seen:[],done:[]}:{area:'dungeon',x:50,y:63,seen:['village','mountain','dungeon'],
     done:['village:well','village:guard','mountain:well','mountain:guard']};
  }
  if(bridge&&!s.campaign.forestQuest.road.completed){
   const c=s.campaign,seen=['village','mountain','dungeon','ruins','interior'];
   c.completed.push('crypt-sentinel');EquipmentLoot.collect(c,'crypt-secret');c.potions++;
   Object.assign(c.forestQuest.road,{area:'interior',completed:true,charm:true,seen,done:seen.flatMap(k=>['well','guard'].map(id=>k+':'+id))});
  }
  return start.call(this,s,...args);
 };
 const bind=MillRoad.bind;
 let launch=true;
 MillRoad.bind=function(s,...args){
  bind.call(this,s,...args);
  if(launch&&s&&(!full||s.campaign.completed.includes('m2'))){
   launch=false;
   if((chapter||s.campaign.forestQuest.road?.area==='dungeon')&&!$('studio-trails').open&&!$('mill-road').hidden)$('mill-road').click();
  }
 };
 StudioPreview.launch(Q,Q.slot,()=>{
  if($('game').dataset.scene==='prologue')$('begin-chapter').click();
 });
})();