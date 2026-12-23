/**
 * HC10101 다항식의 덧셈과 뺄셈 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p01.ts`는 고치지 않는다. 여기에는 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는
 * `x01extra.ts`에 둔다. 후보는 `grid`로 모두 짝짓고 `spread`로 정해진 차례에 놓는다. 성립하지 않거나 계산만
 * 무거운 후보는 `test`가 버린다.
 */
import { P, p } from "../mp";
import { more, type HighExpansion, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { x01Extra } from "./x01extra";

/** 높은 차수부터의 계수로 쓴 식 */
const q = (...c: number[]) => P.coef(c).tex;
const X = P.v("x");
const Y = P.v("y");
const lead = (f: P) => f.at("x", f.deg()).n;

/** 식 표. 확장 판의 후보는 이 표에서 짝을 짓는다. */
const QUAD = [
  q(2, -3, 1),
  q(1, 4, -5),
  q(-3, 2, 6),
  q(4, -1, -2),
  q(-1, -5, 3),
  q(3, 6, -4),
  q(-2, 1, 7),
  q(5, -2, -1),
  q(1, -6, 2),
  q(-4, 3, 5),
];
const MIXED = [
  ...QUAD,
  q(1, 0, -3, 2),
  q(-2, 1, 0, 4),
  q(3, -2, 5),
  q(1, -1, 2, -6),
  q(2, 5, 0),
  q(-1, 3, -4, 0),
];
const LINEAR = [q(3, -2), q(-2, 5), q(4, 1), q(-5, -3), q(1, 6), q(-1, -4)];

type N5 = [number, number, number, number, number];
type N9 = [number, number, number, number, number, number, number, number, number];

export const x01: HighExpansion = {
  lesson: "HC10101",
  more: {
    "sum-degree-lead": more<[string, string]>({
      domain:
        "A는 삼차식(최고차항의 계수 ±1~5), B의 최고차항의 계수는 A의 것의 -1배(없어짐), 1배, -2배(남음). 아래 차수의 계수는 표에서.",
      when: "A+B는 0이 아니다. 최고차항이 없어지면 다음 차수의 계수가 0일 수 있고 그때 차수는 한 번 더 내려간다.",
      branch: "최고차항이 없어짐 / 남음",
      load: "계수의 절댓값 10 이하",
      each: () =>
        spread(
          grid(
            [2, 3, 4, 5, -2, -3, -4, 1, -1],
            [-1, 1, -2],
            [-5, -3, -2, 1, 2, 4, 6],
            [-4, -1, 2, 3, 5],
            [
              [4, -1, -1, 3],
              [2, 5, -3, -2],
              [-6, 2, 1, 4],
              [1, -4, 3, 0],
              [0, 7, -5, -1],
              [-3, 0, 2, 6],
            ],
          ).map(
            ([a3, t, a2, b2, [a1, a0, b1, b0]]) =>
              [q(a3, a2, a1, a0), q(t * a3, b2, b1, b0)] as [string, string],
          ),
          "sum-degree-lead",
        ),
      test: (a, b) => p(a).plus(p(b)).zero && "합이 0",
      count: 9,
      wrong(a, b) {
        const s = p(a).plus(p(b));
        const m = s.deg();
        const n = lead(s);
        return [
          [m * n, "차수와 최고차항의 계수를 곱했다."],
          [m + lead(p(a)), "$A$의 최고차항의 계수를 그대로 썼다."],
          [m + lead(p(b)), "$B$의 최고차항의 계수를 그대로 썼다."],
          [m + s.at("x", 0).n, "상수항을 최고차항의 계수로 읽었다."],
        ];
      },
    }),
    "collect-by-letter": more<[string, number]>({
      domain:
        "x, y에 대한 이차식 또는 삼차식. 둘째 값은 x의 계수가 y의 일차식이면 1, 이차식이면 2(실제 식으로 정한다).",
      when: "x가 한 번 곱해진 항이 둘 이상이어서 계수가 y의 식이 된다.",
      branch: "x의 계수가 y의 일차식 / 이차식",
      load: "항은 여덟 개 이하",
      each: function* () {
        const rows = spread(
          grid(
            [0, 1, 2],
            [1, 2, 3, -1, -2],
            [-4, -3, -2, 2, 3, 5],
            [0, 2, -1, 3],
            [-5, -3, 2, 4, 6],
            [0, 1, -3, 4],
            [0, 5, -2, 7],
          ),
          "collect-by-letter",
        );
        for (const [kind, c1, c2, c3, c4, c5, c6] of rows) {
          // kind 1: xy² 를 더해 계수가 y의 이차식, kind 2: x²y 를 더한다.
          let f = X.pow(2)
            .times(c1)
            .plus(X.times(Y).times(c2))
            .plus(Y.pow(2).times(c3))
            .plus(X.times(c4))
            .plus(Y.times(c5))
            .plus(c6);
          if (kind === 1) f = f.plus(X.times(Y.pow(2)).times(c3 || 1));
          if (kind === 2) f = f.plus(X.pow(2).times(Y).times(c5 || 2));
          const d = f.at("x", 1).deg("y");
          if (d === 1 || d === 2) yield [f.tex, d] as [string, number];
        }
      },
      count: 9,
    }),
    "zero-sum-third": more<[string, string]>({
      domain:
        "한 문자: 이차식 또는 삼차식 두 개(식 표). 두 문자: x², xy, y²의 계수가 표에서 온 식 두 개.",
      when: "A+B는 0이 아니다. B에 y가 있으면 두 문자 갈래이다.",
      branch: "한 문자 / 두 문자",
      load: "계수의 절댓값 9 이하",
      each: () => {
        const one = grid(MIXED, MIXED).filter(([a, b]) => a !== b);
        const tri = [
          [1, -3, 2],
          [3, 1, -1],
          [-2, 4, 1],
          [2, 0, -5],
          [1, 2, 4],
          [-1, 2, 4],
          [2, -1, 3],
          [4, 3, -2],
          [-3, 5, 0],
          [1, -2, -1],
        ];
        const two = grid(tri.slice(0, 6), tri.slice(4))
          .filter(([u, v]) => u !== v)
          .map(
            (pair) =>
              pair.map(([u, v, w]) =>
                X.pow(2)
                  .times(u)
                  .plus(X.times(Y).times(v))
                  .plus(Y.pow(2).times(w)).tex,
              ) as [string, string],
          );
        return spread([...one, ...two], "zero-sum-third");
      },
      test: (a, b) => p(a).plus(p(b)).zero && "합이 0",
      count: 9,
    }),
    "simplify-letters-first": more<[string, string, number, number, number]>({
      domain: "A, B는 식 표에서, k는 2~8, l은 2~7, m은 2~5",
      when: "k와 l이 같으면 A가 없어지므로 뺀다. 결과가 0이면 뺀다.",
      branch: "k-l=m(공통인 수로 묶임) / k<l(음의 계수) / 그 밖",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(QUAD.slice(0, 8), MIXED.slice(4), span(2, 8), span(2, 7), [
            2, 3, 4, 5,
          ]).filter(([a, b]) => a !== b),
          "simplify-letters-first",
        ),
      test: (a, b, k, l, m) =>
        (k === l && "A가 없어짐") ||
        (p(a)
          .times(k - l)
          .plus(p(b).times(m)).zero &&
          "결과가 0"),
      count: 9,
    }),
    "wrong-operation": more<[number, string, string]>({
      domain: "잘못 더하거나 뺀 식과 잘못된 결과는 식 표에서",
      when: "처음 식 A와 바른 결과가 0이 아니다. 더하거나 빼는 식이 0이 아니므로 잘못된 결과와 바른 결과는 다르다.",
      branch: "뺄 것을 더함 / 더할 것을 뺌",
      load: "계수의 절댓값 15 이하",
      each: () =>
        spread(
          grid([0, 1], MIXED, MIXED).filter(([, b, w]) => b !== w),
          "wrong-operation",
        ),
      test(form, b, w) {
        const s = form ? 1 : -1;
        const a = p(w).plus(p(b).times(s));
        return (a.zero || a.plus(p(b).times(s)).zero) && "식이 0";
      },
      count: 9,
    }),
    "missing-term-coefficients": more<N5>({
      domain: "c, e는 절댓값 2~6, d, f는 표의 0 아닌 수, k는 절댓값 2~7",
      when: "상수항 d-f가 0이면 정리한 식의 상수항이 없어지므로 뺀다. b=k-c가 0인 경우를 갈래로 둔다.",
      branch: "b가 0 / 양수 / 음수",
      load: "계수의 절댓값 13 이하",
      each: () =>
        spread(
          grid(
            [-5, -3, -2, 2, 3, 4, 6],
            [-7, -4, -2, 3, 5, 6],
            [-4, -3, -2, 2, 3, 5, 6],
            [-5, -3, -1, 2, 4, 7],
            [-6, -4, -3, 2, 3, 5, 7],
          ),
          "missing-term-coefficients",
        ),
      test: (c, d, e, f) => d === f && "상수항이 0",
      count: 9,
    }),
    "drop-degree-multiplier": more<[string, string]>({
      domain:
        "B의 x²의 계수 ±1~4, k는 -3~4(0 제외), A의 x²의 계수는 -kb₂(절댓값 12 이하), 아래 차수는 표에서",
      when: "k가 정수가 되게 A의 계수를 B의 배수로 잡는다. A+kB의 x의 계수가 0이면 일차식이 아니므로 뺀다.",
      branch: "k가 양수 / 음수",
      load: "계수의 절댓값 20 이하",
      each: () =>
        spread(
          grid(
            [1, 2, 3, -1, -2, 4, -3],
            [-3, -2, -1, 1, 2, 3, 4],
            [
              [3, -1, -1, 5],
              [1, 2, 2, -1],
              [-5, 0, 4, 3],
              [2, -7, 3, 1],
              [-1, 4, -3, 2],
              [4, 3, 1, -6],
              [-2, 5, -4, 0],
              [6, -2, 5, 4],
            ],
          ).map(
            ([b2, k, [a1, a0, b1, b0]]) =>
              [q(-k * b2, a1, a0), q(b2, b1, b0)] as [string, string],
          ),
          "drop-degree-multiplier",
        ),
      test(a, b) {
        const k = -lead(p(a)) / lead(p(b));
        const l = p(a).at("x", 1).n + k * p(b).at("x", 1).n;
        return (
          (Math.abs(lead(p(a))) > 12 && "계수가 큼") ||
          (l === 0 && "일차식이 아님")
        );
      },
      count: 9,
    }),
    "pair-sums-to-total": more<[string, string, string]>({
      domain: "A, B, C는 식 표에서 서로 다르게, 발문에는 세 합만 쓴다",
      when: "세 합이 모두 0이 아니다. A의 차수가 A+B+C의 차수보다 낮을 수 있다.",
      branch: "A의 차수가 합과 같음 / 낮아짐",
      load: "계수의 절댓값 15 이하",
      each: () =>
        spread(
          grid([...QUAD.slice(0, 6), ...LINEAR], QUAD.slice(3), MIXED.slice(6))
            .filter(([a, b, c]) => a !== b && b !== c && a !== c)
            .map(([a, b, c]) => {
              const [A, B, C] = [p(a), p(b), p(c)];
              return [A.plus(B).tex, B.plus(C).tex, C.plus(A).tex] as [
                string,
                string,
                string,
              ];
            }),
          "pair-sums-to-total",
        ),
      test: (ab, bc, ca) =>
        [ab, bc, ca].some((t) => p(t).zero) && "합이 0",
      count: 9,
    }),
    "combine-without-solving": more<[string, string, number, number]>({
      domain: "2A+B, A-B는 식 표에서, 두 배수 r는 -2~3(0 제외), s는 -3~3(0 제외)",
      when: "구하는 식에서 A나 B가 없어지면(2r+s=0, r=s) 뺀다.",
      branch: "s가 양수 / 음수",
      load: "계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(QUAD.slice(2), MIXED.slice(0, 8), [1, 2, 3, -1, -2], [
            1, 2, 3, -1, -2, -3,
          ]).filter(([u, v]) => u !== v),
          "combine-without-solving",
        ),
      test: (u, v, r, s) =>
        (r === s && "B가 없어짐") || (2 * r + s === 0 && "A가 없어짐"),
      count: 9,
    }),
    "equal-gap-middle": more<[number, string, string]>({
      domain: "A, C 또는 A, B는 식 표에서",
      when: "가운데 식을 구할 때는 A+C의 계수가 모두 짝수인 쌍만 쓴다(정수 계수). 구하는 식이 0이 아니다.",
      branch: "가운데 식 / 끝의 식",
      load: "계수의 절댓값 20 이하",
      each: () =>
        spread(
          grid([0, 1], MIXED, MIXED).filter(([, a, c]) => a !== c),
          "equal-gap-middle",
        ),
      test(form, a, c) {
        if (form) return p(c).times(2).minus(p(a)).zero && "답이 0";
        const s = p(a).plus(p(c));
        return (
          (s.zero && "답이 0") ||
          ([0, 1, 2, 3].some((e) => s.at("x", e).n % 2 !== 0) && "분수 계수")
        );
      },
      count: 9,
    }),
    "constant-difference": more<N5>({
      domain: "c는 절댓값 1~5, d, f는 표의 0 아닌 수, m은 2~5, e는 m의 배수",
      when: "일정한 값 md-f가 0이면 뺀다. a=e/m이 정수가 되게 e를 고른다.",
      branch: "b=mc가 양수 / 음수",
      load: "계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(
            nonzero(5),
            [-5, -3, -1, 2, 4, 6],
            [-3, -2, -1, 1, 2, 3],
            [-7, -4, -2, 1, 3, 5],
            [2, 3, 4, 5],
          ).map(([c, d, a, f, m]) => [c, d, a * m, f, m] as N5),
          "constant-difference",
        ),
      test: (c, d, e, f, m) => m * d - f === 0 && "일정한 값이 0",
      count: 9,
    }),
    "choose-pair-lower-degree": more<[string, string, string]>({
      domain:
        "x²의 계수를 (a, -a, b) 꼴로 맞추고 일차 이하의 부분은 표에서. B의 x의 계수를 A의 것의 반대로 두어 상수가 되는 쌍도 만든다.",
      when: "합이 일차식인 쌍이 하나 이상 있다. 합이 상수가 되는 쌍이 있으면 그 쌍은 답에서 빠진다. 합이 0인 쌍은 뺀다.",
      branch: "상수가 되는 쌍이 있음 / 두 쌍 / 한 쌍",
      load: "계수의 절댓값 10 이하",
      each: function* () {
        const L = [
          [3, -1],
          [-5, 2],
          [2, 4],
          [-1, -6],
          [4, 3],
          [-2, 5],
          [6, -2],
          [1, 1],
          [-3, -4],
          [-6, 7],
        ];
        const rows = spread(
          grid([1, 2, 3, 4, -1, -2, -3], [0, 1, 2, 3], span(0, 9), span(0, 9), [
            false,
            true,
          ]),
          "choose-pair-lower-degree",
        );
        for (const [a2, pat, i, k, flip] of rows) {
          const j = (i + 3) % 10;
          const [b1, b0] = flip ? [-L[i][0], L[j][1]] : L[j];
          const [c2, b2] = [
            [a2 + 1, -a2],
            [-a2, -a2],
            [2 * a2, -a2],
            [-a2, a2 + 1],
          ][pat];
          if (!c2 || !b2) continue;
          yield [q(a2, ...L[i]), q(b2, b1, b0), q(c2, ...L[k])] as [
            string,
            string,
            string,
          ];
        }
      },
      test(a, b, c) {
        const fs = [a, b, c].map(p);
        const sums = [
          [0, 1],
          [1, 2],
          [0, 2],
        ].map(([i, j]) => fs[i].plus(fs[j]));
        return (
          (new Set([a, b, c]).size < 3 && "같은 식") ||
          (sums.some((s) => s.zero) && "합이 0") ||
          (!sums.some((s) => s.deg() === 1) && "일차식인 쌍이 없음")
        );
      },
      count: 9,
    }),
    "coefficient-total": more<[number, number, string, number, number]>({
      domain:
        "k, l은 2~5(서로 다름), A의 상수항과 계수의 합은 표에서, B의 계수의 합과 상수항을 먼저 정하고 등식의 우변을 거꾸로 만든다",
      when: "B의 두 값이 정수가 되게 우변을 만든다. 우변은 이차 이상이다.",
      branch: "A의 계수의 합이 양수 / 음수",
      load: "우변의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            [2, 3, 4, 5],
            [2, 3, 4, 5],
            [-3, -1, 2, 4],
            [-4, -2, 1, 3, 5],
            [-3, -1, 2, 4],
            [-2, 1, 3],
            [
              [0, 3],
              [1, -2],
              [2, 5],
            ],
          )
            .filter(([k, l]) => k !== l)
            .map(([k, l, c, s, b1, b0, [q3, q2]]) => {
              const [t1, t0] = [k * s + l * b1, k * c + l * b0];
              const t = q(q3, q2, t1 - t0 - q3 - q2, t0);
              return [k, l, t, c, s] as [number, number, string, number, number];
            }),
          "coefficient-total",
        ),
      test: (k, l, t) =>
        (p(t).deg() < 2 && "우변이 일차 이하") ||
        ([0, 1, 2, 3].some((e) => Math.abs(p(t).at("x", e).n) > 40) &&
          "계수가 큼"),
      count: 9,
    }),
    "degree-of-combination": more<N9>({
      domain:
        "A, B의 차수 m은 2~5, A+B의 차수 r는 m보다 작다. 보기의 두 배수는 1~4의 자연수 쌍, 보기의 차수는 옳은 값 또는 다른 쪽 값(r나 m)",
      when: "옳은 보기가 하나 이상이다(답이 비지 않음). 두 배수가 같으면 차수는 r, 다르면 m이다. 두 보기의 배수 쌍은 서로 다르다.",
      branch: "옳은 보기의 개수 1 / 2 / 3",
      load: "차수 5 이하",
      each: function* () {
        const pairs = [
          [2, 2],
          [3, 3],
          [1, 2],
          [2, 1],
          [3, 1],
          [2, 3],
          [1, 3],
          [4, 4],
          [3, 4],
        ];
        const rows = spread(
          grid(
            [2, 3, 4, 5],
            [0, 1, 2, 3, 4],
            [true, false],
            span(0, 8),
            [true, false],
            span(0, 8),
            [true, false],
          ),
          "degree-of-combination",
        );
        for (const [m, r, ta, i, tb, j, tc] of rows) {
          if (r >= m || i === j) continue;
          const [[k, l], [u, v]] = [pairs[i], pairs[j]];
          const deg = (s: number, t: number) => (s === t ? r : m);
          const other = (d: number) => (d === r ? m : r);
          yield [
            m,
            r,
            ta ? m : r,
            k,
            l,
            tb ? deg(k, l) : other(deg(k, l)),
            u,
            v,
            tc ? deg(u, v) : other(deg(u, v)),
          ] as N9;
        }
      },
      test: (m, r, a, k, l, b, u, v, c) =>
        ![a === m, b === (k === l ? r : m), c === (u === v ? r : m)].some(
          Boolean,
        ) && "옳은 보기가 없음",
      count: 9,
    }),
    "digits-as-coefficients": more<[number, number, number[]]>({
      domain:
        "x에 넣는 수 base는 3~10, 계수의 위 한계 top은 base-1, 계수는 0~top, 이차식 또는 삼차식",
      when: "top<base여야 몫이 하나로 정해진다. top을 base-2로 두면 한계를 하나 늘려도 답이 같아 그 조건이 답에 닿지 않으므로(변조 시험) base-1만 쓴다. 최고차항의 계수는 0이 아니다.",
      branch: "없는 항이 있음 / 모든 항이 있음",
      load: "A의 값 2500 이하",
      each: function* () {
        const rows: [number, number, number[]][] = [];
        for (const base of span(3, 10))
          for (const top of [base - 1])
            for (const len of [3, 4]) {
              const axes = Array.from({ length: len }, (_, i) =>
                span(i ? 0 : 1, top),
              );
              for (const ds of grid(...axes) as number[][])
                if (
                  (top === base - 1 || Math.max(...ds) === top) &&
                  P.coef(ds).put("x", base).n <= 2500
                )
                  rows.push([top, base, ds]);
            }
        yield* spread(rows, "digits-as-coefficients");
      },
      count: 9,
    }),
    "combination-coefficients": more<[string, string, number, number, number]>({
      domain:
        "A, B는 식 표에서(서로의 배수가 아님), m, n은 절댓값 1~4(둘 다 음수 제외), 구하는 식의 A의 배수는 표에서",
      when: "m=n이면 구하는 식에서 B가 없어지므로 뺀다. A와 B가 비례하면 m, n이 하나로 정해지지 않는다.",
      branch: "한 배수가 음수 / 두 배수가 양수",
      load: "C의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(QUAD.slice(0, 6), QUAD.slice(4), nonzero(4), nonzero(4), [
            2, 3, 4, -2, 5,
          ]).filter(([a, b, m, k]) => a !== b && !(m < 0 && k < 0)),
          "combination-coefficients",
        ),
      test(a, b, m, k) {
        const [A, B] = [p(a), p(b)];
        const prop = [2, 1, 0].every(
          (e) =>
            A.at("x", e).n * B.at("x", 2).n === B.at("x", e).n * A.at("x", 2).n,
        );
        const c = A.times(m).plus(B.times(k));
        return (
          (m === k && "B가 없어짐") ||
          (prop && "비례") ||
          ([0, 1, 2].some((e) => Math.abs(c.at("x", e).n) > 30) && "계수가 큼")
        );
      },
      count: 9,
    }),
    "degree-by-parameter": more<[number, number, number, number]>({
      domain: "c, d는 절댓값 2~6, m은 2~6, s는 m 또는 -m",
      when: "x의 계수 c+d가 0이면 차수가 1이 되지 않으므로 뺀다. ±1이면 해설에 «1x»가 생기므로 뺀다.",
      branch: "s가 양수 / 음수(두 항이 함께 없어지는 k의 부호)",
      load: "m 6 이하",
      each: () =>
        spread(
          grid(
            [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6],
            [2, 3, 4, 5, 6],
            [1, -1],
            [-5, -4, -3, -2, 2, 3, 4, 6],
          ).map(([c, m, t, d]) => [c, m, t * m, d] as [number, number, number, number]),
          "degree-by-parameter",
        ),
      test(c, m, s, d) {
        // c나 d를 하나 바꾼 x의 계수가 해설의 다른 수(차수, ±m, 2m, m²)와 같으면 변조가 그 수에 기대어 통과한다.
        const others = new Set([0, 1, 2, 3, m, -m, 2 * m, -2 * m, m * m, -m * m]);
        return (
          (Math.abs(c + d) < 2 && "x의 계수가 0이나 ±1") ||
          ([c + d + 1, c + d - 1].some((v) => others.has(v)) &&
            "x의 계수가 다른 중간값과 이웃함")
        );
      },
      count: 9,
    }),
    "bracket-order": more<[string, string, string]>({
      domain: "A, B는 이차식 표에서, C는 이차식 또는 일차식",
      when: "세 결과가 모두 0이 아니다. 세 식은 서로 다르다.",
      branch: "C가 일차식 / 모두 이차식",
      load: "계수의 절댓값 15 이하",
      each: () =>
        spread(
          grid(QUAD.slice(0, 8), QUAD.slice(2), [
            ...QUAD.slice(5),
            ...LINEAR,
          ]).filter(([a, b, c]) => a !== b && b !== c && a !== c),
          "bracket-order",
        ),
      test(a, b, c) {
        const [A, B, C] = [a, b, c].map(p);
        return (
          [A.minus(B).minus(C), A.minus(B).plus(C), A.plus(B).plus(C)].some(
            (f) => f.zero,
          ) && "결과가 0"
        );
      },
      count: 9,
    }),
    "degrees-differ": more<[string, string]>({
      domain:
        "u=-a₂/b₂는 4, 9, 16 또는 -2~-6, b₂는 ±1~3, 아래 차수의 계수는 표에서",
      when: "u=1이면 실제 잘못된 풀이에서 나오는 오답이 셋뿐이어서 뺀다. u=-1이면 오답이 겹쳐 뺀다. A+uB의 x의 계수가 0이면 차수가 0이 되어 뺀다.",
      branch: "제곱의 식에 해가 없음 / 낮아지는 값이 모두 다름",
      load: "|a₂| 18 이하",
      each: () =>
        spread(
          grid(
            [4, 9, 16, -2, -3, -4, -5, -6],
            [1, -1, 2, -2, 3],
            [
              [3, 1, 2, -4],
              [-2, 5, 1, 3],
              [4, -1, -3, 2],
              [1, 6, 2, -5],
              [-5, 2, 4, 1],
              [2, -3, -1, 7],
            ],
          ).map(
            ([u, b2, [a1, a0, b1, b0]]) =>
              [q(-u * b2, a1, a0), q(b2, b1, b0)] as [string, string],
          ),
          "degrees-differ",
        ),
      test(a, b) {
        const u = -lead(p(a)) / lead(p(b));
        return (
          (Math.abs(lead(p(a))) > 18 && "계수가 큼") ||
          (p(a).plus(p(b).times(u)).deg() !== 1 && "남는 식이 일차식이 아님")
        );
      },
      count: 9,
      wrong(a, b) {
        const u = -lead(p(a)) / lead(p(b));
        return u < 0
          ? ([
              [0, "조건에 맞는 $k$가 없다고 보고 $0$을 골랐다."],
              [1, "조건에 맞는 값의 개수를 답으로 썼다."],
            ] as Wrong[])
          : [];
      },
    }),
    "natural-multipliers-extreme": more<[string, string, number]>({
      domain:
        "A, B의 x²의 계수는 1~5, x의 계수는 표에서, x²의 계수의 조건 t는 10~30",
      when: "자연수 순서쌍이 둘 이상 넷 이하이다. t가 B의 x²의 계수의 배수여서 «한 배수가 0» 오답이 정수로 나온다.",
      branch: "첫째 배수가 가장 작을 때 / 가장 클 때 최대",
      load: "순서쌍 넷 이하",
      each: () =>
        spread(
          grid(
            [2, 3, 4, 5, 1],
            [2, 3, 1, 4],
            [-3, 1, 2, 4, 7],
            [-2, 1, 3, 4, 6],
            [
              [-1, 3],
              [2, -4],
              [5, 1],
            ],
            span(10, 30),
          ).map(
            ([a2, b2, a1, b1, [a0, b0], t]) =>
              [q(a2, a1, a0), q(b2, b1, b0), t] as [string, string, number],
          ),
          "natural-multipliers-extreme",
        ),
      test(a, b, t) {
        const [a2, b2] = [lead(p(a)), lead(p(b))];
        let n = 0;
        for (let m = 1; m <= t; m++) {
          const k = (t - a2 * m) / b2;
          if (Number.isInteger(k) && k > 0) n++;
        }
        return (
          (a === b && "같은 식") ||
          ((n < 2 || n > 4) && "순서쌍의 수") ||
          (t % b2 !== 0 && "B의 배수가 아님")
        );
      },
      count: 9,
    }),
    "total-is-constant": more<
      [number, number, number, number, number, number, number]
    >({
      domain: "주어진 계수는 표에서, C+A의 상수항은 앞의 수로 정한 -4~4, 대입하는 수는 -3~3(0 제외)",
      when: "a=-(p₂+1)이 0이면(p₂=-1) 해설에 «(a)x²» 꼴이 생기므로 쓰지 않는다. b=-(p₁+q₁)이 0이어도 같다. 일정한 값이 0이면 뺀다.",
      branch: "일정한 값이 정수 / 분수",
      load: "계수의 절댓값 10 이하",
      each: () =>
        spread(
          grid(
            [-4, -3, -2, 2, 3, 4, 5],
            [-5, -3, -2, 1, 2, 4],
            [-6, -3, 1, 2, 5],
            [-4, -1, 0, 2, 3],
            [-5, -2, 3, 4, 6],
            [-3, -2, -1, 1, 2, 3],
          ).map(
            ([p2, p1, p0, q1, q0, at]) =>
              [
                p2,
                p1,
                p0,
                q1,
                q0,
                ((((p0 * 3 + q0 * 5 + p2) % 9) + 9) % 9) - 4,
                at,
              ] as [number, number, number, number, number, number, number],
          ),
          "total-is-constant",
        ),
      test: (p2, p1, p0, q1, q0, r0) =>
        (p1 + q1 === 0 && "b가 0") || (p0 + q0 + r0 === 0 && "일정한 값이 0"),
      count: 9,
    }),
    "reversed-coefficients": more<[number, number, number, number]>({
      domain: "a, c는 절댓값 1~6, b는 -6~6, 대입하는 수는 ±2~4",
      when: "a=c이면 A-B=0, a+c=0이면 A+B에 x²항이 없어 다른 문제가 되므로 뺀다. x=±1이면 a를 정할 수 없어 쓰지 않는다.",
      branch: "a>c / a<c",
      load: "A의 값의 절댓값 120 이하",
      each: () =>
        spread(
          grid(nonzero(6), span(-6, 6), nonzero(6), [-4, -3, -2, 2, 3, 4]),
          "reversed-coefficients",
        ),
      test: (a, b, c, at) =>
        (a === c && "차가 0") ||
        (a + c === 0 && "합에 x²항이 없음") ||
        (Math.abs(a * at * at + b * at + c) > 120 && "값이 큼"),
      count: 9,
    }),
    // only-one-multiplier 는 늘리지 않는다. 발문이 «+@B»여서 음수를 곱하는 갈래는 «+-»가 찍히고(공개한 판의
    // 둘째 문항이 그 꼴이다), 양수를 곱하는 갈래만으로는 한 갈래가 절반을 넘는다.
    "one-subtracted-results": more<[string, string, string]>({
      domain: "처음 세 식은 식 표에서 서로 다르게",
      when: "세 결과가 모두 0이 아니고 서로 다르다.",
      branch: "세 식의 합이 삼차식 / 이차식",
      load: "계수의 절댓값 20 이하",
      each: () =>
        spread(
          grid(MIXED.slice(4), MIXED.slice(0, 10), MIXED.slice(8)).filter(
            ([a, b, c]) => a !== b && b !== c && a !== c,
          ),
          "one-subtracted-results",
        ),
      test(a, b, c) {
        const f = [a, b, c].map(p);
        const T = f[0].plus(f[1]).plus(f[2]);
        const out = f.map((g) => T.minus(g.times(2)));
        return (
          (out.some((g) => g.zero) && "결과가 0") ||
          (new Set(out.map((g) => g.tex)).size < 3 && "결과가 겹침")
        );
      },
      // 같은 칸의 only-one-multiplier 를 늘리지 못하므로 이 유형이 그 몫까지 맡는다. 갈래가 둘이어서
      // 공개한 5문항과 합한 수가 짝수여야 두 갈래가 절반씩 찬다.
      count: 17,
    }),
    "two-values-fix-polynomial": more<[number[], number, number]>({
      domain:
        "삼차식, 계수는 음이 아닌 정수, 계수의 합 < x에 넣는 수(6~10), 묻는 값은 x=-2, -1, 2, 3",
      when: "계수의 합이 넣는 수보다 작아야 거듭제곱으로 나눈 나머지가 계수로 정해진다. 묻는 수가 1이나 넣는 수와 같으면 답이 주어진 값이어서 쓰지 않는다.",
      branch: "양수를 대입 / 음수를 대입",
      load: "넣는 수 10 이하",
      each: function* () {
        const rows: [number[], number, number][] = [];
        for (const base of span(6, 10))
          for (const ds of grid(span(1, 4), span(0, 4), span(0, 4), span(0, 5)))
            if (ds.reduce((s, v) => s + v, 0) < base)
              for (const at of [-2, -1, 2, 3]) rows.push([ds, base, at]);
        yield* spread(rows, "two-values-fix-polynomial");
      },
      count: 9,
    }),
    "ordered-splits": more<[number, number, number]>({
      domain: "A+B의 x²의 계수 1~5, x의 계수와 상수항 0~6",
      when: "x의 계수와 상수항이 함께 0이면 A+B가 단항식이어서 뺀다.",
      branch: "한쪽만 이차식(x²의 계수 1) / 둘 다 이차식일 수 있음",
      load: "답 120 이하",
      each: () =>
        spread(grid(span(1, 5), span(0, 6), span(0, 6)), "ordered-splits"),
      test: (a, b, c) =>
        (b + c === 0 && "단항식") ||
        (a * (b + 1) * (c + 1) - 1 > 120 && "답이 큼"),
      count: 9,
    }),
    "six-arrangements": more<[number, string]>({
      domain: "세 수의 합 8~16, 최댓값 또는 최솟값",
      when: "합이 7 이하이면 세 수의 묶음이 하나뿐이어서 견줄 것이 없다.",
      branch: "최댓값(세 수가 가까울 때) / 최솟값(두 수가 가장 작을 때)",
      load: "합 16 이하(묶음 16개 이하)",
      each: () =>
        spread(grid(span(8, 16), ["최댓값", "최솟값"]), "six-arrangements"),
      count: 9,
    }),
    "two-coefficients-vanish": more<
      [number, number, number, number, number, number]
    >({
      domain:
        "공통인 값 t는 ±1~3, 다른 두 근 u, w는 절댓값 1~4, x의 계수는 표에서",
      when: "u, w, t가 서로 다르다. t에서 x의 계수가 0이면 일차식이 아니므로 뺀다.",
      branch: "공통인 값이 양수 / 음수",
      load: "계수의 절댓값 12 이하",
      each: () =>
        spread(
          grid(
            [-3, -2, -1, 1, 2, 3],
            nonzero(4),
            nonzero(4),
            [-3, -1, 2, 4],
            [-2, 1, 3],
            [1, 2, -1],
          ),
          "two-coefficients-vanish",
        ),
      test: (t, u, w, a1, b1, c1) =>
        (new Set([t, u, w]).size < 3 && "근이 겹침") ||
        (a1 + t * b1 + t * t * c1 === 0 && "일차식이 아님") ||
        ((Math.abs(t * u) > 12 || Math.abs(t * w) > 12) && "계수가 큼"),
      count: 9,
    }),
    "possible-third-degree": more<[string, number, number]>({
      domain: "주어진 합은 상수~삼차식 표, A, B의 차수는 1~3",
      when: "가장 높은 차수가 둘 이상의 식에서 같으면 최고차항이 없어질 수 있어 풀이 함수의 판단과 어긋나므로 뺀다(A, B의 차수가 같고 합의 차수보다 높은 갈래만 남긴다).",
      branch:
        "최고차항이 서로 없어질 수 있음 / 주어진 합의 차수가 가장 높음 / 한 식의 차수가 가장 높음",
      load: "차수 3 이하",
      each: () =>
        spread(
          grid(
            [
              "x+4",
              "2x+1",
              "x^2-x+3",
              "x^2+5",
              "x-2",
              "3x^2+x-4",
              "-x^3+2x",
              "x^3-4x^2+1",
              "5",
              "-2x+7",
              "4x^2-3",
              "-3",
            ],
            [1, 2, 3],
            [1, 2, 3],
          ),
          "possible-third-degree",
        ),
      test(t, a, b) {
        const s = p(t).deg();
        if (a === b && a > s) return false;
        const top = Math.max(a, b, s);
        return (
          [a, b, s].filter((v) => v === top).length > 1 && "최고 차수가 겹침"
        );
      },
      // 같은 칸의 expressible-parameter 를 늘리지 못하므로 이 유형과 새 구조 same-degree-for-all-k 가 그 몫을 나눈다.
      // 18이면 «정답이 발문의 수와 같음»을 걸러 낸 뒤 갈래 하나가 모자란다.
      count: 17,
    }),
    // expressible-parameter 도 늘리지 않는다. «한 값만 제외» 갈래(c₀=0)는 채점 기준의 다른 풀이에
    // «n=0-m»이 찍혀 기계 표기 검사에서 모두 빠지고(공개한 판의 셋째 문항이 그 꼴이다), «없음» 갈래는 답이
    // 모두 같아 같은 답 상한(3분의 1)에 걸린다. 남는 «한 값» 갈래만으로는 절반 상한을 넘으므로 한 문항도 못 더한다.
  },
  extra: x01Extra,
};
