const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,body,shot,download,upload})=>{
 const teacher=await page(1366);await teacher.goto(origin+'/index.html');await teacher.click('#teacher-open');
 await teacher.waitForURL('**/classroom/teacher.html');await teacher.waitForTimeout(550);
 // The same local demonstration fixture as teacher-sets-smoke.cjs.
 await teacher.fill('#teacher-code',process.env.ASTERFALL_DEMO_CODE||'2373');await teacher.press('#teacher-code','Enter');
 await teacher.waitForSelector('#portal-qt-results');await shot(teacher,'teacher');
 const lesson={version:1,name:'Unit rates',pace:'standard',difficulty:'beginner',strategy:'auto',
  questions:[{topic:'Math',text:'A cyclist travels 18 km in 3 hours. Jules divides hours by kilometers and labels the result km/hour. What needs correcting?',
   answers:['Multiply kilometers by hours','Divide kilometers by hours to find 6 km/hour','Keep the calculation and change nothing','Subtract hours from kilometers'],correct:1,
   explanation:'Divide 18 kilometers by 3 hours to find 6 kilometers per hour.',standard:'6.RP.2'}]};
 const url=await teacher.evaluate(l=>AssignmentLinks.link(l,location.href),lesson);
 for(const w of [1280,1366]){
  const p=await page(w);
  await p.goto(origin+'/index.html');await p.click('#load-lesson');await p.waitForURL('**/classroom/student.html');
  await p.waitForSelector('#class-home');
  await p.waitForFunction(()=>typeof document.querySelector('#student-file')?.onchange==='function');
  await upload(p,'#student-file',{...lesson,route:'campaign'});
  await p.waitForURL('**/adventure.html?**');await p.waitForSelector('#begin-chapter');
  const slot=await p.evaluate(()=>GameProgress.activeSlot());
  assert(slot.startsWith('web-wizardry-assignment-'));assert.notEqual(slot,main);
  await p.click('#begin-chapter');await p.waitForSelector('#trail-walk');
  await p.click('#audio-settings summary');await p.check('#review-mode');await p.click('#audio-settings summary');
  await require('./roadmap-explore.cjs')(p,'m0');await p.waitForSelector('#answers button:enabled');await p.waitForTimeout(420);
  await shot(p,'unit-rates');
  const rects=await p.evaluate(()=>['#combat-arts','#party .party-card','#question-panel','.enemy-label','#battle-insight','#heroes .hero'].map(sel=>{
   const e=document.querySelector(sel);if(!e)return null;
   const {x,y,width,height}=e.getBoundingClientRect();return [sel,x,y,width,height]
  }));console.log('layout',w,rects.slice(0,3));
  const overlap=([,x,y,w,h],[,a,b,c,d])=>x<a+c&&x+w>a&&y<b+d&&y+h>b;
  for(const r of rects.slice(1))if(r&&r[3])assert(!overlap(rects[0],r),r[0]+' overlap');
  await p.evaluate(()=>{
   document.querySelector('#question').style.setProperty('font-size','24px','important');
   for(const a of document.querySelectorAll('#answers button'))a.style.setProperty('font-size','18px','important')
  });
  await p.waitForTimeout(350);await shot(p,'enlarged-lesson');
  const fit=await p.evaluate(()=>{
   const rect=el=>el.getBoundingClientRect(),arts=rect(document.querySelector('#combat-arts')),panel=rect(document.querySelector('#question-panel'));
   const cards=Array.from(document.querySelectorAll('#party .party-card'));
   const choices=Array.from(document.querySelectorAll('#answers button'));
   return {large:getComputedStyle(document.querySelector('#question')).fontSize==='24px'&&getComputedStyle(choices[0]).fontSize==='18px',
    labels:cards.length===4&&cards.every(c=>(rect(c).top>=arts.bottom||rect(c).bottom<=arts.top)&&rect(c).bottom<panel.top)&&arts.bottom<=panel.top+1,buttons:choices.length===4&&choices.every(c=>rect(c).top>=panel.top&&rect(c).bottom<=innerHeight&&c.scrollWidth<=c.clientWidth+1&&c.scrollHeight<=c.clientHeight+1)}
  });
  console.log('large text',w,fit);assert(fit.labels&&fit.buttons&&fit.large);
  await p.evaluate(()=>document.querySelectorAll('#question,#answers button').forEach(el=>el.style.removeProperty('font-size')));
  await p.locator('#combat-arts button:enabled').first().click({timeout:3000});
  await p.locator('#answers button').nth(0).click();await p.waitForSelector('#ha-retry button');
  await p.click('#audio-settings summary');
  assert(await p.isVisible('#practice-report-export'));await shot(p,'student-results');
  const report=await download(p,'#practice-report-export',true);
  assert.equal(report.attempts.length,1);assert.equal(report.attempts[0].correct,false);
  assert(!JSON.stringify(report).includes('cyclist'));assert(!JSON.stringify(report).includes('answers'));
  await p.click('#audio-settings summary');
  await p.getByText('Try again',{exact:true}).click();await p.locator('#ha-retry .ha-options button').nth(1).click();
  await p.click('#next-question');await p.waitForSelector('#lesson-summary[open]');
  await shot(p,'assignment-complete');
  const updated=await download(p,'#finish-report',true);
  assert.equal(updated.attempts.length,1);assert.equal(updated.attempts[0].event,report.attempts[0].event);
  assert.equal(updated.attempts[0].correct,false);assert.equal(updated.attempts[0].corrected,true);
  const backup=await p.evaluate(()=>GameProgress.exportData());
  assert.equal(backup.data.learning.answered,1);assert.equal(backup.data.learning.right,0);
  await p.press('#finish-playing','Enter');await p.waitForSelector('#lesson-summary',{state:'hidden'});
  await p.goto(url);await p.waitForSelector('#linked-assignment-continue:enabled');
  await p.click('#linked-assignment-continue');await p.waitForURL('**/adventure.html?**');
  await p.waitForFunction(()=>window.GameProgress?.activeSlot()?.startsWith('web-wizardry-assignment-'));
  const again=await p.evaluate(()=>GameProgress.exportData());
  assert.equal(again.slot,slot);assert.equal(again.data.qIndex,1);
  assert.equal(again.data.practiceReportRows[0].corrected,true);
  console.log('file to link resume and first-attempt scoring',w);
  if(w===1280){
   await teacher.click('#portal-qt-results');
   await teacher.waitForSelector('#workspace-report-files');
   const send=async (report,n)=>{
    await upload(teacher,'#workspace-report-files',report);
    await teacher.waitForFunction(n=>document.getElementById('workspace-result-status').textContent.startsWith(n+' new attempts'),n)
   };
   await send(report,1);await send(updated,0);await send(updated,0);
   const summary=await teacher.innerText('#workspace-overview');
   assert(summary.includes('0 of 1 correct')&&summary.includes('1 corrected'),summary);
   console.log('teacher import',summary);await shot(teacher,'teacher-results');
   await teacher.reload();await teacher.waitForTimeout(200);
   const attempts=await teacher.evaluate(()=>JSON.parse(localStorage.getItem('web-wizardry-teacher-workspace-v1')).reports);
   assert.equal(attempts.length,1);assert.equal(attempts[0].corrected,true)
  }
  await p.close()
 }
});