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
  "기본 객관식": 19,
  "기본 단답형": 15,
  "기본 서술형": 21,
  "응용 객관식": 21,
  "응용 단답형": 32,
  "응용 서술형": 28,
  "심화하 객관식": 18,
  "심화하 단답형": 22,
  "심화하 서술형": 10,
  "심화중 객관식": 15,
  "심화중 단답형": 13,
  "심화중 서술형": 18,
  "심화상 객관식": 10,
  "심화상 단답형": 13,
  "심화상 서술형": 18,
};
/** √R을 k√n 꼴로 적은 글(제곱수이면 정수) */
function rad(R: number): string {
  let n = R;
  for (let q = 2; q * q <= n; q++) while (n % (q * q) === 0) n /= q * q;
  const f = Math.round(Math.sqrt(R / n));
  return n === 1 ? `${f}` : `${f === 1 ? "" : f}\\sqrt{${n}}`;
}
type Crit = {
  expected: string;
  alternatives?: string[];
  errors?: string[];
  scoring?: { partial?: { condition: string }[] };
};
const crits = (d: { rubric?: unknown }) =>
  ((d.rubric ?? { criteria: [] }) as { criteria: Crit[] }).criteria;
const itemsOf = (key: string) =>
  xDrafts.find((d) => d.f.id.endsWith(`-${key}`))!.items;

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
        [
          /모두 \$\([^)]*\)\^2\+/,
          2 * (2 * p + k) + 2 * (p * p + p * k + k * k),
        ],
        [/모두 \$\([^)]*\)\^2-/, 2 * (2 * p - k) + 2 * (p * p - p * k + k * k)],
        [/대신 \$x\$를 넣었다/, 2 * k * k],
        [/상수항/, 2 * p * p + 2 * k * k],
        [/인수 하나만/, 2 * p + k + p * p + p * k + k * k],
        [/대신 \$x[+-]\d+\$를 넣었다/, 2 * p * p - 4 * p + 2 * k * k],
        [/모든 계수를 더하였다/, 2 * p * p + 4 * p + 2 * k * k + 2],
      ],
    );
  });

  it("옮긴 네제곱식: 치환(t)을 쓰지 않고 일차식을 공식의 A에 넣는다 · 두 인수를 같게 놓아도 답이 같은 x-1은 없다", () => {
    for (const { a, m } of made("shifted-fourth-power-formula")) {
      const text = [
        ...m.steps.map((s) => (typeof s === "string" ? s : s.join(" "))),
        ...(m.wrong ?? []).map(([, w]) => String(w)),
      ].join("\n");
      expect(text).not.toMatch(/t\^|=t\$|\$t\$|되돌/);
      expect(text).toContain("$A=x");
      expect(a[0]).not.toBe(-1);
    }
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
    // (x+2)⁴+…과 (x-2)⁴+…, 평행이동한 (x+3)⁴+…과 (x-1)⁴+…(검토 39 · 40)
    expect(tw("shifted-fourth-power-formula", 2, 3)).toEqual(
      tw("shifted-fourth-power-formula", -2, 3),
    );
    expect(tw("shifted-fourth-power-formula", 3, 2)).toEqual(
      tw("shifted-fourth-power-formula", -1, 2),
    );
  });

  it("HC10111 검토의 겹침: 부호 · 배수 · 평행이동 · 문자 바꾸기로 같아지는 짝은 열쇠가 같다", () => {
    const tw = (key: string, ...a: number[]) => twinKeys(spec(key), a);
    // z의 부호만 다른 (x-y+4z)²과 (x-y-4z)²(16 ↔ 공개-20), y, z를 맞바꾸고 부호만 다른 짝(17 ↔ 18)
    expect(tw("six-terms-into-one-square~2", -1, 4)).toEqual(
      tw("six-terms-into-one-square~2", -1, -4),
    );
    expect(tw("six-terms-into-one-square~2", -4, -2)).toEqual(
      tw("six-terms-into-one-square~2", 2, -4),
    );
    // 두 일차식의 세제곱의 차: x를 -x로 바꾸면 a-2b의 부호만 바뀐다
    expect(tw("gap-of-two-linear-cubes~2", 3, 1, 0)).toEqual(
      tw("gap-of-two-linear-cubes~2", -3, -1, 0),
    );
    // 세제곱의 합이 0: 평행이동하고 부호를 바꾼 짝(61 ↔ 62)
    expect(tw("three-cubes-with-zero-sum~2", -1, 9)).toEqual(
      tw("three-cubes-with-zero-sum~2", -1, -13),
    );
    // 79와 공개-70: 다항식이 같고 묻는 것만 다르다
    // (마지막 재검토 80 뒤로 합을 묻는 꼴은 `sum:p` 열쇠를 더 갖는다 — 다항식의 열쇠는 함께 갖는다)
    expect(tw("signs-inside-a-three-term-square~2", 2, 3, 1, 0)).toContain(
      tw("signs-inside-a-three-term-square~2", 2, 3, 0, 1)[0],
    );
    // 평균을 뺀 세 수가 (-2, 1, 1)과 (-4, 2, 2)(111 ↔ 공개-107 — 반으로 줄이고 평행이동)
    expect(tw("cubes-from-the-mean~2", 1, 1, 1)).toEqual(
      tw("cubes-from-the-mean~2", -1, 2, 2),
    );
    // 세 수 (1, 2, -3)과 (-2, -4, 6)(115 ↔ 공개-111)
    expect(tw("three-reals-with-one-cubic-relation~2", 1, 2)).toEqual(
      tw("three-reals-with-one-cubic-relation~2", -4, -2),
    );
    // 늘린 문항의 열쇠는 공개한 판의 열쇠와 겹치지 않는다
    for (const key of [
      "six-terms-into-one-square~2",
      "gap-of-two-linear-cubes~2",
      "three-cubes-with-zero-sum~2",
      "signs-inside-a-three-term-square~2",
      "cubes-from-the-mean~2",
      "three-reals-with-one-cubic-relation~2",
    ]) {
      const s = spec(key);
      const base = v1.find(
        (f) =>
          f.id === key.replace("~2", "") ||
          f.id.endsWith(`-${key.replace("~2", "")}`),
      )!;
      const pub = new Set(
        base.high.spec.args.flatMap((a) => twinKeys(s, a as never[])),
      );
      const mine = s.args.flatMap((a) => twinKeys(s, a as never[]));
      expect(
        mine.filter((k) => pub.has(k)),
        key,
      ).toEqual([]);
      expect(new Set(mine).size, key).toBe(mine.length);
    }
  });

  it("두 일차식의 세제곱의 차 · 합이 0인 세제곱: 서로의 배수가 되는 d는 쓰지 않는다(공개한 판의 1의 배수는 빼고)", () => {
    const pubGap = [1, 5];
    const gap = made("gap-of-two-linear-cubes~2").map(({ a }) =>
      Math.abs(a[0] - 2 * a[1]),
    );
    const zero = made("three-cubes-with-zero-sum~2").map(({ a }) =>
      Math.abs(a[1] - 2 * a[0]),
    );
    const multiple = (vs: number[], pub: number[]) =>
      vs.some((v, i) =>
        [...vs.filter((_, j) => j !== i), ...pub].some(
          (w) => w > 1 && v !== w && (v % w === 0 || w % v === 0),
        ),
      ) || vs.some((v) => pub.includes(v));
    expect(multiple(gap, pubGap)).toBe(false);
    expect(multiple(zero, [5, 7])).toBe(false);
  });

  it("오답 설명은 적힌 대로 계산한 값이다 — 공개 유형을 늘린 것", () => {
    recompute(
      "four-terms-into-one-cube~2",
      ([a, b]) => a + b,
      ([a, b]) => [
        [/둘째 항의 부호/, a - b],
        [/곱을 구했다/, a * b],
        [/부호를 모두 반대로/, -a - b],
        [/세제곱의 계수를 그대로/, a ** 3 + b ** 3],
        [/\$b\$를 더하지 않고/, a],
      ],
    );
    const mate = (a: number, b: number, x: number, s: number) =>
      (2 * x + a) ** 2 + s * (2 * x + a) * (x + b) + (x + b) ** 2;
    recompute(
      "gap-of-two-linear-cubes~2",
      ([a, b]) => mate(a, b, 1, 1),
      ([a, b]) => [
        [/부호를 반대로/, mate(a, b, 1, -1)],
        [/\$AB\$를 빠뜨렸다/, mate(a, b, 1, 0)],
        [/두 배로/, mate(a, b, 1, 2)],
        [/상수항까지/, mate(a, b, 1, 1) + a - b],
        [/\$d\$를 더하지 않고/, mate(a, b, 1, 1) - mate(a, b, 0, 1)],
      ],
    );
    const four = (p: number, k: number) => [
      2 * p + 2 * p * k + 2 * k,
      2 * p - 2 * p * k - 2 * k,
      -2 * p - 2 * p * k + 2 * k,
      -2 * p + 2 * p * k - 2 * k,
    ];
    recompute(
      "signs-inside-a-three-term-square~2",
      ([p, k, f]) => {
        const vs = four(p, k);
        return f ? Math.min(...vs) + Math.max(...vs) : Math.min(...vs);
      },
      ([p, k, f]) => {
        const vs = four(p, k);
        const out = f ? Math.min(...vs) + Math.max(...vs) : Math.min(...vs);
        return [
          [/관계없이/, f ? 0 : -2 * p - 2 * p * k - 2 * k],
          [/모두 음수/, vs[3]],
          [/\(-, \+\)/, vs[2]],
          [/\(\+, -\)/, vs[1]],
          [/최댓값만/, Math.max(...vs)],
          [/최솟값만/, Math.min(...vs)],
          [/차를 구했다/, Math.max(...vs) - Math.min(...vs)],
          [/부호가 같은 두 경우/, vs[0] + vs[3]],
          [/2\$?를 곱하지/, out / 2],
          [/모두 양수/, vs[0]],
        ];
      },
    );
    recompute(
      "positive-numbers-forced-equal~2",
      ([p, k, t]) => t * (t / p) * (t / k),
      ([p, k, t]) => {
        const [a, b, c] = [t, t / p, t / k];
        return [
          [/a=b=c=/, t ** 3],
          [/두 문자씩/, a * b + b * c + c * a],
          [/3\$?을 곱했다/, (a + b + c) * 3],
          [/\$c\$의 값을 \$b\$의 값과/, t * b * b],
          [/\$b\$의 값을 \$c\$의 값과/, t * c * c],
          [/합을 더했다/, a * b * c + a + b + c],
        ];
      },
    );
    recompute(
      "integer-valued-cubic-fraction~2",
      ([b, a]) => {
        const D = a - b ** 3;
        return Array.from({ length: Math.abs(D) }, (_, i) => i + 1).filter(
          (v) => D % v === 0 && v > b,
        ).length;
      },
      ([b, a]) => {
        const D = a - b ** 3;
        const ds = Array.from({ length: Math.abs(D) }, (_, i) => i + 1).filter(
          (v) => D % v === 0,
        );
        const good = ds.filter((v) => v > b).length;
        const ofA = Array.from({ length: Math.abs(a) }, (_, i) => i + 1).filter(
          (v) => a % v === 0 && v > b,
        ).length;
        return [
          [/자연수가 되지 않는 값/, ds.length],
          [/음의 약수/, 2 * ds.length],
          [/인 경우를 빠뜨렸다/, good - 1],
          [/0\$ 이상으로/, ds.filter((v) => v >= b).length],
          [/분자의 상수항/, ofA],
        ];
      },
    );
  });

  it("무리수인 두 수의 숨은 차: 보기는 √의 꼴이고 오답은 적힌 대로 계산한 값이다", () => {
    const rows = made("hidden-difference-with-an-irrational-sum");
    expect(rows.length).toBe(4);
    for (const { a, m } of rows) {
      const [k, mm] = a;
      const D = k * k + 4 * mm;
      expect(Number.isInteger(Math.sqrt(D))).toBe(false);
      expect(m.answer).toBe(`$${rad(D)}$`);
      const rules: [RegExp, string][] = [
        [/\+2xy\$/, rad(k * k + 2 * mm)],
        [/그대로 더하여/, rad(k + 4 * mm)],
        [/\+xy\$로/, rad(k * k + mm)],
        [/제곱근을 구하지/, `${D}`],
        [/차를 답했다/, `${k}`],
        [/4xy-\(x-y\)\^2/, rad(4 * mm - k * k)],
        [/의 계수 \$\d+\$를 \$x-y\$의 값으로/, rad(9 * k * k + 4 * mm)],
        [/우변의/, rad(k ** 6 + 4 * mm)],
      ];
      for (const [v, why] of m.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(String(why)));
        expect(rule, String(why)).toBeDefined();
        expect(String(v)).toBe(rule![1]);
      }
    }
  });

  it("잘못 풀어도 정답이 나오는 수를 쓰지 않는다(검토 5)", () => {
    // x의 계수가 1이면 합과 차의 공식을 맞바꾸어도 답이 같다
    for (const { a } of made("coefficients-of-cube-factors"))
      expect(a[0]).toBeGreaterThan(1);
    // 상자: 높이가 x의 값이나 1이면 밑넓이에 높이를 넣거나 밑넓이만 답해도 정답
    for (const { a } of made("box-with-the-volume-of-two-cubes~2")) {
      const [p, k, v] = a;
      expect(p * v + k).not.toBe(v);
      expect(p * v + k).not.toBe(1);
    }
    // 삼각형: 등식을 지우면 개수가 달라진다
    for (const { a } of made("triangles-from-cubes-of-gaps~2")) {
      const [L] = a;
      let all = 0;
      for (let x = 1; x <= L; x++)
        for (let y = x; y <= L; y++) {
          const z = L - x - y;
          if (z >= y && x + y > z) all++;
        }
      const n = Math.ceil(L / 2) - 1 - Math.floor(L / 4);
      expect(all, `둘레 ${L}`).toBeGreaterThan(n);
    }
  });

  it("채점 기준 · 해설의 고침(검토 2 · 붙임)", () => {
    for (const d of itemsOf("match-the-three-letter-formula~2")) {
      const c = crits(d)[0];
      expect(c.alternatives!.join(" ")).not.toMatch(/한 문자에 대하여 정리/);
      expect(c.alternatives!.join(" ")).toMatch(/bc\$를 먼저 구한 뒤/);
    }
    // 두 세제곱이 모두 양수이면 «부호를 빠뜨렸다»는 일어날 수 없다
    for (const { a, m } of made("match-the-three-letter-formula~2")) {
      const line = m.steps[0] as readonly string[];
      if (a[0] > 0 && a[1] > 0) expect(line[3]).not.toMatch(/부호/);
    }
    for (const d of itemsOf("value-of-a-four-term-cube")) {
      expect(d.solution).not.toMatch(/세제곱수와 그/);
      expect(d.solution).toMatch(/3a\^2b\$, \$3ab\^2\$ 꼴/);
      const all = crits(d)
        .flatMap((c) => c.alternatives ?? [])
        .join(" ");
      expect(all).not.toMatch(/바로 넣어|내림차순으로 정리/);
    }
    for (const d of itemsOf("fourth-power-formula-backwards")) {
      expect(d.solution).toMatch(/\(x\+y\)\^2=x\^2\+y\^2\+2xy=\d+/);
      expect(d.solution).toMatch(/\(x-y\)\^2=x\^2\+y\^2-2xy=\d+/);
    }
    for (const d of itemsOf("box-with-the-volume-of-two-cubes~2")) {
      expect(crits(d)[0].alternatives!.join(" ")).toMatch(/식으로 나타내면/);
      expect(crits(d)[3].errors!.join(" ")).toMatch(/대신 높이/);
    }
    for (const d of itemsOf("three-reals-with-one-cubic-relation~2")) {
      const cs = crits(d);
      for (const i of [0, 1, 2])
        expect(cs[i].alternatives!.join(" "), `기준 ${i + 1}`).toMatch(
          /인수정리/,
        );
      expect(cs[2].alternatives!.join(" ")).not.toMatch(/곱하거나/);
      expect(cs[2].alternatives!.join(" ")).toMatch(/3abc\$와 같게/);
    }
    for (const d of itemsOf("triangles-from-cubes-of-gaps~2")) {
      const L = Number(/둘레의 길이가 \$(\d+)\$/.exec(d.content)![1]);
      const e = crits(d)[3].errors!.join(" ");
      if (L % 2) expect(e, `둘레 ${L}`).toMatch(/1\$부터 세었다/);
      else expect(e, `둘레 ${L}`).toMatch(/경계의 값/);
    }
    for (const d of itemsOf("zero-sum-integers-with-cube-sum~2")) {
      expect(d.solution).toMatch(/구한 순서쌍은 맞다/);
      expect(d.solution).toMatch(/모두 살폈으므로 빠진 순서쌍은 없다/);
      // 버린 p에는 까닭(나누어떨어지지 않음 / 이웃한 두 곱 사이)이 있다
      for (const m of d.solution.matchAll(
        /\$p=\d+\$이면 [^.]*자연수 \$q\$가 없다/g,
      ))
        expect(m[0]).toMatch(/나누어떨어지지 않으므로|커지므로/);
      const c = crits(d)[3];
      if (/\$p\$는 \$1\$ 이하/.test(d.solution)) {
        expect(c.errors!.join(" ")).toMatch(/범위를 정하지 않고/);
        expect(c.scoring?.partial?.map((p) => p.condition).join(" ")).toMatch(
          /범위만 정하였다/,
        );
      }
    }
    for (const d of itemsOf("cube-gap-equals-a-number"))
      for (const m of d.solution.matchAll(
        /\$x-y=\d+\$이면 [^,.]*자연수 \$y\$가 없/g,
      ))
        expect(m[0]).toMatch(/3\$의 배수|커지므로|이미/);
  });

  it("난도를 옮긴 새 구조(검토 6): 응용", () => {
    for (const key of [
      "fourth-power-formula-backwards",
      "two-reals-with-a-cubic-relation",
    ])
      expect(spec(key).difficulty, key).toBe("응용");
  });

  it("마지막 재검토: x를 ±2t로 바꾸어 배수가 되는 짝과 답이 p로만 정해지는 짝이 없다(28 · 80)", () => {
    const odd = (v: number) => {
      let n = Math.abs(v);
      while (n > 0 && n % 2 === 0) n /= 2;
      return n;
    };
    // (2x+a)³-(x+b)³: 평행이동으로 a-2b만 남고, a, b가 모두 짝수이면 x=±2t로 8배(-8배)가 된다.
    const gapKey = (a: number, b: number) => odd(a - 2 * b);
    const key = "gap-of-two-linear-cubes";
    const pubSpec = v1.find((f) => f.id.endsWith(`-${key}`))!.high.spec;
    const pub = pubSpec.args.map((a) => gapKey(...(a as [number, number])));
    const mine = made(`${key}~2`).map(({ a: [a, b] }) => gapKey(a, b));
    expect(mine.length).toBeGreaterThan(0);
    for (const k of mine) expect(pub, String(mine)).not.toContain(k);
    expect(new Set(mine).size).toBe(mine.length);
    for (const {
      a: [a, b],
    } of made(`${key}~2`))
      if (a % 2 === 0 && b % 2 === 0)
        expect(pub).not.toContain(gapKey(a / 2, b / 2));
    // 최댓값과 최솟값의 합(f=1)은 4p — p가 같으면 답도 같다.
    const sKey = "signs-inside-a-three-term-square";
    const sPub = v1.find((f) => f.id.endsWith(`-${sKey}`))!.high.spec;
    const sums = [
      ...sPub.args.map((a) => a as number[]),
      ...made(`${sKey}~2`).map(({ a }) => a),
    ].filter((a) => a[2] === 1);
    const ps = sums.map((a) => a[0]);
    expect(new Set(ps).size, JSON.stringify(sums)).toBe(ps.length);
  });

  describe("새 구조: 세제곱의 합이 주어진 두 정수", () => {
    const KEY = "integer-pairs-with-a-cube-sum";
    const pairs = (N: number) => {
      const out: [number, number][] = [];
      for (let x = -80; x <= 80; x++)
        for (let y = -80; y <= 80; y++)
          if (x ** 3 + y ** 3 === N) out.push([x, y]);
      return out;
    };
    const shown = (m: { answer: string }) =>
      [...m.answer.matchAll(/\$\((-?\d+), (-?\d+)\)\$/g)].map(
        ([, x, y]) => `${x},${y}`,
      );

    it("답은 식을 직접 만족시키는 순서쌍 전부이고, 인수분해를 다시 곱하면 처음 식이다", () => {
      for (const {
        a: [N],
        m,
      } of made(KEY)) {
        const all = pairs(N).map(([x, y]) => `${x},${y}`);
        expect(shown(m).sort(), String(N)).toEqual(all.sort());
        for (const [x, y] of [
          [2, -5],
          [7, 3],
          [-4, -1],
        ])
          expect((x + y) * (x * x - x * y + y * y)).toBe(x ** 3 + y ** 3);
        // 범위 d³ ≤ 4N은 답의 x+y를 하나도 빼지 않는다.
        for (const [x, y] of pairs(N))
          expect((x + y) ** 3).toBeLessThanOrEqual(4 * N);
      }
    });

    it("조건을 빼거나 흔한 오류대로 하면 답이 달라진다", () => {
      const branches = new Set<string>();
      for (const {
        a: [N],
        m,
      } of made(KEY)) {
        branches.add(m.branch);
        const all = pairs(N);
        // «정수»를 «자연수»로 읽으면(흔한 오류 1) 부호가 다른 짝이 빠진다 — 부호가 같은 짝만인 갈래는 0이 빠진다.
        const naturals = all.filter(([x, y]) => x > 0 && y > 0);
        if (m.branch !== "부호가 같은 짝만")
          expect(naturals.length).toBeLessThan(all.length);
        // 처음 맞은 d에서 멈추면 짝이 모자란다.
        const ds = [...new Set(all.map(([x, y]) => x + y))];
        expect(ds.length).toBeGreaterThanOrEqual(2);
        // x-y의 양수만 쓰면 순서를 바꾼 쌍이 빠진다.
        expect(all.filter(([x, y]) => x > y).length).toBe(all.length / 2);
        // 채점 기준 넷: 인수분해 · 범위 · 약수마다 · 두 수
        const marked = m.steps.filter((s) => Array.isArray(s));
        expect(marked.length).toBe(4);
        for (const c of marked) expect((c as string[]).length).toBe(4);
      }
      expect(branches.size).toBe(3);
      // 채점 기준의 흔한 오류(xy를 구하는 식을 틀림)대로 순서쌍을 구하면 정답이 아니다.
      const byRule = (N: number, xyOf: (d: number) => number) => {
        const out: string[] = [];
        for (let d = 1; d ** 3 <= 4 * N; d++) {
          if (N % d) continue;
          const xy = xyOf(d);
          const r = Math.sqrt(d * d - 4 * xy);
          if (!Number.isInteger(xy) || !Number.isInteger(r)) continue;
          for (const t of new Set([r, -r]))
            out.push(`${(d + t) / 2},${(d - t) / 2}`);
        }
        return out.sort();
      };
      for (const {
        a: [N],
        m,
      } of made(KEY)) {
        const right = shown(m).sort();
        expect(byRule(N, (d) => (d * d - N / d) / 3)).toEqual(right);
        expect(byRule(N, (d) => (d * d + N / d) / 3)).not.toEqual(right);
        expect(byRule(N, (d) => d * d - N / d)).not.toEqual(right);
      }
      // 부호가 같은 짝만인 갈래에서도 자연수 오류는 «범위»나 «약수마다» 기준에서 걸리지 않으므로 다른 오류(멈춤)를 둔다.
      for (const { m } of made(KEY))
        expect((m.steps[2] as readonly string[])[3]).toMatch(
          /멈추어 다른 경우를 빠뜨렸다/,
        );
    });
  });

  describe("마지막 확인 뒤 총괄", () => {
    it("split-a-number-by-the-fourth-power~2 기준 1: 빼는 항을 4n²으로 보면 두 인수의 값이 정답과 다르다", () => {
      for (const {
        a: [v],
        m,
      } of made("split-a-number-by-the-fourth-power~2")) {
        const one = (m.steps[0] as readonly string[])[3];
        expect(one).toContain("(2n)^2");
        // (n²+1)²-(2n)²=(n+1)²(n-1)² — 끝까지 가면 두 값이 정답의 두 인수와 다르다.
        const wrong = [(v + 1) ** 2, (v - 1) ** 2].sort();
        const right = [v * v + v + 1, v * v - v + 1].sort();
        expect(wrong).not.toEqual(right);
        expect(wrong[0] * wrong[1]).not.toBe(v ** 4 + v * v + 1);
      }
    });
    it("과정만 틀린 오류에는 «답이 맞아도 …»가 적혀 있다", () => {
      const mark = "(답이 맞아도 이 기준의 점수를 주지 않는다)";
      for (const [key, text] of [
        [
          "match-the-three-letter-formula~2",
          "남은 항을 확인하지 않고 공식을 썼다",
        ],
        [
          "split-a-number-by-the-fourth-power~2",
          "$n$의 값을 어림하고 확인하지 않았다",
        ],
        [
          "three-reals-with-one-cubic-relation~2",
          "$a-b$가 $0$이 아님을 밝히지 않고 나누었다",
        ],
        [
          "zero-sum-integers-with-cube-sum~2",
          "몇 가지 예를 확인하고 항상 성립한다고 보았다",
        ],
        ["triangles-from-cubes-of-gaps~2", "삼각형이 될 조건을 쓰지 않았다"],
        ["quotient-of-a-cube-sum", "둘째 인수가 정수임을 밝히지 않았다"],
        [
          "two-reals-with-a-cubic-relation",
          "$x-y$가 $0$이 아님을 밝히지 않고 나누었다",
        ],
      ] as const)
        for (const { m } of made(key))
          expect(JSON.stringify(m.steps), key).toContain(`${text}${mark}.`);
    });
  });
});
