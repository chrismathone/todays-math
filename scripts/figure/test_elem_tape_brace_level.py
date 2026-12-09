"""tapeRows braces[].level (엔진 6차 덤 B, 2026-12-09) — 같은 쪽 괄호를 단으로 겹쳐 쌓기.

초6 2-2-1 f1(0.2 · 1 · 1.4 괄호) · 2-2-5 f1(1.3 kg · 9.5 kg).
"""
import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()
import elementary  # noqa: E402

ROW = {"cells": [{"length": 1} for _ in range(14)]}


def render(braces):
    return elementary.render_elementary({"version": "elem-1", "kind": "tapeRows", "rows": [ROW], "braces": braces})


def brace_ys(svg):
    return [float(m) for m in re.findall(r'<path d="M [\d.]+ ([\d.]+) Q', svg)]


class Level(unittest.TestCase):
    def test_levels_stack_outward(self):
        svg = render([{"row": 0, "side": "below", "from": 0, "to": 10, "label": "1"},
                      {"row": 0, "side": "below", "from": 0, "to": 14, "label": "1.4", "level": 1}])
        a, b = brace_ys(svg)
        self.assertGreater(b, a + 20)

    def test_same_level_overlap_rejected(self):
        with self.assertRaises(ValueError):
            render([{"row": 0, "side": "below", "from": 0, "to": 10}, {"row": 0, "side": "below", "from": 0, "to": 14}])
        with self.assertRaises(ValueError):
            render([{"row": 0, "side": "below", "from": 0, "to": 10, "level": 3}])


if __name__ == "__main__":
    unittest.main()
