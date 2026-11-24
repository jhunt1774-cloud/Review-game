// Coordinates traced against the Fallswood painting. Paths and deck share the same floor.
window.FallswoodGround = (() => {
  const entry = [50, 93.5];
  const entrance = [83.5, 9.75];
  const stops = {exit: [50, 97], lookout: [18, 31.5], shelter: [84, 47],
    puzzle: [23, 28.7], cache: [11.5, 30.8]};
  const fork = [50, 79];
  const west = [[44, 74], [37, 70], [30, 65], [27, 60], [25.5, 55], [21.5, 52], [20, 48],
    [21, 43], [21.2, 40], [19.6, 36.4], [18.5, 34]];
  const upper = [[23, 28.7], [24.6, 25], [27, 22], [33, 20.7], [41, 20], [46.5, 20.2],
    [51, 20.4], [56.5, 20.4], [62, 20.5], [67.5, 22.8], [72, 26], [75, 31], [75.5, 35],
    [72.5, 38.5], [69.5, 42.5], [71.5, 46.6], [77.5, 49.5]];
  const east = [[77, 55], [77.7, 60.5], [75.5, 64.5], [70.5, 68], [64.5, 71.5], [57, 74.5]];
  const gate = [[16.5, 31.4], [14, 31.1]];
  const vault = [[8.8, 29], [13.3, 28.6], [14.3, 30.1], [14.3, 32.3], [12.4, 33.2], [9.8, 32.4]];
  const points = (prefix, list) => list.map(([x, y], i) => [prefix + i, x, y]);
  const graph = [
    [['@exit', ...stops.exit], ['entry', ...entry], ['lower', 50, 87], ['fork', ...fork]],
    [['fork', ...fork], ...points('west', west), ['@lookout', ...stops.lookout]],
    [['@lookout', ...stops.lookout], ['@puzzle', ...stops.puzzle], ...points('upper', upper.slice(1)), ['shelterPath', 77.5, 49.5]],
    [['shelterPath', 77.5, 49.5], ['@shelter', ...stops.shelter]],
    [['shelterPath', 77.5, 49.5], ...points('east', east), ['fork', ...fork]],
    [['@lookout', ...stops.lookout], ['gate-a', ...gate[0]], ['gate-b', ...gate[1]], ['@cache', ...stops.cache]],
  ];
  const paths = [
    {r: 2.8, points: [stops.exit, entry, [50, 87], fork]},
    {r: 1.85, points: [fork, ...west, stops.lookout, ...upper]},
    {r: 2.05, points: [upper.at(-1), ...east, fork]},
    {r: 2.25, points: [upper.at(-1), [80.2, 48.3], stops.shelter]},
    {r: 1.0, points: [stops.lookout, gate[0]]},
  ];
  const clearings = [
    {x: 18.7, y: 31.3, rx: 2.7, ry: 2.25},
    {x: 82.5, y: 48.1, rx: 5.2, ry: 2.3},
    {x: 51, y: 90.8, rx: 3.2, ry: 4.2},
  ];
  return {entry, entrance, stops, gate, vault, paths, clearings, graph};
})();
