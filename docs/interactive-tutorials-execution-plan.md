# Interactive tutorials: agent execution plan

**Execution scope: P0 through G1 only. Stop at G1 for a decision.** The pilot asks whether learners can explain why the largest immediate saving can lead to a longer final route, when a local optimum is established, and how changing the allowed edit can unlock a shorter tour.

**Later roadmap (not authorized):** learners perform decisions in all four searches, construct problems, compare strategies under a budget, and keep reproducible experiments. This revision incorporates the [third-party review](interactive-tutorials-plan-review.md); see §7 for the disposition of each finding.

This is an implementation handoff. The starting point is revision `4461721` of the Field Guide to Metaheuristics. Paths below are relative to `src/meta_heuristics/` unless they start with `tests/` or `docs/`, or name a root file. Read [the README](../README.md) for setup. The [education proposal](accessibility-and-education-proposal.md) provides background; several of its suggestions are already in the application.

## 1. Start here

Give the following prompt to an execution coordinator. A worker may be assigned a narrower subset of the pilot.

> Implement **P0, P1, P2, P3 and G1 only** from `docs/interactive-tutorials-execution-plan.md`. Follow the checkpoint procedure below before P0. Read §§1–3 and §6, then implement, test and review each authorized card in dependency order, with one writer per file. Continue through unblocked pilot work without routine approvals. Preserve user edits and record evidence, checkpoints and blockers. At G1 report technical results and learner evidence separately. **Stop and request the project owner's decision.** Do not begin L1–L4, G2, E1–E5 or G3, even if every check passes. Do not publish or deploy.

### Checkpoints and rollback before implementation

1. **Verify the handoff.** Inspect `git status --short --branch` and `git rev-parse HEAD`. Confirm both this plan and the review are present. A fresh checkout omits untracked files. Preserve unrelated work and the original review. Record the baseline revision and the agreed checkpoint method before P0.
2. **Preferred Git workflow, with explicit permission:** the owner or an authorized coordinator commits the reviewed plan and review first, then creates `feature/interactive-tutorials-pilot` from that revision. Verify both files in the new checkout. Commit each passing, integrated card separately, including its tests, and record its ID and commit hash in the handoff. For parallel P2/P3 work, keep each card's files separate. G1 gets a final integrated checkpoint. No branch, commit, push or revert permission is implied by this document.
3. **If Git writes aren't authorized:** stay in the supplied checkout. Save a local, non-versioned checkpoint outside the repository before P0 and after each passing card. Include the two documents, baseline revision, a manifest of owned paths (including new or absent files), and copies of the exact contents of touched files, including pre-existing edits. Capture newly targeted files before first edit. Verify the saved copies and record their location in the handoff. If neither method is available, stop before editing and request a checkpoint location or Git authorization.
4. **Recovery:** on a failed integration, identify the last passing checkpoint and compare the affected files. Isolate the failing changes and retest. With authorization, revert only the affected card or restore only its edits from the snapshot, preserving subsequent user changes. Never discard a working tree wholesale. A decision to pause or reconsider does not itself authorize rollback.

### Scheduling and status

Use one coordinator to own the checklist, resolve integration conflicts and run gates. Workers return evidence to the coordinator. A single agent can perform all roles. For parallel work use isolated checkouts when authorized, or disjoint files; serialize overlapping edits. The **Needs** column records technical dependencies. A card must also be within the owner's authorized scope. **Only the first five rows are in scope.**

| Done | ID | Needs | Deliverable | Owner |
|---|---|---|---|---|
| [ ] | P0 | — | Baseline and checked teaching examples | Solver/test |
| [ ] | P1 | P0 | Isolated practice shell and route editor | Interaction |
| [ ] | P2 | P1 | Hill climbing discovery puzzle and figures | Lesson |
| [ ] | P3 | P1 | Decision checkpoints in playback | Playback |
| [ ] | G1 | P2, P3 | Technical verification, learner evaluation and decision handoff — STOP | Coordinator |
| [ ] | L1 | G1 | Foundations and 2-opt practice | Lesson |
| [ ] | L2 | G1 | Annealing decisions and interactive curves | Lesson |
| [ ] | L3 | G1 | Parent selection, crossover and mutation | Lesson |
| [ ] | L4 | G1 | Human versus algorithm challenge | Interaction |
| [ ] | G2 | L1, L2, L3, L4 | Integrated four-lesson release | Coordinator |
| [ ] | E1 | G2 | Custom problem API and starting tours | Solver/API |
| [ ] | E2 | E1 | Map builder and design challenges | Interaction |
| [ ] | E3 | E1 | Controlled parameter experiments | Experiment |
| [ ] | E4 | G2 | Pseudocode, predefined variants and Python feasibility report | Code lesson |
| [ ] | E5 | E2, E3 | Mastery progression and experiment notebook | Learning |
| [ ] | G3 | E4, E5 | Final review and release documentation | Coordinator |

**Resume after a handoff.** The coordinator appends the authorized IDs, checkpoint references, card reports, open blockers and owner decisions to `docs/interactive-tutorials-status.md` (create on first execution). Check this log against actual files. Resume only an authorized, unchecked card with satisfied dependencies. At G1 the next action is **await owner decision**, never automatic expansion. Record any subsequent authorization with its date and exact scope before scheduling more work.

