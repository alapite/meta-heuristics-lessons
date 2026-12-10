import unittest

from httpx import ASGITransport, AsyncClient

from meta_heuristics.web import app


class WebTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = await self.enterAsyncContext(
            AsyncClient(transport=ASGITransport(app=app), base_url="http://test")
        )

    async def test_lessons_and_assets_are_served(self):
        self.assertIn("Field Guide", (await self.client.get("/")).text)
        for slug in ("hill-climbing", "simulated-annealing", "genetic-algorithms", "two-opt"):
            with self.subTest(slug=slug):
                page = await self.client.get(f"/lessons/{slug}")
                self.assertEqual(page.status_code, 200)
                self.assertIn('id="lab-form"', page.text)
        self.assertEqual((await self.client.get("/lessons/unknown")).status_code, 404)
        comparison = await self.client.get("/comparison")
        self.assertEqual(comparison.status_code, 200)
        self.assertIn('id="seeds-form"', comparison.text)
        for asset in ("lab.js", "charts.js", "figures.js", "comparison.js", "style.css"):
            with self.subTest(asset=asset):
                self.assertEqual((await self.client.get(f"/static/{asset}")).status_code, 200)

    async def test_lesson_pages_link_examples_to_frames_and_highlight_source(self):
        page = (await self.client.get("/lessons/hill-climbing")).text
        self.assertIn('data-frame="1"', page)
        self.assertIn('id="example-step-2"', page)
        self.assertIn('id="example-back"', page)
        self.assertIn('class="tok-kw">def</span>', page)
        self.assertIn('id="neighborhood"', page)
        self.assertIn('class="concept-figure"', page)
        algorithms_json = page.split('id="algorithms">')[1].split("</script>")[0]
        self.assertLess(algorithms_json.index("hill-climbing"), algorithms_json.index("two-opt"))

    async def test_run_matches_the_python_example(self):
        body = {"algorithm": "simulated-annealing", "problem": "harbor", "seed": 17, "budget": 240}
        response = await self.client.post("/api/run", json=body)
        self.assertEqual(response.status_code, 200)
        trace = response.json()["trace"]
        self.assertEqual(trace, (await self.client.post("/api/run", json=body)).json()["trace"])
        self.assertEqual(trace[-1]["evaluations"], 240)
        self.assertTrue(any(frame["event"] == "uphill" for frame in trace))

    async def test_run_rejects_unknown_maps_and_excessive_budgets(self):
        for fields in ({"problem": "unknown"}, {"budget": 100_000}, {"temperature": 0}):
            with self.subTest(fields=fields):
                body = {"algorithm": "simulated-annealing", "problem": "harbor"} | fields
                self.assertEqual((await self.client.post("/api/run", json=body)).status_code, 422)

    async def test_seeds_report_every_algorithm_in_lesson_order(self):
        body = {"algorithm": "two-opt", "problem": "harbor", "seed": 0, "budget": 120, "runs": 4}
        response = await self.client.post("/api/seeds", json=body)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["seeds"], [0, 1, 2, 3])
        self.assertEqual(
            list(data["results"]),
            ["hill-climbing", "simulated-annealing", "genetic-algorithms", "two-opt"],
        )
        for values in data["results"].values():
            self.assertEqual(len(values), 4)
            self.assertTrue(all(value >= data["problem"]["optimum"] - 1e-9 for value in values))

    async def test_seeds_reject_ranges_past_the_largest_seed(self):
        body = {"algorithm": "two-opt", "problem": "harbor", "seed": 2**32 - 2, "runs": 5}
        self.assertEqual((await self.client.post("/api/seeds", json=body)).status_code, 422)
        body = {"algorithm": "two-opt", "problem": "harbor", "runs": 500}
        self.assertEqual((await self.client.post("/api/seeds", json=body)).status_code, 422)
