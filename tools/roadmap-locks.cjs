// Exercise the common gate controls with throwaway copies of a real save.
require('./roadmap-browser.cjs')(async({page,origin,assert,shot})=>{
 for(const w of [1280,1366]){
  const p=await page(w,{reducedMotion:w===1280?'reduce':'no-preference'});
  await p.goto(origin+'/index.html');await p.click('#heart-journey');await p.waitForSelector('#trail-walk');
  const open=async id=>p.evaluate(id=>{
   const s=window.lockTestSave??=structuredClone(GameProgress.exportData().data);
   SequenceLock.open(s,{world(){},save(){}},{id});
   return [s.xp,s.gold,s.campaign.runes,s.qIndex,s.correct,s.wrong,s.campaign.completed.length]
  },id);
  const panel=p.locator('#sequence-lock'),status=panel.locator('[role=status]');
  const press=label=>panel.getByRole('button',{name:label,exact:true}).click();
  const answers={
   'crypt-runes':'URDU','amber-hollow-puzzle':'DLRD','frostmine-lock':'RDLR',
   'clockwork-garden-puzzle':'URDL','lantern-grotto-puzzle':'LURL'
  };
  const patterns=new Set();
  for(const id of ['crypt-runes','amber-hollow-puzzle','frostmine-lock','clockwork-garden-puzzle','lantern-grotto-puzzle']){
   const before=await open(id);
   const pattern=Array.from(answers[id],k=>({U:'Up',R:'Right',D:'Down',L:'Left'})[k]+' rune');
   patterns.add(pattern.join());
   assert.equal(await panel.locator('.lock-runes .lit').count(),0);
   assert(!await panel.locator('#lock-tip').isVisible());await press('Clue');
   assert(await panel.locator('#lock-tip').isVisible());
   await press(pattern[1]);assert.match(await status.innerText(),/Your marks/);
   await press('Undo');assert.match(await status.innerText(),/Choose four/);
   for(let i=0;i<3;i++){await press(pattern[1]);assert.match(await status.innerText(),/Your marks/)}
   await press(pattern[1]);assert.match(await status.innerText(),/Still locked/);
   assert.equal(await panel.locator('.lock-runes button:enabled').count(),4);
   if(id==='frostmine-lock')await shot(p,'mine-puzzle');
   assert(await panel.evaluate(el=>el.scrollHeight<=el.clientHeight+1&&getComputedStyle(el.querySelector('.lock-runes')).display==='grid'));
   assert(await panel.locator('.lock-runes button').evaluateAll(bb=>bb.every(b=>b.clientWidth>=44&&b.clientHeight>=38)));
   for(const key of pattern){
    if(w===1280)await p.keyboard.press('Arrow'+key.split(' ')[0]);else await press(key)
   }
   assert.match(await status.innerText(),/XP/);
   await press('Continue');const after=await open(id);
   assert.deepEqual(after,before.map((k,i)=>i===0?k+45:i===1?k+10:i===2||i===6?k+1:k));
   for(const key of pattern)await press(key);
   assert(!/XP/.test(await status.innerText()));await press('Continue');
   assert.deepEqual(await open(id),after);
   await p.keyboard.press('Escape');await p.waitForSelector('#sequence-lock',{state:'hidden'});
   console.log(w,id,pattern.join(' · '),'one reward')
  }
  assert.equal(patterns.size,5);await p.close()
 }
});
