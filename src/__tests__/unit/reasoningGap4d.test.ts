import { describe, expect, it } from "vitest";
import { josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { m3Gap4dFamilies } from "@/lib/examStudy/families/reasoning/gap4d";
import { gap4dTargets } from "@/lib/examStudy/families/reasoning/gap4d/targets";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { ROOT_CATALOG } from "@/lib/middle/gap2/midV";
import { EQUAL_CATALOG } from "@/lib/middle/gap2/midW";
import { OCT_CATALOG } from "@/lib/middle/gap2/midX";
import { TRAP_CATALOG } from "@/lib/middle/gap2/midY";
import { FOOT_CATALOG, ARC_CATALOG } from "@/lib/middle/gap2/midZ";
import { strayTex } from "../helpers/strayTex";

const families = m3Gap4dFamilies;
const rows = families.flatMap((f) => f.cases);
const data = (s: string) => [...s.matchAll(/=(\d+)/g)].map((x) => Number(x[1]));
const degrees = Math.PI / 180;
type Point = { x: number; y: number };
const points = (n: number) =>
  (rows[n - 1]!.figureSpec as { points: Record<string, Point> }).points;
const length = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
function angle(a: Point, b: Point, c: Point) {
  const dot = (a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y);
  return Math.acos(dot / (length(a, b) * length(b, c))) / degrees;
}

describe("중3-2 서술형 여섯 갈래", () => {
  it("직접 선택과 개념 등록, 서로 다른 두 가지 물음", () => {
    expect(families).toHaveLength(6);
    expect(new Set(rows.map((c) => c.content)).size).toBe(12);
    for (const f of families) {
      expect(reasoningAuthors.some((a) => a.id === f.id)).toBe(true);
      expect(f.directSelectionOnly).toBe(true);
      expect(conceptsOfStrategy(f.id)).toEqual(gap4dTargets[f.id]);
      expect(f.cases).toHaveLength(2);
      expect(new Set(f.cases.map((c) => c.branch)).size).toBe(2);
    }
  });
  for (const f of families)
    it(f.title + "의 조판과 채점 및 훼손 검출", () => {
      const family = createReasoningFamily(f);
      for (const [i, c] of f.cases.entries()) {
        const row = family.generate(i, 0);
        expect(row.content).toBe(c.content);
        expect(() =>
          f.solve(c.content.replace(/[1-9]\d*/, "0"), c.figureSpec),
        ).toThrow();
        expect(f.solve(c.content, c.figureSpec)).toBe(c.answer);
        expect(verifyDraft(family, row).errors).toEqual([]);
        expect(proofreadReasoningCase(f, c).changes).toEqual([]);
        expect(c.content).toMatch(/설명하시오\.$/);
        expect(c.content).toMatch(/까닭|근거|밝히고/);
        for (const x of c.methods) {
          expect(x.partial).not.toContain(x.full);
          expect(x.alternative).toContain("만점");
        }
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        const text = [
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap((x) => Object.values(x)),
        ].join("\n");
        expect(josaFaults(text)).toEqual([]);
        for (const line of text.split("\n"))
          expect(strayTex(line), line).toEqual([]);
        expect(row.rubric?.criteria.map((x) => x.points)).toEqual([2, 2, 1]);
        expect(row.rubric?.criteria[1]).toMatchObject({
          carryForward: { rule: "preserve-method-points" },
        });
        const method = row.rubric!.criteria[1]!;
        if (!("scoring" in method))
          throw new Error("서술형의 단계별 채점 기준이 없다.");
        expect(method.scoring.full).toContain("처음 한 곳에서만 감점");
        expect(method.scoring.full).toContain("결론 $1$점");
        expect(method.scoring.partial[0]?.condition).not.toContain("이어");
        expect(family.verify({ ...row, answer: "모름" }).valid).toBe(false);
        expect(() => f.solve(c.content.slice(0, -1), c.figureSpec)).toThrow();
        expect(() =>
          f.solve(c.content, { ...c.figureSpec, points: {} } as never),
        ).toThrow();
      }
    });
  it("같은 단답형·객관식에서 주어진 수를 그대로 가져오지 않는다", () => {
    const catalogs = [
      ROOT_CATALOG,
      EQUAL_CATALOG,
      OCT_CATALOG,
      TRAP_CATALOG,
      FOOT_CATALOG,
      ARC_CATALOG,
    ];
    const digits = (s: string) => s.match(/\d+/g)?.join(",") ?? "";
    for (const [i, bank] of catalogs.entries()) {
      const givens = bank.built().map((item) => digits(item.body.content));
      for (const c of families[i]!.cases)
        expect(givens).not.toContain(digits(c.content));
    }
  });
  it("교육과정에 맞춘 밑각 풀이와 부분 점수 근거를 명시한다", () => {
    for (const c of rows.slice(0, 2)) {
      expect(c.steps.join("")).toContain(
        String.raw`마지막 등식 $\sqrt{t^{2}}=t$`,
      );
      expect(c.methods[0].full).toContain(
        String.raw`마지막 등식 $\sqrt{t^{2}}=t$`,
      );
    }
    expect(rows[2]!.methods[0].partial).toContain("보각");
    for (const c of rows.slice(4, 6)) {
      const proof = c.steps.join("");
      expect(proof).not.toMatch(/원주각|270/);
      expect(proof).toContain("두 이등변삼각형의 밑각");
      expect(proof).toContain("내부에 있다");
      expect(c.methods[0].partial).toContain("정팔각형");
      expect(c.methods[0].partial).toContain("$0$점");
    }
    expect(rows[5]!.methods[0].partial).toContain("90");
    for (const c of rows.slice(6, 8))
      expect(c.methods[1].full.match(/\$1\$점/g)).toHaveLength(3);
    expect(rows[7]!.methods[1].full).toContain("320-64");
    for (const c of rows.slice(10)) {
      expect(c.methods[0].partial).toContain("같은 호");
      expect(c.methods[1].full).toContain("어느 항이 두 번");
      expect(c.methods[1].partial).toContain("소거");
    }
  });
  it("085 · 잘못 푼 근호의 부호와 직각삼각형", () => {
    for (const c of rows.slice(0, 2)) {
      const [, n, h] = c.content.match(/dfrac\{(\d+)\}\{(\d+)\}/)!.map(Number);
      const tan = c.content.includes("\\tan");
      const x = Math.asin(tan ? n! / h! : 1 - n! / h!);
      expect(tan ? x > 45 * degrees : x < 30 * degrees).toBe(true);
      const t = tan ? Math.cos(x) - Math.sin(x) : 2 * Math.sin(x) - 1;
      expect(t).toBeLessThan(0);
      expect(Math.abs(t) + (tan ? Math.cos(x) : Math.sin(x))).toBeCloseTo(
        n! / h!,
      );
      const [a, b] = c.answer.match(/\d+/g)!.map(Number);
      expect(a! / b!).toBeCloseTo(tan ? Math.tan(x) : Math.cos(x));
      expect(c.steps.join("")).not.toContain("\\sin^{2}");
    }
  });
  it("027 · 발문에 적힌 두 각과 길이 또는 넓이로 세 삼각형을 다시 만든다", () => {
    for (const n of [3, 4]) {
      const c = rows[n - 1]!;
      const [u, v, k] = c.content.match(/\d+/g)!.map(Number) as [
        number,
        number,
        number,
      ];
      const a = n === 3 ? k * Math.sqrt(3) : Math.sqrt(2 * k);
      const ob = data(c.answer).at(-1)!;
      const b = n === 3 ? ob : ob * Math.sqrt(2);
      const d = n === 3 ? ob : a;
      const area = (x: number, y: number, t: number) =>
        (x * y * Math.sin(t * degrees)) / 2;
      expect(area(a, b, u)).toBeCloseTo(area(b, d, v));
      expect(area(a, b, u)).toBeCloseTo(area(a, d, u + v));
      const { A, B, C, O } = points(n);
      expect(angle(A!, O!, B!)).toBeCloseTo(u, 3);
      expect(angle(B!, O!, C!)).toBeCloseTo(v, 3);
      expect(length(B!, O!) / length(A!, O!)).toBeCloseTo(b / a, 4);
      expect(c.answer).toContain(n === 3 ? "=7" : "=8\\sqrt{2}");
      if (n === 4) expect(c.answer).toContain("1:\\sqrt{2}:1");
    }
  });
  it("001 · 현의 길이와 중심각을 따로 대조하고 정팔각형으로 푼 값을 거른다", () => {
    for (const n of [5, 6]) {
      const c = rows[n - 1]!;
      const given = c.content
        .replace("\\sqrt{2}", "")
        .match(/\d+/g)!
        .map(Number);
      const ab = (n === 5 ? 1 : given[0]!) * Math.SQRT2;
      const bc = n === 5 ? given[0]! : Number(c.answer.slice(1, -1));
      const radius =
        n === 5 ? Number(c.answer.slice(1, -1)) : Math.sqrt(given[1]! / 2);
      const central = (s: number) =>
        (2 * Math.asin(s / (2 * radius))) / degrees;
      expect(central(ab) + central(bc)).toBeCloseTo(90);
      expect(central(ab)).not.toBeCloseTo(45);
      expect(central(bc)).not.toBeCloseTo(45);
      const p = points(n);
      for (const key of "ABCDEFGH")
        expect(length(p[key]!, p.O!)).toBeCloseTo(length(p.A!, p.O!), 3);
      expect(length(p.A!, p.B!) / length(p.B!, p.C!)).toBeCloseTo(ab / bc, 4);
    }
  });
  it("006 · 원에 그은 접선의 길이와 반지름으로 넓이를 구한다", () => {
    for (const n of [7, 8]) {
      const c = rows[n - 1]!;
      const [a, b] = data(c.content) as [number, number];
      const r2 = (a / 2) * (b / 2);
      const whole = (a + b) * Math.sqrt(r2);
      expect(c.answer).toBe(n === 7 ? `$${r2}\\pi$` : `$${whole}-${r2}\\pi$`);
      const { O, A, B, C } = points(n);
      const r = Math.abs(O!.y - C!.y);
      expect(r / length(B!, C!)).toBeCloseTo(Math.sqrt(r2) / b, 4);
      const distance =
        Math.abs(
          (O!.x - A!.x) * (B!.y - A!.y) - (O!.y - A!.y) * (B!.x - A!.x),
        ) / length(A!, B!);
      expect(distance).toBeCloseTo(r, 3);
    }
  });
  it("035 · 닮음비에 주어진 세 길이를 넣고 수선과 지름을 대조한다", () => {
    for (const n of [9, 10]) {
      const c = rows[n - 1]!;
      const [a, b, d] = data(c.content) as [number, number, number];
      const diameter = n === 9 ? a : (a * b) / d;
      const altitude =
        n === 9 ? (Math.sqrt(a * a - b * b) * Math.sqrt(a * a - d * d)) / a : d;
      // 다른 닮음 BDH와 BAC의 대응변 BD:BA=BH:BC
      const bc = n === 9 ? Math.sqrt(a * a - b * b) : a,
        bd = n === 9 ? Math.sqrt(a * a - d * d) : b;
      expect(bd / diameter).toBeCloseTo(altitude / bc);
      expect(c.answer).toBe(`$${Math.round(n === 9 ? altitude : diameter)}$`);
      const { A, B, C, D, H } = points(n);
      expect(angle(C!, H!, B!)).toBeCloseTo(90, 3);
      expect(angle(B!, C!, H!)).toBeCloseTo(angle(B!, A!, D!), 3);
      expect(length(B!, H!) / length(A!, B!)).toBeCloseTo(
        altitude / diameter,
        4,
      );
    }
  });
  it("045 · 그림에 그린 네 각을 재서 두 외각과 답을 확인한다", () => {
    for (const n of [11, 12]) {
      const c = rows[n - 1]!;
      const [e, p] = data(c.content);
      const { A, B, C, D, E, P } = points(n);
      expect(angle(A!, E!, D!)).toBeCloseTo(e!, 3);
      expect(angle(A!, P!, D!)).toBeCloseTo(p!, 3);
      const x = angle(A!, B!, D!),
        y = angle(B!, A!, C!);
      expect(c.answer).toBe(`$${Math.round(n === 11 ? y : x)}^{\\circ}$`);
      expect(x + y).toBeCloseTo(e!, 3);
      expect(x - y).toBeCloseTo(p!, 3);
    }
  });
});
