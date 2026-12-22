import {drawTour, format} from "../charts.js";
import {preview, normalize} from "./route.js";
import {menu, task} from "./task.js";
import {breakdown, weightControl} from "../weights.js";

export function cut(route, a, b) {
  const [i, j] = [a, b].sort((x, y) => x - y);
  if (i < 0 || j >= route.length || j - i < 2 || j - i === route.length - 1) return null;
  return [route[i + 1], route[j]];
}

export function twoOpt(root, {problem, trace}, report) {
  function round(index) {
    const {route, distance} = trace[index], {move} = trace[index + 1];
    const {points, optimum} = problem;
    const reverse = pair => preview(points, route, "reverse", ...pair);
    const answer = reverse(move);
    const summary = `Reverse ${move.join(" … ")}: ${format(distance)} → ${format(answer.distance)}. `
      + (Math.abs(answer.distance - optimum) < 1e-6 ? "Matches the exact optimum." :
        "Removing a crossing helps, but only matching the exact benchmark proves a global optimum.");
    task(root, {
      id: index ? "transfer" : "uncross", report,
      prompt: `${index ? "New tour" : "Harbor"} · ${format(distance)}. Which two cuts give the largest saving?`,
      hints: ["Find two crossing edges. The depot can be on either cut.",
        `Reverse from ${move[0]} through ${move[1]}, inclusive.`],
      solution: () => summary,
      next: index ? undefined : () => round(1),
      setup(work) {
        work.innerHTML = `<svg viewBox="0 0 100 100" role="img"></svg>
          <p class="caption"></p><div class="tools"></div><div class="edge-breakdown" hidden></div>
          <p>Reversing every delivery stop just travels the same edges backwards. Cut two edges that share no stop.</p>
          <a href="/lessons/hill-climbing#theory-title">Revisit the hill climbing escape</a>`;
        const map = work.querySelector("svg"), tools = work.querySelector(".tools");
        const weights = weightControl(work);
        const type = menu(tools, "Choose by", [["edges", "Tour edges"], ["stops", "Segment endpoints"]]);
        type.remove(0);
        const choices = route.map((a, i) => [i, `${a || "D"}–${route[(i + 1) % route.length] || "D"}`]);
        const stops = route.slice(1).map(id => [id, id]);
        const pairs = [choices, stops].map((options, i) =>
          ["First", "Second"].map(label => menu(tools, `${label} ${i ? "stop" : "edge"}`, options)));
        const ledger = work.querySelector(".edge-breakdown");
        function paint(candidate) {
          const shown = candidate?.route ?? route;
          drawTour(map, points, shown, {previous: candidate && route, color: "var(--algo)"});
          weights([{map, points, route, ...candidate}]);
          breakdown(ledger, points, candidate);
          const text = `${candidate ? "Preview" : "Current"}: ${[...shown, 0].join(" → ")}`;
          map.setAttribute("aria-label", text);
          work.querySelector(".caption").textContent = text;
        }
        tools.onchange = () => {
          pairs.forEach((inputs, i) => inputs.forEach(input => {
            input.parentElement.hidden = i !== type.selectedIndex;
          }));
          paint();
        };
        tools.onchange();
        return () => {
          const inputs = pairs[type.selectedIndex];
          const values = inputs.map(input => Number(input.value));
          const pair = type.value === "edges" ? cut(route, ...values) : values;
          if (inputs.some(input => !input.value) || !pair || pair[0] === pair[1]) {
            return {ok: false, message: "Choose two distinct stops or two nonadjacent edges."};
          }
          const candidate = reverse(pair);
          const swap = preview(points, route, "swap", ...pair);
          paint(candidate);
          const ok = normalize(candidate.delta - answer.delta) === 0;
          return {ok, message: `Swap: ${format(swap.distance)}. Reversal: ${format(candidate.distance)}. `
            + (ok ? summary : candidate.delta === 0 ? "Same length. No edges changed." : "Another reversal saves more.")};
        };
      },
    });
  }
  round(0);
}

export function reversalQuestion(frame, total, remaining) {
  const cells = frame.neighborhood;
  const improved = frame.event === "improved";
  const full = cells.length === total;
  const choices = cells.map(([a, b], i) => [String(i), `Reverse ${a} … ${b}`]);
  const correct = improved ? String(cells.findIndex(([a, b]) => a === frame.move[0] && b === frame.move[1]))
    : full ? "local" : "unknown";
  choices.push(["local", "No shorter reversal exists."], ["unknown", "No saving tested; unchecked pairs remain."]);
  const reason = improved ? `Best tested: ${frame.move.join(" … ")}. The new tour still needs its own sweep.`
    : full ? "A complete failed sweep proves reversal-local optimality." : "The budget ended before the sweep finished.";
  return {
    id: improved ? "best" : "stop", prompt: "Which tested reversal should 2-opt take, or why should it stop?",
    evidence: `${cells.length} of ${total} pairs · ${remaining} evaluations left. Change by pair:`,
    scores: cells.map(([a, b, d]) => `${a}…${b}: ${format(normalize(d))}`),
    choices, correctIds: [correct], hint: ["Look for negative changes.", "Choose the most negative change, or check the pair count."],
    feedbackById: Object.fromEntries(choices.map(([id]) => [id, id === correct ? reason :
      id === "local" || id === "unknown" ? "Check both the number scored and whether any saving exists." :
        `That change is ${format(normalize(cells[id][2]))}. Check for a larger saving or stop.`])),
  };
}
