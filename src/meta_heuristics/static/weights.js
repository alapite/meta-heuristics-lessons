import {format, svg} from "./charts.js";
import {edges, length} from "./practice/route.js";

const name = pair => pair.map(id => id || "D").join("–");

// Prefer the middle of a leg. Reserve space for stops, their names and each
// preceding label. At crossings, move along the leg before moving off it.
function place([a, b], points, occupied, size, legs) {
  const [x, y] = points[a], [u, v] = points[b];
  const fits = (cx, cy) => cx >= 2 * size && cx <= 100 - 2 * size &&
    cy >= size && cy <= 100 - size &&
    !occupied.some(box => Math.abs(cx - box.x) < box.w + 1.8 * size &&
      Math.abs(cy - box.y) < box.h + .8 * size);
  // Penalize labels over other lines, especially at a crossing. Scale the
  // coordinates to the aspect ratio of a weight label before projecting.
  function crossings(cx, cy) {
    let count = 0;
    for (const [i, j] of legs) {
      if (i === a && j === b) continue;
      const dx = (points[j][0] - points[i][0]) / 2.5, dy = points[j][1] - points[i][1];
      const px = (cx - points[i][0]) / 2.5, py = cy - points[i][1];
      const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy)));
      if (Math.hypot(px - t * dx, py - t * dy) < size * .85) count++;
    }
    return count;
  }
  let best;
  for (let radius = 0; radius < 100 && (!best || radius < best.score); radius += 2) {
    for (const t of [.5, .35, .65, .22, .78]) {
      const ax = x + t * (u - x), ay = y + t * (v - y);
      for (let i = 0; i < (radius ? 12 : 1); i++) {
        const cx = ax + radius * Math.sin(i * Math.PI / 6);
        const cy = ay + radius * Math.cos(i * Math.PI / 6);
        if (!fits(cx, cy)) continue;
        const score = radius + 3 * crossings(cx, cy) + Math.abs(.5 - t) * 4;
        if (!best || score < best.score) best = {cx, cy, ax, ay, radius, score};
      }
    }
  }
  if (best) occupied.push({x: best.cx, y: best.cy, w: 1.8 * size, h: .8 * size});
  return best;
}

function annotate({map, points, route, added = [], removed = []}, mode) {
  map.querySelector(".weights")?.remove();
  if (mode === "off") return;
  const size = points.length > 8 ? 3 : 4.2;
  const occupied = points.map(([x, y]) => ({x, y: y - 2, w: 4, h: 6}));
  const layer = svg("g", {class: "weights", "aria-hidden": true});
  const changed = new Set(added.map(String));
  const legs = [...edges(route), ...removed];
  const draw = (pair, kind) => {
    const position = place(pair, points, occupied, size, legs);
    if (!position) return;
    const {cx, cy, ax, ay, radius} = position;
    const weight = format(length(points, [pair]));
    const badge = svg("g", {class: `weight ${kind}`, transform: `translate(${cx} ${cy})`});
    if (radius > size * .7) {
      layer.prepend(svg("line", {x1: ax, y1: ay, x2: cx, y2: cy}));
      layer.prepend(svg("circle", {cx: ax, cy: ay, r: .7}));
    }
    badge.append(svg("rect", {x: -1.77 * size, y: -.7 * size, width: 3.54 * size, height: 1.4 * size, rx: .8}),
      svg("text", {"font-size": size, "text-anchor": "middle", y: .34 * size}, weight));
    layer.append(badge);
  };
  for (const pair of added) draw(pair, "added");
  for (const pair of removed) draw(pair, "removed");
  if (mode === "all") {
    for (const pair of edges(route)) if (!changed.has(String(pair))) draw(pair, "retained");
  }
  map.append(layer);
}

// One control per diagram (including paired before/after maps). Keep the
// learner's choice while frames change, independently for each map size.
export function weightControl(container, {interactive = true} = {}) {
  const label = document.createElement("label");
  label.className = "weight-control";
  label.innerHTML = `Edge weights <select>
    <option value="all">${interactive ? "All edges" : "On"}</option>
    ${interactive ? '<option value="changed">Changed edges only</option>' : ""}
    <option value="off">Off</option>
  </select>`;
  const caption = container.querySelector(":scope > figcaption:first-child");
  if (caption) caption.after(label);
  else container.prepend(label);
  const select = label.querySelector("select");
  const preferences = new Map();
  return tours => {
    const count = tours[0].points.length;
    select.value = preferences.get(count) ?? (interactive && count > 8 ? "changed" : "all");
    const render = () => {
      for (const tour of tours) annotate(tour, select.value);
    };
    select.onchange = () => {
      preferences.set(count, select.value);
      render();
    };
    render();
  };
}

export function setupFigureWeights() {
  for (const figure of document.querySelectorAll(".concept-figure")) {
    const maps = figure.querySelectorAll("[data-tour]");
    if (!maps.length) continue;
    const tours = Array.from(maps, map => {
      const [points, route, added, removed] = JSON.parse(map.dataset.tour);
      map.setAttribute("viewBox", "0 0 100 100");
      const list = document.createElement("details");
      list.innerHTML = "<summary>Edge distances</summary>";
      list.className = "leg-list";
      map.after(list);
      describeEdges(list, points, route, added, removed);
      return {map, points, route, added, removed};
    });
    weightControl(figure, {interactive: false})(tours);
  }
}

export function describeEdges(list, points, route, added = [], removed = []) {
  const describe = pairs => pairs.map(pair => `${name(pair)}: ${format(length(points, [pair]))}`).join(", ");
  const text = document.createElement("p");
  text.textContent = `D = depot. ${describe(edges(route))}.`
    + (removed.length ? ` Removed: ${describe(removed)}. Added: ${describe(added)}.` : "");
  list.replaceChildren(list.querySelector("summary"), text);
}

export function breakdown(root, points, move) {
  root.replaceChildren();
  root.hidden = !move;
  if (!move) return;
  for (const key of ["removed", "added"]) {
    const group = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = key === "added" ? "Added" : "Removed";
    group.append(title);
    for (const pair of move[key]) {
      const row = document.createElement("div");
      const value = document.createElement("span");
      value.textContent = format(length(points, [pair]));
      row.append(name(pair), value);
      group.append(row);
    }
    const total = document.createElement("strong");
    total.textContent = `Total ${format(length(points, move[key]))}`;
    group.append(total);
    root.append(group);
  }
  const result = document.createElement("p");
  result.textContent = move.delta === 0 ? "Same length · 0.00" :
    `${move.delta < 0 ? "Saving" : "Extra distance"} ${format(Math.abs(move.delta))}`;
  const note = document.createElement("small");
  note.textContent = "D = depot. Change = added − removed. Totals use unrounded distances.";
  root.append(result, note);
}
