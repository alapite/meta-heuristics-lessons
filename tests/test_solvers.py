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
        for solve in (solvers.hill_climb, solvers.two_opt, solvers.anneal, solvers.genetic_search):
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

    def test_exact_optimum_matches_exhaustive_search_and_the_stored_benchmarks(self):
        harbor = solvers.PROBLEMS["harbor"]
        self.assertAlmostEqual(solvers.exact_optimum(harbor.points), harbor.optimum)
        ridge = solvers.PROBLEMS["ridge"]
        self.assertAlmostEqual(solvers.exact_optimum(ridge.points), ridge.optimum)

    def test_no_run_beats_the_exact_optimum(self):
        for key, problem in solvers.PROBLEMS.items():
            for solve in (solvers.hill_climb, solvers.two_opt, solvers.anneal, solvers.genetic_search):
                with self.subTest(problem=key, solver=solve.__name__):
                    best = solve(problem.points, seed=3, budget=400)[-1].best_distance
                    self.assertGreaterEqual(best, problem.optimum - 1e-9)

    def test_sweeps_record_every_neighbor_and_the_move_taken(self):
        points = solvers.PROBLEMS["harbor"].points
        for solve, edit in ((solvers.hill_climb, solvers._swap), (solvers.two_opt, solvers._reverse)):
            with self.subTest(solver=solve.__name__):
                trace = solve(points, seed=17, budget=240)
                self.assertIsNone(trace[0].neighborhood)
                for before, after in zip(trace, trace[1:]):
                    self.assertEqual(len(after.neighborhood), 21)
                    position = {stop: i for i, stop in enumerate(before.route)}
                    for a, b, delta in after.neighborhood:
                        candidate = edit(before.route, position[a], position[b])
                        self.assertAlmostEqual(
                            delta, solvers.route_distance(points, candidate) - before.distance
                        )
                    if after.event == "improved":
                        a, b = after.move
                        self.assertEqual(after.route, edit(before.route, position[a], position[b]))
                    else:
                        self.assertTrue(all(delta >= -1e-9 for *_, delta in after.neighborhood))

    def test_two_opt_reaches_the_harbor_optimum_from_the_worked_example(self):
        points = solvers.PROBLEMS["harbor"].points
        trace = solvers.two_opt(points, seed=17, budget=240)
        self.assertEqual([frame.evaluations for frame in trace], [1, 22, 43, 64])
        self.assertEqual(trace[1].route, (0, 1, 2, 7, 3, 4, 5, 6))
        self.assertAlmostEqual(trace[-1].best_distance, solvers.PROBLEMS["harbor"].optimum)
        self.assertEqual(trace[-1].event, "plateau")

    def test_reverse_changes_only_the_run_between_two_positions(self):
        self.assertEqual(solvers._reverse((0, 5, 4, 3, 7, 2, 1, 6), 2, 5), (0, 5, 2, 7, 3, 4, 1, 6))

    def test_annealing_frames_record_the_proposal(self):
        points = solvers.PROBLEMS["harbor"].points
        trace = solvers.anneal(points, seed=17, budget=240)
        self.assertEqual(trace[1].move, (5, 6))
        self.assertAlmostEqual(trace[1].delta, trace[1].distance - trace[0].distance)
        for before, after in zip(trace, trace[1:]):
            if after.event == "rejected":
                self.assertEqual(after.route, before.route)
                self.assertGreater(after.delta, 0)
