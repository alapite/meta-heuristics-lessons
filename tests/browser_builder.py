import unittest
from pathlib import Path

from browser_practice import Pilot, expect, harness


class Builder(Pilot):
    def test_sweep_playback(self):
        p = self.page
        p.emulate_media(reduced_motion="reduce")
        p.goto(harness.BASE + "/builder")
        p.locator("#builder-settings button").first.click()
        player = p.locator("#best-maps")
        expect(player.locator(".play")).to_have_text("Play")
        expect(p.locator("#builder-table")).to_be_hidden()
        initial = player.locator(".tour-line").get_attribute("points")
        player.locator(".step").click()
        expect(player.locator(".decision")).to_contain_text("Test swap")
        self.assertNotEqual(initial, player.locator(".tour-line").get_attribute("points"))
        player.locator(".back").click()
        expect(player.locator(".tour-line")).to_have_attribute("points", initial)
        player.locator(".skip-end").click()
        expect(p.locator("#builder-table")).to_be_visible()
        player.locator(".play").click()
        expect(player.locator(".play")).to_have_text("Pause")
        expect(p.locator("#builder-table")).to_be_hidden()
        p.locator("#clear").click()
        expect(player).to_be_hidden()

    def test_roundtrip(self):
        p = self.page
        p.goto(harness.BASE + "/builder")
        def press(selector):
            p.locator(selector).press("Enter")
        press("#clear")
        for x, y in [(10,10), (70,10), (70,70), (10,70), (10,70)]:
            p.locator("#add-x").fill(str(x))
            p.locator("#add-y").fill(str(y))
            press("#add-stop")
        expect(p.locator("#map-note")).to_contain_text("distinct")
        expect(p.get_by_label("Delete stop 1")).to_be_disabled()
        p.get_by_label("X stop 1").fill("80")
        p.keyboard.press("Tab")
        p.get_by_label("Move 1 later").press("Enter")
        expect(p.locator("#map-caption")).to_contain_text("0 → 2 → 1")
        press("#builder-compare")
        expect(p.locator("#best-maps figure")).to_have_count(4)
        press("#best-maps .skip-end")
        before = p.locator("#builder-table").inner_text()
        with p.expect_download() as download:
            press("#export-map")
        press("#reset-map")
        upload = p.locator("#import-map")
        upload.set_input_files(Path(download.value.path()))
        expect(p.get_by_label("X stop 1")).to_have_value("80")
        press("#builder-compare")
        expect(p.locator("#builder-results")).to_be_visible()
        press("#best-maps .skip-end")
        self.assertEqual(before, p.locator("#builder-table").inner_text())
        upload.set_input_files({"name":"bad.json", "mimeType":"application/json", "buffer":b"{}"})
        expect(p.locator("#storage-note")).to_contain_text("version")
        expect(p.locator("#builder-results")).to_be_visible()

    def test_library(self):
        p = self.page
        p.goto(harness.BASE + "/builder")
        p.locator("#template").select_option(label="Random")
        p.locator("#random-count").fill("11")
        p.locator("#generate").click()
        p.locator("#depot").select_option("2")
        p.locator("#save-map").click()
        p.locator("#map-name").fill("Eleven")
        p.locator("#rename-map").click()
        p.reload()
        p.locator("#load-map").click()
        p.locator("#builder-compare").click()
        p.locator("#best-maps .skip-end").click()
        expect(p.locator("#builder-table")).to_contain_text("Eleven")
        self.assertNotRegex(p.locator("#builder-results").inner_text(), "NaN|optimum|%")
        p.route("**/api/custom-run", lambda r: r.abort())
        p.locator("#builder-settings button").first.click()
        expect(p.locator("#builder-status")).not_to_contain_text("Running")
        expect(p.locator("#builder-results")).to_be_visible()
        p.locator("#delete-map").click()
        expect(p.locator("#saved option")).to_have_count(0)


if __name__ == "__main__":
    unittest.main()
