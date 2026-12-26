// A checkpoint is the last complete save, never a half-applied animation or attack.
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const main='web-wizardry-studio-quest-preview-v1';
 const pending=new Map();
 const alert=document.createElement('aside');
 alert.id='save-warning';alert.hidden=true;
 const note=document.createElement('span');note.setAttribute('role','alert');
 const rescue=document.createElement('button');rescue.type='button';rescue.textContent='Download progress';
 const message=document.createElement('span');message.setAttribute('role','status');
 alert.append(note,rescue,message);$('game').append(alert);
 const css=document.createElement('style');
 css.textContent=`
 :is(#game,#studio-trails) #save-warning:not([hidden]){position:fixed;inset:auto auto 8px 8px;z-index:12000;display:flex;align-items:center;gap:6px;flex-wrap:wrap;width:clamp(158px,calc(50vw - 470px),238px);box-sizing:border-box;padding:9px;text-align:left;border:2px solid #ffd998;border-radius:10px;background:#511f1b;color:#fff6df;font:650 14px/1.3 system-ui;box-shadow:0 5px 18px #0008}
 :is(#game,#studio-trails) #save-warning button{white-space:normal;padding:7px 8px;min-height:36px;background:#ffe2a0;color:#241700;font:700 14px/1.3 system-ui;border-radius:6px;cursor:pointer}
 :is(#game,#studio-trails) #save-warning span:empty{display:none}
 #progress-recovery{padding:24px;background:#123432;color:#fff5d5;border:2px solid #d8b879;border-radius:12px;max-width:min(465px,90vw);font:16px/1.5 system-ui}
 #progress-recovery::backdrop{background:#07191ce8}
 #progress-recovery h2{color:#ffda8b;font:700 1.35rem/1.3 system-ui;margin:0}
 #progress-recovery button{margin:5px 0;padding:10px;font:650 .95rem system-ui;color:#162d2b;background:#ffdfa0;border-radius:7px;cursor:pointer}
 #progress-recovery summary{cursor:pointer}
 #progress-recovery [role=alert]{color:#ffc3a1}
 :is(#game,#studio-trails) #save-warning button:focus-visible{outline:3px solid white;outline-offset:2px}
 #game #lesson-summary #save-warning:not([hidden]){position:static;margin:12px 0 0;width:100%;max-width:none}
 #studio-trails #save-warning:not([hidden]){width:min(235px,calc(50vw - 382px))}
 @media(max-width:1199px){:is(#game,#studio-trails) #save-warning:not([hidden]){inset:116px auto auto 5px;width:154px}}
 @media(max-width:780px){:is(#game,#studio-trails) #save-warning:not([hidden]){inset:4px auto auto 4px;width:min(250px,50vw);padding:5px;font-size:12px}}
 `;
 document.head.append(css);
 function fileOf(slot,data){return {format:'asterfall-progress',version:1,slot,data}}
 function download(data,name){
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 // A modal makes the rest of the document inert, including a normal fixed banner.
 function placeWarning(){
  const host=document.querySelector('#lesson-summary[open]')||document.querySelector('#studio-trails[open]')||$('game');
  if(alert.parentElement!==host)host.append(alert)
 }
 const onModal=new MutationObserver(placeWarning);
 function showWarning(){
  alert.hidden=!pending.size;
  if(!pending.size){
   onModal.disconnect();note.textContent='';message.textContent='';
   if(alert.parentElement!==$('game'))$('game').append(alert);
   return
  }
  placeWarning();onModal.observe(document.documentElement,{attributes:true,subtree:true,attributeFilter:['open']});
  note.textContent='Device save failed. Keep this tab open.';
  rescue.onclick=()=>{
   const [slot,raw]=pending.entries().next().value;
   download(fileOf(slot,JSON.parse(raw)),'asterfall-progress.json');
   message.textContent='File ready. Save it to resume later.'
  }
 }
 function saved(slot){
  if(pending.delete(slot))showWarning();
  $('save-status').textContent='Journey saved'
 }
 function failed(slot,raw){
  $('save-status').textContent='Saving unavailable · keep this tab open';
  const first=!pending.has(slot);pending.set(slot,raw);
  if(first)showWarning()
 }
 function snapshot(slot,read){
  const data=pending.has(slot)?JSON.parse(pending.get(slot)):read();
  if(!data)throw Error('No saved journey is available for this mode. Continue your journey first.');
  return fileOf(slot,data)
 }
 function write(storage,slot,raw,valid){
  const previous=storage.getItem(slot);
  if(previous&&previous!==raw&&valid(previous)){
   // Preserve the previous good save. A full device can still replace an existing record.
   try{storage.setItem(slot+'-backup',previous)}catch{}
  }
  storage.setItem(slot,raw)
 }
 function route(data){
  const c=data.campaign;
  return c.heartJourney?'campaign':c.forestQuest?.road?.region==='valley'?'valley':'gorge'
 }
 // If both local copies are unreadable, let the player restore a file
 // before a new adventure can write its first checkpoint.
 let recovering=null;
 function recover(slot,lesson=null){
  let raw,backup;
  try{raw=localStorage.getItem(slot);backup=localStorage.getItem(slot+'-backup')}catch{return false}
  if(raw===null&&backup===null)return false;
  recovering={slot,lesson};
  const dialog=document.createElement('dialog');
  dialog.id='progress-recovery';
  dialog.setAttribute('aria-labelledby','recovery-title');
  dialog.innerHTML='<h2 id="recovery-title">Your adventure needs a backup</h2><p>We couldn’t read the saved progress on this device. Both local copies are untouched.</p><p>Choose a matching progress file or return home.</p><input type="file" accept=".json,application/json" hidden><button type="button" id="recover-file">Restore progress</button> <button type="button" id="recover-home">Return home</button><p role="alert"></p><details><summary>Other options</summary><button type="button" id="recover-copy">Keep a copy of local data</button> <button type="button" id="recover-reset">Start over</button></details>';
  document.body.append(dialog);
  const file=dialog.querySelector('input'),warning=dialog.querySelector('[role=alert]');
  const home=()=>location.replace(lesson?'student.html':'../index.html');
  $('recover-file').onclick=()=>file.click();
  $('recover-home').onclick=home;
  dialog.oncancel=e=>{e.preventDefault();home()};
  file.onchange=async()=>{
   try{
    const chosen=file.files[0];if(!chosen)return;
    if(chosen.size>3000000)throw Error('Choose a progress backup smaller than 3 MB.');
    const data=JSON.parse(await chosen.text());
    if(data?.slot!==slot)throw Error('Choose a backup for this adventure.');
    GameProgress.restoreData(data);
    dialog.close();location.reload()
   }catch(e){warning.textContent=e instanceof SyntaxError?'Choose a readable progress backup.':e.message}
   finally{file.value=''}
  };
  $('recover-copy').onclick=()=>download({slot,raw,backup},'asterfall-unreadable-local-data.json');
  $('recover-reset').onclick=e=>{
   const button=e.currentTarget;
   if(!button.dataset.confirm){
    button.dataset.confirm='yes';button.textContent='Confirm start over';
    warning.textContent='Starting over sets the unreadable data aside and begins a new adventure.';return
   }
   try{
    if(raw!==localStorage.getItem(slot)||backup!==localStorage.getItem(slot+'-backup'))return location.reload();
    const key=slot+'-unreadable-'+Date.now();
    localStorage.setItem(key,JSON.stringify({raw,backup}));
    localStorage.removeItem(slot);localStorage.removeItem(slot+'-backup');
    location.reload()
   }catch{warning.textContent='There isn’t enough space to set your local data aside. Download a copy first.'}
  };
  dialog.showModal();return true
 }
 function checkRoute(file,active,current){
  if(recovering?.slot===file.slot){active=recovering.slot;current=recovering}
  const full=document.documentElement.hasAttribute('data-full-quest');
  const personal=window.ForestAdventure?.slot===main&&full;
  const linked=!!window.ClassJourney?.onRoad;
  if((file.slot===main)!==personal)throw Error('Open the matching adventure before restoring this file.');
  if((personal||linked)&&file.slot!==ForestAdventure.slot)throw Error('This backup belongs to a different adventure or assignment.');
  if(personal||linked){
   const s=file.data,c=s?.campaign;
   const early=s?.adventure==='forest-quest'&&c?.forestQuest?.version===1;
   const late=!s?.adventure&&c?.heartJourney?.quest?.version===1&&Array.isArray(c.heartJourney.completed);
   if(!(early||late)||!!s.lesson!==linked||s.champions||c.playtest)
    throw Error('This backup does not match the Emerald Heart adventure.');
  }
  if(file.slot.startsWith('web-wizardry-assignment-')){
   if(!file.data?.lesson)throw Error('This assignment backup has no lesson.');
   if(file.slot!==active||!current?.lesson)throw Error('Open the matching assignment before restoring its progress.');
   const a=current.lesson,b=file.data.lesson;
   const shape=l=>[l.name,l.route,l.strategy||'auto',l.difficulty,l.pace||'standard',!!l.independentStudy,
    l.questions.map(q=>[q.topic,q.text,q.answers,q.correct,q.explanation,q.standard])];
   if(!Array.isArray(b.questions)||JSON.stringify(shape(a))!==JSON.stringify(shape(b)))
    throw Error('This backup is for a different assignment.');
  }
  if(file.data?.campaign?.heartJourney&&!full)throw Error('Open the full adventure before restoring this journey.')
 }
 window.ProgressCare={main,recover,saved,failed,snapshot,write,checkRoute,route,download,
  unsaved:slot=>pending.get(slot),discard(slot){if(pending.delete(slot))showWarning()}};
})();