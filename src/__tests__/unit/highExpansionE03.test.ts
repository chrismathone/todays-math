// @vitest-environment node
/**
 * 공통수학1 확장 판 HC10203(켤레복소수의 성질 · `common1/equations/x03*.ts`)의 칸 표와 새 구조를 지킨다.
 * 검산 · 변조 · 겹침 · 상한 · 표기는 `highExpansion.test.ts`가 확장 판 전체에 돌린다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import {
  zt,
  type Z,
} from "@/lib/examStudy/families/high/common1/equations/kit";
import { x03 } from "@/lib/examStudy/families/high/common1/equations/x03";
import { x03Extra } from "@/lib/examStudy/families/high/common1/equations/x03extra";

const LESSON = "HC10203";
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
const HC10203_CELLS = {
  "기본 객관식": 24,
  "기본 단답형": 24,
  "기본 서술형": 24,
  // linear-equation-with-conjugate는 셋(설명이 있는 오답이 넷뿐이라 정답 번호가 값의 크기로 정해짐)
  "응용 객관식": 18,
  "응용 단답형": 20,
  // real-or-pure-by-conjugate는 걷음(«0이 아닌»이 답을 가르는 갈래를 공개 다섯 가운데 넷이 써 절반을 넘음 — 검토 61~65)
  "응용 서술형": 15,
  // judge-conjugate-claims는 늘리지 않음(조건이 보기 묶음의 번호뿐이고 공개 다섯이 다 씀)
  "심화하 객관식": 19,
  "심화하 단답형": 20,
  "심화하 서술형": 20,
  // count-integer-parts-by-completing은 늘리지 않음(답이 4, 8, 12, 16뿐이고 보기가 답만으로 정해져 공개 문항과 같음)
  // pure-quotient-gives-product는 하나(곱의 범위로 고를 수 없는 조건은 정답이 ③, ⑤에만 오고, 둘이면 갈래마다 절반이
  // 참 — 검토 101 · 102)
  "심화중 객관식": 11,
  // multiplier-between-number-and-conjugate는 셋 · smallest-product-with-real-parameter는 하나(검토 공통 결정의 열쇠)
  "심화중 단답형": 18,
  "심화중 서술형": 16,
  // extreme-product-of-difference는 셋(정답이 오답의 한쪽 끝 가까이에 옴)
  "심화상 객관식": 18,
  "심화상 단답형": 20,
  // conjugate-satisfies-same-cubic은 하나(실수배 · 맞바꿈까지 막음 — 검토 141 · 142), coprime-parts-with-whole-quotient는 늘리지 않음(공개 다섯 가운데 넷이 한 갈래 ·
  // 다른 갈래는 답이 늘 (1, 1))
  "심화상 서술형": 11,
};

describe("HC10203 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const f of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + sizeOf(f));
    }
    expect(Object.fromEntries(cells)).toEqual(HC10203_CELLS);
  });
  it("새 구조는 넷이고 저마다 넷을 고른다", () => {
    expect(x03Extra).toHaveLength(4);
    for (const s of x03Extra) {
      const f = wide.find((g) => g.high.spec.key === s.key);
      expect(f, s.key).toBeDefined();
      expect(sizeOf(f!), s.key).toBe(4);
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
  it("늘린 객관식 보기에 이웃한 수로 채운 오답(«…계산을 잘못했다»)이 없다", () => {
    for (const f of wide) {
      if (f.formats[0] !== "객관식") continue;
      for (const n of f.high.notes.values())
        for (const d of n.distractors)
          expect(d, f.id).not.toMatch(
            /(계산을|계산할 때|구할 때) 잘못했다\.$/u,
          );
    }
  });
  it("같은 문항(차례 · 부호 · 실수배 · 평행이동)은 새 구조의 twin 열쇠가 같다", () => {
    type Twin = (...args: readonly unknown[]) => unknown;
    for (const [key, a, b] of SAME) {
      const s = x03Extra.find((t) => t.key === key);
      const twin = (s?.more as unknown as { twin?: Twin } | undefined)?.twin;
      expect(twin, key).toBeDefined();
      expect(shared(twin!(...a), twin!(...b)), key).toBe(true);
    }
  });
  it("같은 문항(실수배 · 부호 · 켤레 · 묻는 값만 다름)은 늘린 공개 유형의 twin 열쇠가 같다", () => {
    type Twin = (...args: readonly unknown[]) => unknown;
    const more = x03.more as unknown as Record<string, { twin?: Twin }>;
    for (const [key, a, b] of SAME_MORE) {
      const twin = more[key]?.twin;
      expect(twin, key).toBeDefined();
      expect(shared(twin!(...a), twin!(...b)), key).toBe(true);
    }
  });
  // 총괄 기준 3: 확장 판에서 새로 쓴 오답 설명은 발문에서 다시 계산한 그 보기의 값과 맞아야 한다.
  it("새로 쓴 오답 설명은 발문에서 다시 계산한 그 보기의 값과 맞는다", () => {
    const choice = (content: string) =>
      new Map(
        [...content.matchAll(/^([①②③④⑤]) \$(.+)\$$/gmu)].map((m) => [
          m[1],
          m[2],
        ]),
      );
    /** «3-2i», «-i», «5» 꼴을 두 부분으로 */
    const cx = (t: string): Z => {
      const m = /^(-?\d+)?([+-]\d*)?i?$/.exec(t)!;
      if (!t.endsWith("i")) return [Number(t), 0];
      const re = m[2] === undefined ? 0 : Number(m[1] ?? 0);
      const s = m[2] ?? m[1] ?? "";
      const im = s === "+" || s === "" ? 1 : s === "-" ? -1 : Number(s);
      return [re, im];
    };
    const num = (content: string, at: RegExp) => Number(at.exec(content)![1]);
    const lattice = (N: number) => {
      let M = 0;
      for (let a = 0; a * a <= N; a++) {
        const b = Math.round(Math.sqrt(N - a * a));
        if (b * b === N - a * a) M = Math.max(M, a, b);
      }
      return M;
    };
    const cases: [
      suffix: string,
      because: string,
      wrongOf: (content: string) => string,
    ][] = [
      [
        "sum-and-product-of-conjugates~2",
        "곱하지 않고 두 수의 합을 그대로 더했다.",
        // 답 a²+b²+v·2a에서 v를 부호까지 버린 값(검토 — 부호를 남기면 a²+b²-2a로 읽힌다)
        (c) => {
          const [a, b] = cx(/z=([^$]+)\$와/.exec(c)![1]);
          return String(a * a + b * b + 2 * a);
        },
      ],
      [
        "mixed-conjugate-sum",
        "켤레복소수를 쓸 때 허수부분 대신 실수부분의 부호를 바꾸었다.",
        // 켤레 대신 -w̄, -z̄를 넣은 값 -2Re(z w̄)(검토 6 ~ 9)
        (c) => {
          const [z, w] = [
            cx(/z=([^$]+)\$,/.exec(c)![1]),
            cx(/w=([^$]+)\$에/.exec(c)![1]),
          ];
          return String(-2 * (z[0] * w[0] + z[1] * w[1]));
        },
      ],
      [
        "pure-mixed-product-splits-sum~2",
        "에 곱했다.",
        // 계수의 차의 제곱에 두 곱의 합을 곱한 값(검토 127)
        (c) => {
          const [a, b] = cx(/z\+w=([^$]+)\$/.exec(c)![1]);
          const k = num(c, /\$\((\d+)z-w\)/);
          return String((k - 1) ** 2 * (a * a + b * b));
        },
      ],
      [
        "combination-with-conjugate~2",
        "켤레복소수를 쓸 때 실수부분의 부호까지 바꾸었다.",
        // 켤레복소수 대신 -z를 넣은 값 (u-v)z
        (c) => {
          const [, z, u, v] =
            /z=([^$]+)\$에 대하여 \$(-?\d+)z([+-]\d+)\\overline/.exec(c)!;
          const [a, b] = cx(z);
          const k = Number(u) - Number(v);
          return zt([k * a, k * b]);
        },
      ],
      [
        "reciprocal-sum-with-equal-products~2",
        "켤레복소수를 쓸 때 실수부분의 부호까지 바꾸었다.",
        // 켤레복소수 대신 -s를 넣은 값 k(-s)
        (c) => {
          const N = num(c, /z\\overline\{z\}=(\d+)/);
          const top = num(c, /\\dfrac\{(\d+)\}\{z\}/);
          const [a, b] = cx(/z\+w=([^$]+)\$/.exec(c)![1]);
          const k = top / N;
          return zt([-k * a, -k * b]);
        },
      ],
      [
        "pure-mixed-product-splits-sum~2",
        "두 수의 곱에 모두 계수의 제곱을 곱했다.",
        (c) => {
          const [a, b] = cx(/z\+w=([^$]+)\$/.exec(c)![1]);
          const k = num(c, /\$\((\d+)z-w\)/);
          return String(k * k * (a * a + b * b));
        },
      ],
      [
        "pure-mixed-product-splits-sum~2",
        "뒤의 수의 곱에도 앞의 계수를 한 번 곱했다.",
        (c) => {
          const [a, b] = cx(/z\+w=([^$]+)\$/.exec(c)![1]);
          const D = num(c, /w\\overline\{w\}=(-?\d+)\$/);
          const k = num(c, /\$\((\d+)z-w\)/);
          const S = a * a + b * b;
          return String(k * k * ((S + D) / 2) + k * ((S - D) / 2));
        },
      ],
      [
        "extreme-product-of-difference~2",
        "두 부분의 절댓값을 쌍으로 묶지 않고 저마다 가장 크게 잡았다.",
        (c) => {
          const N = num(c, /z\\overline\{z\}=(\d+)\$/);
          const [p, q] = cx(/w=([^$]+)\$일 때/.exec(c)![1]);
          const way = c.includes("최댓값") ? 1 : -1;
          const M = lattice(N);
          return String(
            N + p * p + q * q + way * 2 * (Math.abs(p) + Math.abs(q)) * M,
          );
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
        const said = notes[v].distractors.find((x) => x.endsWith(because));
        if (!said) continue;
        seen++;
        expect(choice(d.content).get(said[0]), `${f!.id} ${v}`).toBe(
          wrongOf(d.content),
        );
      }
      expect(seen, suffix).toBeGreaterThan(0);
    }
  });
  it("확장한 공개 유형은 모두 처음 판에 있는 유형이다", () => {
    const keys = new Set(v1.map((f) => f.high.spec.key));
    for (const key of Object.keys(x03.more))
      expect(keys.has(key), key).toBe(true);
  });
});

