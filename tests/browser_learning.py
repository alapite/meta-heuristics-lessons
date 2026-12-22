"""Run against the local guide with uv run --with playwright python tests/browser_learning.py."""

import sys
import unittest

from playwright.sync_api import expect, sync_playwright


BASE = sys.argv.pop(1) if len(sys.argv) > 1 else "http://127.0.0.1:8000"


class LearningFlows(unittest.TestCase):
    def setUp(self):
        engine = sync_playwright().start()
        self.addCleanup(engine.stop)
        browser = engine.chromium.launch(channel="chrome")
        self.addCleanup(browser.close)
        self.page = browser.new_page(viewport={"width": 390, "height": 844})
        self.page.set_default_timeout(3000)
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def test_color_schemes(self):
        page = self.page
        page.goto(BASE + "/lessons/hill-climbing")
        scheme = page.get_by_role("combobox", name="Color scheme")
        expect(scheme).to_have_value("frost")
        page.locator("#next").click()
        route = page.locator("#route .tour-line")
        stroke = route.evaluate("el => getComputedStyle(el).stroke")
        for value in ["parchment", "ink", "frost", "midnight"]:
            scheme.select_option(value)
            expect(page.locator("#evaluations")).to_have_text("22")
            self.assertTrue(page.evaluate("""() => {
              const css = getComputedStyle(document.documentElement);
              function luminance(key) {
                const hex = css.getPropertyValue('--' + key).trim().slice(1);
                const rgb = hex.length === 3 ? [...hex].map(c=>c+c) : hex.match(/../g);
                return rgb.map(c => parseInt(c, 16)/255)
                  .map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4)
                  .reduce((sum,x,i) => sum + x*[.2126,.7152,.0722][i], .05);
              }
              return ['paper', 'panel'].every(bg => ['ink', 'muted', 'accent'].every(fg => {
                const ratio = luminance(fg)/luminance(bg);
                return Math.max(ratio,1/ratio) >= 4.5;
              }));
            }"""))
        self.assertNotEqual(route.evaluate("el => getComputedStyle(el).stroke"), stroke)
        page.goto(BASE + "/foundations")
        expect(scheme).to_have_value("midnight")
        page.set_viewport_size({"width": 320, "height": 844})
        expect(scheme).to_be_in_viewport()
        self.assertTrue(page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        page.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})")
        page.goto(BASE)
        scheme.select_option("ink")
        expect(page.locator("html")).to_have_attribute("data-theme", "ink")

    def test_foundations(self):
        page = self.page
        page.goto(BASE)
        page.get_by_role("link", name="00. Foundations").click()
        diagram = page.locator("#square-tour")
        expect(diagram).to_have_accessible_name("Depot → A → C → B → Depot. 2 diagonals. 48.28 units.")
        expect(page.locator(".tour-atlas figure")).to_have_count(6)
        expect(page.locator(".tour-atlas [aria-current=true]")).to_contain_text("A C B")
        page.get_by_role("button", name="Move B earlier").click()
        expect(page.locator("#tour-result")).to_contain_text("40.00")
        expect(diagram).to_have_accessible_name("Depot → A → B → C → Depot. 0 diagonals. 40.00 units.")
        expect(page.locator(".tour-atlas [aria-current=true]")).to_contain_text("A B C")
        self.assertTrue(page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        page.get_by_role("searchbox").fill("seed")
        expect(page.locator("#terms dt:visible")).to_have_text(["Random seed"])

    def test_lessons(self):
        page = self.page
        for slug, frames in [("hill-climbing", 3), ("simulated-annealing", 240),
                             ("genetic-algorithms", 22), ("two-opt", 4)]:
            with self.subTest(slug=slug):
                page.goto(f"{BASE}/lessons/{slug}")
                page.get_by_label("Guided replay").check()
                page.locator("#next").click()
                expect(page.locator("#guide-note")).to_contain_text("Frame 2")
                page.locator("#records summary").first.click()
                expect(page.locator("#legs tbody tr")).to_have_count(8)
                expect(page.locator("#history tbody tr")).to_have_count(frames)
                if slug == "simulated-annealing":
                    page.locator("#event-filter").select_option("uphill")
                    expect(page.locator("#history tbody tr").first).to_contain_text("Accepted an uphill move")
                    expect(page.locator("#guide-note")).to_contain_text("random draw")
                if slug in ("hill-climbing", "two-opt"):
                    expect(page.locator("#moves tbody tr")).to_have_count(21)
                page.locator("#prediction").get_by_role("radio").first.check()
                page.get_by_role("button", name="Test prediction").click()
                verdict = "Correct." if slug == "simulated-annealing" else "Check your prediction."
                expect(page.locator("#feedback")).to_contain_text(verdict + " Harbor")
                self.assertTrue(page.evaluate("document.documentElement.scrollWidth <= innerWidth"))

    def test_compare(self):
        page = self.page
        page.goto(BASE + "/lessons/hill-climbing")
        page.locator("#compare").click()
        expect(page.locator("#multiples")).to_be_visible()
        page.locator("#records summary").first.click()
        expect(page.locator("#history table")).to_have_count(4)
        page.locator("#run-seeds").click()
        page.locator("#seeds-panel summary").click()
        expect(page.locator("#seeds-table table").last.locator("tbody tr")).to_have_count(30)


if __name__ == "__main__":
    unittest.main()
