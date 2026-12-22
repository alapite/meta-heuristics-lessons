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
