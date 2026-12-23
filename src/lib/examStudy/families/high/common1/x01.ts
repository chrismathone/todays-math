/**
 * HC10101 다항식의 덧셈과 뺄셈 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p01.ts`는 고치지 않는다. 여기에는 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는
 * `x01extra.ts`에 둔다. 후보는 `grid`로 모두 짝짓고 `spread`로 정해진 차례에 놓는다. 성립하지 않거나 계산만
 * 무거운 후보는 `test`가 버린다.
 */
import { aim, rebox, remark, reline, retext, rewrong, seat } from "../more";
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
/** degree-of-combination 의 ㄱ, ㄴ, ㄷ이 옳은가. ㄴ, ㄷ은 두 배수가 같으면 차수가 r, 다르면 m이다. */
const truth = ([m, r, a, k, l, b, u, v, c]: readonly number[]): boolean[] => [
  a === m,
  b === (k === l ? r : m),
  c === (u === v ? r : m),
];
/** 참 · 거짓의 꼴: ㄱ의 참 · 거짓과, ㄴ · ㄷ을 «같은 배수 / 다른 배수»의 꼴로 나눈 참 · 거짓(차례는 보지 않음) */
const shape = (args: readonly number[]): string => {
  const [, , , k, l, , u, v] = args;
  const ok = truth(args);
  const rest = [
    `${k === l ? "같은" : "다른"}${Number(ok[1])}`,
    `${u === v ? "같은" : "다른"}${Number(ok[2])}`,
  ].sort();
  return `${Number(ok[0])}|${rest.join(",")}`;
};
/** 공개한 판(p01.ts)의 degree-of-combination 조건 다섯. 확장 판은 이 꼴을 되풀이하지 않는다. */
const PUBLISHED_COMBINATIONS: readonly N9[] = [
  [3, 1, 3, 2, 2, 1, 1, 2, 1],
  [4, 2, 2, 3, 1, 4, 5, 5, 2],
  [3, 2, 3, 1, 3, 2, 4, 4, 3],
  [5, 3, 5, 2, 5, 5, 3, 3, 3],
  [4, 1, 1, 2, 2, 4, 1, 3, 4],
];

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
      // 답은 A+B 하나로 정해진다. 두 식의 최고차항의 계수만 다르고 합이 같으면 같은 문항이다(검토 20 · 26).
      twin: (a, b) => p(a).plus(p(b)).tex,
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
      // 더할 것을 뺀 갈래(바른 연산이 덧셈)에서는 괄호 앞이 +여서 «괄호 앞의 부호를 적용하지 않았다»가 오류가
      // 아니다. 처음 식 대신 잘못된 결과에 한 번만 더한 오류로 바꾼다(검토 76 · 78 · 80 · 82 · 83).
      patch(item, form, b) {
        if (!form) return item;
        return remark(
          remark(
            item,
            1,
            2,
            `구하는 결과를 잘못된 결과에 $${b}$를 두 번 더한 것으로 보아도 된다.`,
          ),
          2,
          3,
          `처음 다항식 $A$ 대신 잘못된 결과에 $${b}$를 한 번만 더했다.`,
        );
      },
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
      // 발문은 «계수가 $@$이었다»여서 읽어서 모음으로 끝나는 수(2, 4, 5, 9)면 «-4이었다»가 된다. 공개한 판의
      // 틀은 바꾸지 않으므로 받침이 있게 읽히는 수만 쓴다(검토 58 · 61 · 65).
      test: (c, d, e, f, k) =>
        (d === f && "상수항이 0") ||
        ([2, 4, 5, 9].includes(Math.abs(k) % 10) && "조사가 «이었다»와 맞지 않음"),
      count: 9,
      // a, b, 상수항이 같고 x의 계수의 부호만 다르면 같은 문항이다(재검토 59 · 62).
      twin: (c, d, e, f, k) => `${e}|${k - c}|${d - f}|${Math.abs(k)}`,
      // b=0인 갈래에서는 «괄호 앞의 음의 부호를 -bx에 적용하지 않았다»대로 해도 b=0이 나온다(검토 59 · 62 · 65).
      patch(item, c, d, e, f, k) {
        if (k - c) return item;
        return remark(
          item,
          2,
          3,
          `$x$의 계수를 $b$만으로 보고 $b=${k}$라 하였다.`,
        );
      },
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
          (l === 0 && "일차식이 아님") ||
          // k=1이면 «x의 계수에 k를 곱하지 않았다»로도 정답이 나온다(재검토 100).
          (k === 1 && "k가 1")
        );
      },
      count: 9,
      // 답은 k와 남는 일차식으로 정해진다. x²의 계수만 달라 k와 일차식이 같으면 같은 문항이다(검토 95 · 97, 96 · 103,
      // 100과 공개-34).
      // 일차항과 상수항이 같고 x²의 계수만 배수 · 부호가 달라 k의 크기가 같은 것도 같은 문항이다(마지막 고침 7 —
      // 95 · 96, 98과 공개-34, 103과 공개-33).
      twin(a, b) {
        const k = -lead(p(a)) / lead(p(b));
        const low = [p(a), p(b)].map((f) => `${f.at("x", 1).n},${f.at("x", 0).n}`).join(";");
        return [`${k}|${p(a).plus(p(b).times(k)).tex}`, `낮은:${Math.abs(k)}|${low}`];
      },
      // 정답이 늘 가장 작거나 큰 보기였다(검토 95~103). 실제 잘못된 풀이의 값 가운데에서 정답의 자리를 고르게 한다.
      patch: (item, ...args) => aim(item, seat(args)),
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
      // B와 C가 같으면 빼는 식(B+C)이 같고 A만 다르다(검토 106 · 111).
      twin: (ab, bc) => bc,
      patch: (item, ...args) => aim(item, seat(args)),
    }),
    "combine-without-solving": more<[string, string, number, number]>({
      domain: "2A+B, A-B는 식 표에서, 두 배수 r는 -2~3(0 제외), s는 -3~3(0 제외)",
      when: "구하는 식에서 A나 B가 없어지면(2r+s=0, r=s) 뺀다.",
      branch: "두 배수가 양수 / 음수인 배수가 있음",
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
      // 공개한 판의 갈래 이름은 s만 보아 r가 음수여도 «두 배수가 양수»였다(검토 115 · 116 · 120).
      patch: (item, u, v, r, s) => ({
        ...item,
        branch: r > 0 && s > 0 ? "두 배수가 양수" : "음수인 배수가 있음",
      }),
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
      // 묻는 식(mA-B)과 b의 값이 같으면 풀이의 첫 두 단계가 같다(검토 156과 공개-58, 157과 공개-60).
      twin: (c, d, e, f, m) => `${m}|${m * c}`,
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
        const x2 = fs.map((f) => f.at("x", 2).n);
        return (
          (new Set([a, b, c]).size < 3 && "같은 식") ||
          (sums.some((s) => s.zero) && "합이 0") ||
          (!sums.some((s) => s.deg() === 1) && "일차식인 쌍이 없음") ||
          // 채점 줄의 오류 «부호를 잘못 읽어 x²항이 없어진다»가 실제로 생기려면 이차식으로 남는 쌍의 두 x²의
          // 계수가 같아야 한다(재검토 141 · 144 · 146).
          ([
            [0, 1],
            [1, 2],
            [0, 2],
          ].some(([i, j], n) => sums[n].deg() === 2 && x2[i] !== x2[j]) &&
            "이차식으로 남는 쌍의 x²의 계수가 다름")
        );
      },
      count: 9,
      // A, C와 A+C가 같고 B만 다르면 같은 문항으로 본다(검토 143 · 147). A, B가 같고 C만 달라도 A+B를 판단하는
      // 과정이 같다(마지막 고침 7 — 140 · 145). 세 식 가운데 둘이 같으면 한 문항만 둔다.
      twin: (a, b, c) => [`${a}|${c}`, `AB:${a}|${b}`, `BC:${b}|${c}`],
      // 채점 줄의 오류는 그 쌍의 실제 차수에서 판정이 틀어지는 것으로 쓴다. «x²항만 보고 x항을 확인하지 않음»은
      // 합이 상수인 쌍에서만 판정을 바꾼다(검토 140~148 기준 3). 대안의 «세 식의»는 «두 식의»로 고친다.
      patch(item, a, b, c) {
        const fs = [a, b, c].map(p);
        const pairs: [number, number][] = [
          [0, 1],
          [1, 2],
          [0, 2],
        ];
        let out = retext(item, "세 식의 $x^2$의 계수의 합", "두 식의 $x^2$의 계수의 합");
        const names = ["A", "B", "C"];
        pairs.forEach(([i, j], n) => {
          const d = fs[i].plus(fs[j]).deg();
          // 부분 점수 «동류항을 바르게 모았다»는 만점(합과 차수)과 가를 수 없어 «합만 구한 상태»로 쓴다.
          out = remark(
            out,
            n + 1,
            1,
            `$${names[i]}+${names[j]}$를 구했으나 차수를 판단하지 않았다.`,
          );
          out = remark(
            out,
            n + 1,
            3,
            d === 0
              ? "$x^2$항만 보고 $x$항이 남는지 확인하지 않아 일차식이라 하였다."
              : d === 1
                ? "동류항의 부호를 잘못 읽어 $x^2$항이 남는다고 보았다."
                : "$x^2$의 계수의 부호를 잘못 읽어 $x^2$항이 없어진다고 보았다.",
          );
        });
        return out;
      },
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
      // 답은 B의 계수의 합과 상수항으로 정해진다(검토 171 · 174 · 175, 172 · 173).
      twin(k, l, t, c, s) {
        const [t1, t0] = [p(t).put("x", 1).n, p(t).put("x", 0).n];
        return `${(t1 - k * s) / l}|${(t0 - k * c) / l}`;
      },
      patch: (item, ...args) => aim(item, seat(args)),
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
      test: (...args) =>
        (!truth(args).some(Boolean) && "옳은 보기가 없음") ||
        // ㄴ과 ㄷ의 두 배수가 둘 다 같거나 둘 다 다르면 곱한 수만 다른 같은 판단이다(마지막 고침 5 — 181).
        ((args[3] === args[4]) === (args[6] === args[7]) && "ㄴ과 ㄷ이 같은 판단") ||
        // 공개한 판과 참 · 거짓의 꼴이 같으면 차수와 배수만 바꾼 문항이다(재검토 177~185와 공개-66 · 69 · 70).
        (PUBLISHED_COMBINATIONS.some((w) => shape(w) === shape(args)) && "공개한 문항과 꼴이 같음"),
      // 참 · 거짓의 꼴은 공개한 다섯을 빼면 열둘뿐이다. 차수와 배수만 바꾸어 같은 꼴을 되풀이하지 않는다(재검토 177~185).
      // ㄴ과 ㄷ을 다른 판단으로 두자(같은 배수 하나 · 다른 배수 하나) 공개한 판과 다른 꼴은 둘만 남았다.
      count: 2,
      // 두 차수와 옳은 것의 묶음이 같으면 같은 문항으로 본다(검토 177 · 180과 공개-69, 178 · 184와 공개-67).
      // 차수 · 배수 · 차례를 빼고 «ㄱ / 같은 배수의 꼴 / 다른 배수의 꼴»의 참 · 거짓이 같아도 같은 문항이다.
      twin: (...args) => shape(args),
      // 공개한 판의 오답 설명은 보기 번호에 붙어 있어 문항마다 참 · 거짓이 다르면 틀린다. 보기마다 정답과 다르게
      // 판단한 진술을 계산해 쓰고, 넷을 고르는 차례를 조건마다 바꾸어 «⑤의 꼴»이 정답을 알려 주지 않게 한다
      // (검토 177~185).
      patch: (item, ...args) => rebox(item, truth(args), args),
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
      // 답은 s 하나로 정해지고 낮은 차수의 계수는 «0이 아님»에만 쓰인다. s가 같으면 같은 문항이다(검토 233 · 238,
      // 234 · 239, 235와 공개-87). m은 2~6이고 공개한 판이 s를 다섯 개 썼으므로 남는 s는 여섯이다. 공개한 판의
      // 갈래가 양수 셋 · 음수 둘이어서 절반 상한으로 다섯까지 더한다.
      twin: (c, m, s) => `${s}`,
      count: 5,
      // 기준 2가 보는 k에서는 실제로 이차식이어서 «x³항만 없어지면 언제나 이차식»이 오류가 아니다. 그 오류는
      // 기준 3(x²항까지 없어지는 k)으로 옮기고, 기준 2에는 대입의 부호 오류를 둔다(검토 232~240).
      patch(item, c, m, s) {
        return remark(
          remark(
            item,
            2,
            3,
            `$k=${-s}$을 $x^2$의 계수에 대입할 때 부호를 잘못 넣어 $x^2$의 계수가 $0$이라 하였다.`,
          ),
          3,
          3,
          `$x^3$항만 없어지면 언제나 이차식이라고 보고 $x^2$의 계수를 확인하지 않았다.`,
        );
      },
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
    // degrees-differ 는 늘리지 않는다(HC10101 독립 검토 251~259). 정답은 «u» 또는 «-u²»로 늘 보기 가운데 가장
    // 작은 쪽에 놓이고, 실제 잘못된 풀이에서 정답보다 작은 값이 나오지 않아 정답 자리가 ①, ②에 묶인다. 답이 u
    // 하나로 정해져 남는 u도 몇 개뿐이다(251 · 256, 253 · 258, 256과 공개-92).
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
      // 공개한 판의 «한 배수가 0인 경우를 넣었다»는 그 쌍 하나의 값이어서, 그 쌍을 넣어도 최댓값이 바뀌지 않는
      // 문항에서는 설명대로 계산한 값과 다르다(검토 261 · 262 · 264 · 266 · 268). 두 배수 가운데 하나가 0인 쌍까지
      // 넣은 최댓값으로 다시 계산하고, 그 값이 정답과 같으면 그 오답을 뺀다. 정답의 자리도 고르게 한다.
      patch(item, a, b, t) {
        const [A, B] = [p(a), p(b)];
        const [a2, b2, a1, b1] = [lead(A), lead(B), A.at("x", 1).n, B.at("x", 1).n];
        const best = Number(item.answer.replace(/\$/g, ""));
        const zero = [
          t % b2 === 0 ? b1 * (t / b2) : -Infinity,
          t % a2 === 0 ? a1 * (t / a2) : -Infinity,
        ];
        const top = Math.max(best, ...zero);
        const own = (item.wrong ?? []).filter(
          ([, why]) => why !== "한 배수가 $0$인 경우를 넣었다.",
        );
        const fixed: Wrong[] =
          top > best ? [[top, "한 배수가 $0$인 경우를 넣었다."]] : [];
        // «끝까지 견주지 않았다»는 해설의 차례대로 앞에서 멈추면 정답이 되기도 한다(마지막 고침 4 — 248 ②).
        // 그 값이 나오는 순서쌍을 적는다.
        const pairs: [number, number, number][] = [];
        for (let m = 1; m <= t; m++) {
          const k = (t - a2 * m) / b2;
          if (Number.isInteger(k) && k > 0) pairs.push([m, k, a1 * m + b1 * k]);
        }
        const named = rewrong({ ...item, wrong: [...fixed, ...own] }, "가능한 순서쌍을 끝까지 견주지 않았다.", (v) => {
          const hit = pairs.find(([, , val]) => val === Number(v));
          return hit
            ? `$(m, n)=(${hit[0]}, ${hit[1]})$인 경우만 보고 다른 순서쌍과 견주지 않았다.`
            : "가능한 순서쌍을 끝까지 견주지 않았다.";
        });
        return aim(named, seat([a, b, t]));
      },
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
      // x=at에서 C+A의 값이 0이면 답이 중간값 A+B+C와 같아 B를 구하지 않아도 맞는다(검토 297).
      test: (p2, p1, p0, q1, q0, r0, at) =>
        (p1 + q1 === 0 && "b가 0") ||
        (p0 + q0 + r0 === 0 && "일정한 값이 0") ||
        (at * at + q1 * at + r0 === 0 && "답이 A+B+C와 같음"),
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
      // a, c, 대입하는 수가 같고 b만 다르면 답(A-B)이 같은 가까운 짝이다(재검토 288 · 291).
      twin: (a, b, c, at) => `${a}|${c}|${at}`,
    }),
    // only-one-multiplier 는 늘리지 않는다. 발문이 «+@B»여서 음수를 곱하는 갈래는 «+-»가 찍히고(공개한 판의
    // 둘째 문항이 그 꼴이다), 양수를 곱하는 갈래만으로는 한 갈래가 절반을 넘는다.
    "one-subtracted-results": more<[string, string, string]>({
      domain:
        "처음 세 식은 이차식 표(계수 표 세 줄을 짝지은 것)와 삼차식 표에서 서로 다르게. 한 식은 한 문항에만 쓴다.",
      when: "세 결과가 모두 0이 아니고 서로 다르다.",
      branch: "세 식의 합이 삼차식 / 이차식",
      load: "계수의 절댓값 20 이하",
      each: () => {
        const quads = grid([1, -2, 3, -1, 2], [-3, 2, 5], [4, -1, -6]).map(
          (c) => q(...c),
        );
        const cubes = [q(1, 0, -3, 2), q(-2, 1, 0, 4), q(1, -1, 2, -6), q(-1, 3, -4, 0), q(2, 0, 1, -3), q(-1, 2, 0, 5)];
        return spread(
          grid(
            [...quads.slice(0, 15), ...cubes.slice(0, 3)],
            quads.slice(15, 30),
            [...quads.slice(30), ...cubes.slice(3)],
          ).filter(([a, b, c]) => a !== b && b !== c && a !== c),
          "one-subtracted-results",
        );
      },
      test(a, b, c) {
        const f = [a, b, c].map(p);
        const T = f[0].plus(f[1]).plus(f[2]);
        const out = f.map((g) => T.minus(g.times(2)));
        return (
          (out.some((g) => g.zero) && "결과가 0") ||
          (new Set(out.map((g) => g.tex)).size < 3 && "결과가 겹침")
        );
      },
      // 한 유형은 열 문항까지(검토). 처음 세 식은 정답이 되므로 같은 식이 두 문항의 정답에 되풀이되지 않게
      // 한다(검토 316~332의 x²-6x+2). 공개한 판의 식과도 견준다.
      count: 9,
      twin: (a, b, c) => [a, b, c],
      // 발문이 요구한 «다른 답이 없는 이유»를 채점하는 줄이 없었다(검토 316~332). 셋째 기준의 만점에 그 이유를
      // 넣고, 부분 점수를 «식은 구했으나 이유를 쓰지 않음»으로 둔다. «뺀 식의 자리를 섞어 썼다»는 이름만 바뀌어
      // 정답이 되므로 오류가 아니다 — 2로 나누지 않은 오류로 바꾼다.
      patch(item, a, b, c) {
        const f = [a, b, c].map(p);
        let out = remark(
          item,
          3,
          0,
          `같은 방법으로 $2B=${f[1].times(2).tex}$, $2C=${f[2].times(2).tex}$이므로 $B=${b}$, $C=${c}$이다. 세 결과의 합으로 $A+B+C$가 하나로 정해지고 각 식도 그 합과 한 결과로 하나씩 정해지므로 다른 답은 없다. 결과를 놓는 차례를 바꾸어도 세 다항식의 이름만 바뀐다.`,
        );
        out = remark(out, 3, 1, `나머지 두 식을 구했으나 다른 답이 없는 이유를 쓰지 않았다.`);
        // 구한 A를 둘째 · 셋째 결과에 넣으면 C-B와 B-C만 나와 B, C가 정해지지 않는다(재검토 313~321 기준 3).
        out = remark(out, 3, 2, `구한 $A$를 첫째 결과에 넣어 $B+C$를 구한 뒤, 둘째 결과와 더하거나 빼서 $B$, $C$를 구해도 된다.`);
        out = remark(out, 3, 3, `$2B$, $2C$를 구한 뒤 $2$로 나누지 않았다.`);
        return reline(out, 4, `따라서 처음 세 다항식은 $${a}$, $${b}$, $${c}$이다.`);
      },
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
      // 같은 다항식에 대입하는 수만 다르면 같은 문항으로 본다(검토 355 · 358).
      twin: (ds) => ds.join(","),
    }),
    // ordered-splits 는 늘리지 않는다(HC10101 독립 검토 343~351). 보기가 늘 «③=②+1, ⑤=2×③» 꼴이어서 정답이
    // ②에 묶이고, ①의 설명(«계수가 0인 경우를 세지 않았다»)은 그 오류 하나로 나오지 않는 값이다. 해설의
    // «1부터 1까지의 1가지»와 «A는 이차식이어야 한다»의 까닭이 빠진 것도 공개한 풀이 함수의 글이다. 보기를
    // 새로 짜려면 풀이 함수를 다시 써야 하므로 새 구조로 넘긴다.
    "six-arrangements": more<[number, string]>({
      domain: "세 수의 합 8~16, 최댓값 또는 최솟값",
      when: "합이 7 이하이면 세 수의 묶음이 하나뿐이어서 견줄 것이 없다.",
      branch: "최댓값(세 수가 가까울 때) / 최솟값(두 수가 가장 작을 때)",
      load: "합 16 이하(묶음 16개 이하)",
      each: () =>
        spread(grid(span(8, 16), ["최댓값", "최솟값"]), "six-arrangements"),
      // 같은 합이면 해설이 모든 묶음과 곱을 적어 최댓값과 최솟값 문항이 서로 답을 알려 준다(검토 372 · 373, 376 · 377,
      // 371 · 374 · 375와 공개-132 · 131 · 135). 합 하나에 한 문항만 둔다. 공개한 판이 9~13을 써서 남는 합은 8,
      // 14, 15, 16이고, 공개한 판의 갈래가 3과 2여서 절반 상한(4)으로 셋까지 더한다.
      twin: (s) => `${s}`,
      count: 3,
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
    // possible-third-degree 는 늘리지 않는다(HC10101 독립 검토 389~405). 가장 높은 차수의 식이 하나뿐인 두 갈래는
    // 바로 정해져 심화상보다 쉽고, 남는 «최고차항이 서로 없어질 수 있음» 갈래는 공개한 다섯 문항 가운데 셋이
    // 이미 그 갈래여서 한 문항만 더해도 한 갈래가 절반을 넘는다. 그 갈래의 답도 A의 차수로만 정해져
    // ({0, 1}, {0, 1, 2}, {0, 1, 2, 3}) 공개한 판과 겹치지 않는 것이 거의 없다. 해설의 «C=x^r»(r=0이면 x⁰)은 공개한
    // 풀이 함수의 글이다(공개-146 · 147 · 149는 총괄이 따로 다룬다).
    // expressible-parameter 도 늘리지 않는다. «한 값만 제외» 갈래(c₀=0)는 채점 기준의 다른 풀이에
    // «n=0-m»이 찍혀 기계 표기 검사에서 모두 빠지고(공개한 판의 셋째 문항이 그 꼴이다), «없음» 갈래는 답이
    // 모두 같아 같은 답 상한(3분의 1)에 걸린다. 남는 «한 값» 갈래만으로는 절반 상한을 넘으므로 한 문항도 못 더한다.
  },
  extra: x01Extra,
};
