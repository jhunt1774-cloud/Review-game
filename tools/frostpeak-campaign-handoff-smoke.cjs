const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

require('./browser-harness.cjs')(async ({send,evaluate,wait,errors,missing,root}) => {
  const base = 'http://127.0.0.1:8138'+(process.env.SITE_PREFIX||'/');
  const previewKey = 'web-wizardry-frostpeak-walk-v1';
  const seed = await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    if(location.pathname.endsWith('/frostpeak-walk.html')) {
      localStorage.setItem(${JSON.stringify(previewKey)},JSON.stringify({area:'mine',x:.499,y:.175,
        expedition:{journal:true,mineSurveyed:true,mineLead:'shelter',vaultSurveyed:true,prismAligned:true}}));
      localStorage.setItem('web-wizardry-v1','existing-campaign');
    }`});
  await send('Page.navigate',{url:base+'frostpeak-walk.html?area=mine'});
  await wait(`document.querySelector('#location')?.textContent==='Vault door'`);
  await send('Page.removeScriptToEvaluateOnNewDocument',seed);
  await evaluate(`document.querySelector('#expedition-interact').click();
    document.querySelector('#expedition-actions a').click();`);
  await wait(`document.readyState==='complete' && !!window.TeacherPlaytestUI`);
  await evaluate(`{
    const original=GameDiagnostics.report.bind(GameDiagnostics);
    window.frostpeakDiagnostics=[];
    GameDiagnostics.report=error=>{frostpeakDiagnostics.push(error?.stack||String(error));original(error);};
  }`);
  const preview = await evaluate(`localStorage.getItem(${JSON.stringify(previewKey)})`);
  assert.equal(JSON.parse(preview).expedition.prismAligned,true);
  assert.match(await evaluate('location.search'),/playtest=frostpeak-vault/);
  assert.equal(await evaluate('GamePlaytest.active()'),false);
  await evaluate(`document.querySelector('#teacher-open').click();
    document.querySelector('#teacher-code').value='incorrect';
    document.querySelector('#teacher-access-form').requestSubmit();`);
  assert.equal(await evaluate(`document.querySelector('#playtest-menu').open`),false);
  await evaluate(`document.querySelector('#teacher-code').value='2373';
    document.querySelector('#teacher-access-form').requestSubmit();`);
  await wait(`document.querySelector('#playtest-menu').open`);
  assert.equal(await evaluate(`document.querySelector('#playtest-area').value`),'dungeon:frostmine');
  assert.equal(await evaluate(`document.querySelector('#playtest-battle').value`),'frostmine-overseer');
  await send('Emulation.setDeviceMetricsOverride',{width:768,height:600,deviceScaleFactor:1,mobile:false});
  await evaluate(`MotionPreference.set('still');document.querySelector('#playtest-gates').checked=false;
    document.querySelector('#playtest-area').value='world:1';
    document.querySelector('#playtest-launch').click();`);
  await wait(`document.querySelector('#game').dataset.scene==='world' && OpenPaintedMaps.ready()`,30000);
  assert.equal(await evaluate(`OpenPaintedMaps.sceneAsset()`),'assets/frostpeak-painted-preview.webp');
  assert.equal(await evaluate(`(() => {
    const l=OpenPaintedMaps.layout, node=id=>l.nodes.find(n=>n.id===id);
    return !ForestWorld.route(l.entry,node('m7'),true)&&!!ForestWorld.route(l.entry,node('m7'),false)&&
      !!ForestWorld.route(l.entry,node('frostmine-entrance'),true);
  })()`),true);
  const review=path.join(root,'work','frostpeak-mine');
  fs.mkdirSync(review,{recursive:true});
  const passScreenshot=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(path.join(review,'campaign-pass.png'),Buffer.from(passScreenshot.data,'base64'));
  await evaluate(`{
    const c=DungeonRules.campaign, target=FOREST_NODES.find(node=>node.id==='frostmine-entrance');
    MouseNavigation.path=MouseNavigation.route(1,c.explorePosition,target,true);
  }`);
  await wait(`!document.querySelector('#crypt-interact').hidden && document.querySelector('#crypt-interact').textContent.includes('Enter')`,45000);
  await evaluate(`document.querySelector('#crypt-interact').click()`);
  await wait(`document.querySelector('#mine-choice')?.open || DungeonRules.campaign.dungeon?.id==='frostmine'`,20000);
  await evaluate(`if(document.querySelector('#mine-choice')?.open)document.querySelector('#mine-choice button').click()`);
  await wait(`DungeonRules.campaign.dungeon?.id==='frostmine' && document.querySelector('#game').dataset.scene==='world' && OpenPaintedMaps.ready()`,30000);
  assert.equal(await evaluate(`OpenPaintedMaps.sceneAsset()`),'assets/frostpeak-mine-painted-preview.webp');
  const routes=await evaluate(`(() => {
    const l=OpenPaintedMaps.layout, target=id=>l.nodes.find(node=>node.id===id);
    return {shelter:!!ForestWorld.route(l.entry,target('frostmine-rescue'),true),
     hoist:!!ForestWorld.route(l.entry,target('frostmine-forge'),true),
     sealed:!ForestWorld.route(l.entry,target('frostmine-overseer'),true),
     open:!!ForestWorld.route(l.entry,target('frostmine-overseer'),false),
     fissure:!ForestWorld.walkable({x:50,y:50})};
  })()`);
  assert.deepEqual(routes,{shelter:true,hoist:true,sealed:true,open:true,fissure:true});
  await evaluate(`{
    const c=DungeonRules.campaign, target=FOREST_NODES.find(node=>node.id==='frostmine-lock');
    MouseNavigation.path=MouseNavigation.route(1,c.explorePosition,target,true);
  }`);
  await wait(`DungeonRules.campaign.explorePosition.y<25`,35000);
  // Map inspection pauses interactions. Resume just south of the lock with interactions enabled.
  await evaluate(`{
    const save=GameProgress.exportData();
    save.data.campaign.explorePosition={x:50,y:25,chapter:1};
    save.data.campaign.playtest.noFights=false;
    localStorage.setItem(save.slot,JSON.stringify(save.data));
    GamePlaytest.continue();
    const c=DungeonRules.campaign, target=FOREST_NODES.find(node=>node.id==='frostmine-lock');
    MouseNavigation.path=MouseNavigation.route(1,c.explorePosition,target,true);
  }`);
  await wait(`document.querySelector('#sequence-lock')?.open`,10000);
  assert.equal(await evaluate(`document.querySelector('#frostpeak-face-prismheart').hidden`),true);
  await evaluate(`{
    const lock=document.querySelector('#sequence-lock'), status=lock.querySelector('[role=status]');
    window.frostpeakSignals=[];
    const observer=new MutationObserver(()=>{
      const signal=status.textContent.match(/^Signal: (.*)$/);
      if(signal)frostpeakSignals.push(signal[1]);
      if(status.textContent.startsWith('Your turn'))observer.disconnect();
    });
    observer.observe(status,{childList:true});
    Array.from(lock.querySelectorAll('button')).find(button=>button.textContent==='Watch sequence').click();
  }`);
  await wait(`document.querySelector('#sequence-lock [role=status]').textContent.startsWith('Your turn')`);
  assert.equal(await evaluate('frostpeakSignals.length'),4);
  await evaluate(`for(const rune of frostpeakSignals)document.querySelector('#sequence-lock button[aria-label="'+rune+' rune"]').click()`);
  assert.equal(await evaluate(`RegionGates.open(1,GameProgress.exportData().data.campaign.completed)`),true);
  assert.equal(await evaluate(`document.querySelector('#frostpeak-face-prismheart').hidden`),false);
  assert.deepEqual(await evaluate('frostpeakDiagnostics'),[]);
  const screenshot=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(path.join(review,'campaign-vault-route.png'),Buffer.from(screenshot.data,'base64'));
  await evaluate(`document.querySelector('#frostpeak-face-prismheart').click()`);
  await wait(`['arrival','battle'].includes(document.querySelector('#game').dataset.scene)`,30000);
  if (await evaluate(`document.querySelector('#game').dataset.scene==='arrival'`)) {
    await wait(`!document.querySelector('#begin-encounter').disabled`);
    await evaluate(`document.querySelector('#begin-encounter').click()`);
  }
  await wait(`document.querySelector('#game').dataset.scene==='battle' && !document.querySelector('#hero-command-menu').hidden`,30000);
  assert.equal(await evaluate(`GameProgress.exportData().data.campaign.battleNode`),'frostmine-overseer');
  assert.equal(await evaluate('GamePlaytest.active()'),true);
  const startingHp=await evaluate('GameProgress.exportData().data.enemyHp');
  assert.equal(startingHp,Math.round(690*(1+.15)));
  assert.equal(await evaluate(`document.querySelector('#enemy-name').textContent`),'Prismheart Colossus');
  assert.equal(await evaluate(`Number(document.querySelector('#enemy-hp').textContent.split('/')[1].trim().split(' ')[0])`),startingHp);
  assert.equal(await evaluate(`(() => {
    const rect=id=>document.querySelector(id).getBoundingClientRect();
    const separate=(a,b)=>a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top;
    return separate(rect('#boss-status'),rect('#battle-insight'))&&separate(rect('#playtest-tools'),rect('.battle-enemy-status'));
  })()`),true);
  const bossScreenshot=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(path.join(review,'campaign-prismheart.png'),Buffer.from(bossScreenshot.data,'base64'));
  await evaluate(`document.querySelector('#defense-mode').value='assisted'`);
  const phases = new Set();
  const weaknesses=['hammer attacks','fire spells','arrows'];
  let attempted = -1, potions = 0, defenses = 0, answered = 0, chargeShown=false;
  const started = Date.now();
  let final;
  while(Date.now()-started<210000) {
    const turn = await evaluate(`(() => {
      const s=GameProgress.exportData().data;
      return {phase:s.phase, bossPhase:document.querySelector('#arena').dataset.bossPhase,
        bossStatus:document.querySelector('#boss-status').textContent,
        menu:!document.querySelector('#hero-command-menu').hidden,
        defense:!document.querySelector('#enemy-defense').hidden,
        review:!document.querySelector('#next-question').hidden,
        hp:s.hp, index:s.qIndex, answer:s.practice?.question?.correct, bossHp:s.enemyHp};
    })()`);
    final=turn;
    if(turn.phase==='victory')break;
    assert.notEqual(turn.phase,'defeat',JSON.stringify(turn));
    if(turn.bossPhase!==undefined&&!turn.bossStatus.endsWith('DEFEATED')) {
      phases.add(turn.bossPhase);
      assert.ok(turn.bossStatus.includes(weaknesses[Number(turn.bossPhase)]),turn.bossStatus);
      chargeShown ||= turn.bossStatus.includes('Charging');
    }
    if(turn.defense) {
      await evaluate(`document.querySelector('#attack-cue').click()`);
      defenses++;
    } else if(turn.review) {
      await evaluate(`document.querySelector('#next-question').click()`);
    } else if(turn.menu&&turn.index!==attempted&&Number.isInteger(turn.answer)) {
      if(potions<2&&turn.hp.some(hp=>hp>0&&hp<40)) {
        const used=await evaluate(`(() => {const button=document.querySelector('#battle-potion');
          if(button.disabled)return false;button.click();return true;})()`);
        if(used)potions++;
      }
      attempted=turn.index;
      const answer=answered++===1?(turn.answer+1)%4:turn.answer;
      await evaluate(`document.querySelector('#hero-menu-actions [data-action=attack]').click();
        document.querySelectorAll('#answers button')[${answer}].click()`);
    }
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  assert.equal(final?.phase,'victory',JSON.stringify(final));
  assert.deepEqual([...phases].sort(),['0','1','2']);
  assert.equal(chargeShown,true);
  assert.equal(await evaluate('GameProgress.exportData().data.wrong'),1);
  assert.equal(await evaluate(`GameProgress.exportData().data.campaign.completed.filter(id=>id==='frostmine-overseer').length`),1);
  assert.equal(await evaluate(`GameProgress.exportData().data.campaign.equipmentLoot.owned.filter(id=>id==='prismheart-charm').length`),1);
  assert.equal(await evaluate(`GameProgress.exportData().data.treasure.filter(item=>item==='Prismheart forge seal').length`),1);
  assert.equal(await evaluate(`localStorage.getItem('web-wizardry-v1')`),'existing-campaign');
  assert.equal(await evaluate(`localStorage.getItem(${JSON.stringify(previewKey)})`),preview);
  console.log('Prismheart from full HP:',{startingHp,answered,defenses,potions,seconds:Math.round((Date.now()-started)/1000)});
  await wait(`document.querySelector('#frostpeak-playtest-return')?.hidden===false`);
  assert.deepEqual(await evaluate('frostpeakDiagnostics'),[]);
  await evaluate(`document.querySelector('#frostpeak-playtest-return').click()`);
  await wait(`document.querySelector('#expedition-goal')?.textContent.startsWith('Prismheart playtest passed')`);
  assert.equal(await evaluate(`document.querySelector('#location').textContent`),'Vault door');
  const returned=JSON.parse(await evaluate(`localStorage.getItem(${JSON.stringify(previewKey)})`));
  assert.equal(returned.expedition.prismheartCleared,true);
  assert.equal(await evaluate(`localStorage.getItem('web-wizardry-v1')`),'existing-campaign');
  await send('Page.reload');
  await wait(`document.querySelector('#expedition-goal')?.textContent.startsWith('Prismheart playtest passed')`);
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing.filter(file=>!file.endsWith('/favicon.ico')),[]);
  console.log('PASS Frostpeak teacher gate, imported mine floor, real prism lock, Prismheart combat, victory return, reload and campaign save isolation.');
}).catch(error => {
  console.error(error);
  process.exitCode=1;
});
