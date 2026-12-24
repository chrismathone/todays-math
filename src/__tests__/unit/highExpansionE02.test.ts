// @vitest-environment node
/**
 * 공통수학1 확장 판 HC10202(복소수의 연산 · `common1/equations/x02*.ts`)의 칸 표와 새 구조를 지킨다.
 * 검산 · 변조 · 겹침 · 상한 · 표기는 `highExpansion.test.ts`가 확장 판 전체에 돌린다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { x02Extra } from "@/lib/examStudy/families/high/common1/equations/x02extra";
import { x02 } from "@/lib/examStudy/families/high/common1/equations/x02";

const LESSON = "HC10202";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof v1)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
/** 두 twin 열쇠(글 하나나 글 목록)가 하나라도 같은가. `pickMore`는 열쇠 하나만 겹쳐도 같은 문항으로 본다. */
const shared = (x: unknown, y: unknown) => {
  const xs = [x].flat().map(String);
  return [y].flat().some((k) => xs.includes(String(k)));
};

/** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const HC10202_CELLS = {
  // HC10202 검토 고침(총괄 2026-12-24): 판단이 같은 묶음은 늘린 문항만 세어 다섯까지 · 공개 문항과 실수배, 부호, 켤레,
  // 두 부분의 맞바꿈으로 같아지는 것은 뺀다. 갈래가 둘인 유형은 공개 다섯과 합쳐 갈래마다 절반을 넘지 않아 셋인 것이 있다.
  "기본 객관식": 24,
  "기본 단답형": 24,
  "기본 서술형": 24,
  // real-coefficients-of-combination은 늘리지 않음(공개 답 6이 셋 · 정답 번호가 ①, ⑤에 몰림), real-shift-and-pure-product는 하나
  "응용 객관식": 19,
  "응용 단답형": 22,
  "응용 서술형": 26,
  "심화하 객관식": 32,
  "심화하 단답형": 32,
  // pure-square-linear은 갈래마다 하나씩 셋(해가 없는 경우는 1±i 방향뿐). 두 계수 · 두 분모에 ±i를 곱한 것까지 막아
  // (검토 공통 결정) do-not-divide-by-unknown은 셋, real-numerators-over-complex는 하나
  "심화하 서술형": 17,
  // 새 구조 둘(제곱한 결과로 구하는 x²+y² · 제곱이 순허수가 되는 두 k의 합)은 같은 문항을 묶으면 셋뿐이라 걷음
  "심화중 객관식": 11,
  "심화중 단답형": 28,
  "심화중 서술형": 24,
  // 개수를 세는 새 구조 둘은 정답 자리가 둘셋뿐이라 셋씩, natural-parts-with-pure-product는 늘리지 않음(공개 다섯 가운데
  // 넷이 한 갈래)
  "심화상 객관식": 17,
  "심화상 단답형": 24,
  "심화상 서술형": 24,
};

/** 새 구조 가운데 넷이 아닌 것과 그 수(까닭은 각 구조의 `count` 주석) */
const SHORT: Record<string, number> = {
  "natural-quotient-pairs": 3,
  "integer-quotient-of-natural": 3,
  "pure-square-linear": 3,
};

