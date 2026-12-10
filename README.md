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

Open <http://127.0.0.1:8000>. Start with **Hill climbing**. Each worked-example
step has a **Show this in the lab** button that loads the matching frame. In the
lab:

- The tour map rings the stops in each move, draws new edges heavier, and dashes
  the edges that were removed.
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
- Use ← and → to step, space to play or pause, and Home or End to jump.

Both maps have an exact optimum, computed with Held–Karp dynamic programming
(`exact_optimum` in `solvers.py`).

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

## Tests

```sh
uv run python -m unittest discover -s tests -v
```
