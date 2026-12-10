const byId = (id) => document.getElementById(id);
const form = byId("lab-form");
const algorithm = form.dataset.algorithm;
const algorithms = {
  "hill-climbing": {name: "Hill climbing", color: "#ab3726"},
  "simulated-annealing": {name: "Simulated annealing", color: "#265e67"},
  "genetic-algorithms": {name: "Genetic algorithms", color: "#73511e"},
};
const events = {
  start: "Start with a seeded random tour.",
  improved: "Found a new shortest tour.",
  plateau: "No improving swap exists in this neighborhood.",
  budget: "The budget ran out before all neighbors could be checked.",
  uphill: "Accepted an uphill move: the current tour is longer.",
  accepted: "Accepted a tour that is no longer than the current one.",
  rejected: "Rejected a longer tour and kept the current route.",
  generation: "Showing the shortest tour in this population.",
};
const format = (value) => value.toFixed(2);
let run;
let comparisons;
let index = 0;
let timer = null;

function svg(tag, attributes, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

function drawTour(frame) {
  const map = byId("route");
  const order = byId("show-best").checked ? frame.best_route : frame.route;
  const points = run.problem.points;
  const labels = order.map((stop) => stop === 0 ? "Depot" : stop);
  byId("tour-order").textContent = [...labels, "Depot"].join(" → ");
  map.setAttribute("aria-label", `Tour map for ${run.problem.name}`);
  map.replaceChildren(svg("polygon", {
    points: order.map((stop) => points[stop].join(",")).join(" "),
    class: "tour-line",
  }));
  points.forEach(([x, y], stop) => {
    map.append(svg("circle", {cx: x, cy: y, r: stop === 0 ? 2.3 : 1.6, class: stop === 0 ? "depot" : "stop"}));
    map.append(svg("text", {x, y: y - 3.6, "text-anchor": "middle", class: "stop-label"}, stop === 0 ? "D" : stop));
  });
}

function drawChart(frame) {
  const chart = byId("chart");
  const series = comparisons ?? [[algorithm, run]];
  const traces = series.map(([, result]) => result.trace);
  const minimum = Math.min(...traces.map((trace) => trace.at(-1).best_distance));
  const maximum = Math.max(...traces.map((trace) => trace[0].best_distance));
  const padding = Math.max((maximum - minimum) * 0.08, 1);
  const low = minimum - padding;
  const high = maximum + padding;
  const last = Math.max(...traces.map((trace) => trace.at(-1).evaluations));
  const x = (count) => 54 + 324 * count / last;
  const y = (score) => 180 - 158 * (score - low) / (high - low);

  chart.replaceChildren();
  for (const score of [low, (low + high) / 2, high]) {
    chart.append(svg("line", {x1: 54, x2: 378, y1: y(score), y2: y(score), class: "chart-grid"}));
    chart.append(svg("text", {x: 46, y: y(score) + 4, "text-anchor": "end"}, format(score)));
  }
  chart.append(svg("text", {x: 54, y: 199}, "0"));
  chart.append(svg("text", {x: 378, y: 199, "text-anchor": "end"}, last));
  chart.append(svg("text", {x: 216, y: 216, "text-anchor": "middle"}, "Objective evaluations"));
  for (const [slug, result] of series) {
    const trace = comparisons ? result.trace : result.trace.slice(0, index + 1);
    const [first, ...rest] = trace;
    const path = rest.reduce(
      (line, step) => `${line} H${x(step.evaluations)} V${y(step.best_distance)}`,
      `M${x(first.evaluations)} ${y(first.best_distance)}`,
    );
    chart.append(svg("path", {d: path, fill: "none", stroke: algorithms[slug].color, "stroke-width": 2}));
    const end = trace.at(-1);
    chart.append(svg("circle", {cx: x(end.evaluations), cy: y(end.best_distance), r: 3, fill: algorithms[slug].color}));
  }
  chart.append(svg("circle", {
    cx: x(frame.evaluations), cy: y(frame.best_distance), r: 5,
    fill: algorithms[algorithm].color, stroke: "#f8f3e8", "stroke-width": 1.5,
  }));
}

function render() {
  const frame = run.trace[index];
  const optimum = run.problem.optimum;
  byId("evaluations").textContent = frame.evaluations;
  byId("distance").textContent = format(frame.distance);
  byId("best-distance").textContent = format(frame.best_distance);
  byId("gap").textContent = optimum === null ? "Unknown"
    : `${format(Math.max(0, (frame.best_distance / optimum - 1) * 100))}%`;
  let detail = events[frame.event];
  if (frame.temperature !== null) detail += ` Temperature: ${format(frame.temperature)}.`;
  if (frame.population_mean !== null) detail += ` Population mean: ${format(frame.population_mean)}.`;
  byId("event").textContent = detail;
  byId("frame").value = index;
  byId("frame-number").textContent = `${index + 1} / ${run.trace.length}`;
  byId("previous").disabled = index === 0;
  byId("next").disabled = index === run.trace.length - 1;
  byId("end").disabled = byId("next").disabled;
  byId("play").disabled = run.trace.length < 2;
  drawTour(frame);
  drawChart(frame);
}

function pause() {
  clearInterval(timer);
  timer = null;
  byId("play").textContent = "Play";
}

function seek(position) {
  pause();
  index = position;
  render();
}

async function requestRun(settings) {
  const response = await fetch("/api/run", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify(settings),
  });
  if (response.status === 422) throw new Error("Check the settings and try again.");
  if (!response.ok) throw new Error("The server could not finish the run. Try again.");
  return response.json();
}

