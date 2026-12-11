import {byId, describeError, format, postJSON} from "./charts.js";

export function explain(trace, index) {
  const frame = trace[index];
  const previous = trace[index - 1];
  const prefix = `Frame ${index + 1}. `;
  if (frame.population_mean !== null) {
    if (!previous) return prefix + `Score ${frame.evaluations} starting tours. The shortest (${format(frame.distance)}) becomes the elite.`;
    const gain = previous.distance - frame.distance;
    return prefix + `Keep the elite for free and score ${frame.evaluations - previous.evaluations} new children. `
      + (gain > 0 ? `A child beats the elite by ${format(gain)}.` : "No child beats the elite, so the best distance stays fixed.")
      + ` The group average is ${format(frame.population_mean)}.`;
  }
  if (!previous) return prefix + `Score the starting tour once. Its length, ${format(frame.distance)}, is the first record to beat.`;
  if (frame.neighborhood) {
    const count = frame.neighborhood.filter(([, , delta]) => delta < 0).length;
    if (frame.event === "budget") return prefix + "The budget ran out mid-sweep. An unchecked move might still help.";
    if (!count) return prefix + `All ${frame.neighborhood.length} edits failed to shorten this route. More budget alone cannot escape this local optimum.`;
    return prefix + `${count} of ${frame.neighborhood.length} tested moves shorten the route. Take the biggest saving: `
      + `${format(previous.distance)} − ${format(previous.distance - frame.distance)} ≈ ${format(frame.distance)}.`;
  }
  if (frame.delta <= 0) return prefix + "This swap costs no extra distance, so it needs no random draw. "
    + (frame.best_distance < previous.best_distance ? "It also sets a new record." : "The earlier record still stands.");
  if (frame.draw === null) return prefix + "Temperature reached zero. No uphill move can pass.";
  const chance = Math.exp(-frame.delta / frame.temperature);
  return prefix + `The swap adds ${format(frame.delta)}. Acceptance chance: exp(−Δ/T) ≈ ${chance.toPrecision(4)}. `
    + `The random draw (${frame.draw.toPrecision(4)}) `
    + (frame.event === "uphill" ? "falls below that threshold. Accept the detour and keep the earlier best."
      : "does not fall below it. Keep the current tour.");
}

const trials = {
  "hill-climbing": {
    question: "At a budget of 500, will the search continue beyond evaluation 43?",
    hint: "A budget is a ceiling. What happens after a full sweep without an improvement?",
    options: ["Yes, it must spend the budget.", "No, it stops at 43."],
    settings: {budget: 500},
    result: trace => [Number(trace.at(-1).evaluations === 43),
      `Stopped after ${trace.at(-1).evaluations} evaluations. No swap shortened the tour, so the extra budget went unused.`],
  },
  "simulated-annealing": {
    question: "At a starting temperature of 1, will the first uphill swap be accepted?",
    hint: "Compare a rise of about 41 units with a temperature of just 1.",
    options: ["No, the draw is too high.", "Yes, the draw is low enough."],
    settings: {temperature: 1},
    result: trace => [Number(trace[1].event === "uphill"), explain(trace, 1)],
  },
  "genetic-algorithms": {
    question: "With 240 evaluations and 24 tours per population, how many populations will you see, including the first?",
    hint: "After the first 24 scores, each full generation needs 23. Count a partial final generation too.",
    options: ["10 populations", "11 populations", "22 populations"],
    settings: {population: 24},
    result: trace => [[10, 11, 22].indexOf(trace.length),
      `${trace.length} populations. After the first 24 evaluations, 216 remain. Copying the elite leaves room for nine full generations and a partial one.`],
  },
  "two-opt": {
    question: "Which reversal wins the first sweep?",
    hint: "Look for the crossing between Depot–5 and 1–6. Reconnect Depot to 1 and 5 to 6.",
    options: ["Reverse 7 through 3", "Reverse 5 through 1"],
    settings: {},
    result: trace => [Number(trace[1].move[0] === 5),
      `Reversing ${trace[1].move.join(" through ")} removes the crossing and saves ${format(trace[0].distance - trace[1].distance)} units, the largest saving in this sweep.`],
  },
};

export function setupPrediction(algorithm) {
  const trial = trials[algorithm];
  const form = byId("prediction");
  const feedback = byId("feedback");
  byId("question").textContent = trial.question;
  byId("hint").textContent = trial.hint;
  trial.options.forEach((text, i) => {
    const label = document.createElement("label");
    const radio = document.createElement("input");
    Object.assign(radio, {type: "radio", name: "answer", value: i, required: true});
    label.append(radio, ` ${text}`);
    form.querySelector("fieldset").append(label);
  });
  form.hidden = false;
  form.onchange = () => { feedback.textContent = ""; };
  form.onsubmit = async (event) => {
    event.preventDefault();
    const answer = Number(form.elements.answer.value);
    const controls = [form.querySelector("fieldset"), form.querySelector("button")];
    controls.forEach(control => { control.disabled = true; });
    feedback.textContent = "Running trial…";
    try {
      const {trace, problem} = await postJSON("/api/run", {algorithm, problem: "harbor", seed: 17, budget: 240, ...trial.settings});
      const [correct, reasoning] = trial.result(trace);
      feedback.textContent = `${answer === correct ? "Correct." : "Check your prediction."} ${problem.name}: ${reasoning}`;
    } catch (error) {
      feedback.textContent = describeError(error);
    } finally {
      controls.forEach(control => { control.disabled = false; });
    }
  };
}
