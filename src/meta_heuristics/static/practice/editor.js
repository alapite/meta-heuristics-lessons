import {drawTour, format, svg} from "../charts.js";
import {distance, preview} from "./route.js";
import {breakdown, describeEdges, weightControl} from "../weights.js";

const order = route => [...route, 0].join(" → ");
const legs = edges => edges.map(edge => edge.join("–")).join(", ") || "none";

export function editor(root, points, start, {kind, check, applied, changed, metered} = {}) {
  root.innerHTML = `
    <svg viewBox="0 0 100 100" role="img" aria-label="Tour; use the stop menus below"></svg>
    <details class="leg-list"><summary>Edge distances</summary></details>
    <div class="edge-breakdown" hidden></div>
    <p class="caption"></p>
    <div class="tools">
      <label>Edit <select><option value="swap">Swap</option><option value="reverse">Reverse</option></select></label>
      <label>First stop <select></select></label><label>Second stop <select></select></label>
    </div>
    <p role="status"></p>
    <div class="tools"><button>Try</button><button>Apply</button><button>Cancel</button><button>Undo</button></div>`;
  const map = root.querySelector("svg");
  const [edit, first, second] = root.querySelectorAll("select");
  const [attempt, apply, cancel, undo] = root.querySelectorAll("button");
  const note = root.querySelector("[role=status]");
  const weights = weightControl(root);
  const stack = [start];
  let candidate;
  if (kind) {
    edit.value = kind;
    edit.parentElement.hidden = true;
  }
  undo.hidden = Boolean(applied) && !metered;
  if (metered) {
    attempt.textContent = "Score preview";
    cancel.textContent = "Discard";
  }
  for (const input of [first, second]) {
    input.add(new Option("—", ""));
    points.forEach((_, id) => { if (id) input.add(new Option(id, id)); });
  }
  function render(message = "") {
    const route = stack.at(-1);
    const pair = [+first.value, +second.value].filter(Boolean);
    const valid = new Set(pair).size === 2;
    attempt.disabled = !valid || Boolean(metered && (candidate || !metered.canScore()));
    apply.disabled = !candidate;
    undo.disabled = stack.length === 1;
    cancel.disabled = !pair.length;
    root.querySelector(".caption").textContent = `Current ${format(distance(points, route))} · ${order(route)}`;
    note.textContent = message || (metered && !metered.canScore() ? "Budget spent. Finish to compare scores." :
      valid ? "Preview before applying." : "Choose two different stops (not depot 0).");
    drawTour(map, points, candidate?.route ?? route, {
      color: "var(--algo)", previous: candidate && route, ring: pair,
    });
    weights([{map, points, route, ...candidate}]);
    describeEdges(root.querySelector(".leg-list"), points, candidate?.route ?? route,
      candidate?.added, candidate?.removed);
    breakdown(root.querySelector(".edge-breakdown"), points, candidate);
    points.forEach(([cx, cy], id) => {
      if (!id) return;
      const target = svg("circle", {cx, cy, r: 6, fill: "transparent", "data-stop": id});
      target.onclick = () => {
        if (!first.value || second.value) {
          first.value = id;
          second.value = "";
        } else second.value = id;
        invalidate();
      };
      map.append(target);
    });
  }
  function invalidate() {
    candidate = null;
    changed?.();
    render();
  }
  function clear() {
    first.value = second.value = "";
    invalidate();
  }
  for (const input of [first, second, edit]) input.onchange = invalidate;
  cancel.onclick = clear;
  undo.onclick = () => {
    stack.pop();
    clear();
    metered?.undo(stack.at(-1));
  };
  attempt.onclick = () => {
    if (attempt.disabled) return;
    const a = +first.value, b = +second.value;
    candidate = preview(points, stack.at(-1), edit.value, a, b);
    const {route, distance, delta, removed, added} = candidate;
    const result = delta ? `${delta > 0 ? "+" : ""}${format(delta)} (${delta < 0 ? "shorter" : "longer"})` : "same length";
    render(`${edit.value} ${a} and ${b}: ${order(route)} · ${format(distance)} · ${result}. `
      + `Removed ${legs(removed)}. Added ${legs(added)}.`);
    if (check && !check(candidate, edit.value)) {
      apply.disabled = true;
      if (metered) note.textContent += " Only a strict improvement may be applied. Discard or choose again.";
    }
  };
  apply.onclick = () => {
    if (!candidate || apply.disabled) return;
    const move = candidate;
    stack.push(move.route);
    clear();
    applied?.(move);
  };
  render();
}
