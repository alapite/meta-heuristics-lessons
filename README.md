# Field Guide to Metaheuristics

Learn hill climbing, simulated annealing, genetic algorithms, and 2-opt by
tackling the same route optimization problem. Each lesson has illustrated theory,
a worked example you can open in the lab, pseudocode, the Python implementation,
a replayable lab, and an exercise. A closing comparison page runs every search
over many seeds and sets out the trade-offs.

## Run the field guide

With [uv](https://docs.astral.sh/uv/) installed, run:

```sh
uv run meta-heuristics
```

Open <http://127.0.0.1:8000>. Use the color scheme menu in the header to choose
**Frost** (cool light, default), **Ink** (high contrast), **Midnight** (dark
slate) or **Parchment** (warm). The browser remembers your choice when local
storage is available.

New to optimization? Try **00. Foundations**
to rearrange a small tour and search the glossary. Then open **Hill climbing**. Each worked-example
step has a **Show this in the lab** button that loads the matching frame. In the
lab:

- The tour map rings the stops in each move, draws new edges heavier, and dashes
  the edges that were removed.
- **Edge weights** shows distances on the tour, including the return to the
  depot. Choose **All edges** (Harbor default), **Changed edges only** (Ridge
  default) or **Off**. Practice previews total the removed and added edges
  before rounding. Static illustrations offer **On** and **Off**. Expand
  **Edge distances** for a text list.
- The chart plots the best distance against evaluations, plus the current
  distance (annealing) or population mean (genetic algorithms), with the exact
  optimum as a dashed line. Hover to inspect a frame; click to jump to it.
- Annealing adds a temperature strip; every search except the genetic algorithm
  adds an event strip.
- Hill climbing and 2-opt show a neighborhood grid: the change in length for
  every neighbor in the sweep that produced the frame.
- The pseudocode line behind each frame is highlighted as you step.
- **Compare all four** overlays every search and shows each one's final tour.
  **Run 30 seeds** plots the best distance of 30 runs per search.
- Focus the lab section to use ← and → to step, space to play or pause,
  and Home or End to jump. Enable **Guided replay** for a decision walkthrough.
- Expand the tables below playback for distances, scored moves and a filterable
  event history. Seed comparisons include individual scores below the summary.
- Use **Test prediction** at the end of each lesson to run a separate Harbor
  experiment with feedback, without changing the lab settings.

Both maps have an exact optimum, computed with Held–Karp dynamic programming
(`exact_optimum` in `solvers.py`).

### Build a map and run experiments

Open [Map builder](http://127.0.0.1:8000/builder). Start from a template,
generate a seeded layout or clear the canvas. Add, drag and Shift-click to
delete stops, or edit the coordinate table using the keyboard. Use 4–16
distinct points with coordinates from 5 to 95. The depot is always stop 0.
Reorder rows for a fixed start; in genetic search this replaces the first
sampled individual, which may not be the best in the population.

**Compare all four** plays the searches together on the same evaluation
timeline. Pause, step, scrub or replay; switch from **Current** to **Best
so far** to see the shortest route found. During a sweep, the current view
previews tested edits while **Now** reports the committed distance. Choose
**Show results** to skip ahead. Playback starts paused with reduced motion.
Custom maps with
up to ten stops have an exact benchmark; larger ones show the best observed
distance. Try **Design a trap**, then check the next five seeds at two budgets.
Save maps in this browser or export version 1 JSON (64 KiB import limit).
If storage fails, export before leaving. The server processes maps without
saving them.

In [Controlled experiments](http://127.0.0.1:8000/comparison#experiments),
run the Ridge sweep and repeat on Harbor. If you like, enter a prediction
before running to see it alongside the results. Watch one paired seed across settings before comparing medians and
exact hits for the whole batch. Change **Watch paired seed** to replay
another trial. Select a seed to compare curves;
expand the table for sampled coordinates and costs. The builder offers
the same experiments using your map and settings.

`POST /api/custom-run` accepts `{map: {name, points}, settings, initial_route?}`.
Use the exported map without `version`. `POST /api/experiments` accepts
`{base, variable, values, runs, target?}` where `base` is a custom request
or preset `/api/run` settings. Supply 2–6 distinct values and 1–30 trials.
The target uses the first reported frame at or below that distance, before
sampling to at most 50 curve points. Hill-climbing `restarts` means total
starts (1–5) with seeded shuffles. Each gets an equal budget share, remainder
first; unused evaluations expire. Start `k` uses trial seed + `k × runs`,
counting from zero.

### Interactive tutorials

Each lesson has a **Start interactive tutorial** link near its title. These
activities use fixed Harbor examples (seed 17), independently of the current
lab run. Use the labeled controls with keyboard or touch. **Hint** makes that
attempt assisted; **Reveal** and **Skip** do not count as independent solves.
**Retry** starts a fresh attempt. **Close** or Escape returns focus to the
entry point and leaves the lab paused.

Open [Hill climbing](http://127.0.0.1:8000/lessons/hill-climbing) and choose
**Start interactive tutorial** at the top of the lesson or **Try a move**
under **What counts as a neighbor?** Use the two stop menus
or tap the map, then **Try** to inspect the changes and **Apply** to keep them.
Explore the other path before returning to the algorithm. **Free exploration**
lets you edit without a target. Both use fixed Harbor data, seed 17, outside
the lab budget.

- [Foundations](http://127.0.0.1:8000/foundations): **Predict a swap** on
  the square. Undo a move or reset to the crossing route.
- [Simulated annealing](http://127.0.0.1:8000/lessons/simulated-annealing):
  predict acceptance and changes to current and best. In Figures B and C,
  vary the draw, temperature, distance change and cooling factor. Step 0 is
  the first proposal; scoring the starting tour costs a separate evaluation.
- [Genetic algorithms](http://127.0.0.1:8000/lessons/genetic-algorithms):
  select tournament winners, build a child, mutate it and keep the elite.
  The practice draws are separate from the recorded generation summaries.
- [2-opt](http://127.0.0.1:8000/lessons/two-opt): cut two nonadjacent edges
  or select segment endpoints. Compare swapping and reversing the same pair.

In all four labs, **Watch** plays normally. **Predict with hints** and
**Challenge me** pause before selected decisions on the current run. Guided
replay explains the displayed frame separately. **Restart replay** resets
the questions. Practice results last only for the page session.

### Play against a search

Open the [Harbor match](http://127.0.0.1:8000/lessons/hill-climbing#match)
from Hill climbing or Comparison. Start with the opponent’s seeded tour.
In **Same allowed moves**, apply only improving swaps against hill climbing
or improving reversals against 2-opt. **Open strategy** also allows detours
and either edit. Each side pays one evaluation for its initial tour. Every
scored preview costs one more, including discarded or repeated moves. Apply
and undo cost nothing; undo never refunds evaluations. The lowest distance
scored wins, even if the route was never applied. Finish to see both results.
Collapse the match to resume lab playback.

## Use the solvers from Python

Start a REPL with `uv run python`:

```python
from meta_heuristics.solvers import PROBLEMS, anneal

problem = PROBLEMS["harbor"]
trace = anneal(problem.points, seed=17, budget=240, temperature=80, cooling=0.98)
print(trace[-1].best_route)
print(f"{trace[-1].best_distance:.2f}")  # 259.98
```

`hill_climb`, `two_opt`, and `genetic_search` use the same point format and
return the same kind of trace. `exact_optimum(points)` returns the shortest tour
length for small maps. Each route is a tuple of stop indices, with stop `0` as the depot;
the final edge back to the depot is included in the distance.

## Host the guide

Build and try the web service locally with Docker:

```sh
docker build -t field-guide .
docker run --rm -p 127.0.0.1:8000:8000 field-guide
```

For a class, deploy the root `Dockerfile` as a web service on a container host.
Use the host's `PORT` environment variable (default `8000`) and `/` for the
health check. Route both pages and `/api/` to the same service. Share its HTTPS
address with learners; they only need a browser with JavaScript enabled.

## Tests

```sh
uv run python -m unittest discover -s tests -v
```

With the server running and Google Chrome installed, check the interactive
flows (optionally append a different server URL):

```sh
for script in tests/browser_*.py; do
  uv run --with playwright python "$script" || exit 1
done
```
