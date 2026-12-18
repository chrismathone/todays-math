"""치수 배치 넓히기(engine-dims) 실물 확인 폴더를 꾸린다.

스캔 다시 그리기 묶음(읽기만)에서 gap-c 문항의 요청문을 `output/engine-dims-check/items/<코드>/` 로
베끼고, `render.ts` 가 읽는 `batch.json`(원본 그림 경로는 스캔 작업 폴더의 public 을 상대 경로로)을 쓴다.

    python scripts/figure/dims_check/setup_check.py <스캔 묶음 폴더> <gap 목록> [<원본 public 뿌리>]

이미 있는 `f<n>.json` 은 덮지 않는다(고친 요청문을 지키려고). 옛 요청문은 `f<n>.before.json`.
"""

from __future__ import annotations

import json
import os
import shutil
import sys


def main() -> None:
    batches, gap_file = sys.argv[1], sys.argv[2]
    public_root = sys.argv[3] if len(sys.argv) > 3 else os.path.join(
        os.path.dirname(os.path.dirname(batches.rstrip("/"))), "..", "public")
    here = os.getcwd()
    out = os.path.join(here, "output", "engine-dims-check")
    os.makedirs(os.path.join(out, "items"), exist_ok=True)
    wanted: dict[str, str] = {}
    for line in open(gap_file, encoding="utf-8"):
        parts = line.split()
        if len(parts) < 2:
            continue
        batch, rest = parts[0], parts[1]
        code = rest.split("|")[0]
        wanted[code] = batch
    items = []
    for code, batch in wanted.items():
        meta = json.load(open(os.path.join(batches, batch, "batch.json"), encoding="utf-8"))
        item = next((i for i in meta["items"] if i["problemCode"] == code), None)
        if item is None:
            print("없음", code)
            continue
        rel_public = os.path.relpath(os.path.abspath(public_root), os.path.join(here, "public"))
        item = dict(item)
        item["figureUrls"] = [os.path.join(rel_public, u.lstrip("/")) for u in item["figureUrls"]]
        items.append(item)
        src = os.path.join(batches, batch, "items", code)
        dst = os.path.join(out, "items", code)
        os.makedirs(dst, exist_ok=True)
        for name in os.listdir(src):
            if name.endswith(".json") and name.startswith("f") and name.count(".") == 1:
                target = os.path.join(dst, name)
                before = os.path.join(dst, name.replace(".json", ".before.json"))
                if not os.path.exists(before):
                    shutil.copyfile(os.path.join(src, name), before)
                if not os.path.exists(target):
                    shutil.copyfile(os.path.join(src, name), target)
            if name == "item.md":
                shutil.copyfile(os.path.join(src, name), os.path.join(dst, name))
    json.dump({"items": items}, open(os.path.join(out, "batch.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print(len(items), "문항")


if __name__ == "__main__":
    main()
