import { expect, it } from "vitest";
import { collectDistinctVariants } from "@/lib/engine/variants";
import { GAP2_MID_TWO_G, catalogs } from "@/lib/middle/gap2/midTwoG";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r28.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages } from "../helpers/gapPage";

const ids = GAP2_MID_TWO_G.map((e) => e.rpmType);
describeGapPages(
  "중2-2 도형 G",
  GAP2_MID_TWO_G,
  ids,
  Object.fromEntries(
    ids.map((id) => [id, catalogs[ids.indexOf(id)]!.built().length]),
  ),
);

it.each(ids)("%s 등록과 적재 계획에 모든 꼴이 들어 있다", (id) => {
  const e = GAP2_MID_TWO_G.find((x) => x.rpmType === id)!;
  const target = plan.targets.find((t) => t.typeKeys.includes(e.key))!;
  const list = catalogs[ids.indexOf(id)]!.built();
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
    for (const value of [
      b.body.content,
      b.body.answer,
      b.body.solution,
      ...(b.body.distractors ?? []),
    ]) {
      for (const line of value.split("\n")) {
        const parts = line.split("$");
        expect(parts.length % 2, line).toBe(1);
        for (const [i, part] of parts.entries())
          expect(part, line).not.toMatch(i % 2 ? /[가-힣]/ : /[\\{}]/);
      }
    }

    expect(b.body.solution.split("\n").length).toBeLessThanOrEqual(9);
    expect(
      new Set([b.body.answer, ...(b.body.distractors ?? [])]),
    ).toHaveLength(1 + (b.body.distractors?.length ?? 0));
  }
});

type Pt = { x: number; y: number };
type Points = Record<string, Pt>;
const len = (p: Points, k: string) =>
  Math.hypot(p[k[0]].x - p[k[1]].x, p[k[0]].y - p[k[1]].y);