describe("HC10202 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const f of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + sizeOf(f));
    }
    expect(Object.fromEntries(cells)).toEqual(HC10202_CELLS);
  });
  it("새 구조는 열다섯이고 저마다 넷을 고른다(정답 자리나 갈래가 모자란 셋은 셋)", () => {
    expect(x02Extra).toHaveLength(15);
    for (const s of x02Extra) {
      const f = wide.find((g) => g.high.spec.key === s.key);
      expect(f, s.key).toBeDefined();
      expect(sizeOf(f!), s.key).toBe(SHORT[s.key] ?? 4);
    }
  });
  it("늘린 문항은 유형마다 한 갈래에 다섯을 넘지 않는다(상수만 다른 같은 판단의 묶음)", () => {
    for (const f of wide) {
      const by = new Map<string, number>();
      for (const n of f.high.notes.values())
        by.set(n.branch, (by.get(n.branch) ?? 0) + 1);
      for (const [b, k] of by) expect(k, `${f.id} ${b}`).toBeLessThanOrEqual(5);
    }
  });
  it("새 구조의 수 보기는 가장 가까운 다른 보기에서 12 넘게 떨어지지 않는다(풀지 않고 지울 수 있는 보기)", () => {
    for (const f of wide) {
      if (f.formats[0] !== "객관식" || f.high.base) continue;
      for (let v = 0; v < sizeOf(f); v++) {
        const d = f.generate(0, v);
        const values = [...d.content.matchAll(/^[①②③④⑤] \$(-?\d+)\$$/gmu)].map(
          (m) => Number(m[1]),
        );
        expect(values, f.id).toHaveLength(5);
        for (const [i, x] of values.entries()) {
          const gap = Math.min(
            ...values.filter((_, j) => j !== i).map((y) => Math.abs(x - y)),
          );
          expect(gap, `${f.id} ${v} ${values}`).toBeLessThanOrEqual(12);
        }
      }
    }
  });
  // 하나 · 둘만 늘린 유형은 정답 번호가 겹치지 않으면 된다(셋으로 나눈 몫이 0이라).
  it("늘린 객관식 유형마다 정답 번호 한 곳이 삼분의 일을 넘지 않는다", () => {
    for (const f of wide) {
      if (f.formats[0] !== "객관식") continue;
      const at = new Map<string, number>();
      for (let v = 0; v < sizeOf(f); v++) {
        const a = f.generate(0, v).answer;
        at.set(a, (at.get(a) ?? 0) + 1);
      }
      expect(
        Math.max(...at.values()) * 3,
        `${f.id} ${[...at]}`,
      ).toBeLessThanOrEqual(Math.max(3, sizeOf(f)));
    }
  });
  it("같은 문항(차례 · 부호 · 실수배 · 범위만 다름)은 새 구조의 twin 열쇠가 같다", () => {
    type Twin = (...args: readonly unknown[]) => unknown;
    for (const [key, a, b] of SAME) {
      const s = x02Extra.find((t) => t.key === key);
      const twin = (s?.more as unknown as { twin?: Twin } | undefined)?.twin;
      expect(twin, key).toBeDefined();
      expect(shared(twin!(...a), twin!(...b)), key).toBe(true);
    }
  });
  // 검토 117 · 119 · 121 · 123 ⑤, 182 · 183 · 184 ③: 설명대로 계산하면 그 보기의 값이 나와야 한다.
  it("고쳐 쓴 오답 설명은 발문에서 다시 계산한 그 보기의 값과 맞는다", () => {
    const choice = (content: string) =>
      new Map(
        [...content.matchAll(/^([①②③④⑤]) \$(-?\d+)\$$/gmu)].map((m) => [
          m[1],
          Number(m[2]),
        ]),
      );
    const cases: [
      suffix: string,
      because: string,
      wrongOf: (content: string, right: number) => number,
    ][] = [
      [
        "cubic-value-by-quadratic-relation~2",
        "이차식과 몫의 곱을 이차식의 상수항으로 잘못 보고 나머지에 더했다.",
        // 이차식의 상수항 a²+b²을 나머지에 더한 값
        (content, right) => {
          const [, a, b] = /\$x=(-?\d+)([+-]\d*)i\$/.exec(content)!;
          const im = b === "+" ? 1 : b === "-" ? -1 : Number(b);
          return right + Number(a) ** 2 + im ** 2;
        },
      ],
      [
        "real-shift-and-pure-product~2",
        "두 부분을 바르게 구하고, 합을 구할 때 허수부분의 부호를 반대로 썼다.",
        // 허수부분 s를 -s로 더한 값: (x+s)-2s
        (content, right) => {
          const [, t] = /\$z([+-]\d*)i\$는 실수/.exec(content)!;
          const s = -(t === "+" ? 1 : t === "-" ? -1 : Number(t));
          return right - 2 * s;
        },
      ],
    ];
    for (const [suffix, because, wrongOf] of cases) {
      const f = wide.find((g) => g.id.endsWith(suffix));
      expect(f, suffix).toBeDefined();
      const notes = [...f!.high.notes.values()];
      let seen = 0;
      for (let v = 0; v < sizeOf(f!); v++) {
        const d = f!.generate(0, v);
        const values = choice(d.content);
        const said = notes[v].distractors.find((x) => x.endsWith(because));
        if (!said) continue;
        seen++;
        expect(values.get(said[0]), `${f!.id} ${v}`).toBe(
          wrongOf(d.content, values.get(d.answer)!),
        );
      }
      expect(seen, suffix).toBeGreaterThan(0);
    }
  });
  it("같은 문항(실수배 · 부호 · 켤레 · 두 부분의 맞바꿈)은 늘린 공개 유형의 twin 열쇠가 같다(HC10202 검토 결정 2)", () => {
    type Twin = (...args: readonly unknown[]) => unknown;
    const more = x02.more as unknown as Record<string, { twin?: Twin }>;
    for (const [key, a, b] of SAME_MORE) {
      const twin = more[key]?.twin;
      expect(twin, key).toBeDefined();
      expect(shared(twin!(...a), twin!(...b)), key).toBe(true);
    }
  });
  it("확장한 공개 유형은 모두 처음 판에 있는 유형이다", () => {
    const keys = new Set(v1.map((f) => f.high.spec.key));
    for (const key of Object.keys(x02.more))
      expect(keys.has(key), key).toBe(true);
  });
});

