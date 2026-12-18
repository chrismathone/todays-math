"""실물 확인용 요청문 고치기 — `f<n>.before.json` 에 치수 · 지시 화살표 덧칸을 얹어 `f<n>.json` 을 다시 쓴다.

    python scripts/figure/dims_check/apply_patches.py <patches.json>

patches.json: {"<코드>/f<n>": {"dimensions": {"<이름>": {덧칸 | null(지움)}}, "leaders": {...},
              "drop": {"<표>": ["<이름>", …]}, "set": {"<표>": {"<이름>": 값}}}}
치수 덧칸 값이 null 이면 그 칸을 지운다(예: "offset": null).
"""

import json
import os
import sys

ROOT = os.path.join(os.getcwd(), "output", "engine-dims-check", "items")
# 스캔 다시 그리기 묶음(읽기만) — `SCAN_BATCHES` 로 바꿀 수 있다.
SOURCE = os.environ.get(
    "SCAN_BATCHES",
    os.path.join(os.path.dirname(os.getcwd()), "scan-redraw", "output", "scan-redraw", "batches"))


def fitted_scale(code: str, fig: str, before: dict) -> float | None:
    import glob
    fits = os.path.join(os.path.dirname(ROOT), "fit-scales.json")
    if os.path.exists(fits):
        known = json.load(open(fits, encoding="utf-8")).get(f"{code}/{fig}")
        if known:
            return known
    for path in glob.glob(os.path.join(SOURCE, "*", "items", code, f"{fig}.final.json")):
        final = json.load(open(path, encoding="utf-8"))
        for name, raw in before.get("points", {}).items():
            got = final.get("points", {}).get(name)
            rx = raw[0] if isinstance(raw, list) else (raw.get("x") if isinstance(raw, dict) else None)
            gx = got[0] if isinstance(got, list) else (got.get("x") if isinstance(got, dict) else None)
            if isinstance(rx, (int, float)) and isinstance(gx, (int, float)) and abs(rx) > 1:
                k = gx / rx
                return None if abs(k - 1.0) < 1e-9 else round(k, 6)
    return None


def main() -> None:
    patches = json.load(open(sys.argv[1], encoding="utf-8"))
    for key, patch in patches.items():
        code, fig = key.split("/")
        before = json.load(open(os.path.join(ROOT, code, f"{fig}.before.json"), encoding="utf-8"))
        spec = json.loads(json.dumps(before))
        if spec.get("_scale") == "fit" and SOURCE:
            # «fit» 은 그려져야 배율을 맞춘다 — 거절되면 배율 1 로 남아 탐침과 갈린다.
            # 스캔 묶음에서 그때 맞춘 배율(최종 좌표 ÷ 날 좌표)을 숫자로 고정한다.
            k = fitted_scale(code, fig, before)
            if k:
                spec["_scale"] = k
        if "scale" in patch:  # 배율을 손으로 정한다(그 까닭은 patches.json 의 "why" 에)
            spec["_scale"] = patch["scale"]
        for name, extra in patch.get("dimensions", {}).items():
            dims = spec.setdefault("dimensions", {})
            if extra is None:
                dims.pop(name, None)
                continue
            target = dims.setdefault(name, {})
            for k, v in extra.items():
                if v is None:
                    target.pop(k, None)
                else:
                    target[k] = v
        for table, names in patch.get("drop", {}).items():
            for name in names:
                spec.get(table, {}).pop(name, None)
        for table, items in patch.get("set", {}).items():
            spec.setdefault(table, {}).update(items)
        if "leaders" in patch:
            spec.setdefault("leaders", {}).update(patch["leaders"])
        json.dump(spec, open(os.path.join(ROOT, code, f"{fig}.json"), "w", encoding="utf-8"),
                  ensure_ascii=False)
        print("고침", key)


if __name__ == "__main__":
    main()
