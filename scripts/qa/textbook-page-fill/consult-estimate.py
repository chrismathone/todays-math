"""Report disjoint whole merges and independent partial starts from legacy placements."""

import csv
import itertools
import json
import re
from collections import Counter
from pathlib import Path


OUTPUT = Path("output/pdf/textbook-page-fill-20261216")
HARD = {"cover", "tableOfContents", "questionLog", "unitIntro", "rest", "conceptBlankTest"}
FRONT_BACK = {"learningGuide", "learningPlan", "conceptIndex", "typeIndex"}
ELECTIVE_PAIRS = {("learningGuide", "learningPlan"), ("conceptIndex", "typeIndex")}
GAP = 4


def eligible(left, right, policy):
    a, b = left["component"], right["component"]
    if a in HARD or b in HARD or a == b or b == "dialogue":
        return False
    if a in FRONT_BACK or b in FRONT_BACK:
        return policy == "all" and (a, b) in ELECTIVE_PAIRS
    if a == "dialogue" and b != "dialogueCheck":
        return False
    if not left["template"].startswith("auto-lesson") or not right["template"].startswith("auto-lesson"):
        return False
    if policy == "section":
        return left["key"] == right["key"]
    return re.sub(r"\.part-\d+$", "", left["key"]) == re.sub(r"\.part-\d+$", "", right["key"])


def can_start(page, space, minimum_rows):
    # Two columns sharing a y-coordinate form one row. The prototype leaves
    # paired groups untouched here, since their members have overlapping boxes.
    if any(block.get("node") == "exampleGroup" for block in page["placements"]):
        return False
    body = [block for block in page["placements"] if block["kind"] != "heading"]
    rows = [list(group) for _, group in itertools.groupby(body, key=lambda block: block["y"])]
    if len(rows) < minimum_rows:
        return False
    last = rows[minimum_rows - 1]
    if any(block["keep"] for block in last):
        if len(rows) == minimum_rows:
            return False
        last = rows[minimum_rows]
    return max(block["y"] + block["h"] for block in last) - page["top"] <= space


def estimate(pages, policy, metric, threshold, minimum_rows):
    groups = [list(run) for _, run in itertools.groupby(pages, key=lambda p: (p["key"], p["component"]))]
    counts = Counter({"eligible": 0, "whole": 0, "shortWhole": 0, "partialStarts": 0, "shortPartialStart": 0})
    component_pairs = Counter()
    used = set()
    for left_run, right_run in zip(groups, groups[1:]):
        left, right = left_run[-1], right_run[0]
        if not eligible(left, right, policy):
            continue
        counts["eligible"] += 1
        body_h = left["bottom"] - left["top"]
        bottom = metric(left)
        space = left["bottom"] - bottom - GAP
        whole = len(right_run) == 1 and metric(right) - right["top"] <= space
        if whole and left["page"] not in used and right["page"] not in used:
            used.update((left["page"], right["page"]))
            counts["whole"] += 1
            mixed_ink_reach = bottom + GAP + ink_bottom(right) - right["top"]
            # Existing short right pages go away. A short left page is resolved
            # only if the merged right ink reaches halfway down its body.
            counts["shortWhole"] += int(right["short"])
            left_ink_start = ink_bottom(left) - body_h * left["fill"] / 100
            counts["shortWhole"] += int(left["short"] and mixed_ink_reach - left_ink_start >= .5 * body_h)
            component_pairs[(left["component"], right["component"])] += 1
        elif not whole and (left["bottom"] - bottom) >= threshold * body_h and can_start(right, space, minimum_rows):
            counts["partialStarts"] += 1
            counts["shortPartialStart"] += int(left["short"])
    return counts, component_pairs


def layout_bottom(page):
    return max(
        block["y"] + (
            max(block["h"], 102)
            if block["kind"] == "text" and block.get("node") == "exampleGroup"
            else block["h"]
        )
        for block in page["placements"]
    )


def ink_bottom(page):
    return page["top"] + (page["bottom"] - page["top"]) * page["reach"] / 100


def main():
    geometry = json.loads((OUTPUT / "consult-geometry.json").read_text())
    with (OUTPUT / "pages.csv").open() as source:
        census = {(row["caseId"], int(row["page"])): row for row in csv.DictReader(source)}
    for case in geometry:
        for page in case["pages"]:
            row = census[(case["id"], page["page"])]
            assert (page["component"], page["section"]) == (row["component"], row["section"])
            page.update(reach=float(row["reach"]), short=row["short"] == "true", fill=float(row["fill"]))
    all_cases = [case for case in geometry if case["id"].startswith("g")]
    assert sum(len(case["pages"]) for case in all_cases) == 863
    assert sum(page["short"] for case in all_cases for page in case["pages"]) == 357
    for policy, metric, threshold, min_rows in [
        ("section", ink_bottom, .5, 1),
        ("section", layout_bottom, .5, 1),
        ("section", layout_bottom, .5, 2),
        ("lesson", layout_bottom, .5, 2),
        ("all", ink_bottom, .5, 1),
        ("all", layout_bottom, .5, 1),
        ("all", layout_bottom, .5, 2),
        ("all", layout_bottom, .4, 2),
        ("all", layout_bottom, .6, 2),
    ]:
        counts, pairs = Counter(), Counter()
        for case in all_cases:
            result, component_pairs = estimate(case["pages"], policy, metric, threshold, min_rows)
            counts.update(result)
            pairs.update(component_pairs)
        print(policy, metric.__name__, threshold, min_rows, dict(counts), dict(pairs) if policy == "all" and threshold == .5 and min_rows == 2 else "")
    for case in geometry:
        if case["id"] in {"practice-14", "practice-2", "practice-scarce"}:
            for page in case["pages"]:
                occupied = layout_bottom(page)
                print(case["id"], page["page"], f'fill={page["fill"]:.1f} ink-end={ink_bottom(page):.1f} layout-end={occupied:.1f} free={page["bottom"] - occupied:.1f}', page["placements"])
        if case["id"] in {"recommended-short", "recommended-many", "recommended-scarce"}:
            counts, pairs = estimate(case["pages"], "all", layout_bottom, .5, 2)
            print(case["id"], dict(counts), dict(pairs))


if __name__ == "__main__":
    main()
