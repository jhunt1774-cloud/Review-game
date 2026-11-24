const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const withBrowser = require('./browser-harness.cjs');

withBrowser(async ({evaluate, send, wait, errors, missing, root}) => {
  assert.equal(await evaluate('typeof StudioForest'), 'undefined');
  await evaluate("localStorage.setItem('web-wizardry-v1','baseline-save-sentinel')");
  const prefix = process.env.SITE_PREFIX || '/';
  await send('Page.navigate', {url: 'http://127.0.0.1:8138' + prefix + 'index.html?art=studio'});
  await wait('!!window.TeacherContent && !!window.StudioForest');
  await send('Emulation.setDeviceMetricsOverride', {width: 1024, height: 768, deviceScaleFactor: 1, mobile: false});
  await evaluate("MotionPreference.set('still'); document.querySelector('#start').click(); document.querySelector('#begin-chapter').click()");
  await wait("document.querySelector('#game').dataset.scene === 'world' && ForestRenderer.painted");
  assert.equal(await evaluate('GameProgress.exportData().slot'), 'web-wizardry-studio-v1');
  assert.match(await evaluate('OpenPaintedMaps.sceneAsset()'), /geography-forest\.webp/);
  assert.equal(await evaluate('ForestWorld.walkable({x:89.2,y:13.5})'), false, 'Waterfall lip is blocked');
  assert.equal(await evaluate(`(() => {
    const layout = OpenPaintedMaps.layout;
    return ['m0','m1','m2','m3','cache','loot-axe','loot-shield','loot-bow','loot-moon','crypt-entrance','amber-hollow-entrance']
      .every(id => ForestWorld.route(layout.entry, FOREST_NODES.find(node => node.id === id), false));
  })()`), true);

  const place = (x, y) => evaluate(`(() => {
    const file = GameProgress.exportData();
    const campaign = file.data.campaign;
    const cleared = FOREST_NODES.filter(node => node.chapter === 0 && !node.dungeon &&
      node.id !== 'studio-lookout-cache' && node.kind !== 'merchant').map(node => node.id);
    campaign.completed = [...new Set([...campaign.completed, ...cleared])];
    campaign.explorePosition = {x:${x}, y:${y}, chapter:0};
    GameProgress.restoreData(file);
  })()`);
  const out = path.join(root, 'work/map-factory');
  fs.mkdirSync(out, {recursive: true});
  const capture = async name => {
    const image = await send('Page.captureScreenshot', {format: 'png'});
    fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(image.data, 'base64'));
  };
  await place(57, 45);
  assert.ok(await evaluate(`(() => {
    const route = ForestWorld.route({x:57,y:45}, {x:71.5,y:42}, false);
    const deck = route?.filter(point => {
      const cell = ForestWorld.cell(point);
      return ForestWorld.terrain(cell.x, cell.y) === 3;
    });
    if (deck?.length < 20) return false;
    return true;
  })()`), 'The route follows the original painted deck');
  assert.equal(await evaluate(`(() => {
    const terrain = ForestRenderer.terrain;
    const context = terrain.getContext('2d');
    const pixel = () => Array.from(context.getImageData(10, 10, 1, 1).data).join(',');
    MapTraversal.set('painted');
    OpenPaintedMaps.paint(context, terrain.width, terrain.height);
    const plain = pixel();
    MapTraversal.set('clear');
    OpenPaintedMaps.paint(context, terrain.width, terrain.height);
    return plain !== pixel();
  })()`), true, 'The clear-paths setting displays the studio walking floor');
  const clickGround = async (x, y) => {
    const point = await evaluate(`(() => {
      const rect = document.querySelector('#forest-map').getBoundingClientRect();
      return {x:rect.left + rect.width * ${x} / 100, y:rect.top + rect.height * ${y} / 100};
    })()`);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});
  };
  await clickGround(64, 44);
  await wait('DungeonRules.campaign.explorePosition.x > 61 && DungeonRules.campaign.explorePosition.x < 67');
  await capture('studio-crossing');
  await clickGround(71.5, 42);
  await wait('DungeonRules.campaign.explorePosition.x > 70.8');

  await place(80, 13.75);
  assert.equal(await evaluate(`(() => {
    const cache = FOREST_NODES.find(node => node.id === 'studio-lookout-cache');
    const route = ForestWorld.route(DungeonRules.campaign.explorePosition, cache, false);
    if (!route) return false;
    MouseNavigation.path = route;
    return true;
  })()`), true);
  await wait("GameProgress.exportData().data.campaign.equipmentLoot.owned.includes('falls-warden-charm')");
  await capture('studio-lookout');
  await send('Page.reload');
  await wait("!!window.TeacherContent && !!window.GameProgress && !document.querySelector('#continue').disabled");
  await evaluate("document.querySelector('#continue').click()");
  await wait("document.querySelector('#game').dataset.scene === 'world'");
  const campaign = await evaluate('GameProgress.exportData().data.campaign');
  assert.equal(campaign.equipmentLoot.owned.filter(id => id === 'falls-warden-charm').length, 1);
  assert.equal(await evaluate("localStorage.getItem('web-wizardry-v1')"), 'baseline-save-sentinel');
  assert.deepEqual(errors, []);
  assert.deepEqual(missing.filter(name => !name.endsWith('/favicon.ico')), []);
  console.log('PASS original painted bridge traversal, reachable legacy destinations, new lookout equipment, reload and save isolation');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
