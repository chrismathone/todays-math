import { expect, it } from "vitest";
import { collectDistinctVariants } from "@/lib/engine/variants";
import { GAP2_MID_TWO_F, catalogs } from "@/lib/middle/gap2/midTwoF";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r27.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages } from "../helpers/gapPage";

const ids = GAP2_MID_TWO_F.map((e) => e.rpmType);
describeGapPages(
  "중2-2 도형 F",
  GAP2_MID_TWO_F,
  ids,
  Object.fromEntries(
    ids.map((id) => [id, catalogs[ids.indexOf(id)]!.built().length]),
  ),
);

it.each(ids)("%s 등록과 적재 계획에 모든 꼴이 들어 있다", (id) => {
  const e = GAP2_MID_TWO_F.find((x) => x.rpmType === id)!;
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
    for (const line of [body.content, ...body.solution.split("\n")])
      expect(line.split("$").length % 2, line).toBe(1);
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
    expect(a, c).toBeCloseTo(nums(body.answer)[0], 2);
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

it("세 중점과 평행을 재고 물은 부분의 꼭짓점으로 넓이를 구한다", () =>
  verify(0, (c, p) => {
    line(p, "ADB", "AEC", "DFE", "AGD", "GFH", "BHC");
    parallel(p, "GHAC", "DEBC");
    for (const [a, b, d] of ["ADB", "AEC", "DFE"])
      expect(len(p, a + b)).toBeCloseTo(len(p, b + d), 4);
    const keys = [...c.matchAll(/([A-Z]{3,4})\$의 넓이/g)].map((t) => t[1]);
    const [n] = nums(c);
    const use = (s: string) =>
      (area(p, s) * n) /
      (c.includes("차가") ? area(p, "ABC") - area(p, "BGH") : area(p, keys[0]));
    return c.includes("의 합을")
      ? use("AGFE") + use("DBHF")
      : use(keys.at(-1)!);
  }));

it("투영된 네 중점과 별도로 공간에서 네 선분의 길이를 구한다", () =>
  verify(1, (c, p) => {
    for (const [a, e, b] of ["AEB", "BFD", "DGC", "CHA"]) {
      line(p, a + e + b);
      expect(len(p, a + e)).toBeCloseTo(len(p, e + b), 5);
    }
    parallel(p, "EFAD", "FGBC", "GHAD", "HEBC");
    const [x, y, z, w] = nums(c);
    const a = c.includes("정사면체")
      ? x
      : c.includes("여섯")
        ? x - y - z
        : c.includes("세 변")
          ? x - y
          : c.includes("비가")
            ? z
            : x;
    const b = c.includes("둘레의 길이는")
      ? z - a
      : c.includes("정사면체")
        ? x
        : c.includes("여섯")
          ? z
          : c.includes("세 변")
            ? z
            : c.includes("비가")
              ? (a * y) / x
              : y;
    const t: Record<string, number[]> = {
      A: [0, 0, a / 2],
      B: [-b / 2, Math.sqrt((a * a + b * b) / 4), 0],
      C: [b / 2, Math.sqrt((a * a + b * b) / 4), 0],
      D: [0, 0, -a / 2],
    };
    const q = ["AB", "BD", "DC", "CA"].map(([i, j]) =>
      t[i].map((v, h) => (v + t[j][h]) / 2),
    );
    if (c.includes("모서리 $BC$의 길이"))
      return Math.hypot(...t.B.map((v, i) => v - t.C[i]));
    return q
      .slice(0, c.includes("세 선분") ? 3 : 4)
      .reduce(
        (s, u, i) => s + Math.hypot(...u.map((v, h) => v - q[(i + 1) % 4][h])),
        0,
      );
  }));

it("판매액을 원가와 이익으로 나누고 가로와 세로를 따로 늘린다", () =>
  verify(2, (c) => {
    const [a, b, r, s, z] = nums(c);
    const unit = s / (100 + r);
    expect(c).toContain("원가의");
    const w = (a * 3) / 5,
      h = (a * 4) / 5;
    const cost = (s - unit * r) / (w * h);
    const item = ((w * b) / a) * ((h * b) / a) * cost;
    if (!z) return item;
    if (c.includes("원가 합"))
      return ((unit * 100 + item) * (100 + z)) / 100 - s;
    return z / (item / 100) - 100;
  }));

it("지도에서 1분에 움직이는 거리를 구해 구간을 채운다", () =>
  verify(3, (c) => {
    if (c.includes("자연수")) {
      const [v, m, d] = nums(c);
      return (((v * 100000) / 60) * m) / d;
    }
    const [a, n, d, f, g, w] = nums(c);
    const [v, t] = c.includes("쉬었") ? [g, f] : [f, g];
    expect(a).toBe(1);
    const step = (v * 100000) / n / 60;
    let count = 0;
    while ((count + 1) * step <= d + 1e-7) count++;
    const first = count + (d - step * count) / step;
    if (!t) return first;
    if (c.includes("돌아")) return first + d / ((t * 100000) / n / 60);
    if (c.includes("쉬었")) return first + t;
    return first + t / ((w * 100000) / n / 60);
  }));

it("지름과 중심을 확인하고 가느다란 세로 띠를 직접 더한다", () =>
  verify(4, (c, p) => {
    const names = c.includes("EF") ? "ABCDEF" : "ABCDE",
      end = names.at(-1)!;
    const parts = nums(c),
      s = parts.pop()!;
    const steps = 25000,
      rad = (a: number, b: number, x: number) =>
        Math.sqrt(Math.max(0, (x - a) * (b - x)));
    let rest = 0,
      removed = 0,
      first = 0;
    const span = len(p, "A" + end);
    expect(parts).toHaveLength(names.length - 1);
    for (let j = 0; j < parts.length; j++) {
      const k = names[j] + names[j + 1];
      expect(len(p, k) / span).toBeCloseTo(
        parts[j] / parts.reduce((u, v) => u + v),
        4,
      );
      expect(p[k[0]].y).toBeCloseTo(p[end].y, 4);
    }
    for (let i = 0; i < steps; i++) {
      const x = p.A.x + (span * (i + 0.5)) / steps;
      let h = rad(p.A.x, p[end].x, x);
      for (let j = 0; j < parts.length; j++) {
        const r = rad(p[names[j]].x, p[names[j + 1]].x, x);
        h -= r;
        removed += r;
        if (!j) first += r;
      }
      rest += h;
    }
    if (c.includes("일 때 선분 $DE$")) return (s * removed * 36) / 74 / rest;
    return (
      (rest * s) /
      (c.includes("합이")
        ? removed
        : c.includes("작은 반원 하나")
          ? first
          : rest + removed)
    );
  }));

it("예산을 한 개씩 지출하면서 구의 부피를 직접 더한다", () =>
  verify(5, (c) => {
    if (c.includes("더 컸다")) {
      const [a, b, x, t, r] = nums(c);
      const needed = (t / x) * (a / 2) ** 3 * (1 + r / 100);
      return t / (needed / (b / 2) ** 3);
    }
    if (c.includes("각각 한 개")) {
      const [a, b, x, y, t] = nums(c);
      const outcomes: number[] = [];
      for (let i = 1; i * x < t; i++)
        for (let j = 1; j * y < t; j++)
          if (x * i + y * j === t)
            outcomes.push(
              ((i * a * a * a + j * b * b * b) / ((t / x) * a * a * a)) * 100,
            );
      expect(outcomes).toHaveLength(1);
      return outcomes[0]!;
    }

    const [a, b, x, y, t] = nums(c);
    function fill(d: number, price: number) {
      let sum = 0,
        left = t;
      while (left >= price) {
        sum += (4 * Math.PI * (d / 2) ** 3) / 3;
        left -= price;
      }
      expect(left).toBe(0);
      return sum;
    }
    return (fill(b, y) / fill(a, x)) * 100;
  }));
