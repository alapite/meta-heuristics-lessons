# Interactive tutorials · pilot handoff

2026-12-22 · Authorized: P0, P1, P2, P3 and G1 only. **Await owner decision.**
No authorization for later cards, publishing or deployment.

## Recovery

Started on clean `main` at `7b4805b15fac652419e5aaef488461f8463fb565de46650c0fb5b4d0c10c6797`.
Both the plan and original review were present. Before P0, selected local
snapshots in the supplied checkout (no Git writes). Snapshot root:

`/var/folders/nq/0xqx24zn7dn5qmzxkl4dyp9r0000gn/T/opencode/pilot.DquzxP/`

Subdirectories `baseline`, `P0`, `P1`, `P2`, `P3`, `G1` contain the documents
and byte-verified copies of owned files, with revision and SHA-256 or absence
in each `manifest`. This is local temporary storage. Compare with the last
passing snapshot before any authorized selective recovery; preserve later edits.

## Card reports and inline review

- [x] **P0** · `P0` · Python 3.14.7 / uv / macOS. Before changes, 23 unit
  and 3 Chrome checks passed. `tests/test_practice_examples.py` added three
  passing tests. Both 21-swap local optima, the only improving reversal,
  short-budget endings and the annealing draw agree with the plan. No baseline
  discrepancies or solver changes.
- [x] **P1** · `P1` · `templates/lesson.html`, `static/practice/{index,route,editor}.js`,
  `static/style.css`, `static/lab.js` and `tests/browser_practice.py`.
  Two initial browser tests passed. Checked both endpoint orders for every
  pair, edit and reference route (168 previews), invalid inputs, threshold
  boundaries and 5,040 full reversals: no edge changes or false improvements.
  Verified load failure/retry, map and menu parity, cancel/apply/undo/reset,
  focus and reopening. G1 added comparison isolation and late-load coverage.
- [x] **P2** · `P2` · `static/practice/hill-climbing.js`, practice mount,
  lesson text, neighbor/sweep/landscape figures, styles and browser checks.
  Two discovery and two editor tests passed. Both completing and skipping the
  alternate path return to the canonical plateau. Checked wrong moves,
  hints, reveal, reset and the budget-500 replay. Native select type-ahead
  replaced an unreliable End-key test on macOS.
- [x] **P3** · `P3` · `static/lab.js`, `static/practice/checkpoints.js`,
  `templates/practice/checkpoints.html`, lesson registration, styles,
  `tests/browser_checkpoints.py` and scoped prediction selector.
  Four checkpoint and three legacy checks passed. Verified autoplay, Next,
  guided advance, focused arrows, repeated clicks, hint restrictions, retry,
  reveal, skip, continue, rewind, restart, practice suspension, history,
  comparison and stale response after a worked-example jump.
- [x] **G1 technical** · `G1` · README entry point and integrated pilot.
  Inline review made the reversal switch explicit, added undo to completed
  edits, retained revealed results across retry and checked duplicate prompt
  suppression. Two new exact-label selectors initially missed the Edit menu;
  switching to its accessible combobox role fixed both affected suites.
- [ ] **G1 educational** · pending learner sessions. No owner decision yet.

## Integrated evidence

`uv run python -m unittest discover -s tests -v`: 26 passed.
`uv run --with playwright python tests/browser_<name>.py http://127.0.0.1:8017`
for each script: learning 3, practice 3, hill 2, checkpoints 4; all 12 passed
in Chrome 154.0.8037.58. `git diff --check` clean. Checked 1280 × 800,
390 × 844 and 320 CSS px, plus 200% CSS zoom at 1280. Emulated touch with
reduced motion selected 7 and 1 and showed 328.65. No physical device or
screen-reader session. These are technical checks only.

Keyboard walkthrough (Playwright key events): from lab evaluation 22 in
Watch, try 7 ↔ 1 (saving 1.20), compare all scores, apply 3 ↔ 7 (6.41),
explore the smaller saving then 1 ↔ 2 (307.32). Return to 323.44, predict
no guaranteed progress, inspect 21 failed swaps at evaluation 43 with 197
unused. Budget 500 still ends at 43. Change the edit, reverse 5 … 1,
save 64.73 to match 258.72. Enter a reflection about reaching different
tours, close, confirm trigger focus and evaluation 22. The same completed
decision did not interrupt the next step. Watch completed all four lessons.