**Parallel boundaries.** P1 installs the practice mount and P3 owns lab playback. P2 uses the mount, never edits `static/lab.js`. Prefer separate feature modules, scoped styles and Jinja partials. The coordinator alone edits shared registries, `templates/lesson.html`, `templates/base.html`, `static/style.css`, `web.py` and `README.md` during parallel batches, unless explicitly transferring exclusive ownership of a file to a card such as E1. Workers supply exact registration changes in their handoff; the coordinator wires them in before testing the batch. If a feature cannot be tested without wiring, integrate that registration first or run the cards sequentially. Do not ship empty panels or dead controls.

## 2. Contracts for every card

### Preserve the working guide

- Python 3.14, `uv`, FastAPI, Jinja, native ES modules and SVG. Follow the field guide's existing typography, colors, figure captions and responsive layout. Keep readable server-rendered theory, worked examples, pseudocode and Python. Reveal interactive controls only after initialization. Keep optional activities compact and close to the relevant passage.
- `lessons.py` holds the teaching sequence and pseudocode event mapping. `web.py` renders live Python with `inspect.getsource`. If extracting solver functions, keep the displayed source understandable and include any new required helpers in `support_code`. `figures.py:build()` caches worked examples; never mutate the cached objects.
- `static/lab.js` owns the run, comparison, index, timer and form. `static/learning.js` explains frames and runs the separate **Test prediction** trial. `static/records.js` supplies tables. `static/charts.js` has `drawTour`, `format`, `postJSON` and pointer helpers. Use these where applicable. Keep **Guided replay**, worked-example return navigation, predictions, comparison, history, shortcuts and current URLs functional.
- `POST /api/run` returns `{problem, trace}`. `POST /api/seeds` runs **all four** searches over consecutive seeds, applying nondefault options only to the named algorithm. Preserve both defaults and response semantics. Use the existing `RunSettings` ranges and validation; extend through separate typed requests where semantics differ. Never send new activity controls through `#lab-form` by accident.

### Practice and replay

The three modes control **lab playback only**. The existing **Guided replay** checkbox remains independent: it explains an already displayed frame, never triggers a question, and must not disclose the next answer.

| Mode | Behavior |
|---|---|
| Watch (default) | Existing playback and optional guided explanations. No questions interrupt autoplay. |
| Predict with hints | Pause at selected decisions. Give a progressive hint, then a calculation or demonstration on request. Allow retry, reveal, skip and continue. |
| Challenge me | Withhold hints and solution until an attempt or explicit reveal. Give specific feedback, retry and an optional harder case. Mark revealed/skipped tasks separately from independently solved ones. |

- **Standalone practice** opens on request in any playback mode, including Watch. Use ordinary labeled controls outside the run form. Each task starts with its prompt and offers **Try**, **Hint** (progressive), **Reveal**, **Retry** and **Skip**. Hints make that attempt assisted; reveal and skip never award an independent solve. A fresh unaided attempt can earn one. Opening practice pauses the lab and suspends any pending checkpoint. Closing discards practice selections and restores focus to the trigger. Keep the original lab mode, guided checkbox, settings, frame and pending question intact; leave playback paused.
- P1 provides a practice root and `static/practice/` modules. Suggested interface: `mount(root, context)` returns `reset()` and `destroy()` methods on a controller. Context includes `slug`, a read-only worked example and a `report(result)` callback. Never mutate a recorded trace for alternative choices. A result contains `{activityId, lesson, outcome, attempts, hintsUsed, evidence}`; outcomes are `solved`, `assisted`, `revealed`, `skipped`, `reflected`. Use stable IDs such as `hill-climbing.escape.v1`. Keep evidence small and serializable. E5 consumes this callback; earlier releases work in memory.
- Separate **fixed example** (Harbor, seed 17, budget 240) from **current lab run**. Label the source of each activity. Practice loads the fixed example once on demand via `/api/run` or equivalent server-generated data; lab checkpoints use the actual loaded trace. Handle retry, a changed run, slow responses and cancellation. A late response must never overwrite a newer activity or a disposed panel.

### Routing and scoring

- A route is a permutation of all stop IDs, starting with depot `0` exactly once. Include the final edge to `0` in distance and diagrams. A move names **stop IDs**; find their positions in the input route, sort the positions, then swap or reverse inclusively. Reject a missing stop, duplicate endpoints or the depot as a movable stop. Depot edges are legal for 2-opt.
- Keep a pure browser helper: `preview(points, route, kind, a, b) → {route, distance, delta, added, removed}`. Python `route_distance`, `_swap` and `_reverse` are the reference. Compute the candidate's full Euclidean distance independently. For Δ, cancel shared undirected edges and subtract the sum of removed lengths from the sum of added lengths. Reversing the entire tour around the depot changes no edges. Never mutate the input or accumulate rounded scores.
- **One preview rule:** only `delta < -1e-9` improves; `delta > 1e-9` worsens; otherwise normalize to zero and show “same length”. Apply this to practice, best-move comparisons and matches. Never award a saving for floating-point noise. Display two decimals and use `abs(distance - optimum) < 1e-6` for optimum matches. Recorded solver events remain authoritative for replay; do not change Python's search decisions.
- `trace[i].neighborhood` scores edits of **`trace[i-1].route`**. Each cell is `[stopA, stopB, delta]`. A completed sweep with no improvement proves a local optimum for that edit. A partial sweep cannot. A partial sweep can still produce `improved`; compare the actual cell count with `(n-1)(n-2)/2` for `n` stops including the depot. Don't call the best *tested* move the best possible move in that case.
- Distinguish **current**, **best found**, and **exact optimum**. Count route evaluations, not clicks, frames or generations. Make free practice visibly unmetered. The match in L4 has its own explicit scoring rules.

### Access and resilience

