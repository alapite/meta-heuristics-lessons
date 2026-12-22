import unittest
from itertools import permutations
from random import Random
from unittest.mock import patch

from httpx import ASGITransport, AsyncClient

from meta_heuristics import solvers as s
from meta_heuristics.web import app


class StartingTours(unittest.TestCase):
    def test_substitution_preserves_draws(self):
        points = s.PROBLEMS["harbor"].points
        rng = Random(17)
        routes = [(0, *rng.sample(range(1, 8), 7)) for _ in range(12)]
        for search in [s.anneal, s.genetic_search, s.two_opt, s.hill_climb]:
            self.assertEqual(search(points), search(points, initial_route=routes[0]))
        changed = list(range(8))
        normal = s.anneal(points)
        other = s.anneal(points, initial_route=changed)
        self.assertEqual(other[1].move, tuple(normal[0].route.index(i) for i in normal[1].move))
        with patch.object(s, "route_distance", wraps=s.route_distance) as score:
            s.genetic_search(points, initial_route=changed, budget=12)
            self.assertEqual([call.args[1] for call in score.call_args_list], [tuple(changed), *routes[1:]])
        self.assertEqual(changed, list(range(8)))


class CustomProblems(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = await self.enterAsyncContext(
            AsyncClient(transport=ASGITransport(app=app), base_url="http://test")
        )
        self.square = [[5, 5], [15, 5], [15, 15], [5, 15]]
        self.body = {"map": {"name": "Square", "points": self.square},
                     "settings": {"algorithm": "hill-climbing"}}

    async def test_boundaries(self):
        for n in (4, 10, 11, 16):
            points = self.square + [[20 + i, 95] for i in range(n - 4)]
            self.body["map"]["points"] = points
            with patch.object(s, "exact_optimum", wraps=s.exact_optimum) as optimum:
                response = await self.client.post("/api/custom-run", json=self.body)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(optimum.call_count, int(n <= 10))
            value = response.json()["problem"]["optimum"]
            self.assertEqual(value is None, n > 10)
            if n == 4:
                self.assertEqual(value, min(s.route_distance(points, (0, *tail))
                                            for tail in permutations(range(1, 4))))

    async def test_rejections(self):
        bad = [{"initial_route": r} for r in ([0, 1, 2], [1, 0, 2, 3], [0, 1, 2, 2],
                                               [0, 1, 2, 4], [0, True, 2, 3])]
        bad += [{"map": {"name": "Invalid", "points": points}} for points in (
            self.square[:3], [[i + 5, 5] for i in range(17)], self.square * 2,
            *[self.square + [p] for p in ([5], [4, 5], [96, 5], ["5", 6], [True, 7])])]
        bad += [{"extra": 1}, {"map": {"name": " ", "points": self.square}},
                {"settings": {"algorithm": "two-opt", "problem": "ridge"}}]
        for change in bad:
            response = await self.client.post("/api/custom-run", json=self.body | change)
            self.assertEqual(response.status_code, 422, change)
            self.assertNotIn("input", response.json()["detail"][0])
        response = await self.client.post("/api/custom-run", content=
            '{"settings":{"algorithm":"two-opt"},"map":{"name":"Map","points":[[NaN,8],[6,6],[7,7],[8,8]]}}',
            headers={"Content-Type": "application/json"})
        self.assertEqual(response.status_code, 422)
