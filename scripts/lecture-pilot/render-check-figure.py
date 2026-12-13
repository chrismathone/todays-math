"""확인 문제에서 골라 둔 칠판 동작을 도형 엔진의 인쇄용 벡터로 옮긴다."""

import json
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "vendor" / "figure-engine"))
from core import figure_svg as ink
from core.figure_quality import MAX_VIEWBOX_SIDE, sanitize_svg

# 정본 네 곡선의 식과 정의역을 그대로 사용한다. 동작의 문자열을 실행하지 않는다.
CURVES = {
    "12-10*Math.cos(Math.PI*x/10)": lambda x: 12 - 10 * math.cos(math.pi * x / 10),
    "170*x/190": lambda x: 170 * x / 190,
    "170*Math.pow(x/190,2)": lambda x: 170 * (x / 190) ** 2,
    "170*Math.sqrt(x/190)": lambda x: 170 * math.sqrt(x / 190),
}


class Drawing:
    def __init__(self):
        self.parts = []
        self.bounds = []
        self.axes = {}

    def path(self, points, width=2.3, dash=False, close=False, gray=False):
        self.bounds.extend(points)
        svg = ink.curve_path(points, w=width, dash="10 7" if dash else None, close=close)
        self.parts.append(svg.replace('stroke="#000"', 'stroke="#888"') if gray else svg)

    def arrow(self, points, width=2.3):
        p, q = points[-2:]
        length = math.dist(p, q)
        dx, dy = (q[0] - p[0]) / length, (q[1] - p[1]) / length
        x, y = q
        arm = min(16, length * 0.27)
        self.path([(x - dx * arm - dy * arm / 2, y - dy * arm + dx * arm / 2),
                   q, (x - dx * arm + dy * arm / 2, y - dy * arm - dx * arm / 2)], width)

    def label(self, x, y, text, size, align="center"):
        if "\\" in text or "∴" in text:
            raise ValueError("풀이 판서 또는 별도 조판이 필요한 글이 그림에 들어 있습니다.")
        anchor = {"left": "start", "center": "middle", "right": "end"}[align]
        # 숫자, 라틴 문자, 한글 범위를 포함하도록 글상자에 여유를 둔다.
        w = size * sum(1 if ord(ch) > 0x2FF and ch != "−" else 0.65 for ch in text)
        left = x - {"start": 0, "middle": w / 2, "end": w}[anchor]
        self.bounds.extend([(left, y - size), (left + w, y + size * 0.3)])
        self.parts.append(ink.txt(x, y, text, fs=size, anc=anchor))

    def dot(self, x, y, radius):
        self.bounds.extend([(x - radius, y - radius), (x + radius, y + radius)])
        self.parts.append(ink.dot(x, y, radius))

    def project(self, axes, x, y):
        a = self.axes[axes]
        return a["ox"] + x * a["sx"], a["oy"] - y * a["sy"]

    def hatch(self, points, gap):
        levels = [x + y for x, y in points]
        c = min(levels) + gap / 2
        while c < max(levels):
            crosses = []
            for (x1, y1), (x2, y2) in zip(points, points[1:] + points[:1]):
                d1, d2 = x1 + y1 - c, x2 + y2 - c
                if (d1 < 0) != (d2 < 0):
                    crosses.append(x1 + (x2 - x1) * d1 / (d1 - d2))
            crosses.sort()
            for left, right in zip(crosses[::2], crosses[1::2]):
                if right - left > 6:
                    l, r = left + 2, right - 2
                    self.path([(l, c - l), (r, c - r)], width=1.3, gray=True)
            c += gap

    def add(self, a):
        kind = a["type"]
        if kind == "line":
            width = 2.3 * a.get("lw", 1)
            if a.get("arrow") and a.get("color"):
                width = max(width, 4.5)
            self.path(a["pts"], width, a.get("dash", False), a.get("closed", False),
                      gray=a.get("lw", 1) <= 0.5)
            if a.get("arrow"):
                self.arrow(a["pts"], width)
        elif kind == "arc":
            x, y, r = a["cx"], a["cy"], a["r"]
            ry = a.get("ry", r)
            start, end = a.get("a0", 0), a.get("a1", 360)
            if abs(end - start) == 360 and r == ry and not a.get("dash"):
                self.bounds.extend([(x - r, y - r), (x + r, y + r)])
                self.parts.append(ink.circ(x, y, r, w=2.3))
            else:
                count = max(12, math.ceil(abs(end - start) / 4))
                angles = [math.radians(start + (end - start) * i / count) for i in range(count + 1)]
                points = [(x + r * math.cos(v), y - ry * math.sin(v)) for v in angles]
                self.path(points, dash=a.get("dash", False))
        elif kind == "rightangle":
            x, y, size = a["x"], a["y"], a.get("s", 22)
            t1, t2 = math.radians(a["a1"]), math.radians(a["a2"])
            dx, dy = size * math.cos(t2), -size * math.sin(t2)
            p = (x + size * math.cos(t1), y - size * math.sin(t1))
            self.path([p, (p[0] + dx, p[1] + dy), (x + dx, y + dy)])
        elif kind == "hatch":
            self.hatch(a["pts"], a.get("gap", 14))
        elif kind == "axes":
            name = a["id"]
            self.axes[name] = a
            origin_x, origin_y = self.project(name, 0, 0)
            end_x, _ = self.project(name, a["xmax"], 0)
            _, end_y = self.project(name, 0, a["ymax"])
            segments = [
                [self.project(name, a["xmin"], 0), (end_x, origin_y)],
                [self.project(name, 0, a["ymin"]), (origin_x, end_y)],
            ]
            for points in segments:
                self.path(points)
                self.arrow(points)
            self.label(end_x + 8, origin_y + 33, a.get("xl", "x"), 28, "left")
            self.label(origin_x + 8, end_y + 10, a.get("yl", "y"), 28, "left")
            if a.get("o") is not False:
                dx, dy = a.get("o", [0, 0])
                self.label(origin_x - 30 + dx, origin_y + 33 + dy, "O", 28, "right")
        elif kind == "pt":
            self.dot(a["x"], a["y"], a.get("r", 5.5))
        elif kind == "dot":
            self.dot(*self.project(a["axes"], a["x"], a["y"]), 5.5)
        elif kind == "plot":
            fn = CURVES.get(a["fn"])
            if fn is None:
                raise ValueError("그래프의 식을 확인하고 지원 목록에 추가하세요.")
            xs = [a["from"] + (a["to"] - a["from"]) * i / 120 for i in range(121)]
            self.path([self.project(a["axes"], x, fn(x)) for x in xs], width=3)
        elif kind == "dash":
            self.path([self.project(a["axes"], *a[key]) for key in ("from", "to")], dash=True)
        elif kind == "label":
            x, y = self.project(a["axes"], a["x"], a["y"])
            self.label(x + a.get("dx", 0), y + a.get("dy", 0), a["text"], a.get("size", 38))
        elif kind == "write":
            if a.get("after"):
                raise ValueError("독립 위치가 있는 그림 글자만 옮길 수 있습니다.")
            self.label(a["x"], a["y"], a["text"], a.get("size", 44), a.get("align", "left"))
        else:
            raise ValueError(f"지원하지 않는 그림 동작 {kind}")

    def finish(self):
        xs, ys = zip(*self.bounds)
        x, y = math.floor(min(xs)) - 9, math.floor(min(ys)) - 9
        w, h = math.ceil(max(xs)) + 9 - x, math.ceil(max(ys)) + 9 - y
        inner = "".join(self.parts)
        scale = min(1.0, MAX_VIEWBOX_SIDE / max(w, h))
        return sanitize_svg(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w * scale:g} {h * scale:g}">'
                            f'<g transform="scale({scale:.9f})"><g transform="translate({-x} {-y})">'
                            f'{inner}</g></g></svg>')


def main():
    try:
        spec = json.load(sys.stdin)
        if spec["version"] != "board-check-1" or not 0 < len(spec["actions"]) <= 100:
            raise ValueError("칠판 그림 입력 형식과 동작 수를 확인하세요.")
        drawing = Drawing()
        for action in spec["actions"]:
            drawing.add(action)
        print(json.dumps({"svg": drawing.finish()}, ensure_ascii=False))
    except (ArithmeticError, KeyError, TypeError, ValueError) as error:
        print(json.dumps({"error": str(error)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
