"""FigureSpec 여러 장 → SVG. **JSON Lines: stdin 한 줄 = 스펙 하나, stdout 한 줄 = 답 하나.**

`render_spec.py` 와 같은 엔진 · 같은 정제기를 부른다. 다른 점은 파이썬과 엔진을 **한 번만** 띄운다는 것뿐이다
(문항마다 띄우면 한 장에 0.3초 — 대량 준비에서는 그 기동이 거의 전부다). 준비 도구 전용이고 앱은 쓰지 않는다.
`scripts/qa/bank/double/figures.ts` 가 부르고, 표본을 `renderFigureSpec` 과 바이트로 견준다.
"""

from __future__ import annotations

import io
import json
import os
import sys

from engine_path import engine_root


def main() -> None:
    sys.stdin = io.TextIOWrapper(sys.stdin.buffer, encoding="utf-8")
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
    sys.path.insert(0, engine_root())
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from core.figure_quality import sanitize_svg
    from core.figure_scene import render_figure_spec
    from elementary import render_elementary
    from graph_scene import render_graph

    for line in sys.stdin:
        try:
            spec = json.loads(line)
            version = spec.get("version")
            if version == "graph-1":
                svg = render_graph(spec)
            elif version == "elem-1":
                svg = render_elementary(spec)
            else:
                svg = render_figure_spec(spec)
            out = {"svg": sanitize_svg(svg)}
        except Exception as exc:
            out = {"error": f"{type(exc).__name__}: {str(exc)[:200]}"}
        sys.stdout.write(json.dumps(out, ensure_ascii=False) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
