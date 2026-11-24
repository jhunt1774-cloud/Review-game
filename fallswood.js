// Fallswood extends Forest Path through the upper falls in the Studio preview.
(() => {
  'use strict';
  if (!window.StudioForest || !window.FallswoodGround) return;
  const d = window.FallswoodGround;
  const id = 'fallswood';
  const key = name => id + '-' + name;
  const point = ([x, y]) => ({x, y});
  const entrance = {id: key('entrance'), name: 'Trail to Fallswood', kind: 'dungeon',
    chapter: 0, stage: 0, ...point(d.entrance)};
  JourneyGuide.purposes[id] = 'Follow the upper falls trail into Fallswood';
  const forestPin = JourneyGuide.positions.find(area => area.id === 'region-0');
  const area = {id, name: 'Fallswood', chapter: 0, x: forestPin.x + 5, y: forestPin.y - 4};
  JourneyGuide.positions.push(area);
  JourneyGuide.roads.push({from: forestPin.id, to: id, points: [[forestPin.x, forestPin.y], [area.x, area.y]]});
  const status = JourneyGuide.status;
  JourneyGuide.status = function(campaign, zone) {
    if (zone.id !== id) return status.call(this, campaign, zone);
    return {current: campaign.dungeon?.id === id, complete: campaign.completed.includes(key('cache')),
      next: false, unlocked: true};
  };
  const surface = MapRoutes.graphs[0];
  const entry = surface.points.get('entry');
  surface.points.set(entrance.id, {...entrance});
  surface.edges.set(entrance.id, [{id: 'entry', cost: 1}]);
  surface.edges.get('entry').push({id: entrance.id, cost: 1});

  const spec = {
    id, chapter: 0, name: 'Fallswood', graph: MapRoutes.build(d.graph.map(line =>
      line.map(([name, x, y]) => [name.startsWith('@') ? key(name.slice(1)) : name, x, y]))),
    rooms: ['entry', key('lookout'), key('shelter'), key('puzzle'), key('cache')],
    surfaceEntry: point(d.entrance), joinPoint: entry, puzzle: 'Lookout signal',
    gateHint: 'Find both halves of the watch report and raise the lookout signal.',
  };
  SideAdventures.specs.push(spec);
  SideGeography.data.push({
    id, chapter: 0, asset: 'assets/fallswood-map.webp', description: 'The watch trail climbs above Forest Path’s waterfall.',
    exitDirection: 'southern', entry: d.entry, a: d.gate[0], b: d.gate[1],
    pass: {points: d.gate, r: .9}, sanctuary: d.vault, paths: d.paths, clearings: d.clearings,
    anchors: Object.fromEntries(Object.entries(d.stops).map(([name, at]) => [key(name), at])),
  });
  const terrain = SideGeography.terrain;
  SideGeography.terrain = function(map, point) {
    const cell = terrain.call(this, map, point);
    if (map !== id || cell !== 1) return cell;
    const bridge = point.x >= 45.5 && point.x <= 57.8 && point.y >= 18.5 && point.y <= 22.3;
    const stairs = point.x >= 17.6 && point.x <= 23.4 && point.y >= 34 && point.y <= 42;
    return bridge || stairs ? 3 : cell;
  };
  const nodes = [
    ['exit', 'dungeon-exit', 'Return to Forest Path'],
    ['lookout', 'side-event', 'Search the ruined lookout'],
    ['shelter', 'side-event', 'Check the ranger shelter'],
    ['puzzle', 'side-event', 'Raise the lookout signal'],
    ['cache', 'dungeon-cache', 'Open the sealed supply chest'],
  ].map(([name, kind, label]) => ({
    id: key(name), name: label, kind, chapter: 0, dungeon: id, stage: 0, optional: true,
    hidden: true, ...point(d.stops[name]),
  }));
  const byName = new Map(nodes.map(node => [node.id, node]));
  const next = campaign => ['lookout', 'shelter', 'puzzle', 'cache', 'exit']
    .find(name => !campaign.completed.includes(key(name)));
  const target = JourneyGuide.target;
  JourneyGuide.target = function(campaign) {
    return campaign?.dungeon?.id === id ? byName.get(key(next(campaign))) : target.call(this, campaign);
  };
  const goalLine = JourneyGuide.goalLine;
  JourneyGuide.goalLine = function(campaign) {
    if (campaign?.dungeon?.id !== id) return goalLine.call(this, campaign);
    return {
      lookout: 'Find the watch report at the ruined lookout on the west trail.',
      shelter: 'Cross the stone bridge to check the ranger shelter.',
      puzzle: 'Return to the lookout and raise the signal.',
      cache: 'Search the opened supply terrace for equipment.',
      exit: 'The watch is restored. Explore the loop or follow the south trail back.',
    }[next(campaign)];
  };
  FOREST_NODES.push(entrance, ...nodes);
  SideAdventures.byNode.set(entrance.id, {spec, key: 'entrance'});
  for (const node of nodes) SideAdventures.byNode.set(node.id, {spec, key: node.id.slice(id.length + 1)});
  EquipmentLoot.catalog.push(
    {source: key('lookout'), id: key('bow'), name: 'Fallswood ranger bow', slot: 'weapon', role: 2,
      rarity: 'uncommon', damage: 4, hp: 0, guard: 0, skill: 0},
    {source: key('cache'), id: key('mail'), name: 'Lookout ward mail', slot: 'armor', role: null,
      rarity: 'rare', damage: 0, hp: 14, guard: .03, skill: 0},
  );
  QuestBoard.quests.push(
    {id: key('survey'), chapter: 0, name: 'The missing watch report', giver: 'Fallswood watch',
      story: 'Search the ruined lookout and the ranger shelter on opposite branches.',
      goals: [{id: key('lookout'), label: 'Search the lookout'}, {id: key('shelter'), label: 'Check the shelter'}], gold: 20, xp: 35},
    {id: key('supplies'), chapter: 0, name: 'Signal for supplies', giver: 'Fallswood watch',
      story: 'Find the two halves of the watch report, then raise the signal to open the supply terrace.',
      goals: [{id: key('puzzle'), label: 'Raise the signal'}, {id: key('cache'), label: 'Recover the supplies'}], gold: 24, xp: 45},
  );

  const allowed = DungeonRules.allowed;
  DungeonRules.allowed = function(campaign, node) {
    if (node.id === key('puzzle')) return campaign.completed.includes(key('lookout')) &&
      campaign.completed.includes(key('shelter')) && !campaign.completed.includes(node.id);
    if (node.id === key('cache')) return campaign.completed.includes(key('puzzle')) &&
      !campaign.completed.includes(node.id);
    return allowed.call(this, campaign, node);
  };
  const interact = DungeonRules.interact;
  DungeonRules.interact = function(state, node, ui) {
    if (node.id === entrance.id) {
      const campaign = state.campaign;
      campaign.dungeon = {id, returnPosition: {...campaign.explorePosition}, returnLocation: campaign.location};
      campaign.location = 'entry';
      campaign.explorePosition = {...point(d.entry), chapter: 0};
      ui.world();
      return;
    }
    if (node.id === key('exit')) {
      const campaign = state.campaign;
      const previous = campaign.dungeon;
      delete campaign.dungeon;
      SideGeography.returnToTrail(campaign, previous, id);
      ui.world();
      return;
    }
    if (node.dungeon !== id) return interact.call(this, state, node, ui);
    if (!this.allowed(state.campaign, node)) return;
    const rewards = {
      [key('lookout')]: [24, 12, 0, 0, 'Found the west half of the watch report. The ranger bow is in your pack.'],
      [key('shelter')]: [20, 8, 1, 0, 'Found the east half of the report and a healing potion.'],
      [key('puzzle')]: [30, 10, 0, 1, 'The lookout signal is up. The supply terrace is open.'],
      [key('cache')]: [45, 24, 1, 1, 'Recovered Lookout ward mail and supplies. Equip the mail at camp.'],
    };
    const [xp, gold, potions, runes, message] = rewards[node.id];
    if (DungeonRules.reward(state, node.id, xp, gold, potions, runes, node.name)) {
      ui.save();
      ui.world();
      ui.notice(node.name, message);
    }
  };

  const trailButton = document.createElement('button');
  trailButton.type = 'button';
  trailButton.hidden = true;
  trailButton.textContent = 'Walk to Fallswood';
  document.getElementById('crypt-interact').before(trailButton);
  const decorate = DungeonRules.decorate;
  DungeonRules.decorate = function(campaign) {
    const result = decorate.call(this, campaign);
    trailButton.hidden = campaign.viewChapter !== 0 || !!campaign.dungeon;
    return result;
  };
  trailButton.onclick = () => {
    const campaign = DungeonRules.campaign;
    const closed = !RegionGates.open(0, campaign.completed);
    const route = MouseNavigation.route(0, campaign.explorePosition || OpenPaintedMaps.layout.entry, entrance, closed);
    document.getElementById('explore-tip').textContent = route ?
      'Walking to Fallswood. Use the entrance when you arrive.' : 'The party needs a clear route to the upper falls.';
    if (route) MouseNavigation.path = route;
  };

  const landmark = ForestArt.landmark;
  ForestArt.landmark = function(context, node, at, done, ...args) {
    landmark.call(this, context, node, at, done, ...args);
    if (node.id !== key('lookout') && node.id !== key('cache')) return;
    const image = ForestRenderer.image(done ? 'assets/map-painted-chest-open.webp' : 'assets/map-painted-chest-closed.webp');
    if (image.naturalWidth) ForestArt.fit(context, image, at.x + 13, at.y - 3, 37, 26);
  };
})();
