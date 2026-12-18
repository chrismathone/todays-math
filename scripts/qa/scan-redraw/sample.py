"""스캔 그림 문항 재작도 시범 — 표본 100개를 **결정적으로** 뽑는다(원장님 2026-12-17).

    python3 scripts/qa/scan-redraw/sample.py <figure-problems.jsonl> <out.json>

① 무엇을 하나: 그림 조사본(`figure-problems.jsonl`)에서 `figureUrls` 가 있는 행(스캔 그림 문항)만 골라
   층(중1 · 중2 · 고등) × 어림 갈래(발문 낱말로 어림한 8갈래)로 나누고, 칸마다 md5(문항 코드) 차례로
   돌아가며 하나씩 뽑는다. 보기 그림(choiceFigureIndex 에 0 이 아닌 값) 문항은 따로 몇 개를 먼저 넣는다.
② 왜 낱말 어림인가: 갈래는 **고르게 뽑기 위한 것**일 뿐이다. 보고서의 갈래는 그림을 직접 보고 적은 것을 쓴다.
③ 무엇을 안 바꾸나: 아무것도. 읽기만 한다. 출력에는 문항 코드 · 층 · 어림 갈래 · 그림 경로만 적는다.
"""
from __future__ import annotations

import hashlib
import json
import sys

QUOTA = {"중1": 38, "중2": 37, "고등": 25}
CHOICE_QUOTA = {"중1": 3, "중2": 3, "고등": 1}

# 차례가 곧 우선순위다 — 앞 갈래의 낱말이 먼저 이긴다.
CATEGORIES: list[tuple[str, tuple[str, ...]]] = [
    ("입체", ("기둥", "뿔", "입체", "전개도", "회전체", "정육면체", "직육면체", "다면체", "겉넓이", "부피", "구의", "구를")),
    ("표", ("표는", "표를", "표에", "도수분포표", "줄기와 잎", "상대도수")),
    ("그래프", ("히스토그램", "다각형", "그래프", "함수", "산점도", "상자그림", "y=", "y =")),
    ("좌표", ("좌표", "x축", "y축", "수직선")),
    ("원", ("원 ", "원의", "원에", "원이", "원 O", "부채꼴", "호 ", "현 ", "접선", "원주각")),
    ("삼각형", ("삼각형",)),
    ("사각형", ("사각형", "평행사변형", "마름모", "사다리꼴", "직사각형", "정사각형")),
]


def guess_category(content: str) -> str:
    for name, words in CATEGORIES:
        if any(w in content for w in words):
            return name
    return "기타"


def md5(code: str) -> str:
    return hashlib.md5(code.encode("utf-8")).hexdigest()


def main() -> None:
    src, out = sys.argv[1], sys.argv[2]
    rows = []
    with open(src, encoding="utf-8") as fh:
        for line in fh:
            if not line.startswith("{"):
                continue
            row = json.loads(line)
            if row.get("figureUrls"):
                rows.append(row)
    rows.sort(key=lambda r: md5(r["problemCode"]))

    picked: list[dict] = []
    taken: set[str] = set()

    def take(row: dict, why: str) -> None:
        taken.add(row["problemCode"])
        picked.append({
            "problemCode": row["problemCode"],
            "layer": row["layer"],
            "unitGrade": row["unitGrade"],
            "questionType": row["questionType"],
            "guess": guess_category(row["content"]),
            "choiceFigure": any(i > 0 for i in row["choiceFigureIndex"]),
            "figureUrls": row["figureUrls"],
            "figureSourceMm": row["figureSourceMm"],
            "choiceFigureIndex": row["choiceFigureIndex"],
            "why": why,
        })

    for layer, quota in QUOTA.items():
        mine = [r for r in rows if r["layer"] == layer]
        for row in [r for r in mine if any(i > 0 for i in r["choiceFigureIndex"])][: CHOICE_QUOTA[layer]]:
            take(row, "보기 그림")
        buckets: dict[str, list[dict]] = {}
        for row in mine:
            if row["problemCode"] in taken:
                continue
            buckets.setdefault(guess_category(row["content"]), []).append(row)
        order = [name for name, _ in CATEGORIES] + ["기타"]
        cursor = {name: 0 for name in order}
        count = sum(1 for p in picked if p["layer"] == layer)
        while count < quota:
            moved = False
            for name in order:
                if count >= quota:
                    break
                bucket = buckets.get(name, [])
                if cursor[name] < len(bucket):
                    take(bucket[cursor[name]], "갈래 차례")
                    cursor[name] += 1
                    count += 1
                    moved = True
            if not moved:
                break

    with open(out, "w", encoding="utf-8") as fh:
        json.dump(picked, fh, ensure_ascii=False, indent=1)
    from collections import Counter
    print(len(picked), "문항 ·", sum(len(p["figureUrls"]) for p in picked), "그림")
    print(Counter((p["layer"], p["guess"]) for p in picked))


if __name__ == "__main__":
    main()
