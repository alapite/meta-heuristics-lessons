import {format} from "../charts.js";
import {distance, preview} from "./route.js";
import {menu, task} from "./task.js";

export function winner(tours, draws) {
  return draws.reduce((best, id) => {
    const a = tours[id], b = tours[best];
    if (a.distance !== b.distance) return a.distance < b.distance ? id : best;
    const first = a.route.findIndex((stop, i) => stop !== b.route[i]);
    return first >= 0 && a.route[first] < b.route[first] ? id : best;
  });
}

export function crossover(a, b, start, end) {
  const segment = a.slice(start, end + 1);
  const remaining = b.slice(1).filter(stop => !segment.includes(stop));
  return [0, ...remaining.slice(0, start - 1), ...segment, ...remaining.slice(start - 1)];
}

export function genetics(root, {problem}, report) {
  const {tours, draws} = JSON.parse(document.querySelector("#practice-population").textContent);
  const ids = tours.map((_, i) => i);
  const elite = winner(tours, ids);
  const describe = i => `#${i + 1} · ${format(tours[i].distance)}`;
  const options = ids.map(i => [i, describe(i)]);
  const order = route => route.join(" → ");
  const rounds = [draws[0], draws[1], draws.at(-1)];
  const [a, b] = rounds.map(draw => tours[winner(tours, draw)].route);

  function tournament(i) {
    const draw = rounds[i], best = winner(tours, draw);
    const solution = () => `${describe(best)} is the shortest sampled tour. The elite ${describe(elite)} can win only when drawn.`;
    task(root, {
      id: ["parent-a", "parent-b", "repeat"][i], report,
      prompt: `Practice generation · ${["parent A", "parent B", "new draw"][i]}. Who wins?`,
      hints: ["Ignore every tour outside the draw.", `Compare ${draw.map(j => format(tours[j].distance)).join(", ")}. Repeats count as draws.`],
      solution, next: [() => tournament(1), cross, undefined][i],
      setup(work) {
        const text = document.createElement("p");
        text.textContent = `Three draws with replacement: ${draw.map(describe).join("; ")}. These are practice draws, not live history.`;
        work.append(text);
        const select = menu(work, "Parent", options);
        return () => {
          const id = Number(select.value);
          if (!select.value || !draw.includes(id)) return {ok: false, message: "Only sampled tours can win. Check the three IDs."};
          return {ok: id === best, message: id === best ? solution() : "A shorter sampled tour beats this one."};
        };
      },
    });
  }

  let child = crossover(a, b, 2, 4);
  function cross() {
    child = crossover(a, b, 2, 4);
    task(root, {
      id: "crossover", report, prompt: "Keep a segment of A. Fill the gaps in B’s order.",
      hints: ["Keep both ends of the segment in their original slots.", "Read B left to right, skipping stops already copied. Fill the leftmost empty slot first."],
      solution: () => `Child for the last valid segment: ${order(child)}. The depot stays first.`, next: mutate,
      setup(work) {
        work.innerHTML = `<p>A: ${order(a)}</p><p>B: ${order(b)}</p>
          <div class="tools cuts"></div><p>Child · depot 0 first. Dark slots are copied.</p><div class="tools slots"></div>
          <p role="status"></p>`;
        const positions = a.slice(1).map((_, i) => [i + 1, i + 1]);
        const cuts = work.querySelector(".cuts"), slots = work.querySelector(".slots");
        const left = menu(cuts, "Start slot", positions), right = menu(cuts, "End slot", positions);
        left.value = "2";
        right.value = "4";
        const note = work.querySelector("[role=status]");
        let inputs;
        function validate() {
          const filled = inputs.map(input => input.value).filter(Boolean);
          const duplicate = new Set(filled).size !== filled.length;
          const wrong = inputs.findIndex((input, i) => input.value && +input.value !== child[i + 1]);
          note.textContent = duplicate ? "Duplicate stop. Each delivery must appear once." :
            wrong >= 0 ? `Slot ${wrong + 1} is out of B’s order.` : "";
        }
        cuts.onchange = () => {
          slots.replaceChildren();
          if (!left.value || !right.value || +left.value >= +right.value) {
            inputs = null;
            note.textContent = "Choose an end after the start.";
            return;
          }
          child = crossover(a, b, +left.value, +right.value);
          inputs = positions.map(([i]) => {
            const input = menu(slots, `Slot ${i}`, positions);
            if (i >= +left.value && i <= +right.value) {
              input.value = a[i];
              input.disabled = true;
            }
            return input;
          });
          validate();
        };
        slots.onchange = validate;
        cuts.onchange();
        return () => {
          const ok = inputs?.every((input, i) => +input.value === child[i + 1]);
          return {ok, message: ok ? `Valid tour: ${order(child)}.` : note.textContent || "Fill all empty slots."};
        };
      },
    });
  }

  function mutate() {
    const before = distance(problem.points, child);
    const explain = move => `Child ${format(before)} → ${format(move.distance)} (${move.delta > 0 ? "longer" :
      move.delta < 0 ? "shorter" : "same length"}): ${order(move.route)}. Mutation need not improve fitness. `
      + `Elite ${describe(elite)} carries over unchanged: ${order(tours[elite].route)}. No new evaluation for the elite.`;
    task(root, {
      id: "mutation", report, prompt: "Swap two stops in the child. Which tour carries over unchanged?",
      hints: ["Mutation applies only to the child.", "Pick the shortest tour in the entire population, not just the draws."],
      solution: () => explain(preview(problem.points, child, "swap", child[1], child[2])),
      next: () => tournament(2),
      setup(work) {
        work.innerHTML = `<p>Child ${format(before)} · ${order(child)}</p><div class="tools"></div>`;
        const tools = work.querySelector(".tools");
        const stops = child.slice(1).map(id => [id, id]);
        const first = menu(tools, "First stop", stops), second = menu(tools, "Second stop", stops);
        const keep = menu(work, "Carry forward", options);
        return () => {
          if (!first.value || !second.value || first.value === second.value) return {ok: false, message: "Choose two different stops."};
          if (!keep.value || +keep.value !== elite) return {ok: false, message: "Compare all 12 scores. Only the elite is copied for free."};
          return {ok: true, message: explain(preview(problem.points, child, "swap", +first.value, +second.value))};
        };
      },
    });
  }
  tournament(0);
}

export function generationQuestion(previous, {budget, population}) {
  const left = budget - previous.evaluations, count = Math.min(population - 1, left);
  const counts = [...new Set([population, population - 1, left, count, 0])].sort((a, b) => a - b);
  const choices = counts.flatMap(n => ["yes", "no"].map(answer =>
    [`${n}-${answer}`, `${n} evaluations · elite can worsen: ${answer}`]));
  const correct = `${count}-no`;
  return {
    id: count < population - 1 ? "partial" : "generation",
    prompt: "How many new evaluations does the next generation cost? Can the elite worsen?",
    evidence: `Population ${population} · ${left} evaluations left. Only new children are scored.`,
    choices, correctIds: [correct],
    hint: ["Carry one elite for free.", `Take the smaller of ${population} − 1 and ${left}.`],
    feedbackById: Object.fromEntries(choices.map(([id]) => [id, id === correct ?
      `${count} children. The unchanged elite guarantees a result at least as good as before.` :
      id.endsWith("yes") ? "The elite is copied, not mutated." : "Check both the free slot and remaining budget."])),
    harder: ["Can the mean get worse while the best improves?", "Yes. Other children can be much longer than the new elite."],
  };
}
