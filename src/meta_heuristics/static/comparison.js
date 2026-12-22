import {byId, describeError, drawSeeds, postJSON} from "./charts.js";
import {setupExperiments} from "./experiments.js";

const form = byId("seeds-form");

async function race() {
  if (!form.reportValidity()) return;
  const settings = {algorithm: "hill-climbing"};
  for (const [key, value] of new FormData(form)) settings[key] = key === "problem" ? value : Number(value);
  const button = form.querySelector("button");
  button.disabled = true;
  byId("seeds-error").hidden = true;
  byId("seeds-status").textContent = `Running ${settings.runs} seeds of every search…`;
  try {
    const data = await postJSON("/api/seeds", settings);
    drawSeeds({
      chart: byId("seeds-chart"), tooltip: byId("seeds-tooltip"),
      summary: byId("seeds-summary"), table: byId("seeds-table"),
    }, data);
    byId("seeds-status").textContent = `${data.problem.name} · ${settings.budget} evaluations · `
      + `seeds ${data.seeds[0]}–${data.seeds.at(-1)} · default settings`;
  } catch (error) {
    byId("seeds-error").textContent = describeError(error);
    byId("seeds-error").hidden = false;
    byId("seeds-status").textContent = "No results loaded.";
  } finally {
    button.disabled = false;
  }
}

form.addEventListener("submit", (event) => { event.preventDefault(); race(); });
race();
setupExperiments();
