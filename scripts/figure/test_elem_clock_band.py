"""clocks 엔진 6차 B4 (2026-12-09) — 시계 아래 글 · 초에 따라 움직이는 바늘 · 시간 띠.

초3 1-5-4 f1 · 1-5-5 f1 · 1-5-6 f2. 새 키가 없으면 옛 시계 그대로(해시 시험은 따로).
"""
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import elementary  # noqa: E402

CLOCK = {"hour": 6, "minute": 55, "minuteTicks": True}


def render(**k):
    return elementary.render_elementary({"version": "elem-1", "kind": "clocks", **k})


def texts(svg):
    return {t: (float(x), float(y)) for x, y, t in re.findall(r'<text x="([\d.-]+)" y="([\d.-]+)"[^>]*>([^<]+)</text>', svg)}


class Caption(unittest.TestCase):
    def test_caption_lines_below_clock(self):
        svg = render(items=[{**CLOCK, "caption": ["들어간 시각", "오후 1시 54분"]}])
        t = texts(svg)
        cy = float(re.search(r'<circle cx="[\d.]+" cy="([\d.]+)" r="86"', svg).group(1))
        self.assertGreater(t["들어간 시각"][1], cy + 86)
        self.assertGreater(t["오후 1시 54분"][1], t["들어간 시각"][1])

    def test_arrow_false(self):
        two = [CLOCK, {**CLOCK, "hour": 7}]
        self.assertIn(">→<", render(items=two))
        self.assertNotIn(">→<", render(items=two, arrow=False))


class Smooth(unittest.TestCase):
    def test_minute_hand_moves_with_seconds(self):
        svg = render(items=[{"hour": 2, "minute": 0, "second": 38, "minuteTicks": True, "smooth": True}])
        lines = re.findall(r'<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" stroke="#111111" stroke-width="1.8"', svg)
        x1, y1, x2, y2 = map(float, lines[-1])
        self.assertGreater(x2, x1 + 0.5)       # 12 를 지나 조금 오른쪽
        self.assertLess(x2 - x1, (y1 - y2) * 0.12)   # 한 칸(6°) 안


class Band(unittest.TestCase):
    BAND = {"length": 60, "minor": 5, "marks": [
        {"at": 0, "label": "6시 50분"}, {"at": 5, "label": "6시 55분", "side": "above", "arrow": True},
        {"at": 10, "label": "7시", "tall": True}, {"at": 60, "label": "7시 50분"}],
        "shade": {"from": 5, "to": 55}, "brace": {"from": 5, "to": 55, "label": "50분"}, "note": "한 칸 5분"}

    def test_band_right_of_clock(self):
        svg = render(items=[{**CLOCK, "caption": ["시작한 시각"]}], band=self.BAND, bandSide="right")
        t = texts(svg)
        self.assertGreater(t["6시 50분"][0], 2 * 86)
        for k in ("6시 55분", "7시", "7시 50분", "50분", "한 칸 5분"):
            self.assertIn(k, t)
        self.assertLess(t["6시 55분"][1], t["50분"][1])    # 화살표 글이 중괄호 글 위
        self.assertEqual(svg.count("<polygon"), 1)          # 화살촉 하나

    def test_band_below(self):
        band = {"length": 143, "ends": "dot", "shade": {"from": 0, "to": 143}, "marks": [
            {"at": 0, "label": "1시 54분"}, {"at": 143, "label": "4시 17분"},
            {"at": 6, "label": "2시", "side": "above"}, {"at": 66, "label": "3시", "side": "above"},
            {"at": 126, "label": "4시", "side": "above"}]}
        svg = render(items=[CLOCK, {**CLOCK, "hour": 4}], arrow=False, band=band, bandSide="below")
        t = texts(svg)
        cy = float(re.search(r'<circle cx="[\d.]+" cy="([\d.]+)" r="86"', svg).group(1))
        self.assertGreater(t["2시"][1], cy + 86)
        self.assertLess(t["1시 54분"][0], t["2시"][0])

    def test_rejects(self):
        for bad in ({"band": {"length": 60, "marks": [{"at": 70, "label": "x"}]}},
                    {"band": {"length": 60, "shade": {"from": 30, "to": 10}}},
                    {"band": {"length": 60}, "bandSide": "left"},
                    {"band": {"length": 60, "marks": [], "bogus": 1}}):
            with self.assertRaises(ValueError):
                render(items=[CLOCK], **bad)


if __name__ == "__main__":
    unittest.main()


class Crowd(unittest.TestCase):
    def test_crowded_below_labels_stagger(self):
        svg = render(items=[CLOCK], band=Band.BAND)
        t = texts(svg)
        self.assertGreater(t["7시"][1], t["6시 50분"][1] + 10)   # 겹치면 한 줄 아래
        self.assertLess(t["7시 50분"][1], t["한 칸 5분"][1])
