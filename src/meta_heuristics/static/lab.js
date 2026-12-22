import {
  algorithms, byId, describeError, drawSeeds, drawTour, format, linear, pointerPosition, postJSON,
  showTooltip, svg, ticks,
} from "./charts.js";
import {explain, setupPrediction} from "./learning.js";
import {frameTables, historyTables} from "./records.js";
import {setupPractice} from "./practice/index.js";
import {ask, buildQuestion} from "./practice/checkpoints.js";
import {setupFigureWeights, weightControl} from "./weights.js";
import {changedEdges} from "./practice/route.js";
import {setupMatch} from "./practice/match.js";

const form = byId("lab-form");
const algorithm = form.dataset.algorithm;
const pseudocodeEvents = JSON.parse(form.dataset.events);
const descends = algorithm === "hill-climbing" || algorithm === "two-opt";
const edit = algorithm === "two-opt"
  ? {noun: "reversal", describe: (a, b) => `reverse ${a} … ${b}`}
  : {noun: "swap", describe: (a, b) => `swap ${a} ↔ ${b}`};
const stopName = (stop) => (stop === 0 ? "D" : stop);

const events = {
  start: {text: "Start with a seeded random tour.", color: "#262a22", height: 22},
  improved: {text: "Found a new shortest tour.", color: "#262a22", height: 22},
  plateau: {text: `No improving ${edit.noun} exists in this neighborhood.`, color: "#ab3726", height: 22},
  budget: {text: "The budget ran out before all neighbors could be checked.", color: "#ab3726", height: 22},
  uphill: {text: "Accepted an uphill move: the current tour is longer.", color: "#ab3726", height: 15},
  accepted: {text: "Accepted a tour that is no longer than the current one.", color: "#59594b", height: 10},
  rejected: {text: "Rejected the longer tour and kept the current route.", color: "#c9bfa9", height: 6},
  generation: {text: "Showing the shortest tour in this population.", color: "#262a22", height: 22},
};
const eventLabels = {
  start: "start", improved: "new best", plateau: "stuck", budget: "budget out", uphill: "uphill accepted",
  accepted: "downhill accepted", rejected: "rejected",
};

const GRID_COLORS = {shorter: [44, 122, 123], neutral: [233, 228, 216], longer: [163, 83, 46]};
const PLOT = {left: 56, right: 464, top: 16, bottom: 206};
const STOPPABLE = new Set(["hill-climbing", "two-opt"]);

let run;
let comparisons;
let index = 0;
let timer = null;
let lastSettings = null;
const defaults = JSON.stringify(readSettings());

function readSettings() {
  const settings = {};
  for (const [key, value] of new FormData(form)) settings[key] = key === "problem" ? value : Number(value);
  return settings;
}

// ---------- Scales shared by the chart and its strips ----------

function chartScales() {
  const series = comparisons ?? [[algorithm, run]];
  const traces = series.map(([, result]) => result.trace);
  const values = traces.flatMap((trace) => trace.flatMap((frame) => [
    frame.best_distance, ...(comparisons ? [] : [frame.distance, frame.population_mean ?? frame.distance]),
  ]));
  const optimum = run.problem.optimum;
  const low = Math.min(optimum, ...values);
  const high = Math.max(...values);
  const pad = Math.max((high - low) * 0.06, 1);
  const last = Math.max(...traces.map((trace) => trace.at(-1).evaluations));
  return {
    last,
    low: low - pad,
    high: high + pad,
    x: linear([0, last], [PLOT.left, PLOT.right]),
    y: linear([low - pad, high + pad], [PLOT.bottom, PLOT.top]),
  };
}

function stepPath(frames, x, y, value) {
  const [first, ...rest] = frames;
  return rest.reduce(
    (line, frame) => `${line} H${x(frame.evaluations)} V${y(value(frame))}`,
    `M${x(first.evaluations)} ${y(value(first))}`,
  );
}

function linePath(frames, x, y, value) {
  return frames.map((frame, i) => `${i ? "L" : "M"}${x(frame.evaluations)} ${y(value(frame))}`).join(" ");
}

// ---------- Main chart ----------

