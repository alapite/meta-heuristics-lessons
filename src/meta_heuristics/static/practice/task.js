const results = [];

export const practiceResults = () => structuredClone(results);

export function reporter(lesson) {
  return (id, outcome, attempts, hintsUsed, evidence = {}) => {
    results.push({activityId: `${lesson}.${id}.v1`, lesson, outcome, attempts, hintsUsed, evidence});
  };
}

// Each retry starts a new attempt with the same evidence. Skip and reveal
// advance with the reference answer so later steps remain reproducible.
export function task(root, {id, report, prompt, hints, setup, solution, next}) {
  let attempts = 0;
  function start() {
    let used = 0;
    root.innerHTML = `<h3 tabindex="-1"></h3><div class="work"></div>
      <div class="tools actions"><button>Try</button><button>Hint</button>
      <button>Reveal</button><button>Retry</button><button>Skip</button><button hidden>Continue</button></div>
      <p class="response" role="status"></p>`;
    const title = root.querySelector("h3");
    title.textContent = prompt;
    const work = root.querySelector(".work"), note = root.querySelector(".response");
    const [submit, hint, reveal, retry, skip, advance] = root.querySelectorAll(".actions button");
    const check = setup(work);
    function finish(outcome, message) {
      report(id, outcome, attempts, used);
      for (const button of [submit, hint, reveal, skip]) button.hidden = true;
      work.querySelectorAll("button, input, select").forEach(control => { control.disabled = true; });
      note.textContent = message;
      advance.hidden = !next;
      advance.onclick = next;
      (next ? advance : retry).focus();
    }
    submit.onclick = () => {
      attempts++;
      const {ok, message} = check();
      if (ok) finish(used ? "assisted" : "solved", message);
      else note.textContent = message;
    };
    hint.onclick = () => {
      note.textContent = hints[used++];
      hint.disabled = used === hints.length;
    };
    reveal.onclick = () => finish("revealed", solution());
    skip.onclick = () => {
      finish("skipped", "Skipped. Retry for a fresh attempt.");
      next?.();
    };
    retry.onclick = start;
    title.focus();
  }
  start();
}

export function menu(root, text, options) {
  const label = document.createElement("label");
  label.append(text, " ");
  const select = document.createElement("select");
  select.add(new Option("Choose…", ""));
  for (const [value, name] of options) select.add(new Option(name, value));
  label.append(select);
  root.append(label);
  return select;
}
