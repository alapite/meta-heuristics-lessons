# Review: Interactive tutorials execution plan

**Reviewed:** `docs/interactive-tutorials-execution-plan.md`, against revision `4461721`, on 22 December 2026.

**Verdict:** the plan is sound and close to ready for handoff. Please resolve findings 1–4 before P0 starts, and authorize only P0 through G1 for now. Findings 5–9 can wait until their cards are scheduled.

**What was checked:** the plan was read against the solvers, web routes, templates, lab scripts and tests, and its numerical claims were run. Every value in the P0 table is correct, as are the L1–L4 reference figures that were run. All 23 unit tests pass. The browser suite was not run.

## Resolve before starting

### 1. P3: many runs end without a stop event

P3 step 1 asks a question at the "first stop event". `_descend` can spend its last evaluation on a sweep that finds an improvement. The trace then ends on `improved`, with no `plateau` or `budget` frame.

| Hill climbing, seeds 0–199 | Runs ending on `improved` |
|---|---|
| Harbor, budget 40 | 182 of 200 |
| Harbor, budget 240 | 0 of 200 |
| Ridge, budget 240 (the default) | 195 of 200 |
| Ridge, budget 500 | 200 of 200 |

The plan's budget-40 example, Harbor seed 17, is an exception that does end on `budget`. Tests built on it would miss the problem.

**Suggested change:** define a question for a run whose budget ended on an improvement: is this tour a local optimum, or is that unknown? Add Harbor seed 18 at budget 40 to P3's pass criteria. Its final frame is `improved`, with 18 of 21 swaps scored.

### 2. Routing contract: the preview can report false improvements

The contract says to use unrounded values for decisions. Python's `route_distance` uses `fsum`, but a plain JavaScript sum depends on the order of the edges.

Reversing every non-depot stop gives the same tour backwards, so its true change is zero. Across all 5,040 Harbor tours, a plain JavaScript sum gave a negative change for 1,011 of them. The stuck route in P0 gives exactly zero, so testing the equal-cost reversal on that route alone would not expose this.

**Suggested change:** count a move as improving only when `delta < -1e-9`, the tolerance the lab's neighborhood grid already uses. Preferably, calculate the change from the removed and added edges only. Test the equal-cost reversal on many tours.

### 3. Practice modes: P2's behavior is undefined

Lessons start in Watch, which asks no questions, but P2's panel consists of questions, hints and feedback. The plan does not say what the panel does in Watch, or whether opening it changes the mode. "Guide me" would also sit alongside the existing "Guided replay" checkbox, which does something different.

**Suggested change:** apply the three modes to lab playback only, and give the practice panel its own hint and reveal behavior. Rename either "Guide me" or "Guided replay".

### 4. Execution prompt: no rollback point

The prompt covers all 16 work items but gives no permission to commit or change branches. Changes from three waves would accumulate in one working tree. The plan file was also untracked when reviewed, so a fresh worktree would not contain it.

**Suggested change:** commit the plan first. Then authorize a feature branch, with a commit for each passing card or at least each gate.

## Resolve before the later waves

### 5. P2 and L4: the smaller first improvement ends better

From the Harbor seed 17 start, the algorithm takes `3 ↔ 7` and stops at 323.44. Taking the smaller improvement, `7 ↔ 1`, and then `1 ↔ 2` reaches a different swap-only local optimum at **307.32**.

A learner can therefore beat the algorithm in L4 under the same rules. It also shows that the best immediate step need not lead to the best result, which the plan does not currently mention.

**Suggested change:** let learners explore this path after P2 step 2, and add the 307.32 win to L4's pass criteria.

### 6. E1: explicit starting routes need a random-number rule

E1 step 3 protects existing traces when no route is supplied, but does not say what happens to the random draws when one is. Skipping the initial shuffle changes every later draw in annealing, so two starts would differ in more than their route.

**Suggested change:** always perform the initial draws, then substitute the supplied route. For the genetic search, draw the whole population before replacing one slot. Require that passing annealing its own default starting route reproduces the default trace.

### 7. E1: the frontend changes have no owner

E1 step 4 covers displays with an unknown optimum, but its ownership list contains no JavaScript. `drawSeeds` in `charts.js` assumes a numeric optimum, as does `lab.js` if custom runs are ever shown there. `postJSON` also replaces every 422 response with "Check the settings and try again", which would hide the actionable errors E1 asks for.

**Suggested change:** assign `charts.js`, including `postJSON` error details, to E1 or to a small card that E2 and E3 depend on.

### 8. E3: the default experiment shows little on Harbor

Results for the proposed cooling sweep, using seeds 17–46 and budget 240:

| Cooling | Harbor median | Harbor optimum hits | Ridge median |
|---|---|---|---|
| 0.80 | 258.72 | 16 of 30 | 400.51 |
| 0.90 | 258.72 | 16 of 30 | 399.81 |
| 0.95 | 258.72 | 16 of 30 | 398.01 |
| 0.98 | 258.72 | 18 of 30 | 402.01 |
| 0.99 | 258.72 | 20 of 30 | 437.48 |
| 0.995 | 259.98 | 11 of 30 | 477.22 |

Five of the six Harbor medians equal the optimum. Ridge answers "Does slower cooling always help?" much more clearly. No Ridge run reached the optimum, so hit counts are not useful there.

**Suggested change:** default to Ridge and use Harbor as the follow-up. If Harbor stays the default, lead with optimum hits.

### 9. E4: the isolation requirement has no mechanism

E4 forbids network access from learner code, but a web worker can make network requests by default. The application currently sets no Content Security Policy. The fallback to predefined variants is a good one, but the plan leaves the main technical risk to be discovered during implementation.

**Suggested change:** make the predefined variants the default deliverable. Put editable Python behind a short feasibility study covering isolation, runtime size and offline packaging.

## Scope recommendation

Change the prompt's scope from "all waves" to "P0 through G1, then stop for a decision". G1 checks that the pilot works, but not whether it teaches. Watching two or three learners use it would test the approach before work begins on three more lessons, a map builder, a notebook and a Python runtime.

## What to keep

- The P0 reference cases are accurate and come from the real solver.
- The distinction between complete and partial sweeps is correct and prevents a common false claim.
- L3 labels its work as a practice generation, because traces do not record parents or children.
- Accessible equivalents and failure handling are requirements from the first card.

## Reproducing the main solver results

Run this from the repository root with `uv run python`:

```python
from meta_heuristics.solvers import PROBLEMS, _swap, anneal, hill_climb, route_distance

harbor, ridge = PROBLEMS["harbor"].points, PROBLEMS["ridge"].points

# Finding 1
for points, budget in ((harbor, 40), (harbor, 240), (ridge, 240), (ridge, 500)):
    print(sum(hill_climb(points, seed=s, budget=budget)[-1].event == "improved" for s in range(200)))

# Finding 5
route = (0, 5, 4, 3, 7, 2, 1, 6)
for a, b in ((7, 1), (1, 2)):
    route = _swap(route, route.index(a), route.index(b))
    print(route, round(route_distance(harbor, route), 2))

# Finding 8
from statistics import median
for points in (harbor, ridge):
    for cooling in (0.80, 0.90, 0.95, 0.98, 0.99, 0.995):
        results = [anneal(points, seed=s, cooling=cooling)[-1].best_distance for s in range(17, 47)]
        print(cooling, round(median(results), 2))
```
