// Shared drawing helpers for the lab, the concept figures, and the comparison page.

// Keyed by slug, in lesson order (string keys keep their insertion order).
export const algorithms = Object.fromEntries(
  JSON.parse(document.getElementById("algorithms").textContent).map(item => [
    item.slug, {...item, color: `var(--${item.slug}, ${item.color})`},
  ]),
);
export const format = (value) => value.toFixed(2);
export const byId = (id) => document.getElementById(id);

export function svg(tag, attributes = {}, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

export function linear([d0, d1], [r0, r1]) {
  return (value) => r0 + (r1 - r0) * (value - d0) / ((d1 - d0) || 1);
}

/** Round numbers for axis ticks: about `count` steps of 1, 2, or 5 × 10^k. */
export function ticks(low, high, count = 4) {
  const raw = (high - low) / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw);
  const values = [];
  for (let value = Math.ceil(low / step) * step; value <= high + 1e-9; value += step) values.push(value);
  return values;
}

/** Show an HTML tooltip near a point given in the SVG's own coordinates. */
export function showTooltip(tooltip, chart, x, y, html) {
  const box = chart.getBoundingClientRect();
  const view = chart.viewBox.baseVal;
  const left = (x - view.x) * box.width / view.width;
  const top = (y - view.y) * box.height / view.height;
  tooltip.innerHTML = html;
  tooltip.hidden = false;
  const flip = left > box.width * 0.6;
  tooltip.style.left = `${flip ? left - tooltip.offsetWidth - 12 : left + 12}px`;
  tooltip.style.top = `${Math.max(0, top - tooltip.offsetHeight - 8)}px`;
}

/** Convert a pointer event to the SVG's own coordinates. */
export function pointerPosition(chart, event) {
  const box = chart.getBoundingClientRect();
  const view = chart.viewBox.baseVal;
  return [
    view.x + (event.clientX - box.left) * view.width / box.width,
    view.y + (event.clientY - box.top) * view.height / box.height,
  ];
}

const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
const edges = (order) => order.map((stop, i) => edgeKey(order.at(i - 1), stop));

/**
 * Draw a closed tour on a 0–100 map. With `previous`, edges that are new since that tour are
 * drawn heavier and removed edges are dashed. Stops in `ring` are circled.
 */
export function drawTour(map, points, order, {color, previous, ring = [], ringDashed = false, labels = true} = {}) {
  map.replaceChildren();
  const location = (stop) => points[stop];
  if (previous) {
    const now = new Set(edges(order));
    for (const key of edges(previous)) {
      if (now.has(key)) continue;
      const [a, b] = key.split("-").map(Number);
      map.append(svg("line", {
        x1: location(a)[0], y1: location(a)[1], x2: location(b)[0], y2: location(b)[1], class: "removed-edge",
      }));
    }
  }
  map.append(svg("polygon", {
    points: order.map((stop) => location(stop).join(",")).join(" "), class: "tour-line", stroke: color,
  }));
  if (previous) {
    const before = new Set(edges(previous));
    order.forEach((stop, i) => {
      const from = order.at(i - 1);
      if (before.has(edgeKey(from, stop))) return;
      map.append(svg("line", {
        x1: location(from)[0], y1: location(from)[1], x2: location(stop)[0], y2: location(stop)[1],
        class: "new-edge", stroke: color,
      }));
    });
  }
  for (const stop of ring) {
    const [x, y] = location(stop);
    map.append(svg("circle", {cx: x, cy: y, r: 4, class: ringDashed ? "move-ring dashed" : "move-ring"}));
  }
  points.forEach(([x, y], stop) => {
    map.append(svg("circle", {cx: x, cy: y, r: stop === 0 ? 2.4 : 1.7, class: stop === 0 ? "depot" : "stop"}));
    if (labels) {
      map.append(svg("text", {x, y: y - 3.4, "text-anchor": "middle", class: "stop-label"}, stop === 0 ? "D" : stop));
    }
  });
}

export const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const isOptimal = (value, optimum) => optimum != null && Math.abs(value - optimum) < 1e-6;