function legendItem(color, label, style = "solid") {
  const item = document.createElement("span");
  const swatch = document.createElement("i");
  swatch.className = `swatch ${style}`;
  swatch.style.borderColor = color;
  item.append(swatch, label);
  return item;
}

function drawLegend() {
  const color = algorithms[algorithm].color;
  let items = [];
  if (comparisons) {
    items = comparisons.map(([slug, result]) => legendItem(
      algorithms[slug].color, `${algorithms[slug].name}: ${format(result.trace.at(-1).best_distance)}`,
    ));
  } else if (algorithm === "simulated-annealing") {
    items = [legendItem(color, "Best so far"), legendItem(color, "Current tour", "thin")];
  } else if (algorithm === "genetic-algorithms") {
    items = [legendItem(color, "Best in population"), legendItem(color, "Population mean", "dashed")];
  }
  byId("legend").replaceChildren(...items);
  byId("legend").hidden = items.length === 0;
  byId("chart-title").textContent = comparisons ? "Best tour length so far, all four searches"
    : {"simulated-annealing": "Tour length: best and current",
      "genetic-algorithms": "Tour length: best and population mean"}[algorithm] ?? "Best tour length so far";
}

function drawChart(frame) {
  const chart = byId("chart");
  const {x, y, low, high, last} = chartScales();
  chart.replaceChildren();
  for (const value of ticks(low, high, 4)) {
    chart.append(svg("line", {x1: PLOT.left, x2: PLOT.right, y1: y(value), y2: y(value), class: "chart-grid"}));
    chart.append(svg("text", {x: PLOT.left - 6, y: y(value) + 4, "text-anchor": "end", class: "axis-text"}, value));
  }
  for (const value of ticks(0, last, 4)) {
    chart.append(svg("text", {x: x(value), y: PLOT.bottom + 16, "text-anchor": "middle", class: "axis-text"}, value));
  }
  chart.append(svg("text", {x: PLOT.right, y: PLOT.bottom + 36, "text-anchor": "end", class: "axis-text"}, "Evaluations"));
  chart.append(svg("text", {x: PLOT.left, y: PLOT.top - 4, class: "axis-text"}, "Tour length (map units)"));

  const optimum = run.problem.optimum;
  chart.append(svg("line", {x1: PLOT.left, x2: PLOT.right, y1: y(optimum), y2: y(optimum), class: "optimum-line"}));
  chart.append(svg("text", {x: PLOT.right, y: y(optimum) - 5, "text-anchor": "end", class: "axis-text"},
    `exact optimum ${format(optimum)}`));

  if (comparisons) {
    for (const [slug, result] of comparisons) {
      const color = algorithms[slug].color;
      const trace = result.trace;
      chart.append(svg("path", {d: stepPath(trace, x, y, (f) => f.best_distance), class: "series", stroke: color}));
      const end = trace.at(-1);
      if (STOPPABLE.has(slug) && end.evaluations < last) {
        chart.append(svg("path", {
          d: `M${x(end.evaluations)} ${y(end.best_distance)} H${x(last)}`, class: "series stopped", stroke: color,
        }));
        chart.append(svg("text", {
          x: x(end.evaluations) + 4, y: y(end.best_distance) - 5, class: "axis-text",
        }, "stopped"));
      }
      chart.append(svg("circle", {cx: x(end.evaluations), cy: y(end.best_distance), r: 4, fill: color, class: "end-dot"}));
    }
  } else {
    const color = algorithms[algorithm].color;
    const shown = run.trace.slice(0, index + 1);
    if (algorithm === "simulated-annealing") {
      chart.append(svg("path", {d: linePath(shown, x, y, (f) => f.distance), class: "series thin", stroke: color}));
    }
    if (algorithm === "genetic-algorithms") {
      chart.append(svg("path", {d: linePath(shown, x, y, (f) => f.population_mean), class: "series dashed", stroke: color}));
    }
    chart.append(svg("path", {d: stepPath(shown, x, y, (f) => f.best_distance), class: "series", stroke: color}));
  }
  chart.append(svg("circle", {
    cx: x(frame.evaluations), cy: y(frame.best_distance), r: 5.5, fill: algorithms[algorithm].color, class: "end-dot",
  }));
  chart.append(svg("line", {x1: 0, x2: 0, y1: PLOT.top, y2: PLOT.bottom, class: "crosshair", visibility: "hidden"}));

  const first = run.trace[0];
  const gap = (frame.best_distance / optimum - 1) * 100;
  chart.setAttribute("aria-label", `${algorithms[algorithm].name}: best tour length went from ${format(first.best_distance)} `
    + `to ${format(frame.best_distance)} after ${frame.evaluations} evaluations, `
    + `${gap < 1e-6 ? "matching the exact optimum" : `${format(gap)}% above the exact optimum`}.`);
}

