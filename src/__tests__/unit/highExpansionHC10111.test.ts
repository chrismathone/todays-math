// @vitest-environment node
/**
 * HC10111(인수분해 공식) 확장 판(`common1/x11.ts` · `common1/x11extra.ts`)만 지킨다.
 * 공용 시험(highExpansion.test.ts)이 검산 · 변조 · 겹침 · 상한 · 표기를 모든 차시에 대해 보고,
 * 여기서는 이 차시의 칸 수 · 정답 자리 · 오답의 값을 다시 계산한 것 · 깨진 조사 · 겹침 열쇠를 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { twinKeys, sameKeys } from "@/lib/examStudy/families/high/more";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";

const LESSON = "HC10111";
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
const num = (v: unknown) => Number(String(v).replaceAll("$", ""));

/** 오답마다 설명 문구에 맞는 규칙으로 값을 다시 계산해 견준다. */
function recompute(
  key: string,
  answer: (a: number[]) => number,
  rules: (a: number[]) => [RegExp, number][],
) {
  const rows = made(key);
  expect(rows.length).toBeGreaterThan(0);
  for (const { a, m } of rows) {
    const out = answer(a);
    expect(num(m.answer), key).toBe(out);
    for (const [v, why] of m.wrong ?? []) {
      const rule = rules(a).find(([re]) => re.test(String(why)));
      expect(rule, `${key} ${why}`).toBeDefined();
      // -0과 0을 같게 본다.
      expect(num(v) + 0, `${key} ${a} ${why}`).toBe(rule![1] + 0);
      expect(num(v)).not.toBe(out);
    }
  }
}

/** 공개한 문항과 합친 칸마다의 수. 바꾸면 보고서(high-common1-expand-e-20261224.md)의 표도 고친다. */
const HC10111_CELLS = {
  "기본 객관식": 24,
  "기본 단답형": 19,
  "기본 서술형": 21,
  "응용 객관식": 21,
  "응용 단답형": 28,
  "응용 서술형": 24,
  "심화하 객관식": 18,
  "심화하 단답형": 26,
  "심화하 서술형": 14,
  "심화중 객관식": 14,
  "심화중 단답형": 13,
  "심화중 서술형": 18,
  "심화상 객관식": 10,
  "심화상 단답형": 13,
  "심화상 서술형": 13,
};

