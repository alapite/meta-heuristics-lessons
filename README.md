# Field Guide to Metaheuristics

Learn hill climbing, simulated annealing, and genetic algorithms by tackling the
same route optimization problem. Each lesson has a worked example, pseudocode,
the Python implementation, a replayable lab, and an exercise.

## Run the field guide

With [uv](https://docs.astral.sh/uv/) installed, run:

```sh
uv run meta-heuristics
```

Open <http://127.0.0.1:8000>. Start with **Hill climbing**, use the arrow buttons
to step through the example, then try a different seed. **Compare all three**
plots each algorithm against the number of tours it scored. The chart records
the score after each neighbor sweep, proposal, or generation, depending on the
algorithm. Harbor deliveries has an exact benchmark; Ridge checkpoints is a
larger practice map.

## Use the solvers from Python

Start a REPL with `uv run python`:

```python
from meta_heuristics.solvers import PROBLEMS, anneal

problem = PROBLEMS["harbor"]
trace = anneal(problem.points, seed=17, budget=240, temperature=80, cooling=0.98)
print(trace[-1].best_route)
print(f"{trace[-1].best_distance:.2f}")  # 259.98
```

`hill_climb` and `genetic_search` use the same point format and return the same
kind of trace. Each route is a tuple of stop indices, with stop `0` as the depot;
the final edge back to the depot is included in the distance.

## Tests

```sh
uv run python -m unittest discover -s tests -v
```