function nearestIndex(evaluations) {
  let best = 0;
  run.trace.forEach((frame, i) => {
    if (Math.abs(frame.evaluations - evaluations) < Math.abs(run.trace[best].evaluations - evaluations)) best = i;
  });
  return best;
}

function frameAt(trace, evaluations) {
  return trace.findLast((frame) => frame.evaluations <= evaluations) ?? trace[0];
}

function chartHover(event) {
  const chart = byId("chart");
  const [px] = pointerPosition(chart, event);
  const {x, last} = chartScales();
  const evaluations = Math.max(0, Math.min(last, (px - PLOT.left) / (PLOT.right - PLOT.left) * last));
  const crosshair = chart.querySelector(".crosshair");
  let html;
  let at;
  if (comparisons) {
    at = Math.round(evaluations);
    html = `<strong>Evaluation ${at}</strong>` + comparisons.map(([slug, result]) => {
      const frame = frameAt(result.trace, at);
      return `<br><i class="dot" style="background:${algorithms[slug].color}"></i>${algorithms[slug].name}: ${format(frame.best_distance)}`;
    }).join("");
  } else {
    const frame = run.trace[nearestIndex(evaluations)];
    at = frame.evaluations;
    html = `<strong>Evaluation ${at}</strong><br>Best: ${format(frame.best_distance)}`;
    if (algorithm === "simulated-annealing") html += `<br>Current: ${format(frame.distance)}`;
    if (frame.population_mean !== null) html += `<br>Mean: ${format(frame.population_mean)}`;
    html += `<br>${eventLabels[frame.event] ?? "generation"}`;
  }
  crosshair.setAttribute("x1", x(at));
  crosshair.setAttribute("x2", x(at));
  crosshair.setAttribute("visibility", "visible");
  showTooltip(byId("chart-tooltip"), chart, x(at), PLOT.top + 20, `${html}<br><small>Click to jump here</small>`);
}

// ---------- Strips: temperature and events ----------

function drawTemperature(frame) {
  const strip = byId("temperature");
  if (!strip) return;
  const {x} = chartScales();
  const trace = run.trace;
  const high = trace[0].temperature;
  const low = trace.at(-1).temperature;
  const y = linear([low, high], [56, 8]);
  const color = algorithms[algorithm].color;
  strip.replaceChildren(
    svg("line", {x1: PLOT.left, x2: PLOT.right, y1: 56, y2: 56, class: "chart-grid"}),
    svg("path", {d: linePath(trace, x, y, (f) => f.temperature), class: "series thin", stroke: color}),
    svg("path", {d: linePath(trace.slice(0, index + 1), x, y, (f) => f.temperature), class: "series", stroke: color}),
    svg("circle", {cx: x(frame.evaluations), cy: y(frame.temperature), r: 4.5, fill: color, class: "end-dot"}),
    svg("text", {x: PLOT.left - 6, y: 12, "text-anchor": "end", class: "axis-text"}, format(high)),
    svg("text", {x: PLOT.left - 6, y: 58, "text-anchor": "end", class: "axis-text"}, format(low)),
    svg("text", {
      x: x(frame.evaluations) + (x(frame.evaluations) > 380 ? -8 : 8),
      y: Math.max(14, y(frame.temperature) - 8),
      "text-anchor": x(frame.evaluations) > 380 ? "end" : "start",
      class: "axis-text",
    }, `T = ${format(frame.temperature)}`),
  );
}