Every map operation has a labeled button, select, ordered list or coordinate table equivalent. No drag-, hover-, color- or timing-only tasks. Pair highlights with text: changed stops, removed/added edges, before/after costs, outcome and explanation. Preserve visible focus, touch-sized controls, reduced motion and usable layout at 390 × 844 and 1280 × 800. Check 200% zoom and 320 CSS px reflow. Allow wide tables to scroll within their containers.

Use polite status updates for deliberate actions; announce each decision once. Keep Space, arrows, Home and End native in inputs. Support Escape or a visible cancel action, undo for edits and reset for all activities. Errors preserve the last valid work and offer recovery. Render learner strings as text, validate imported and stored data, and keep practice usable without storage. No login or external service is required.

## 3. Wave 1 — hill climbing pilot

### P0 · Establish the reference cases

**Own:** `tests/test_solvers.py`, new `tests/test_practice_examples.py` if needed. Read `tests/test_figures.py` and `tests/browser_learning.py`. Run the baseline commands in §6 before changes. Record the revision, failures and environment. Reuse existing coverage; add tests for the lesson claims below that are not already covered. Generate the examples from the real solver, never from copied answer arrays in production.

| Harbor, seed 17 | Expected evidence |
|---|---|
| Hill climbing, evaluation 1 | `0 5 4 3 7 2 1 6`, distance 329.86. |
| Evaluation 22 | 21 swaps scored. Only `7 ↔ 1` (saving 1.20) and `3 ↔ 7` (saving 6.41) improve. The second wins. |
| Alternative path from evaluation 1 | `7 ↔ 1` gives 328.65. Then `1 ↔ 2` gives `0 5 4 3 2 1 7 6`, distance 307.32. None of its 21 swaps improves it. This is a learner branch, not a solver frame. |
| Evaluation 43 | `0 5 4 7 3 2 1 6`, distance 323.44. All 21 swaps fail to improve; `plateau` with 197 evaluations unused. |
| Same run, budget 40 | Only 18 of the second sweep's 21 swaps scored; `budget`, not proof of a local optimum. |
| Reverse the stuck route | Of 21 pairs only `5 … 1` improves. Route `0 1 2 3 7 4 5 6`, distance 258.72, saving 64.73, matching the exact optimum. |
| Annealing, evaluation 2 | Swap `5 ↔ 6`, Δ ≈ +40.63, T = 80, draw ≈ 0.2489, probability ≈ 0.6018; current 370.48, best 329.86. |

**Pass:** enumerate rather than assume the winning reversal; confirm no improving swap at either local optimum. Check both seed-17 and seed-18 budget-40 endings in P3, plus the annealing decision. Compute savings before rounding. Preserve the existing seeded outputs. If a newer baseline differs, investigate and reconcile the teaching claims before assigning dependent work.

### P1 · Build the practice shell and edit controls

**Own:** `templates/lesson.html`, new `templates/practice/` partials, `static/practice/{index,route,editor}.js`, scoped CSS, `tests/browser_practice.py`. Coordinate a pause/resume-context hook in `static/lab.js` before P3 starts.

1. Add **Try a move** near the first hill climbing neighborhood passage, before the worked solution. Open a compact inline panel. Keep the current worked example and main lab accessible. Initially mount only on hill climbing.
2. Implement the contracts above. Model `idle → one selected → pair selected → preview → apply/cancel`. Selecting another pair invalidates the previous preview. Provide paired controls and synchronized pointer selection, before/after order, distance, signed change and changed edges. Use `drawTour` with a separate SVG; never replace the lab map.
3. Support swap and reversal, undo, reset and exit. Reset restores the activity's starting state. Expose the same editor for a restricted task or free exploration. Disable invalid actions and explain why. Keep event listeners and timers scoped to one instance.
4. In a browser test, compare the pure helper with Python across every pair on the initial and stuck Harbor tours, including reversed endpoint order and the closing depot edge. Check invalid inputs and Δ values at and either side of ±`1e-9`. In one browser-side batch, enumerate all `7! = 5,040` Harbor tours and reverse each entire non-depot sequence. Require zero Δ, empty added/removed edges and **zero false improvements**. Check selecting, cancelling, applying, undoing, resetting, closing and reopening.

**Pass:** keyboard and pointer produce the same tour. A learner can edit without changing lab settings, comparison data or frame. Reopening creates no duplicate actions. A failed example load can be retried.

### P2 · Teach the escape from a local optimum

**Own:** `static/practice/hill-climbing.js`, `templates/practice/hill-climbing.html`, hill-specific `templates/figures/{landscape,neighbor,sweep}.html`, `lessons.py` hill climbing passages and `tests/browser_hill.py`. Use the P1 panel and P0 cases.

