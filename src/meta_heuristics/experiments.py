"""Paired sweeps. Keep only reported best-so-far samples, not full traces."""

from dataclasses import replace
from typing import Literal, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .problems import CustomRun, RunSettings, SearchSettings, solve
from .solvers import PROBLEMS, hill_climb

VARIABLES = {
    "hill-climbing": ("restarts",),
    "two-opt": (),
    "simulated-annealing": ("temperature", "cooling"),
    "genetic-algorithms": ("population", "mutation"),
}


class Experiment(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, allow_inf_nan=False)
    base: CustomRun | RunSettings
    variable: Literal["temperature", "cooling", "mutation", "population", "budget", "restarts"]
    values: list[int | float] = Field(min_length=2, max_length=6)
    runs: int = Field(ge=1, le=30)
    target: float | None = Field(default=None, gt=0)

    @property
    def settings(self):
        return self.base.settings if isinstance(self.base, CustomRun) else self.base

    def variant(self, value):
        fields = self.settings.model_dump(exclude={"problem"})
        if self.variable != "restarts":
            fields[self.variable] = value
        return SearchSettings.model_validate(fields, strict=True)

    @model_validator(mode="after")
    def bounds(self) -> Self:
        if self.variable != "budget" and self.variable not in VARIABLES[self.settings.algorithm]:
            raise ValueError("Choose a variable supported by this search.")
        if len(set(self.values)) != len(self.values):
            raise ValueError("Use distinct values.")
        starts = 1
        if self.variable == "restarts":
            if getattr(self.base, "initial_route", None):
                raise ValueError("Use a seeded shuffle for restart comparisons.")
            if any(type(n) is not int or not 1 <= n <= 5 for n in self.values):
                raise ValueError("Choose 1–5 total starts.")
            starts = max(self.values)
        if self.settings.seed + starts * self.runs > 2**32:
            raise ValueError("Choose a smaller first seed to fit all trials.")
        if sum(self.variant(v).budget for v in self.values) * self.runs > 360_000:
            raise ValueError("Reduce the batch to 360,000 evaluations.")
        return self


def trial(problem, settings, route, starts, stride, target, playback=None):
    share, remainder = divmod(settings.budget, starts)
    best, used, hit, best_route = float("inf"), 0, None, None
    history, costs = [], []
    for k in range(starts):
        budget = share + (k < remainder)
        seed = settings.seed + k * stride
        trace = (solve(problem, settings, route) if starts == 1 else
                 hill_climb(problem.points, seed=seed, budget=budget))
        for frame in trace:
            if frame.best_distance < best:
                best, best_route = frame.best_distance, frame.best_route
            step = used + frame.evaluations
            if playback is not None:
                event = frame.event
                if k and event == "start":
                    event = f"Restart · seed {seed}"
                elif event == "improved" and frame.best_distance > best:
                    event = "Local improvement"
                playback.append(replace(frame, evaluations=step, best_distance=best,
                                        best_route=best_route, event=event))
            history.append((step, best))
            if hit is None and target is not None and best <= target:
                hit = step
        used += trace[-1].evaluations
        costs.append(dict(seed=seed, budget=budget, evaluations=trace[-1].evaluations))
    if len(history) > 50:
        history = [history[i * (len(history) - 1) // 49] for i in range(50)]
    return dict(seed=settings.seed, best_distance=best, evaluations=used, curve=history,
                first_target_evaluation=hit, starts=costs, event=trace[-1].event)


class Replay(Experiment):
    trial_index: int = Field(ge=0, lt=30)

    @model_validator(mode="after")
    def check_index(self) -> Self:
        if self.trial_index >= self.runs:
            raise ValueError("Select a seed in the experiment.")
        return self


def replay(batch: Replay):
    """Reproduce only the selected paired seed, keeping batch responses compact."""
    base = batch.base
    problem = (base.map.problem() if isinstance(base, CustomRun) else PROBLEMS[base.problem])
    tracks = []
    for value in batch.values:
        settings = batch.variant(value)
        settings.seed += batch.trial_index
        frames = []
        trial(problem, settings, getattr(base, "initial_route", None),
              value if batch.variable == "restarts" else 1, batch.runs, None, frames)
        tracks.append(dict(value=value, trace=frames))
    return tracks


def sweep(batch: Experiment):
    base = batch.base
    problem = base.map.problem() if isinstance(base, CustomRun) else PROBLEMS[base.problem]
    variants = []
    for value in batch.values:
        settings = batch.variant(value)
        starts = value if batch.variable == "restarts" else 1
        runs = [trial(problem, settings.model_copy(update={"seed": settings.seed + i}),
                      getattr(base, "initial_route", None), starts, batch.runs, batch.target)
                for i in range(batch.runs)]
        variants.append(dict(value=value, settings=settings, runs=runs))
    return dict(problem=problem, variable=batch.variable, variants=variants, target=batch.target)
