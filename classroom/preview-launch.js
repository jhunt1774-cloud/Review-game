// The full adventure and development previews use explicit slot names. Never accept a save key from a URL.
window.StudioPreview={
 campaign(){
  const slot='web-wizardry-studio-campaign-preview-v1',fresh=location.hash==='#fresh';
  if(window.StudioForest?.slot!==slot)throw Error('Missing isolated campaign save');
  if(fresh||location.hash==='#continue')history.replaceState(null,'',location.href.split('#')[0]);
  window.addEventListener('load',()=>{
   const resume=document.getElementById('continue'),start=document.getElementById('start');
   if(!fresh&&!resume.disabled)resume.click();
   else{if(fresh)start.dataset.confirm='yes';start.click()}
  },{once:true})
 },
 launch(quest,slot,after=()=>{}){
  if(!/^web-wizardry-(?:twin-vault-preview-v1(?:-scale-[A-D](?:-seal-motion)?)?|studio-[a-z0-9-]+-preview-v\d+)$/.test(slot))throw Error('Invalid Studio preview slot');
  quest.slot=slot;
  const fresh=location.hash==='#fresh';
  if(fresh||location.hash==='#continue')history.replaceState(null,'',location.href.split('#')[0]);
  window.addEventListener('load',async()=>{
   if(quest.slot!==slot)throw Error('Preview save changed before launch');
   quest.refreshTitle();
   const resume=document.getElementById('forest-quest-continue');
   if(!fresh&&!resume.disabled)resume.click();
   else{
    if(!fresh&&slot===window.ProgressCare?.main&&ProgressCare.recover(slot))return;
    // Authorize replacement only on the scoped preview's own start button.
    if(fresh)document.getElementById('forest-quest-start').dataset.confirm='yes';
    await quest.start();
   }
   after();
  },{once:true});
 }
};
