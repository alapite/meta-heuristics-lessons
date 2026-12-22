import {postJSON} from "../charts.js";
import {editor} from "./editor.js";
import {discovery, landscape} from "./hill-climbing.js";

export const fixed = {algorithm: "hill-climbing", problem: "harbor", seed: 17, budget: 240};
const results = [];
export function report(id, outcome, attempts, hintsUsed, evidence = {}) {
  results.push({activityId: `hill-climbing.${id}.v1`, lesson: fixed.algorithm,
    outcome, attempts, hintsUsed, evidence});
}

export function setupPractice(suspend, completed = () => {}) {
  const panel = document.querySelector("#practice");
  if (!panel) return;
  landscape();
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
      else discovery(body, data, trigger.dataset.practice, {fixed, report, completed});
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
