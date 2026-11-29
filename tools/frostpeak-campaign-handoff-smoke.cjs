const assert = require('node:assert/strict');

require('./browser-harness.cjs')(async ({send,evaluate,wait,errors,missing}) => {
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
  await evaluate(`MotionPreference.set('still');document.querySelector('#playtest-fight').click();`);
  await wait(`['arrival','battle'].includes(document.querySelector('#game').dataset.scene)`,30000);
  if (await evaluate(`document.querySelector('#game').dataset.scene==='arrival'`)) {
    await wait(`!document.querySelector('#begin-encounter').disabled`);
    await evaluate(`document.querySelector('#begin-encounter').click()`);
  }
  await wait(`document.querySelector('#game').dataset.scene==='battle' && !document.querySelector('#hero-command-menu').hidden`,30000);
  assert.equal(await evaluate(`GameProgress.exportData().data.campaign.battleNode`),'frostmine-overseer');
  assert.equal(await evaluate('GamePlaytest.active()'),true);
  const hpBefore=await evaluate('GameProgress.exportData().data.enemyHp');
  await evaluate(`{
    const answer=GameProgress.exportData().data.practice.question.correct;
    document.querySelector('#hero-menu-actions [data-action=attack]').click();
    document.querySelectorAll('#answers button')[answer].click();
  }`);
  await wait(`GameProgress.exportData().data.enemyHp<${hpBefore}`);
  assert.equal(await evaluate(`localStorage.getItem('web-wizardry-v1')`),'existing-campaign');
  assert.equal(await evaluate(`localStorage.getItem(${JSON.stringify(previewKey)})`),preview);
  // Stage the boss at its last HP, then use the real answer and victory flow.
  await evaluate(`{
    const save=GameProgress.exportData(), state=save.data;
    state.enemyHp=1;
    delete state.pendingEnemy;
    localStorage.setItem(save.slot,JSON.stringify(state));
    GamePlaytest.continue();
  }`);
  await wait(`!document.querySelector('#hero-command-menu').hidden`);
  await evaluate(`{
    const answer=GameProgress.exportData().data.practice.question.correct;
    document.querySelector('#hero-menu-actions [data-action=attack]').click();
    document.querySelectorAll('#answers button')[answer].click();
  }`);
  await wait(`document.querySelector('#game').dataset.scene==='result' || !document.querySelector('#next-question').hidden`);
  await evaluate(`if(document.querySelector('#game').dataset.scene!=='result') document.querySelector('#next-question').click()`);
  await wait(`document.querySelector('#frostpeak-playtest-return')?.hidden===false`);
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
  console.log('PASS Frostpeak teacher gate, Prismheart combat, victory return, reload and campaign save isolation.');
}).catch(error => {
  console.error(error);
  process.exitCode=1;
});
