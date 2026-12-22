import {format, postJSON} from "../charts.js";
import {preview, normalize} from "./route.js";
import {editor} from "./editor.js";

export function landscape() {
  const controls = document.querySelector("#downhill");
  const figure = controls.closest("figure");
  const select = controls.querySelector("select");
  const curve = figure.querySelector(".fig-curve");
  const path = curve.cloneNode();
  path.style.stroke = "var(--accent)";
  path.style.strokeWidth = 5;
  curve.after(path);
  select.onchange = () => {
    const [from, to, label] = [
      [48, 150, "Left slope → shallow valley · local optimum"],
      [249, 352, "Ridge → deep valley · global optimum"],
      [496, 352, "Right slope → deep valley · global optimum"],
    ][select.selectedIndex];
    const offset = x => {
      let d = 0;
      while (d < curve.getTotalLength() && curve.getPointAtLength(d).x < x) d++;
      return d;
    };
    const [a, b] = [offset(from), offset(to)].sort((x, y) => x - y);
    path.style.strokeDasharray = `0 ${a} ${b - a} 1000`;
    const ball = figure.querySelector(".fig-ball");
    ball.setAttribute("cx", to);
    ball.setAttribute("cy", to === 150 ? 120 : 168);
    controls.querySelector("p").textContent = label;
  };
  controls.hidden = false;
  select.onchange();
}

function sweep(points, route, kind = "swap") {
  return route.slice(1).flatMap((a, i) => route.slice(i + 2).map(b => ({
    ...preview(points, route, kind, a, b), pair: [a, b],
  })));
}

function scores(node, cells) {
  node.className = "scores";
  node.replaceChildren(...cells.map(([a, b, delta]) => {
    const item = document.createElement("span");
    item.textContent = `${a}↔${b} ${delta > 0 ? "+" : ""}${format(normalize(delta))}`;
    return item;
  }));
}

