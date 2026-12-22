// FIG. B: the annealing acceptance curve, redrawn as the reader drags the temperature.
import {algorithms, byId, linear, svg, ticks} from "./charts.js";
import {accepts, probability} from "./practice/simulated-annealing.js";

const plot = byId("acceptance-plot");
const slider = byId("acceptance-t");
const color = algorithms["simulated-annealing"].color;
const deltaInput = byId("acceptance-delta"), drawInput = byId("acceptance-draw");
const factor = byId("cooling-factor"), result = byId("acceptance-result");
const box = {left: 52, right: 500, top: 16, bottom: 196};
const y = linear([0, 1], [box.bottom, box.top]);

function draw() {
  const temperature = Number(slider.value);
  result.textContent = "";
  const delta = deltaInput.valueAsNumber;
  if (!Number.isFinite(delta) || !deltaInput.validity.valid) {
    result.textContent = "Enter a change from −200 to 200. Showing the last valid curve.";
    return;
  }
  const chance = d => probability(d, temperature);
  const low = delta < 0 ? -200 : 0;
  const x = linear([low, 200], [box.left, box.right]);
  byId("acceptance-t-value").textContent = temperature;
  plot.replaceChildren();
  for (const value of [0, 0.25, 0.5, 0.75, 1]) {
    plot.append(svg("line", {x1: box.left, x2: box.right, y1: y(value), y2: y(value), class: "chart-grid"}));
    plot.append(svg("text", {x: box.left - 6, y: y(value) + 4, "text-anchor": "end", class: "axis-text"}, `${value * 100}%`));
  }
  for (const value of ticks(low, 200, 4)) {
    plot.append(svg("text", {x: x(value), y: box.bottom + 16, "text-anchor": "middle", class: "axis-text"}, value));
  }
  plot.append(svg("text", {x: box.right, y: box.bottom + 34, "text-anchor": "end", class: "axis-text"},
    "Change in tour length, Δ"));
  const curve = Array.from({length: 201 - low}, (_, i) => {
    const d = low + i;
    return `${i ? "L" : "M"}${x(d)} ${y(chance(d))}`;
  }).join(" ");
  plot.append(svg("path", {d: curve, class: "series", stroke: color}));
  for (const [multiple, label] of [[1, "Δ = T: 37%"], [2, "Δ = 2T: 14%"]]) {
    const delta = multiple * temperature;
    if (!temperature || delta > 145) continue;
    plot.append(svg("line", {x1: x(delta), x2: x(delta), y1: box.bottom, y2: y(chance(delta)), class: "guide-line"}));
    plot.append(svg("circle", {cx: x(delta), cy: y(chance(delta)), r: 4, class: "guide-dot"}));
    plot.append(svg("text", {x: x(delta) + 6, y: y(chance(delta)) - 6, class: "axis-text"}, label));
  }
  plot.append(svg("circle", {cx: x(delta), cy: y(chance(delta)), r: 5.5, fill: color, class: "end-dot"}));
  const readout = delta <= 0 ? "Δ ≤ 0: probability 1. No draw needed." : temperature === 0 ?
    "At zero temperature an uphill step has probability 0." :
    `exp(−${delta}/${temperature}) = ${chance(delta).toPrecision(5)}. Compare the draw using unrounded values.`;
  byId("acceptance-readout").textContent = readout;
  plot.setAttribute("aria-label", `Acceptance curve. ${readout}`);
  schedule(temperature, delta);
}

function schedule(start, delta) {
  const root = byId("schedule"), graph = root.querySelector("svg");
  const rate = +factor.value;
  root.querySelector("output").textContent = rate.toFixed(3);
  const rows = Array.from({length: 239}, (_, step) => {
    const t = start * rate ** step;
    return [step, t, probability(delta, t)];
  });
  const max = start || 1;
  const x = linear([0, rows.length - 1], [52, 455]);
  const y = linear([0, 1], [176, 16]);
  graph.replaceChildren();
  for (const v of [0, .5, 1]) {
    graph.append(svg("line", {x1: 52, x2: 455, y1: y(v), y2: y(v), class: "chart-grid"}),
      svg("text", {x: 48, y: y(v) + 4, class: "axis-text", "text-anchor": "end"}, v * max),
      svg("text", {x: 460, y: y(v) + 4, class: "axis-text"}, `${v * 100}%`));
  }
  for (const step of [0, 60, 120, 180, 238]) {
    graph.append(svg("text", {x: x(step), y: 196, class: "axis-text", "text-anchor": "middle"}, step));
  }
  for (const column of [1, 2]) {
    const points = rows.map(row => `${x(row[0])},${y(row[column] / (column === 1 ? max : 1))}`).join(" ");
    graph.append(svg("polyline", {points, fill: "none", stroke: column === 1 ? color : "var(--ink)",
      "stroke-width": 2, "stroke-dasharray": column === 1 ? "none" : "6 4"}));
  }
  graph.setAttribute("aria-label", `239 proposals. T starts at ${start}, multiplied by ${rate} each step. `
    + `Probability for Δ ${delta} goes from ${rows[0][2].toPrecision(5)} to ${rows.at(-1)[2].toPrecision(5)}.`);
  root.querySelector("tbody").innerHTML = rows.map(([i, t, p]) =>
    `<tr><td>${i}</td><td>${t.toPrecision(5)}</td><td>${p.toPrecision(5)}</td></tr>`).join("");
}

byId("acceptance-test").onclick = () => {
  const choice = byId("acceptance-choice").value;
  if (!deltaInput.value || !deltaInput.reportValidity() ||
      (+deltaInput.value > 0 && (!drawInput.value || !drawInput.reportValidity()))) {
    result.textContent = "Check the change and enter a draw between 0 and 1 for an uphill move.";
    return;
  }
  const answer = accepts(+deltaInput.value, +slider.value, +drawInput.value) ? "Accept" : "Reject";
  result.textContent = !choice ? "Predict first." :
    `${answer === choice ? "Correct." : "Check your prediction."} ${answer}. `
    + (+deltaInput.value <= 0 ? "No draw needed." : "The draw must be strictly below the probability.");
};
byId("acceptance-reset").onclick = byId("schedule-reset").onclick = () => {
  for (const input of [slider, factor, deltaInput, drawInput]) input.value = input.defaultValue;
  byId("acceptance-choice").value = "";
  draw();
};
for (const input of [slider, deltaInput, factor]) input.oninput = draw;
drawInput.oninput = byId("acceptance-choice").onchange = () => { result.textContent = ""; };
draw();
byId("counterfactual").hidden = byId("schedule").hidden = false;
