import {algorithms, byId, dataTable, describeError, drawTour, format, pointerPosition, postJSON, svg} from "./charts.js";
import {readMap, template, validateFile, validatePoints} from "./maps.js";
import {weightControl} from "./weights.js";
import {distance} from "./practice/route.js";
import {setupExperiments} from "./experiments.js";

const form = byId("builder-settings"), drawing = byId("drawing"), depot = byId("depot");
const name = byId("map-name"), mode = byId("start-mode"), note = byId("map-note");
const sheet = weightControl(byId("map-sheet"), {interactive: false});
const undo = [], storeKey = "field-guide.maps.v1";
const order = route => [...route, 0].join(" → ");
let state = template("Local trap"), revision = 0, request = 0;

function settings() {
  return Object.fromEntries(Array.from(new FormData(form), ([key, value]) =>
    [key, key === "algorithm" ? value : Number(value)]));
}

function snapshot() {
  return {map: structuredClone(state), settings: settings()};
}

function file() {
  if (!form.reportValidity()) throw Error("Check the search settings.");
  return validateFile({version: 1, map: {name: state.name, points: state.points}, settings: settings(),
    ...(state.fixed ? {initial_route: state.route} : {})});
}

function base() {
  const {version, ...body} = file();
  return body;
}

function invalidate() {
  revision++;
  request++;
  byId("builder-results").hidden = true;
  byId("builder-status").textContent = "";
  byId("trap-result").textContent = "";
  byId("transfer-table").replaceChildren();
  byId("builder").dispatchEvent(new Event("mapchange"));
}

function replace(map, options = settings(), remember = true) {
  try { validatePoints(map.points, true); }
  catch (error) { note.textContent = error.message; render(); return; }
  if (remember) {
    undo.push(snapshot());
    if (undo.length > 100) undo.shift();
  }
  state = map;
  for (const [key, value] of Object.entries(options)) form.elements[key].value = value;
  note.textContent = "";
  invalidate();
  render();
}

function edit(fn) {
  const draft = structuredClone(state);
  fn(draft);
  replace(draft);
}

function paint() {
  const {points, route, fixed} = state;
  const show = fixed && route.length >= 2;
  drawTour(drawing, points, show ? route : [], {color: "var(--accent)"});
  sheet([{map: drawing, points, route: show ? route : []}]);
  points.forEach(([cx, cy], i) => drawing.append(svg("circle", {
    cx, cy, r: 3.2, fill: "transparent", "data-id": i,
  })));
  const caption = `${points.length} stops · ` + (points.length < 4 ? "Add stops to reach four" : show ?
    `Table order ${order(route)} · ${format(distance(points, route))}` : "Seeded starting tour drawn at run time");
  drawing.setAttribute("aria-label", caption);
  byId("map-caption").textContent = caption;
  byId("map-sheet").querySelector(".weight-control").hidden = !show;
}

function button(text, label, disabled, action) {
  const node = document.createElement("button");
  node.type = "button";
  node.className = "secondary";
  node.textContent = text;
  node.setAttribute("aria-label", label);
  node.disabled = disabled;
  node.onclick = action;
  return node;
}

