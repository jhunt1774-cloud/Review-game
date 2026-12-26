// Keep only the current assignment's attempts with its progress backup.
// The device log still supports existing saves and the teacher's offline imports.
(() => {
 'use strict';
 const KEY='web-wizardry-practice-reports-v1',MAX=2000;
 const student=document.documentElement.dataset.portal==='student';
 const $=id=>document.getElementById(id);
 let active=null,completion=null;
 function valid(r){
  const field=(value,limit)=>typeof value==='string'&&value.length<=limit;
  return !!r&&field(r.session,80)&&field(r.event,120)&&field(r.lesson,100)&&field(r.topic,80)
   &&field(r.standard,80)&&field(r.version,20)&&typeof r.correct==='boolean'
   &&typeof r.at==='string'&&!Number.isNaN(Date.parse(r.at))
 }
 function clean(r){
  const {session,event,lesson,topic,standard,version,correct,at}=r;
  return {session,event,lesson,topic,standard,version,correct,at,...(!correct&&r.corrected===true?{corrected:true}:{})}
 }
 function read(){
  try{const v=JSON.parse(localStorage.getItem(KEY));return Array.isArray(v)?v.filter(valid).slice(-MAX).map(clean):[]}
  catch{return []}
 }
 function persist(rows){
  try{localStorage.setItem(KEY,JSON.stringify(rows.slice(-MAX)))}
  catch{note.textContent='Device report storage is full. Download your results before closing this tab.'}
 }
 function eligible(s){
  return !!s?.lesson&&!s.lesson.independentStudy&&!s.champions&&!s.campaign?.playtest&&!window.GamePlaytest?.active()
 }
 function recoverRows(s){
  if(!s?.lesson||s.practiceReportRows!==undefined||!s.practiceReportId)return;
  // A device can hold multiple assignments and later attempts than this
  // checkpoint. Only carry the events for the saved part of this session.
  const prefix=s.practiceReportId+':',name=String(s.lesson.name).slice(0,100);
  const limit=Math.min(s.practiceReportSequence??s.learning?.answered??0,s.lesson.questions.length);
  const events=new Map();
  for(const r of read()){
   if(r.session!==s.practiceReportId||r.lesson!==name||!r.event.startsWith(prefix))continue;
   const n=Number(r.event.slice(prefix.length));
   if(!Number.isInteger(n)||n<1||n>limit)continue;
   const first=events.get(n);
   if(!first)events.set(n,r);
   else if(!first.correct&&r.corrected)first.corrected=true
  }
  s.practiceReportRows=Array.from(events).sort(([a],[b])=>a-b).map(([,r])=>r);
 }
 function connect(s){
  if(active!==s){note.textContent='';completion=null}
  active=eligible(s)?s:null;
  if(active){
   recoverRows(s);
   const rows=Array.isArray(s.practiceReportRows)?s.practiceReportRows:[];
   s.practiceReportRows=rows.filter(r=>valid(r)&&r.session===s.practiceReportId).slice(-500).map(clean)
  }
  refresh()
 }
 function refresh(){
  const rows=active?.practiceReportRows||[];
  panel.hidden=!student||!active;
  button.disabled=!rows.length;
  if(!active)return;
  const count=active.learning?.answered??rows.length,limit=active.lesson.questions.length;
  const line=(count>=limit?'Assignment complete':'Assignment')+' · '+count+' / '+limit+' answered';
  progress.textContent=line+(count>rows.length?' · '+rows.length+' attempts available on this device':'');
  if(count>rows.length)note.textContent='This older save is missing results. Download the earlier results from the original browser if available.';
  else if(!rows.length)note.textContent='Answer a question to download your results.';
  else if(note.textContent.startsWith('Answer a question'))note.textContent=''
 }
 function record(s,q,correct){
  if(!eligible(s))return;
  if(s!==active)connect(s);
  if(!s.practiceReportId)s.practiceReportId=crypto.randomUUID();
  const rows=s.practiceReportRows;
  const n=s.practiceReportSequence=Math.max(Number.isInteger(s.practiceReportSequence)?s.practiceReportSequence:0,rows.length,(s.learning?.answered||1)-1)+1;
  const r={session:s.practiceReportId,event:s.practiceReportId+':'+n,lesson:String(s.lesson.name).slice(0,100),
   topic:String(q.topic||'Unspecified').slice(0,80),standard:String(q.standard||'Not tagged').slice(0,80),
   version:String(q.standardMeta?.version||'Unspecified').slice(0,20),correct:correct===true,at:new Date().toISOString()};
  if(!valid(r))return;
  rows.push(r);persist([...read().filter(a=>a.event!==r.event),r]);refresh();
  if(student&&s.learning?.answered===s.lesson.questions.length)completion=s;
  return r.event
 }
 function markCorrected(event){
  if(!event)return;
  const row=active?.practiceReportRows?.find(r=>r.event===event);
  if(row&&!row.correct)row.corrected=true;
  const rows=read(),stored=rows.find(r=>r.event===event);
  if(stored&&!stored.correct){stored.corrected=true;persist(rows)}
 }
 function download(){
  const rows=student?active?.practiceReportRows||[]:read();
  if(student&&!rows.length){note.textContent='Open your assignment and answer a question first.';return}
  const filename=student?'practice-'+active.practiceReportId.slice(0,8)+'.json':'asterfall-practice-report.json';
  ProgressCare.download({format:'asterfall-practice-report',version:1,attempts:rows.map(clean)},filename);
  note.textContent='Results downloaded. Share the file with your teacher.';
  if(dialog.open)receipt.textContent=note.textContent
 }
 function validateReport(value){
  if(value?.format!=='asterfall-practice-report'||value.version!==1||!Array.isArray(value.attempts)
    ||value.attempts.length>MAX||!value.attempts.every(valid))throw Error('Choose a valid game practice report with up to 2,000 attempts.');
  return value.attempts.map(clean)
 }
 function summary(rows){
  const groups=new Map();
  for(const r of rows){
   if(!valid(r))continue;
   const key=JSON.stringify([r.topic,r.standard,r.version]);
   if(!groups.has(key))groups.set(key,{topic:r.topic,standard:r.standard,version:r.version,attempts:0,correct:0});
   const g=groups.get(key);g.attempts++;if(r.correct)g.correct++
  }
  return [...groups.values()].map(g=>({...g,accuracy:Math.round(g.correct/g.attempts*100)}))
 }
 const panel=document.createElement('section');panel.id='assignment-results';panel.hidden=true;
 panel.innerHTML='<strong></strong><button id="practice-report-export" type="button">Download my results</button><span id="practice-result-note" role="status"></span>';
 const progress=panel.firstChild,button=panel.querySelector('button'),note=panel.lastChild;
 button.onclick=download;$('audio-settings').querySelector('.audio-panel').prepend(panel);
 const dialog=document.createElement('dialog');dialog.id='lesson-summary';dialog.setAttribute('aria-labelledby','lesson-heading');
 dialog.innerHTML='<h2 id="lesson-heading">Assignment complete</h2><p></p><p>Further practice won’t change your score. You can also download these results from Settings.</p><button type="button" id="finish-report">Download my results</button> <button type="button" id="finish-playing">Keep playing</button><p role="status"></p>';
 const receipt=dialog.lastChild;
 $('game').append(dialog);
 $('finish-report').onclick=download;$('finish-playing').onclick=()=>dialog.close();
 const css=document.createElement('style');css.textContent=`
 #game #assignment-results:not([hidden]){display:grid;gap:6px;grid-column:1/-1;padding:10px;background:#21463d;border-radius:9px;font:600 14px/1.35 system-ui;color:#fff1cb}
 #game #assignment-results[hidden],#game #lesson-summary:not([open]){display:none!important}
 #game #lesson-summary{position:fixed;inset:0;margin:auto;width:min(92vw,480px);max-height:85dvh;overflow:auto;padding:24px;background:linear-gradient(145deg,#204238,#0a2225);color:#fff4de;border:1px solid #ebc478;border-radius:18px;font:16px/1.5 system-ui}
 #game #lesson-summary h2{font:700 28px Georgia;color:#ffe3a4;margin:0}
 #game #lesson-summary p{margin:12px 0}
 #game #lesson-summary::backdrop{background:#031213ac}
 #game :is(#lesson-summary,#assignment-results) button{padding:10px 14px;min-height:40px;margin:2px;border:1px solid #86baa5;border-radius:9px;background:#1b4238;color:#fff4df;font:700 15px system-ui}
 #game :is(#finish-report,#practice-report-export):enabled{color:#152d26!important;background:#ffe1a0!important;opacity:1!important;border-color:#edc783!important}
 #game :is(#lesson-summary,#assignment-results) button:focus-visible{outline:3px solid white;outline-offset:2px}
 `;document.head.append(css);
 function finish(s){
  if(!s||completion!==s||s!==active||dialog.open)return;
  completion=null;
  dialog.querySelector('p').textContent=s.learning.right+' of '+s.learning.answered+' correct on the first try.';
  dialog.querySelectorAll('p')[1].textContent='Further practice won’t change your score. '+($('studio-trails')?.open?
   'For another copy on the road, choose More → Download my results.':'You can also download these results from Settings.');
  if(s.practiceReportRows.length<s.learning.answered){
   dialog.querySelectorAll('p')[1].textContent+=' Only '+s.practiceReportRows.length+' attempts are available in this copy. Check the original browser for older results.'
  }
  $('finish-playing').textContent=s.roadReview?'Try again for practice':'Keep playing';
  receipt.textContent='';dialog.showModal();$('finish-report').focus();
  return new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}))
 }
 window.TeacherReports={connect,recoverRows,record,markCorrected,read,download,validateReport,summary,finish};
})();