"""Serve the field guide and run its Python solvers."""

from inspect import getsource
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import Field

from .figures import build as figure_data
from .experiments import Experiment, Replay, replay, sweep
from .highlight import highlight_python
from .lessons import BY_SLUG, LESSONS
from .problems import CustomRun, RunSettings, solve
from .solvers import PROBLEMS, route_distance

ROOT = Path(__file__).parent
app = FastAPI(title="Field Guide to Metaheuristics")
app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")
templates = Jinja2Templates(directory=ROOT / "templates")
ALGORITHMS = {lesson.slug: {"name": lesson.title, "color": lesson.color} for lesson in LESSONS}
# Sent to the page as a list: Jinja's tojson sorts object keys, which would lose the lesson order.
ALGORITHM_LIST = [{"slug": slug, **details} for slug, details in ALGORITHMS.items()]


class SeedSettings(RunSettings):
    runs: int = Field(default=30, ge=1, le=60)


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    if request.url.path not in {"/api/custom-run", "/api/experiments", "/api/experiments/replay"}:
        return await request_validation_exception_handler(request, exc)
    # Do not reflect raw map data (including non-JSON NaN/Infinity) in errors.
    details = [{"loc": e["loc"], "msg": e["msg"], "type": e["type"]} for e in exc.errors()]
    return JSONResponse({"detail": details}, status_code=422)


@app.post("/api/experiments")
def experiments(request: Experiment):
    return sweep(request)


@app.post("/api/experiments/replay")
def experiment_replay(request: Replay):
    return replay(request)


@app.post("/api/custom-run")
def custom_run(request: CustomRun):
    problem = request.map.problem()
    return {"problem": problem, "trace": solve(problem, request.settings, request.initial_route)}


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


@app.get("/builder")
def builder(request: Request):
    return _page(request, "builder.html", page="builder")


@app.post("/api/run")
def run(settings: RunSettings):
    problem = PROBLEMS[settings.problem]
    return {"problem": problem, "trace": solve(problem, settings)}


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
            solve(PROBLEMS[settings.problem], RunSettings(**(base | {"algorithm": slug, "seed": seed})))[-1].best_distance
            for seed in seeds
        ]
    return {"problem": PROBLEMS[settings.problem], "seeds": seeds, "results": results}