function drawEventStrip(frame) {
  const strip = byId("event-strip");
  if (!strip) return;
  const {x} = chartScales();
  strip.replaceChildren(svg("line", {x1: PLOT.left, x2: PLOT.right, y1: 24, y2: 24, class: "chart-grid"}));
  run.trace.forEach((step, i) => {
    const style = events[step.event];
    strip.append(svg("line", {
      x1: x(step.evaluations), x2: x(step.evaluations), y1: 24, y2: 24 - style.height,
      stroke: style.color, class: i > index ? "event-tick later" : "event-tick",
    }));
  });
  strip.append(svg("path", {d: `M${x(frame.evaluations)} 28 l-4 -4 h8 z`, class: "strip-marker"}));
  const present = [...new Set(run.trace.map((step) => step.event))].filter((name) => eventLabels[name]);
  byId("event-key").replaceChildren(...present.map((name) => {
    const item = document.createElement("span");
    const tick = document.createElement("i");
    tick.style.background = events[name].color;
    tick.style.height = `${Math.max(4, events[name].height / 2)}px`;
    item.append(tick, eventLabels[name]);
    return item;
  }));
}

// ---------- Neighborhood grid ----------

function mix(from, to, t) {
  return `rgb(${from.map((c, i) => Math.round(c + (to[i] - c) * t)).join(",")})`;
}

function drawNeighborhood(frame) {
  const grid = byId("neighborhood");
  if (!grid) return;
  const note = byId("neighborhood-note");
  const stops = run.problem.points.length - 1;
  // Pairs (a, b) with a < b: rows are stops 1 … n−1, columns are stops 2 … n.
  const size = 224 / (stops - 1);
  const origin = 32;
  const left = (column) => origin + (column - 2) * size;
  const top = (row) => origin + (row - 1) * size;
  grid.replaceChildren();
  for (let stop = 1; stop < stops; stop += 1) {
    grid.append(svg("text", {x: left(stop + 1) + size / 2, y: origin - 6, "text-anchor": "middle", class: "grid-label"}, stop + 1));
    grid.append(svg("text", {x: origin - 6, y: top(stop) + size / 2 + 3.5, "text-anchor": "end", class: "grid-label"}, stop));
  }
  // Outline every pair so an unscored or partial sweep still shows the full neighborhood.
  for (let a = 1; a <= stops; a += 1) {
    for (let b = a + 1; b <= stops; b += 1) {
      grid.append(svg("rect", {
        x: left(b) + 0.5, y: top(a) + 0.5, width: size - 1, height: size - 1,
        class: "grid-empty",
      }));
    }
  }
  const cells = frame.neighborhood ?? [];
  const largest = Math.max(1e-9, ...cells.map(([, , delta]) => Math.abs(delta)));
  const [moveA, moveB] = frame.move ?? [];
  const marks = [];
  for (const [a, b, delta] of cells) {
    const [row, column] = a < b ? [a, b] : [b, a];
    const cx = left(column);
    const cy = top(row);
    const t = Math.sqrt(Math.abs(delta) / largest);
    const fill = Math.abs(delta) < 1e-9 ? mix(GRID_COLORS.neutral, GRID_COLORS.neutral, 0)
      : mix(GRID_COLORS.neutral, delta < 0 ? GRID_COLORS.shorter : GRID_COLORS.longer, t);
    const chosen = a === moveA && b === moveB;
    grid.append(svg("rect", {
      x: cx + 0.5, y: cy + 0.5, width: size - 1, height: size - 1, fill, rx: 1.5,
      class: chosen ? "grid-cell chosen" : "grid-cell",
    }));
    if (stops <= 8) {  // Label values only while cells are large enough to read.
      grid.append(svg("text", {
        x: cx + size / 2, y: cy + size / 2 + 3.5, "text-anchor": "middle",
        class: t > 0.62 ? "grid-value light" : "grid-value",
      }, `${delta > 0 ? "+" : ""}${delta.toFixed(1)}`));
    }
    marks.push({cx: cx + size / 2, cy: cy + size / 2, a, b, delta, chosen});
  }
  grid.onpointermove = (event) => {
    const [px, py] = pointerPosition(grid, event);
    const mark = marks.find((m) => Math.abs(m.cx - px) < size / 2 && Math.abs(m.cy - py) < size / 2);
    if (!mark) {
      byId("grid-tooltip").hidden = true;
      return;
    }
    const verdict = mark.delta < -1e-9 ? "shorter" : mark.delta > 1e-9 ? "longer" : "the same length";
    showTooltip(byId("grid-tooltip"), grid, mark.cx, mark.cy,
      `<strong>${edit.describe(mark.a, mark.b)}</strong><br>${mark.delta > 0 ? "+" : ""}${format(mark.delta)}: ${verdict}`
      + (mark.chosen ? "<br>The move taken" : ""));
  };
  grid.onpointerleave = () => { byId("grid-tooltip").hidden = true; };

  const total = stops * (stops - 1) / 2;
  const better = cells.filter(([, , delta]) => delta < -1e-9).length;
  if (!frame.neighborhood) {
    note.textContent = "Advance a frame to see the first sweep: one cell for each of the "
      + `${total} ${edit.noun}s around this tour.`;
  } else if (frame.event === "improved") {
    const taken = cells.find(([a, b]) => a === moveA && b === moveB);
    note.textContent = `${better} of ${cells.length} tested ${edit.noun}s were shorter. The search took the best tested move, `
      + `${edit.describe(moveA, moveB)}, saving ${format(-taken[2])}.`;
  } else if (frame.event === "plateau") {
    note.textContent = `None of the ${cells.length} ${edit.noun}s is shorter, so this tour is a local optimum `
      + `for the ${edit.noun} edit.`;
  } else {
    note.textContent = `The budget ran out after ${cells.length} of ${total} ${edit.noun}s; empty cells were never scored.`;
  }
  grid.setAttribute("aria-label", `Neighborhood grid. ${note.textContent}`);
}