describe("HC10111 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다(모자란 칸은 비슷한 문항으로 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(HC10111_CELLS);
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
      /이이\s/,
      /이다이므로/,
      /없다로/,
      /있다로/,
      /(을|를)(을|를)\s/,
      // «길이가»는 바른 글이라 «이가»는 보지 않는다.
      /가가\s/,
      /\$(이|가)(이|가)\s/,
      /\$(으로|로)(으로|로)/,
      /다다\./,
      /했다\.다/,
      /계수이 /,
      /[a-z]이 (양수|음수)/,
    ];
    const bad: string[] = [];
    for (const { f, items } of xDrafts)
      for (const [v, d] of items.entries()) {
        const note = [...f.high.notes.values()][v];
        const text = [
          d.content,
          d.solution,
          JSON.stringify(d.rubric ?? ""),
          note?.branch ?? "",
          ...(note?.distractors ?? []),
        ].join("\n");
        for (const re of broken)
          if (re.test(text)) bad.push(`${f.id} ${v + 1} ${re}`);
      }
    expect(bad).toEqual([]);
  });

  it("양 끝이 세제곱인 네 항: 오답의 값은 그 설명대로 계산한 값이다", () => {
    recompute(
      "one-cube-from-ends",
      ([p, q]) => 3 * p * q * (p + q),
      ([p, q]) => [
        [/3\$을 곱하지 않았다/, p * q * (p + q)],
        [/모든 계수의 합/, (p + q) ** 3],
        [/\$b\$를 구하지 않고/, 3 * p * p * q],
        [/\$a\$를 구하지 않고/, 3 * p * q * q],
        [/\$n=/, 3 * p * -q * (p - q)],
      ],
    );
  });

  it("세제곱의 합 · 차의 계수: 오답의 값은 그 설명대로 계산한 값이다", () => {
    recompute(
      "coefficients-of-cube-factors",
      ([p, k]) => p + k + p * p - p * k + k * k,
      ([p, k]) => [
        [/부호를 일차식과 같게/, p + k + p * p + p * k + k * k],
        [/가운데 항을 빠뜨렸다/, p + k + p * p + k * k],
        [/일차식의 제곱/, p + k + (p + k) ** 2],
        [/의 공식을 썼다/, p - k + p * p + p * k + k * k],
        [/\$y\$의 계수의 부호를 반대로/, p - k + p * p - p * k + k * k],
        [/계수를 \$2\$배로/, p + k + p * p - 2 * p * k + k * k],
        [/\$y\^2\$의 계수를 제곱하지/, p + k + p * p - p * k + k],
        [/\$x\^2\$의 계수를 제곱하지/, p + k + p - p * k + k * k],
      ],
    );
  });

  it("옮긴 네제곱식: 오답의 값은 그 설명대로 계산한 값이다", () => {
    recompute(
      "shifted-fourth-power-formula",
      ([p, k]) => 2 * p * p + 4 * p + 2 * k * k,
      ([p, k]) => [
        [/모두 \$t\^2\+/, 2 * (2 * p + k) + 2 * (p * p + p * k + k * k)],
        [/모두 \$t\^2-/, 2 * (2 * p - k) + 2 * (p * p - p * k + k * k)],
        [/되돌리지 않았다/, 2 * k * k],
        [/상수항/, 2 * p * p + 2 * k * k],
        [/인수 하나만/, 2 * p + k + p * p + p * k + k * k],
        [/되돌릴 때/, 2 * p * p - 4 * p + 2 * k * k],
        [/모든 계수를 더하였다/, 2 * p * p + 4 * p + 2 * k * k + 2],
      ],
    );
  });

  it("합 · 제곱의 합 · 곱에서 세제곱의 합: 오답의 값은 그 설명대로 계산한 값이다", () => {
    recompute(
      "three-letter-from-sum-square-product",
      ([a, b, c]) => a ** 3 + b ** 3 + c ** 3,
      ([a, b, c]) => {
        const S = a + b + c;
        const Q = a * a + b * b + c * c;
        const R = a * b * c;
        const e2 = a * b + b * c + c * a;
        return [
          [/더하지 않았다\.$/, S * (Q - e2)],
          [/부호를 반대로/, S * (Q + e2) + 3 * R],
          [/2\$로 나누지 않았다/, S * (Q - 2 * e2) + 3 * R],
          [/더하지 않고 뺐다/, S * (Q - e2) - 3 * R],
          [/\(a\+b\+c\)\^3\$으로/, S ** 3],
        ];
      },
    );
  });

  it("두 경우가 나오는 세 문자 공식: 두 경우를 실제 수로 대어 답과 오답을 다시 구한다", () => {
    recompute(
      "two-cases-of-the-three-letter-identity",
      ([p, q]) => {
        // a+b+c=0인 예(x, y, z가 0이 아님)와 a=b=c인 예에서 실제로 식의 값을 구해 더한다.
        const value = (x: number, y: number, z: number) =>
          ((x + p * y) * (p * y + q * z) * (q * z + x)) / (x * y * z);
        const first = value(p * q, q, -2 * p); // a=pq, b=pq, c=-2pq
        const second = value(p * q, q, p); // a=b=c=pq
        expect((p * q) ** 3 + (p * q) ** 3 + (-2 * p * q) ** 3).toBe(
          3 * (p * q) * (p * q) * (-2 * p * q),
        );
        return first + second;
      },
      ([p, q]) => [
        [/둘째 인수가/, -p * q],
        [/첫째 인수가/, 8 * p * q],
        [/부호를 틀렸다/, 9 * p * q],
        [/두 값을 \$-1\$, \$8\$로/, 7],
        [/둘째 경우에서만/, 8 - p * q],
        [/첫째 경우에서만/, 8 * p * q - 1],
        [/x=y=z\$로 잘못/, -p * q + (1 + p) * (p + q) * (q + 1)],
        [/곱하였다/, -8 * p * p * q * q],
      ],
    );
  });

  it("세제곱의 차가 주어진 수: 자연수의 짝이 하나뿐이고 답은 그 합이다", () => {
    for (const { a, m } of made("cube-gap-equals-a-number")) {
      const [x, y] = a;
      const N = x ** 3 - y ** 3;
      const pairs: [number, number][] = [];
      for (let u = 1; u ** 3 - (u - 1) ** 3 <= N; u++)
        for (let w = 1; w < u; w++)
          if (u ** 3 - w ** 3 === N) pairs.push([u, w]);
      expect(pairs).toEqual([[x, y]]);
      expect(num(m.answer)).toBe(x + y);
    }
  });

  it("세제곱식의 관계로 묻는 두 실수: 답의 xy, x²+y²로 실제 두 실수가 있다", () => {
    for (const key of [
      "sum-and-product-from-a-cube-sum",
      "two-reals-with-a-cubic-relation",
    ])
      for (const { m } of made(key)) {
        const [xy, q] = [...m.answer.matchAll(/=(-?\d+)\$/g)].map((r) =>
          Number(r[1]),
        );
        // (x-y)²=x²+y²-2xy>0 이면 서로 다른 두 실수가 있다.
        expect(q - 2 * xy, `${key} ${m.answer}`).toBeGreaterThan(0);
      }
  });

  it("겹침 열쇠: x를 -x로 바꾼 식 · 두 문자를 맞바꾼 식을 같은 것으로 본다", () => {
    const tw = (key: string, ...a: number[]) => twinKeys(spec(key), a);
    const sk = (key: string, ...a: number[]) => sameKeys(spec(key), a);
    // (3x+2)³과 x를 -x로 바꾸고 -1을 곱한 (3x-2)³
    expect(tw("one-cube-from-ends", 3, 2)).toEqual(
      tw("one-cube-from-ends", 3, -2),
    );
    // 27x³+8y³과 8x³+27y³(x, y를 맞바꿈)
    expect(sk("coefficients-of-cube-factors", 3, 2)).toEqual(
      sk("coefficients-of-cube-factors", 2, 3),
    );
    // (x+2)⁴+…과 (x-2)⁴+…
    expect(tw("shifted-fourth-power-formula", 2, 3)).toEqual(
      tw("shifted-fourth-power-formula", -2, 3),
    );
  });
});
