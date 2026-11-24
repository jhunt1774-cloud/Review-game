const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const withBrowser = require('./browser-harness.cjs');

withBrowser(async ({evaluate, send, wait, errors, missing, root}) => {
  assert.equal(await evaluate("FOREST_NODES.some(n => n.id === 'fallswood-entrance')"), false);
  await evaluate("localStorage.setItem('web-wizardry-v1','unchanged-campaign-save')");
  const prefix = process.env.SITE_PREFIX || '/';
  await send('Page.navigate',{url:'http://127.0.0.1:8138' + prefix + 'index.html?art=studio'});
  await wait('!!window.TeacherContent && !!window.StudioForest');
  await evaluate(`(() => {
    const report = GameDiagnostics.report.bind(GameDiagnostics);
    window.fallswoodDiagnostics = [];
    GameDiagnostics.report = error => {
      window.fallswoodDiagnostics.push(error.stack || String(error));
      report(error);
    };
  })()`);
  await send('Emulation.setDeviceMetricsOverride',{width:1024,height:768,deviceScaleFactor:1,mobile:false});
  await evaluate("MotionPreference.set('still');document.querySelector('#start').click();document.querySelector('#begin-chapter').click()");
  await wait("document.querySelector('#game').dataset.scene==='world' && OpenPaintedMaps.ready()");
  assert.ok(await evaluate(`!!ForestWorld.route(OpenPaintedMaps.layout.entry,
    FOREST_NODES.find(n => n.id === 'fallswood-entrance'), true)`));
  // Stage a test save at the new entrance, then use the normal travel action.
  await evaluate(`(() => {
    const save = GameProgress.exportData();
    const at = FOREST_NODES.find(node => node.id === 'fallswood-entrance');
    save.data.campaign.explorePosition = {x: at.x, y: at.y, chapter: 0};
    GameProgress.restoreData(save);
  })()`);
  await wait("document.querySelector('#crypt-interact').textContent.includes('Fallswood')");
  await evaluate("document.querySelector('#crypt-interact').click()");
  await wait("DungeonRules.campaign.dungeon?.id==='fallswood' && OpenPaintedMaps.ready() && !JourneyGuide.traveling");
  assert.equal(await evaluate("OpenPaintedMaps.sceneAsset()"), 'assets/fallswood-map.webp');
  assert.equal(await evaluate(`(() => {
    const node = id => FOREST_NODES.find(n => n.id === 'fallswood-' + id);
    const entry = OpenPaintedMaps.layout.entry;
    return !!ForestWorld.route(entry, node('lookout'), true) &&
      !!ForestWorld.route(entry, node('shelter'), true) &&
      !ForestWorld.route(entry, node('cache'), true) &&
      !!ForestWorld.route(entry, node('cache'), false) &&
      !DungeonRules.allowed(DungeonRules.campaign, node('puzzle'));
  })()`), true);

  const walk = async (target, closed = true) => {
    assert.ok(await evaluate(`(() => {
      const target = ${JSON.stringify(target)};
      const to = typeof target === 'string' ? FOREST_NODES.find(n => n.id === 'fallswood-' + target) : target;
      const route = ForestWorld.route(DungeonRules.campaign.explorePosition, to, ${closed});
      if (!route?.length) return false;
      MouseNavigation.path = route;
      return true;
    })()`), 'No route to ' + JSON.stringify(target));
  };
  const claimed = id => wait(`GameProgress.exportData().data.campaign.completed.includes('fallswood-${id}')`, 30000);
  const capture = async name => {
    const directory = path.join(root,'work/map-factory');
    fs.mkdirSync(directory,{recursive:true});
    const image = await send('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(path.join(directory,'fallswood-' + name + '.png'),Buffer.from(image.data,'base64'));
  };

  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowUp',code:'ArrowUp',windowsVirtualKeyCode:38});
  await wait('DungeonRules.campaign.explorePosition.y < 91.5');
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowUp',code:'ArrowUp',windowsVirtualKeyCode:38});
  await walk('lookout');
  await claimed('lookout');
  assert.deepEqual(await evaluate('window.fallswoodDiagnostics'), []);
  await capture('lookout');
  await walk({x:51,y:20.4});
  await wait('DungeonRules.campaign.explorePosition.x > 49 && DungeonRules.campaign.explorePosition.x < 53',30000);
  await capture('bridge');
  await walk('shelter');
  await claimed('shelter');
  await walk('puzzle');
  await claimed('puzzle');
  assert.ok(await evaluate("RegionGates.open(0,DungeonRules.campaign.completed)"));
  await walk('cache', false);
  await claimed('cache');
  assert.equal(await evaluate(`['survey','supplies'].every(id =>
    QuestBoard.progress(DungeonRules.campaign,QuestBoard.get('fallswood-' + id)).ready)`), true);
  assert.deepEqual(await evaluate('window.fallswoodDiagnostics'), []);
  await capture('reward');
  await send('Page.reload');
  await wait("!!window.TeacherContent && !!window.GameProgress && !document.querySelector('#continue').disabled");
  await evaluate("document.querySelector('#continue').click()");
  await wait("DungeonRules.campaign.dungeon?.id==='fallswood' && OpenPaintedMaps.ready()");
  const owned = await evaluate("GameProgress.exportData().data.campaign.equipmentLoot.owned");
  assert.ok(owned.includes('fallswood-bow') && owned.includes('fallswood-mail'));
  await walk('exit', false);
  await wait("!document.querySelector('#crypt-interact').hidden && document.querySelector('#crypt-interact').textContent.includes('Leave area')",30000);
  await evaluate("document.querySelector('#crypt-interact').click()");
  await wait("!DungeonRules.campaign.dungeon && OpenPaintedMaps.layout.id==='region-0'");
  assert.equal(await evaluate("document.querySelector('#startup-error').hidden"), true);
  assert.equal(await evaluate("localStorage.getItem('web-wizardry-v1')"),'unchanged-campaign-save');
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing.filter(name => !name.endsWith('/favicon.ico')),[]);
  console.log('PASS Fallswood entrance, keyboard movement, bridge, both quest branches, sealed supply terrace, both equipment rewards, reload and return');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
