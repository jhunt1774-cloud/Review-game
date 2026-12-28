const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,shot,download,upload})=>{
 const lesson={version:1,name:'Math stations',route:'campaign',pace:'standard',difficulty:'beginner',strategy:'auto',
   questions:Array.from({length:70},(_,i)=>({topic:'Math',text:'Station '+(i+1)+'. There are '+(3*(i+2))+' seedlings in 3 equal rows. How many seedlings are in each row?',
    answers:[String(i+4),String(i+2),String(i+1),String(i+7)],correct:1,
    explanation:'Divide the total number of seedlings by the number of rows. The quotient is the number of seedlings in each row.',standard:'6.RP.2'}))};
 assert(Buffer.byteLength(JSON.stringify(lesson))>12000);
 async function open(p,work=lesson){
  await p.goto(origin+'/classroom/student.html');
  await upload(p,'#student-file',work);
  await p.waitForURL('**/adventure.html?**');assert(p.url().length<250,'File payload leaked into URL');
 }
 const p=await page(1280,{reducedMotion:'reduce'});
 await p.addInitScript(()=>{
  const write=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,v){
   if(key.startsWith('web-wizardry-assignment-')||key==='web-wizardry-practice-reports-v1')throw new DOMException('simulated quota','QuotaExceededError');
   return write.call(this,key,v)
  }
 });
 await open(p);await p.click('#begin-chapter');await p.waitForSelector('#trail-walk');
 await p.click('#audio-settings summary');await p.check('#review-mode');await p.click('#audio-settings summary');
 await require('./roadmap-explore.cjs')(p,'m0');await p.waitForSelector('#answers button:enabled');
 await p.locator('#answers button').nth(1).click();
 await p.waitForSelector('#next-question');await shot(p,'assignment-quota');
 const file=await download(p,'#save-warning button',true);
 const slot=file.slot;assert.equal(file.data.qIndex,1);assert.equal(file.data.lesson.questions.length,70);
 assert.equal(file.data.practiceReportRows.length,1);assert.equal(file.data.learning.right,1);
 assert(!await p.evaluate(k=>localStorage.getItem(k),slot));
 await p.click('#audio-settings summary');
 const rows=await download(p,'#practice-report-export',true);assert.equal(rows.attempts.length,1);
 await p.close();
 const q=await page(1366,{reducedMotion:'reduce'});await open(q);await q.waitForSelector('#begin-chapter');
 const snapshot=()=>q.evaluate(()=>GameProgress.exportData());
 assert.equal((await snapshot()).slot,slot);
 await q.evaluate(data=>GameProgress.restoreData(data),file);
 await q.waitForFunction(()=>GameProgress.exportData().data.qIndex===1);
 await q.waitForSelector('#game[data-scene=battle]');await q.waitForTimeout(1400);
 await q.click('#audio-settings summary');
 assert.deepEqual(await download(q,'#practice-report-export',true),rows);
 assert.equal((await snapshot()).data.learning.answered,1);
 assert.equal(await q.evaluate(k=>localStorage.getItem(k),main),null);
 console.log('Recovered',Buffer.byteLength(JSON.stringify(lesson)),'byte assignment on second device with original attempt');
 await q.click('#audio-settings summary');
 const check=await snapshot();assert(check.data.practiceReportRows.length===1);
 await q.evaluate(k=>{localStorage.setItem(k,'{not-json');localStorage.setItem(k+'-backup','{also-bad')},slot);
 await open(q);await q.waitForSelector('#progress-recovery[open]');
 await upload(q,'#progress-recovery input',file);
 await q.waitForSelector('#game[data-scene=battle]');
 const resumed=await snapshot();assert.equal(resumed.data.qIndex,1);assert.deepEqual(resumed.data.practiceReportRows,rows.attempts);
 console.log('Original assignment file + recovery backup repaired the same broken assignment');
 // Pre-upgrade assignments held only the session id and a device-side log.
 const old=structuredClone(file);delete old.data.practiceReportRows;
 const first=rows.attempts[0],later={...first,event:first.session+':2'},other={...first,event:'elsewhere:1',session:'elsewhere'};
 await q.evaluate(({slot,old,log})=>{
  localStorage.setItem('web-wizardry-practice-reports-v1',JSON.stringify(log));
  localStorage.setItem(slot,JSON.stringify(old.data))
 },{slot,old,log:[other,first,first,later]});
 await q.reload();await q.waitForSelector('#game[data-scene=battle]');await q.waitForTimeout(750);
 assert.deepEqual((await snapshot()).data.practiceReportRows,rows.attempts);
 await q.click('#audio-settings summary');assert.deepEqual(await download(q,'#practice-report-export',true),rows);
 await q.evaluate(({slot,old})=>{
  localStorage.removeItem('web-wizardry-practice-reports-v1');
  localStorage.setItem(slot,JSON.stringify(old.data))
 },{slot,old});
 await q.reload();await q.waitForSelector('#game[data-scene=battle]');await q.waitForTimeout(620);
 await q.click('#audio-settings summary');
 assert(await q.isDisabled('#practice-report-export'));
 assert.match(await q.innerText('#practice-result-note'),/older save is missing results/);
 assert.equal((await snapshot()).data.learning.answered,1);
 console.log('Legacy assignment picked up just its own event, and missing history was flagged');
 await q.close();
 const r=await page(1280);
 await open(r,{...lesson,name:'Different math class'});await r.waitForSelector('#begin-chapter');
 const key=await r.evaluate(()=>GameProgress.activeSlot());assert.notEqual(key,slot);
 for(const sample of [file,{...file,slot:key}]){
  const message=await r.evaluate(f=>{try{GameProgress.restoreData(f);return ""}catch(e){return e.message}},sample);
  assert.match(message,/different (assignment|adventure)/);
  assert.equal(await r.evaluate(()=>GameProgress.exportData().data.qIndex),0);
 }
 console.log('Different assignments cannot replace one another');
});