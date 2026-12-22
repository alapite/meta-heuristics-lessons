import unittest
from itertools import combinations

import browser_learning as harness
from meta_heuristics import solvers as s
from playwright.sync_api import expect


class Pilot(unittest.TestCase):
    setUp = harness.LearningFlows.setUp
    tearDown = harness.LearningFlows.tearDown

    def open(self):
        self.page.goto(harness.BASE + "/lessons/hill-climbing")
        expect(self.page.locator("#run-output")).to_be_visible()
        self.panel = self.page.locator("#practice")

    def button(self, name):
        return self.panel.get_by_role("button", name=name, exact=True)


class Practice(Pilot):
    def test_scores(self):
        self.open()
        points = s.PROBLEMS["harbor"].points
        cases = []
        for frame in s.hill_climb(points)[::2]:
            route = frame.route
            for i, j in combinations(range(1, len(route)), 2):
                for kind, edit in [("swap", s._swap), ("reverse", s._reverse)]:
                    candidate = edit(route, i, j)
                    for a, b in [(i, j), (j, i)]:
                        cases.append([route, kind, route[a], route[b], candidate,
                                      s.route_distance(points, candidate), frame.distance])
        count = self.page.evaluate("""async ([points, cases]) => {
          const {preview, normalize} = await import('/static/practice/route.js');
          for (const [r,k,a,b,want,d,old] of cases) {
            const m = preview(points,Object.freeze(r),k,a,b);
            if (String(m.route)!==String(want) || Math.abs(m.distance-d)>1e-10 ||
                Math.abs(m.delta-(d-old))>1e-10) throw Error('wrong score');
          }
          for (const sign of [-1,1]) for (const x of [0.99,1,1.01]) {
            const d = x*sign*1e-9;
            if (normalize(d)!==(x>1?d:0)) throw Error('threshold');
          }
          for (const [a,b] of [[0,2],[1,1],[9,2],[1,null]]) {
            try { preview(points,cases[0][0],'swap',a,b); } catch { continue; }
            throw Error('invalid accepted');
          }
          for (const r of [[1,0,2,3,4,5,6,7],[0,1,2,3,4,5,6,6],[0,1,2]]) {
            try { preview(points,r,'reverse',1,2); } catch { continue; }
            throw Error('invalid route accepted');
          }
          function visit(r,left) {
            if (left.length) return left.reduce((n,x)=>n+visit([...r,x],left.filter(v=>v!==x)),0);
            const m = preview(points,r,'reverse',r[1],r.at(-1));
            if (m.delta!==0 || m.added.length || m.removed.length) throw Error('false change');
            return 1;
          }
          return visit([0],[1,2,3,4,5,6,7]);
        }""", [points, cases])
        self.assertEqual(count, 5040)

    def test_editor(self):
        self.open()
        page = self.page
        page.locator("#next").click()
        page.route("**/api/run", lambda route: route.abort(), times=1)
        trigger = page.get_by_text("Free exploration", exact=True)
        trigger.click()
        self.button("Retry").click()
        for stop in (7, 1):
            self.panel.locator(f"[data-stop='{stop}']").click()
        self.button("Try").click()
        expect(self.panel).to_contain_text("328.65")
        self.button("Cancel").click()
        expect(self.button("Apply")).to_be_disabled()
        for label, stop in [("First stop", "7"), ("Second stop", "1")]:
            self.panel.get_by_label(label).select_option(stop)
        self.button("Try").press("Enter")
        self.button("Apply").press("Enter")
        expect(self.panel).to_contain_text("Current 328.65")
        self.button("Undo").click()
        expect(self.panel).to_contain_text("Current 329.86")
        self.button("Reset").click()
        self.button("Close").click()
        expect(trigger).to_be_focused()
        trigger.click()
        expect(self.button("Try")).to_be_disabled()
        expect(page.locator("#evaluations")).to_have_text("22")

    def test_cancel_and_compare(self):
        self.open()
        page = self.page
        page.locator("[name=seed]").fill("18")
        page.locator("#compare").click()
        expect(page.locator("#multiples")).to_be_visible()
        before = page.locator("#multiples").inner_text()
        held = []
        page.route("**/api/run", lambda route: held.append(route), times=1)
        with page.expect_request("**/api/run"):
            page.get_by_text("Try a move", exact=True).click()
        self.button("Close").click()
        page.get_by_text("Free exploration", exact=True).click()
        edit = self.panel.get_by_role("combobox", name="Edit")
        expect(edit).to_be_visible()
        with page.expect_response("**/api/run"):
            held.pop().continue_()
        edit.select_option("reverse")
        self.panel.get_by_label("First stop").select_option("5")
        self.panel.get_by_label("Second stop").select_option("6")
        self.button("Try").click()
        expect(self.panel).to_contain_text("same length")
        self.button("Apply").click()
        self.button("Close").click()
        self.assertEqual(before, page.locator("#multiples").inner_text())
        expect(page.locator("[name=seed]")).to_have_value("18")


if __name__ == "__main__":
    unittest.main()
