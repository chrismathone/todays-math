"""수직선 범위 `ranges[].arrow` — 끝이 없는 쪽을 축 끝의 화살촉으로 잇는다(초5 2-1 이상 · 이하)."""
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import RANGE_INK, render_elementary  # noqa: E402

SVG = "{http://www.w3.org/2000/svg}"


def draw(**fields):
    spec = {"version": "elem-1", "kind": "numberLine", "min": 37, "max": 47, "tick": 1, "step": 5, **fields}
    return render_elementary(spec)


def heads(svg):
    root = ElementTree.fromstring(sanitize_svg(svg))
    return [p for p in root.iter(f"{SVG}polygon") if p.get("fill") == RANGE_INK]


class RangeArrowTest(unittest.TestCase):
    def test_right_ray_gets_head_past_axis_end(self):
        svg = draw(ranges=[{"from": 42, "to": None, "fromIn": True, "arrow": True}])
        (head,) = heads(svg)
        xs = [float(pt.split(",")[0]) for pt in head.get("points").split()]
        plain = ElementTree.fromstring(sanitize_svg(draw()))
        axis = next(plain.iter(f"{SVG}line"))
        self.assertGreater(max(xs), float(axis.get("x2")))

    def test_left_ray_points_left(self):
        svg = draw(ranges=[{"from": None, "to": 42, "toIn": False, "arrow": True}])
        (head,) = heads(svg)
        xs = [float(pt.split(",")[0]) for pt in head.get("points").split()]
        plain = ElementTree.fromstring(sanitize_svg(draw()))
        axis = next(plain.iter(f"{SVG}line"))
        self.assertLess(min(xs), float(axis.get("x1")))

    def test_without_arrow_is_unchanged(self):
        svg = draw(ranges=[{"from": 42, "to": None, "fromIn": True}])
        self.assertEqual(heads(svg), [])

    def test_arrow_needs_an_open_end(self):
        with self.assertRaises(ValueError):
            draw(ranges=[{"from": 40, "to": 44, "fromIn": True, "toIn": True, "arrow": True}])
        with self.assertRaises(ValueError):
            draw(ranges=[{"from": 40, "to": None, "fromIn": True, "arrow": "yes"}])

    def test_head_stays_inside_viewbox(self):
        svg = draw(ranges=[{"from": 42, "to": None, "fromIn": True, "arrow": True}])
        root = ElementTree.fromstring(sanitize_svg(svg))
        width = float(root.get("viewBox").split()[2])
        (head,) = heads(svg)
        xs = [float(pt.split(",")[0]) for pt in head.get("points").split()]
        self.assertLessEqual(max(xs), width)


if __name__ == "__main__":
    unittest.main()
