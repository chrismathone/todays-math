import { describe, expect, it } from "vitest";
import { collectDistinctVariants } from "@/lib/engine/variants";
import { GAP2_MID_STAT, SPREAD_CATALOG } from "@/lib/middle/gap2/midStat";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r22.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, type GapProblem } from "../helpers/gapPage";

const catalogs = { "M3-174": SPREAD_CATALOG };
const ids = Object.keys(catalogs) as (keyof typeof catalogs)[];
describeGapPages(
  "중3 통계",
  GAP2_MID_STAT,
  ids,
  Object.fromEntries(ids.map((id) => [id, catalogs[id].built().length])),
);

it.each(ids)("%s 등록과 적재 계획에 모든 꼴이 들어 있다", (id) => {
  const e = GAP2_MID_STAT.find((x) => x.rpmType === id)!;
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
  expect(rows.filter((r) => hasChoices(r.content))).toHaveLength(list.length);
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

type Table = { headers: string[]; rows: string[][] };
function spread(p: GapProblem) {
  const fig = p.figureSpec as Table;
  const { headers, rows } = p.content.includes("옳은")
    ? {
        headers: ["자료", ...fig.rows.map((r) => r[0])],
        rows: [1, 2].map((i) => [fig.headers[i], ...fig.rows.map((r) => r[i])]),
      }
    : fig;
  const data = rows.map((row) =>
    Object.fromEntries(
      headers.slice(1).map((h, i) => [h.split("(")[0], Number(row[i + 1])]),
    ),
  );
  const [a, b] = data;
  const variance = (d: Record<string, number>) =>
    d["분산"] ??
    d["편차의 제곱의 평균"] ??
    d["편차의 제곱의 합"] / d["자료의 개수"];
  if (p.content.includes("옳은")) {
    expect(a.평균).not.toBe(b.평균);
    const x = Math.sqrt(variance(a)),
      y = Math.sqrt(variance(b));
    return p.content
      .split("\n")
      .filter(
        (l) => l.endsWith("산포도가 같다.") && l.includes(`$${x}$`) && x === y,
      )
      .map((l) => l[0])
      .join("");
  }
  expect(a.평균).toBe(b.평균);
  // 전체 분산에서 각 집단 분산까지의 거리는 자료 수에 반비례한다.
  const upper = variance(b);
  const result = upper - (upper - variance(a)) / (1 + b.인원수 / a.인원수);
  return `$${Math.round(result * 100) / 100 + (p.content.includes("평균과 분산의 합") ? a.평균 : 0)}$`;
}

describe("평균과 산포도", () => {
  it("표만 읽어 다시 풀고 편차의 제곱에 관한 조건을 바꿔 본다", () => {
    const shapes = new Set<string>();
    for (const { body } of SPREAD_CATALOG.built()) {
      expect(spread(body)).toBe(body.answer);
      const t = structuredClone(body.figureSpec) as Table;
      const row = t.rows.at(-1)!;
      const col = row.length - 1;
      row[col] = String(Number(row[col]) + 4);
      expect(spread({ ...body, figureSpec: t })).not.toBe(body.answer);
      const values = (body.figureSpec as Table).rows.map((r) =>
        r.slice(1).map(Number),
      );
      shapes.add(
        values.length === 3
          ? values.map(([a, b]) => a / b).join()
          : [values[0][0] / values[1][0], values[0][2] / values[1][2]].join(),
      );
    }
    expect(shapes.size).toBe(8);
  });
});
