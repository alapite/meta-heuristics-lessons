import unittest

from browser_practice import Pilot, expect, harness


class Decisions(Pilot):
    def setUp(self):
        super().setUp()
        self.open()
        self.panel = self.page.locator("#decision")
        self.mode = self.page.get_by_label("Playback mode")
        self.mode.select_option("predict")

    def test_terminal(self):
        page = self.page
        for problem, seed, budget, size, answer in [
            ("harbor", 17, 240, "21 of 21", "No swap"),
            ("harbor", 17, 40, "18 of 21", "The route stayed"),
            ("harbor", 18, 40, "18 of 21", "We moved"),
            ("harbor", 18, 43, "21 of 21", "We moved"),
            ("ridge", 17, 240, "29 of 105", "We moved"),
            ("ridge", 17, 40, "39 of 105", "We moved"),
        ]:
            with self.subTest(problem=problem, seed=seed, budget=budget):
                page.locator("[name=problem]").select_option(problem)
                page.locator("[name=seed]").fill(str(seed))
                page.locator("[name=budget]").fill(str(budget))
                run = page.get_by_role("button", name="Run search")
                run.click()
                expect(run).to_be_enabled()
                page.locator("#play").click()
                expect(self.panel).to_be_visible()
                expect(page.locator("#chart")).to_be_hidden()
                if (problem, budget) != ("ridge", 40):
                    expect(self.panel).to_contain_text("best improvement")
                    self.button("Skip").click()
                    page.locator("#play").click()
                expect(self.panel).to_contain_text("finish on")
                expect(self.panel).to_contain_text(size)
                self.panel.get_by_role("radio", name=answer).check()
                self.button("Try").click()
                expect(self.panel).to_contain_text("Correct.")
                self.button("Continue").click()
                expect(page.locator("#next")).to_be_disabled()
                expect(page.locator("#play")).to_have_text("Play")
                expect(page.locator("#lab")).to_be_focused()
                page.locator("#lab").press("ArrowLeft")
                page.locator("#lab").press("ArrowRight")
                expect(self.panel).to_be_hidden()

    def test_pending(self):
        page = self.page
        for mode in ["watch", "predict", "challenge"]:
            self.mode.select_option(mode)
            page.locator("#restart").click()
            page.locator("#lab").press("ArrowRight")
            if mode != "watch":
                expect(self.panel).to_be_visible()
                page.locator("#next").dblclick()
                expect(page.locator("#evaluations")).to_have_text("1")
                page.locator("#guided").check()
                expect(page.locator("#guide-note")).to_be_hidden()
                self.panel.get_by_role("radio").first.check()
            page.get_by_text("Try a move", exact=True).click()
            expect(self.panel).to_be_hidden()
            page.locator("#practice .close").click()
            expect(self.mode).to_have_value(mode)
            if mode == "watch":
                expect(page.locator("#evaluations")).to_have_text("22")
                continue
            expect(self.panel.get_by_role("radio").first).to_be_checked()
            if mode == "challenge":
                expect(self.button("Hint")).to_be_disabled()
            self.button("Try").click()
            expect(self.panel).to_contain_text("Try again")
            self.button("Hint").click()
            self.button("Retry").click()
            self.button("Reveal").click()
            self.button("Continue").click()
            expect(page.locator("#evaluations")).to_have_text("22")
            page.locator("#advance").click()
            expect(self.panel).to_contain_text("finish on")
            page.locator("#records summary").first.click()
            expect(self.panel).to_be_hidden()
            page.locator("#records summary").first.click()
        page.locator("#restart").click()
        page.locator("#next").click()
        page.locator("#compare").click()
        expect(page.locator("#multiples")).to_be_visible()
        page.locator("#play").click()
        expect(page.locator("#next")).to_be_disabled()
        expect(self.panel).to_be_hidden()

    def test_replacement(self):
        page = self.page
        page.locator("#next").click()
        page.locator("[name=seed]").fill("18")
        held = []
        page.route("**/api/run", lambda route: held.append(route), times=1)
        page.get_by_role("button", name="Run search").click()
        expect(self.panel).to_be_hidden()
        expect(page.locator("#run-status")).to_contain_text("Running")
        page.locator(".show-frame").nth(1).click()
        expect(page.locator("#evaluations")).to_have_text("22")
        with page.expect_response("**/api/run"):
            held.pop().continue_()
        expect(page.locator("#run-status")).to_contain_text("seed 17")
        expect(page.locator("#evaluations")).to_have_text("22")

    def test_watch(self):
        page = self.page
        for slug in ["hill-climbing", "simulated-annealing", "genetic-algorithms", "two-opt"]:
            page.goto(f"{harness.BASE}/lessons/{slug}")
            page.locator("#speed").select_option("15")
            page.locator("#play").click()
            expect(page.locator("#next")).to_be_disabled(timeout=15000)
            expect(page.locator("#play")).to_have_text("Play")
            expect(self.panel).to_be_hidden()


if __name__ == "__main__":
    unittest.main()
