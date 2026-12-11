"""Serve the field guide and run its Python solvers on preset maps."""

from inspect import getsource
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, ConfigDict, Field

from .figures import build as figure_data
from .highlight import highlight_python
from .lessons import BY_SLUG, LESSONS
from .solvers import PROBLEMS, route_distance

ROOT = Path(__file__).parent
app = FastAPI(title="Field Guide to Metaheuristics")
app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")
templates = Jinja2Templates(directory=ROOT / "templates")
ALGORITHMS = {lesson.slug: {"name": lesson.title, "color": lesson.color} for lesson in LESSONS}
# Sent to the page as a list: Jinja's tojson sorts object keys, which would lose the lesson order.
ALGORITHM_LIST = [{"slug": slug, **details} for slug, details in ALGORITHMS.items()]


class RunSettings(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    algorithm: Literal["hill-climbing", "simulated-annealing", "genetic-algorithms", "two-opt"]
    problem: Literal["harbor", "ridge"]
    seed: int = Field(default=17, ge=0, le=2**32 - 1)
    budget: int = Field(default=240, ge=40, le=2000)
    temperature: float = Field(default=80, ge=0.1, le=500)
    cooling: float = Field(default=0.98, ge=0.5, le=0.999)
    population: int = Field(default=12, ge=2, le=40)
    mutation: float = Field(default=0.25, ge=0, le=1)


class SeedSettings(RunSettings):
    runs: int = Field(default=30, ge=1, le=60)


def _solve(settings: RunSettings):
    options = {}
    if settings.algorithm == "simulated-annealing":
        options = {"temperature": settings.temperature, "cooling": settings.cooling}
    elif settings.algorithm == "genetic-algorithms":
        options = {"population": settings.population, "mutation": settings.mutation}
    return BY_SLUG[settings.algorithm].solve(
        PROBLEMS[settings.problem].points, seed=settings.seed, budget=settings.budget, **options
    )


def _page(request: Request, name: str, **context):
    return templates.TemplateResponse(request, name, {
        "lessons": LESSONS, "algorithms": ALGORITHM_LIST, "problems": PROBLEMS, **context,
    })


@app.get("/")
def home(request: Request):
    return _page(request, "home.html")


@app.get("/foundations")
def foundations(request: Request):
    return _page(request, "foundations.html", page="foundations")


@app.get("/lessons/{slug}")
def lesson_page(request: Request, slug: str):
    lesson = BY_SLUG.get(slug)
    if lesson is None:
        raise HTTPException(404, "Lesson not found")
    next_index = LESSONS.index(lesson) + 1
    following = LESSONS[next_index] if next_index < len(LESSONS) else None
    source = "\n\n".join(getsource(fn) for fn in (route_distance, *lesson.support_code, lesson.solve))
    return _page(request, "lesson.html", lesson=lesson, following=following,
                 source=highlight_python(source), fig=figure_data())


@app.get("/comparison")
def comparison_page(request: Request):
    return _page(request, "comparison.html", page="comparison")


@app.post("/api/run")
def run(settings: RunSettings):
    return {"problem": PROBLEMS[settings.problem], "trace": _solve(settings)}


@app.post("/api/seeds")
def seeds(settings: SeedSettings):
    """Run every algorithm over consecutive seeds and report each run's best distance.

    The named algorithm uses the submitted settings; the others use their defaults.
    """
    if settings.seed + settings.runs - 1 > 2**32 - 1:
        raise HTTPException(422, "The last seed in the range is too large.")
    seeds = list(range(settings.seed, settings.seed + settings.runs))
    shared = {"problem": settings.problem, "budget": settings.budget}
    results = {}
    for slug in ALGORITHMS:
        base = settings.model_dump(exclude={"runs"}) if slug == settings.algorithm else shared
        results[slug] = [
            _solve(RunSettings(**(base | {"algorithm": slug, "seed": seed})))[-1].best_distance
            for seed in seeds
        ]
    return {"problem": PROBLEMS[settings.problem], "seeds": seeds, "results": results}
