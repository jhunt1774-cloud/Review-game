const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const withBrowser = require('../browser-harness.cjs');

const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'work/map-factory/wildwood-unreal');
const reference = process.argv[2] || path.join(root, 'assets');
const {maps} = require('./painted-map-references.json');
const forest = maps.find(map => map.id === 'region-0');
const style = fs.readFileSync(path.join(reference, path.basename(forest.asset)));
assert.equal(crypto.createHash('sha256').update(style).digest('hex'), forest.sha256,
  'Forest reference must match Map-Floor-Studio.html');
fs.writeFileSync(path.join(out, 'Original-Forest-Art.webp'), style);
fs.copyFileSync(path.join(reference, 'wildwood-valley.webp'), path.join(out, 'River-Valley-Layout.webp'));
const board = JSON.parse(fs.readFileSync(path.join(out, '../wildwood-board.json'), 'utf8'));

withBrowser(async ({evaluate}) => {
  const result = await evaluate(`(async () => {
    const load = async name => {
      const image = new Image();
      image.src = 'work/map-factory/wildwood-unreal/' + name;
      await image.decode();
      return image;
    };
    const [original, layout, preview] = await Promise.all([
      load('Original-Forest-Art.webp'), load('River-Valley-Layout.webp'), load('Wildwood-Unreal.png'),
    ]);
    if (preview.naturalWidth !== 3600 || preview.naturalHeight !== 2400) throw Error('Unexpected frame size');
    const canvas = document.createElement('canvas');
    const edge = 600;
    canvas.width = canvas.height = edge;
    const crop = canvas.getContext('2d', {alpha: false});
    let tiles;
    for (const quality of [.84, .79, .74, .69]) {
      tiles = [];
      for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) {
        crop.drawImage(preview, x * edge, y * edge, edge, edge, 0, 0, edge, edge);
        tiles.push({name: 'tile-' + x + '-' + y + '.webp', data: canvas.toDataURL('image/webp', quality)});
      }
      if (tiles.reduce((size, tile) => size + tile.data.length * .75, 0) < 1_500_000) break;
    }
    canvas.width = 1800;
    canvas.height = 434;
    const compare = canvas.getContext('2d', {alpha: false});
    compare.fillStyle = '#1e2420';
    compare.fillRect(0, 0, canvas.width, canvas.height);
    compare.fillStyle = '#fff';
    compare.font = '20px system-ui';
    compare.fillText('Map Floor Studio · Forest river valley', 16, 25);
    compare.fillText('River Valley · playable layout', 616, 25);
    compare.fillText('Unreal preview · same layout', 1216, 25);
    compare.drawImage(original, 0, 34, 600, 400);
    compare.drawImage(layout, 600, 34, 600, 400);
    compare.drawImage(preview, 1200, 34, 600, 400);
    const comparison = canvas.toDataURL('image/png');

    const viewWidth = 768, viewHeight = 600;
    const cropAtCrossing = (image, centerX, centerY, left, top) => {
      const width = viewWidth * image.naturalWidth / ${board.image.width};
      const height = viewHeight * image.naturalHeight / ${board.image.height};
      compare.drawImage(image, centerX * image.naturalWidth - width / 2,
        centerY * image.naturalHeight - height / 2, width, height, left, top, viewWidth, viewHeight);
    };
    const [bridgeX, bridgeY] = ${JSON.stringify(board.gate)}.map(value => value / 100);
    canvas.width = viewWidth * 2;
    canvas.height = viewHeight + 34;
    compare.fillStyle = '#1e2420';
    compare.fillRect(0, 0, canvas.width, canvas.height);
    compare.fillStyle = '#fff';
    compare.font = '20px system-ui';
    compare.fillText('Map Floor Studio · original crossing detail', 16, 25);
    compare.fillText('Unreal crossing at gameplay zoom', viewWidth + 16, 25);
    cropAtCrossing(original, .64, .47, 0, 34);
    cropAtCrossing(preview, bridgeX, bridgeY, viewWidth, 34);
    return {comparison, crossing: canvas.toDataURL('image/png'), tiles};
  })()`);
  const decode = data => Buffer.from(data.split(',')[1], 'base64');
  const tiles = result.tiles.map(({name, data}) => {
    assert.ok(data.startsWith('data:image/webp;base64,'));
    return {name, bytes: decode(data)};
  });
  const size = tiles.reduce((sum, tile) => sum + tile.bytes.length, 0);
  assert.ok(size < 1_500_000, 'Wildwood capture exceeds the WebP budget');
  const candidate = path.join(out, 'candidate');
  fs.mkdirSync(candidate, {recursive: true});
  for (const tile of tiles) fs.writeFileSync(path.join(candidate, tile.name), tile.bytes);
  // Keep navigation data with the review candidate. The browser still loads the
  // established board until new silhouettes and their collision are reviewed.
  fs.writeFileSync(path.join(candidate, 'source-board.json'), JSON.stringify(board));
  fs.writeFileSync(path.join(out, 'Wildwood-comparison.png'), decode(result.comparison));
  fs.writeFileSync(path.join(out, 'Wildwood-crossing.png'), decode(result.crossing));
  console.log(`Staged ${tiles.length} tiles, ${size} bytes, with the source board data`);
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
