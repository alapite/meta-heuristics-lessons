import {postJSON} from "../charts.js";
import {editor} from "./editor.js";
import {discovery, landscape} from "./hill-climbing.js";
import {twoOpt} from "./two-opt.js";
import {annealing} from "./simulated-annealing.js";
import {genetics} from "./genetic-algorithms.js";
import {reporter} from "./task.js";

const algorithm = document.querySelector("#lab-form").dataset.algorithm;
const fixed = {algorithm, problem: "harbor", seed: 17, budget: 240};
export const report = reporter(algorithm);
const activities = {"two-opt": twoOpt, "simulated-annealing": annealing, "genetic-algorithms": genetics};

export function setupPractice(suspend, completed = () => {}) {
  const panel = document.querySelector("#practice");
  if (!panel) return;
  if (algorithm === "hill-climbing") landscape();
  const body = panel.querySelector(".activity");
  let example, trigger, version = 0;
  function close() {
    version++;
    body.replaceChildren();
    panel.hidden = true;
    suspend(false);
    trigger.focus();
  }
  async function load() {
    const request = ++version;
    body.innerHTML = "<p role='status'>Loading Harbor…</p>";
    try {
      const data = example ?? await postJSON("/api/run", fixed);
      if (request !== version) return;
      example = data;
      if (trigger.dataset.practice === "free") editor(body, data.problem.points, data.trace[0].route);
      else if (algorithm === "hill-climbing") discovery(body, data, trigger.dataset.practice, {fixed, report, completed});
      else activities[algorithm](body, data, report);
    } catch {
      if (request !== version) return;
      body.innerHTML = "<p role='alert'>Could not load Harbor.</p><button>Retry</button>";
      body.querySelector("button").onclick = load;
    }
  }
  panel.querySelector(".close").onclick = close;
  panel.querySelector(".reset").onclick = load;
  panel.onkeydown = event => { if (event.key === "Escape") close(); };
  for (const button of document.querySelectorAll("[data-practice]")) {
    button.hidden = false;
    button.onclick = event => {
      event.preventDefault();
      suspend(true);
      trigger = button;
      panel.hidden = false;
      panel.focus();
      load();
      panel.scrollIntoView({block: "start"});
    };
  }
}
