import {algorithms, byId, dataTable, format} from "./charts.js";

const stop = n => n === 0 ? "Depot" : n;
const routeText = route => [...route, 0].map(stop).join(" → ");
const editName = slug => slug === "two-opt" ? "Reverse" : "Swap";

export function frameTables(run, index, slug) {
  const frame = run.trace[index];
  const best = byId("show-best").checked;
  const route = best ? frame.best_route : frame.route;
  const points = run.problem.points;
  const legs = route.map((from, i) => {
    const to = route[(i + 1) % route.length];
    const [x, y] = points[from];
    return [i + 1, stop(from), stop(to), format(Math.hypot(x - points[to][0], y - points[to][1]))];
  });
  const distance = best ? frame.best_distance : frame.distance;
  byId("legs").replaceChildren(dataTable(`${best ? "Best" : "Current"} tour · frame ${index + 1} · total ${format(distance)}`,
    ["Leg", "From", "To", "Distance"], legs));
  const moves = byId("moves");
  moves.hidden = !frame.neighborhood;
  moves.replaceChildren();
  if (frame.neighborhood) {
    const rows = frame.neighborhood.map(([a, b, change]) => {
      const chosen = frame.move && a === frame.move[0] && b === frame.move[1];
      return [`${editName(slug)} ${a} to ${b}`, (change > 0 ? "+" : "") + format(change),
        chosen ? "Selected" : change < 0 ? "Shorter" : change > 0 ? "Longer" : "Unchanged"];
    });
    moves.append(dataTable("Scored moves from the previous tour", ["Move", "Change", "Outcome"], rows));
  }
}

export function historyTables(series, events, reset) {
  const filter = byId("event-filter");
  if (reset) {
    const kinds = new Set(series.flatMap(([, run]) => run.trace.map(frame => frame.event)));
    filter.replaceChildren(new Option("All events", ""), ...Array.from(kinds, kind => new Option(events[kind].text, kind)));
  }
  byId("history").replaceChildren(...series.map(([slug, {trace}]) => {
    const headers = ["Frame", "Evaluations", "Current", "Best", "Decision"];
    const annealing = slug === "simulated-annealing";
    const genetic = slug === "genetic-algorithms";
    if (annealing) headers.push("Temperature", "Change", "Acceptance probability", "Draw");
    if (genetic) headers.push("Population mean");
    const rows = [];
    trace.forEach((f, i) => {
      if (filter.value && f.event !== filter.value) return;
      const move = f.move ? `${editName(slug)} ${f.move.join(" to ")}. ` : "";
      const row = [i + 1, f.evaluations, format(f.distance), format(f.best_distance), move + events[f.event].text];
      if (annealing) {
        const chance = f.delta <= 0 ? 1 : Math.exp(-f.delta / f.temperature);
        row.push(f.temperature.toPrecision(4), f.delta === null ? "—" : format(f.delta),
          f.delta === null ? "—" : chance.toPrecision(4), f.draw?.toPrecision(4) ?? "—");
      }
      if (genetic) row.push(format(f.population_mean));
      rows.push(row);
    });
    const title = `${algorithms[slug].name} · ${rows.length} frames · final best tour: ${routeText(trace.at(-1).best_route)}`;
    return dataTable(title, headers, rows);
  }));
}
