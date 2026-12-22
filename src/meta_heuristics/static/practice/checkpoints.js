import {report} from "./index.js";

export function buildQuestion({previous, next, settings, index, isLast, seen}) {
  const cells = next?.neighborhood;
  if (!cells?.length || seen.has(index) || (!isLast && index !== 1)) return null;
  const stops = previous.route.length - 1;
  const total = stops * (stops - 1) / 2;
  const moved = next.event === "improved";
  const full = cells.length === total;
  const remaining = settings.budget - next.evaluations;
  const evidence = `${cells.length} of ${total} swaps scored · ${remaining} evaluations left · `
    + `improvement found: ${moved ? "yes" : "no"}.`;
  if (!isLast) return {
    id: "first", evidence, prompt: "How should best improvement choose from this sweep?",
    choices: [["first", "Take the first saving"], ["largest", "Take the largest saving tested"],
      ["all", "Apply all improving swaps in sequence"]],
    correctIds: ["largest"],
    hint: ["Each score uses the same starting tour.", "Compare the negative changes: −6 saves more than −1."],
    feedbackById: {
      first: "First improvement can miss a larger saving later in the sweep.",
      largest: "Best improvement applies just the largest saving tested, then scores afresh.",
      all: "After one swap, the remaining scores describe the old tour.",
    },
  };
  const correct = moved ? "changed" : full ? "local" : "partial";
  const reason = {
    changed: `The best tested move was applied. ${full ? "All" : "Only some"} swaps were tested on the previous route. The new route’s neighborhood is untested.`,
    local: "No allowed swap shortens this route. It is locally optimal for swaps, not necessarily globally optimal.",
    partial: "Untested swaps remain. Local optimality is unknown.",
  };
  return {
    id: "finish", evidence, prompt: "What has this sweep established about the route we'll finish on?",
    choices: [["local", "No swap can shorten the final route."],
      ["partial", "The route stayed put, but some swaps remain untested."],
      ["changed", "We moved. The new route still needs a sweep."]],
    correctIds: [correct],
    hint: ["Which route did these swaps start from?",
      `${stops} × ${stops - 1} ÷ 2 = ${total} pairs. A proof needs every pair to fail on the same route.`],
    feedbackById: {
      local: correct === "local" ? reason.local : "A proof needs a complete failed sweep on the final route.",
      partial: correct === "partial" ? reason.partial : moved ? "An improving sweep changes the route." : "Check the count: no pair was missed.",
      changed: moved ? reason.changed : "Without an improvement this search keeps its current tour.",
    },
  };
}

export function ask(root, question, challenge, advance) {
  const action = name => root.querySelector(`[data-action="${name}"]`);
  const note = root.querySelector("[role=status]");
  const heading = root.querySelector("h3");
  const field = root.querySelector("fieldset");
  const extra = root.querySelector("details");
  const [correct] = question.correctIds;
  let attempts = 0, hints = 0, outcome;
  const record = result => report(`replay.${question.id}`, result, attempts, hints, {evidence: question.evidence});
  heading.textContent = question.prompt;
  root.querySelector(".evidence").textContent = question.evidence;
  field.querySelectorAll("label").forEach(label => label.remove());
  for (const [id, text] of question.choices) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "decision";
    input.value = id;
    label.append(input, ` ${text}`);
    field.append(label);
  }
  function reset() {
    hints = 0;
    outcome = null;
    field.disabled = false;
    field.querySelectorAll("input").forEach(input => { input.checked = false; });
    action("hint").disabled = challenge;
    action("try").disabled = action("reveal").disabled = action("skip").disabled = false;
    action("continue").disabled = true;
    extra.hidden = true;
    root.querySelectorAll("details").forEach(item => { item.open = false; });
    note.textContent = "";
    heading.focus();
  }
  function finish(result) {
    outcome = result;
    record(result);
    field.disabled = true;
    for (const name of ["try", "hint", "skip", "reveal"]) action(name).disabled = true;
    action("continue").disabled = false;
    extra.hidden = !challenge;
    action("continue").focus();
  }
  action("try").onclick = () => {
    const choice = field.querySelector(":checked")?.value;
    if (!choice) {
      note.textContent = "Choose a prediction first.";
      return;
    }
    attempts++;
    action("hint").disabled = hints === question.hint.length;
    note.textContent = (choice === correct ? "Correct. " : "Try again. ") + question.feedbackById[choice];
    if (choice === correct) finish(hints ? "assisted" : "solved");
  };
  action("hint").onclick = () => {
    note.textContent = question.hint[hints++];
    action("hint").disabled = hints === question.hint.length;
  };
  action("retry").onclick = reset;
  action("reveal").onclick = () => {
    note.textContent = question.feedbackById[correct];
    finish("revealed");
  };
  action("continue").onclick = action("skip").onclick = advance;
  root.hidden = false;
  reset();
  return () => {
    if (!outcome) record("skipped");
    root.hidden = true;
  };
}
