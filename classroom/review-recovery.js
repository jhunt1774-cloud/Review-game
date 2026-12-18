(()=>{
 const $=id=>document.getElementById(id),key='fp-review-draft-v1';
 let pending=null,previous='',openDraft,started=false;
 const fingerprint=d=>JSON.stringify([d.name,d.difficulty,d.pace,d.questions.map(q=>[q.topic,q.text,q.answers,q.correct,q.explanation])]);
 function note(text){$('recover-note').textContent=text}
 function clear(){
  localStorage.removeItem(key);pending=null;$('recover-actions').hidden=true
 }
 function track(d,saved){
  if(!started||pending)return;
  try{
   const stamp=fingerprint(d);
   if(!d.questions.length||saved&&stamp===fingerprint(saved)){
    previous=stamp;clear();note(TeacherSetLibrary.backupNeeded());return
   }
   if(previous===stamp||!validLesson(d))return;
   localStorage.setItem(key,JSON.stringify(d));previous=stamp;
   note('Draft saved in this browser. '+TeacherSetLibrary.backupNeeded())
  }catch{note('Draft storage unavailable. Export your review before leaving.')}
 }
 function init({open}){
  const bar=document.createElement('div');bar.id='recovery-bar';
  bar.innerHTML='<small role="status" id="recover-note"></small> <span hidden id="recover-actions"><button id="recover-open">Recover draft</button><button id="recover-dismiss">Discard draft</button></span>';
  $('quick-teach').prepend(bar);openDraft=open;started=true;
  try{
   const d=JSON.parse(localStorage.getItem(key));
   if(validLesson(d)){
    pending=d;$('recover-actions').hidden=false;
    note('Unsaved review available · '+d.name+' · '+d.questions.length+' questions')
   }else note(TeacherSetLibrary.backupNeeded())
  }catch{note('Could not read draft storage.')}
  $('recover-open').onclick=()=>{
   if(TeacherMode.current().questions.length&&!confirm('Replace the open draft with this recovered review?'))return;
   const d=pending;pending=null;$('recover-actions').hidden=true;openDraft(d)
  };
  $('recover-dismiss').onclick=()=>{if(confirm('Discard the recovery copy?')){clear();note('');track(TeacherMode.current())}};
  $('qt-name').addEventListener('input',()=>track(TeacherMode.current()));
  $('review-backup').addEventListener('click',()=>{if(!pending)note('Keep your downloaded backup somewhere safe.')});
 }
 window.ReviewRecovery={init,track}
})();
