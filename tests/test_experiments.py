import unittest
from statistics import median

from pydantic import ValidationError

from meta_heuristics.experiments import Experiment, Replay, replay, sweep
from meta_heuristics.solvers import PROBLEMS, anneal, hill_climb


class Experiments(unittest.TestCase):
    base = dict(problem="ridge", algorithm="simulated-annealing")
    batch = dict(base=base, variable="cooling", values=[.8, .9, .95, .98, .99, .995], runs=30)

    def test_reference(self):
        for key in ("ridge", "harbor"):
            result = sweep(Experiment(**(self.batch | {"base": self.base | {"problem": key}})))
            scores = [[r["best_distance"] for r in v["runs"]] for v in result["variants"]]
            hits = [sum(abs(d - result["problem"].optimum) < 1e-6 for d in row) for row in scores]
            if key == "ridge":
                self.assertEqual(hits, [0]*6)
                self.assertEqual([round(median(row), 2) for row in scores],
                                 [400.51, 399.81, 398.01, 402.01, 437.48, 477.22])
            else:
                self.assertEqual(hits, [16, 16, 16, 18, 20, 11])

    def test_target(self):
        for target in (1, 500):
            result = sweep(Experiment(**self.batch, target=target))
            run = result["variants"][0]["runs"][0]
            trace = anneal(PROBLEMS["ridge"].points, cooling=.8)
            self.assertEqual(run["first_target_evaluation"],
                             next((f.evaluations for f in trace if f.best_distance <= target), None))
            self.assertEqual(run["curve"][-1], (240, trace[-1].best_distance))
            self.assertEqual(len(run["curve"]), 50)

    def test_restarts(self):
        batch = Experiment(base=dict(problem="harbor", algorithm="hill-climbing", budget=121),
                           variable="restarts", values=[1, 3], runs=2)
        run = sweep(batch)["variants"][1]["runs"][1]
        ends = [hill_climb(PROBLEMS["harbor"].points, seed=s, budget=b)[-1]
                for s, b in [(18, 41), (20, 40), (22, 40)]]
        self.assertEqual(run["evaluations"], sum(f.evaluations for f in ends))
        self.assertEqual(run["best_distance"], min(f.best_distance for f in ends))
        self.assertEqual([s["budget"] for s in run["starts"]], [41, 40, 40])
        frames = replay(Replay(**batch.model_dump(), trial_index=1))[1]["trace"]
        self.assertEqual(frames[-1].evaluations, run["evaluations"])
        self.assertEqual(frames[-1].best_distance, run["best_distance"])
        self.assertTrue(all(b.evaluations > a.evaluations and b.best_distance <= a.best_distance
                            for a, b in zip(frames, frames[1:])))

    def test_invalid(self):
        for change in [dict(values=[.8,.8]), dict(values=[.9,1]), dict(variable="mutation"),
                       dict(runs=31), dict(target=0), dict(base=self.base | {"seed":2**32-2}),
                       dict(variable="restarts", values=[1,5], base=dict(
                           algorithm="hill-climbing", problem="ridge", seed=2**32-100))]:
            with self.assertRaises(ValidationError):
                Experiment(**(self.batch | change))
