// Export the current playable board's coordinates for Unreal scene authoring.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const withBrowser = require('../browser-harness.cjs');

const root = path.resolve(__dirname, '../..');
process.env.SITE_ROOT = process.argv[2] || '.';
process.env.SITE_PREFIX = '/';

withBrowser(async ({evaluate, send, wait, errors}) => {
  await send('Page.navigate', {url: 'http://127.0.0.1:8138/index.html?map=wildwood&terrain=valley'});
  await wait('!!window.WildwoodValley && !!window.GameProgress');
  const board = await evaluate(`(() => {
    const {width, height, positions, caches, patrols} = WildwoodLayout;
    const floor = WildwoodValleyData;
    const gameplayStops = FOREST_NODES.filter(node => node.chapter === 0 &&
      Number.isFinite(node.x) && Number.isFinite(node.y) &&
      (positions[node.id] || node.wildwood || node.forestFind));
    const encounters = gameplayStops
      .map(({id, name, kind, hidden, optional}) => ({id, name, kind, hidden, optional}));
    return {
      image: {width, height},
      collision: {width: floor.width, height: floor.height, cells: floor.cells},
      stops: {...Object.fromEntries(gameplayStops.map(node => [node.id, [node.x, node.y]])),
        ...floor.stops, ...positions},
      caches, patrols, encounters, gate: floor.gate, sluiceBox: floor.sluiceBox,
    };
  })()`);

  for (const id of ['entry', 'm0', 'm1', 'm2', 'm3', 'forest-supplies', 'forest-spirit', 'forest-ranger',
    'crypt-entrance', 'amber-hollow-entrance', 'valley-wagon-delivery', 'valley-apple-harvest',
    'valley-cider-press', 'valley-timber-yard', 'valley-mill-sluice', 'valley-quarry-glass',
    'valley-ridge-beacon', 'loot-axe', 'loot-shield', 'loot-bow', 'loot-moon']) {
    assert.ok(board.stops[id], 'Missing Wildwood stop ' + id);
  }
  for (const {id, x, y} of board.caches) board.stops[id] = [x, y];
  assert.ok(board.caches.some(cache => cache.id === 'wildwood-tailrace-cache'), 'Missing sluice reward');
  for (const [id, point] of Object.entries(board.stops)) {
    assert.ok(point.length === 2 && point.every(value => Number.isFinite(value) && value >= 0 && value <= 100), id);
  }
  const {width, height, cells} = board.collision;
  assert.equal(Buffer.from(cells, 'base64').length, Math.ceil(width * height / 4));
  assert.deepEqual(errors, []);
  const destination = path.join(root, 'work/map-factory/wildwood-board.json');
  fs.mkdirSync(path.dirname(destination), {recursive: true});
  fs.writeFileSync(destination, JSON.stringify(board, null, 2));
  console.log(`Exported ${Object.keys(board.stops).length} stops and ${board.caches.length} caches to ${destination}`);
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
