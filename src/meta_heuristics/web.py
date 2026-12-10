"""Serve the field guide and run its Python solvers on preset maps."""

from inspect import getsource
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, ConfigDict, Field

from .lessons import BY_SLUG, LESSONS
from .solvers import PROBLEMS, route_distance

ROOT = Path(__file__).parent
app = FastAPI(title="Field Guide to Metaheuristics")
app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")
templates = Jinja2Templates(directory=ROOT / "templates")


class RunSettings(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    algorithm: Literal["hill-climbing", "simulated-annealing", "genetic-algorithms"]
    problem: Literal["harbor", "ridge"]
    seed: int = Field(default=17, ge=0, le=2**32 - 1)
    budget: int = Field(default=240, ge=40, le=2000)
    temperature: float = Field(default=80, ge=0.1, le=500)
    cooling: float = Field(default=0.98, ge=0.5, le=0.999)
    population: int = Field(default=12, ge=2, le=40)
    mutation: float = Field(default=0.25, ge=0, le=1)


@app.get("/")
def home(request: Request):
    return templates.TemplateResponse(request, "home.html", {"lessons": LESSONS})


@app.get("/lessons/{slug}")
def lesson_page(request: Request, slug: str):
    lesson = BY_SLUG.get(slug)
    if lesson is None:
        raise HTTPException(404, "Lesson not found")
    next_index = LESSONS.index(lesson) + 1
    following = LESSONS[next_index] if next_index < len(LESSONS) else None
    source = "\n\n".join(getsource(fn) for fn in (route_distance, *lesson.support_code, lesson.solve))
    return templates.TemplateResponse(request, "lesson.html", {
        "lesson": lesson, "lessons": LESSONS, "following": following, "source": source,
        "problems": PROBLEMS,
    })


@app.post("/api/run")
def run(settings: RunSettings):
    problem = PROBLEMS[settings.problem]
    options = {}
    if settings.algorithm == "simulated-annealing":
        options = {"temperature": settings.temperature, "cooling": settings.cooling}
    elif settings.algorithm == "genetic-algorithms":
        options = {"population": settings.population, "mutation": settings.mutation}
    trace = BY_SLUG[settings.algorithm].solve(
        problem.points, seed=settings.seed, budget=settings.budget, **options
    )
    return {"problem": problem, "trace": trace}
