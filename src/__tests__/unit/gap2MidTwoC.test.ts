import { expect, it } from "vitest";
import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  GAP2_MID_TWO_C,
  ORDER_CATALOG,
  ROAD_CATALOG,
  KITE_CATALOG,
  BISECT_CATALOG,
  FOOT_CATALOG,
  CENTERS_CATALOG,
  TWO_CENTERS_CATALOG,
} from "@/lib/middle/gap2/midTwoC";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r24.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages } from "../helpers/gapPage";

const catalogs = {
  "M2-140": ORDER_CATALOG,
  "M2-141": ROAD_CATALOG,
  "M2-142": KITE_CATALOG,
  "M2-143": BISECT_CATALOG,
  "M2-144": FOOT_CATALOG,
  "M2-145": CENTERS_CATALOG,
  "M2-146": TWO_CENTERS_CATALOG,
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
    for (const line of b.body.solution.split("\n")) {
      expect(line.split("$").length % 2, line).toBe(1);
      expect(line.replace(/\$[^$]*\$/g, ""), line).not.toContain("\\");
    }
    expect(b.body.solution.split("\n").length).toBeLessThanOrEqual(9);
    expect(
      new Set([b.body.answer, ...(b.body.distractors ?? [])]),
    ).toHaveLength(1 + (b.body.distractors?.length ?? 0));
  }
});

it("주사위 네 문항과 왕복 두 문항, 각의 비 문항을 단답으로 두고 적재 행과 난도를 대조한다", () => {
  const group = Object.values(catalogs).flatMap((c) => c.built());
  const rows = plan.targets.flatMap((t) =>
    buildTargetRows(t as Target, plan.seedBase),
  );
  expect(rows).toHaveLength(35);
  expect(rows.filter((r) => hasChoices(r.content))).toHaveLength(13);
  expect(group.filter((p) => p.body.difficulty === "심화하")).toHaveLength(9);
  for (const { body } of ORDER_CATALOG.built()) {
    expect(body.distractors).toEqual([]);
    expect(body.difficulty).toBe(
      body.content.includes("$a>b$일") && !body.content.includes("$7$")
        ? "기본"
        : "응용",
    );
  }
  for (const { body } of ROAD_CATALOG.built()) {
    if ([306, 552].includes(shown(body.answer)[0]))
      expect(body.distractors).toEqual([]);
    if (body.content.includes("정확히"))
      expect(body.content).not.toContain("일부 길");
  }
  for (const { body } of CENTERS_CATALOG.built()) {
    if (body.content.includes(":")) expect(body.distractors).toEqual([]);
    else
      for (const s of body.distractors ?? [])
        expect(shown(s)[0]).toBeGreaterThan(90);
  }
});

it("서로 다른 두 중심과 합동인 삼각형의 조건을 되읽고 밑각을 바꾼다", () => {
  const { body } = TWO_CENTERS_CATALOG.built()[0]!;
  const { points: p } = body.figureSpec as Drawing;
  const ang = (k: string) => measured(p, k);
  expect(lengthOf(p.O, p.I)).toBeGreaterThan(1);
  expect(ang("BOC")).toBeCloseTo(180, 3);
  for (const k of ["B", "C"])
    expect(lengthOf(p.O, p[k])).toBeCloseTo(lengthOf(p.O, p.A), 5);
  for (const [a, b] of [
    ["BAI", "IAC"],
    ["ABI", "IBC"],
    ["BCI", "ICA"],
  ])
    expect(ang(a)).toBeCloseTo(ang(b), 4);
  expect(ang("ABC")).toBeCloseTo(shown(body.content)[0], 4);
  expect(ang("ABC")).not.toBeCloseTo(
    shown(body.content.replace("30", "35"))[0],
    4,
  );
  expect(ang("IOC")).toBeCloseTo(shown(body.answer)[0], 4);
});

it("세 중심에서 각각 해당 세 꼭짓점까지 거리를 맞추고 주어진 각이나 비를 바꾼다", () => {
  for (const { body } of CENTERS_CATALOG.built()) {
    const { points: p } = body.figureSpec as Drawing;
    for (const [o, tri] of [
      ["O", "ABC"],
      ["P", "ABD"],
      ["Q", "ACD"],
    ]) {
      for (const v of tri)
        expect(lengthOf(p[o], p[v])).toBeCloseTo(lengthOf(p[o], p.A), 4);
    }
    expect(measured(p, "AOD")).toBeCloseTo(180, 3);
    const verify = (c: string) => {
      const beta = measured(p, "ABC"),
        gamma = measured(p, "BCA");
      for (const [, k, n] of c.matchAll(/angle ([A-Z]{3})=(\d+)\^/g))
        expect(measured(p, k)).toBeCloseTo(Number(n), 4);
      if (c.includes(":")) {
        const [, first, second] = c.match(/=(\d+):(\d+)/)!;
        expect(beta / gamma).toBeCloseTo(Number(first) / Number(second), 4);
        expect(measured(p, "POQ")).toBeCloseTo(shown(c)[0], 4);
      }
      return c.includes(":") ? gamma : measured(p, "POQ");
    };
    expect(verify(body.content)).toBeCloseTo(shown(body.answer)[0], 4);
    expect(() => verify(body.content.replace(/\d+/, "77"))).toThrow();
  }
});

