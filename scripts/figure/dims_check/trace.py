"""치수 배치가 어느 줄의 충돌 검사에서 막히는지 찍는다(조사용 — 엔진을 고치지 않는다).

    python scripts/figure/dims_check/trace.py <요청문.json> '<치수 덧칸 json>' <치수 이름>
"""

import collections
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from engine_path import ensure_on_path  # noqa: E402

ensure_on_path()
import core.figure_scene as fs  # noqa: E402

spec = json.load(open(sys.argv[1], encoding="utf-8"))
spec.pop("_scale", None)
spec["dimensions"][sys.argv[3]].update(json.loads(sys.argv[2]))
hits = collections.Counter()
for fname in ("_polyline_intersects_segment", "_segment_intersects_box", "_polylines_intersect",
              "_polyline_intersects_box", "_box_intersects_circle"):
    original = getattr(fs, fname)

    def wrapped(*args, _o=original, _n=fname):
        result = _o(*args)
        if result:
            frame = sys._getframe(1)
            if frame.f_code.co_name == "_dimension_layout":
                hits[(_n, frame.f_lineno)] += 1
        return result
    setattr(fs, fname, wrapped)
try:
    fs.compile_figure_spec(spec).resolve()
    print("통과")
except Exception as exc:  # noqa: BLE001
    print(exc)
for (name, line), count in sorted(hits.items(), key=lambda kv: kv[0][1]):
    print(line, name, count)
