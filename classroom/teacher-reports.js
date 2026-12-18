// Local practice evidence only. No student names, question text or answer keys are collected.
(()=>{'use strict';const KEY='web-wizardry-practice-reports-v1',MAX=2000;
const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY));return Array.isArray(v)?v.filter(valid).slice(-MAX):[];}catch{return [];}};
function valid(r){return r&&typeof r.session==='string'&&r.session.length<=80&&typeof r.event==='string'&&r.event.length<=120&&typeof r.lesson==='string'&&r.lesson.length<=100&&typeof r.topic==='string'&&r.topic.length<=80&&typeof r.standard==='string'&&r.standard.length<=80&&typeof r.version==='string'&&r.version.length<=20&&typeof r.correct==='boolean'&&typeof r.at==='string'&&!Number.isNaN(Date.parse(r.at));}
function persist(rows){try{localStorage.setItem(KEY,JSON.stringify(rows.slice(-MAX)));}catch{}}
function download(){
 const student=document.documentElement.dataset.portal==='student';
 let session;
 if(student){try{session=window.GameProgress?.exportData()?.data?.practiceReportId}catch{/* No active save yet. */}}
 const rows=read().filter(r=>!student||session&&r.session===session);
 if(student&&!rows.length){
  document.getElementById('practice-result-note').textContent='Open your assignment and answer a question to download its results.';
  return;
 }
 const blob=new Blob([JSON.stringify({format:'asterfall-practice-report',version:1,attempts:rows},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=student?'practice-'+session.slice(0,8)+'.json':'asterfall-practice-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
window.TeacherReports={record(state,q,correct){if(state?.lesson?.independentStudy||!state?.lesson||state.campaign?.playtest||window.GamePlaytest?.active())return;if(!state.practiceReportId)state.practiceReportId=crypto.randomUUID();state.practiceReportSequence=(Number.isInteger(state.practiceReportSequence)?state.practiceReportSequence:0)+1;const r={session:state.practiceReportId,event:state.practiceReportId+':'+state.practiceReportSequence,lesson:String(state.lesson.name).slice(0,100),topic:String(q.topic||'Unspecified').slice(0,80),standard:String(q.standard||'Not tagged').slice(0,80),version:String(q.standardMeta?.version||'Unspecified').slice(0,20),correct:correct===true,at:new Date().toISOString()};if(valid(r)){const rows=read();rows.push(r);persist(rows);if(document.getElementById('practice-report-export'))document.getElementById('practice-report-export').hidden=false;return r.event;}},
markCorrected(event){
 if(!event)return;
 const rows=read(),row=rows.find(r=>r.event===event);
 if(row&&!row.correct){row.corrected=true;persist(rows)}
},read,download,validateReport(value){if(!value||value.format!=='asterfall-practice-report'||value.version!==1||!Array.isArray(value.attempts)||value.attempts.length>MAX||!value.attempts.every(valid))throw Error('Choose a valid game practice report with up to 2,000 attempts.');return value.attempts.map(r=>({session:r.session,event:r.event,lesson:r.lesson,topic:r.topic,standard:r.standard,version:r.version,correct:r.correct,at:r.at,...(!r.correct&&r.corrected===true?{corrected:true}:{})}));},summary(rows){const groups=new Map();for(const r of rows){if(!valid(r))continue;const key=JSON.stringify([r.topic,r.standard,r.version]);if(!groups.has(key))groups.set(key,{topic:r.topic,standard:r.standard,version:r.version,attempts:0,correct:0});const g=groups.get(key);g.attempts++;if(r.correct)g.correct++;}return [...groups.values()].map(g=>({...g,accuracy:Math.round(g.correct/g.attempts*100)}));}};
const button=document.createElement('button');button.id='practice-report-export';button.type='button';button.textContent='Download practice report';button.hidden=!read().length;button.onclick=download;if(document.documentElement.dataset.portal==='student'){
 const note=document.createElement('span');note.id='practice-result-note';note.setAttribute('role','status');
 button.textContent='Download my results';
 document.querySelector('footer')?.append(note)
}
document.querySelector('footer')?.append(button);
})();