function render() {
  const {points, route} = state;
  name.value = state.name;
  mode.value = state.fixed ? "fixed" : "random";
  byId("undo").disabled = !undo.length;
  byId("add-stop").disabled = points.length >= 16;
  depot.replaceChildren(...points.map(([x, y], i) => new Option(`${i} · ${x}, ${y}`, i)));
  depot.disabled = !points.length;
  const tbody = byId("coordinates").tBodies[0];
  tbody.replaceChildren();
  route.forEach((id, position) => {
    const row = tbody.insertRow();
    row.insertCell().textContent = id || "D · 0";
    for (const axis of [0, 1]) {
      const input = document.createElement("input");
      Object.assign(input, {type: "number", value: points[id][axis], min: 5, max: 95, step: "any", required: true});
      input.setAttribute("aria-label", `${axis ? "Y" : "X"} stop ${id}`);
      input.onchange = () => {
        const value = input.valueAsNumber;
        if (!input.checkValidity() || points.some((p, i) => i !== id && p[axis] === value && p[1-axis] === points[id][1-axis])) {
          note.textContent = "Use a distinct location with coordinates from 5 to 95.";
          input.value = state.points[id][axis];
          return;
        }
        undo.push(snapshot());
        if (undo.length > 100) undo.shift();
        state.points[id][axis] = value;
        byId("undo").disabled = false;
        depot.options[id].text = `${id} · ${state.points[id].join(", ")}`;
        invalidate();
        note.textContent = "";
        paint();
      };
      row.insertCell().append(input);
    }
    const actions = row.insertCell();
    for (const offset of [-1, 1]) {
      const target = position + offset;
      const label = `Move ${id} ${offset < 0 ? "earlier" : "later"}`;
      actions.append(button(offset < 0 ? "↑" : "↓", label, !id || target < 1 || target >= route.length, () => {
        edit(draft => {
          draft.fixed = true;
          draft.route[position] = route[target];
          draft.route[target] = id;
        });
        tbody.rows[target].querySelector("button:not(:disabled)")?.focus();
      }));
    }
    row.insertCell().append(button("×", `Delete stop ${id}`, !id || points.length <= 4, () => {
      edit(draft => {
        draft.points.splice(id, 1);
        draft.route = route.filter(stop => stop !== id).map(stop => stop > id ? stop - 1 : stop);
      });
      tbody.rows[Math.min(position, points.length - 2)].querySelector("input").focus();
    }));
  });
  paint();
  byId("start-note").textContent = state.fixed ?
    "Explicit route. In genetic search this replaces individual 1 only, not necessarily the elite." :
    "Seeded shuffle. Each search draws its usual starting tour or population.";
}

function add(point) {
  edit(draft => {
    draft.route.push(draft.points.length);
    draft.points.push(point);
  });
}
byId("add-stop").onclick = () => add([byId("add-x").valueAsNumber, byId("add-y").valueAsNumber]);
depot.onchange = () => {
  const id = +depot.value;
  edit(draft => {
    const index = draft.route.indexOf(id);
    draft.route = [...draft.route.slice(index), ...draft.route.slice(0, index)];
    draft.points = draft.route.map(stop => draft.points[stop]);
    draft.route = draft.points.map((_, i) => i);
  });
};
mode.onchange = () => edit(draft => { draft.fixed = mode.value === "fixed"; });
name.oninput = () => { state.name = name.value; invalidate(); };
form.oninput = invalidate;
byId("undo").onclick = () => {
  const previous = undo.pop();
  replace(previous.map, previous.settings, false);
};
byId("clear").onclick = () => replace({name: "New map", route: [], points: [], fixed: true});
byId("reset-map").onclick = () => {
  const defaults = validateFile({version: 1, map: templateMap(), settings: {algorithm: "hill-climbing"}});
  replace(template("Local trap"), defaults.settings);
};
function templateMap() {
  const {name, points} = template("Local trap");
  return {name, points};
}
byId("generate").onclick = () => {
  const seed = byId("layout-seed"), count = byId("random-count");
  if (seed.reportValidity() && count.reportValidity())
    replace(template(byId("template").value, +seed.value, +count.value));
};

