import {drawTour, format, svg} from "./charts.js";
import {preview} from "./practice/route.js";

// A descent frame commits one move after a whole sweep. Expose the recorded
// trials in order without treating a tentative edit as the current tour.
function expand(points, {trace, slug}) {
  const steps = [];
  for (const frame of trace) {
    const previous = steps.at(-1);
    const tests = frame.neighborhood ?? [];
    let best = previous?.best_distance;
    tests.slice(0, -1).forEach(([a, b, delta], i) => {
      const kind = slug === "two-opt" ? "reverse" : "swap";
      const trial = preview(points, previous.route, kind, a, b);
      best = Math.min(best, previous.best_distance, previous.distance + delta);
      steps.push({...previous, evaluations: previous.evaluations + i + 1,
        event: `Test ${kind} ${a}–${b} · ${format(trial.distance)}`, move: [a, b],
        candidate: trial.route, best_distance: best,
        best_route: previous.distance + delta === best ? trial.route : steps.at(-1).best_route});
    });
    steps.push(frame);
  }
  return steps;
}

const events = {
  start: "Starting tour", improved: "New best", plateau: "No improving move",
  budget: "Partial sweep · budget spent", uphill: "Longer route accepted",
  accepted: "Move accepted", rejected: "Move rejected", generation: "Generation elite",
};

export function searchPlayer(root, points, runs, finish) {
  root.classList.add("search-player");
  root.innerHTML = `
    <div class="work-tools transport">
      <button class="play"></button>
      <button class="back secondary">Back</button>
      <button class="step secondary">Step</button>
      <label>Speed<select class="speed-choice"><option value=".25">¼×</option><option selected value="1">1×</option><option value="3">3×</option><option value="8">8×</option></select></label>
      <label>Route<select class="view"><option>Current</option><option>Best so far</option></select></label>
      <button class="skip-end secondary">Show results</button>
    </div>
    <div class="timeline"><input type="range" min="0" value="0" aria-label="Search progress"><output></output></div>
    <p class="caption">Rings mark tested stops. Dashed lines show removed edges. The small graph tracks the best distance so far.</p>
    <div class="race-maps"></div>`;
  const get = selector => root.querySelector(selector);
  const slider = get("input"), play = get(".play"), view = get(".view");
  const cards = runs.map(run => {
    const node = document.createElement("figure");
    node.innerHTML = `<figcaption></figcaption><div class="readout"></div>
      <svg class="trial-map" viewBox="0 0 100 100" role="img"></svg>
      <svg class="trend" viewBox="0 0 200 30" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
      <div class="decision"></div>`;
    node.style.setProperty("--track", run.color);
    node.querySelector("figcaption").textContent = run.title;
    get(".race-maps").append(node);
    return {node, steps: expand(points, run), color: run.color, index: 0};
  });
  const times = [...new Set(cards.flatMap(c => c.steps.map(s => s.evaluations)))].sort((a,b) => a-b);
  const last = times.length - 1;
  slider.max = last;
  // Fix scale at the starting distances; never use future results for the graph.
  const ceiling = Math.max(...cards.map(c => c.steps[0].distance));
  for (const card of cards) {
    card.path = card.steps.map(s => `${199*s.evaluations/times[last]},${2+26*(1-s.best_distance/ceiling)}`);
  }
  let pos = 0, timer, playing = false;
  function pause() {
    clearTimeout(timer);
    playing = false;
    play.textContent = pos === last ? "Replay" : "Play";
  }
  function render(next) {
    pos = next;
    slider.value = pos;
    const time = times[pos], ended = pos === last;
    if (ended) pause();
    const progress = `Evaluation ${time} / ${times[last]}`;
    get("output").textContent = progress;
    slider.setAttribute("aria-valuetext", progress);
    get(".back").disabled = !pos;
    get(".step").disabled = get(".skip-end").disabled = ended;
    let milestone = false;
    for (const card of cards) {
      const {steps, node, color} = card;
      while (card.index && steps[card.index].evaluations > time) card.index--;
      while (steps[card.index+1]?.evaluations <= time) card.index++;
      const i = card.index, s = steps[i], prev = steps[i-1];
      const map = node.querySelector(".trial-map");
      const best = view.selectedIndex === 1;
      const route = best ? s.best_route : s.candidate ?? s.route;
      const waiting = time < s.evaluations;
      node.style.visibility = waiting ? "hidden" : "";
      if (waiting) continue;
      drawTour(map, points, route, {color, previous: best ? prev?.best_route : s.candidate ? s.route : prev?.route,
        ring: best ? [] : s.move ?? [], ringDashed: s.event === "rejected"});
      map.setAttribute("aria-label", `${s.candidate && !best ? "Trial" : view.value} tour: ${route.join(" → ")} → 0`);
      node.querySelector(".readout").textContent = `Now ${format(s.distance)}\nBest ${format(s.best_distance)}`;
      node.querySelector("polyline").setAttribute("points", card.path.slice(0,i+1).join(" "));
      const temp = s.temperature == null ? "" : `\nT ${s.temperature.toPrecision(3)}`;
      const decision = s.event === "start" && s.population_mean != null ? "Initial elite" : events[s.event] ?? s.event;
      node.querySelector(".decision").textContent = `#${s.evaluations}${temp}\n${decision}`
        + (i === steps.length-1 ? " · Done" : "");
      if (s.evaluations === time && !s.candidate && s.event === "improved") milestone = true;
    }
    finish(ended);
    if (playing) {
      const delay = !pos ? 900 : milestone ? 520 : Math.max(45, Math.min(500, 24000 / times.length));
      timer = setTimeout(() => render(pos+1), delay / +get(".speed-choice").value);
    } else pause();
  }
  function start() {
    playing = true;
    play.textContent = "Pause";
    render(pos === last ? 0 : pos);
  }
  function seek(next) {
    pause();
    render(next);
  }
  play.onclick = () => playing ? pause() : start();
  slider.oninput = () => seek(+slider.value);
  get(".step").onclick = () => seek(pos+1);
  get(".back").onclick = () => seek(pos-1);
  get(".skip-end").onclick = () => seek(last);
  view.onchange = () => { clearTimeout(timer); render(pos); };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) seek(0);
  else start();
  (root.closest("#paired-replay") ?? root).scrollIntoView({block:"start"});
  return pause;
}
