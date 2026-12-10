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
        for slug in ("hill-climbing", "simulated-annealing", "genetic-algorithms"):
            with self.subTest(slug=slug):
                page = await self.client.get(f"/lessons/{slug}")
                self.assertEqual(page.status_code, 200)
                self.assertIn('id="lab-form"', page.text)
        self.assertEqual((await self.client.get("/lessons/unknown")).status_code, 404)
        self.assertEqual((await self.client.get("/static/lab.js")).status_code, 200)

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