/** 새 구조에서 같은 문항이라 볼 짝 */
const SAME: [key: string, a: readonly unknown[], b: readonly unknown[]][] = [
  // 두 수의 맞바꿈 · 한 수의 실수배
  ["mixed-conjugate-sum", [1, 2, 3, -1], [3, -1, 1, 2]],
  ["mixed-conjugate-sum", [1, 2, 3, -1], [2, 4, 3, -1]],
  // 모든 수를 켤레로 · z를 -z로(p도 -p로)
  ["real-coefficient-conjugate-value", [[1, 2], 3, 4], [[1, -2], 3, 4]],
  ["real-coefficient-conjugate-value", [[1, 2], 3, 4], [[-1, -2], -3, 4]],
  // 나누는 수를 실수배(몫이 같다)
  [
    "conjugate-of-quotient-shown",
    [
      [2, 1],
      [1, 1],
    ],
    [
      [2, 1],
      [-2, -2],
    ],
  ],
  // a의 평행이동 · 허수부분의 부호 · a를 -a로
  ["square-equals-conjugate-square", [3, 2, -1], [5, 2, 1]],
  ["square-equals-conjugate-square", [3, 2, -1], [3, -2, -1]],
  ["square-equals-conjugate-square", [3, 2, -1], [-3, 2, 1]],
  // 넣는 수가 같고 p, q만 다름(검토 27 · 28 — 두 문항 모두 f(2-2i))
  ["real-coefficient-conjugate-value", [[2, -2], 2, 6], [[2, -2], 3, 6]],
  // 한 수에 i를 곱함(검토 공통 결정)
  ["mixed-conjugate-sum", [1, 2, 3, -1], [-2, 1, 3, -1]],
];