| Live run | Last sweep | Conclusion |
|---|---|---|
| Harbor 17 / 240 | 21/21 | Full failure proves swap-local optimum |
| Harbor 17 / 40 | 18/21 | No improvement, three untested |
| Harbor 18 / 40 | 18/21 | Improved, new route untested |
| Harbor 18 / 43 | 21/21 | Improved, full sweep was on previous route |
| Ridge 17 / 240 | 29/105 | Improved, new route untested |
| Ridge 17 / 40 | 39/105 | First and last coincide; one terminal prompt |

## Owner session script

Use a fresh page per learner, two or three learners individually. Ask them
to think aloud. Read only these prompts, keeping the evidence above private.

1. “Try both improving first moves. Which saves more immediately? Which path finishes shorter?”
2. “Why did this search stop with evaluations left? Can you improve the route by changing what a move does?”
3. “Now try Harbor, seed 18, budget 40. What do we know about the last route? How would you check?”

For each prompt record independent / built-in hint / facilitator help /
not yet, an anonymous explanation, misconceptions and any barriers. Report
counts over the number of learners per task. No learners observed so far.
Listen for changed next moves, a full failed swap sweep versus a reversal,
and the need to test the new route after improvement.

Recommendation: hold expansion pending evidence. Proceed if at least two
independently explain all three ideas; revise for recurring confusion or
barriers; reconsider if the interaction obstructs learning. Record the
owner's dated decision and exact next authorized scope before further work.

## Discoverability follow-up · 2026-12-22

Owner authorized creating `feature/interactive-tutorials-pilot`, committing
the integrated pilot (`7cdcadb`), then adding a header link. **Start
interactive tutorial** opens the existing activity directly. Confirmed desktop
placement beside the lab link and mobile keyboard activation and focus return
in Chrome (`browser_hill.py`: 3 passed). Learner evaluation remains pending.

## Wave 2 · 2026-12-22

Owner tried the pilot and authorized proceeding to the next phase: L1–L4
and G2 only. Baseline `18f65a9` includes edge weights. The owner decision
does not constitute observations from two or three learners; these remain
unavailable. Continue on `feature/interactive-tutorials-pilot` with local
snapshots. Stop at G2 before Wave 3.

### Recovery and inline review

Local snapshot root: `/var/folders/nq/0xqx24zn7dn5qmzxkl4dyp9r0000gn/T/opencode/wave2.LiROYu/`.
`baseline.zip` (after recording authorization), `L1.zip`, `L2.zip`, `L3.zip`,
`L4.zip` and `G2.zip` are complete inventories of tracked and nonignored
working files, each with the baseline revision and SHA-256 manifest. Entries
were compared byte-for-byte with the checkout. Paths missing from an earlier
inventory were absent then. Temporary storage, no branch or commit changes.

- [x] **L1** · Foundations and 2-opt. Added square predictions, undo/reset,
  shared task controls, edge/endpoint selection, comparisons and live sweeps.
  Chrome: square 48.28 → 40.00 → 48.28, glossary retained. Adjacent,
  identical and wraparound adjacent cuts rejected. Depot cut with 1–6 gives
  0 1 2 7 3 4 5 6; second reversal matches 258.72. Complete and partial
  failed sweeps distinguished at budgets 240 and 61.
- [x] **L2** · Annealing. Added two-temperature predictions, counterfactual
  controls, a step-indexed temperature/probability plot with 239 table rows
  and three possible live checkpoints. The Harbor draw accepts at 80 and
  rejects at 10. Verified strict equality rejection, no draw for nonpositive
  changes, zero temperature, current versus best and recorded rejection.