let drag;
function locationOf(event) {
  return pointerPosition(drawing, event).map(v => Math.min(95, Math.max(5, Math.round(v))));
}
drawing.onpointerdown = event => {
  if (event.button !== 0 || drag) return;
  drag = {pointer: event.pointerId, id: event.target.dataset.id, revision};
  drawing.setPointerCapture(event.pointerId);
};
drawing.onpointermove = event => {
  if (drag?.pointer !== event.pointerId || drag.id === undefined) return;
  const [cx, cy] = locationOf(event);
  drawing.querySelector(".ghost")?.remove();
  drawing.append(svg("circle", {cx, cy, r: 2.5, class: "ghost", fill: "var(--accent)"}));
};
drawing.onpointerup = event => {
  if (drag?.pointer !== event.pointerId) return;
  const current = drag;
  drag = null;
  if (current.revision !== revision) return;
  const point = locationOf(event);
  if (event.shiftKey) {
    drawing.querySelector(".ghost")?.remove();
    if (current.id !== undefined) byId("coordinates").querySelector(`[aria-label="Delete stop ${current.id}"]`).click();
  } else if (current.id === undefined) add(point);
  else edit(draft => { draft.points[current.id] = point; });
};
drawing.onlostpointercapture = () => { drag = null; drawing.querySelector(".ghost")?.remove(); };

