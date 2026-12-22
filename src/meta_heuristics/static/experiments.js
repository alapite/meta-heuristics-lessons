import {algorithms, byId, dataTable, describeError, format, linear, median, postJSON, svg} from "./charts.js";
import {searchPlayer} from "./search-player.js";

const choices = {
  "simulated-annealing": ["cooling", "temperature"],
  "genetic-algorithms": ["population", "mutation"],
  "hill-climbing": ["restarts"], "two-opt": [],
};
const examples = {
  cooling: "0.80, 0.90, 0.95, 0.98, 0.99, 0.995", temperature: "10, 40, 80, 160",
  population: "6, 12, 24", mutation: "0, 0.25, 0.5", budget: "60, 120, 240, 480", restarts: "1, 2, 3, 5",
};
const label = key => key === "restarts" ? "Total starts" : key;

function paragraph(root, text) {
  const p = document.createElement("p");
  p.textContent = text;
  root.append(p);
}

function table(root, ...args) {
  const box = document.createElement("div");
  box.className = "work-scroll";
  box.tabIndex = 0;
  box.append(dataTable(...args));
  root.append(box);
}

// Each row shares both scales. Show the same paired seed in every curve.
function plot(root, variants, index) {
  const chart = svg("svg", {viewBox: `0 0 680 ${variants.length * 76 + 40}`, role: "img",
    "aria-label": "Final distances and sampled best distances by evaluation. See tables for values."});
  const scores = variants.flatMap(v => v.runs.map(r => r.best_distance));
  const curves = variants.map(v => v.runs[index].curve);
  const low = Math.min(...scores), high = Math.max(...scores);
  const x = linear([low, high], [90, 330]);
  const maxCost = Math.max(...curves.map(c => c.at(-1)[0]));
  const cost = linear([0, maxCost], [386, 658]);
  const y = linear([low, Math.max(...curves.flat().map(pair => pair[1]))], [54, 0]);
  const text = (x, y, str) => chart.append(svg("text", {x, y, class: "axis-text"}, str));
  text(90, 15, `Final · ${format(low)} → ${format(high)}`);
  text(386, 15, `Best ↓ · 0 → ${maxCost} evaluations`);
  variants.forEach(({value, runs}, i) => {
    const top = 25 + 76*i;
    text(6, top+30, value);
    chart.append(svg("line", {x1:90, x2:330, y1:top+27, y2:top+27, stroke:"var(--line)"}));
    runs.forEach((r, j) => chart.append(svg("circle", {cx:x(r.best_distance), cy:top+8+j%8*5,
      r:3, fill:"var(--accent)"})));
    chart.append(svg("polyline", {points:curves[i].map(([e,d]) => `${cost(e)},${top+y(d)}`).join(" "),
      fill:"none", stroke:"var(--algo)", "stroke-width":2}));
    const [e,d] = curves[i].at(-1);
    chart.append(svg("circle", {cx:cost(e), cy:top+y(d), r:3, fill:"var(--ink)"}));
  });
  root.replaceChildren(chart);
}

function present({variants, variable, problem, target}, prediction, harbor) {
  const root = document.createElement("div");
  const {settings, runs} = variants[0];
  const known = problem.optimum != null;
  const rows = variants.map(v => {
    const distances = v.runs.map(r => r.best_distance);
    const successes = v.runs.map(r => r.first_target_evaluation).filter(e => e != null);
    return [v.value, format(median(distances)), format(Math.min(...distances)), format(Math.max(...distances)),
      ...(known ? [distances.filter(d => Math.abs(d-problem.optimum)<1e-6).length] : []),
      ...(target == null ? [] : [runs.length-successes.length, successes.length ? median(successes) : "—"])];
  });
  const heading = document.createElement("h3");
  heading.textContent = `${problem.name} · ${algorithms[settings.algorithm].name} · seeds ${settings.seed}–${runs.at(-1).seed}`;
  root.append(heading);
  const fixed = ["budget", ...choices[settings.algorithm]].filter(k => k !== variable && k !== "restarts");
  paragraph(root, fixed.map(k => `${k}: ${settings[k]}`).join(" · "));
  if (prediction) paragraph(root, `Prediction: ${prediction}`);
  const hitsFirst = harbor && known;
  paragraph(root, (hitsFirst ? "Exact hits" : "Median best distance") + " by " + label(variable) + ": "
    + rows.map(r => `${r[0]}: ${r[hitsFirst ? 4 : 1]}`).join(" · "));
  table(root, (known ? `Exact optimum ${format(problem.optimum)}` :
    `Best observed ${format(Math.min(...variants.flatMap(v => v.runs.map(r => r.best_distance))))}`)
    + (target == null ? "" : ` · target ≤ ${target}, first reported frame`),
  [label(variable), "Median", "Best", "Worst", ...(known ? ["Exact hits"] : []),
    ...(target == null ? [] : ["Misses", "Median evaluations (hits)"])], rows);
  const diff = variants[1].runs[0].best_distance - runs[0].best_distance;
  paragraph(root, `Seed ${runs[0].seed}: ${variants[1].value} minus ${variants[0].value} = ${format(diff)} distance units. Negative favors the second setting. Does the same setting lead by both measures on another map?`);
  const select = document.createElement("select");
  select.setAttribute("aria-label", "Curve seed");
  runs.forEach((r,i) => select.add(new Option(`Seed ${r.seed}`, i)));
  const chart = document.createElement("div"), details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = "All trials and sampled curve coordinates";
  details.append(summary);
  paragraph(root, "Left: all final distances. Right: best so far for one paired seed, lower is better. Lines join sampled frames.");
  root.append(select, chart, details);
  select.onchange = () => plot(chart, variants, +select.value);
  select.onchange();
  table(details, "Costs by start: seed, used / allocated. Curve: evaluation : best distance.",
    [label(variable), "Seed", "Best", "Used", "Starts", ...(target == null ? [] : ["Target at"]), "Samples"],
    variants.flatMap(v => v.runs.map(r => [v.value, r.seed, format(r.best_distance), r.evaluations,
      r.starts.map(s => `${s.seed}: ${s.evaluations}/${s.budget}`).join("; "),
      ...(target == null ? [] : [r.first_target_evaluation ?? "Miss"]),
      r.curve.map(([e,d]) => `${e}:${format(d)}`).join(" · ")])));
  const findings = byId("findings");
  const previous = findings.firstElementChild;
  findings.replaceChildren(root);
  if (previous) {
    const history = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = `Compare with previous result · ${previous.querySelector("h3").textContent}`;
    history.append(summary, previous);
    findings.append(history);
  }
  byId("findings").hidden = false;
}

