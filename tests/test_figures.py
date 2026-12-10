import unittest
from itertools import combinations

from meta_heuristics import solvers
from meta_heuristics.figures import POINTS, build


class FigureDataTests(unittest.TestCase):
    """The figures quote real runs; these tests keep them in step with the solvers."""

    def setUp(self):
        self.data = build()

    def test_population_is_the_one_the_genetic_search_starts_from(self):
        first = solvers.genetic_search(POINTS, seed=17)[0]
        population = self.data["population"]
        self.assertEqual(len(population["tours"]), 12)
        self.assertAlmostEqual(population["best"], first.best_distance)
        self.assertAlmostEqual(population["mean"], first.population_mean)

    def test_uphill_path_starts_from_a_true_local_optimum(self):
        stuck, worse, better = self.data["uphill_path"]
        self.assertEqual(stuck.route, solvers.hill_climb(POINTS, seed=17)[-1].route)
        for first, second in combinations(range(1, len(POINTS)), 2):
            swapped = solvers._swap(stuck.route, first, second)
            self.assertGreaterEqual(solvers.route_distance(POINTS, swapped), stuck.distance)
        self.assertGreater(worse.distance, stuck.distance)
        self.assertLess(better.distance, stuck.distance)

    def test_edit_figures_change_the_edges_the_text_describes(self):
        reversal = self.data["reversal"]
        self.assertEqual(reversal.route, (0, 5, 2, 7, 3, 4, 1, 6))
        self.assertEqual(set(reversal.removed), {(4, 5), (1, 2)})
        self.assertEqual(set(reversal.added), {(2, 5), (1, 4)})
        swap, reverse = self.data["edges_changed"]
        self.assertEqual((len(swap.removed), len(reverse.removed)), (4, 2))

    def test_sweep_and_budget_split_match_the_runs(self):
        sweep = self.data["sweep"]
        self.assertEqual(len(sweep["deltas"]), 21)
        self.assertEqual(sweep["taken"], (3, 7))
        self.assertEqual(sweep["deltas"][0][:2], (3, 7))
        for row in self.data["budget_split"]:
            self.assertEqual(row["boundaries"][0], row["size"])
            self.assertEqual(row["boundaries"][-1], 240)
