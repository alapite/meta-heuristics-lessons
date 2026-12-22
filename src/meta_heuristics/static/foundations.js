import {menu, reporter, task} from "./practice/task.js";

const stops = document.querySelector("#stops");
const undo = document.querySelector("#undo-square");
const past = [];
const practice = document.querySelector("#square-practice");
const order = ["A", "C", "B"];
const map = document.querySelector("#square-tour");
const atlas = document.querySelectorAll(".tour-atlas figure");
let attempts = 0;

function score() {
  undo.disabled = !past.length;
  const tour = ["Depot", ...order, "Depot"];
  const corners = ["Depot", "A", "B", "C"];
  const lengths = tour.slice(1).map((end, i) =>
    Math.abs(corners.indexOf(end) - corners.indexOf(tour[i])) === 2 ? Math.sqrt(200) : 10);
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const diagonals = lengths.filter(length => length > 10).length;
  for (const card of atlas) {
    const current = card.dataset.order === order.join("");
    card.setAttribute("aria-current", String(current));
    if (current) {
      map.querySelector(".square-path").replaceWith(card.querySelector(".square-path").cloneNode(true));
    }
  }
  map.setAttribute("aria-label", `${tour.join(" → ")}. ${diagonals} diagonals. ${total.toFixed(2)} units.`);
  document.querySelector("#square-caption").textContent = diagonals
    ? "FIG. A / Two sides and two diagonals. The crossing is not a stop."
    : "FIG. A / Four sides, no diagonals. Each leg is 10 units.";
  document.querySelector("#tour-result").textContent =
    `${tour.join(" → ")} · ${total.toFixed(2)} units · Evaluations: ${++attempts}`;
}

for (const name of order) {
  const row = document.createElement("li");
  row.textContent = name;
  for (const [label, offset] of [["earlier", -1], ["later", 1]]) {
    const button = document.createElement("button");
    button.className = "secondary";
    button.textContent = label;
    button.setAttribute("aria-label", `Move ${name} ${label}`);
    button.onclick = () => {
      const i = order.indexOf(name);
      const j = i + offset;
      if (j < 0 || j >= order.length) return;
      past.push(order.slice());
      [order[i], order[j]] = [order[j], order[i]];
      stops.insertBefore(row, stops.children[j + (offset > 0 ? 1 : 0)] ?? null);
      row.querySelector(offset < 0 ? "button:last-child" : "button:first-child").focus();
      score();
    };
    row.append(button);
  }
  stops.append(row);
}
score();

function restore(route) {
  order.splice(0, 3, ...route);
  const rows = Array.from(stops.children);
  for (const stop of order) stops.append(rows.find(row => row.firstChild.data === stop));
  score();
}
undo.onclick = () => restore(past.pop());
document.querySelector("#reset-square").onclick = () => {
  past.length = attempts = 0;
  practice.hidden = true;
  restore(["A", "C", "B"]);
};
document.querySelector("#predict-square").onclick = () => {
  const original = order.slice();
  const target = ["ABC", "CBA"].includes(original.join("")) ? "keeps the distance at 40" : "removes both diagonals";
  practice.hidden = false;
  task(practice, {
    id: "diagonals", report: reporter("foundations"),
    prompt: `From ${original.join(" → ")}, which swap ${target}?`,
    hints: ["Trace the last leg back to the depot.", "Look for A B C or its reverse."],
    solution: () => "A B C and C B A each use four sides. Same edges, opposite directions: 40.00.",
    setup(work) {
      const select = menu(work, "Swap", ["AB", "AC", "BC"].map(pair => [pair, pair.split("").join(" ↔ ")]));
      return () => {
        if (!select.value) return {ok: false, message: "Choose two stops."};
        const [a, b] = select.value;
        const candidate = original.map(stop => stop === a ? b : stop === b ? a : stop);
        const ok = ["ABC", "CBA"].includes(candidate.join(""));
        if (ok) {
          past.push(order.slice());
          restore(candidate);
        }
        return {ok, message: `${candidate.join(" → ")}: ` + (ok ?
          "40.00. Reverse the order and the same four sides still cost 40.00." : "48.28. Two diagonals remain.")};
      };
    },
  });
};
document.querySelector("#square-actions").hidden = false;

const entries = [...document.querySelectorAll("#terms div")];
document.querySelector("#lookup").oninput = (event) => {
  const query = event.target.value.trim().toLowerCase();
  for (const entry of entries) entry.hidden = !entry.textContent.toLowerCase().includes(query);
  const count = entries.filter(entry => !entry.hidden).length;
  document.querySelector("#matches").textContent = `${count} ${count === 1 ? "entry" : "entries"} found`;
};
