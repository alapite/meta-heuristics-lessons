"""Validated inputs shared by single runs and controlled experiments."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StrictInt, ValidationInfo, field_validator

from . import solvers
from .lessons import BY_SLUG


class SearchSettings(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    algorithm: Literal["hill-climbing", "simulated-annealing", "genetic-algorithms", "two-opt"]
    seed: int = Field(default=17, ge=0, le=2**32 - 1)
    budget: int = Field(default=240, ge=40, le=2000)
    temperature: float = Field(default=80, ge=0.1, le=500)
    cooling: float = Field(default=0.98, ge=0.5, le=0.999)
    population: int = Field(default=12, ge=2, le=40)
    mutation: float = Field(default=0.25, ge=0, le=1)


class RunSettings(SearchSettings):
    problem: Literal["harbor", "ridge"]


class CustomSettings(SearchSettings):
    model_config = ConfigDict(strict=True)


Coordinate = Annotated[float, Field(strict=True, ge=5, le=95, allow_inf_nan=False)]


class MapSpec(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=60)
    points: list[tuple[Coordinate, Coordinate]] = Field(min_length=4, max_length=16)

    @field_validator("points")
    @classmethod
    def distinct(cls, points):
        if len(set(points)) != len(points):
            raise ValueError("Each stop needs a distinct location.")
        return points

    def problem(self) -> solvers.Problem:
        points = tuple(self.points)
        optimum = solvers.exact_optimum(points) if len(points) <= 10 else None
        return solvers.Problem(self.name, points, optimum)


class CustomRun(BaseModel):
    model_config = ConfigDict(extra="forbid")

    map: MapSpec
    settings: CustomSettings
    initial_route: list[StrictInt] | None = Field(default=None, min_length=4, max_length=16)

    @field_validator("initial_route")
    @classmethod
    def permutation(cls, route, info: ValidationInfo):
        if route is not None and (spec := info.data.get("map")):
            if route[0] != 0 or sorted(route) != list(range(len(spec.points))):
                raise ValueError("Start at depot 0 and include every stop exactly once.")
        return route


def solve(problem: solvers.Problem, settings: SearchSettings, initial_route=None):
    options = {}
    if settings.algorithm == "simulated-annealing":
        options = {"temperature": settings.temperature, "cooling": settings.cooling}
    elif settings.algorithm == "genetic-algorithms":
        options = {"population": settings.population, "mutation": settings.mutation}
    return BY_SLUG[settings.algorithm].solve(
        problem.points, seed=settings.seed, budget=settings.budget, initial_route=initial_route, **options
    )
