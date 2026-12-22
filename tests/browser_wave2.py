import unittest
from itertools import combinations
from unittest.mock import Mock

from browser_practice import Pilot, expect, harness
from meta_heuristics import solvers
from meta_heuristics.figures import build


class Lessons(Pilot):
    def lesson(self, slug):
        self.page.goto(f"{harness.BASE}/lessons/{slug}")
        self.page.get_by_role("link", name="Start interactive tutorial").press("Enter")
        self.panel = self.page.locator("#practice")
        expect(self.panel.get_by_role("heading")).to_be_visible()

    def press(self, name):
        self.button(name).press("Enter")

    def outcomes(self):
        return self.page.evaluate("""async () => {
          const {practiceResults} = await import('/static/practice/task.js');
          return practiceResults().map(r => r.outcome);
        }""")

    def test_help_and_retry(self):
        for slug in ["two-opt", "genetic-algorithms", "simulated-annealing", "hill-climbing"]:
            with self.subTest(slug=slug):
                self.lesson(slug)
                self.press("Hint")
                self.press("Reveal")
                self.press("Retry")
                self.press("Skip")
                self.assertEqual(self.outcomes(), ["revealed", "skipped"])
                self.press("Reset")
                self.page.set_viewport_size({"width": 320, "height": 844})
                self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
                self.press("Close")
                expect(self.page.locator(".tutorial-start")).to_be_focused()

    def test_ridge_replays(self):
        page = self.page
        for slug in ["simulated-annealing", "two-opt", "genetic-algorithms"]:
            self.lesson(slug)
            self.press("Close")
            page.locator("#mode").select_option("predict")
            page.locator("[name=problem]").select_option("ridge")
            page.locator("[name=seed]").fill("18")
            page.locator("[name=budget]").fill("40")
            if slug == "genetic-algorithms":
                page.locator("[name=population]").fill("24")
            run = page.get_by_role("button", name="Run search")
            run.click()
            expect(run).to_be_enabled()
            page.locator("#lab").press("ArrowRight")
            self.panel = page.locator("#decision")
            self.press("Hint")
            if slug == "simulated-annealing":
                expect(self.panel).to_contain_text("Swap 8 ↔ 6")
                expect(self.panel).to_contain_text("0.899234")
                self.panel.locator("[value=stay]").check()
            elif slug == "two-opt":
                expect(self.panel).to_contain_text("39 of 105")
                self.panel.get_by_role("combobox").select_option(label="Reverse 11 … 4")
            else:
                expect(self.panel).to_contain_text("Population 24")
                self.panel.locator('input[value="16-no"]').check()
            self.press("Try")
            expect(self.panel).to_contain_text("Correct.")
            self.assertEqual(self.outcomes(), ["assisted"])

    def test_foundations(self):
        page = self.page
        page.goto(harness.BASE + "/foundations")
        page.locator("#predict-square").click()
        self.panel = page.locator("#square-practice")
        self.panel.get_by_label("Swap").select_option("BC")
        self.press("Try")
        expect(page.locator("#tour-result")).to_contain_text("40.00")
        page.locator("#undo-square").click()
        expect(page.locator("#tour-result")).to_contain_text("48.28")
        page.get_by_role("searchbox").fill("seed")
        expect(page.locator("#terms dt:visible")).to_have_text(["Random seed"])

    def test_annealing(self):
        self.lesson("simulated-annealing")
        page = self.page
        self.panel.get_by_label("Decision").select_option("reject")
        self.panel.get_by_label("Current changes?").select_option("no")
        self.panel.get_by_label("Best changes?").select_option("no")
        self.press("Try")
        expect(self.panel).to_contain_text("strictly below")
        for decision, change in [("accept", "yes"), ("reject", "no")]:
            self.panel.get_by_label("Decision").select_option(decision)
            self.panel.get_by_label("Current changes?").select_option(change)
            self.panel.get_by_label("Best changes?").select_option("no")
            self.press("Try")
            expect(self.panel).to_contain_text("best stays 329.86")
            if change == "yes":
                self.press("Continue")
        self.press("Reset")
        self.press("Skip")
        self.press("Close")
        self.assertEqual(page.evaluate("""async () => {
          const {accepts,probability} = await import('/static/practice/simulated-annealing.js');
          return [accepts(1,2,probability(1,2)), accepts(0,0), accepts(-1,0), accepts(1,0,0)];
        }"""), [False, True, True, False])
        page.locator("#acceptance-choice").select_option("Accept")
        page.locator("#acceptance-test").click()
        expect(page.locator("#acceptance-result")).to_contain_text("Correct.")
        page.locator("#acceptance-t").fill("10")
        page.locator("#acceptance-test").click()
        expect(page.locator("#acceptance-result")).to_contain_text("Reject")
        expect(page.locator("#acceptance-readout")).to_contain_text("0.017")
        page.locator("#cooling-factor").fill(".95")
        expect(page.locator("#schedule tbody tr").nth(1)).to_contain_text("9.5000")
        page.locator("#mode").select_option("challenge")
        page.locator("#speed").select_option("15")
        self.panel = page.locator("#decision")
        for choice in ("current", "stay", "both"):
            page.locator("#play").click()
            self.panel.locator(f"[value={choice}]").check()
            self.press("Try")
            expect(self.panel).to_contain_text("Correct.")
            self.press("Continue")
        page.locator("#play").click()
        expect(page.locator("#next")).to_be_disabled(timeout=12000)

    def test_reversals(self):
        self.lesson("two-opt")
        for a, b in [(0, 1), (0, 7), (0, 0), (0, 6)]:
            self.panel.get_by_label("First edge").select_option(str(a))
            self.panel.get_by_label("Second edge").select_option(str(b))
            self.press("Try")
            if b != 6:
                expect(self.panel).to_contain_text("nonadjacent")
        expect(self.panel).to_contain_text("0 → 1 → 2 → 7 → 3 → 4 → 5 → 6 → 0")
        self.press("Continue")
        self.panel.get_by_label("Choose by").select_option("stops")
        self.panel.get_by_label("First stop").select_option("7")
        self.panel.get_by_label("Second stop").select_option("3")
        self.press("Try")
        expect(self.panel).to_contain_text("258.72")
        self.press("Reset")
        self.press("Skip")
        self.press("Close")
        page = self.page
        page.locator("#mode").select_option("predict")
        page.locator("#next").click()
        self.panel = page.locator("#decision")
        self.panel.get_by_role("combobox").select_option(label="Reverse 5 … 1")
        self.press("Try")
        self.press("Continue")
        page.locator("#next").click()
        page.locator("#next").click()
        self.panel.get_by_role("combobox").select_option("local")
        self.press("Try")
        expect(self.panel).to_contain_text("complete failed sweep")
        page.locator("[name=budget]").fill("61")
        page.get_by_role("button", name="Run search").click()
        expect(page.locator("#evaluations")).to_have_text("1")
        page.locator("#next").click()
        self.press("Skip")
        page.locator("#next").click()
        page.locator("#next").click()
        self.panel.get_by_role("combobox").select_option("unknown")
        self.press("Try")
        expect(self.panel).to_contain_text("budget ended")

    def test_generation(self):
        self.lesson("genetic-algorithms")
        page = self.page
        tours = build()["population"]["tours"]
        a, b = tours[7].route, tours[0].route
        cuts = list(combinations(range(1, 8), 2))
        children = page.evaluate("""async ([a,b,cuts]) => {
          const {crossover,winner} = await import('/static/practice/genetic-algorithms.js');
          if (winner([{distance:1,route:[0,10,2]}, {distance:1,route:[0,2,10]}], [0,1,1]) !== 1)
            throw Error('wrong tie break');
          return cuts.map(([i,j])=>crossover(a,b,i,j));
        }""", [a, b, cuts])
        for cut, child in zip(cuts, children):
            self.assertEqual(sorted(child), list(range(8)))
            rng = Mock()
            rng.sample.return_value = cut
            self.assertEqual(tuple(child), solvers._order_crossover(a, b, rng))
        self.panel.get_by_label("Parent").select_option("9")
        self.press("Try")
        expect(self.panel).to_contain_text("Only sampled")
        for value in ["7", "0"]:
            self.panel.get_by_label("Parent").select_option(value)
            self.press("Try")
            self.press("Continue")
        self.panel.get_by_label("Slot 1").select_option("4")
        expect(self.panel).to_contain_text("Duplicate")
        for i, value in [(1, 5), (5, 3), (6, 7), (7, 6)]:
            self.panel.get_by_label(f"Slot {i}").select_option(str(value))
        self.press("Try")
        self.press("Continue")
        self.panel.get_by_label("First stop").select_option("5")
        self.panel.get_by_label("Second stop").select_option("4")
        self.panel.get_by_label("Carry forward").select_option("9")
        self.press("Try")
        expect(self.panel).to_contain_text("longer")
        self.press("Continue")
        self.press("Skip")
        self.press("Close")
        page.locator("#mode").select_option("predict")
        page.locator("[name=budget]").fill("40")
        page.get_by_role("button", name="Run search").click()
        expect(page.get_by_role("button", name="Run search")).to_be_enabled()
        self.panel = page.locator("#decision")
        for count, cost in [(12, 11), (23, None), (34, 6)]:
            expect(page.locator("#evaluations")).to_have_text(str(count))
            page.locator("#next").click()
            if cost:
                self.panel.locator(f'input[value="{cost}-no"]').check()
                self.press("Try")
                self.press("Continue")
        expect(page.locator("#evaluations")).to_have_text("40")


if __name__ == "__main__":
    unittest.main()