export function setupExperiments(custom) {
  const form = byId("sweep"), f = form.elements, repeat = byId("repeat"), status = byId("sweep-status");
  const search = custom ? byId("builder-settings").elements.algorithm : f.algorithm;
  const panel = byId("paired-replay"), seed = byId("paired-seed"), findings = byId("findings");
  let version = 0, current, stopPlayback, playbackId = 0;
  function cancel() {
    playbackId++;
    stopPlayback?.();
    panel.hidden = true;
  }
  function suggest() {
    const key = f.variable.value;
    f.valuesList.value = examples[key];
    byId("sweep-note").textContent = (custom ? "" : "Defaults: T 80, cooling 0.98, population 12, mutation 0.25. ")
      + (key === "budget" ? "Cost varies; the listed budgets override the fixed budget." :
        key === "restarts" ? "Includes the first start. Split one budget evenly, extras first. Unused scores expire." :
          "Only the listed setting changes. Lower distances are better.");
  }
  function configure() {
    current = search.value;
    f.variable.replaceChildren(...[...choices[current], "budget"].map(k => new Option(label(k), k)));
    suggest();
  }
  configure();
  search.addEventListener("change", configure);
  f.variable.onchange = suggest;
  form.oninput = () => {
    version++;
    cancel();
    status.textContent = "";
    repeat.hidden = true;
  };
  byId("builder")?.addEventListener("mapchange", () => {
    form.oninput();
    byId("findings").hidden = true;
    findings.replaceChildren();
    if (current !== search.value) configure();
  });
  form.onsubmit = async event => {
    event.preventDefault();
    const id = ++version;
    try {
      const base = custom ? custom() : {algorithm: search.value, problem: f.problem.value,
        seed: +f.seed.value, budget: +f.budget.value};
      const values = f.valuesList.value.split(",").map(s => s.trim() ? Number(s) : NaN);
      if (!values.every(Number.isFinite)) throw Error("Enter numbers separated by commas.");
      status.textContent = "Running paired trials…";
      const prediction = f.prediction.value.trim();
      const batch = {base, variable: f.variable.value, values, runs: +f.runs.value,
        target: f.target.value ? +f.target.value : null};
      const result = await postJSON("/api/experiments", batch);
      if (id !== version) return;
      cancel();
      const {settings, runs} = result.variants[0];
      const slug = settings.algorithm;
      seed.replaceChildren(...runs.map((run, i) => new Option(run.seed, i)));
      byId("paired-note").textContent = `${result.problem.name} · ${algorithms[slug].name} · `
        + (slug === "simulated-annealing" ? "Watch T fall. A longer move can leave the best unchanged." :
          "Each setting uses the same trial seed.");
      let published = false;
      function reveal(done) {
        if (done && !published) {
          present(result, prediction, base.problem === "harbor");
          published = true;
        }
        findings.hidden = !done;
        repeat.hidden = !done || Boolean(custom);
        repeat.textContent = base.problem === "ridge" ? "Repeat on Harbor" : "Repeat on Ridge";
        status.textContent = done ? "Trial complete. These results describe this sample only." :
          `Watching seed ${runs[+seed.value].seed}. Finish playback for the full ${runs.length}-trial comparison.`;
      }
      async function watch() {
        const token = ++playbackId;
        stopPlayback?.();
        panel.hidden = true;
        status.textContent = "Preparing paired routes…";
        try {
          const tracks = await postJSON("/api/experiments/replay", {...batch, trial_index: +seed.value});
          if (id !== version || token !== playbackId) return;
          panel.hidden = false;
          stopPlayback = searchPlayer(byId("paired-player"), result.problem.points, tracks.map(track => ({
            ...track, slug, color: algorithms[slug].color, title: `${label(batch.variable)} · ${track.value}`,
          })), reveal);
        } catch (error) {
          if (id !== version || token !== playbackId) return;
          cancel();
          reveal(true);
          status.textContent = `Playback unavailable: ${describeError(error)} Showing completed trials.`;
        }
      }
      seed.onchange = watch;
      await watch();
    } catch (error) { if (id === version) status.textContent = describeError(error); }
  };
  repeat.onclick = () => {
    f.problem.value = repeat.textContent === "Repeat on Harbor" ? "harbor" : "ridge";
    form.requestSubmit();
  };
  byId("experiments").hidden = false;
}