- [x] **L3** · Genetic algorithms. Added practice-only draws with replacement
  from `figures.py`'s population, inclusive cuts, slot checks, mutation,
  elite carry and live generation costs. Fixed initial Jinja serialization
  failure by sending just the required fields. Compared all 21 valid cut
  intervals with Python `_order_crossover`, including the final slot.
  Checked lexicographic ties, repeats, unsampled elite, duplicate rejection
  and a worsening mutation. Solver counts 12/23/34/35; web 12/23/34/40.
- [x] **L4** · Separate Harbor match on Hill climbing linked from Comparison.
  Default win 307.32 at 3/50 versus 323.44 at 43/50. Checked free-editor
  isolation, rejection, duplicate submission, last preview, undo, retained
  best after discard, tie, concede, reset, new seed, reversal-only play and
  open-strategy detours.
- [x] **G2** · Integrated the four header links, playback modes, fixed
  activities and shared in-memory reporting. README updated. Checked 320px
  reflow, 390 × 844 mobile Chrome and keyboard controls; no physical-device,
  assistive-technology or new learner observations. Nondefault Ridge seed 18
  questions used the live proposal 8 ↔ 6 (draw 0.899234), reversal 11 … 4
  out of 39/105 tested, and 16 children for population 24, budget 40.
  Hint-assisted, revealed and skipped results remained distinct from solves.

### Integrated verification

Python 3.14, macOS, Chrome via Playwright against `http://127.0.0.1:8000`.
`uv run python -m unittest discover -s tests -v`: 26 passed (26 baseline).
`uv run --with playwright python tests/browser_<name>.py` for all seven
scripts: learning 3, hill 3, practice 3, checkpoints 4, weights 2, wave2 6,
match 3 — 24 passed. `git diff --check` clean.

### Stable activity IDs

Use `<lesson>.<task>.v1` with the following lesson and task components.
`static/practice/task.js` exposes `reporter` and a copied `practiceResults()`
snapshot. Evidence stays in memory for this page only.

| Lesson | Task components |
|---|---|
| `foundations` | `diagonals` |
| `hill-climbing` | `start`, `best`, `branch`, `follow`, `stuck`, `escape`, `reflect`, `match`, `replay.first`, `replay.finish` |
| `two-opt` | `uncross`, `transfer`, `replay.best`, `replay.stop` |
| `simulated-annealing` | `draw`, `colder`, `replay.uphill`, `replay.rejection`, `replay.record` |
| `genetic-algorithms` | `parent-a`, `parent-b`, `crossover`, `mutation`, `repeat`, `replay.generation`, `replay.partial` |

Next action: await owner direction. No Wave 3 implementation or deployment.

## Wave 3 · 2026-12-22

Owner authorized **E1, E2 and E3 only**. Clean feature branch at `0ae65fe`,
26 baseline unit tests passing. Same verified local snapshot method and
directory as Wave 2, beginning with `pre-E1.zip`. Stop before E4.

### E1–E3 inline review

- **E1** (`E1.zip`): `/api/custom-run`, shared solver dispatch and optional
  initial routes. Verified sampling before substitution, equality of seeded
  traces, GA slot zero, 4/10/11/16-stop boundaries, invalid data, null
  benchmarks and safe validation messages.
- **E2** (`E2.zip`): `/builder`, six templates and seeded random layouts,
  synchronized map and table, browser library and versioned JSON. Keyboard
  round trip reproduced four results. Checked invalid imports, duplicate
  points, minimum size, 11-stop results and failed requests.
- **E3** (`E3.zip`): `/api/experiments`, Comparison and builder sweeps,
  paired curves, cost tables and five-seed trap transfer. Cooling factors
  0.80/0.90/0.95/0.98/0.99/0.995 at T=80, budget 240, seeds 17–46:
  Ridge medians 400.51/399.81/398.01/402.01/437.48/477.22, zero exact hits;
  Harbor hits 16/16/16/18/20/11. Local HTTP measurement on port 8017:
  0.173 s and 247,228 bytes for Ridge; 1.300 s and 257,508 bytes at the
  360,000-evaluation cap (budget 2000). Single observations, not guarantees.

Integrated checkout: 33 Python tests and 30 Chrome tests across all ten
`tests/browser_*.py` scripts passed; checked 320px page widths and
`git diff --check`. Local app on port 8000. Stop for owner review before E4.