export function discovery(root, {problem, trace}, initial, {fixed, report, completed}) {
  const {points, optimum} = problem;
  const [start, winner, end] = trace;
  const [best, smaller] = sweep(points, start.route).sort((a, b) => a.delta - b.delta);
  const branch = sweep(points, smaller.route).find(m => m.delta < 0);
  const escape = sweep(points, end.route, "reverse").find(m => m.delta < 0);
  const contrast = `${smaller.pair.join(" ↔ ")} saves ${format(-smaller.delta)}. `
    + `${best.pair.join(" ↔ ")} saves ${format(-best.delta)}. Which path might finish shorter?`;
  const model = "Local means no shorter neighbor under one rule. Swaps failed, but reversing a segment changes which tours are one move away.";
  const steps = {
    start: ["1 / Find any swap that shortens the tour.", "best", "Try moving stop 7.", smaller],
    best: ["2 / From the original tour, apply the largest saving.", "follow", "Compare negative changes. More negative saves more.", best],
    branch: [`2a / Your path · ${format(smaller.distance)}. Find another improving swap.`, "follow", "Try adjacent stops in the tour order.", branch],
    follow: [`3 / Solver · ${format(winner.distance)} at evaluation ${winner.evaluations}. Does unused budget guarantee progress?`, "stuck",
      "The budget is a ceiling.", "A full sweep can fail even with evaluations left."],
    stuck: ["4 / How could you improve this same stuck tour?", "escape", "Keep the starting route fixed.", "Change the allowed move."],
    escape: [`5 / ${format(end.distance)}. Switch Edit to Reverse and shorten the stuck tour.`, "reflect",
      "Look for a crossing.", "Inspect depot–5 and 1–6.", escape],
    reflect: ["6 / How can a local optimum admit a shorter tour? Which set of neighbors changed?", null,
      "What can you do in one move now?", model],
  };
  let alternative;
  function show(id, attempts = 0) {
    const [prompt, next, ...hints] = steps[id];
    root.innerHTML = `<h3 tabindex="-1"></h3><div class="task"></div><div class="tools actions"></div>
      <p role="status" class="response"></p><div class="details"></div><div class="tools onward"></div>`;
    const heading = root.querySelector("h3");
    heading.textContent = prompt;
    heading.focus();
    const task = root.querySelector(".task"), actions = root.querySelector(".actions");
    const response = root.querySelector(".response"), details = root.querySelector(".details");
    const onward = root.querySelector(".onward");
    let used = 0, finished = false;
    function button(container, text, fn) {
      const node = document.createElement("button");
      node.textContent = text;
      node.onclick = fn;
      container.append(node);
      return node;
    }
    function finish(text, outcome = used ? "assisted" : "solved") {
      if (finished) return;
      finished = true;
      report(id, outcome, attempts, used);
      response.textContent = text;
      task.inert = true;
      task.querySelectorAll("button, select, .tools, .weight-control, .leg-list").forEach(control => { control.hidden = true; });
      task.querySelectorAll("[role=status]").forEach(note => { note.hidden = true; });
      actions.replaceChildren();
      if (id === "best") {
        completed(1);
        button(onward, "Explore the other path", () => show("branch"));
      }
      if (id === "follow") {
        completed(2);
        scores(details, end.neighborhood);
      }
      if (next) button(onward, ["branch", "best"].includes(id) ? "Return to the algorithm" : "Continue", () => show(next));
      else onward.innerHTML = '<a href="/lessons/two-opt">Try 2-opt →</a>';
      button(onward, "Retry", () => show(id, attempts));
      if (["start", "best", "branch", "escape"].includes(id) && outcome !== "revealed") {
        button(onward, "Undo", () => show(id, attempts));
      }
      onward.firstElementChild.focus();
    }
    function solve(move, outcome) {
      const cost = format(move.distance);
      if (id === "start") finish(`Shorter by ${format(-move.delta)}. Any saving counts. Now compare from the original tour.`, outcome);
      if (id === "best") finish(`Best improvement chooses the largest saving. ${contrast}`, outcome);
      if (id === "branch") {
        const checked = sweep(points, move.route);
        alternative = cost;
        finish(`${format(smaller.distance)} → ${cost}. ${checked.filter(m => m.delta < 0).length} of ${checked.length} swaps improve this branch.`, outcome);
      }
      if (id === "escape") {
        const edges = list => list.map(e => e.join("–")).join(", ");
        finish(`Removed ${edges(move.removed)}; added ${edges(move.added)}. Saved ${format(-move.delta)} → ${cost}. `
          + (Math.abs(move.distance - optimum) < 1e-6 ? "Matches the exact optimum." : ""), outcome);
      }
    }
    const answer = hints.at(-1);
    if (typeof answer === "object") {
      if (id === "best") {
        const list = document.createElement("div");
        let count = 0;
        const step = button(task, "Next scored swap", () => {
          scores(list, winner.neighborhood.slice(0, ++count));
          step.disabled = count === winner.neighborhood.length;
        });
        button(task, "Show all 21 changes", () => {
          scores(list, winner.neighborhood);
          step.disabled = true;
        });
        task.append(list);
      }
      const area = document.createElement("div");
      task.append(area);
      editor(area, points, ({branch: smaller, escape: end}[id] ?? start).route, {
        kind: id === "escape" ? undefined : "swap",
        changed: () => { response.textContent = ""; },
        check(move, kind) {
          attempts++;
          if (id === "escape" && kind === "swap") {
            response.textContent = "No swap helps here. Switch Edit to Reverse.";
            return false;
          }
          const ok = move.delta < 0 && (id !== "best" || !normalize(move.delta - best.delta));
          response.textContent = ok ? "Apply this improvement to continue." :
            move.delta < 0 ? "Shorter, but another swap saves more." : "No saving. Try another pair.";
          return ok;
        },
        applied: move => solve(move),
      });
    } else if (id === "reflect") {
      task.innerHTML = '<label>Your explanation<textarea rows="3"></textarea></label>';
      button(actions, "Try", () => {
        if (!task.querySelector("textarea").value.trim()) {
          response.textContent = "Write your explanation first.";
          return;
        }
        attempts++;
        finish(`Compare your explanation: ${model}`, "reflected");
      });
    } else {
      const follow = id === "follow";
      const choices = follow ? ["Yes", "No"] : ["Raise the budget", "Change the starting tour", "Change the allowed move"];
      const select = document.createElement("select");
      select.setAttribute("aria-label", "Your prediction");
      select.add(new Option("Choose…", ""));
      choices.forEach((label, i) => select.add(new Option(label, i)));
      task.append(select);
      const submit = button(actions, "Try", async () => {
        if (!select.value) {
          response.textContent = "Choose a prediction first.";
          return;
        }
        attempts++;
        if (+select.value === choices.length - 1) finish(explanation);
        else if (follow) response.textContent = "Budget allows testing, but can it create a shorter neighbor?";
        else if (select.value === "1") response.textContent = "A new start investigates a different tour. Keep this one.";
        else {
          submit.disabled = select.disabled = true;
          try {
            const replay = await postJSON("/api/run", {...fixed, budget: 500});
            if (!finished && response.isConnected) response.textContent = `Budget 500 · evaluations ${replay.trace.map(f => f.evaluations).join(" → ")}. Still no shorter swap.`;
          } catch {
            if (!finished) response.textContent = "Replay unavailable. Try again.";
          } finally {
            submit.disabled = select.disabled = false;
          }
        }
      });
    }
    const explanation = id === "follow" ?
      `No. Frame 3 ends at evaluation ${end.evaluations}: all ${end.neighborhood.length} swaps failed, ${fixed.budget - end.evaluations} unused. `
      + `${format(end.distance)}${alternative ? ` versus your ${alternative}` : ""}. Why didn't the largest saving guarantee the best finish? Each first move changes the next neighbors.`
      : id === "stuck" ? "Change the move to reach different neighbors from this same route." : model;
    const hint = button(actions, "Hint", () => {
      const value = hints[used++];
      response.textContent = typeof value === "string" ? value : `Try stops ${value.pair.join(" and ")}.`;
      hint.disabled = used === hints.length;
    });
    button(actions, "Reveal", () => {
      if (typeof answer === "object") {
        solve(answer, "revealed");
        response.textContent = `${answer.pair.join(id === "escape" ? " … " : " ↔ ")}. ${response.textContent}`;
      } else finish(explanation, "revealed");
    });
    button(actions, "Retry", () => show(id, attempts));
    button(actions, "Skip", () => {
      report(id, "skipped", attempts, used);
      if (next) show(next);
      else {
        root.innerHTML = '<a href="/lessons/two-opt">Try 2-opt →</a>';
        root.firstChild.focus();
      }
    });
  }
  show(initial);
}
