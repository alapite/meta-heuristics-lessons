from itertools import permutations
from math import dist
import unittest

from meta_heuristics import solvers


class SolverTests(unittest.TestCase):
    def test_distance_includes_return_edge(self):
        self.assertEqual(solvers.route_distance(((0, 0), (3, 0), (3, 4)), (0, 1, 2)), 12)

    def test_benchmark_matches_exhaustive_search(self):
        problem = solvers.PROBLEMS["harbor"]
        points = problem.points
        optimum = min(
            sum(dist(points[a], points[b]) for a, b in zip((0, *tail), (*tail, 0)))
            for tail in permutations(range(1, len(points)))
        )
        self.assertAlmostEqual(problem.optimum, optimum)

    def test_seeded_traces_are_valid_and_bounded(self):
        for solve in (solvers.hill_climb, solvers.anneal, solvers.genetic_search):
            with self.subTest(solver=solve.__name__):
                points = solvers.PROBLEMS["harbor"].points
                trace = solve(points, seed=17, budget=201)
                self.assertEqual(trace, solve(points, seed=17, budget=201))
                self.assertLessEqual(trace[-1].evaluations, 201)
                self.assertGreater(len(trace), 1)
                for frame in trace:
                    self.assertEqual(sorted(frame.route), list(range(len(points))))
                    self.assertAlmostEqual(frame.distance, solvers.route_distance(points, frame.route))
                    self.assertAlmostEqual(
                        frame.best_distance, solvers.route_distance(points, frame.best_route)
                    )
                    self.assertLessEqual(frame.best_distance, frame.distance)
                for before, after in zip(trace, trace[1:]):
                    self.assertLess(before.evaluations, after.evaluations)
                    self.assertLessEqual(after.best_distance, before.best_distance)

    def test_annealing_can_accept_a_longer_route_and_then_improve(self):
        points = solvers.PROBLEMS["harbor"].points
        trace = solvers.anneal(points, seed=17, budget=240, temperature=80, cooling=0.98)
        self.assertTrue(
            any(frame.event == "uphill" and trace[-1].best_distance < frame.best_distance
                for frame in trace)
        )

    def test_genetic_search_accounts_for_partial_generation(self):
        points = solvers.PROBLEMS["harbor"].points
        trace = solvers.genetic_search(points, seed=17, budget=35, population=12)
        self.assertEqual([frame.evaluations for frame in trace], [12, 23, 34, 35])
