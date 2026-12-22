export const normalize = delta => Math.abs(delta) <= 1e-9 ? 0 : delta;

export function edges(route) {
  return route.map((a, i) => {
    const b = route.at(i - 1);
    return a < b ? [a, b] : [b, a];
  });
}

export function length(points, legs) {
  return legs.reduce((sum, [a, b]) => sum + Math.hypot(
    points[a][0] - points[b][0], points[a][1] - points[b][1],
  ), 0);
}

export const distance = (points, route) => length(points, edges(route));

export function changedEdges(previous, route) {
  if (!previous) return {added: [], removed: []};
  const before = edges(previous), after = edges(route);
  const difference = (left, right) => left.filter(([x, y]) =>
    !right.some(([u, v]) => x === u && y === v));
  return {added: difference(after, before), removed: difference(before, after)};
}

export function preview(points, input, kind, a, b) {
  const n = points.length;
  if (input.length !== n || input[0] !== 0 || new Set(input).size !== n ||
      input.some(id => !Number.isInteger(id) || id < 0 || id >= n) ||
      !["swap", "reverse"].includes(kind)) throw new Error("Invalid route or edit");
  const [i, j] = [input.indexOf(a), input.indexOf(b)].sort((x, y) => x - y);
  if (i < 1 || i === j) throw new Error("Choose two different non-depot stops");
  const route = input.slice();
  if (kind === "swap") [route[i], route[j]] = [route[j], route[i]];
  else route.splice(i, j - i + 1, ...input.slice(i, j + 1).reverse());
  const {added, removed} = changedEdges(input, route);
  const delta = normalize(length(points, added) - length(points, removed));
  return {route, distance: distance(points, route), delta, added, removed};
}
