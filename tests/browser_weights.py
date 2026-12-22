import unittest
from math import dist

from browser_practice import Pilot, expect, s


class EdgeWeights(Pilot):
    def assert_labels(self, map_, count):
        labels = map_.locator(".weight")
        expect(labels).to_have_count(count)
        self.assertTrue(labels.evaluate_all("""labels => {
          const boxes = labels.map(label => label.getBoundingClientRect());
          return boxes.every((a, i) => boxes.slice(i + 1).every(b =>
            a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top));
        }"""))

    def test_lab_and_figures(self):
        self.open()
        page = self.page
        panel = page.locator(".route-panel")
        control = panel.get_by_role("combobox", name="Edge weights")
        self.assert_labels(panel, 8)
        points = s.PROBLEMS["harbor"].points
        route = s.hill_climb(points)[0].route
        expected = [f"{dist(points[a], points[route[i-1]]):.2f}" for i, a in enumerate(route)]
        expect(panel.locator(".weight text")).to_have_text(expected)
        first = page.locator(".concept-figure").first
        self.assert_labels(first.locator(".fig-map").first, 8)
        for selector in page.locator(".concept-figure .weight-control select").all():
            expect(selector.locator("option")).to_have_text(["On", "Off"])
        toggle = first.get_by_role("combobox", name="Edge weights")
        toggle.select_option(label="Off")
        expect(first.locator(".weight")).to_have_count(0)
        toggle.select_option(label="On")
        expect(first.locator(".weight")).to_have_count(16)
        expect(control.locator("option")).to_have_text(["All edges", "Changed edges only", "Off"])
        control.select_option("changed")
        page.locator("#mode").select_option("predict")
        page.locator("#next").click()
        expect(page.locator("#decision")).to_be_visible()
        expect(panel.locator(".weight")).to_have_count(0)
        page.locator("#decision").get_by_role("button", name="Skip").click()
        self.assert_labels(panel, 4)
        expect(panel.locator(".weight.removed")).to_have_count(2)
        control.select_option("off")
        page.locator("[name=problem]").select_option("ridge")
        page.get_by_role("button", name="Run search").click()
        expect(control).to_have_value("changed")
        expect(panel.locator(".weight")).to_have_count(0)
        control.select_option("all")
        self.assert_labels(panel, 16)
        self.assertTrue(page.evaluate("document.documentElement.scrollWidth <= innerWidth"))

    def test_reversal(self):
        self.open()
        self.page.get_by_text("Free exploration", exact=True).click()
        panel = self.panel
        for a, b in [(3, 7), (5, 1)]:
            if a == 5:
                panel.get_by_role("combobox", name="Edit", exact=True).select_option("reverse")
            panel.get_by_label("First stop").select_option(str(a))
            panel.get_by_label("Second stop").select_option(str(b))
            self.button("Try").click()
            if a == 3:
                self.button("Apply").click()
        self.assert_labels(panel, 10)
        panel.get_by_role("combobox", name="Edge weights").select_option("changed")
        self.assert_labels(panel, 4)
        ledger = panel.locator(".edge-breakdown")
        points = s.PROBLEMS["harbor"].points
        for i, pairs in enumerate([[(0, 5), (1, 6)], [(0, 1), (5, 6)]]):
            lengths = [dist(points[a], points[b]) for a, b in pairs]
            group = ledger.locator(":scope > div").nth(i)
            expect(group.locator("span")).to_have_text([f"{v:.2f}" for v in lengths])
            expect(group).to_contain_text(f"Total {sum(lengths):.2f}")
        expect(ledger).to_contain_text("Saving 64.73")
        panel.get_by_role("combobox", name="Edge weights").select_option("off")
        expect(panel.locator(".weight")).to_have_count(0)
        expect(ledger).to_be_visible()
        self.button("Cancel").click()
        expect(ledger).to_be_hidden()


if __name__ == "__main__":
    unittest.main()