async function start(compare = false) {
  const submit = form.querySelector('[type="submit"]');
  if (submit.disabled || !form.reportValidity()) return;
  const values = new FormData(form);
  const settings = {problem: values.get("problem")};
  for (const [key, value] of values) {
    if (key !== "problem") settings[key] = Number(value);
  }
  pause();
  submit.disabled = byId("compare").disabled = true;
  byId("lab-error").hidden = true;
  byId("run-status").textContent = "Running Python search…";
  try {
    const slugs = compare ? Object.keys(algorithms) : [algorithm];
    const results = await Promise.all(slugs.map(async (slug) => [
      slug, await requestRun({...settings, algorithm: slug}),
    ]));
    run = results.find(([slug]) => slug === algorithm)[1];
    comparisons = compare ? results : undefined;
    byId("comparison-note").hidden = !compare;
    byId("legend").replaceChildren(...results.map(([slug, result]) => {
      const label = document.createElement("span");
      const swatch = document.createElement("i");
      swatch.style.background = algorithms[slug].color;
      label.append(swatch, `${algorithms[slug].name}: ${format(result.trace.at(-1).best_distance)}`);
      return label;
    }));
    byId("legend").hidden = !compare;
    byId("frame").max = run.trace.length - 1;
    byId("run-output").hidden = false;
    byId("run-status").textContent = `${run.problem.name} · seed ${settings.seed}`
      + (run.problem.optimum === null ? "" : ` · exact optimum ${format(run.problem.optimum)}`);
    seek(0);
  } catch (error) {
    byId("lab-error").textContent = error instanceof TypeError ? "Could not reach the search server. Try again." : error.message;
    byId("lab-error").hidden = false;
    byId("run-status").textContent = run ? "Showing the last successful run." : "No run loaded.";
  } finally {
    submit.disabled = byId("compare").disabled = false;
  }
}

form.addEventListener("submit", (event) => { event.preventDefault(); start(); });
byId("compare").addEventListener("click", () => start(true));
byId("show-best").addEventListener("change", () => drawTour(run.trace[index]));
byId("previous").addEventListener("click", () => seek(index - 1));
byId("next").addEventListener("click", () => seek(index + 1));
byId("end").addEventListener("click", () => seek(run.trace.length - 1));
byId("frame").addEventListener("input", (event) => seek(Number(event.target.value)));
byId("play").addEventListener("click", () => {
  if (timer !== null) {
    pause();
    return;
  }
  if (index === run.trace.length - 1) seek(0);
  byId("play").textContent = "Pause";
  timer = setInterval(() => {
    index += 1;
    render();
    if (index === run.trace.length - 1) pause();
  }, 90);
});
start();