| Step | Learner action | Feedback and transition |
|---|---|---|
| 1. Try it | Find any improving swap from the initial tour. | Show the saving or extra distance; offer retry. Let an improvement count even when it isn't the largest. |
| 2. Discover the rule | Compare moves from the **same original tour**. Reveal individual scores or all 21 without marking the winner. Choose the largest saving. | Contrast `7 ↔ 1` with `3 ↔ 7`. Explain best improvement versus any improvement. Ask which first move might lead to a shorter final route. |
| 2a. Take the smaller saving | Offer **Explore the other path**. Apply `7 ↔ 1` on a copy of the starting route. Ask for another improving swap; offer `1 ↔ 2` as the final hint. | Show 328.65 → 307.32. Check all 21 swaps there. Save the branch result for comparison and offer **Return to the algorithm**. Returning or skipping restores the canonical `3 ↔ 7` route, not the branch. |
| 3. Follow the solver | Step through the recorded sweep, then predict whether unused budget guarantees progress. | Reveal the 21 results of the second sweep. Compare 323.44 with the learner's 307.32 if explored. Ask why the best first saving didn't guarantee the best finish. Distinguish evaluations from frames. |
| 4. Get stuck | Choose “raise the budget”, “change the starting tour” or “change the allowed move”. | Explain each. Replay at budget 500 if chosen; it still stops at 43. Changing the start investigates a different route. Continue from the stuck route. |
| 5. Escape | Switch the allowed edit to reversal. Preview and apply an improvement. | Hints: look for a crossing → inspect depot–5 and 1–6 → reveal endpoints. Show the removed edges and new depot–1 and 5–6 edges. Verify the exact optimum. |
| 6. Reflect | Explain how a local optimum can still admit a shorter tour. | Ask which set of neighbors changed. Offer a model explanation, retry and a link to `/lessons/two-opt`. Keep the usual next-lesson link. |

Make the landscape illustration a small selectable set of starting positions with deterministic downhill paths and textual destinations. Label it as a schematic, separate from Harbor measurements. Reuse the editor and sweep presentation for the neighbor and sweep figures. Avoid duplicating the full panel three times.

**Pass:** complete and skip the alternate branch in separate attempts. Verify both return to 323.44 for the reversal puzzle and leave the lab trace untouched. Exercise wrong move, hint, reveal and reset. Demonstrate that reaching 258.72 from the stuck route in one move requires a different edit. A learner can finish without interacting with the SVG, even while the lab is in Watch.

### P3 · Pause before a decision

**Own:** `static/lab.js`, new `static/practice/checkpoints.js`, `static/learning.js` if needed, `templates/practice/checkpoints.html`, `tests/browser_checkpoints.py`. Build on P1's hook. Keep the existing guided checkbox as a post-decision explanation option.

1. Define `buildQuestion({previous, next, settings, index, isLast, seen})` returning `{id, prompt, evidence, choices, correctIds, hint, feedbackById}` or `null`. `index` is the target frame; `isLast = index === trace.length - 1`. Give choices stable IDs. `seen` tracks decisions asked during this run. Only the prompt, permitted evidence and choice labels enter the question view before submission. No network request per step. Ask at the first scored sweep and **the final scored frame**, regardless of event name. If they coincide, ask only the terminal question. Skip runs with no scored sweep.
2. Funnel Next, guided advance, focused Right Arrow and autoplay through one forward-step handler. In Predict with hints or Challenge me pause **before** changing index. Do not render the winning move, resulting route, guide note, highlighted solution line or future event while asking. Suppress future indicators, full-history answers and tooltip leaks in that view. A direct seek, records inspection or comparison can instead explicitly exit the question and mark it skipped.
3. Show feedback after submission. **Continue** advances exactly once, stays paused and restores focus. **Retry** retains the original evidence. Track answered questions by run identity and frame. Rewinding is safe; restart allows fresh attempts. Pause and invalidate a pending question on run replacement, mode change, worked-example jump or reset. Keep comparison and direct worked-example jumps uninterrupted.
4. Show the number of candidates scored, the budget remaining and whether any candidate improved, without identifying the winner. Ask “What has this sweep established about the route we'll finish on?” Derive feedback from the actual final frame:

| Final evidence | Correct reasoning | Required live-lab fixture (map / seed / budget) |
|---|---|---|
| `plateau`, full sweep, no improvement | No allowed swap shortens this route. It is locally optimal for swaps. | Harbor / 17 / 240: 21 of 21 |
| `budget`, partial sweep, no improvement | Untested moves remain. Local optimality is unknown. | Harbor / 17 / 40: 18 of 21 |
| `improved`, budget exhausted during sweep | Best tested move was applied. The new route's neighborhood hasn't been searched. Local optimality is unknown. | Harbor / 18 / 40: 18 of 21; Ridge / 17 / 240: 29 of 105 |
| `improved`, budget exhausted on a full sweep | All moves were tested on the **previous** route, not the new one. Local optimality is still unknown. | Harbor / 18 / 43: 21 of 21 |

**Pass:** verify every row, plus Ridge / 17 / 40 (first and last sweep coincide; one prompt). No synthetic stop frame. Check manual and autoplay entry, fast repeated clicks, wrong answer, continue, skip, rewind, changed seed, stale response, open records and compare. Open and close P2 in each playback mode, including during a pending checkpoint. Toggling Guided replay must not alter question scheduling. Watch plays end to end. No keyboard trap, double step or timer left running.

### G1 · Pilot evaluation and mandatory stop

Integrate P2 and P3 as one coherent experience. Avoid asking the same question twice in a single walkthrough: use the checkpoint builder for P2's recorded decision, or suppress the corresponding second prompt. Ensure the solution isn't visible in the activity before an attempt. Other reading sections remain available.

**A. Technical check.** Run §6. Record a keyboard-only walkthrough: try `7 ↔ 1`, discover `3 ↔ 7`, explore the 307.32 branch, return to the 323.44 plateau, predict stopping, reverse `5 … 1`, explain the result, return to the earlier lab frame. Compare the two Harbor budget-40 endings in the live lab. Confirm Watch on all four lessons. Update `README.md` with the pilot entry point. Save the integrated checkpoint and report pass/fail independently of the learner evaluation.

**B. Educational check.** Give the project owner this script for **two or three learners**, one at a time, starting from a fresh pilot session. Ask learners to think aloud. Withhold the answer key and record whether each task was completed independently, with a built-in hint, with facilitator help, or not yet. Capture a short anonymous explanation and any point where the controls or wording got in the way.

