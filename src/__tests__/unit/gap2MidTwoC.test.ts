import { expect, it } from "vitest";
import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  GAP2_MID_TWO_C,
  ORDER_CATALOG,
  ROAD_CATALOG,
} from "@/lib/middle/gap2/midTwoC";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r24.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, type GapProblem } from "../helpers/gapPage";

const catalogs = {
  "M2-140": ORDER_CATALOG,
  "M2-141": ROAD_CATALOG,
};
const ids = Object.keys(catalogs) as (keyof typeof catalogs)[];
describeGapPages(
  "중2-2 경우의 수와 삼각형",
  GAP2_MID_TWO_C,
  ids,
  Object.fromEntries(ids.map((id) => [id, catalogs[id].built().length])),
);

it.each(ids)("%s 등록과 적재 계획에 모든 꼴이 들어 있다", (id) => {
  const e = GAP2_MID_TWO_C.find((x) => x.rpmType === id)!;
  const target = plan.targets.find((t) => t.typeKeys.includes(e.key))!;
  const list = catalogs[id].built();
  for (const tag of new Set(list.map((x) => x.tag))) {
    const n = list.filter((x) => x.tag === tag).length;
    expect(n).toBeGreaterThanOrEqual(1);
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

type Point = { x: number; y: number; dot?: boolean };
type Drawing = {
  points: Record<string, Point>;
  segments: Record<string, string[] | { points: string[] }>;
};
function checkRoutes(content: string, { points, segments }: Drawing) {
  const adj = new Map<string, string[]>(),
    lengths = new Set<number>();
  for (const s of Object.values(segments)) {
    const [u, v] = Array.isArray(s) ? s : s.points;
    const dx = points[v].x - points[u].x,
      dy = points[u].y - points[v].y;
    expect(dx * dy).toBe(0);
    lengths.add(Math.round(Math.abs(dx + dy) * 100));
    const [a, b] = dx + dy > 0 ? [u, v] : [v, u];
    adj.set(a, [...(adj.get(a) ?? []), b]);
  }
  expect(lengths.size).toBe(1);
  function routes(v: string): string[][] {
    if (v === "B") return [["B"]];
    return (adj.get(v) ?? []).flatMap((k) => routes(k).map((xs) => [v, ...xs]));
  }
  const all = routes("A");
  let count = 0;
  for (const way of all) {
    expect(way).toContain("C");
    if (content.includes("반드시 $D$") && !way.includes("D")) continue;
    for (const back of all) {
      if (way.join() === back.join()) continue;
      if (content.includes("정확히 한 구간")) {
        const mid = way.indexOf("C");
        if (
          way.slice(0, mid).join() !== back.slice(0, mid).join() &&
          way.slice(mid).join() !== back.slice(mid).join()
        )
          continue;
      }
      count++;
    }
  }
  return count;
}
it("그림의 한 칸 길과 교점을 읽어 최단 왕복을 전부 만들고 길 하나를 지운다", () => {
  for (const { body } of ROAD_CATALOG.built()) {
    const graph = body.figureSpec as Drawing;
    const n = checkRoutes(body.content, graph);
    expect(Number(body.answer.replaceAll("$", ""))).toBe(n);
    const segments = { ...graph.segments };
    delete segments[Object.keys(segments)[0]!];
    expect(
      checkRoutes(body.content, { points: graph.points, segments }),
    ).not.toBe(n);
  }
});

function orderCount(c: string) {
  const lower = c.includes("보다 큰 홀수")
    ? Number(c.split("$보다 큰 홀수")[0].split("$").at(-1))
    : 0;
  let n = 0;
  for (let a = 1; a <= 6; a++)
    for (let b = 1; b <= 6; b++) {
      if ((a + b) % 2 !== Number(c.includes("홀수"))) continue;
      if (a + b <= lower) continue;
      if (
        c.includes("이상 클") ? a >= b + 3 : c.includes("a<b") ? a < b : a > b
      )
        n++;
    }
  return n;
}
it("모든 순서쌍을 세고 합의 홀짝이나 하한을 바꾼다", () => {
  for (const { body } of ORDER_CATALOG.built()) {
    const c = body.content,
      count = orderCount(c);
    expect(Number(body.answer.replaceAll("$", ""))).toBe(count);
    const odd = c.includes("홀수");
    expect(
      orderCount(
        c.includes("$7$보다")
          ? c.replace("$7$보다", "$9$보다")
          : c.replace(odd ? "홀수" : "짝수", odd ? "짝수" : "홀수"),
      ),
    ).not.toBe(count);
  }
});