/** 늘린 공개 유형에서 같은 문항이라 볼 짝 */
const SAME_MORE: [key: string, a: readonly unknown[], b: readonly unknown[]][] =
  [
    // z의 켤레 · 실수배, 두 계수를 함께 실수배
    ["combination-with-conjugate", [[2, 3], 2, 3], [[4, -6], 4, 6]],
    // z를 켤레로, z와 곱하는 수의 부호를 함께
    ["sum-and-product-of-conjugates", [[2, 3], 4], [[-2, 3], -4]],
    // 분자와 분모를 저마다 실수배
    [
      "conjugate-of-quotient",
      [
        [1, 2],
        [1, 1],
      ],
      [
        [2, 4],
        [1, 1],
      ],
    ],
    ["number-from-sum-and-difference", [[2, 3]], [[4, -6]]],
    ["real-sum-real-product-shown", [[2, 3]], [[-2, 3]]],
    // 두 수의 맞바꿈 · 모두 부호를 바꿈
    [
      "conjugate-of-sum-and-product",
      [
        [1, 2],
        [3, -1],
      ],
      [
        [-3, 1],
        [-1, -2],
      ],
    ],
    // 등식 전체에 -1을 곱함 · 답을 실수배
    [
      "linear-equation-with-conjugate",
      [[2, 1], 3, [1, 2]],
      [[-2, -1], -3, [2, 4]],
    ],
    // 모두 켤레(답이 켤레)
    [
      "shifted-product-from-conjugates",
      [[1, 2], [3, 1], 2],
      [[1, -2], [3, -1], 2],
    ],
    // 고르는 허수부분의 부호만 다름
    ["number-from-real-sum-and-product", [0, 3, 4], [1, -3, 4]],
    // 묶은 수가 같음(차례 · 부호)
    ["group-four-conjugate-terms", [0, [1, 2], [2, 1]], [0, [2, 1], [1, 2]]],
    ["real-sum-of-conjugate-quotients", [[2, 3]], [[-4, 6]]],
    // 분자의 배수 k만 다름
    ["reciprocal-sum-with-equal-products", [[2, 1], 5, 1], [[4, 2], 10, 3]],
    // 켤레 · z를 -z̄로
    ["product-plus-multiple-equation", [1, 3, 2], [1, 3, -2]],
    ["product-plus-multiple-equation", [1, 3, 2], [-3, -1, 2]],
    ["number-from-square-sum-and-product", [0, 3, 4], [1, 3, 4]],
    // 답 z, w를 함께 실수배
    [
      "system-after-taking-conjugate",
      [
        [1, 2],
        [2, -1],
        [1, 2],
      ],
      [
        [2, 4],
        [4, -2],
        [1, 2],
      ],
    ],
    ["real-sum-and-product-force-conjugate", [[2, 3]], [[2, -3]]],
    // 분모와 분자의 맞바꿈 · z를 -z로
    ["pure-quotient-gives-product", [2, 6, -8], [6, 2, -8]],
    ["pure-quotient-gives-product", [2, 6, -8], [-2, -6, 8]],
    // 묻는 식의 k만 다름
    ["expanded-product-of-combination", [2, 3, 10, 2], [3, 2, 10, -3]],
    ["multiplier-between-number-and-conjugate", [0, [2, 3]], [1, [-3, 2]]],
    [
      "fraction-real-when-products-equal",
      [
        [2, 1],
        [1, 2],
      ],
      [
        [1, -2],
        [2, -1],
      ],
    ],
    // z를 켤레로(w는 켤레, m은 부호)
    ["smallest-product-with-real-parameter", [[1, 2], 1, 2], [[1, -2], -1, 2]],
    // 묻는 식의 k만 다름
    ["pure-mixed-product-splits-sum", [[2, 1], 1, 2], [[1, -2], 1, 3]],
    // 최댓값 · 최솟값, w의 부호
    ["extreme-product-of-difference", [0, 25, [1, 2]], [1, 25, [-2, 1]]],
    ["square-plus-conjugate-is-real", [3, 10], [-3, 10]],
    // 횟수만 다름(같은 홀짝)
    ["repeat-conjugate-then-add", [[1, 2], [0, 1], 11], [[1, 2], [0, 1], 13]],
    ["conjugate-satisfies-same-cubic", [[1, 2]], [[-1, 2]]],
    // 검토 공통 결정(배수 · 부호 · 평행이동 · 두 부분의 맞바꿈 · 켤레)
    // 공개 141의 1+2i와 늘린 141의 2-4i(켤레의 두 배)
    ["conjugate-satisfies-same-cubic", [[1, 2]], [[2, -4]]],
    // t의 평행이동(공개 118 · 늘린 120), 직선의 실수배(늘린 120 · 121), z에 i를 곱함(공개 120 · 늘린 120)
    [
      "smallest-product-with-real-parameter",
      [[1, -3], -1, 3],
      [[1, -3], -1, -1],
    ],
    [
      "smallest-product-with-real-parameter",
      [[1, -3], -1, -1],
      [[1, -3], -2, -2],
    ],
    [
      "smallest-product-with-real-parameter",
      [[3, 1], 3, -2],
      [[1, -3], -1, -1],
    ],
    // z를 z+1로(공개 97 · 늘린 102와 같은 꼴)
    ["pure-quotient-gives-product", [1, 4, -4], [2, 5, -6]],
    // 발문의 u²에 i를 곱해 두 배(공개 109 · 늘린 111)
    ["multiplier-between-number-and-conjugate", [1, [3, 2]], [1, [1, 5]]],
    // 두 부분의 맞바꿈(공개 73 · 늘린 82)
    ["number-from-square-sum-and-product", [0, 6, 5], [0, 5, 6]],
    // 합과 곱이 같고 더하는 수만 다름(늘린 49 · 50)
    [
      "shifted-product-from-conjugates",
      [[-2, -3], [-3, 1], -3],
      [[-2, -3], [-3, 1], -1],
    ],
  ];