| Prompt to read aloud | Evidence to listen for (facilitator only) |
|---|---|
| “Try both improving first moves. Which saves more immediately? Which path finishes shorter?” | Distinguishes the greedy 323.44 finish from the alternative 307.32 finish and explains that the next available moves change. |
| “Why did this search stop with evaluations left? Can you improve the route by changing what a move does?” | Cites the complete failed swap sweep; finds or describes a reversal and explains why it changes the neighborhood. |
| “Now try Harbor, seed 18, budget 40. What do we know about the last route? How would you check?” | Recognizes that a final improvement doesn't certify the new route; proposes testing all its swaps. |

Summarize each task as counts with denominators, hint use and misconceptions, not a claim of statistical effectiveness. Recommend **proceed** if the technical checks pass and at least two learners independently explain all three ideas; **revise** for recurring confusion or barriers; **reconsider** if the interaction itself obstructs the task. If learners are unavailable, mark the educational check **pending**, provide the script and technical evidence, and stop. Never substitute an agent walkthrough for observations.

**C. Decision handoff.** Report the checkpoint, technical status, learner findings or missing evidence, and recommendation. Ask the owner to choose **proceed**, **revise the pilot**, or **reconsider**, and to name the next authorized work. G1 completion records the evaluation, not permission to expand. **Stop here, even on a clean pass.**

## 4. Wave 2 — perform the other searches (deferred)

Only after explicit authorization, establish the per-lesson entry points and separate match panel so L1–L4 can work independently.

For each lesson use `static/practice/<slug>.js`, `templates/practice/<slug>.html`, its own figure partials and `tests/browser_<feature>.py`. Scope CSS to the component. Each card supplies a short prediction, a hands-on task, feedback for a plausible mistake and a transfer case on a different input. Report outcomes through P1.

### L1 · Foundations and 2-opt

**Also own:** `templates/foundations.html`, `static/foundations.js`, the `reversal`, `uncross`, `edges-changed` and `swap-vs-reverse` figures.

- Extend the existing square tour and six-ordering atlas. Let learners pick stops directly or reorder with the existing buttons, undo, reset and predict which change removes the two diagonals. Show the closing leg and compare equivalent reversed tours. Preserve the searchable glossary.
- In 2-opt, select two nonadjacent tour edges, including an edge that touches the depot. Use edges `(r[i-1],r[i])` and `(r[j],r[(j+1)%n])` to reverse `r[i…j]` for `1 ≤ i < j < n`. Reject identical or adjacent edges for this edge-selection task. Explain why the solver's full non-depot reversal is an equivalent tour. Offer stop-endpoint controls too.
- Preview swap and reversal on the same stops. Let the learner remove a crossing, then select the best tested reversal in a live sweep. Link back to the hill climbing escape. Contrast removing a crossing with proving global optimality.

**Pass:** square goes 48.28 → 40.00 and back; depot edge selection works; invalid edges do not alter the tour. From the original Harbor start the solver's first reversal gives `0 1 2 7 3 4 5 6`; from the plateau the same endpoints give the P0 optimum. Include a no-improvement and an incomplete-sweep case.

### L2 · Simulated annealing

**Also own:** `static/figures.js`, `acceptance`, `cooling` and `current-best` figures.

- Extend the temperature slider with Δ and draw controls. Show `exp(−Δ/T)` numerically for uphill moves at positive temperature. Allow prediction first, then reveal acceptance. Hold the draw fixed while changing T; label this a counterfactual, separate from recorded replay.
- Make cooling adjustable. Plot and tabulate how temperature and acceptance probability for the same uphill proposal change with step number. Explicitly define step zero as the first proposal. Reset to the worked settings.
- Ask at most three live checkpoints: first uphill proposal, first later rejection and first later new record where available. Build the proposed tour from the prior route and `move` even when the stored route reflects rejection. Ask separately whether current and best change. Do not fabricate missing draws or force a question when no matching frame exists.

**Pass:** the P0 draw accepts at 80 and rejects at 10 (probability ≈ 0.0172). Verify `draw == probability` rejects, nonpositive Δ requires no draw, and zero temperature rejects uphill moves without division by zero. The curve, explanation and accessible values agree; the original end exercise still works.

### L3 · Genetic algorithms

**Also own:** `population`, `tournament`, `crossover`, `mutation-elitism` and `budget-split` figures. Use `figures.py`'s worked population. Add a separate teaching fixture module if needed.

- Run two tournaments of three draws **with replacement**. Ask learners to select the shortest sampled tour, not the population's shortest. Permit repeat contestants; resolve equal distances as the solver does (`min((distance, route))`). Show why an unsampled elite cannot win that tournament.
- Select an inclusive segment of parent A, preserve its positions, and fill empty positions left to right in parent B's order, skipping already-used stops. Keep depot 0 first. Give immediate feedback on duplicates and misplaced genes. Offer a two-stop mutation with before/after fitness, then carry the elite unchanged.
- Label this a **practice generation**. Current frames contain elite and mean, not actual parents or children. Never present a reconstruction as live history. For replay ask how many new evaluations the next generation costs and whether the elite can worsen. Support the partial last generation.

**Pass:** check deterministic examples against Python `_order_crossover` with controlled cuts, including an end segment. Validate every child is a permutation. Show mutation need not improve fitness. Population 12 and budget 35 give counts 12, 23, 34, 35 in a solver test; use a valid web budget of 40 for the UI (12, 23, 34, 40). Existing traces remain deterministic.

