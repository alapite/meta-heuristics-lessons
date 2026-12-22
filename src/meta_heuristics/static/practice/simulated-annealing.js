import {format} from "../charts.js";
import {preview} from "./route.js";
import {menu, task} from "./task.js";

export const probability = (delta, t) => delta <= 0 ? 1 : t > 0 ? Math.exp(-delta / t) : 0;
export const accepts = (delta, t, draw) => delta <= 0 || draw < probability(delta, t);

function proposal(previous, frame, points, t) {
  const {route, distance} = preview(points, previous.route, "swap", ...frame.move);
  const draw = frame.delta > 0 ? frame.draw.toFixed(6) : "not needed";
  return `Swap ${frame.move.join(" ↔ ")} → ${[...route, 0].join(" → ")}. `
    + `Current ${format(previous.distance)}, proposed ${format(distance)}, best ${format(previous.best_distance)}. `
    + `Δ ${format(frame.delta)}, T ${t.toPrecision(5)}, draw ${draw}.`;
}

function calculation(delta, t, draw) {
  if (delta <= 0) return "No increase: accept without a draw.";
  const p = probability(delta, t);
  return `exp(−Δ/T) = ${p.toPrecision(5)}. Draw ${draw.toPrecision(5)} ${draw < p ? "<" : "≥"} probability.`;
}

export function annealing(root, {trace, problem}, report) {
  const [previous, frame] = trace;
  function round(t, transfer) {
    const accepted = accepts(frame.delta, t, frame.draw);
    const decision = accepted ? "accept" : "reject";
    const reason = `${calculation(frame.delta, t, frame.draw)} ${decision}. Current `
      + `${format(accepted ? frame.distance : previous.distance)}; best stays ${format(previous.best_distance)}.`;
    task(root, {
      id: transfer ? "colder" : "draw", report,
      prompt: `${transfer ? "Counterfactual · same draw, colder" : "Worked proposal"}: accept or reject?`,
      hints: ["For an uphill step compare the draw to exp(−Δ/T).", calculation(frame.delta, t, frame.draw)],
      solution: () => reason,
      next: transfer ? undefined : () => round(10, true),
      setup(work) {
        work.innerHTML = `<p></p><div class="tools"></div>`;
        work.firstChild.textContent = proposal(previous, frame, problem.points, t);
        const controls = work.querySelector(".tools");
        const choice = menu(controls, "Decision", [["accept", "Accept"], ["reject", "Reject"]]);
        const options = [["yes", "Yes"], ["no", "No"]];
        const current = menu(controls, "Current changes?", options);
        const best = menu(controls, "Best changes?", options);
        return () => {
          if (!choice.value || !current.value || !best.value) return {ok: false, message: "Make all three predictions."};
          if (choice.value !== decision) return {ok: false, message: "Check whether the draw is strictly below the probability."};
          if ((current.value === "yes") !== accepted) return {ok: false, message: "Only an accepted proposal replaces the current route."};
          if (best.value === "yes") return {ok: false, message: "A longer tour cannot set a record."};
          return {ok: true, message: reason};
        };
      },
    });
  }
  round(frame.temperature, false);
}

const schedules = new WeakMap();
function schedule(trace) {
  const first = trace.findIndex(f => f.delta > 0);
  if (first < 0) return {};
  const rejection = trace.findIndex((f, i) => i > first && f.event === "rejected");
  const record = trace.findIndex((f, i) => i > first && f.best_distance < trace[i - 1].best_distance);
  return {[first]: "uphill", [rejection]: "rejection", [record]: "record"};
}

export function annealingQuestion(trace, points, index) {
  if (!schedules.has(trace)) schedules.set(trace, schedule(trace));
  const id = schedules.get(trace)[index];
  if (!id) return null;
  const frame = trace[index], previous = trace[index - 1];
  const correct = frame.event === "rejected" ? "stay" :
    frame.best_distance < previous.best_distance ? "both" : "current";
  const why = `${calculation(frame.delta, frame.temperature, frame.draw)} Current ${format(frame.distance)}, best ${format(frame.best_distance)}.`;
  return {
    id, prompt: "Does the current tour change? Does the best tour change?",
    evidence: proposal(previous, frame, points, frame.temperature),
    choices: [["stay", "Reject · neither changes"], ["current", "Accept · only current changes"], ["both", "Accept · both change"]],
    correctIds: [correct],
    hint: ["Accept nonpositive changes outright. Otherwise compare draw and probability.", calculation(frame.delta, frame.temperature, frame.draw)],
    feedbackById: {
      stay: correct === "stay" ? why : "This proposal passes the acceptance rule. Check the record separately.",
      current: correct === "current" ? why : correct === "stay" ? "Check the draw before replacing the current tour." : "Compare the proposal to the previous record.",
      both: correct === "both" ? why : "The proposal does not beat the previous record.",
    },
    harder: ["What happens if an uphill draw equals the probability?", "Reject: the inequality is strict."],
  };
}
