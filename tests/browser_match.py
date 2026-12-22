import unittest

from browser_practice import Pilot, expect, harness


class Match(Pilot):
    def setUp(self):
        super().setUp()
        self.page.goto(harness.BASE + "/lessons/hill-climbing#match")
        self.panel = self.page.locator("#match")
        self.board = self.panel.locator(".scoreboard")

    def press(self, name):
        self.button(name).press("Enter")

    def score(self, a, b):
        self.panel.get_by_label("First stop").select_option(str(a))
        self.panel.get_by_label("Second stop").select_option(str(b))
        self.press("Score preview")

    def test_win(self):
        self.press("Start match")
        self.score(7, 1)
        self.press("Apply")
        self.score(1, 2)
        expect(self.board).to_contain_text("Best scored 307.32")
        self.press("Apply")
        self.page.get_by_text("Free exploration", exact=True).click()
        self.page.locator("#practice .close").click()
        expect(self.board).to_contain_text("3/50")
        self.press("Finish match")
        expect(self.panel).to_contain_text("You win")
        expect(self.panel).to_contain_text("323.44 · 43/50")
        self.press("Reset match")
        self.score(3, 7)
        self.press("Discard")
        self.press("Finish match")
        expect(self.panel).to_contain_text("Tie")
        self.press("New seed")
        expect(self.panel.locator(".eyebrow")).to_contain_text("seed 18")

    def test_budget(self):
        self.panel.get_by_label("Evaluations each").fill("40")
        self.press("Start match")
        self.score(4, 2)
        expect(self.button("Apply")).to_be_disabled()
        expect(self.button("Score preview")).to_be_disabled()
        self.press("Discard")
        self.score(7, 1)
        self.press("Apply")
        self.press("Undo")
        expect(self.board).to_contain_text("Current 329.86 · Best scored 328.65 · 3/40")
        self.panel.evaluate("""root => {
          const [, first, second] = root.querySelectorAll('.arena .tools select');
          const [score,,discard] = root.querySelectorAll('.arena button');
          for(let i=0;i<36;i++){
            first.value='4';second.value='2';second.dispatchEvent(new Event('change'));
            score.click(); score.click(); discard.click();
          }
        }""")
        expect(self.board).to_contain_text("39/40")
        self.score(3, 7)
        self.press("Apply")
        expect(self.board).to_contain_text("Current 323.44")
        expect(self.board).to_contain_text("40/40")
        expect(self.button("Score preview")).to_be_disabled()
        self.press("Concede")
        expect(self.panel).to_contain_text("Conceded")

    def test_rules(self):
        self.panel.get_by_label("Opponent").select_option("two-opt")
        self.press("Start match")
        self.score(5, 1)
        expect(self.panel).to_contain_text("reverse 5 and 1")
        self.panel.get_by_label("Rules").select_option("open")
        self.press("Start match")
        expect(self.board).to_contain_text("1/50")
        self.score(4, 2)
        self.press("Apply")
        expect(self.board).to_contain_text("Detours applied: 1")
        self.press("Undo")
        expect(self.board).to_contain_text("2/50")


if __name__ == "__main__":
    unittest.main()