/** Strip plot of each algorithm's final distances, one row per algorithm, plus a table view. */
export function drawSeeds({chart, tooltip, summary, table}, data) {
  const {results, seeds, problem} = data;
  const slugs = Object.keys(results);
  const all = slugs.flatMap((slug) => results[slug]);
  const known = problem.optimum != null;
  const low = known ? Math.min(problem.optimum, ...all) : Math.min(...all);
  const high = Math.max(...all);
  const pad = Math.max((high - low) * 0.05, 1);
  const x = linear([low - pad, high + pad], [200, 980]);
  const rowHeight = 44;
  const top = 22;
  const y = (row) => top + rowHeight * row + rowHeight / 2;
  const bottom = top + rowHeight * slugs.length;
  chart.setAttribute("viewBox", `0 0 1000 ${bottom + 38}`);
  chart.replaceChildren();

  for (const value of ticks(low - pad, high + pad, 6)) {
    chart.append(svg("line", {x1: x(value), x2: x(value), y1: top, y2: bottom, class: "chart-grid"}));
    chart.append(svg("text", {x: x(value), y: bottom + 16, "text-anchor": "middle", class: "axis-text"}, value));
  }
  chart.append(svg("text", {x: 980, y: bottom + 34, "text-anchor": "end", class: "axis-text"}, "Best tour length found (map units)"));
  tooltip.hidden = true;
  if (known) {
    chart.append(svg("line", {x1: x(problem.optimum), x2: x(problem.optimum), y1: top - 8, y2: bottom, class: "optimum-line"}));
    chart.append(svg("text", {x: x(problem.optimum) + 5, y: top - 8, class: "axis-text"}, `exact optimum ${format(problem.optimum)}`));
  }

  const marks = [];
  slugs.forEach((slug, row) => {
    const values = results[slug];
    chart.append(svg("text", {x: 0, y: y(row) + 4, class: "row-label"}, algorithms[slug].name));
    // Runs often end on exactly the same tour. Spread each group of equal values evenly down
    // the row, and print the count beside groups too dense to count by eye.
    const groups = new Map();
    values.forEach((value, i) => {
      const key = value.toFixed(6);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(i);
    });
    for (const members of groups.values()) {
      const value = values[members[0]];
      const spacing = Math.min(4, 32 / members.length);
      members.forEach((i, k) => {
        const cy = y(row) + (k - (members.length - 1) / 2) * spacing;
        chart.append(svg("circle", {cx: x(value), cy, r: 4, fill: algorithms[slug].color, class: "seed-dot"}));
        marks.push({cx: x(value), cy, slug, value, seed: seeds[i]});
      });
      if (members.length >= 4) {
        chart.append(svg("text", {x: x(value) + 7, y: y(row) - 10, class: "axis-text count"}, `×${members.length}`));
      }
    }
    const middle = median(values);
    chart.append(svg("line", {x1: x(middle), x2: x(middle), y1: y(row) - 19, y2: y(row) + 19, class: "median-tick"}));
  });

  chart.onpointermove = (event) => {
    const [px, py] = pointerPosition(chart, event);
    let nearest = null;
    let distance = 10;
    for (const mark of marks) {
      const gap = Math.hypot(mark.cx - px, mark.cy - py);
      if (gap < distance) [nearest, distance] = [mark, gap];
    }
    if (!nearest) {
      tooltip.hidden = true;
      return;
    }
    const gap = known ? (nearest.value / problem.optimum - 1) * 100 : null;
    showTooltip(tooltip, chart, nearest.cx, nearest.cy,
      `<strong>${algorithms[nearest.slug].name}</strong><br>Seed ${nearest.seed}: ${format(nearest.value)}`
      + (known ? `<br>${isOptimal(nearest.value, problem.optimum) ? "Exact optimum" : `${format(gap)}% above optimum`}` : ""));
  };
  chart.onpointerleave = () => { tooltip.hidden = true; };

  const hits = slug => results[slug].filter(v => isOptimal(v, problem.optimum)).length;
  const benchmark = known ? `Exact optimum reached, out of ${seeds.length} seeds: `
    + slugs.map(slug => `${algorithms[slug].name} ${hits(slug)}`).join(" · ") : `Best observed: ${format(low)}`;
  summary.textContent = `${benchmark}. The short vertical tick in each row marks the median run.`;
  chart.setAttribute("aria-label", `Best distance for each of ${seeds.length} seeds. ${summary.textContent}`);

  const rows = slugs.map((slug) => {
    const values = results[slug];
    return [algorithms[slug].name, format(Math.min(...values)), format(median(values)), format(Math.max(...values)),
      ...(known ? [`${hits(slug)} / ${values.length}`] : [])];
  });
  table.replaceChildren(dataTable("Search summary",
    ["Search", "Best", "Median", "Worst", ...(known ? ["Exact optimum"] : [])], rows));
  const individual = dataTable(known ? `Best distances by seed · optimum ${format(problem.optimum)}` : "Best observed by seed",
    ["Seed", ...slugs.map(slug => algorithms[slug].name)],
    seeds.map((seed, i) => [seed, ...slugs.map(slug => {
      const value = results[slug][i];
      return format(value) + (isOptimal(value, problem.optimum) ? " (optimal)" : "");
    })]));
  table.append(individual);
  table.tabIndex = 0;
}

export function dataTable(title, headings, rows) {
  const table = document.createElement("table");
  table.className = "data-table";
  table.createCaption().textContent = title;
  const head = table.createTHead().insertRow();
  for (const text of headings) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = text;
    head.append(cell);
  }
  const body = table.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    values.forEach((value, i) => {
      const cell = document.createElement(i ? "td" : "th");
      if (!i) cell.scope = "row";
      cell.textContent = value;
      row.append(cell);
    });
  }
  return table;
}

export async function postJSON(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify(body),
  });
  if (response.status === 422) {
    const {detail} = await response.json().catch(() => ({})) ?? {};
    const issue = Array.isArray(detail) ? detail[0] : null;
    const path = Array.isArray(issue?.loc) ? issue.loc.filter(key => key !== "body" &&
      (Number.isInteger(key) || /^[a-z_]{1,32}$/i.test(key))).join(".") : "";
    const message = typeof detail === "string" ? detail : issue?.msg;
    if (typeof message === "string" && message.trim() && !/traceback|[\r\n]/i.test(message)) {
      throw new Error(`${path ? `${path}: ` : ""}${message.slice(0, 240)}`);
    }
    throw new Error("Check the settings and try again.");
  }
  if (!response.ok) throw new Error("The server could not finish the run. Try again.");
  return response.json();
}

export const describeError = (error) => (error instanceof TypeError
  ? "Could not reach the search server. Try again." : error.message);
