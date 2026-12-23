// @vitest-environment node
/**
 * HC10110(나머지정리와 인수정리) 확장 판(`common1/x10.ts` · `common1/x10extra.ts`)만 지킨다.
 * 공용 시험(highExpansion.test.ts)이 검산 · 변조 · 겹침 · 상한 · 표기를 모든 차시에 대해 보고,
 * 여기서는 이 차시의 칸 수 · 정답 자리 · 오답의 값을 다시 계산한 것 · 깨진 조사 · 겹침 열쇠를 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { E, at, divide, same } from "@/lib/examStudy/families/high/check";
import { twinKeys, sameKeys } from "@/lib/examStudy/families/high/more";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";

const LESSON = "HC10110";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof wide)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const drafts = (fs: typeof wide) =>
  fs.map((f) => ({
    f,
    items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)),
  }));
const xDrafts = drafts(wide);
const v1Drafts = drafts(v1);
const spec = (key: string): HighSpec =>
  wide.find((f) => f.id.endsWith(`-${key}`))!.high.spec;
const made = (key: string) =>
  spec(key).args.map((a) => ({
    a: a as number[],
    m: spec(key).make(...(a as never[])),
  }));

/** 공개한 문항과 합친 칸마다의 수. 바꾸면 보고서(high-common1-expand-e-20261224.md)의 표도 고친다. */
const HC10110_CELLS = {
  "기본 객관식": 36,
  "기본 단답형": 36,
  "기본 서술형": 36,
  "응용 객관식": 36,
  "응용 단답형": 31,
  "응용 서술형": 32,
  "심화하 객관식": 36,
  "심화하 단답형": 36,
  "심화하 서술형": 36,
  "심화중 객관식": 31,
  "심화중 단답형": 34,
  "심화중 서술형": 36,
  "심화상 객관식": 36,
  "심화상 단답형": 28,
  "심화상 서술형": 23,
};

