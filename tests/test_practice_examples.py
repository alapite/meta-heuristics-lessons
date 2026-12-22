import unittest
from itertools import combinations
from math import exp

from meta_heuristics import solvers as s


points = s.PROBLEMS["harbor"].points


def improvements(route, edit):
    original = s.route_distance(points, route)
    for i, j in combinations(range(1, len(route)), 2):
        candidate = edit(route, i, j)
        saving = original - s.route_distance(points, candidate)
        if saving > 1e-9:
            yield (route[i], route[j]), round(saving, 2), candidate


class PracticeExamples(unittest.TestCase):
    def test_paths(self):
        start, win, end = s.hill_climb(points)
        self.assertEqual([f.evaluations for f in (start, win, end)], [1, 22, 43])
        self.assertEqual(start.route, (0, 5, 4, 3, 7, 2, 1, 6))
        self.assertEqual(round(start.distance, 2), 329.86)
        self.assertEqual([len(f.neighborhood) for f in (win, end)], [21, 21])
        self.assertEqual([(a, b, round(-d, 2)) for a, b, d in win.neighborhood if d < 0],
                         [(3, 7, 6.41), (7, 1, 1.20)])
        self.assertEqual(win.move, (3, 7))
        self.assertEqual(win.route, end.route)
        self.assertEqual(end.route, (0, 5, 4, 7, 3, 2, 1, 6))
        self.assertEqual((end.event, round(end.distance, 2)), ("plateau", 323.44))
        other = s._swap(start.route, start.route.index(7), start.route.index(1))
        branch = s._swap(other, other.index(1), other.index(2))
        self.assertEqual(branch, (0, 5, 4, 3, 2, 1, 7, 6))
        self.assertEqual([round(s.route_distance(points, r), 2) for r in (other, branch)],
                         [328.65, 307.32])
        for route in (branch, end.route):
            self.assertEqual(list(improvements(route, s._swap)), [])
        [(pair, saved, escape)] = improvements(end.route, s._reverse)
        self.assertEqual((pair, saved, escape), ((5, 1), 64.73, (0, 1, 2, 3, 7, 4, 5, 6)))
        self.assertAlmostEqual(s.route_distance(points, escape), s.exact_optimum(points))

    def test_budget(self):
        for seed, event in [(17, "budget"), (18, "improved")]:
            last = s.hill_climb(points, seed=seed, budget=40)[-1]
            self.assertEqual((last.event, len(last.neighborhood)), (event, 18))

    def test_uphill(self):
        f = s.anneal(points)[1]
        self.assertEqual((f.evaluations, f.move, f.temperature), (2, (5, 6), 80))
        self.assertEqual([round(x, 2) for x in (f.delta, f.distance, f.best_distance)],
                         [40.63, 370.48, 329.86])
        self.assertEqual((round(f.draw, 4), round(exp(-f.delta / f.temperature), 4)),
                         (0.2489, 0.6018))
