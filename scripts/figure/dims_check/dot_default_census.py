"""기본 치수선을 원본 꼴(`stroke: "dot"`)로 바꾸면 스캔 요청문 몇 건이 달라지나 — 리드 판단 자료.

    python scripts/figure/dims_check/dot_default_census.py output/engine-dims-bytes/specs

치수가 있는 요청문마다 그대로 · 모든 치수에 dot(inset 지움)을 입혀 각각 그려 본다.
제품 글자 폭(label_metrics)은 요청문에 들어 있는 것만 쓴다 — 거절 수는 어림이다.
"""

import glob
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from engine_path import ensure_on_path  # noqa: E402

ensure_on_path()
from core.figure_scene import render_figure_spec  # noqa: E402


def main() -> None:
    files = sorted(glob.glob(os.path.join(sys.argv[1], "*.json")))
    with_dims = both_ok = newly_rejected = already_rejected = rescued = 0
    rejected_codes = []
    for path in files:
        spec = json.load(open(path, encoding="utf-8"))
        dims = spec.get("dimensions") or {}
        if not dims:
            continue
        with_dims += 1
        dotted = json.loads(json.dumps(spec))
        for item in dotted["dimensions"].values():
            item.pop("inset", None)
            item["stroke"] = "dot"
        try:
            render_figure_spec(spec)
            old_ok = True
        except Exception:
            old_ok = False
        try:
            render_figure_spec(dotted)
            new_ok = True
        except Exception:
            new_ok = False
        if old_ok and new_ok:
            both_ok += 1
        elif old_ok:
            newly_rejected += 1
            rejected_codes.append(os.path.basename(path).split("__")[1])
        elif new_ok:
            rescued += 1
        else:
            already_rejected += 1
    print(f"요청문 {len(files)} · 치수 있음 {with_dims} · 둘 다 그려짐 {both_ok} · "
          f"dot 으로 새로 거절 {newly_rejected} · dot 으로 살아남 {rescued} · 둘 다 거절 {already_rejected}")
    print("새로 거절:", " ".join(sorted(set(rejected_codes))))


if __name__ == "__main__":
    main()
