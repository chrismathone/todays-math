"""Compare the two page-flow proofs without changing either set of PDFs."""

from collections import Counter
import json
from pathlib import Path


ROOT = Path("output/pdf/textbook-page-fill-20261216")
FIRST = ROOT / "flow-on"
SECOND = ROOT / "flow-on-pairs"


def read_summary(directory):
    if failures := json.loads((directory / "failures-all.json").read_text()):
        raise SystemExit(f"Incomplete cases: {failures}")
    return {
        manifest.parent.name: json.loads(manifest.read_text())["pages"]
        for manifest in sorted(directory.glob("*/manifest.json"))
    }


def metrics(pages):
    return Counter({
        "pages": len(pages),
        "short": sum(page["fill"] < 50 for page in pages),
        "joins": sum(page.get("joinedHeadings", 0) for page in pages),
        "front": sum({"learningGuide", "learningPlan"}.issubset(page["components"]) for page in pages),
        "back": sum({"conceptIndex", "typeIndex"}.issubset(page["components"]) for page in pages),
    })


def display(label, old, new):
    print(f"| {label} | {old['pages']} → {new['pages']} | {old['short']} → {new['short']} | {old['joins']} → {new['joins']} | {new['front']} | {new['back']} |")


def main():
    before, after = read_summary(FIRST), read_summary(SECOND)
    assert before.keys() == after.keys() and len(before) == 18
    total_1, total_2, all_1, all_2 = (Counter() for _ in range(4))
    print("| 표본 | 물리 쪽 | 50% 미만 | 이어 실린 경계 | 안내·계획 | 개념·유형 색인 |")
    print("|---|---:|---:|---:|---:|---:|")
    for case, pages in before.items():
        old, new = metrics(pages), metrics(after[case])
        total_1.update(old)
        total_2.update(new)
        if case.startswith("g"):
            all_1.update(old)
            all_2.update(new)
        if old != new:
            display(case, old, new)
    display("전 구성 12건", all_1, all_2)
    display("전체 18건", total_1, total_2)


if __name__ == "__main__":
    main()
