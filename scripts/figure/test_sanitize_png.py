# -*- coding: utf-8 -*-
"""정제기의 PNG 에셋 좁은 예외(리드 2026-12-09 ①) — 문은 하나.
허용: <defs> 안 id 있는 <image href="data:image/png;base64,…"> + <use href="#그 id">.
막음: 바깥 주소 · svg/data · 다른 mime · defs 밖 image · 없는 id/그라데이션을 가리키는 use."""
import unittest

from engine_path import ensure_on_path
ensure_on_path()
from core.figure_quality import sanitize_svg, SvgSecurityError

B64 = "iVBORw0KGgoAAAANSUhEUg=="
GOOD_IMG = f'<image width="10" height="7" id="asset-a" preserveAspectRatio="none" href="data:image/png;base64,{B64}"/>'


def doc(inner):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50">{inner}<rect x="1" y="1" width="5" height="5" fill="#ccc"/></svg>'


class Allowed(unittest.TestCase):
    def test_defs_image_and_use(self):
        out = sanitize_svg(doc(f'<defs>{GOOD_IMG}</defs><g transform="translate(5,5)"><use href="#asset-a"/></g><use href="#asset-a"/>'))
        self.assertEqual(out.count("<use "), 2)
        self.assertIn(f"data:image/png;base64,{B64}", out)


class Blocked(unittest.TestCase):
    def bad(self, inner):
        with self.assertRaises(SvgSecurityError):
            sanitize_svg(doc(inner))

    def test_image_outside_defs(self):
        self.bad(GOOD_IMG.replace(' id="asset-a"', ""))
        self.bad(GOOD_IMG)
        self.bad(f'<g>{GOOD_IMG}</g>')

    def test_external_and_other_mime(self):
        for href in ("https://example.com/a.png", "//example.com/a.png", "a.png",
                     "data:image/svg+xml;base64,PHN2Zz4=", "data:image/jpeg;base64," + B64,
                     "data:text/html;base64," + B64, "data:image/png," + B64,
                     "data:image/png;base64,ab cd", "javascript:alert(1)"):
            self.bad(f'<defs>{GOOD_IMG.replace("data:image/png;base64," + B64, href)}</defs><use href="#asset-a"/>')

    def test_image_needs_id(self):
        self.bad(f'<defs>{GOOD_IMG.replace(" id=\"asset-a\"", "")}</defs>')

    def test_use_refs(self):
        self.bad('<use href="#nothing"/>')
        self.bad(f'<defs>{GOOD_IMG}</defs><use href="https://x/y.svg#a"/>')
        self.bad(f'<defs>{GOOD_IMG}</defs><use href="data:image/png;base64,{B64}"/>')
        self.bad('<defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient></defs><use href="#g"/>')
        self.bad(f'<defs>{GOOD_IMG}</defs><use href="#asset-a" x="3"/>')

    def test_xlink_and_src_still_blocked(self):
        self.bad(f'<defs>{GOOD_IMG.replace("href=", "src=")}</defs>')
        self.bad(f'<defs>{GOOD_IMG}</defs><path d="M0 0 L1 1" href="#asset-a"/>')

    def test_use_inside_defs_blocked(self):
        self.bad(f'<defs>{GOOD_IMG}<use href="#asset-a"/></defs>')


if __name__ == "__main__":
    unittest.main()
