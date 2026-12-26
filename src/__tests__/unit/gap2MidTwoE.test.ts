import { expect, it } from "vitest";
import { collectDistinctVariants } from "@/lib/engine/variants";
import { GAP2_MID_TWO_E, catalogs } from "@/lib/middle/gap2/midTwoE";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r26.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages } from "../helpers/gapPage";

const ids = GAP2_MID_TWO_E.map((e) => e.rpmType);
describeGapPages(
  "중2-2 도형 E",
  GAP2_MID_TWO_E,
  ids,
  Object.fromEntries(
    ids.map((id) => [id, catalogs[ids.indexOf(id)]!.built().length]),
  ),
);

it.each(ids)("%s 등록과 적재 계획에 모든 꼴이 들어 있다", (id) => {
  const e = GAP2_MID_TWO_E.find((x) => x.rpmType === id)!;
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

it("마름모의 변과 각을 확인하고 각 조각을 좌표로 잰다", () =>
  verify(0, (c, p) => {
    for (const [a, b, d, e] of ["ABDE", "ACFG"]) {
      for (const side of [b + d, d + e, e + a])
        expect(len(p, side)).toBeCloseTo(len(p, a + b), 4);
    }
    expect(c).toContain("양 끝점");
    expect(area(p, "EBC") + area(p, "EAC")).toBeCloseTo(
      area(p, "EAB") + area(p, "ABC"),
      3,
    );
    expect(angle(p, "BAE")).toBeCloseTo(angle(p, "CAG"), 4);
    const [x, y, z, d] = nums(c);
    const scale = x / area(p, c.includes("ABDE$의 넓이는") ? "ABDE" : "ABC");
    const a = (k: string) => area(p, k) * scale;
    if (c.includes("넓이의 비는")) {
      expect(a("DAB") / a("ABG")).toBeCloseTo(y / z, 4);
      expect(a("EBC")).toBeCloseTo(d, 4);
      return a("ABDE");
    }
    expect(a("ABG")).toBeCloseTo(z, 4);
    expect(a(c.includes("ABDE$의 넓이는") ? "EBC" : "DAB")).toBeCloseTo(y, 4);
    return a(c.includes("ABDE$의 넓이는") ? "ABC" : "EBC");
  }));

it("네 변의 점과 주어진 넓이를 대조하고 오각형을 직접 잰다", () =>
  verify(1, (c, p) => {
    line(p, "AEB", "BFC", "CGD", "DHA");
    parallel(p, "ABDC", "ADBC");

    const vals = nums(c);
    const keys =
      c.includes("DGGC") || c.includes("DG}:")
        ? ["ABCD", "DBEH", "DCF", "BEF"]
        : c.includes("$AHE,")
          ? ["AHE", "DFG", "ABF", "BEF", "ABCD"]
          : c.includes(":")
            ? ["DBEH", "DFG", "ABF"]
            : ["DBEH", "DFG", "ABF", "BEF"];
    const scale = vals[0] / area(p, keys[0]);
    for (const [i, k] of keys.entries())
      expect(area(p, k) * scale).toBeCloseTo(vals[i], 4);
    if (c.includes(":")) {
      const k = c.includes("DG}:") ? "DGGC" : "AEEB";
      expect(len(p, k.slice(0, 2)) / len(p, k.slice(2))).toBeCloseTo(
        vals.at(-2)! / vals.at(-1)!,
        4,
      );
    }
    return area(p, "HEFGD") * scale;
  }));

it("세 평행 조건과 두 변의 순서를 확인하고 중간 거리를 잰다", () =>
  verify(2, (c, p) => {
    line(p, "AGD", "ADB", "AFH", "AHE", "AEC");
    parallel(p, "DEBC", "FGEB", "GHDC");
    const [a, b, x, y] = nums(c);
    expect(len(p, "AD") / len(p, "DB")).toBeCloseTo(a / b, 5);
    if (c.includes("중점")) {
      expect(len(p, "AG")).toBeCloseTo(len(p, "GD"), 4);
      return (x * len(p, "EC")) / len(p, "HF");
    }
    const k = c.includes("EC}") ? "EC" : c.includes("AH}") ? "AH" : "AF";
    const scale = x / len(p, k);
    if (y) expect(scale * len(p, "FE")).toBeCloseTo(y, 4);
    return scale * len(p, "HF");
  }));

it("닮음의 대응각과 교점 순서를 확인하고 교차선에서 직접 잰다", () =>
  verify(3, (c, p) => {
    line(p, "ACE", "AXD", "BXC");
    expect(angle(p, "BAC")).toBeCloseTo(angle(p, "DCE"), 4);
    expect(angle(p, "BCA")).toBeCloseTo(angle(p, "DEC"), 4);
    const [a, b, t] = nums(c),
      scale = a / len(p, "AC");
    expect(len(p, c.includes("AE}") ? "AE" : "CE") * scale).toBeCloseTo(b, 5);
    if (c.includes("넓이")) return (t * area(p, "CXD")) / area(p, "AXC");
    expect(len(p, c.includes("BX}=") ? "BX" : "BC") * scale).toBeCloseTo(t, 5);
    return (
      len(
        p,
        c.includes("$CX$") ? "CX" : c.includes("$BC$의 길이") ? "BC" : "BX",
      ) * scale
    );
  }));

it("분할점 네 길이와 교점의 위치를 대조한다", () =>
  verify(4, (c, p) => {
    line(p, "ADB", "AEC", "BPE", "CPD");
    const [a, b, x, y, z] = nums(c);
    expect(len(p, "AD") / len(p, "DB")).toBeCloseTo(a / b, 4);
    if (c.includes("AC}=")) {
      expect(len(p, "CP") / len(p, "PD")).toBeCloseTo(x / y, 4);
      return (z * len(p, "AE")) / len(p, "AC");
    }
    expect(len(p, "AE") / len(p, "EC")).toBeCloseTo(x / y, 4);
    expect(a * y).not.toBe(b * x);
    const scale =
      z / len(p, c.includes("PD}=") ? "PD" : c.includes("CP}=") ? "CP" : "CD");
    return (
      scale *
      len(p, c.includes("$CP$의") ? "CP" : c.includes("$PD$의") ? "PD" : "CD")
    );
  }));

it("연장선 순서와 외각의 양쪽을 재고 높이를 복원한다", () =>
  verify(5, (c, p) => {
    line(p, "BAE", "BCD");
    expect(angle(p, "CAD")).toBeCloseTo(angle(p, "DAE"), 4);
    if (c.includes("선분 $AB$의 길이")) {
      const [u, v, t] = nums(c);
      const scale = u / len(p, "AC");
      expect(area(p, "ABC") * scale * scale).toBeCloseTo(v, 4);
      expect(area(p, "ACD") * scale * scale).toBeCloseTo(t, 4);
      return len(p, "AB") * scale;
    }
    const [a, b, s] = nums(c),
      k = a / len(p, "AB");
    expect(k * len(p, "AC")).toBeCloseTo(b, 4);
    const height = (2 * s) / len(p, "CD");
    expect(area(p, "ACD") * k * k).toBeCloseTo(s, 4);
    return (len(p, "BC") * height) / 2;
  }));

it("수선 세 개와 교차점을 확인하고 주어진 각과 구하는 각을 따로 잰다", () =>
  verify(6, (c, p) => {
    line(p, "BEC", "AFC", "BFD");
    for (const k of ["ABC", "BCD", "FEB"])
      expect(angle(p, k)).toBeCloseTo(90, 4);
    const [a, b, t, z] = nums(c);
    const k = t / len(p, "BC");
    expect(len(p, "AB") / len(p, "CD")).toBeCloseTo(a / b, 4);
    expect(angle(p, c.match(/angle ([A-Z]+)=/)![1])).toBeCloseTo(z, 4);
    return (
      k * len(p, c.includes("$BE$") ? "BE" : "EC") +
      angle(p, c.match(/angle ([A-Z]+)=y/)![1])
    );
  }));
