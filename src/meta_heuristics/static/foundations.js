const stops = document.querySelector("#stops");
const order = ["A", "C", "B"];
const map = document.querySelector("#square-tour");
const atlas = document.querySelectorAll(".tour-atlas figure");
let attempts = 0;

function score() {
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

const entries = [...document.querySelectorAll("#terms div")];
document.querySelector("#lookup").oninput = (event) => {
  const query = event.target.value.trim().toLowerCase();
  for (const entry of entries) entry.hidden = !entry.textContent.toLowerCase().includes(query);
  const count = entries.filter(entry => !entry.hidden).length;
  document.querySelector("#matches").textContent = `${count} ${count === 1 ? "entry" : "entries"} found`;
};