// A failed write leaves the in-memory library and JSON export available.
const saved = byId("saved"), storageNote = byId("storage-note");
let library = [], memory = false;
function fallback() {
  memory = true;
  storageNote.textContent = "Browser storage unavailable or invalid. Copies are in memory only; export JSON before leaving.";
}
try {
  const stored = JSON.parse(localStorage.getItem(storeKey) ?? "[]");
  if (!Array.isArray(stored)) throw Error();
  library = stored.map(validateFile);
} catch { fallback(); }
function list(index = 0) {
  saved.replaceChildren(...library.map((entry, i) => new Option(entry.map.name, i)));
  saved.selectedIndex = Math.min(index, library.length - 1);
  for (const id of ["load-map", "rename-map", "delete-map"]) byId(id).disabled = !library.length;
}
function persist(index) {
  list(index);
  if (!memory) {
    try {
      localStorage.setItem(storeKey, JSON.stringify(library));
      storageNote.textContent = `${library.length} maps saved in this browser.`;
    } catch { fallback(); }
  }
}
function load(entry) {
  const {map, settings, initial_route} = validateFile(entry);
  replace({...map, route: initial_route ?? map.points.map((_, i) => i), fixed: Boolean(initial_route)}, settings);
}
for (const action of ["save-map", "load-map", "rename-map", "delete-map", "export-map"]) {
  byId(action).onclick = () => {
    try {
      const i = saved.selectedIndex;
      if (action === "save-map") { library.push(file()); persist(library.length - 1); }
      if (action === "load-map") load(library[i]);
      if (action === "rename-map") {
        const entry = library[i];
        library[i] = validateFile({...entry, map: {...entry.map, name: name.value}});
        persist(i);
      }
      if (action === "delete-map") { library.splice(i, 1); persist(i); }
      if (action === "export-map") {
        const blob = new Blob([JSON.stringify(file(), null, 2)], {type: "application/json"});
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "field-guide-map.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }
    } catch (error) { storageNote.textContent = error.message; }
  };
}
byId("import-map").onchange = async event => {
  const input = event.target, selected = input.files[0], before = revision;
  if (!selected) return;
  input.value = "";
  try {
    const entry = await readMap(selected);
    if (before !== revision) return;
    load(entry);
    if (!memory) storageNote.textContent = "Map imported.";
  } catch (error) { storageNote.textContent = error.message; }
};

function showRuns(runs) {
  const maps = byId("best-maps");
  maps.replaceChildren();
  const {optimum, points} = runs[0].problem;
  const rows = runs.map(({trace, slug}) => {
    const end = trace.at(-1);
    const figure = document.createElement("figure");
    const title = `${algorithms[slug].name} · ${format(end.best_distance)}`;
    const map = svg("svg", {viewBox: "0 0 100 100", role: "img", "aria-label": title});
    drawTour(map, points, end.best_route, {color: algorithms[slug].color});
    const caption = document.createElement("figcaption");
    caption.textContent = title;
    figure.append(map, caption);
    maps.append(figure);
    return [algorithms[slug].name, end.evaluations, format(end.distance), format(end.best_distance), order(end.best_route)];
  });
  const best = Math.min(...runs.map(r => r.trace.at(-1).best_distance));
  byId("builder-table").replaceChildren(dataTable(`${state.name} · Best observed ${format(best)}`
    + (optimum == null ? "" : ` · Exact optimum ${format(optimum)}`),
  ["Search", "Evaluations", "Current", "Best", "Best tour"], rows));
  byId("builder-results").hidden = false;
}

async function run(kind) {
  const status = byId(kind === "trap" ? "trap-result" : "builder-status");
  const prediction = byId("trap-choice").value;
  if (kind === "trap" && !prediction) { status.textContent = "Choose a prediction first."; return; }
  const id = ++request;
  try {
    const body = base();
    status.textContent = "Running searches…";
    const slugs = kind === "trap" ? ["hill-climbing", "simulated-annealing"] :
      kind === "all" ? Object.keys(algorithms) : [body.settings.algorithm];
    const runs = await Promise.all(slugs.map(async slug => ({
      slug, ...await postJSON("/api/custom-run", {...body, settings: {...body.settings, algorithm: slug}}),
    })));
    if (id !== request) return;
    showRuns(runs);
    status.textContent = `Seed ${body.settings.seed} · ${body.settings.budget} evaluations available per search.`;
    if (kind === "trap") {
      const [hill, anneal] = runs.map(r => r.trace.at(-1));
      const plateau = hill.event === "plateau";
      const escaped = plateau && anneal.best_distance < hill.best_distance - 1e-9;
      status.textContent = !plateau ? "Budget ended before a swap-local optimum was proved. Try a higher budget." :
        `${(prediction === "yes") === escaped ? "Correct." : "Check your prediction."} Hill climbing stopped at `
        + `${format(hill.best_distance)}. Annealing’s best was ${format(anneal.best_distance)}. `
        + (escaped ? "Trap found on this seed." : "No escape this time. Try moving a stop.");
    }
  } catch (error) { if (id === request) status.textContent = describeError(error); }
}
form.onsubmit = event => { event.preventDefault(); run("one"); };
byId("builder-compare").onclick = () => run("all");
byId("test-trap").onclick = () => run("trap");
byId("verify-trap").onclick = async () => {
  const status = byId("trap-result");
  if (!byId("trap-choice").value) { status.textContent = "Choose a prediction first."; return; }
  const id = ++request;
  try {
    const body = base();
    const {budget, seed} = body.settings;
    const values = [budget, budget <= 1000 ? budget * 2 : Math.floor(budget / 2)];
    status.textContent = "Checking five new seeds…";
    const [hill, anneal] = await Promise.all(["hill-climbing", "simulated-annealing"].map(algorithm =>
      postJSON("/api/experiments", {variable: "budget", values, runs: 5,
        base: {...body, settings: {...body.settings, algorithm, seed: seed + 1}}})));
    if (id !== request) return;
    const rows = hill.variants.flatMap(({value, runs}, i) => runs.map((h, j) => {
      const a = anneal.variants[i].runs[j];
      return [value, h.seed, format(h.best_distance), format(a.best_distance),
        h.event !== "plateau" ? "Unproved" : a.best_distance < h.best_distance - 1e-9 ? "Yes" : "No"];
    }));
    byId("transfer-table").replaceChildren(dataTable("New seeds · did annealing beat a swap plateau?",
      ["Budget", "Seed", "Hill", "Annealing", "Escape"], rows));
    status.textContent = `Escapes at budget ${budget}: ${rows.slice(0, 5).filter(r => r[4] === "Yes").length}/5. Does changing the budget matter?`;
  } catch (error) { if (id === request) status.textContent = describeError(error); }
};
setupExperiments(base);
list();
render();
byId("builder").hidden = false;