/** 같은 문항이라 볼 짝 */
const SAME: [key: string, a: readonly unknown[], b: readonly unknown[]][] = [
  // w를 -w로: 합과 차가 바뀌고 곱은 같다
  ["sum-times-difference", [1, 2, 3, 1], [1, 2, -3, -1]],
  // 곱하는 수와 a, p를 함께 실수배
  ["parts-relation-of-product", [0, 2, 3, 1], [0, 4, 6, 2]],
  // 몫과 나누는 수의 부호를 함께 바꿈
  ["check-quotient-by-product", [0, 1, 2, 1, 3], [0, -1, -2, -1, -3]],
  // 분자와 분모를 각각 실수배
  ["quotient-parts-sum-k", [1, 1, 2, 3], [2, 2, 4, 6]],
  // z, w의 차례를 바꿈
  ["product-from-sum-and-difference", [1, 2, 3, 1], [3, 1, 1, 2]],
  // m의 부호를 바꿈
  ["square-plus-multiple-is-real", [0, 2, 3], [0, -2, 3]],
  // 나누는 수를 실수배(z가 같다)
  ["real-quotient-then-product", [2, 1, 2, 1, 3], [1, 2, 4, 1, 3]],
  ["number-and-reciprocal-kind", [0, 3, 4], [0, -3, 4]],
  // 세 수를 실수배 · 곱하는 수의 허수부분의 부호를 바꿈
  ["pure-square-linear", [1, 2, 3], [2, 4, 6]],
  ["pure-square-linear", [1, 2, 3], [1, -2, 3]],
  // 답 z의 부호만 다름
  ["from-product-and-quotient", [1, 1, 1, 2], [-1, -1, 1, 2]],
  // μ만 다름(답이 실수배)
  ["two-products-real-and-pure", [1, 1, 2, 1, 1], [2, 1, 2, 1, 1]],
  // 범위만 다름
  ["natural-quotient-pairs", [3, 4, 27, 20], [3, 4, 30, 22]],
  ["square-real-part-pairs", [15], [-15]],
  ["negative-real-count", [6, 5], [6, 7]],
];

