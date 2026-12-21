"""Compare the complete baseline and corrected audit outputs by canonical parameter."""

import argparse
import json
import subprocess
from collections import Counter
from functools import lru_cache
from pathlib import Path


def load(path):
    return {family["id"]: family for family in json.loads(path.read_text())}


def no_violations(family):
    return not any(family["violations"].values())


def editions_by_parameter(family):
    edition_map = {edition["key"]: edition for edition in family["cycle"]}
    assert len(edition_map) == len(family["cycle"]), family["id"]
    return edition_map


def impossible_order(cycle):
    size = len(cycle)
    for field in ("a", "b"):
        [(value, count)] = Counter(edition[field] for edition in cycle).most_common(1)
        if count * 2 > size:
            return {"field": field, "value": value, "count": count}

    can_follow = [
        [left["a"] != right["a"] and left["b"] != right["b"] for right in cycle]
        for left in cycle
    ]
    complete = (1 << size) - 1

    @lru_cache(maxsize=None)
    def has_cycle(seen, previous):
        if seen == complete:
            return can_follow[previous][0]
        return any(
            can_follow[previous][next_index]
            and not (seen & (1 << next_index))
            and has_cycle(seen | (1 << next_index), next_index)
            for next_index in range(1, size)
        )

    assert not has_cycle(1, 0)
    return {"exhaustedSearchStates": has_cycle.cache_info().misses}


def exact_values(value):
    if isinstance(value, dict):
        for key, entry in value.items():
            yield key
            yield from exact_values(entry)
    elif isinstance(value, list):
        for entry in value:
            yield from exact_values(entry)
    elif isinstance(value, str):
        yield value


def main():
    arguments = argparse.ArgumentParser(description=__doc__)
    arguments.add_argument("baseline", type=Path)
    arguments.add_argument("current", type=Path)
    arguments.add_argument("output", type=Path)
    args = arguments.parse_args()
    before = load(args.baseline)
    after = load(args.current)
    assert list(before) == list(after)
    assert all(no_violations(family) for family in after.values())
    scope = {key for key, family in before.items() if not no_violations(family)}
    assert len(scope) == 69
    assert {key for key in before if before[key] != after[key]} == scope
    stock_to_family = {}
    stats = {}
    editions = {}
    all_stocks = {
        edition["stock"]
        for family in before.values()
        for edition in family["cycle"]
    }
    new_stocks = set()
    for key, prior in before.items():
        if key not in scope:
            continue
        current = after[key]
        assert prior["version"] != current["version"], key
        baseline = editions_by_parameter(prior)
        revised = editions_by_parameter(current)
        assert baseline.keys() <= revised.keys(), key
        for params, edition in baseline.items():
            stock_to_family[edition["stock"]] = key
            assert all(
                edition[field] == revised[params][field]
                for field in ("stock", "digest", "draft", "raw", "a", "b")
            ), (key, params)
        added = [edition for params, edition in revised.items() if params not in baseline]
        for edition in added:
            stock = edition["stock"]
            assert stock not in all_stocks and stock not in new_stocks, (key, stock)
            new_stocks.add(stock)
        counts = {
            "count": len(baseline),
            "answers": len(prior["violations"]["a"]),
            "branches": len(prior["violations"]["b"]),
        }
        stats[key] = {
            "grade": prior["grade"],
            "before": counts,
            "after": {"count": len(revised), "answers": 0, "branches": 0},
            "addedByBranch": Counter(edition["b"] for edition in added),
            "whyOriginalCannotBeReordered": impossible_order(prior["cycle"]),
        }
        positions = {
            edition["key"]: position
            for position, edition in enumerate(current["cycle"])
        }
        editions[key] = {
            "previousVersion": prior["version"],
            "currentVersion": current["version"],
            "existing": [
                {
                    "oldPosition": position,
                    "newPosition": positions[edition["key"]],
                    **revised[edition["key"]],
                }
                for position, edition in enumerate(prior["cycle"])
            ],
            "new": [
                {"newPosition": positions[edition["key"]], **edition}
                for edition in added
            ],
        }
    paths = subprocess.check_output(["git", "ls-files", "docs"], text=True).splitlines()
    manifests = [
        path for path in paths
        if "manifest" in path.lower() and path.endswith(".json")
    ]
    matching_manifests = {}
    for filename in manifests:
        document = json.loads(Path(filename).read_text())
        matches = {
            stock_to_family.get(value, value)
            for value in exact_values(document)
            if value in stock_to_family or value in scope
        }
        if matches:
            matching_manifests[filename] = sorted(matches)
    output = {
        "families": len(before),
        "unchangedFamilies": len(before.keys() - scope),
        "baselineEditions": sum(len(family["cycle"]) for family in before.values()),
        "currentEditions": sum(len(family["cycle"]) for family in after.values()),
        "checkedExistingEditions": sum(len(family["existing"]) for family in editions.values()),
        "newEditions": len(new_stocks),
        "manifestsChecked": len(manifests),
        "matchingManifests": matching_manifests,
        "stats": stats,
        "editions": editions,
    }
    args.output.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
