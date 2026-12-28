const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,shot})=>{
 const results=[];
 for(const manual of [false,true]){
  const w=manual?1366:1280,p=await page(w,{reducedMotion:'reduce'});
  await p.goto(origin+'/classroom/quest-preview.html');await p.waitForSelector('#trail-walk');
  const ember=await p.evaluate(()=>{
   const s=structuredClone(ForestFastPlay.state),c=s.campaign,old=HeartLegends.collect;
   const max=ForestAdventure.health(s).heroes.map(h=>h.max);
   c.equipmentLoot.owned.push('frost-lantern');c.equipmentLoot.loadouts[3].weapon='frost-lantern';s.enemyHp=113;
   try{
    // Spend the separate two Mending Echo charges so only the relic heal is measured.
    RoleMastery.defaults(c).mends=2;
    HeartLegends.collect=()=>Array(8);
    function tryMend(hp,damage=15,skill=true){
     s.hp=hp.slice();
     const hit=EquipmentEffects.attack(s,3,damage,skill,max[3],113,{});
     return [s.hp.map((x,i)=>x-hp[i]),hit.labels.filter(x=>x.includes('EMBER MEND'))]
    }
    return {max,lowest:tryMend([Math.ceil(max[0]*.68),Math.ceil(max[1]*.55),Math.ceil(max[2]*.63),max[3]]),
     down:tryMend([0,max[1]-1,max[2],max[3]]),full:tryMend(max),miss:tryMend([1,2,3,max[3]],0),basic:tryMend([1,2,3,max[3]],15,false)}
   }finally{HeartLegends.collect=old}
  });
  console.log('Ember Mend',w,ember);
  assert.deepEqual(ember.lowest,[[0,3,0,0],['EMBER MEND +3']]);
  assert.deepEqual(ember.down,[[0,1,0,0],['EMBER MEND +1']]);
  for(const k of ['full','miss','basic'])assert.deepEqual(ember[k],[[0,0,0,0],[]]);
  await p.click('#audio-settings summary');await p.check('#review-mode');await p.selectOption('#defense-mode','assisted');
  await p.locator('#study-classic').setChecked(manual);
  await p.click('#audio-settings summary');await require('./roadmap-explore.cjs')(p,'m0');
  const rows=[];let missed;
  for(let n=0;n<=13;n++){
   await p.waitForFunction(()=>['#answers button:enabled','#hero-command-menu'].some(s=>document.querySelector(s)?.getClientRects().length),null,{timeout:20000});
   if(await p.isVisible('#hero-command-menu'))await p.locator('#hero-command-menu').getByRole('button',{name:'Attack',exact:true}).click();
   await p.waitForSelector('#answers button:enabled');
   // Keep the encounter alive so fourteen inputs exercise the same foe and defense.
   const a=await p.evaluate(()=>{
    const s=ForestFastPlay.state;
    s.hp=ForestAdventure.health(s).heroes.map(h=>h.max);s.enemyHp=113;
    return {n:s.qIndex,question:s.practice.question,retry:!!s.practice.retry,runes:s.campaign.runes}
   });
   assert.equal(a.n,n);assert.equal(a.retry,n===13);if(n===10)missed=a.question;
   if(n===13)assert.deepEqual(a.question,missed);
   const answer=a.question.correct;
   await p.locator('#answers button').nth(n===10?(answer+1)%4:answer).click();
   await p.waitForSelector(n===10?'#ha-retry button':'#next-question',{timeout:18000});
   if(n===10)assert(!await p.isVisible('#next-question'),'Only the retry choices should be active');
   const r=await p.evaluate(()=>{
    const s=ForestFastPlay.state;
    return {damage:113-s.enemyHp,streak:s.campaign.studyChain,runes:s.campaign.runes,due:s.studyRetry?.[0]?.due,extra:s.extraPractice||0,feedback:document.getElementById('feedback').textContent}
   });
   assert.equal(r.streak,n<10?n+1:n-10);
   assert.equal(r.runes-a.runes,n===9?1:0);
   assert.equal(r.due,n>=10&&n<13?13:undefined);
   assert.equal(r.extra,n===13?1:0);
   if(n===4)assert.match(r.feedback,/Five in a row.*\+12/);
   if(n===9)assert.match(r.feedback,/Ten in a row.*\+1.*\+12/);
   if(n===13)assert.match(r.feedback,/Second try.*\+8/);
   if(n===10){
    assert.equal(r.damage,0);
    await p.getByText('Try again',{exact:true}).click();
    const first=await p.evaluate(()=>{const s=ForestFastPlay.state;return [s.qIndex,s.correct,s.wrong,s.xp,s.gold,s.campaign.runes]});
    await p.keyboard.press(String(answer+1));
    await p.waitForSelector('#next-question');
    const after=await p.evaluate(()=>{const s=ForestFastPlay.state;return [s.qIndex,s.correct,s.wrong,s.xp,s.gold,s.campaign.runes]});
    assert.deepEqual(after,first,'An immediate practice retry cannot record another answer')
   }
   if([4,9,10,13].includes(n))console.log('milestone',w,n,r.feedback.slice(0,70),r.damage,r.due);
   delete r.feedback;rows.push(r);
   if(n===13)await shot(p,'reviewed');else await p.click('#next-question')
  }
  results.push(rows);await p.close()
 }
 assert.deepEqual(results[1],results[0]);
 console.log('Automatic and manual study turns have the same rewards and review schedule')
});