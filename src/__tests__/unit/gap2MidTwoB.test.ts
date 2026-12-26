import { describe, expect, it } from "vitest";
import { collectDistinctVariants } from "@/lib/engine/variants";
import { GAP2_MID_TWO_B, PICK_CATALOG } from "@/lib/middle/gap2/midTwoB";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r23.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, type GapProblem } from "../helpers/gapPage";

const catalogs = { "M2-132": PICK_CATALOG };
const ids = Object.keys(catalogs) as (keyof typeof catalogs)[];
describeGapPages(
  "중2-2 보강",
  GAP2_MID_TWO_B,
  ids,
  Object.fromEntries(ids.map((id) => [id, catalogs[id].built().length])),
);

it.each(ids)("%s 등록과 적재 계획에 모든 꼴이 들어 있다", (id) => {
  const e = GAP2_MID_TWO_B.find((x) => x.rpmType === id)!;
  const target = plan.targets.find((t) => t.typeKeys.includes(e.key))!;
  const list = catalogs[id].built();
  for (const tag of new Set(list.map((x) => x.tag))) {
    const n = list.filter((x) => x.tag === tag).length;
    expect(n).toBeGreaterThanOrEqual(4);
    expect(n).toBeLessThanOrEqual(6);
  }
  expect(target.variants).toBe(list.length);
  expect(list.length).toBeLessThanOrEqual(12);
  const variants = collectDistinctVariants(
    (v) => generateMiddleProblem(e.key, plan.seedBase, v),
    target.variants,
  );
  expect(new Set(variants.map((v) => v.content))).toEqual(
    new Set(list.map((x) => x.body.content)),
  );
  const rows = buildTargetRows(target as Target, plan.seedBase);
  expect(rows.filter((r) => hasChoices(r.content))).toHaveLength(
    list.filter((x) => hasChoices(x.body.content) || x.body.distractors?.length)
      .length,
  );
  expect(rows).toHaveLength(
    list.length + list.filter((x) => x.body.distractors?.length).length,
  );
  for (const b of list) {
    expect(b.body.solution.split("\n").length).toBeLessThanOrEqual(9);
    expect(
      new Set([b.body.answer, ...(b.body.distractors ?? [])]),
    ).toHaveLength(1 + (b.body.distractors?.length ?? 0));
  }
});

// 순서를 무시하고 뽑은 결과를 하나씩 만들어 발문에 적힌 조건으로 거른다.
function subsets(n: number, k: number) {
  const sets: number[][] = [];
  function visit(first: number, taken: number[]) {
    if (taken.length === k) {
      sets.push(taken);
      return;
    }
    for (let i = first; i <= n; i++) visit(i + 1, [...taken, i]);
  }
  visit(1, []);
  return sets;
}
const numbers = (s: string) =>
  Array.from(s.matchAll(/\$(\d+)\$/g), (x) => Number(x[1]));
function readPick(c: string) {
  const ns = numbers(c);
  if (c.includes("나열할 때")) {
    const n = ns[1];
    const [k, a, other] = ns.slice(ns[2] === n ? 3 : 2);
    return subsets(n, k).filter((x) => {
      if (c.includes("가운데")) return x[2] === a;
      if (x[1] !== a) return false;
      if (c.includes("짝수")) return x.at(-1)! % 2 === 0;
      if (c.includes("네 번째")) return x[3] === other;
      return true;
    }).length;
  }
  if (c.includes("모임의 인원수")) {
    const people = Array.from({ length: 18 }, (_, i) => i + 3).filter(
      (n) => subsets(n - 1, ns[0]).length === ns[1],
    );
    expect(people).toHaveLength(1);
    return people[0];
  }
  if (c.includes("운영 위원")) {
    const [first, second] = [ns[1], ns[3]];
    return subsets(first + second, ns[5]).filter(
      (team) => !team.includes(1) && team.some((t) => t <= first),
    ).length;
  }
  if (c.includes("후보에서 빠졌다"))
    return subsets(ns[0], ns[2]).filter((team) =>
      team.every((t) => t > 1 + ns[1]),
    ).length;
  expect(c).toContain("함께 부대표");
  return subsets(ns[0], ns[1]).filter(
    (team) => !team.includes(1) && !(team.includes(2) && team.includes(3)),
  ).length;
}
it("정렬된 부분집합과 고정된 대표를 뺀 선출을 전수 조사한다", () => {
  for (const { body } of PICK_CATALOG.built()) {
    const key = readPick(body.content);
    expect(body.answer).toBe(`$${key}$`);
    const numeric = numbers(body.content);
    const idx = body.content.includes("나열할 때")
      ? numeric[1] === numeric[2]
        ? 4
        : 3
      : body.content.includes("운영 위원")
        ? 1
        : body.content.includes("인원수")
          ? 1
          : 0;
    const changed = numeric[idx] + (body.content.includes("인원수") ? 9 : 1);
    let p = 0;
    const other = body.content.replace(/\$(\d+)\$/g, (t) =>
      p++ === idx ? `$${changed}$` : t,
    );
    expect(readPick(other)).not.toBe(key);
  }
});