/** 늘린 공개 유형에서 같은 문항이라 볼 짝(검토 23 · 46, 45 · 50, 76 · 78, 160 · 164, 176 · 178, 182 · 183, 203 · 208, 251 · 252 등) */
const SAME_MORE: [key: string, a: readonly unknown[], b: readonly unknown[]][] =
  [
    // 분자와 분모를 함께 실수배 · 둘 다 켤레
    [
      "quotient-standard-form",
      [
        [1, 2],
        [1, 1],
      ],
      [
        [1, 2],
        [2, 2],
      ],
    ],
    [
      "quotient-standard-form",
      [
        [1, 2],
        [1, 1],
      ],
      [
        [1, -2],
        [1, -1],
      ],
    ],
    [
      "make-denominator-real",
      [
        [3, -1],
        [2, 1],
      ],
      [
        [3, 1],
        [-4, 2],
      ],
    ],
    // 곱하는 수 · 나누는 수의 부호 · 켤레 · 두 부분의 맞바꿈
    ["real-product-value", [0, 3, [2, 1]], [1, 5, [1, -2]]],
    ["pure-quotient-value", [0, 3, [2, 1]], [1, 5, [-1, 2]]],
    ["real-or-pure-quotient-with-size", [0, [3, 1], 2], [1, [1, 3], 3]],
    // 두 계수의 차가 실수배
    [
      "solve-for-complex-unknown",
      [
        [3, 1],
        [1, 0],
        [1, 1],
      ],
      [
        [5, 2],
        [1, 0],
        [1, 1],
      ],
    ],
    [
      "do-not-divide-by-unknown",
      [
        [2, 1],
        [1, 1],
      ],
      [
        [4, 2],
        [1, 1],
      ],
    ],
    // 두 분모가 켤레인 채로 부호를 바꾸고 두 분자를 맞바꿈
    [
      "real-numerators-over-complex",
      [[1, 2], [1, -2], 3, 1],
      [[1, -2], [1, 2], 1, 3],
    ],
    // 허수부분의 부호만 다름(z가 켤레의 부호를 바꾼 수)
    ["real-shift-and-pure-product", [3, [1, 2]], [-3, [1, 2]]],
    ["numbers-with-given-square", [[2, 3]], [[3, -2]]],
    // z의 부호 · 켤레(검토 212 · 216 — 공개-117과 z의 부호만 반대)
    ["reciprocal-from-quadratic-relation", [[1, 2], 1], [[-1, -2], 3]],
    ["reciprocal-from-quadratic-relation", [[1, 2], 1], [[1, -2], 2]],
    // 처음 수가 켤레이고 횟수만 다름
    ["repeated-rule-returns", [[2, 1], 21], [[2, -1], 30]],
    // 검토 공통 결정(배수 · 부호 · 두 부분의 맞바꿈 · 켤레)
    // 남는 횟수가 2이면 처음 수에 i를 곱해도 같다(검토 194 · 197)
    ["repeated-rule-returns", [[2, 1], 22], [[-1, 2], 50]],
    // 마지막 재검토: 남는 횟수가 홀수여도 처음 수의 실수배는 같다(-3+3i와 -2+2i, 57번)
    ["repeated-rule-returns", [[-3, 3], 57], [[-2, 2], 57]],
    ["repeated-rule-returns", [[-1, 3], 27], [[2, -6], 23]],
    // z로 모으면 (-2+3i)z=10-2i와 (6-4i)z=20+4i — 우변의 계수가 실수인지 순허수인지는 가르지 않는다
    [
      "solve-for-complex-unknown",
      [
        [-2, 1],
        [0, -2],
        [-2, -2],
      ],
      [
        [3, -4],
        [-3, 0],
        [2, 2],
      ],
    ],
    // 곱셈과 나눗셈의 방향만 반대(검토 116 · 공개 80), 수의 실수배 · i배와 방향(검토 117 · 123)
    ["undo-wrong-operation", [0, [2, 1], [1, 1]], [1, [2, 1], [1, 1]]],
    ["undo-wrong-operation", [1, [2, 2], [-3, 3]], [0, [1, 1], [-2, -2]]],
    // 분자의 계수에 i를 곱함(공개 81 · 늘린 126)
    [
      "do-not-divide-by-unknown",
      [
        [2, 1],
        [1, 1],
      ],
      [
        [2, 1],
        [-1, 1],
      ],
    ],
    // 분모를 i배(검토 30 · 33)
    [
      "make-denominator-real",
      [
        [3, -1],
        [2, 1],
      ],
      [
        [3, -1],
        [-1, 2],
      ],
    ],
  ];
