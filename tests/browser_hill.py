import unittest

from browser_practice import Pilot, expect


class Discovery(Pilot):
    def test_header_link(self):
        self.open()
        link = self.page.get_by_role("link", name="Start interactive tutorial")
        expect(link).to_be_in_viewport()
        link.press("Enter")
        expect(self.panel.get_by_role("heading")).to_be_in_viewport()
        expect(self.panel).to_contain_text("Find any swap")
        self.press("Close")
        expect(link).to_be_focused()

    def press(self, name):
        self.button(name).press("Enter")

    def pair(self, a, b):
        for label, value in [("First stop", a), ("Second stop", b)]:
            self.panel.get_by_label(label).press(str(value))
        self.press("Try")

    def test_keyboard(self):
        self.open()
        page = self.page
        page.set_viewport_size({"width": 1280, "height": 800})
        page.locator("#next").press("Enter")
        trigger = page.get_by_text("Try a move", exact=True)
        trigger.press("Enter")
        self.pair(7, 1)
        self.press("Apply")
        self.press("Continue")
        self.press("Show all 21 changes")
        expect(self.panel.locator(".scores span")).to_have_count(21)
        self.pair(3, 7)
        self.press("Apply")
        self.press("Explore the other path")
        self.pair(1, 2)
        self.press("Apply")
        expect(self.panel).to_contain_text("307.32")
        self.press("Return to the algorithm")
        expect(self.panel).to_contain_text("323.44")
        self.panel.get_by_label("Your prediction").press("n")
        self.press("Try")
        expect(self.panel).to_contain_text("197 unused")
        self.press("Continue")
        self.panel.get_by_label("Your prediction").press("r")
        self.press("Try")
        expect(self.panel).to_contain_text("1 → 22 → 43")
        self.panel.get_by_label("Your prediction").press("c")
        self.panel.get_by_label("Your prediction").press("c")
        self.press("Try")
        self.press("Continue")
        self.panel.get_by_role("combobox", name="Edit").press("r")
        self.pair(5, 1)
        self.press("Apply")
        expect(self.panel).to_contain_text("258.72")
        self.press("Continue")
        self.panel.get_by_label("Your explanation").press_sequentially("Reversals reach other tours.")
        self.press("Try")
        expect(self.panel.get_by_role("link")).to_have_attribute("href", "/lessons/two-opt")
        self.press("Close")
        expect(trigger).to_be_focused()
        expect(page.locator("#evaluations")).to_have_text("22")
        page.get_by_label("Playback mode").select_option("predict")
        page.locator("#lab").press("ArrowRight")
        expect(page.locator("#evaluations")).to_have_text("43")

    def test_skip(self):
        self.open()
        self.page.get_by_text("Try a move", exact=True).click()
        self.pair(4, 2)
        expect(self.button("Apply")).to_be_disabled()
        self.press("Hint")
        self.press("Reset")
        self.press("Reveal")
        self.press("Continue")
        self.press("Reveal")
        self.press("Explore the other path")
        for _ in range(3):
            self.press("Skip")
        expect(self.panel).to_contain_text("Current 323.44")
        for width in [390, 320]:
            self.page.set_viewport_size({"width": width, "height": 844})
            self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        self.press("Reveal")
        expect(self.panel).to_contain_text("258.72")


if __name__ == "__main__":
    unittest.main()