// ---------- Frame rendering ----------

function eventDetail(frame) {
  let detail = events[frame.event].text;
  if (descends && frame.event === "improved" && frame.move) {
    const taken = frame.neighborhood.find(([a, b]) => a === frame.move[0] && b === frame.move[1]);
    detail = `Best of ${frame.neighborhood.length} ${edit.noun}s: ${edit.describe(...frame.move.map(stopName))} `
      + `saves ${format(-taken[2])}.`;
  }
  if (frame.delta !== null && frame.move) {
    const [a, b] = frame.move.map(stopName);
    let proposal = `Proposed swap ${a} ↔ ${b}: Δ = ${frame.delta > 0 ? "+" : ""}${format(frame.delta)}.`;
    if (frame.delta > 0) {
      const chance = Math.exp(-frame.delta / frame.temperature) * 100;
      proposal += ` At T = ${format(frame.temperature)} the chance of accepting is ${chance < 0.1 ? "under 0.1" : chance.toFixed(1)}%.`;
    }
    detail = `${proposal} ${detail}`;
  } else if (frame.temperature !== null) {
    detail += ` Temperature: ${format(frame.temperature)}.`;
  }
  if (frame.population_mean !== null) detail += ` Population mean: ${format(frame.population_mean)}.`;
  return detail;
}

const routeWeights = weightControl(document.querySelector(".route-panel"));
setupFigureWeights();

function drawMap(frame) {
  const showBest = byId("show-best").checked;
  const order = showBest ? frame.best_route : frame.route;
  const before = index > 0 ? run.trace[index - 1] : null;
  const previous = before ? (showBest ? before.best_route : before.route) : null;
  drawTour(byId("route"), run.problem.points, order, {
    color: algorithms[algorithm].color,
    previous,
    ring: showBest || !frame.move ? [] : frame.move,
    ringDashed: frame.event === "rejected",
  });
  routeWeights([{map: byId("route"), points: run.problem.points, route: order,
    ...changedEdges(previous, order)}]);
  byId("tour-order").textContent = [...order.map((stop) => (stop === 0 ? "Depot" : stop)), "Depot"].join(" → ");
  byId("route").setAttribute("aria-label", `${showBest ? "Best" : "Current"} tour on ${run.problem.name}: `
    + byId("tour-order").textContent);
  if (byId("records").open) frameTables(run, index, algorithm);
}

