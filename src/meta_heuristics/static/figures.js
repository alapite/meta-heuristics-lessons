// FIG. B: the annealing acceptance curve, redrawn as the reader drags the temperature.
import {algorithms, byId, linear, svg, ticks} from "./charts.js";

const plot = byId("acceptance-plot");
const slider = byId("acceptance-t");
const color = algorithms["simulated-annealing"].color;
const EXAMPLE = 40.63;  // The uphill step accepted at evaluation 2 of the worked example.
const box = {left: 52, right: 500, top: 16, bottom: 196};
const x = linear([0, 200], [box.left, box.right]);
const y = linear([0, 1], [box.bottom, box.top]);

function draw() {
  const temperature = Number(slider.value);
  const chance = (delta) => Math.exp(-delta / temperature);
  byId("acceptance-t-value").textContent = temperature;
  plot.replaceChildren();
  for (const value of [0, 0.25, 0.5, 0.75, 1]) {
    plot.append(svg("line", {x1: box.left, x2: box.right, y1: y(value), y2: y(value), class: "chart-grid"}));
    plot.append(svg("text", {x: box.left - 6, y: y(value) + 4, "text-anchor": "end", class: "axis-text"}, `${value * 100}%`));
  }
  for (const value of ticks(0, 200, 4)) {
    plot.append(svg("text", {x: x(value), y: box.bottom + 16, "text-anchor": "middle", class: "axis-text"}, value));
  }
  plot.append(svg("text", {x: box.right, y: box.bottom + 34, "text-anchor": "end", class: "axis-text"},
    "Increase in tour length, Δ"));
  const curve = Array.from({length: 101}, (_, i) => {
    const delta = i * 2;
    return `${i ? "L" : "M"}${x(delta)} ${y(chance(delta))}`;
  }).join(" ");
  plot.append(svg("path", {d: curve, class: "series", stroke: color}));
  for (const [multiple, label] of [[1, "Δ = T: 37%"], [2, "Δ = 2T: 14%"]]) {
    const delta = multiple * temperature;
    if (delta > 200) continue;
    plot.append(svg("line", {x1: x(delta), x2: x(delta), y1: box.bottom, y2: y(chance(delta)), class: "guide-line"}));
    plot.append(svg("circle", {cx: x(delta), cy: y(chance(delta)), r: 4, class: "guide-dot"}));
    plot.append(svg("text", {x: x(delta) + 6, y: y(chance(delta)) - 6, class: "axis-text"}, label));
  }
  const example = chance(EXAMPLE);
  plot.append(svg("circle", {cx: x(EXAMPLE), cy: y(example), r: 5.5, fill: color, class: "end-dot"}));
  plot.append(svg("text", {x: x(EXAMPLE) + 8, y: y(example) + (example > 0.85 ? 16 : -8), class: "axis-text strong"},
    `+${EXAMPLE}: ${(example * 100).toFixed(0)}%`));
  const readout = `At T = ${temperature}, the worked example’s uphill step of ${EXAMPLE} is accepted `
    + `${(example * 100).toFixed(0)}% of the time. An increase of ${temperature} is accepted 37% of the time.`;
  byId("acceptance-readout").textContent = readout;
  plot.setAttribute("aria-label", `Acceptance curve. ${readout}`);
}

slider.addEventListener("input", draw);
draw();
