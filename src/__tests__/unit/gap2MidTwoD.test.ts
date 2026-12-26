import { expect, it } from "vitest";
import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  GAP2_MID_TWO_D,
  TRAPEZOID_CATALOG,
  BIG_CATALOG,
  PARALLEL_CATALOG,
  RHOMBUS_CATALOG,
} from "@/lib/middle/gap2/midTwoD";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r25.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages } from "../helpers/gapPage";

const catalogs = {
  "M2-147": TRAPEZOID_CATALOG,
  "M2-148": BIG_CATALOG,
  "M2-149": PARALLEL_CATALOG,
  "M2-150": RHOMBUS_CATALOG,
};
const ids = Object.keys(catalogs) as (keyof typeof catalogs)[];
describeGapPages(
  "중2-2 도형 D",
  GAP2_MID_TWO_D,
  ids,
  Object.fromEntries(ids.map((id) => [id, catalogs[id].built().length])),
);

it.each(ids)("%s 등록과 적재 계획에 모든 꼴이 들어 있다", (id) => {
  const e = GAP2_MID_TWO_D.find((x) => x.rpmType === id)!;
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

function diamond(c: string, g: Drawing) {
  const p = g.points;
  for (const k of ["BC", "CD", "DA", "AE", "BE"])
    expect(lengthOf(p[k[0]], p[k[1]])).toBeCloseTo(lengthOf(p.A, p.B), 4);
  for (const [u, v] of ["AB", "BC", "CD", "DA"])
    expect(
      (p[v].x - p[u].x) * (p.E.y - p[u].y) -
        (p[v].y - p[u].y) * (p.E.x - p[u].x),
    ).toBeLessThan(0);
  const a = measured(p, "DAB"),
    d = measured(p, "ADE") - measured(p, "BCE");
  const [n, m] = shown(c);
  if (c.includes("만큼")) {
    expect(d).toBeCloseTo(n, 4);
    return a;
  }
  if (c.includes(":")) expect(a / measured(p, "ABC")).toBeCloseTo(n / m, 4);
  else expect(a).toBeCloseTo(n, 4);
  return Math.abs(d);
}
it("정삼각형의 내부 위치와 마름모의 네 변, 두 밑각의 차를 다시 재고 각이나 비를 바꾼다", () => {
  for (const { body } of RHOMBUS_CATALOG.built()) {
    const g = body.figureSpec as Drawing;
    expect(diamond(body.content, g)).toBeCloseTo(shown(body.answer)[0], 4);
    expect(() => diamond(body.content.replace(/\d+/, "6"), g)).toThrow();
  }
});

function readAngles(c: string, g: Drawing) {
  const conditions = [...c.matchAll(/angle ([A-Z]{3})=(\d+)\^/g)];
  expect(conditions.length).toBeGreaterThan(0);
  for (const [, k, n] of conditions)
    expect(measured(g.points, k)).toBeCloseTo(Number(n), 4);
  return measured(g.points, c.match(/angle ([A-Z]{3})\$의 크기/)![1]);
}
it("등변사다리꼴 대각선과 보조선의 방향, 수치, 바깥쪽 점을 그림과 대조한다", () => {
  for (const { body } of PARALLEL_CATALOG.built()) {
    const g = body.figureSpec as Drawing,
      p = g.points;
    expect(p.A.y).toBe(p.B.y);
    expect(p.C.x).toBeLessThan(p.E.x);
    expect(measured(p, "DCE")).toBeCloseTo(180, 3);
    expect(p.C.x - p.A.x).toBeCloseTo(p.E.x - p.B.x, 4);
    expect(p.C.y - p.A.y).toBeCloseTo(p.E.y - p.B.y, 4);
    expect(lengthOf(p.A, p.D)).toBeCloseTo(lengthOf(p.B, p.C), 5);
    expect(readAngles(body.content, g)).toBeCloseTo(shown(body.answer)[0], 4);
    expect(() => readAngles(body.content.replace(/\d+/, "19"), g)).toThrow();
  }
});

const twiceArea = (a: Point, b: Point, c: Point) =>
  Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
function bigArea(content: string, g: Drawing) {
  const { A, B, C, D, E, F, P, Q } = g.points;
  for (const key of ["AEB", "DFC", "DEP", "AFQ", "PBC", "BCQ"])
    expect(measured(g.points, key)).toBeCloseTo(180, 3);
  expect(lengthOf(A, E)).toBeCloseTo(lengthOf(E, B), 4);
  expect(lengthOf(D, F)).toBeCloseTo(lengthOf(F, C), 4);
  const whole = twiceArea(A, B, C) * 2;
  const large = twiceArea(A, P, Q);
  const [a] = shown(content);
  if (content.includes("넓이의 차"))
    return (whole * a) / (large - twiceArea(A, E, F));
  const joined = whole - twiceArea(A, F, D);
  return ((content.includes("겹치") ? joined : large) * a) / whole;
}
it("실제 중점과 연장선을 검산하고 좌표로 겹친 부분을 따로 구한다", () => {
  for (const { body } of BIG_CATALOG.built()) {
    const image = body.figureSpec as Drawing;
    const result = bigArea(body.content, image);
    expect(result).toBeCloseTo(shown(body.answer)[0], 4);
    expect(bigArea(body.content.replace(/\d+/, "13"), image)).not.toBeCloseTo(
      result,
    );
  }
});

function measured(points: Record<string, Point>, key: string) {
  return angleAt(points[key[0]], points[key[1]], points[key[2]]);
}
const lengthOf = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const scalar = (a: Point, b: Point, c: Point) =>
  (a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y);

function angleAt(a: Point, b: Point, c: Point) {
  return (
    (Math.acos(
      Math.max(
        -1,
        Math.min(1, scalar(a, b, c) / (lengthOf(a, b) * lengthOf(c, b))),
      ),
    ) *
      180) /
    Math.PI
  );
}
function shown(t: string) {
  return (t.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
}
type Point = { x: number; y: number; dot?: boolean };
type Drawing = {
  points: Record<string, Point>;
  segments: Record<string, string[] | { points: string[] }>;
};

function checkLeg(c: string, graph: Drawing) {
  const { A, B, C, D, E, F, O } = graph.points;
  const val = shown(c),
    k =
      (c.includes("넓이") ? val[1] : val.at(c.includes("둘레") ? -2 : -1)!) /
      lengthOf(A, D);
  const len = (p: Point, q: Point) => k * lengthOf(p, q);
  expect(len(A, D)).toBeCloseTo(len(B, C), 4);
  expect(A.y).toBe(B.y);
  expect(C.y).toBe(D.y);
  expect(measured(graph.points, "AOB")).toBeCloseTo(90, 4);
  expect(measured(graph.points, "AEO")).toBeCloseTo(90, 4);
  for (const triple of ["AED", "BFC", "EOF", "AOC", "BOD"])
    expect(measured(graph.points, triple)).toBeCloseTo(180, 3);
  if (c.includes("넓이"))
    expect((len(A, O) * len(O, D)) / 2).toBeCloseTo(val[0], 2);
  else if (c.includes("둘레")) {
    expect(len(A, D) + len(A, O) + len(O, D)).toBeCloseTo(val[0], 4);
    expect(len(O, D) - len(A, O)).toBeCloseTo(val[2], 4);
  } else {
    expect(len(A, O)).toBeCloseTo(val[0], 4);
    expect(len(D, O)).toBeCloseTo(val[1], 4);
  }
  return len(E, F);
}
it("수선의 발이 두 옆변 안에 있는지와 넓이·둘레를 재고 첫 수치를 바꾼다", () => {
  for (const { body } of TRAPEZOID_CATALOG.built()) {
    const g = body.figureSpec as Drawing;
    expect(checkLeg(body.content, g)).toBeCloseTo(shown(body.answer)[0], 4);
    expect(() => checkLeg(body.content.replace(/\d+/, "32"), g)).toThrow();
  }
});
