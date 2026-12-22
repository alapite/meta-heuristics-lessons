import {algorithms, format, postJSON} from "../charts.js";
import {editor} from "./editor.js";
import {distance, normalize} from "./route.js";
import {reporter} from "./task.js";

const report = reporter("hill-climbing");
const order = route => [...route, 0].join(" → ");

export function setupMatch(suspend) {
  const root = document.querySelector("#match");
  if (!root) return;
  const form = root.querySelector("form");
  const {algorithm, matchSeed: seed, matchBudget: budget, rules} = form.elements;
  const loading = root.querySelector(".loading");
  const game = root.querySelector(".game");
  const board = game.querySelector(".scoreboard");
  const arena = game.querySelector(".arena");
  const verdict = game.querySelector(".verdict");
  const finish = game.querySelector(".finish"), concede = game.querySelector(".concede");
  const heading = game.querySelector(".eyebrow");
  let request = 0;
  function describe() {
    const move = algorithm.value === "two-opt" ? "reversals" : "swaps";
    root.querySelector(".rules").textContent = rules.value === "same"
      ? `Same moves: apply only strictly improving ${move}.`
      : "Open strategy: swap or reverse, even if temporarily longer.";
  }
  form.onchange = describe;
  describe();

  function play(settings, open, {problem, trace}) {
    const {points, optimum} = problem;
    const {budget, algorithm, seed} = settings;
    const first = trace[0], opponent = trace.at(-1);
    const name = algorithms[algorithm].name;
    const kind = algorithm === "two-opt" ? "reverse" : "swap";
    let current = first.distance, best = first, spent = 1, detours = 0, done = false;
    function update() {
      board.textContent = `Current ${format(current)} · Best scored ${format(best.distance)} · `
        + `${spent}/${budget} evaluations · ${budget - spent} left · Detours applied: ${detours}`;
    }
    game.hidden = arena.hidden = finish.hidden = concede.hidden = false;
    heading.textContent = `Harbor · seed ${seed} · ${name} · ${open ? "open strategy" : `improving ${kind === "swap" ? "swaps" : "reversals"}`}`;
    verdict.textContent = "";
    heading.focus();
    update();
    editor(arena, points, first.route, {
      kind: open ? undefined : kind,
      metered: {
        canScore: () => !done && spent < budget,
        undo(route) {
          current = distance(points, route);
          update();
        },
      },
      check(move) {
        spent++;
        if (normalize(move.distance - best.distance) < 0) best = move;
        update();
        return open || move.delta < 0;
      },
      applied(move) {
        current = move.distance;
        if (move.delta > 0) detours++;
        update();
      },
    });
    function end(gaveUp) {
      if (done) return;
      done = true;
      const gap = normalize(best.distance - opponent.best_distance);
      const result = gaveUp ? "Conceded" : gap < 0 ? "You win" : gap > 0 ? `${name} wins` : "Tie";
      arena.hidden = finish.hidden = concede.hidden = true;
      const line = (label, score, route, used) => `${label}: ${format(score)} · ${used}/${budget} evaluations · `
        + `${budget - used} unused · ${order(route)}${Math.abs(score - optimum) < 1e-6 ? " · exact optimum" : ""}`;
      verdict.textContent = `${result}. Best tours scored:\n${line("You", best.distance, best.route, spent)}\n`
        + `${line(name, opponent.best_distance, opponent.best_route, opponent.evaluations)}\n`
        + `Detours applied: you ${detours}, ${name} 0. Exact optimum: ${format(optimum)}.`;
      report("match", gaveUp ? "skipped" : gap < 0 ? "solved" : "reflected", spent - 1, 0,
        {algorithm, seed, budget, open, spent, detours, best: best.distance, result});
      verdict.focus();
    }
    finish.onclick = () => end(false);
    concede.onclick = () => end(true);
    game.querySelector(".again").onclick = () => play(settings, open, {problem, trace});
    game.querySelector(".new-seed").onclick = () => {
      form.elements.matchSeed.value = (seed + 1) % 4294967296;
      form.elements.algorithm.value = algorithm;
      form.elements.matchBudget.value = budget;
      rules.value = open ? "open" : "same";
      describe();
      form.requestSubmit();
    };
  }
  form.onsubmit = async event => {
    event.preventDefault();
    const id = ++request;
    const settings = {problem: "harbor", seed: +seed.value, budget: +budget.value, algorithm: algorithm.value};
    const open = rules.value === "open";
    loading.textContent = "Preparing both starting tours…";
    game.inert = true;
    form.querySelector("button").disabled = true;
    try {
      const data = await postJSON("/api/run", settings);
      if (id !== request) return;
      loading.textContent = "";
      game.inert = false;
      play(settings, open, data);
    } catch {
      if (id === request) loading.textContent = "Could not load the opponent. Start again to retry.";
    } finally {
      if (id === request) {
        game.inert = false;
        form.querySelector("button").disabled = false;
      }
    }
  };
  root.ontoggle = () => {
    suspend(root.open);
    if (!root.open) {
      request++;
      loading.textContent = "";
      game.inert = false;
      form.querySelector("button").disabled = false;
    }
  };
  root.hidden = false;
  const link = document.querySelector(".match-jump");
  link.hidden = false;
  function openMatch() {
    root.open = true;
    root.querySelector("summary").focus();
    root.scrollIntoView();
  }
  link.onclick = openMatch;
  if (location.hash === "#match") openMatch();
}