### L4 · Human versus algorithm

**Own:** `static/practice/match.js`, `templates/practice/match.html`, `tests/browser_match.py`. Mount in the hill climbing lesson and link from comparison.

- Default to Harbor, seed 17, 50 evaluations, versus hill climbing. Copy the opponent's actual initial route. Let learners choose **same allowed moves** (any strictly improving swap) or **open strategy** (also reversals and temporary worsening). Explain that the algorithm scores a sweep and takes the largest saving; the learner chooses the order and may take a smaller saving. Offer 2-opt as an opponent with reversal-only same-move rules. No clock.
- Charge one for the start and one per explicit scored preview, even if rejected or repeated. Selection alone reveals no score. Applying a preview costs nothing extra. Update best found on every scored candidate; keep current distinct. Undo never refunds evaluations or erases best found. Allow applying the last scored candidate at the limit. Reset starts a fresh match for both sides.
- Hide opponent solutions and future scores until finish or concede. Compare best found, budget spent, unused evaluations, accepted detours and different moves. Use the actual final solver count when it stops early. Handle ties. Offer replay of the attempt and retry with a new seed.

**Pass:** the reference opponent ends at 43/50 with 323.44. Starting from the same route, score and apply just `7 ↔ 1` then `1 ↔ 2` and finish. The learner wins with 307.32 at 3/50 using only improving swaps. Verify rejection, repeated preview, undo, last evaluation, double submit, early finish, tie and restart. Neither the free editor nor changing its settings changes a match in progress.

### G2 · Four-lesson release gate

Register L1–L4 and run §6. Validate each lesson with one successful, one incorrect and one skipped attempt. Confirm hints never award independent completion. Check the four tutorials and Foundations on mobile and keyboard. Verify nondefault seeds do not inherit Harbor answers. Document the activities, create the extension boundaries for wave 3 and record stable activity IDs for E5.

## 5. Wave 3 — investigate, create and retain evidence (deferred)

### E1 · Custom problem and initial-route contract

**Own:** `solvers.py`, new `problems.py` or equivalent, `web.py`, `lessons.py` support-code entries if needed, `static/charts.js` (including `drawSeeds`, `postJSON` and `describeError`), `static/lab.js` for any custom-run rendering, `tests/test_custom_problems.py` and `tests/browser_custom.py`. E1 delivers the shared display and error handling before E2/E3 consume it. Keep preset routes and settings backward-compatible.

1. Add a separate `POST /api/custom-run` accepting `{map: {name, points}, settings, initial_route?}`. `settings` has the `RunSettings` fields except `problem`. Use a shared validated solver dispatch for presets and custom maps. Return `{problem: {name, points, optimum}, trace}`. No server-side saved maps.
2. Bound maps to 4–16 distinct points including depot, finite numeric coordinates in `[5,95]` on the 100-unit canvas, name 1–60 characters. Validate the optional starting route as a full integer permutation with depot first. Reject malformed, excessive and extra fields with actionable 422 errors. Compute exact optimum once per request for ≤10 points; otherwise return `null`. Never compute the exponential solution per seed.
3. Add optional keyword-only initial routes. **Draw, then substitute, then score.** For hill climbing, 2-opt and annealing, always generate the usual seeded starting permutation. If supplied, substitute the explicit route before the first score. For genetic search draw the entire normal population in order, replace slot zero if requested, then score each slot once. Identify the substituted slot in the UI. No extra evaluations, reseeding or mutation of caller inputs. Preserve the RNG state at the first proposal or tournament. Later draws can legitimately diverge when acceptance branches differ. Use the same path in E3.
4. Handle `optimum: null` explicitly in every custom-capable view, including `drawSeeds`: derive scales from observations alone, omit the optimum line, gap and hit count from graphics, labels and tables, and show **best observed**. Never coerce `null` to zero or pass it to `format`. Preserve existing numeric-optimum output.
5. For 422 responses, make `postJSON` extract a safe field location and message from validation details or a plain detail string. Render as text, omit raw submitted values and stack traces, and retain a generic fallback for malformed responses. Preserve connection-error feedback and the last valid result.

**Pass:** verify 4, 10, 11 and 16 points; reject 3, 17, malformed coordinates and routes. Check exhaustive optimum on a small square and verify the exact routine is never called for larger maps. Pass annealing its own default initial route and require exact full-trace equality; for GA use the original first sampled individual, not the elite, and require the same. Verify changed starts consume the usual initialization draws. Exercise null-optimum charts, field-specific 422s and malformed errors in a browser. Ensure original `/api/run`, `/api/seeds`, lesson source and seed bounds still pass.

### E2 · Problem builder and design missions

**Own:** new builder page, `static/builder.js`, scoped builder components, `tests/browser_builder.py`. Register `/builder` and entry links through the coordinator.

- Add, move and remove points via map and editable table. Provide a depot selector, consistent ID remapping, starting-order controls, undo, clear and reset. Keep route and coordinates synchronized. Changing a map invalidates stale results. Support reproducible random layouts and six templates: square, crossing, local trap, two clusters, circle and outlier.
- Implement versioned JSON export/import of `{version:1, map, initial_route, settings}` for sharing. Validate before replacing current work. Bound input to 64 KiB and display validation errors. Offer local save, rename, load and delete with a memory-only fallback. E5 reuses the serializer.
- Run any solver or compare all four using E1. Show route, evaluations, best distance and a table with the same evidence as the chart. Offer “Design a trap”: predict a winner, construct a case where hill climbing stalls and annealing improves on it, then verify on additional seeds via E3 when integrated.