function area(p: Points, k: string) {
  const a = [...k].map((i) => p[i]);
  return (
    Math.abs(
      a.reduce((s, v, i) => {
        const w = a[(i + 1) % a.length];
        return s + v.x * w.y - v.y * w.x;
      }, 0),
    ) / 2
  );
}
const nums = (s: string) => (s.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
function line(p: Points, ...keys: string[]) {
  for (const [a, b, c] of keys)
    expect(len(p, a + b) + len(p, b + c)).toBeCloseTo(len(p, a + c), 4);
}
function parallel(p: Points, ...pairs: string[]) {
  for (const [a, b, c, d] of pairs)
    expect(
      (p[b].x - p[a].x) * (p[d].y - p[c].y) -
        (p[d].x - p[c].x) * (p[b].y - p[a].y),
    ).toBeCloseTo(0, 2);
}
function angle(p: Points, [a, b, c]: string) {
  const x = p[a].x - p[b].x,
    y = p[a].y - p[b].y,
    u = p[c].x - p[b].x,
    v = p[c].y - p[b].y;
  return (Math.atan2(Math.abs(x * v - y * u), x * u + y * v) * 180) / Math.PI;
}
function verify(i: number, solve: (c: string, p: Points) => number) {
  const seen = new Set<string>();
  for (const { body } of catalogs[i]!.built()) {
    const c = body.content,
      g = body.figureSpec as {
        points: Points;
        labels: Record<string, { text: string }>;
      },
      p = g?.points;
    if (g)
      for (const [k, label] of Object.entries(g.labels)) {
        expect(p[k]).toBeDefined();
        expect(label.text).toBe(k);
        expect(c).toContain(k);
      }
    const a = solve(c, p);
    expect(a, c).toBeCloseTo(nums(body.answer)[0], 3);
    expect(() => {
      const v = solve(
        c.replace(/\d+/, (t) => String(+t + 1)),
        p,
      );
      expect(v).toBeCloseTo(a, 3);
    }).toThrow();
    expect(seen.has(c)).toBe(false);
    seen.add(c);
  }
}

it("중선 위 점의 위치와 실제로 물은 세 영역의 넓이를 직접 잰다", () =>
  verify(0, (c, p) => {
    line(p, "AEB", "AFD", "BPF", "DPE");
    parallel(p, "ABDC", "ADBC");
    expect(len(p, "AE")).toBeCloseTo(len(p, "EB"), 4);
    expect(len(p, "AF")).toBeCloseTo(len(p, "FD"), 4);
    const [n] = nums(c);
    const known = c.includes("차가")
      ? area(p, "BCP") - area(p, "BEP")
      : area(p, c.includes("$BEP$의 넓이가") ? "BEP" : "ABCD");
    const ask = c.split("일 때 ")[1].match(/([A-Z]+)\$/)![1];
    return (area(p, ask) * n) / known;
  }));

it("직각 꼭짓점과 빗변 위 점의 거리로 그림의 축척을 정하고 넓이를 잰다", () =>
  verify(1, (c, p) => {
    line(p, "ADC");
    expect(len(p, "AB")).toBeCloseTo(len(p, "BC"), 4);
    expect(angle(p, "ABC")).toBeCloseTo(90, 4);
    const [ang, a, b, t, v] = nums(c);
    expect(ang).toBe(90);

    if (c.includes("BDM")) {
      line(p, "ADM", "DMC");
      expect(len(p, "AM")).toBeCloseTo(len(p, "MC"), 4);
      const k = Math.sqrt(a / area(p, "ABC"));
      expect(len(p, "BD") * k).toBeCloseTo(b, 4);
      return area(p, "BDM") * k * k;
    }
    if (c.includes("사각형")) {
      line(p, "AEB", "BFC");
      expect(angle(p, "BED")).toBeCloseTo(90, 4);
      expect(angle(p, "DFB")).toBeCloseTo(90, 4);
      expect(a).toBe(2);
      const k2 = b / len(p, "BD") ** 2;
      expect(area(p, "BEDF") * k2).toBeCloseTo(t, 4);
      return (area(p, "AED") + area(p, "DFC") + area(p, "BEDF")) * k2;
    }
    if (c.includes("AD}^2")) {
      const k2 = b / len(p, "AD") ** 2;
      expect(a).toBe(2);
      expect(t).toBe(2);
      expect(k2 * len(p, "DC") ** 2).toBeCloseTo(v, 3);
      return k2 * len(p, "BD") ** 2;
    }
    expect(len(p, "AD") / len(p, "DC")).toBeCloseTo(a / b, 4);
    return (area(p, "ABC") * v) / len(p, "BD") ** 2;
  }));

it("두 원의 접촉, 원 위 점과 두 각, 직사각형 넓이를 좌표로 대조한다", () =>
  verify(2, (c, p) => {
    const [first, second] = nums(c);
    const givenArea = c.includes("ADE$의 넓이가");
    const [R, r] = givenArea ? [second, first] : [first, second];
    for (const k of ["ABC", "BCD", "CDA", "DAB", "AOE"])
      expect(angle(p, k)).toBeCloseTo(90, 4);
    line(p, "AOC");
    const scale = R / len(p, "AO");
    for (const k of ["OB", "OC", "OD", "OE"])
      expect(len(p, k) * scale).toBeCloseTo(R, 4);
    if (!givenArea)
      for (const k of ["AB", "BC", "CA"]) {
        expect((2 * area(p, "I" + k) * scale) / len(p, k)).toBeCloseTo(r, 4);
      }
    if (givenArea) {
      expect(area(p, "ABC") * scale ** 2).toBeCloseTo(r, 3);
      expect(area(p, "ADE") * scale ** 2).toBeCloseTo(nums(c)[2], 3);
    }
    if (c.includes("넓이의 합을"))
      return (area(p, "ABE") + area(p, "BCE")) * scale ** 2;
    expect(len(p, "AE")).toBeCloseTo(len(p, "EC"), 4);
    expect(p.E.y).toBeLessThan(p.A.y);
    return area(p, c.match(/삼각형 \$([A-Z]+)\$의 넓이를/)![1]) * scale ** 2;
  }));

it("접기 전후 대응점을 반사하고 접는 선의 두 끝 좌표로 제곱을 잰다", () =>
  verify(3, (c, p) => {
    line(p, "AXB", "DYC", "BPC");
    for (const k of ["ABC", "BCD", "CDA", "DAB"])
      expect(angle(p, k)).toBeCloseTo(90, 4);
    for (const k of ["BC", "CD", "DA"])
      expect(len(p, k)).toBeCloseTo(len(p, "AB"), 4);
    for (const k of ["X", "Y"])
      expect(len(p, "A" + k)).toBeCloseTo(len(p, "P" + k), 4);
    const [x, y] = nums(c.split("^")[0]);
    const seg = c.includes("한 변")
      ? "AB"
      : c.includes("AXYD")
        ? "AX"
        : c.includes("AX}=")
          ? "AX"
          : "BX";
    const scale = x / len(p, seg);
    if (!y) expect(len(p, "BP")).toBeCloseTo(len(p, "PC"), 5);
    else
      expect(len(p, c.includes("AXYD") ? "BX" : "BP") * scale).toBeCloseTo(
        y,
        4,
      );
    return (
      (c.includes("$XPY$")
        ? area(p, "XPY")
        : c.includes("AXYD")
          ? area(p, "AXYD")
          : len(p, "XY") ** 2) *
      scale ** 2
    );
  }));

it("세 변과 수선, 두 원의 세 접변을 재고 접선 길이로 교차 확인한다", () =>
  verify(4, (c, p) => {
    line(p, "ADB", "DMN", "DNC");
    for (const k of ["ACB", "ADC", "DMI", "DNJ"])
      expect(angle(p, k)).toBeCloseTo(90, 4);

    const [ang, a, b, t] = nums(c);
    expect(ang).toBe(90);
    const k = c.includes(":")
      ? t / len(p, "AB")
      : a / len(p, c.includes("AD}=") ? "AD" : "AC");
    if (c.includes(":"))
      expect(len(p, "AC") / len(p, "BC")).toBeCloseTo(a / b, 5);
    else if (c.includes("BD}=")) expect(len(p, "BD") * k).toBeCloseTo(b, 4);
    else if (c.includes("BC}=")) expect(len(p, "BC") * k).toBeCloseTo(b, 4);
    else expect(len(p, "AB") * k).toBeCloseTo(b, 4);
    if (t) expect(len(p, "AB") * k).toBeCloseTo(t, 4);
    for (const [key, hit] of [
      ["I", "M"],
      ["J", "N"],
    ]) {
      const rad = len(p, key + hit);
      for (const edge of key === "I" ? ["CA", "AD", "DC"] : ["CB", "BD", "DC"])
        expect((2 * area(p, key + edge)) / len(p, edge)).toBeCloseTo(rad, 4);
    }
    const half1 = (len(p, "AC") + len(p, "DC") - len(p, "AD")) / 2;
    const half2 = (len(p, "BC") + len(p, "DC") - len(p, "DB")) / 2;
    expect(len(p, "MN")).toBeCloseTo(Math.abs(half1 - half2), 4);
    if (c.includes("선분 $KL$")) {
      expect(c).not.toContain("AB}=100");
      line(p, "AKD", "DLB");
      for (const key of ["IKD", "JLD"])
        expect(angle(p, key)).toBeCloseTo(90, 4);
      expect(len(p, "IK")).toBeCloseTo(len(p, "IM"), 4);
      expect(len(p, "JL")).toBeCloseTo(len(p, "JN"), 4);
      return len(p, "KL") * k;
    }
    return len(p, "MN") * k;
  }));

it("수선의 발이 변 안에 있고 좌표에서 잰 길이가 주어진 조건과 맞는다", () =>
  verify(5, (c, p) => {
    expect(c).toContain("네 수선의 발은 모두 각 변 위에 있다.");
    for (const [edge, v] of [
      ["AB", "E"],
      ["BC", "F"],
      ["CD", "G"],
      ["DA", "H"],
    ]) {
      const [a, b] = edge;
      line(p, a + v + b);
      expect(angle(p, "P" + v + b)).toBeCloseTo(90, 4);
      expect(len(p, edge)).toBeCloseTo(len(p, "AB"), 4);
    }
    const [a, b, d] = nums(c),
      k =
        (c.includes("대각선의 길이의 합") ? a - b : a) /
        len(p, c.includes("AB}=") ? "AB" : "AC");
    expect(len(p, c.includes("AB}=") ? "AC" : "BD") * k).toBeCloseTo(b, 4);
    const dist = (j: string) => (2 * area(p, "P" + j) * k) / len(p, j);
    if (c.includes("AP}=")) {
      line(p, "APC");
      expect(len(p, "AP") * k).toBeCloseTo(d, 4);
      return dist("AB") + dist("DA");
    }
    if (d)
      expect(
        c.includes("만큼 크다")
          ? (area(p, "PAB") - area(p, "PCD")) * k * k
          : area(p, "PAB") * k * k,
      ).toBeCloseTo(d, 2);
    const full = dist("AB") + dist("BC") + dist("CD") + dist("DA");
    return full - (d ? (c.includes("만큼 크다") ? dist("CD") : dist("AB")) : 0);
  }));
