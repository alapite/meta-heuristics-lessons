import unittest

from meta_heuristics.highlight import highlight_python


class HighlightTests(unittest.TestCase):
    def test_marks_tokens_and_preserves_the_source_text(self):
        source = 'def tour(points):\n    """Doc."""\n    return len(points) + 1  # edges\n'
        marked = str(highlight_python(source))
        self.assertIn('<span class="tok-kw">def</span> <span class="tok-def">tour</span>', marked)
        self.assertIn('<span class="tok-bi">len</span>', marked)
        self.assertIn('<span class="tok-num">1</span>', marked)
        self.assertIn('<span class="tok-com"># edges</span>', marked)
        self.assertIn('<span class="tok-str">&quot;&quot;&quot;Doc.&quot;&quot;&quot;</span>', marked)
        plain = marked
        for tag in ("kw", "def", "bi", "num", "com", "str"):
            plain = plain.replace(f'<span class="tok-{tag}">', "")
        plain = plain.replace("</span>", "").replace("&quot;", '"')
        self.assertEqual(plain, source)

    def test_escapes_markup(self):
        self.assertIn("&lt;", str(highlight_python("x = 1 < 2\n")))
