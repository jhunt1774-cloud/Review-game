'use strict';
const run=require('./roadmap-browser.cjs'),explore=require('./roadmap-explore.cjs');
run(async({page,origin,assert,shot,download})=>{
 for(const w of [1280,1366]){
  const p=await page(w,{reducedMotion:w===1280?'reduce':'no-preference'});
  await p.goto(origin+'/classroom/quest-preview.html?perf=1');
  await p.waitForSelector('#trail-walk');await p.waitForSelector('#forest-map[data-art=painted]');
  await p.waitForTimeout(420);
  const settings=()=>p.click('#audio-settings summary');
  await settings();await p.waitForSelector('#device-report');await shot(p,'device');
  const stats=await download(p,'#device-report');
  assert.deepEqual(Object.keys(stats).sort(),['version','viewport','frames','readyMs','frameP95Ms','over50Ms','inputs','inputMedianMs','inputP95Ms','jsHeapMiB'].sort());
  assert(stats.readyMs>0&&stats.frames>0&&stats.inputs>0);
  await p.check('#review-mode');await p.selectOption('#defense-mode','assisted');
  await settings();await explore(p,'m0');await p.waitForSelector('#answers button:enabled');
  const roster=await p.evaluate(()=>{
   const s=ForestFastPlay.state;
   return RosterSystem.members.map(m=>{const c={activeRoster:[...s.campaign.activeRoster]};c.activeRoster[m.role]=m.id;
    return [m.id,HeartArts.technique({campaign:c},m.role).id]})
  });
  assert.equal(roster.length,16);for(const [a,b] of roster)assert.equal(a,b);
  // Run the live selection and answer path with a charged first turn.
  const before=await p.evaluate(()=>{
   const s=ForestFastPlay.state,c=s.campaign;
   c.focus=3;HeartBattle.paint(s);
   return {actor:s.actor,hero:c.activeRoster[s.actor],correct:s.practice.question.correct,question:s.qIndex,
      right:s.correct,wrong:s.wrong,hp:s.enemyHp,focus:c.focus}
  });
  const charge=p.locator('#combat-arts [data-art="1"]');
  await charge.press('Enter');assert.equal(await charge.getAttribute('aria-pressed'),'true');
  await p.waitForTimeout(250);await shot(p,'technique');
  const failures=await p.evaluate(()=>[...document.querySelectorAll('#combat-arts button')].filter(b=>{
   const r=b.getBoundingClientRect(),q=document.getElementById('question-panel').getBoundingClientRect();
   return b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1||r.bottom>q.top+1||r.left<0||r.right>innerWidth
  }).map(b=>b.textContent));
  assert.deepEqual(failures,[]);
  const wrong=w===1366,answer=wrong?(before.correct===0?1:0):before.correct;
  await p.locator('#answers button').nth(answer).click();
  await p.waitForSelector(wrong?'#ha-retry:not([hidden])':'#next-question',{timeout:15000});
  const after=await p.evaluate(()=>{
   const s=ForestFastPlay.state,c=s.campaign;
   return {right:s.correct,wrong:s.wrong,question:s.qIndex,focus:c.focus,hp:s.enemyHp,exposed:c.roleExpose,move:s.pendingEnemy?.name}
  });
  assert.equal(after.question,before.question+1);
  assert.equal(after.right,before.right+Number(!wrong));assert.equal(after.wrong,before.wrong+Number(wrong));
  if(wrong){
   assert.equal(after.focus,3);assert.equal(before.hp,after.hp);assert(!after.exposed)
  }else{
   assert.equal(after.focus,1);assert(after.hp<before.hp);
   if(before.hero==='thorin')assert.equal(after.exposed,1)
  }
  await p.reload();await p.waitForFunction(()=>ForestFastPlay.state?.qIndex>=1);
  const restored=await p.evaluate(()=>{const s=ForestFastPlay.state;return [s.correct,s.wrong,s.campaign.focus,s.enemyHp,s.campaign.roleExpose]});
  assert.deepEqual(restored,[after.right,after.wrong,after.focus,after.hp,after.exposed]);
  console.log(w,before.hero,after);
  await p.goto(origin+'/classroom/quest-preview.html');await p.waitForFunction(()=>!!window.HeartArts);
  assert.equal(await p.locator('#device-check').count(),0);await p.close()
 }
});
