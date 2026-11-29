const assert = require('node:assert/strict');

require('./browser-harness.cjs')(async ({send,evaluate:e,wait,errors,missing}) => {
  const painted=process.env.FROSTPEAK_PAINTED==='1';
  const slot=painted?'web-wizardry-frostpeak-campaign-v1':'web-wizardry-v1';
  const diagnostics=()=>e(`window.mapDiagnostics`);
  if(painted) {
    await send('Page.navigate',{url:'http://127.0.0.1:8138'+(process.env.SITE_PREFIX||'/')+'index.html?maps=frostpeak'});
    await wait(`document.readyState==='complete'&&!!window.GameProgress`);
    await e(`localStorage.setItem('web-wizardry-v1','ordinary-campaign-marker')`);
  }
  await send('Emulation.setDeviceMetricsOverride',{width:768,height:600,deviceScaleFactor:1,mobile:false});
  await e(`{
    const report=GameDiagnostics.report.bind(GameDiagnostics);
    window.mapDiagnostics=[];
    GameDiagnostics.report=error=>{mapDiagnostics.push(error?.stack||String(error));report(error);};
    MotionPreference.set('still');
    document.querySelector('#defense-mode').value='guided';
    document.querySelector('#start').click();
  }`);
  await wait(`document.querySelector('#game').dataset.scene==='prologue'`);
  await e(`{
    const backup=GameProgress.exportData(), state=backup.data, c=state.campaign;
    state.phase='world';state.level=5;state.xp=480;state.encounter=6;
    c.viewChapter=1;c.battleNode='m6';c.location='entry';c.potions=3;
    c.completed=['m0','m1','m2','m3','m4','m5','m6',...RequiredStory.stops.filter(stop=>stop.chapter===0).flatMap(stop=>stop.goals)];
    if(${painted})c.completed.push('mine','frostcrest-discovery-den','frostmine-brace','frostmine-rescue','frostmine-guard','frostmine-wisp','frostmine-forge','frostmine-cache','loot-frost-lore','loot-crystal-cache','cache2','spring2','frostcrest-discovery-camp','frostcrest-discovery-winch','frostcrest-discovery-cairn');
    else {
      c.completed.push('frostmine-lock');
      c.dungeon={id:'frostmine',returnPosition:{x:20,y:20,chapter:1},returnLocation:'frostmine-entrance'};
    }
    DungeonRules.bind(c);ForestWorld.init();
    c.explorePosition={...(${painted}?OpenPaintedMaps.layout.entry:OpenPaintedMaps.layout.b),chapter:1};
    state.hp=HEROES.map((_,index)=>RosterSystem.max(state,index));
    GameProgress.restoreData(backup);
  }`);
  await wait(`document.querySelector('#game').dataset.scene==='world' && OpenPaintedMaps.ready()`);
  assert.equal(await e('GamePlaytest.active()'),false);
  assert.equal(await e('GameProgress.exportData().slot'),slot);
  if(painted) {
    assert.equal(await e('OpenPaintedMaps.sceneAsset()'),'assets/frostpeak-painted-preview.webp');
    const walk=destination=>e(`{
      const c=DungeonRules.campaign, target=FOREST_NODES.find(n=>n.id===${JSON.stringify(destination)});
      MouseNavigation.path=MouseNavigation.route(1,c.explorePosition,target,!RegionGates.open(1,c.completed));
    }`);
    const entranceOffer=`!document.querySelector('#crypt-interact').hidden && document.querySelector('#crypt-interact').textContent.includes('Enter Lost Expedition Works')`;
    // Automatic discoveries can interrupt click-to-walk. Resume the same route after each one.
    for(let attempt=0;attempt<8&&!(await e(entranceOffer));attempt++){
      await walk('frostmine-entrance');
      await wait(`(${entranceOffer}) || !MouseNavigation.path?.length`,45000);
    }
    assert.ok(await e(entranceOffer),await e(`JSON.stringify({position:DungeonRules.campaign.explorePosition,scene:document.querySelector('#game').dataset.scene,tip:document.querySelector('#explore-tip').textContent,dialog:document.querySelector('dialog[open]')?.textContent.slice(0,100),errors:mapDiagnostics})`));
    await e(`document.querySelector('#crypt-interact').click()`);
    await wait(`document.querySelector('#mine-choice')?.open || DungeonRules.campaign.dungeon?.id==='frostmine'`,20000);
    await e(`if(document.querySelector('#mine-choice')?.open)document.querySelector('#mine-choice button').click()`);
    await wait(`DungeonRules.campaign.dungeon?.id==='frostmine' && !JourneyGuide.traveling && OpenPaintedMaps.ready()`,25000);
    assert.equal(await e('OpenPaintedMaps.sceneAsset()'),'assets/frostpeak-mine-painted-preview.webp');
    assert.equal(await e(`RegionGates.open(1,DungeonRules.campaign.completed)`),false);
    await walk('frostmine-lock');
    await wait(`document.querySelector('#sequence-lock')?.open`,40000);
    await e(`{
      const lock=document.querySelector('#sequence-lock'), status=lock.querySelector('[role=status]');
      window.frostpeakRunes=[];
      const observer=new MutationObserver(()=>{
        const signal=status.textContent.match(/^Signal: (.*)$/);
        if(signal)frostpeakRunes.push(signal[1]);
        if(status.textContent.startsWith('Your turn'))observer.disconnect();
      });
      observer.observe(status,{childList:true});
      [...lock.querySelectorAll('button')].find(button=>button.textContent==='Watch sequence').click();
    }`);
    await wait(`document.querySelector('#sequence-lock [role=status]').textContent.startsWith('Your turn')`);
    assert.equal(await e('frostpeakRunes.length'),4);
    await e(`for(const rune of frostpeakRunes)document.querySelector('#sequence-lock button[aria-label="'+rune+' rune"]').click()`);
    await wait(`document.querySelector('#frostpeak-face-prismheart')?.hidden===false`);
    await e(`document.querySelector('#frostpeak-face-prismheart').click()`);
  } else {
  await e(`{
    const c=DungeonRules.campaign, boss=FOREST_NODES.find(n=>n.id==='frostmine-overseer');
    MouseNavigation.path=MouseNavigation.route(1,c.explorePosition,boss,false);
  }`);
  }
  await wait(`['arrival','battle'].includes(document.querySelector('#game').dataset.scene)`,25000);
  if(await e(`document.querySelector('#game').dataset.scene==='arrival'`)) {
    await wait(`!document.querySelector('#begin-encounter').disabled`);
    await e(`document.querySelector('#begin-encounter').click()`);
  }
  await wait(`document.querySelector('#game').dataset.scene==='battle' && !document.querySelector('#hero-command-menu').hidden`);
  assert.equal(await e(`document.querySelector('#enemy-name').textContent`),'Prismheart Colossus');
  const opening=await e(`GameProgress.exportData().data`);
  assert.equal(opening.enemyHp,Math.round(690*(1+.15)));
  const phases=new Set();
  let attempted=-1, lastDefense=null, answers=0, defenses=0, final;
  const start=Date.now();
  while(Date.now()-start<180000) {
    const turn=await e(`(() => {
      const s=GameProgress.exportData().data, cue=document.querySelector('#attack-cue');
      const defending=!document.querySelector('#enemy-defense').hidden;
      const beat=document.querySelector('#defense-message').textContent.match(/^Beat ([0-9]+) of ([0-9]+)/);
      const defense=defending&&beat&&s.qIndex+':'+beat[1];
      const defended=defense&&defense!==${JSON.stringify(lastDefense)}&&cue.dataset.phase==='strike'&&!cue.disabled;
      if(defended)cue.click();
      return {phase:s.phase, bossPhase:document.querySelector('#arena').dataset.bossPhase,
        menu:!document.querySelector('#hero-command-menu').hidden, defending, defended, defense,
        review:!document.querySelector('#next-question').hidden, hp:s.hp, bossHp:s.enemyHp,
        index:s.qIndex, answer:s.practice?.question?.correct, potions:s.campaign.potions};
    })()`);
    final=turn;
    if(turn.phase==='victory')break;
    assert.notEqual(turn.phase,'defeat',JSON.stringify(turn));
    phases.add(turn.bossPhase);
    if(turn.defended){lastDefense=turn.defense;defenses++;}
    if(!turn.defending&&turn.review)await e(`document.querySelector('#next-question').click()`);
    else if(!turn.defending&&turn.menu&&turn.index!==attempted&&Number.isInteger(turn.answer)) {
      if(turn.potions&&turn.hp.some(hp=>hp>0&&hp<=40)) {
        await e(`{
          const s=GameProgress.exportData().data;
          const living=s.hp.map((hp,role)=>({hp,role})).filter(hero=>hero.hp>0);
          const weakest=living.sort((a,b)=>a.hp-b.hp)[0];
          document.querySelector('#healing-target').value=String(weakest.role);
          document.querySelector('#battle-potion').click();
        }`);
      }
      attempted=turn.index;
      const answer=answers++===1?(turn.answer+1)%4:turn.answer;
      await e(`document.querySelector('#hero-menu-actions [data-action=attack]').click();
        document.querySelectorAll('#answers button')[${answer}].click();`);
    }
    await new Promise(resolve=>setTimeout(resolve,55));
  }
  assert.equal(final?.phase,'victory',JSON.stringify(final));
  assert.deepEqual([...phases].sort(),['0','1','2']);
  assert.ok(defenses>0);
  await wait(`document.querySelector('#game').dataset.scene==='result'`);
  const reward=()=>e(`(() => {
    const state=GameProgress.exportData().data;
    return {charms:state.campaign.equipmentLoot.owned.filter(id=>id==='prismheart-charm').length,
      seals:state.treasure.filter(item=>item==='Prismheart forge seal').length,xp:state.xp,gold:state.gold};
  })()`);
  const earned=await reward();
  assert.equal(earned.charms,1);
  assert.equal(earned.seals,1);
  assert.equal(await e(`GameProgress.exportData().data.wrong`),1);
  assert.deepEqual(await diagnostics(),[]);
  if(painted)assert.equal(await e(`localStorage.getItem('web-wizardry-v1')`),'ordinary-campaign-marker');
  await send('Page.reload');
  await wait(`!!window.GameProgress && document.querySelector('#continue')?.disabled===false`);
  await e(`document.querySelector('#continue').click()`);
  await wait(`document.querySelector('#game').dataset.scene==='result'`);
  assert.deepEqual(await reward(),earned);
  await e(`document.querySelector('#advance').click()`);
  await wait(`document.querySelector('#game').dataset.scene==='world' && OpenPaintedMaps.ready()`);
  assert.equal(await e(`DungeonRules.campaign.dungeon.id`),'frostmine');
  if(painted){
    assert.equal(await e('OpenPaintedMaps.sceneAsset()'),'assets/frostpeak-mine-painted-preview.webp');
    await e(`{
      const c=DungeonRules.campaign, exit=FOREST_NODES.find(n=>n.id==='frostmine-exit');
      MouseNavigation.path=MouseNavigation.route(1,c.explorePosition,exit,false);
    }`);
    await wait(`!document.querySelector('#crypt-interact').hidden && document.querySelector('#crypt-interact').textContent.includes('Leave area')`,45000);
    await e(`document.querySelector('#crypt-interact').click()`);
    await wait(`!DungeonRules.campaign.dungeon && !JourneyGuide.traveling && OpenPaintedMaps.ready()`,25000);
    assert.equal(await e('OpenPaintedMaps.sceneAsset()'),'assets/frostpeak-painted-preview.webp');
    const returned=await e(`{
      const position=DungeonRules.campaign.explorePosition,portal=FOREST_NODES.find(n=>n.id==='frostmine-entrance');
      ({position,distance:ExplorationLayout.distance(position,portal),walkable:ForestWorld.walkable(position)})
    }`);
    assert.ok(returned.walkable&&returned.distance>=5&&returned.distance<9,JSON.stringify(returned));
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing.filter(file=>!file.endsWith('/favicon.ico')),[]);
  console.log('PASS ordinary Frostpeak campaign boss, three phases, reward and return to mine',{
    partyStart:opening.hp,partyEnd:final.hp,answers,defenses,potionsUsed:opening.campaign.potions-final.potions
  });
}).catch(error => {
  console.error(error);
  process.exitCode=1;
});
