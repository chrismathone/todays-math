import { describe, expect, it } from "vitest";
import { josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { m2Gap4eFamilies } from "@/lib/examStudy/families/reasoning/gap4e";
import { gap4eTargets } from "@/lib/examStudy/families/reasoning/gap4e/targets";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { PAIR_CATALOG } from "@/lib/middle/gap2/midTwoB";
import { catalogs as similarity } from "@/lib/middle/gap2/midTwoF";
import { catalogs as applications } from "@/lib/middle/gap2/midTwoG";
import { strayTex } from "../helpers/strayTex";

const families = m2Gap4eFamilies;
const rows = families.flatMap((f) => f.cases);
type Point = { x: number; y: number };
const pts = (n: number) =>
  (rows[n - 1]!.figureSpec as { points: Record<string, Point> }).points;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const dot = (a: Point, b: Point, c: Point) =>
  (a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y);
const unit = (a: Point, b: Point) => ({
  x: (b.x - a.x) / distance(a, b),
  y: (b.y - a.y) / distance(a, b),
});
const ints = (s: string) => [...s.matchAll(/\d+/g)].map((v) => Number(v[0]));
describe("중2 2학기 보강 서술형", () => {
  it("여섯 갈래를 직접 고르며 각 갈래의 두 발문과 답이 다르다", () => {
    expect(families).toHaveLength(6);
    expect(new Set(rows.map((row) => row.content)).size).toBe(12);
    for (const f of families) {
      expect(reasoningAuthors.some((a) => a.id === f.id)).toBe(true);
      expect(f.directSelectionOnly).toBe(true);
      expect(conceptsOfStrategy(f.id)).toEqual(gap4eTargets[f.id]);
      expect(f.cases).toHaveLength(2);
      expect(new Set(f.cases.map((c) => c.branch)).size).toBe(2);
      expect(new Set(f.cases.map((c) => c.answer)).size).toBe(2);
    }
  });
  for (const f of families)
    it(f.title + "의 발문·채점·그림 훼손 검사", () => {
      const family = createReasoningFamily(f);
      for (const [i, c] of f.cases.entries()) {
        const row = family.generate(i, 0);
        expect(verifyDraft(family, row).errors).toEqual([]);
        expect(proofreadReasoningCase(f, c).changes).toEqual([]);
        expect(f.solve(c.content, c.figureSpec)).toBe(c.answer);
        expect(() => f.solve(c.content.slice(1), c.figureSpec)).toThrow();
        if (c.figureSpec)
          expect(() =>
            f.solve(c.content, { ...c.figureSpec, points: {} }),
          ).toThrow();
        expect(family.verify({ ...row, answer: "모름" }).valid).toBe(false);
        expect(row.rubric?.criteria.map((x) => x.points)).toEqual([2, 2, 1]);
        expect(row.rubric?.criteria[1]).toMatchObject({
          carryForward: { rule: "preserve-method-points" },
        });
        const proof = [1, 3, 5, 6, 9].includes(rows.indexOf(c) + 1);
        const method = c.methods[1].full;
        if (proof) {
          expect(method).toContain("뒤의 추론은 앞에서 쓴 내용을 전제로");
          expect(method).toContain("한 번만 감점");
          expect(method).not.toContain("이후 식과 계산");
        } else {
          expect(method).toContain("처음 한 곳에서만 감점");
        }
        for (const rule of c.methods) {
          expect(rule.alternative).toContain("이 항목 $2$점");
          expect(rule.partial).not.toContain(rule.full);
        }
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        expect(c.steps.length).toBeLessThanOrEqual(6);
        const lines = [
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap((rule) => Object.values(rule)),
        ];
        for (const line of lines) {
          expect(josaFaults(line), line).toEqual([]);
          expect(strayTex(line), line).toEqual([]);
          expect(line).not.toMatch(
            /제곱근|곱셈 공식|삼각비|원주각|\\(?:sqrt|cos|sin|tan)\b/,
          );
        }
      }
    });

  it("023 · 수선의 발을 대칭축에 비추면 짝이 바뀌며 거울에 비친 꼭짓점에 겹친다", () => {
    function reflect(p: Point, a: Point, b: Point) {
      const u = unit(a, b);
      const t = (p.x - a.x) * u.x + (p.y - a.y) * u.y;
      return { x: 2 * (a.x + t * u.x) - p.x, y: 2 * (a.y + t * u.y) - p.y };
    }
    for (const i of [1, 2]) {
      const { A, B, C, I, D, E, F } = pts(i);
      for (const [p, u, v] of [
        [A, E, F],
        [B, F, D],
        [C, D, E],
      ] as const) {
        expect(distance(reflect(u, I, p), v)).toBeLessThan(0.001);
        expect(dot(p, u, I)).toBeCloseTo(0, 1);
        expect(dot(p, v, I)).toBeCloseTo(0, 1);
      }
      // 내심을 바꾸어 한 변에 대한 수선의 길이가 달라지면 발이 겹치지 않는다.
      expect(
        distance(reflect(F, { x: I.x + 3, y: I.y }, B), D),
      ).toBeGreaterThan(1);
    }
    const { A, I, B, F, D } = pts(2);
    const [a, b] = ints(rows[1]!.content);
    const turn = (ints(rows[1]!.answer)[0]! * Math.PI) / 180;
    expect(
      (Math.acos(dot(B, A, I) / distance(A, B) / distance(A, I)) * 360) /
        Math.PI,
    ).toBeCloseTo(a!, 3);
    expect(
      (Math.acos(dot(A, B, I) / distance(A, B) / distance(B, I)) * 360) /
        Math.PI,
    ).toBeCloseTo(b!, 3);
    for (const [p, q] of [
      [B, B],
      [F, D],
      [D, F],
    ] as const) {
      const x = p.x - I.x,
        y = p.y - I.y;
      const target = reflect(q, I, A);
      const angles = [turn, -turn].map((t) =>
        distance(target, {
          x: I.x + x * Math.cos(t) - y * Math.sin(t),
          y: I.y + x * Math.sin(t) + y * Math.cos(t),
        }),
      );
      expect(Math.min(...angles)).toBeLessThan(0.001);
    }
  });
  it("075 · 길이가 다른 대각선에서 두 각을 재고 마름모 조건을 뺀 직사각형과 견준다", () => {
    for (const n of [3, 4]) {
      const { A, O, B, C, D } = pts(n);
      expect(distance(A, O)).toBeCloseTo(distance(C, O), 3);
      expect(distance(B, O)).toBeCloseTo(distance(D, O), 3);
      expect(distance(A, O)).not.toBeCloseTo(distance(B, O));
      expect(dot(A, O, B)).toBeCloseTo(0, 3);
      if (n === 4) {
        const b = ints(rows[3]!.content)[0]!;
        const abo =
          (Math.atan2(distance(A, O), distance(B, O)) * 180) / Math.PI;
        expect(abo * 2).toBeCloseTo(b, 3);
        // 두 반쪽이 정말 같은 경우를 따로 작도하여 가정 속의 각과 실제 각을 구분한다.
        const radius = distance(A, O);
        const example = { x: O.x, y: O.y - radius };
        expect(distance(A, O)).toBeCloseTo(distance(example, O), 3);
        const expected =
          (Math.acos(
            dot(A, example, C) / distance(A, example) / distance(C, example),
          ) *
            180) /
          Math.PI;
        expect(expected).toBeCloseTo(90, 3);
        expect(ints(rows[3]!.answer)).toEqual([
          Math.round(expected),
          Math.round(abo),
        ]);
        expect(rows[3]!.answer).toContain(
          String.raw`\overline{\mathrm{AO}}=\overline{\mathrm{CO}}`,
        );
        expect(rows[3]!.answer).toContain(
          String.raw`\overline{\mathrm{BO}}=\overline{\mathrm{DO}}`,
        );
      }
    }
    expect(dot({ x: -3, y: 1 }, { x: 0, y: 0 }, { x: 3, y: 1 })).not.toBe(0);
  });
  it("093 · 이웃한 변이 다른 직사각형과 세 변만 같은 사다리꼴이 반례다", () => {
    const A = { x: 0, y: 0 },
      B = { x: 3, y: 4 },
      C = { x: 8, y: 4 },
      D = { x: 11, y: 0 };
    expect([
      distance(A, B),
      distance(B, C),
      distance(C, D),
      distance(D, A),
    ]).toEqual([5, 5, 5, 11]);
    expect(rows[5]!.content).toMatch(/\n㉠ [^\n]+\n㉡ [^\n]+\n/);
    expect(rows[5]!.answer).toBe("㉡만 충분하다.");
    expect(families[2]!.solve(rows[4]!.content)).toContain("마름모이다");
    expect(() =>
      families[2]!.solve(rows[4]!.content.replace("평행사변형", "사각형")),
    ).toThrow();
    // 두 대각선이 서로를 이등분해도 이웃한 두 변이 다르면 직사각형이 될 수 있다.
    const rect = [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 5, y: 3 },
      { x: 0, y: 3 },
    ];
    expect(distance(rect[0]!, rect[1]!)).not.toBe(distance(rect[1]!, rect[2]!));
    expect(distance(rect[0]!, rect[2]!)).toBe(distance(rect[1]!, rect[3]!));
  });
  it("M2-136 · 빈자리를 고르는 대신 모든 줄을 만들고 실제로 붙은 두 사람을 센다", () => {
    function stand(n: number) {
      const counts = Array<number>(n).fill(0);
      let twice = 0;
      function fill(line: number[]) {
        if (line.length < n) {
          for (let i = 0; i < n; i++) if (!line.includes(i)) fill([...line, i]);
          return;
        }
        const starts = line.flatMap((p, i) =>
          p < 3 && line[i + 1]! < 3 ? [i] : [],
        );
        if (starts.length === 1) counts[starts[0]!]!++;
        if (starts.length === 2) twice++;
      }
      fill([]);
      return { counts, twice };
    }
    const [a, b] = rows.slice(6, 8);
    const r = stand(ints(a!.content)[0]!);
    expect(r.twice).toBe(36);
    expect(ints(a!.answer)).toEqual([r.counts.reduce((s, v) => s + v, 0)]);
    const q = stand(ints(b!.content)[0]!);
    expect(ints(b!.answer)).toEqual([q.counts[0], q.counts[2]]);
  });
  it("M2-159 · 사면체의 중점을 공간에서 직접 이은 뒤 두 순서의 둘레를 확인한다", () => {
    // 네 꼭짓점의 부호를 다르게 두어 마주 보는 모서리끼리 길이가 같은 사면체를 만든다.
    const [p, q, s] = ints(rows[9]!.content) as [number, number, number];
    function measure(a: number, b: number, c: number, shift = 0) {
      const x = Math.sqrt((a * a + b * b - c * c) / 8),
        y = Math.sqrt((a * a + c * c - b * b) / 8),
        z = Math.sqrt((b * b + c * c - a * a) / 8);
      const vertices = [
        [x, y, z],
        [x, -y, -z],
        [-x, y, -z],
        [-x + shift, -y, z],
      ];
      const dist = (u: number[], v: number[]) =>
        Math.hypot(...u.map((w, i) => w - v[i]!));
      const points = ["AB", "BD", "DC", "CA", "AD", "BC"].map((edge) => {
        const [u, v] = [...edge].map((k) => vertices["ABCD".indexOf(k)]!);
        return u!.map((w, i) => (w + v![i]!) / 2);
      });
      const cycle = (order: number[]) =>
        order.map((u, i) => dist(points[u]!, points[order[(i + 1) % 4]!]!));
      return [cycle([0, 1, 2, 3]), cycle([0, 5, 2, 4])];
    }
    const [one, two] = measure(p / 2, q / 2, (s - p - q) / 2);
    expect(one!.reduce((a, b) => a + b)).toBeCloseTo(p);
    expect(two!.reduce((a, b) => a + b)).toBeCloseTo(q);
    expect(ints(rows[9]!.answer)).toEqual([s - p - q]);
    expect(rows[8]!.answer).toContain(
      String.raw`\overline{\mathrm{AD}}=\overline{\mathrm{BC}}`,
    );
    // 한 꼭짓점만 옮겨 마주 보는 모서리의 길이가 다를 때도 확인한다.
    const skew = measure(11, 13, 12, 2)[0]!;
    expect(skew[0]).not.toBeCloseTo(skew[1]!);
    for (const edge of measure(12, 12, 14)[0]!) expect(edge).toBeCloseTo(6);
    for (const n of [9, 10]) {
      const drawn = pts(n);
      for (const [u, v, z] of [
        "ABE",
        "BDF",
        "DCG",
        "CAH",
        ...(n === 10 ? ["ADJ", "BCK"] : []),
      ].map((s) => s.split(""))) {
        expect(distance(drawn[u!]!, drawn[z!]!)).toBeCloseTo(
          distance(drawn[v!]!, drawn[z!]!),
          3,
        );
      }
    }
  });
  it("M2-169 · 실제 수선 길이와 대각선 교점에서의 합을 비교한다", () => {
    for (const n of [11, 12]) {
      const c = rows[n - 1]!;
      const p = pts(n);
      const [a, b] = ints(c.content);
      const scale = a! / distance(p.A, p.C);
      expect(distance(p.B, p.D) * scale).toBeCloseTo(n === 11 ? b! : a!, 3);
      if (n === 12) expect(distance(p.A, p.B) * scale).toBeCloseTo(b!, 3);
      const measured = [..."EFGH"].reduce((s, k, i) => {
        expect(dot(p.P, p[k]!, p["ABCD"[i]!]!)).toBeCloseTo(0, 1);
        return s + distance(p.P, p[k]!) * scale;
      }, 0);
      const expected = n === 11 ? 240 / 13 : 41;
      expect(measured).toBeCloseTo(expected, 3);
      const half = distance(p.A, p.B) * scale;
      // 마름모 교점에서 각 변까지의 높이는 대각선으로 나눈 직각삼각형의 빗변 위 높이다.
      const atCenter =
        n === 11
          ? (a! * b!) / half
          : half + Math.hypot(p.B.x - p.C.x, p.B.y - p.C.y) * scale;
      expect(measured).toBeCloseTo(atCenter, 3);
      expect(c.answer).toContain(n === 11 ? String.raw`\dfrac{240}{13}` : "41");
    }
  });
  it("객관식과 단답형에서 주어진 수를 그대로 쓰지 않는다", () => {
    const banks = [PAIR_CATALOG, similarity[1]!, applications[5]!];
    for (const [i, bank] of banks.entries()) {
      const givens = bank.built().map((x) => ints(x.body.content));
      for (const c of families[i + 3]!.cases)
        if (ints(c.content).length)
          expect(givens).not.toContainEqual(ints(c.content));
    }
  });
});