**Pass:** create, edit, reorder, export, reimport and reproduce a run using only the keyboard. Reject duplicate stops, invalid files and deleting below the minimum without losing work. Run an 11-stop case with no `NaN`, false optimum or misleading percentage. Check that a failed run leaves the map intact.

### E3 · Controlled experiments

**Own:** new `experiments.py`, `static/experiments.js`, `templates/experiments.html`, `tests/test_experiments.py`, `tests/browser_experiments.py`. Mount beside `/comparison`'s existing race, retaining its default behavior.

- Add `POST /api/experiments` with `{base, variable, values, runs, target?}`. `base` is either preset `RunSettings` or the E1 request. Permit a single compatible variable: annealing `temperature` or `cooling`, GA `population` or `mutation`, all searches `budget`, or hill climbing `restarts`. Validate 2–6 distinct values, 1–30 consecutive seeds starting at the base seed, valid final seed and a positive finite target when supplied. Enforce settings limits for every variant. Run only the selected search. Bound total work to 360,000 evaluations per request.
- Default question: “Does slower cooling always help?” Start on **Ridge** at T = 80, budget 240, seeds 17–46, cooling `0.80, 0.90, 0.95, 0.98, 0.99, 0.995`. Capture a prediction before revealing results. Lead with median best distance: no Ridge run in this sample hits the optimum. Offer **Repeat on Harbor** with the same settings and lead with optimum hits because five medians tie. Ask whether the same setting looks best under each measure. Keep all other settings paired within each sweep. A budget sweep explicitly varies cost. Use the existing all-search race to investigate algorithm choice.
- For a restart comparison, define the displayed values as **total starts** including the first. Split one total budget over 1–5 starts as evenly as possible, remainder to earliest starts. Validate the total as a web budget, then pass each allocation directly to `hill_climb` (internal sub-budgets may be under 40). Count each initial score, don't recycle unused evaluations. For trial seed `s`, use `s + k * runs` for zero-based start `k`, identical first seed across variants; reject overflow and explicit initial routes for restart sweeps. Report each sub-budget and actual cost.
- Return per-variant settings and per-seed `{seed, best_distance, evaluations, first_target_evaluation, curve}`. Record the first **reported frame** reaching the target, null if missed. Use cumulative evaluations across restarts. Limit chart samples to 50 per run, retain final values, and compute hits before sampling. Show median, range, exact-optimum hits when known, target misses, evaluations to target for successes, distributions and best-so-far curves with tabular equivalents. Give a paired difference example and a follow-up question on the other map. Never infer universal superiority from one sample.

**Pass:** compare small batches with independent solver calls, including equal outcomes, odd/even medians, early termination, unknown optimum, missed targets and seed overflow. For the stated cooling order, verify Ridge medians `400.51, 399.81, 398.01, 402.01, 437.48, 477.22` and Harbor hits `16, 16, 16, 18, 20, 11` out of 30. Compute these live. Check the maximum request stays within bounds. Record default sweep wall time and payload size. No full traces returned per seed. Retry without losing the prediction or last successful results.

### E4 · Pseudocode, predefined variants and a Python feasibility study

**Own:** `static/practice/code.js`, `templates/practice/code.html`, separate exercise data, `tests/browser_code.py` and `docs/python-exercise-feasibility.md`. Keep the live highlighted implementation as the reference.

1. For each algorithm, offer a keyboard-reorderable pseudocode puzzle and a missing condition or expression. Derive the canonical order from lesson content. Explain dependency mistakes, accept equivalent answers where appropriate and provide reset/reveal. Include the annealing expression `exp(-delta / temperature)`.
2. **Ship predefined variants.** Provide first versus best improvement, removing elitism, disabling mutation, constant temperature and rejecting all uphill moves. Use fixed, named exercises with paired inputs and bounded example results generated from Python. Display changed lines, request a prediction and compare outcomes with the canonical run. Label these as selectable variants. Accept no source code for execution and add no Python runtime to the application.
3. **Time-box a separate feasibility study to one working day.** Record a go/no-go recommendation for a future editable Python card. A worker alone permits network requests. Assess an isolated uncredentialed origin, a restrictive policy enforced on the execution context, and how to preload a pinned runtime before denying learner code network, application data and host access. Document evidence for isolation, load size, cold start, offline packaging, licensing and deployment. Include termination of runaway code, output limits, cancellation, malformed results and failure recovery. Keep any exploratory prototype outside the shipped app.
4. If evidence is missing or isolation cannot be demonstrated, report **no-go** with the missing proof. A positive study supports a separately authorized proposal only. Neither outcome blocks the predefined exercises, E5 or G3 once the report is complete.

**Pass:** verify keyboard reordering, feedback for incorrect answers, reset/reveal, every named variant against Python reference outputs, and unchanged canonical replay. Confirm no learner code is executed or submitted and no runtime is downloaded. Attach the feasibility report with evidence and unresolved questions.

### E5 · Progression and local notebook

**Own:** `static/progress.js`, `static/notebook.js`, notebook page/partials, `tests/browser_notebook.py`. Integrate result reporting, map serialization and experiment snapshots.

- Provide a six-level path per core lesson. Reuse prior activities, with a stable ID and a specific success condition for each. All chapters stay freely navigable.

