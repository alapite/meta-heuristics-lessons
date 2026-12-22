import unittest

from browser_practice import Pilot, expect, harness


class Experiments(Pilot):
    def test_repeat(self):
        p = self.page
        p.goto(harness.BASE + "/comparison")
        run = p.locator("#sweep button")
        expect(p.get_by_label("Your prediction (optional)")).to_be_empty()
        run.click()
        player = p.locator("#paired-player")
        expect(player.locator("figure")).to_have_count(6)
        expect(p.locator("#findings")).to_be_hidden()
        expect(player.locator("output")).not_to_contain_text("Evaluation 1 /")
        player.locator(".play").click()
        player.locator("input").fill("2")
        expect(player.locator(".decision").first).to_contain_text("T 64")
        expect(player.locator(".decision").last).to_contain_text("T 79.6")
        p.locator("#paired-seed").select_option("1")
        expect(p.locator("#sweep-status")).to_contain_text("Watching seed 18")
        player.locator(".skip-end").click()
        expect(p.locator("#findings")).to_contain_text("0.95: 398.01")
        expect(p.locator("#findings")).not_to_contain_text("Prediction:")
        p.locator("#repeat").click()
        player.locator(".skip-end").click()
        expect(p.locator("#findings")).to_contain_text("0.99: 20")
        expect(p.locator("#findings")).to_contain_text("0.95: 398.01")
        p.locator("#sweep [name=prediction]").fill("Slower cooling")
        p.locator("#sweep [name=valuesList]").fill("0.8,0.8")
        run.click()
        expect(p.locator("#sweep-status")).to_contain_text("distinct")
        expect(p.locator("#findings")).to_contain_text("0.99: 20")
        expect(p.locator("#sweep [name=prediction]")).to_have_value("Slower cooling")

    def test_custom(self):
        p = self.page
        p.goto(harness.BASE + "/builder")
        p.locator("#trap-choice").select_option("yes")
        p.locator("#test-trap").click()
        p.locator("#best-maps .skip-end").click()
        expect(p.locator("#trap-result")).to_contain_text("Trap found")
        p.locator("#verify-trap").click()
        expect(p.locator("#transfer-table tbody tr")).to_have_count(10)
        p.locator("#template").select_option("Random")
        p.locator("#random-count").fill("11")
        p.locator("#generate").click()
        p.locator("#sweep [name=prediction]").fill("Two starts")
        p.locator("#sweep [name=runs]").fill("3")
        p.locator("#sweep [name=target]").fill("1")
        p.locator("#sweep button").click()
        p.locator("#paired-player .skip-end").click()
        expect(p.locator("#findings")).to_contain_text("Best observed")
        expect(p.locator("#findings")).to_contain_text("Prediction: Two starts")
        self.assertNotRegex(p.locator("#findings").text_content(), "NaN|optimum|%")
        expect(p.locator("#findings tbody").first.locator("tr").first).to_contain_text("—")


if __name__ == "__main__":
    unittest.main()
