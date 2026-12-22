"""Seeded searches for short, closed tours through 2-D points."""

from dataclasses import dataclass
from itertools import combinations, islice
from math import dist, exp, fsum, inf, isfinite
from random import Random
from typing import Callable, Sequence

type Point = tuple[float, float]
type Route = tuple[int, ...]
type Edit = Callable[[Route, int, int], Route]


@dataclass(frozen=True)
class Problem:
    name: str
    points: tuple[Point, ...]
    optimum: float | None


@dataclass(frozen=True)
class Frame:
    evaluations: int
    route: Route
    distance: float
    best_route: Route
    best_distance: float
    event: str
    temperature: float | None = None
    population_mean: float | None = None
    # The two stops named by the edit that produced or was proposed for this frame.
    move: tuple[int, int] | None = None
    # Proposed distance minus current distance, for a single proposal.
    delta: float | None = None
    # Every scored edit in a sweep, as (first stop, second stop, change in distance).
    neighborhood: tuple[tuple[int, int, float], ...] | None = None
    draw: float | None = None


def route_distance(points: Sequence[Point], route: Route) -> float:
    """Measure a tour, including the edge from its last stop back to its first."""
    return fsum(dist(points[route[i - 1]], points[stop]) for i, stop in enumerate(route))


def exact_optimum(points: Sequence[Point]) -> float:
    """Return the shortest tour length by dynamic programming over subsets (Held-Karp)."""
    n = len(points)
    if n < 3:
        raise ValueError("Use at least three stops.")
    gap = [[dist(a, b) for b in points] for a in points]
    # best[(visited, last)] is the shortest path from the depot through `visited`, ending at `last`.
    best = {(1 << stop, stop): gap[0][stop] for stop in range(1, n)}
    for _ in range(n - 2):
        extended: dict[tuple[int, int], float] = {}
        for (visited, last), length in best.items():
            for stop in range(1, n):
                if not visited & (1 << stop):
                    key = (visited | (1 << stop), stop)
                    extended[key] = min(extended.get(key, inf), length + gap[last][stop])
        best = extended
    return min(length + gap[last][0] for (_, last), length in best.items())


PROBLEMS = {
    "harbor": Problem(
        "Harbor deliveries",
        ((13, 25), (32, 12), (60, 16), (85, 34), (73, 70), (43, 83), (18, 64), (48, 47)),
        optimum=258.7151712080183,
    ),
    "ridge": Problem(
        "Ridge checkpoints",
        ((12, 19), (17, 37), (26, 20), (34, 29), (20, 58), (31, 67), (24, 83),
         (48, 71), (58, 82), (62, 56), (74, 62), (86, 73), (77, 40), (88, 25),
         (69, 18), (56, 32)),
        optimum=300.5437440867546,
    ),
}


def _validate(points: Sequence[Point], budget: int) -> None:
    if len(points) < 3 or budget < 1:
        raise ValueError("Use at least three stops and at least one evaluation.")


def _swap(route: Route, first: int, second: int) -> Route:
    edited = list(route)
    edited[first], edited[second] = edited[second], edited[first]
    return tuple(edited)


def _reverse(route: Route, first: int, second: int) -> Route:
    return (*route[:first], *reversed(route[first:second + 1]), *route[second + 1:])


def _start(drawn: Route, initial_route: Sequence[int] | None) -> Route:
    """Substitute after sampling so later random draws keep their positions."""
    if initial_route is None:
        return drawn
    route = tuple(initial_route)
    if (len(route) != len(drawn) or route[0] != 0 or any(type(i) is not int for i in route)
            or sorted(route) != list(range(len(drawn)))):
        raise ValueError("Start at depot 0 and visit each stop exactly once.")
    return route


def _descend(points: Sequence[Point], edit: Edit, seed: int, budget: int,
             initial_route: Sequence[int] | None = None) -> list[Frame]:
    """Apply the best improving edit until none improves, holding the first stop fixed."""
    _validate(points, budget)
    rng = Random(seed)
    drawn = (0, *rng.sample(range(1, len(points)), len(points) - 1))
    route = _start(drawn, initial_route)
    distance = route_distance(points, route)
    evaluations = 1
    trace = [Frame(evaluations, route, distance, route, distance, "start")]
    while evaluations < budget:
        next_route, next_distance, move = route, distance, None
        scored = []
        neighbors = combinations(range(1, len(points)), 2)
        for first, second in islice(neighbors, budget - evaluations):
            candidate = edit(route, first, second)
            score = route_distance(points, candidate)
            evaluations += 1
            scored.append((route[first], route[second], score - distance))
            if score < next_distance:
                next_route, next_distance = candidate, score
                move = route[first], route[second]

        if next_distance < distance:
            event = "improved"
        elif evaluations == budget and next(neighbors, None) is not None:
            event = "budget"
        else:
            event = "plateau"
        route, distance = next_route, next_distance
        trace.append(Frame(evaluations, route, distance, route, distance, event,
                           move=move, neighborhood=tuple(scored)))
        if event != "improved":
            break
    return trace