describe("HC10110 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다(모자란 칸은 비슷한 문항으로 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(HC10110_CELLS);
  });

  it("객관식 한 유형에서 한 정답 번호가 삼분의 일을 넘지 않는다(공개한 판과 합쳐)", () => {
    const bad: string[] = [];
    for (const { f, items } of xDrafts) {
      if (f.formats[0] !== "객관식") continue;
      const base = v1Drafts.find((d) => d.f.id === f.high.base);
      const all = [...items, ...(base?.items ?? [])];
      const seats = new Map<string, number>();
      for (const d of all) seats.set(d.answer, (seats.get(d.answer) ?? 0) + 1);
      for (const [s, c] of seats)
        if (c > Math.ceil(all.length / 3))
          bad.push(`${f.id} ${s} ${c}/${all.length}`);
    }
    expect(bad).toEqual([]);
  });

  it("깨진 조사 · 어미가 없다", () => {
    const broken = [
      /방향를/,
      /이다이므로/,
      /없다로/,
      /있다로/,
      /(을|를)(을|를)\s/,
      /(이|가)(이|가)\s/,
      /\$(으로|로)(으로|로)/,
      /다다\./,
      /했다\.다/,
    ];
    const bad: string[] = [];
    for (const { f, items } of xDrafts)
      for (const [v, d] of items.entries()) {
        const note = [...f.high.notes.values()][v];
        const text = [
          d.content,
          d.solution,
          JSON.stringify(d.rubric ?? ""),
          ...(note?.distractors ?? []),
        ].join("\n");
        for (const re of broken)
          if (re.test(text)) bad.push(`${f.id} ${v + 1} ${re}`);
      }
    expect(bad).toEqual([]);
  });

  it("x³-4x로 나눈 나머지: 오답의 값은 그 설명대로 계산한 값이다", () => {
    for (const { a, m } of made("powers-over-x-cubed-minus-4x")) {
      const [n, k, p, e] = a;
      const F = `x^${n}${p > 0 ? "+" : ""}${p}x^${k}${e >= 0 ? "+" : ""}${e}`;
      const R = divide(E(F), E("x^3-4x"))[1];
      const [A, B, C] = [2, 1, 0].map((j) => coefOf(R, j));
      const rules: [RegExp, number][] = [
        [/4\$를 곱하지 않았다/, 1 + p + e],
        [/x=2\$를 대입/, 2 ** n + p * 2 ** k + e],
        [/한 번 더 곱했다/, 4 * (A + B) + C],
        [/a-b\+c/, A - B + C],
        [/상수항을 빠뜨렸다/, A + B],
      ];
      expect(m.answer).toBe(`$${A + B + C}$`);
      for (const [v, why] of m.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(String(why)));
        expect(rule, String(why)).toBeDefined();
        expect(Number(v), String(why)).toBe(rule![1]);
        expect(Number(v)).not.toBe(A + B + C);
      }
    }
  });

  it("(x²+1)(x-1)로 나눈 나머지: 답은 나눗셈으로 구한 R(-1)이고 주어진 식에 -1을 넣은 값과 다르다", () => {
    for (const { a, m } of made(
      "powers-over-x-squared-plus-one-times-linear",
    )) {
      const [n, k, p, e] = a;
      const pw = (j: number) => `x^{${j}}`;
      const F = `${pw(n)}${p > 0 ? "+" : ""}${p}${pw(k)}${e >= 0 ? "+" : ""}${e}`;
      expect(same(E(F), E(String(m.slots[0])))).toBe(true);
      const R = divide(E(F), E("x^3-x^2+x-1"))[1];
      expect(m.answer).toBe(`$${at(R, "x", -1)}$`);
      expect(at(R, "x", -1)).not.toBe(at(E(F), "x", -1));
    }
  });

  it("제곱식의 나머지와 같은 나머지로 정하는 삼차식: 채점 오류를 따르면 답에 이르지 않는다", () => {
    for (const { a } of made("monic-cubic-with-equal-remainders")) {
      const [r, s, t, q, m, b, d] = a;
      const f = (x: number) => (x - r) ** 2 * (x - d) + m * x + b;
      // 몫을 1로 본 식, f(-q)로 구한 값, 나머지의 값을 빠뜨려 구한 d는 모두 답과 다르다.
      expect((q - r) ** 2 + m * q + b).not.toBe(f(q));
      expect(f(-q)).not.toBe(f(q));
      const A = (t - r) ** 2 - (s - r) ** 2;
      expect(((t - r) ** 2 * t - (s - r) ** 2 * s) / A).not.toBe(d);
      // 근의 부호를 바꾸어 세운 방정식의 해도 d와 다르다(정해지지 않으면 NaN).
      const [u, v] = s !== 0 ? [-s, t] : [s, -t];
      const A2 = (v - r) ** 2 - (u - r) ** 2;
      if (A2 !== 0)
        expect(
          ((v - r) ** 2 * v - (u - r) ** 2 * u + m * (v - u)) / A2,
        ).not.toBe(d);
    }
  });

  it("두 제곱식의 나머지로 구하는 삼차식의 나머지: 답은 나눗셈으로 맞고 오답은 둘 중 한 제곱식의 나머지가 어긋난다", () => {
    for (const { m } of made("two-square-divisors-cubic-remainder")) {
      const ans = E(m.answer.replaceAll("$", ""));
      const [d1, R1, d2, R2] = m.slots.map(String);
      const sq = (d: string) => E(`(${d})^2`);
      expect(same(divide(ans, sq(d1))[1], E(R1))).toBe(true);
      expect(same(divide(ans, sq(d2))[1], E(R2))).toBe(true);
      expect(m.wrong?.length).toBeGreaterThanOrEqual(4);
      for (const [w] of m.wrong ?? []) {
        const W = E(String(w));
        const ok =
          same(divide(W, sq(d1))[1], E(R1)) &&
          same(divide(W, sq(d2))[1], E(R2));
        expect(ok, String(w)).toBe(false);
      }
    }
  });

  it("겹침 열쇠: 평행이동 · x를 -x로 바꾼 조건과 묻는 곳만 바꾼 조건을 같은 것으로 본다", () => {
    const tw = (key: string, ...a: number[]) => twinKeys(spec(key), a);
    // f(x)=(x-1)²(x-2)-2x+4와 x를 1만큼 옮긴 f(x)=x²(x-1)-2x+2(R(r)가 같음), 묻는 곳만 다른 조건
    expect(
      tw("monic-cubic-with-equal-remainders", 1, 0, 3, -2, -2, 4, 2),
    ).toEqual(tw("monic-cubic-with-equal-remainders", 0, -2, 1, 2, -2, 2, 1));
    // -f(-x): (r, d, m, b) → (-r, -d, m, -b)
    expect(
      tw("monic-cubic-with-equal-remainders", 1, 0, 3, -2, -2, 4, 2),
    ).toEqual(
      tw("monic-cubic-with-equal-remainders", -1, 0, -3, 2, -2, -4, -2),
    );
    // x³-k³: x를 -x로 바꾸면 k, m의 부호가 바뀐다.
    const k3 = (k: number, m: number, b: number, a: number) => [
      k,
      m,
      b,
      a,
      3 * k * k * a + m * k + b,
    ];
    expect(
      sameKeys(spec("remainder-by-a-difference-of-cubes"), k3(1, 3, -4, 3)),
    ).toEqual(
      sameKeys(spec("remainder-by-a-difference-of-cubes"), k3(-1, -3, -4, 3)),
    );
  });
});

/** 다항식의 x^j의 계수(수) */
function coefOf(R: ReturnType<typeof E>, j: number): number {
  // 세 점의 값으로 이차 이하 다항식의 계수를 푼다(R은 이차 이하).
  const [y0, y1, y2] = [0, 1, -1].map((x) => at(R, "x", x));
  const c = y0;
  const a = (y1 + y2) / 2 - c;
  const b = (y1 - y2) / 2;
  return [c, b, a][j];
}