function highlightPseudocode(frame) {
  const line = index === 0 ? 0 : pseudocodeEvents[frame.event] ?? 0;
  for (const node of document.querySelectorAll(".pseudo-line")) {
    node.classList.toggle("active", Number(node.dataset.line) === line);
    node.setAttribute("aria-current", Number(node.dataset.line) === line ? "step" : "false");
  }
}

function render() {
  const frame = run.trace[index];
  const optimum = run.problem.optimum;
  byId("evaluations").textContent = frame.evaluations;
  byId("distance").textContent = format(frame.distance);
  byId("best-distance").textContent = format(frame.best_distance);
  byId("gap").textContent = `${format(Math.max(0, (frame.best_distance / optimum - 1) * 100))}%`;
  byId("event-text").textContent = eventDetail(frame);
  document.querySelector("#event .event-dot").style.background = events[frame.event].color;
  byId("frame").value = index;
  byId("frame-number").textContent = `${index + 1} / ${run.trace.length}`;
  byId("previous").disabled = index === 0;
  byId("next").disabled = index === run.trace.length - 1;
  byId("end").disabled = byId("next").disabled;
  byId("play").disabled = run.trace.length < 2;
  drawMap(frame);
  drawChart(frame);
  drawTemperature(frame);
  drawEventStrip(frame);
  drawNeighborhood(frame);
  highlightPseudocode(frame);
  byId("guide-note").textContent = explain(run.trace, index);
  byId("advance").textContent = byId("next").disabled ? "Restart walkthrough" : "Explain next decision →";
  if (timer === null || byId("next").disabled) {
    byId("announcement").textContent = byId("guided").checked
      ? byId("guide-note").textContent : `Frame ${index + 1}. ${eventDetail(frame)}`;
  }
}

function drawMultiples() {
  const panel = byId("multiples");
  panel.hidden = !comparisons;
  if (!comparisons) return;
  const last = Math.max(...comparisons.map(([, result]) => result.trace.at(-1).evaluations));
  byId("multiples-grid").replaceChildren(...comparisons.map(([slug, result]) => {
    const end = result.trace.at(-1);
    const figure = document.createElement("figure");
    figure.className = "multiple";
    figure.style.setProperty("--algo", algorithms[slug].color);
    const map = svg("svg", {viewBox: "0 0 100 100", role: "img",
      "aria-label": `${algorithms[slug].name} best tour, length ${format(end.best_distance)}`});
    drawTour(map, result.problem.points, end.best_route, {color: algorithms[slug].color, labels: false});
    const caption = document.createElement("figcaption");
    caption.innerHTML = `<strong><i class="algo-dot"></i>${algorithms[slug].name}</strong>`
      + `<span>${format(end.best_distance)}${end.evaluations < last ? ` · stopped at ${end.evaluations}` : ""}</span>`;
    figure.append(map, caption);
    return figure;
  }));
}

// ---------- Playback ----------

function pause() {
  clearInterval(timer);
  timer = null;
  byId("play").textContent = "Play";
}

const mode = byId("mode");
const seen = new Set();
let pending = null;
let practicing = false;
let loading = false;

function dismiss() {
  if (!pending) return;
  pending();
  pending = null;
  byId("lab").classList.remove("asking");
}

function seek(position) {
  pause();
  dismiss();
  index = Math.max(0, Math.min(run.trace.length - 1, position));
  render();
}

function restart() {
  seek(0);
  seen.clear();
}