def hill_climb(points: Sequence[Point], *, seed: int = 17, budget: int = 240,
               initial_route: Sequence[int] | None = None) -> list[Frame]:
    """Choose the best improving swap of two stops."""
    return _descend(points, _swap, seed, budget, initial_route)


def two_opt(points: Sequence[Point], *, seed: int = 17, budget: int = 240,
            initial_route: Sequence[int] | None = None) -> list[Frame]:
    """Choose the best improving reversal of a run of consecutive stops."""
    return _descend(points, _reverse, seed, budget, initial_route)


def anneal(
    points: Sequence[Point], *, seed: int = 17, budget: int = 240,
    temperature: float = 80, cooling: float = 0.98,
    initial_route: Sequence[int] | None = None,
) -> list[Frame]:
    """Propose random swaps and accept longer tours with probability exp(-delta / T)."""
    _validate(points, budget)
    if not isfinite(temperature) or temperature <= 0 or not 0 < cooling < 1:
        raise ValueError("Use a positive finite temperature and a cooling factor between 0 and 1.")
    rng = Random(seed)
    positions = range(1, len(points))
    drawn = (0, *rng.sample(positions, len(positions)))
    route = _start(drawn, initial_route)
    distance = route_distance(points, route)
    best_route, best_distance = route, distance
    trace = [Frame(1, route, distance, best_route, best_distance, "start", temperature)]
    for evaluations in range(2, budget + 1):
        first, second = rng.sample(positions, 2)
        move = route[first], route[second]
        candidate = _swap(route, first, second)
        score = route_distance(points, candidate)
        delta = score - distance
        draw = rng.random() if delta > 0 and temperature > 0 else None
        if delta <= 0 or (draw is not None and draw < exp(-delta / temperature)):
            route, distance = candidate, score
            event = "uphill" if delta > 0 else "accepted"
            if distance < best_distance:
                best_route, best_distance = route, distance
                event = "improved"
        else:
            event = "rejected"
        trace.append(Frame(evaluations, route, distance, best_route, best_distance, event,
                           temperature, move=move, delta=delta, draw=draw))
        temperature *= cooling
    return trace


def _order_crossover(left: Route, right: Route, rng: Random) -> Route:
    start, end = sorted(rng.sample(range(1, len(left)), 2))
    segment = left[start:end + 1]
    remaining = tuple(stop for stop in right[1:] if stop not in segment)
    return (0, *remaining[:start - 1], *segment, *remaining[start - 1:])


def genetic_search(
    points: Sequence[Point], *, seed: int = 17, budget: int = 240,
    population: int = 12, mutation: float = 0.25,
    initial_route: Sequence[int] | None = None,
) -> list[Frame]:
    """Evolve tours using tournament selection, order crossover, and swap mutation."""
    _validate(points, budget)
    if population < 2 or budget < population or not 0 <= mutation <= 1:
        raise ValueError("Use at least two individuals, enough evaluations, and a mutation rate in [0, 1].")
    rng = Random(seed)
    positions = range(1, len(points))
    routes = [(0, *rng.sample(positions, len(positions))) for _ in range(population)]
    routes[0] = _start(routes[0], initial_route)
    generation = [(route_distance(points, route), route) for route in routes]

    evaluations = population
    trace = []
    while True:
        elite = min(generation)
        distance, route = elite
        mean = fsum(score for score, _ in generation) / len(generation)
        trace.append(Frame(evaluations, route, distance, route, distance, "generation", population_mean=mean))
        if evaluations == budget:
            return trace

        # Carry the best tour forward with its existing score. Only new children cost evaluations.
        children = [elite]
        for _ in range(min(population - 1, budget - evaluations)):
            _, parent_a = min(rng.choices(generation, k=3))
            _, parent_b = min(rng.choices(generation, k=3))
            child = _order_crossover(parent_a, parent_b, rng)
            if rng.random() < mutation:
                child = _swap(child, *rng.sample(positions, 2))
            children.append((route_distance(points, child), child))
            evaluations += 1
        generation = children
