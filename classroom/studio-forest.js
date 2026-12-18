// An opt-in Forest Path art pass on the original Map Floor Studio geography.
(() => {
  'use strict';
  const query = new URLSearchParams(location.search);
  if (query.has('map') || query.get('art') !== 'studio') return;
  const forest = 'region-0';
  const asset = 'assets/geography-forest.webp?v=1b2725db6d';
  const studio = window.StudioForestData;
  const slot = 'web-wizardry-studio-v1';
  const id = 'studio-lookout-cache';
  const cache = {id, chapter: 0, stage: 0, kind: 'treasure', optional: true, name: 'Falls lookout cache',
    x: 83.5, y: 11.75, description: 'A ranger left a weatherproof chest by the upper falls.'};
  const closed = 'assets/map-painted-chest-closed.webp';
  const opened = 'assets/map-painted-chest-open.webp';
  const cairn = 'assets/map-painted-runestone.webp';
  const active = () => OpenPaintedMaps.key() === forest;
  const cells = new Uint8Array(300 * 200);
  let offset = 0;
  for (const run of studio.runs) {
    const end = offset + Math.floor(run / 4);
    cells.fill(run % 4, offset, end);
    offset = end;
  }
  if (offset !== cells.length) throw Error('Invalid Map Floor Studio floor');
  // The old trace extends onto the waterfall lip here. Keep the walking lane
  // on the stone path and stop before the drop.
  for (let y = 16; y < 34; y++) cells.fill(0, y * 300 + 260, y * 300 + 300);
  // The studio floor already connects the bridge. Mark that same existing
  // walkable strip as deck for route checks, without opening any water cells.
  for (let y = 80; y < 96; y++) for (let x = 176; x < 209; x++) {
    const deckY = 92 - (x - 176) * .22;
    const index = y * 300 + x;
    if (Math.abs(y - deckY) < 4 && cells[index] === 1) cells[index] = 3;
  }
  const onFloor = ({x, y}) => x >= 0 && x < 100 && y >= 0 && y < 100 &&
    cells[Math.floor(y * 2) * 300 + Math.floor(x * 3)] !== 0;
  if (!onFloor(cache)) throw Error('Falls lookout cache must be on the painted ground');

  window.StudioForest = {slot, active};
  FOREST_NODES.push(cache);
  EquipmentLoot.catalog.push({source: id, id: 'falls-warden-charm', name: 'Falls Warden charm',
    slot: 'accessory', role: null, rarity: 'uncommon', damage: 0, hp: 8, guard: 0.02, skill: 0});

  const record = AuthoredFloors.data[forest];
  Object.assign(record, {asset, runs: studio.runs, anchors: studio.anchors, decks: [], blocked: []});
  const mask = AuthoredFloors.mask;
  AuthoredFloors.mask = function(id) {
    return id === forest ? cells : mask.call(this, id);
  };
  const navigation = NavigationFloors.get;
  NavigationFloors.get = function(id, ...args) {
    return id === forest ? cells.slice() : navigation.call(this, id, ...args);
  };

  const geography = OutdoorGeography.get(forest);
  const floorPoints = Array.from(cells.keys()).filter(index => cells[index] === 1)
    .map(index => ({x: (index % 300 + .5) / 3, y: (Math.floor(index / 300) + .5) / 2}));
  const outsidePrecinct = floorPoints.filter(point => !PaintedBoundaries.inside(point, geography.sanctuary, .08));
  const nearest = ({x, y}) => {
    let best, distance = Infinity;
    for (const point of outsidePrecinct) {
      const next = ((point.x - x) * 1.5) ** 2 + (point.y - y) ** 2;
      if (next < distance) {
        best = point;
        distance = next;
      }
    }
    return best;
  };
  const prepare = OutdoorGeography.prepare;
  OutdoorGeography.prepare = function(id, graph, nodes) {
    prepare.call(this, id, graph, nodes);
    if (id !== forest) return;
    const destinations = [...nodes, graph.points.get('merchant')].filter(Boolean);
    for (const node of destinations) {
      if (onFloor(node)) continue;
      const point = nearest(node);
      Object.assign(node, point);
      const graphPoint = graph.points.get(node.id);
      if (graphPoint) Object.assign(graphPoint, point);
      const service = WorldConsequences.byId.get(node.id);
      if (service) Object.assign(service, point);
      if (node.id === 'merchant') JOURNEY_CHAPTERS[0].camp = [point.x, point.y];
    }
  };

  const integrated = IntegratedMapArt.current;
  IntegratedMapArt.current = function(...args) {
    return active() ? null : integrated.apply(this, args);
  };
  const sceneAsset = OpenPaintedMaps.sceneAsset;
  OpenPaintedMaps.sceneAsset = function() {
    return active() ? asset : sceneAsset.call(this);
  };
  const ready = OpenPaintedMaps.ready;
  OpenPaintedMaps.ready = function() {
    if (!active()) return ready.call(this);
    this.build();
    return [asset, cairn, closed, opened].every(file => ForestRenderer.image(file).naturalWidth > 0);
  };
  const paint = OpenPaintedMaps.paint;
  OpenPaintedMaps.paint = function(context, width, height) {
    if (!active()) return paint.call(this, context, width, height);
    context.drawImage(ForestRenderer.image(asset), 0, 0, width, height);
    const marker = ForestRenderer.image(cairn);
    const size = width * .013;
    context.drawImage(marker, width * .845, height * .116 - size * marker.naturalHeight / marker.naturalWidth,
      size, size * marker.naturalHeight / marker.naturalWidth);
    if (MapTraversal.mode === 'clear') context.drawImage(MapTraversal.overlay(), 0, 0, width, height);
  };
  const landmark = ForestArt.landmark;
  ForestArt.landmark = function(context, node, at, done, ...args) {
    if (!active() || node.id !== id) return landmark.call(this, context, node, at, done, ...args);
    const image = ForestRenderer.image(done ? opened : closed);
    if (image.naturalWidth) ForestArt.fit(context, image, at.x, at.y, 38, 29);
  };
  const size = WorldCamera.size;
  WorldCamera.size = function(chapter, width, height) {
    if (chapter !== 0 || !active()) return size.call(this, chapter, width, height);
    const boardWidth = Math.max(width, 3600);
    return {width: boardWidth, height: boardWidth / 1.5};
  };
})();
