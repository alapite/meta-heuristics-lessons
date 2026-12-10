"""Mark up Python source for display, using only the standard library tokenizer."""

import builtins
import keyword
import token
from html import escape
from io import StringIO
from tokenize import generate_tokens

from markupsafe import Markup

BUILTINS = frozenset(name for name in dir(builtins) if not name.startswith("_"))
STRINGS = {token.STRING, getattr(token, "FSTRING_START", -1), getattr(token, "FSTRING_MIDDLE", -1),
           getattr(token, "FSTRING_END", -1)}


def highlight_python(source: str) -> Markup:
    """Wrap keywords, names being defined, builtins, strings, numbers, and comments in spans."""
    line_starts = [0]
    for line in source.splitlines(keepends=True):
        line_starts.append(line_starts[-1] + len(line))

    def offset(row: int, column: int) -> int:
        return line_starts[row - 1] + column

    parts: list[str] = []
    position = 0
    defining = False
    for item in generate_tokens(StringIO(source).readline):
        start, end = offset(*item.start), offset(*item.end)
        if start < position or item.type == token.ENDMARKER:
            continue
        kind = None
        if item.type in STRINGS:
            kind = "str"
        elif item.type == token.COMMENT:
            kind = "com"
        elif item.type == token.NUMBER:
            kind = "num"
        elif item.type == token.NAME:
            if defining:
                kind = "def"
            elif keyword.iskeyword(item.string):
                kind = "kw"
            elif item.string in BUILTINS:
                kind = "bi"
        if item.type != token.NAME or item.string in ("def", "class") or defining:
            defining = item.string in ("def", "class")
        parts.append(escape(source[position:start]))
        text = escape(source[start:end])
        parts.append(f'<span class="tok-{kind}">{text}</span>' if kind else text)
        position = end
    parts.append(escape(source[position:]))
    return Markup("".join(parts))