function forward(auto = false) {
  if (pending || practicing || loading || index >= run.trace.length - 1) return;
  const target = index + 1;
  const question = mode && mode.value !== "watch" && !comparisons && buildQuestion({
    trace: run.trace, points: run.problem.points,
    previous: run.trace[index], next: run.trace[target], settings: {algorithm, ...JSON.parse(lastSettings)},
    index: target, isLast: target === run.trace.length - 1, seen,
  });
  if (question) {
    pause();
    seen.add(target);
    byId("records").open = false;
    byId("chart-tooltip").hidden = true;
    byId("lab").classList.add("asking");
    pending = ask(byId("decision"), question, mode.value === "challenge", () => {
      if (!pending || practicing) return;
      seek(target);
      byId("lab").focus({preventScroll: true});
    });
    return;
  }
  if (!auto || target === run.trace.length - 1) pause();
  index = target;
  render();
}

function play() {
  if (pending || practicing || loading) return;
  if (timer !== null) {
    pause();
    return;
  }
  if (index === run.trace.length - 1) restart();
  byId("play").textContent = "Pause";
  timer = setInterval(() => forward(true), Number(byId("speed").value));
}

// ---------- Running searches ----------

function setBusy(busy) {
  for (const button of form.querySelectorAll("button")) button.disabled = busy;
}

let requestId = 0;
async function start(compare = false, replace = false) {
  if ((!replace && form.querySelector('[type="submit"]').disabled) || !form.reportValidity()) return;
  const request = ++requestId;
  loading = true;
  const settings = readSettings();
  pause();
  dismiss();
  setBusy(true);
  byId("lab-error").hidden = true;
  byId("run-status").textContent = "Running Python search…";
  try {
    const slugs = compare ? Object.keys(algorithms) : [algorithm];
    const results = await Promise.all(slugs.map(async (slug) => [
      slug, await postJSON("/api/run", {...settings, algorithm: slug}),
    ]));
    if (request !== requestId) return;
    run = results.find(([slug]) => slug === algorithm)[1];
    comparisons = compare ? results : undefined;
    lastSettings = JSON.stringify(settings);
    byId("comparison-note").hidden = !compare;
    byId("frame").max = run.trace.length - 1;
    byId("run-output").hidden = false;
    byId("run-status").textContent = `${run.problem.name} · seed ${settings.seed} · exact optimum ${format(run.problem.optimum)}`;
    drawLegend();
    drawMultiples();
    if (byId("records").open) historyTables(comparisons ?? [[algorithm, run]], events, true);
    restart();
    return true;
  } catch (error) {
    if (request !== requestId) return;
    byId("lab-error").textContent = describeError(error);
    byId("lab-error").hidden = false;
    byId("run-status").textContent = run ? "Showing the last successful run." : "No run loaded.";
  } finally {
    if (request === requestId) {
      loading = false;
      setBusy(false);
    }
  }
}

async function runSeeds() {
  if (!form.reportValidity()) return;
  pause();
  dismiss();
  const settings = readSettings();
  setBusy(true);
  byId("lab-error").hidden = true;
  const button = byId("run-seeds");
  button.textContent = "Running 30 seeds…";
  try {
    const data = await postJSON("/api/seeds", {...settings, algorithm, runs: 30});
    byId("seeds-panel").hidden = false;
    drawSeeds({
      chart: byId("seeds-chart"), tooltip: byId("seeds-tooltip"),
      summary: byId("seeds-summary"), table: byId("seeds-table"),
    }, data);
    byId("seeds-panel").scrollIntoView({behavior: motion(), block: "nearest"});
  } catch (error) {
    byId("lab-error").textContent = describeError(error);
    byId("lab-error").hidden = false;
  } finally {
    button.textContent = "Run 30 seeds";
    setBusy(false);
  }
}

const motion = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

// The worked-example button the reader last jumped from, so they can get back to it.
let returnTo = null;

async function showExampleFrame(button) {
  const position = Number(button.dataset.frame);
  if (loading || lastSettings !== defaults || comparisons) {
    form.reset();
    if (!await start(false, true)) return;
  }
  if (!run) return;
  seek(position < 0 ? run.trace.length + position : position);
  // One history entry per visit to the lab, so the browser's back button returns to the text.
  if (returnTo === null) history.pushState({lab: true}, "", "#lab");
  else history.replaceState({lab: true}, "", "#lab");
  returnTo = button;
  const step = button.closest("li");
  byId("example-return-step").textContent = step.querySelector("h3").textContent;
  byId("example-return").hidden = false;
  byId("run-output").scrollIntoView({behavior: motion(), block: "start"});
  // Move focus off the button so the arrow keys and space step through frames straight away.
  byId("lab").focus({preventScroll: true});
}

