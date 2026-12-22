"""Data for the lesson figures, computed from the solvers so every number they show is real.

All figures use the Harbor map and seed 17, the same setting as the worked examples.
"""

from dataclasses import dataclass
from functools import cache
from math import exp, fsum
from random import Random

from .solvers import (
    PROBLEMS, Route, _reverse, _swap, anneal, genetic_search, hill_climb, route_distance, two_opt,
)

SEED = 17
POINTS = PROBLEMS["harbor"].points


@dataclass(frozen=True)
class Tour:
    """A tour to draw, with the edges that changed relative to some earlier tour."""
    route: Route
    distance: float
    added: tuple[tuple[int, int], ...] = ()
    removed: tuple[tuple[int, int], ...] = ()
    ring: tuple[int, ...] = ()

    @property
    def polygon(self) -> str:
        return " ".join(f"{POINTS[stop][0]},{POINTS[stop][1]}" for stop in self.route)


def _edges(route: Route) -> set[tuple[int, int]]:
    return {tuple(sorted((route[i - 1], stop))) for i, stop in enumerate(route)}


def tour(route: Route, before: Route | None = None, ring: tuple[int, ...] = ()) -> Tour:
    if before is None:
        return Tour(route, route_distance(POINTS, route), ring=ring)
    now, then = _edges(route), _edges(before)
    return Tour(route, route_distance(POINTS, route), tuple(sorted(now - then)),
                tuple(sorted(then - now)), ring)


def _edit_stops(edit, route: Route, a: int, b: int) -> Route:
    """Apply an edit named by the stops at its two positions, as the lab names moves."""
    first, second = sorted((route.index(a), route.index(b)))
    return edit(route, first, second)


def _polyline(xs, ys, x_range, y_range, box) -> str:
    (x0, x1), (y0, y1) = x_range, y_range
    left, top, right, bottom = box
    return " ".join(
        f"{left + (right - left) * (x - x0) / (x1 - x0):.1f},{bottom - (bottom - top) * (y - y0) / (y1 - y0):.1f}"
        for x, y in zip(xs, ys)
    )


@cache
def build() -> dict:
    climb = hill_climb(POINTS, seed=SEED)
    start, stuck = climb[0].route, climb[-1].route
    optimum_route = two_opt(POINTS, seed=SEED)[-1].route
    data = {"points": POINTS, "start": tour(start)}

    # Hill climbing: two of the orderings, one neighbor, and the whole first sweep.
    data["orderings"] = (tour(start), tour(optimum_route))
    swapped = _edit_stops(_swap, start, 4, 2)
    data["neighbor"] = (tour(start, ring=(4, 2)), tour(swapped, start, ring=(4, 2)))
    sweep = climb[1].neighborhood
    data["sweep"] = {
        "deltas": sorted(sweep, key=lambda cell: cell[2]),
        "low": min(delta for *_, delta in sweep),
        "high": max(delta for *_, delta in sweep),
        "taken": climb[1].move,
        "shorter": sum(delta < 0 for *_, delta in sweep),
    }

    # Annealing: a worse tour that opens the way to a much better one.
    uphill = _edit_stops(_swap, stuck, 5, 1)
    downhill = _edit_stops(_swap, uphill, 4, 2)
    data["uphill_path"] = (
        tour(stuck), tour(uphill, stuck, ring=(5, 1)), tour(downhill, uphill, ring=(4, 2)),
    )

    # Annealing: how fast the chance of accepting the same uphill step falls for each cooling factor.
    step, start_t, budget = 20, 80, 240
    box = (52, 14, 470, 176)
    data["cooling"] = {
        "step": step, "start": start_t, "box": box,
        "curves": [
            {
                "factor": factor,
                "points": _polyline(
                    range(budget), [exp(-step / (start_t * factor ** k)) for k in range(budget)],
                    (0, budget), (0, 1), box,
                ),
                "end": exp(-step / (start_t * factor ** (budget - 1))),
                "half": next((k for k in range(budget) if exp(-step / (start_t * factor ** k)) < 0.5), None),
            }
            for factor in (0.95, 0.98, 0.995)
        ],
    }

    # Annealing: the current and best distance through the worked-example run.
    trace = anneal(POINTS, seed=SEED)
    high = max(frame.distance for frame in trace)
    low = min(frame.best_distance for frame in trace)
    box = (52, 14, 470, 176)
    evaluations = [frame.evaluations for frame in trace]
    data["current_best"] = {
        "box": box, "low": low, "high": high, "budget": evaluations[-1],
        "current": _polyline(evaluations, [f.distance for f in trace], (0, evaluations[-1]), (low, high), box),
        # Draw best as steps: hold each value until the next evaluation.
        "best": _polyline(
            [e for e in evaluations for _ in (0, 1)][1:] + [evaluations[-1]],
            [f.best_distance for f in trace for _ in (0, 1)],
            (0, evaluations[-1]), (low, high), box,
        ),
        "final_current": trace[-1].distance, "final_best": trace[-1].best_distance,
        "peak": high,
    }

    # Genetic algorithm: the starting population, rebuilt exactly as genetic_search builds it.
    rng = Random(SEED)
    positions = range(1, len(POINTS))
    population = [tour((0, *rng.sample(positions, len(positions)))) for _ in range(12)]
    data["population"] = {
        "tours": population,
        # Separate teaching draws, not reconstructed parent history.
        "draws": [rng.choices(range(len(population)), k=3) for _ in range(6)],
        "best": min(t.distance for t in population),
        "mean": fsum(t.distance for t in population) / len(population),
    }

    # Genetic algorithm: how one budget of 240 evaluations divides into generations.
    data["budget_split"] = [
        {
            "size": size,
            "boundaries": [frame.evaluations for frame in genetic_search(POINTS, seed=SEED, population=size)],
        }
        for size in (6, 12, 24)
    ]

    # 2-opt: the best swap and the best reversal from the same starting tour.
    best_reversal = two_opt(POINTS, seed=SEED)[1]
    data["swap_vs_reverse"] = (
        tour(climb[1].route, start, ring=climb[1].move),
        tour(best_reversal.route, start, ring=best_reversal.move),
    )
    # 2-opt: reversing 4 … 2, the example in the text, against swapping the same two stops.
    reversed_route = _edit_stops(_reverse, start, 4, 2)
    data["reversal"] = tour(reversed_route, start, ring=(4, 2))
    data["edges_changed"] = (tour(swapped, start, ring=(4, 2)), tour(reversed_route, start, ring=(4, 2)))
    return data