it("그림에서 외심과 수선의 발을 읽어 주어진 예각과 답의 각을 재고 각도를 바꾼다", () => {
  for (const { body } of FOOT_CATALOG.built()) {
    const { points: p } = body.figureSpec as Drawing;
    const ang = (name: string) => measured(p, name);
    expect(lengthOf(p.B, p.O)).toBeCloseTo(lengthOf(p.O, p.C), 5);
    expect(lengthOf(p.A, p.O)).toBeCloseTo(lengthOf(p.O, p.C), 5);
    expect(ang("AHC")).toBeCloseTo(90, 4);
    if (p.P) expect(ang("BAP")).toBeCloseTo(ang("PAC"), 4);
    const c = body.content;
    expect(body.answer).toContain("\\circ");
    const matches = (q: string) =>
      [...q.matchAll(/angle ([ABCOPH]{3})=(\d+)/g)].every(
        ([, n, v]) => Math.abs(ang(n) - Number(v)) < 0.001,
      );
    expect(matches(c)).toBe(true);
    expect(matches(c.replace(/=(\d+)/, "=73"))).toBe(false);
    expect(shown(body.answer)[0]).toBeCloseTo(
      ang(c.match(/angle ([A-Z]{3})\$의 크기/)![1]),
      4,
    );
  }
});

function measured(points: Record<string, Point>, key: string) {
  return angleAt(points[key[0]], points[key[1]], points[key[2]]);
}
function readBisector(c: string, { points: p }: Drawing) {
  const ang = (name: string) => measured(p, name);
  expect(lengthOf(p.A, p.B)).toBeCloseTo(lengthOf(p.A, p.C), 4);
  if (!c.includes("선분 $AH$")) {
    expect(ang("ABP")).toBeCloseTo(ang("PBC"), 4);
    expect(lengthOf(p.C, p.P)).toBeCloseTo(lengthOf(p.C, p.D), 4);
    expect(lengthOf(p.A, p.P)).toBeCloseTo(lengthOf(p.P, p.D), 4);
    expect(c).toContain("CD");
    expect(c).toContain("PD");
    return ang("BAC");
  }
  expect(ang("BAH")).toBeCloseTo(ang("HAC"), 4);
  expect(ang("PDE")).toBeCloseTo(ang("EDC"), 4);
  expect(ang("AHB")).toBeCloseTo(90, 5);
  if (c.includes("$E,F$")) expect(ang("EDF")).toBeCloseTo(0, 3);
  else expect(p.F).toBeUndefined();
  const angles = [...c.matchAll(/angle ([A-Z]{3})=(\d+)\^/g)];
  expect(angles).toHaveLength(2);
  for (const [, k, n] of angles) expect(ang(k)).toBeCloseTo(Number(n), 4);
  return ang(c.match(/angle ([A-Z]{3})\$의 크기/)![1]);
}
it("이등분된 두 각과 같은 선분을 대조하고 발문에 주어진 각 또는 선분을 바꾼다", () => {
  for (const { body } of BISECT_CATALOG.built()) {
    const c = body.content,
      graph = body.figureSpec as Drawing;
    expect(shown(body.answer)[0]).toBeCloseTo(readBisector(c, graph), 4);
    expect(() =>
      readBisector(c.replace("CD", "CB").replace(/=(\d+)/, "=1"), graph),
    ).toThrow();
  }
});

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
function kiteAnswer(c: string, { points }: Drawing) {
  const { A, B, C, D, E, P } = points;
  const a = shown(c).slice(1),
    sum = c.includes("둘레");
  const k = a.at(-1)! / lengthOf(D, E);
  expect(lengthOf(B, C) * k).toBeCloseTo(sum ? a[0] / 2 - a[1] : a[0], 5);
  if (sum) expect(k * lengthOf(A, B)).toBeCloseTo(a[1], 5);
  for (const r of [angleAt(A, B, C), angleAt(A, D, C), angleAt(D, E, B)])
    expect(r).toBeCloseTo(90, 4);
  expect(angleAt(B, A, C)).toBeCloseTo(angleAt(C, A, D), 4);
  expect(angleAt(C, P, A)).toBeCloseTo(c.includes("연장선") ? 0 : 180, 3);
  expect(angleAt(D, E, P)).toBeCloseTo(c.includes("연장선") ? 180 : 0, 3);
  expect(P.dot).toBe(true);
  return k * (sum ? lengthOf(P, D) - lengthOf(P, E) : lengthOf(P, E));
}
it("사각형 그림과 발문에서 축척과 직각을 복원하고 주어진 수선을 반으로 줄인다", () => {
  for (const { body } of KITE_CATALOG.built()) {
    const c = body.content,
      image = body.figureSpec as Drawing;
    const a = kiteAnswer(c, image);
    expect(Number(body.answer.replaceAll("$", ""))).toBeCloseTo(a, 5);
    expect(() =>
      kiteAnswer(
        c.replace(/(DE\}[^=]*=)([\d.]+)/, (_, t, h) => t + Number(h) / 2),
        image,
      ),
    ).toThrow();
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
