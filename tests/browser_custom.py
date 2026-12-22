import unittest

from browser_practice import Pilot, expect, harness


class Custom(Pilot):
    def test_missing_optimum_and_errors(self):
        self.open()
        page = self.page
        text = page.evaluate("""async () => {
          const {drawSeeds} = await import('/static/charts.js');
          const nodes = Object.fromEntries(['chart','tooltip','summary','table'].map(k =>
            [k, document.createElement('div')]));
          drawSeeds(nodes, {problem:{optimum:null}, seeds:[1,2], results:{'two-opt':[300,400]}});
          return Object.values(nodes).map(n=>n.outerHTML).join('');
        }""")
        self.assertIn("Best observed", text)
        self.assertNotRegex(text, "optimum|NaN|Infinity|optimal")
        for detail, expected in [([{"loc": ["body", "map", "points", 2], "msg": "Invalid", "input": "private"}],
                                  "map.points.2: Invalid"), ("Too many runs", "Too many runs"),
                                 (None, "Check the settings and try again.")]:
            page.route("**/api/custom-run", lambda r: r.fulfill(status=422, json={"detail": detail}), times=1)
            message = page.evaluate("""async () => {
              const {postJSON} = await import('/static/charts.js');
              try { await postJSON('/api/custom-run', {}); } catch (e) { return e.message; }
            }""")
            self.assertEqual(message, expected)


if __name__ == "__main__":
    unittest.main()
