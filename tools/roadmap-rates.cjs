const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,body,shot,download,upload})=>{
 const w=Number(process.argv[2]||1280);
 const quota=process.argv.includes('--quota'),missLast=process.argv.includes('--retry');
 const score=missLast?13:14;
 const p=await page(w,{reducedMotion:'reduce'});
 const snap=()=>p.evaluate(()=>GameProgress.exportData());
 const settings=()=>p.click('#audio-settings summary');
 await p.goto(origin+'/classroom/rates.html');await p.click('#linked-assignment-start:enabled');
 await p.waitForSelector('#begin-chapter');
 const first=await snap();
 assert.equal(first.data.lesson.questions.length,15);
 assert(first.slot.startsWith('web-wizardry-assignment-'));
 assert(await p.evaluate(()=>ForestAdventure.slot===GameProgress.activeSlot()&&!!window.ClassJourney&&typeof ForestLearning.next==='function'&&!!window.HearthvaleActions));
 await p.click('#begin-chapter');await p.waitForSelector('#trail-walk');
 await settings();await p.check('#review-mode');await p.selectOption('#defense-mode','assisted');await settings();
 let corrected=false,completed=false,count=0,walks=0;
 const ready=async()=>p.waitForFunction(()=>['#lesson-summary[open]','#studio-trails[open] section:not([hidden]) button:enabled','body:not(:has(#studio-trails[open])) #trail-cross:not([hidden])','#advance:enabled','#answers button:enabled','#hero-command-menu','#begin-encounter:enabled','#trail-walk:not([data-moving=true])'].find(s=>document.querySelector(s)?.getClientRects().length),null,{timeout:45000}).then(x=>x.jsonValue());
 for(let step=0;step<60;step++){
  const visible=await ready();
  if(visible.includes('lesson-summary')){
   await shot(p,quota?'road-quota-summary':missLast?'road-miss-summary':'rates-summary');
   if(quota){
    const backup=await download(p,'#lesson-summary #save-warning button',true);
    assert.equal(backup.data.learning.answered,15);assert.equal(backup.data.practiceReportRows.length,15);
   }
   const results=await download(p,'#finish-report',true);
   assert.equal(results.attempts.length,15);assert.equal(new Set(results.attempts.map(x=>x.event)).size,15);
   assert.equal(results.attempts.filter(a=>a.correct).length,score);
   assert.equal(results.attempts[0].corrected,true);
   assert(!JSON.stringify(results).includes('answers'));
   const snap15=await snap();assert.equal(snap15.data.learning.answered,15);
   assert.equal(snap15.data.learning.right,score);
   console.log('Lesson completed',w,'score',score,'of',15, 'after',walks,'walks');
   await p.press('#finish-playing','Enter');
   if(await p.isVisible('#studio-trails[open]')){
    if(quota){
     const backup=await download(p,'#studio-trails #save-warning button',true);
     assert.equal(backup.data.learning.answered,15);
     await shot(p,'road-quota');
     await p.evaluate(file=>{
      Storage.prototype.setItem=window.writeOriginal;
      GameProgress.restoreData(file)
     },backup);
     await p.waitForSelector('#studio-trails[open]');await p.waitForTimeout(950);
    }
    if(missLast){
     assert.equal(snap15.data.roadReview.index,14);
     const question=snap15.data.lesson.questions[snap15.data.order[14]];
     await p.reload();await p.waitForSelector('#studio-trails[open]');
     const pending=p.locator('#studio-trails[open] section:not([hidden])');
     await pending.waitFor({state:'visible',timeout:13000});
     assert((await pending.innerText()).includes(question.text),'The missed card was replaced on reload');
     await shot(p,'road-missed-return');
     await pending.locator('button').nth(question.correct).press('Enter');
     await p.waitForTimeout(740);
     const resolved=(await snap()).data;
     assert.equal(resolved.qIndex,15);assert.equal(resolved.learning.right,score);
     assert.equal(resolved.roadReview,undefined);assert.equal(resolved.practiceReportRows[14].corrected,true);
     results.attempts[14].corrected=true;
     console.log('Closing on a missed road question preserved the first try and resumed the correction')
    }
    await p.locator('#study-trail').getByRole('button',{name:/^More\b/}).click();
    const second=await download(p,'#study-tools button:has-text("Download my results")',true);
    assert.deepEqual(second,results);
    await p.reload();await p.waitForSelector('#studio-trails[open]',{timeout:18000});
    const resume=await snap();assert.equal(resume.data.learning.answered,15);assert.equal(resume.data.practiceReportRows.length,15);
    assert(resume.data.campaign.forestQuest.road.done.length>0);
    console.log('Resumed Mill Road after export');
   }
   completed=true;break
  }
  if(visible.includes('trail-cross')){
   await p.click(visible);await p.waitForSelector('#studio-trails[open]');await p.waitForTimeout(950);
   await shot(p,'rates-road');continue
  }
  if(visible.includes('studio-trails')){
   const data=await snap(),s=data.data;
   const q=s.lesson.questions[s.order[s.qIndex]];
   const quiz=p.locator('#studio-trails[open] section:not([hidden])');
   assert((await quiz.innerText()).includes(q.text));
   console.log('Mill Road question',s.qIndex+1);
   await shot(p,'rates-road-question');
   if(quota)await p.evaluate(()=>{
    const write=window.writeOriginal=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
     if(k.startsWith('web-wizardry-assignment-'))throw new DOMException('simulated quota','QuotaExceededError');
     return write.call(this,k,v)
    }
   });
   await quiz.locator('button').nth(missLast?(q.correct+1)%4:q.correct).press('Enter');count++;
   await p.waitForTimeout(390);continue
  }
  if(visible.includes('trail-walk')){
   await p.waitForTimeout(550);
   console.log('Walking',await p.innerText('#trail-heading'));
   if(++walks>11)throw Error('Walk repeated');
   await require('./roadmap-explore.cjs')(p);await p.waitForTimeout(510);continue
  }
  if(visible.includes('begin-encounter')){await p.click(visible);continue}
  if(visible.includes('advance')){
   const win=await snap();console.log('Result',win.data.phase,win.data.campaign.battleNode,win.data.qIndex);
   assert.equal(win.data.phase,'victory');
   await shot(p,'rates-'+win.data.campaign.battleNode);await p.click(visible);await p.waitForTimeout(650);continue
  }
  if(visible.includes('hero-command-menu')){
   await p.locator(visible).getByRole('button',{name:'Attack',exact:true}).click();continue
  }
  const info=await p.evaluate(()=>{const s=ForestFastPlay.state;return [s.practice.question.correct,s.enemyHp,s.qIndex,s.campaign.battleNode,document.querySelector('#ha-intent b')?.textContent]});
  assert.equal(info[2],count);
  if(!count)await shot(p,'rates-start');
  await p.locator('#answers button').nth(corrected?info[0]:(info[0]+1)%4).click();
  if(!corrected){
   await p.waitForSelector('#ha-retry button');
   await p.getByText('Try again',{exact:true}).click();
   await p.locator('#ha-retry .ha-options button').nth(info[0]).click();
   corrected=true;
  }
  await p.waitForSelector('#next-question',{timeout:18000});count++;
  const data=await snap();
  const enemy=data.data.pendingEnemy?.name;
  console.log(w,info[3],count,'HP',data.data.enemyHp,info[4],enemy);
  if(enemy&&enemy!=='Staggered'&&info[4])assert.equal(enemy,info[4]);
  if(count===1){
   await settings();
   const one=await download(p,'#practice-report-export',true);assert.equal(one.attempts.length,1);
   assert.equal(one.attempts[0].corrected,true);await settings();
  }
  if(count===4){
   await settings();await p.check('#study-classic');await settings();
  }
  if(count===8){await settings();await p.uncheck('#study-classic');await settings()}
  await p.click('#next-question');await p.waitForTimeout(380)
 }
 assert(completed);assert.equal(await p.evaluate(k=>localStorage.getItem(k),main),null);
});