function returnToExample() {
  const button = returnTo;
  returnTo = null;
  byId("example-return").hidden = true;
  if (!button) return;
  const step = button.closest("li");
  step.scrollIntoView({behavior: motion(), block: "center"});
  button.focus({preventScroll: true});
  step.classList.remove("returned");
  void step.offsetWidth;  // Restart the highlight animation if it is already running.
  step.classList.add("returned");
}

const hideReturn = () => { byId("example-return").hidden = true; };
form.addEventListener("submit", (event) => { event.preventDefault(); hideReturn(); start(); });
byId("compare").addEventListener("click", () => { hideReturn(); start(true); });
byId("run-seeds").addEventListener("click", runSeeds);
byId("show-best").addEventListener("change", () => drawMap(run.trace[index]));
byId("previous").addEventListener("click", () => seek(index - 1));
byId("next").addEventListener("click", () => forward());
byId("end").addEventListener("click", () => seek(run.trace.length - 1));
byId("frame").addEventListener("input", (event) => seek(Number(event.target.value)));
byId("play").addEventListener("click", play);
byId("speed").addEventListener("change", () => {
  if (timer !== null) {
    pause();
    play();
  }
});
byId("chart").addEventListener("pointermove", chartHover);
byId("chart").addEventListener("pointerleave", () => {
  byId("chart-tooltip").hidden = true;
  byId("chart").querySelector(".crosshair")?.setAttribute("visibility", "hidden");
});
byId("chart").addEventListener("click", (event) => {
  const [px] = pointerPosition(byId("chart"), event);
  const {last} = chartScales();
  seek(nearestIndex((px - PLOT.left) / (PLOT.right - PLOT.left) * last));
});
byId("event-strip")?.addEventListener("click", (event) => {
  const [px] = pointerPosition(byId("event-strip"), event);
  const {last} = chartScales();
  seek(nearestIndex((px - PLOT.left) / (PLOT.right - PLOT.left) * last));
});
for (const button of document.querySelectorAll(".show-frame")) {
  button.addEventListener("click", () => showExampleFrame(button));
}
byId("example-back").addEventListener("click", () => {
  if (history.state?.lab) history.back();  // popstate below scrolls back to the step.
  else returnToExample();
});
addEventListener("popstate", () => {
  if (returnTo) returnToExample();
});
setupPrediction(algorithm);
if (mode) {
  byId("decision-controls").hidden = false;
  mode.onchange = () => {
    pause();
    dismiss();
  };
  byId("restart").onclick = restart;
  const active = new Set();
  function suspend(source, open) {
    pause();
    if (open) active.add(source);
    else active.delete(source);
    practicing = active.size > 0;
    byId("suspended").hidden = !practicing;
    byId("decision").hidden = practicing || !pending;
  }
  setupMatch(open => suspend("match", open));
  setupPractice(open => suspend("practice", open), target => {
    if (lastSettings === defaults && !comparisons) seen.add(target);
  });
}
byId("records").ontoggle = () => {
  if (!byId("records").open || !run) return;
  pause();
  dismiss();
  frameTables(run, index, algorithm);
  historyTables(comparisons ?? [[algorithm, run]], events, true);
};
byId("event-filter").onchange = () => historyTables(comparisons ?? [[algorithm, run]], events, false);
byId("guided").onchange = () => {
  pause();
  byId("guide").hidden = !byId("guided").checked;
};
byId("advance").onclick = () => index === run.trace.length - 1 ? restart() : forward();
byId("lab").addEventListener("keydown", (event) => {
  if (!run || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target !== byId("lab")) return;
  const actions = {
    ArrowLeft: () => seek(index - 1),
    ArrowRight: () => forward(),
    Home: () => seek(0),
    End: () => seek(run.trace.length - 1),
    " ": play,
  };
  if (actions[event.key]) {
    event.preventDefault();
    actions[event.key]();
  }
});
start();