| Level | Hill climbing | Annealing | Genetic algorithms | 2-opt |
|---|---|---|---|---|
| Recognize | Identify an improvement | Distinguish current and best | Identify the elite | Identify crossing edges |
| Predict | Stop or continue | Accept or reject | Next generation cost | Winning reversal |
| Perform | Choose the best swap | Apply the draw rule | Build a valid child | Uncross a tour |
| Experiment | Compare restarts | Sweep cooling | Sweep mutation | Vary budget |
| Explain | Why stuck? | Why take a detour? | Why preserve the elite? | Why change the edit? |
| Create | Build a trap | Find a useful detour | Design a population experiment | Build a crossing case |

- Show independent, assisted and unattempted work separately; offer retry and links back to unfinished tasks. Treat explanation and design reflections as self-assessed using a model answer or rubric. Do not auto-grade prose. Provide local reset with confirmation and avoid badges or score-based navigation locks.
- Save a run, custom problem or sweep as a versioned snapshot with date, title, map or preset, explicit start, algorithm, settings, seeds, variable, results summary, prediction, observation and explanation. Support annotate, replay, duplicate with one change, compare two entries, export/import JSON and delete. Recompute from captured inputs; flag any difference from saved results rather than silently overwriting them.
- Use namespaced, versioned local storage for small records; exclude full traces. Validate all reads, handle bad versions, malformed JSON, disabled storage and quota exhaustion. Retain work in memory with an export option and a visible warning when saving fails. No server account.

**Pass:** save a Harbor run and custom sweep, reload, duplicate, compare, export, clear and restore. Verify no shared references, no completion on reveal, later unaided retry recognized, old/corrupt records handled without clearing unrelated data, and storage failure does not block a lesson.

## 6. Verification and handoff

### Commands

From the repository root, use the existing `uv` environment. The planning baseline was **23 passing unit tests** at `4461721`. Establish fresh browser evidence at P0; the browser script is separate from unit discovery.

```sh
uv run python -m unittest discover -s tests -v
```

Start a local server in a separate terminal, then run the browser checks against that instance. Use a distinct port for concurrent checkouts. Restart after Python or template changes as needed.

```sh
uv run uvicorn meta_heuristics.web:app --host 127.0.0.1 --port 8017
```

```sh
uv run --with playwright python tests/browser_learning.py http://127.0.0.1:8017
```

New `tests/browser_*.py` scripts must accept the same optional base URL and run directly. Use stable role/name selectors scoped to each activity; scope the old prediction radio selector to `#prediction` if new controls precede it. Keep browser tests out of the default unit suite. The existing harness uses Google Chrome. If unavailable, record that limitation and use a supported Playwright Chromium fallback where possible.

```sh
for script in tests/browser_*.py; do
  uv run --with playwright python "$script" http://127.0.0.1:8017 || exit 1
done
git diff --check
```

Each card runs relevant tests and checks its own diff. Each gate runs the complete unit and browser suites against the integrated tree. Stop only servers started for these checks. Record baseline failures separately. Never mark an unavailable check as passed.

### G3 · Final release gate

1. Run §6 on a fresh server. Verify Watch, Predict with hints and Challenge me, keyboard, touch, focus restoration, reduced motion, zoom, reflow, validation and network failure. Check screen-reader task completion where available and record the actual device and software. Automated labels alone do not establish screen-reader usability.
2. Repeat the P0 escape and the annealing counterfactual. Build a new map, select a search before seeing results, run a paired sweep, explain an exception to the prediction, save and reproduce the experiment. Verify seeded solvers, the original four worked examples, the glossary, prediction trials and both comparison flows.
3. Review loading cost, worst-case custom problems and experiment bounds. Confirm the Docker image includes new templates, static files and predefined exercises. Verify the E4 study is recorded and no editable runtime has shipped. Smoke-test the built service when Docker is available. Record missing evidence explicitly.
4. Update `README.md` with learner entry points, accessibility controls, experiment definitions, storage/export behavior, setup, tests and limitations. Review the checklist against the delivered features. If a required capability remains blocked, report the release as partial and identify the exact outstanding check or prerequisite.

### Worker return format

```text
ID / status: <ID> / passed | partial | blocked
Baseline and dependencies: <revision, evidence checked>
Recovery checkpoint: <commit hash or verified snapshot location>
Delivered: <learner-visible outcome and entry point>
Files and shared integration required: <paths, registration details>
Evidence: <commands, counts, browser/viewport, observed values>
Review: <acceptance criteria checked, failures and fixes>
Outstanding: <specific blocker, reproduction, prerequisite to resume>
Next authorized IDs: <IDs, none, or "await owner decision" at G1>
```

Before handing off, review the result against the card as a separate pass. Fix reproducible failures within scope. If a shared contract must change, update affected cards and consumers together, rerun their checks, and record the decision. The coordinator marks a row complete only when its evidence and integration are present.

## 7. Review disposition

This index maps the [nine review findings](interactive-tutorials-plan-review.md) to requirements, not completed implementation work.

| Finding | Where to verify |
|---|---|
| 1. Run ends on an improvement | P0 and P3: final-frame cases, including Harbor seed 18 |
| 2. False improvements | §2 and P1: changed edges, tolerance and all 5,040 reversals |
| 3. Ambiguous modes | §2 and P3: standalone practice, playback and Guided replay |
| 4. Rollback and authorization | §1 and G1: plan availability, checkpoints and mandatory stop |
| 5. Smaller saving wins | P0, P2, G1 and L4: 307.32 branch |
| 6. Reproducible starts | E1: draw before substitution and compare entire traces |
| 7. Frontend ownership | E1: charts, validation details and unknown-optimum tests |
| 8. Cooling sweep | E3: Ridge medians, then Harbor hit counts |
| 9. Python isolation | E4 and G3: predefined exercises and separate feasibility decision |
