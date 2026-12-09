"""base10 자유 배치 엔진 5차(2026-12-09, 초3 2-2) — 접시 무리 · 점선 자리 · 위 제목 · 넓은 라벨 자리."""
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "vendor", "figure-engine"))
import elementary  # noqa: E402


def draw(rows, **kw):
    return elementary.render_elementary({"version": "elem-1", "kind": "base10", "layout": "free", "rows": rows, **kw})


class Plates(unittest.TestCase):
    def test_plates_zone_title(self):
        svg = draw([[{"model": "ten", "count": 2}, {"model": "one", "count": 3, "zone": True}],
                    [{"model": "plate", "count": 3}]], title="제목")
        self.assertEqual(svg.count("<ellipse"), 6)
        self.assertIn('stroke-dasharray="4 3"', svg)
        self.assertIn(">제목<", svg)

    def test_labels_do_not_overlap(self):
        svg = draw([[{"model": "ten", "count": 2, "label": {"text": "십 모형", "side": "below"}},
                     {"model": "one", "count": 4, "label": {"text": "일 모형", "side": "below", "at": 1}}]])
        xs = [float(x) for x in re.findall(r'<text x="([\d.]+)"', svg)]
        self.assertEqual(len(xs), 2)
        self.assertGreater(xs[1] - xs[0], 13 * 3.2)  # 두 글 중심 사이가 «○ 모형» 한 폭보다 넓다

    def test_zone_and_ring_exclusive(self):
        with self.assertRaises(ValueError):
            draw([[{"model": "one", "count": 3, "zone": True, "ring": True}]])


if __name__ == "__main__":
    unittest.main()
