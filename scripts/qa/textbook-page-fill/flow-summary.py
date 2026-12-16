"""Compare the previous ink census with the first page-flow print proof."""

from collections import Counter
import csv
import itertools
import json
from pathlib import Path
import re


ROOT = Path("output/pdf/textbook-page-fill-20261216")
ROLE_PAGES = {"conceptBlankTest", "unitIntro", "rest", "cover", "tableOfContents", "questionLog",
              "learningGuide", "learningPlan", "conceptIndex", "typeIndex"}
CONCEPT = {"dialogue", "concepts", "conceptStudy"}
RECALL = {"termRecall", "clozeRecall", "sentenceRecall"}


def boundary_counts(geometry):
    """Policy fences between saved parts also terminate a render chunk."""
    denied = Counter()
    for left, right in zip(geometry, geometry[1:]):
        if left["key"] == right["key"]:
            continue
        if not all(page.get("template", "").startswith("auto-lesson") for page in (left, right)):
            continue
        if re.sub(r"\.part-\d+$", "", left["key"]) != re.sub(r"\.part-\d+$", "", right["key"]):
            continue
        a, b = left["component"], right["component"]
        if a == b or a in ROLE_PAGES or b in ROLE_PAGES or b == "dialogue" or (a == "dialogue" and b != "dialogueCheck"):
            denied["protected"] += 1
        elif (a in CONCEPT and b in RECALL or b in CONCEPT and a in RECALL
              or a == "assessment" and b in CONCEPT | {"workedExamples"}
              or b == "assessment" and a in CONCEPT | {"workedExamples"}):
            denied["answer-visible"] += 1
    return denied


def main():
    after_dir = ROOT / "flow-on"
    failures = json.loads((after_dir / "failures-all.json").read_text())
    if failures:
        raise SystemExit(f"Unfinished flow cases: {failures!r}")
    geometries = json.loads((ROOT / "consult-geometry.json").read_text())
    with (ROOT / "pages.csv").open() as source:
        before = {case: list(rows) for case, rows in itertools.groupby(csv.DictReader(source), key=lambda row: row["caseId"])}
    print("| 표본 | 물리 쪽 전→후 | 50% 미만 전→후 | 합쪽 | 자리 부족 | 보호 경계 | 답 노출 |")
    print("|---|---:|---:|---:|---:|---:|---:|")
    totals = Counter()
    for case in geometries:
        case_id = case["id"]
        old = before[case_id]
        data = json.loads((after_dir / case_id / "manifest.json").read_text())
        new = data["pages"]
        decisions = Counter(data.get("pageFlowDecisions", {})) + boundary_counts(case["pages"])
        joined = sum(page.get("joinedHeadings", 0) for page in new)
        assert decisions["joined"] == joined
        old_short = sum(row["short"] == "true" for row in old)
        new_short = sum(page["fill"] < 50 for page in new)
        print(f'| {case_id} | {len(old)} → {len(new)} | {old_short} → {new_short} | {joined} | {decisions["space"]} | {decisions["protected"]} | {decisions["answer-visible"]} |')
        totals.update({"old": len(old), "new": len(new), "old_short": old_short, "new_short": new_short})
        totals.update(decisions)
    print(f'| 합계 | {totals["old"]} → {totals["new"]} | {totals["old_short"]} → {totals["new_short"]} | {totals["joined"]} | {totals["space"]} | {totals["protected"]} | {totals["answer-visible"]} |')


if __name__ == "__main__":
    main()
