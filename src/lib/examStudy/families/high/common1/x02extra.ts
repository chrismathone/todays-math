/**
 * HC10102 다항식의 곱셈 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 칸(난이도 × 형식)마다 하나씩, 공개한 유형과 뼈대와 첫 판단이 모두 다른 구조를 둔다. `args`는 비우고 `more`로
 * 조건을 고른다. 각 구조의 머리 주석에 «무엇이 새로운가»를 적는다. 곱셈 공식(HC10103)은 쓰지 않고, 모든 전개는
 * 분배법칙으로 한다.
 *
 * HC10101 독립 검토에서 배운 것을 처음부터 지킨다: 부분 점수는 «덜 된 상태», 흔한 오류는 정답에 이르지 않는
 * 값, 오답 설명은 그 보기의 값을 계산한 까닭, 정답 자리는 `aim`으로 돌린다.
 */
import {
  E,
  coef,
  eq,
  int,
  minus,
  n,
  need,
  product,
  put,
  rat,
  res,
  show,
  solve,
  type Sum,
} from "../check";
import { aim, idle, seat } from "../more";
import { P, p, sgn, wrap } from "../mp";
import { spec, type HighSpec, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { near } from "./kit";

const EXPAND = "m2-01-08-c1";
const VALUE = "m2-01-08-c3";
const EXP = "m2-01-05-c1";
const X = P.v("x");
const q = (...c: number[]) => P.coef(c).tex;
const sumOf = (list: readonly number[]) => list.reduce((s, v) => s + v, 0);
/** 차수 e의 계수(정수) */
const cf = (s: Sum, e: number) => int(coef(s, "x", e));
/** 서로 다른 값만, 정답과 다른 것만 남긴 오답 */
const real = (answer: number, list: readonly Wrong[]): Wrong[] => {
  const seen = new Set<number>([answer]);
  return list.filter(([v]) => {
    if (typeof v !== "number" || !Number.isInteger(v) || seen.has(v)) return false;
    seen.add(v);
    return true;
  });
};
/** 지수의 부분집합 가운데 by(부분집합)이 m인 것 */
function subsetsBy(
  es: readonly number[],
  m: number,
  by: (s: number[]) => number,
): number[][] {
  const out: number[][] = [];
  for (let mask = 1; mask < 1 << es.length; mask++) {
    const pick = es.filter((_, i) => mask & (1 << i));
    if (by(pick) === m) out.push(pick);
  }
  return out;
}
/** 지수의 부분집합 가운데 합이 m인 것 */
const subsets = (es: readonly number[], m: number) => subsetsBy(es, m, sumOf);
/** 같은 지수를 여러 번 써도 될 때 합이 m인 묶음의 수 */
function multisets(es: readonly number[], m: number): number {
  const ways = Array(m + 1).fill(0);
  ways[0] = 1;
  for (const e of es) for (let s = e; s <= m; s++) ways[s] += ways[s - e];
  return ways[m];
}
const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));
/** 0 이상 m 이하의 세 수의 합이 t인 순서쌍의 개수를 i마다 나눈 것 */
const triples = (m: number, t: number) =>
  span(0, m).map((i) => {
    const r = t - i;
    return r < 0 ? 0 : Math.max(0, Math.min(r, m) - Math.max(0, r - m) + 1);
  });

export const x02Extra: readonly HighSpec[] = [
  /* ── 기본 · 객관식 ──
   * 새로운 것: 두 이차식의 곱에서 가운데 차수(x²)의 계수를 세 곱에서 모은다. ends-without-expanding은 양 끝만,
   * outer-coefficients-to-middle은 거꾸로 가운데 계수에서 상수를 찾는다. */
  spec<[string, string]>({
    key: "middle-of-two-quadratics",
    format: "객관식",
    difficulty: "기본",
    title: "두 이차식의 곱에서 이차항의 계수",
    ability: "calculation",
    plan: "x²항이 나오는 세 곱(x²항과 상수항, x항과 x항, 상수항과 x²항)을 모두 찾아 계수를 더한다.",
    why: "전개하지 않고도 한 차수의 항이 어느 곱에서 나오는지 빠짐없이 고르는 것이 목표이다.",
    concepts: [1, 2],
    pre: [EXPAND, EXP],
    prompt: "$(@)(@)$를 전개한 식에서 $x^2$의 계수는?",
    args: [],
    more: {
      domain: "두 이차식의 세 계수는 모두 0이 아닌 수(표 여덟 줄씩)",
      when: "x²의 계수가 0이면 뺀다. 세 곱 가운데 어느 것도 0이 아니다.",
      branch: "x항끼리의 곱이 양수 / 음수",
      load: "계수의 절댓값 5 이하",
      each: () =>
        spread(
          grid(
            [
              [1, 3, -2],
              [2, -1, 4],
              [1, -4, -3],
              [3, 2, 1],
              [-1, 2, 5],
              [2, 3, -1],
              [1, -2, -5],
              [-2, 1, 3],
            ],
            [
              [1, -1, 2],
              [3, 1, -2],
              [1, 2, 3],
              [-1, 4, 1],
              [2, -3, 1],
              [1, 5, -1],
              [4, -1, -1],
              [1, -2, 4],
            ],
          ).map(([a, b]) => [q(...a), q(...b)] as [string, string]),
          "middle-of-two-quadratics",
        ),
      test(a, b) {
        const [A, B] = [p(a), p(b)];
        const r = A.times(B).at("x", 2).n;
        return r === 0 && "답이 0";
      },
      count: 10,
      // 세 곱의 값이 같으면 보기와 정답이 같은 문항이다.
      twin(a, b) {
        const [A, B] = [p(a), p(b)];
        const c = (f: P, e: number) => f.at("x", e).n;
        return `${c(A, 2) * c(B, 0)}|${c(A, 1) * c(B, 1)}|${c(A, 0) * c(B, 2)}`;
      },
    },
    make(a, b) {
      const [A, B] = [p(a), p(b)];
      const [a2, a1, a0] = [2, 1, 0].map((e) => A.at("x", e).n);
      const [b2, b1, b0] = [2, 1, 0].map((e) => B.at("x", e).n);
      const r = a2 * b0 + a1 * b1 + a0 * b2;
      return aim(
        {
          branch: a1 * b1 > 0 ? "x항끼리의 곱이 양수" : "x항끼리의 곱이 음수",
          slots: [a, b],
          answer: `$${r}$`,
          steps: [
            `$x^2$항은 $x^2$항과 상수항, $x$항과 $x$항, 상수항과 $x^2$항을 곱할 때 나온다.`,
            `그 계수를 모두 더하면 $${a2}\\times ${wrap(b0)}+${wrap(a1)}\\times ${wrap(b1)}+${wrap(a0)}\\times ${wrap(b2)}=${r}$이다.`,
          ],
          wrong: real(r, [
            [a1 * b1, "$x$항끼리의 곱만 생각했다."],
            [a2 * b0 + a0 * b2, "$x$항끼리의 곱을 빠뜨렸다."],
            [a2 * b2 + a1 * b1 + a0 * b0, "같은 차수의 계수끼리 곱하여 더했다."],
            [a2 * b0 - a1 * b1 + a0 * b2, "$x$항끼리 곱한 값의 부호를 반대로 더했다."],
            [a1 * b1 + a0 * b2, "$x^2$항과 상수항의 곱을 빠뜨렸다."],
            [a2 * b0 + a1 * b1, "상수항과 $x^2$항의 곱을 빠뜨렸다."],
            ...near(r, "세 곱 가운데 하나를 잘못 계산했다."),
          ]),
        },
        seat([a, b]),
      );
    },
    check([a, b]) {
      const f = product(E(a), E(b));
      return res(coef(f, "x", 2));
    },
  }),

  /* ── 기본 · 단답형 ──
   * 새로운 것: 세 일차식의 곱을 상황(직육면체의 부피)에서 세우고, 두 식을 먼저 곱한 뒤 셋째 식을 곱한다.
   * 공개한 넓이 유형(sheet-with-square, stretch-and-shrink)은 두 일차식의 곱이다. */
  spec<[number, number, number]>({
    key: "box-volume",
    format: "단답형",
    difficulty: "기본",
    title: "직육면체의 부피를 나타내는 다항식",
    ability: "calculation",
    plan: "두 모서리의 곱을 먼저 전개하고, 그 결과에 셋째 모서리를 곱한다.",
    why: "세 식의 곱도 두 식씩 차례로 분배하면 된다는 것을 상황에서 쓴다.",
    concepts: [1, 2],
    pre: [EXPAND, EXP],
    prompt:
      "가로, 세로, 높이의 길이가 각각 $x+@$, $x+@$, $x+@$인 직육면체의 부피를 $x$에 대한 다항식으로 나타내시오. (단, $x>0$)",
    args: [],
    more: {
      domain: "세 상수는 1~6이고 작은 것부터(같은 것이 둘까지)",
      when: "세 상수가 모두 같으면 뺀다. 차례만 바꾼 것은 같은 문항이므로 작은 것부터 쓴다.",
      branch: "같은 길이가 있음 / 세 길이가 모두 다름",
      load: "계수 100 이하",
      each: () =>
        spread(
          grid(span(1, 6), span(1, 6), span(1, 6)).filter(
            ([a, b, c]) => a <= b && b <= c && !(a === b && b === c),
          ),
          "box-volume",
        ),
      count: 10,
    },
    make(a, b, c) {
      const AB = X.plus(a).times(X.plus(b));
      const V = AB.times(X.plus(c));
      return {
        branch: a === b || b === c ? "같은 길이가 있음" : "세 길이가 모두 다름",
        slots: [a, b, c].map(String),
        answer: `$${V.tex}$`,
        steps: [
          `부피는 $(x+${a})(x+${b})(x+${c})$이다. 먼저 $(x+${a})(x+${b})=${AB.tex}$이다.`,
          `여기에 $x+${c}$를 곱하면 $(${AB.tex})(x+${c})=${V.tex}$이다.`,
        ],
      };
    },
    check([a, b, c]) {
      const AB = product(E(`x+${a}`), E(`x+${b}`));
      return res(product(AB, E(`x+${c}`)), [AB]);
    },
  }),

  /* ── 기본 · 서술형 ──
   * 새로운 것: 곱의 한 계수가 주어졌을 때 인수 속의 모르는 상수를 정하고 전개를 마친다. 공개한 기본 서술형은
   * 주어진 식을 전개하고 확인할 뿐 모르는 수가 없다. */
  spec<[string, number, number]>({
    key: "missing-constant-from-coefficient",
    format: "서술형",
    difficulty: "기본",
    title: "곱의 x의 계수로 인수의 상수 정하기",
    ability: "problem_solving",
    plan: "x의 계수를 k에 대한 식으로 나타내 주어진 값과 같게 놓고, 구한 k로 전개를 마친다.",
    why: "모르는 수가 든 채로 전개하여 한 계수만 골라 식을 세우는 것이 목표이다.",
    concepts: [1, 2],
    pre: [EXPAND, "m1-03-01-c1"],
    prompt:
      "$(@)(@x+k)$를 전개한 식의 $x$의 계수가 $@$일 때, 상수 $k$의 값과 전개한 식을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "첫 식 x+a의 a는 ±2~4, 둘째 식의 x의 계수 m은 ±2, ±3, 4, k는 ±1~6",
      when: "a가 ±1이면 상수항이 k와 같아져 «상수항을 k로만 봄»이 정답이 되므로 뺀다. 주어진 계수가 0이면 뺀다.",
      branch: "더해지는 수 am이 양수 / 음수",
      load: "계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid([2, 3, 4, -2, -3, -4], [2, 3, -2, -3, 4], nonzero(6)).map(
            ([a, m, k]) => [`x${sgn(a)}`, m, k + a * m] as [string, number, number],
          ),
          "missing-constant-from-coefficient",
        ),
      test(xa, m, pv) {
        const a = p(xa).at("x", 0).n;
        const k = pv - a * m;
        return (
          (pv === 0 && "주어진 계수가 0") ||
          (Math.abs(a * k) > 30 && "상수항이 큼") ||
          (k === 0 && "k가 0")
        );
      },
      count: 10,
    },
    make(xa, m, pv) {
      const a = p(xa).at("x", 0).n;
      const k = pv - a * m;
      const F = p(xa).times(X.times(m).plus(k));
      const G = `${m}x^2+(k${sgn(a * m)})x${a > 0 ? "+" : "-"}${Math.abs(a)}k`;
      return {
        branch: a * m > 0 ? "더해지는 수 am이 양수" : "더해지는 수 am이 음수",
        slots: [xa, String(m), String(pv)],
        answer: `$k=${k}$, $${F.tex}$`,
        steps: [
          `$k$를 모르는 채로 전개하여 $x$의 계수를 $k$에 대한 식으로 나타낸다.`,
          [
            `분배법칙으로 전개하면 $(${xa})(${m}x+k)=${G}$이다.`,
            `분배법칙으로 전개하였으나 $x$항을 모아 $x$의 계수를 $k$에 대한 식으로 쓰지 않았다.`,
            `$x$항이 나오는 두 곱 $x\\times k$와 $${wrap(a)}\\times ${m < 0 ? `(${m}x)` : `${m}x`}$만 골라 더해도 된다.`,
            `$x$항이 나오는 곱 가운데 $${wrap(a)}\\times ${m < 0 ? `(${m}x)` : `${m}x`}$를 빠뜨렸다.`,
          ],
          [
            `$x$의 계수가 $${pv}$이므로 $k${sgn(a * m)}=${pv}$이고 $k=${k}$이다.`,
            `$k${sgn(a * m)}=${pv}$을 세웠으나 $k$의 값을 구하지 못했다.`,
            `$k=${pv}${sgn(-a * m)}$로 바로 옮겨 계산해도 된다.`,
            `$${a * m}$을 옮길 때 부호를 바꾸지 않아 $k=${pv + a * m}$이라 하였다.`,
          ],
          [
            `$k=${k}$를 넣으면 전개한 식은 $${F.tex}$이다.`,
            `$k$의 값을 구했으나 상수항 $${a}k$의 값을 계산하지 않았다.`,
            `$k=${k}$를 처음 식에 넣고 다시 전개해도 된다.`,
            `상수항을 $k$로만 보아 $${k}$이라 하였다.`,
          ],
          `따라서 $k=${k}$이고, 전개한 식은 $${F.tex}$이다.`,
        ],
      };
    },
    check([xa, m, pv]) {
      const g = product(E(xa), E(`${m}x+k`));
      const [k] = solve([minus(coef(g, "x", 1), n(int(pv)))], ["k"]);
      const F = put(g, "k", rat(k));
      return res(`$k=${k}$, ${show(F)}`, [g], [eq("k", k)], [F]);
    },
  }),

  /* ── 응용 · 객관식 ──
   * 새로운 것: 이차식 속 x의 계수 k가 곱의 x의 계수에 어떻게 들어가는지 찾아 k를 정한다. 공개한 응용 객관식은
   * 주어진 식의 계수를 구하거나(three-factor-total) 차수 규칙(degree-rules)을 묻는다. */
  spec<[string, string, number]>({
    key: "k-from-x-coefficient",
    format: "객관식",
    difficulty: "응용",
    title: "곱의 x의 계수로 정하는 상수",
    ability: "problem_solving",
    plan: "x항이 나오는 두 곱을 골라 x의 계수를 k에 대한 일차식으로 쓰고 주어진 값과 같게 놓는다.",
    why: "모르는 계수가 곱의 어느 항에 들어가는지 먼저 판단해야 식을 세울 수 있다.",
    concepts: [1, 2],
    pre: [EXPAND, "m1-03-01-c1"],
    prompt: "$(@)(@)$를 전개한 식에서 $x$의 계수가 $@$일 때, 상수 $k$의 값은?",
    args: [],
    more: {
      domain: "x²+kx+c의 c는 ±1~6, 일차식 x+d의 d는 ±2~4와 5, k는 ±1~5",
      when: "d가 ±1이면 «d로 나누지 않음»이 정답이 되므로 뺀다. 주어진 계수가 0이면 뺀다.",
      branch: "일차식의 상수항이 양수 / 음수",
      load: "x의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(6), [2, 3, 4, 5, -2, -3, -4], nonzero(5)).map(
            ([c, d, k]) =>
              [`x^2+kx${sgn(c)}`, `x${sgn(d)}`, c + k * d] as [string, string, number],
          ),
          "k-from-x-coefficient",
        ),
      test: (a, b, pv) => (pv === 0 && "주어진 계수가 0") || (Math.abs(pv) > 30 && "값이 큼"),
      count: 10,
    },
    make(fa, fb, pv) {
      const c = p(fa.replace("+kx", "")).at("x", 0).n;
      const d = p(fb).at("x", 0).n;
      const k = (pv - c) / d;
      return aim(
        {
          branch: d > 0 ? "일차식의 상수항이 양수" : "일차식의 상수항이 음수",
          slots: [fa, fb, String(pv)],
          answer: `$${k}$`,
          steps: [
            `$x$항은 $kx\\times ${wrap(d)}$와 $${wrap(c)}\\times x$에서 나오므로 $x$의 계수는 $${d}k${sgn(c)}$이다.`,
            `$${d}k${sgn(c)}=${pv}$이므로 $k=${k}$이다.`,
          ],
          wrong: real(k, [
            [(pv + c) / d, "상수항을 옮길 때 부호를 바꾸지 않았다."],
            [pv - c, "$k$의 계수로 나누지 않았다."],
            [pv - d, "$x^2$의 계수를 $x$의 계수로 보았다."],
            [-k, "$k$의 부호를 반대로 구했다."],
            [pv / d, "상수항과 $x$의 곱을 빠뜨렸다."],
            ...near(k, "일차방정식을 푸는 계산이 틀렸다."),
          ]),
        },
        seat([fa, fb, pv]),
      );
    },
    check([fa, fb, pv]) {
      const g = product(E(fa), E(fb));
      const [k] = solve([minus(coef(g, "x", 1), n(int(pv)))], ["k"]);
      return res(rat(k), [coef(g, "x", 1)]);
    },
  }),

  /* ── 응용 · 단답형 ──
   * 새로운 것: 길을 낸 땅의 넓이를 «길을 한쪽으로 모은» 직사각형의 두 변으로 바꾸어 곱한다. 공개한 넓이
   * 유형은 늘이고 줄인 변을 그대로 곱하거나(stretch-and-shrink) 정사각형을 잘라 낸다. */
  spec<[number, number, number]>({
    key: "garden-path",
    format: "단답형",
    difficulty: "응용",
    title: "길을 낸 땅의 넓이",
    ability: "problem_solving",
    plan: "길을 한쪽 끝으로 옮겨도 남은 넓이가 같음을 써서, 남은 땅을 두 변이 줄어든 직사각형으로 본다.",
    why: "겹치는 길의 넓이를 두 번 빼지 않도록 남은 땅의 모양을 바꾸어 보는 판단이 필요하다.",
    concepts: [1, 2],
    pre: [EXPAND, EXP],
    prompt:
      "가로의 길이가 $x+@$, 세로의 길이가 $x+@$인 직사각형 모양의 땅에 폭이 $@$로 일정한 길을 가로와 세로로 하나씩 내었다. 길을 뺀 나머지 땅의 넓이를 $x$에 대한 다항식으로 나타내시오. (단, 길은 땅의 변과 평행하고 $x>0$이다.)",
    args: [],
    more: {
      domain: "길의 폭 w는 1~3, 두 상수는 w+1 이상 w+7 이하이고 가로가 세로보다 크지 않다",
      when: "남은 땅의 두 변이 모두 x보다 길도록 두 상수는 w보다 크다.",
      branch: "길의 폭이 1 / 2 이상",
      load: "계수 100 이하",
      each: () =>
        spread(
          grid([1, 2, 3], span(2, 10), span(2, 10)).filter(
            ([w, a, b]) => a > w && b > w && a <= b && a - w <= 7 && b - w <= 7,
          ).map(([w, a, b]) => [a, b, w] as [number, number, number]),
          "garden-path",
        ),
      count: 10,
      // 남은 땅의 두 변이 같으면 답이 같다.
      twin: (a, b, w) => `${a - w}|${b - w}`,
    },
    make(a, b, w) {
      const S = X.plus(a - w).times(X.plus(b - w));
      return {
        branch: w === 1 ? "길의 폭이 1" : "길의 폭이 2 이상",
        slots: [a, b, w].map(String),
        answer: `$${S.tex}$`,
        steps: [
          `길을 땅의 한쪽 끝으로 옮겨도 남은 땅의 넓이는 같으므로, 남은 땅은 가로가 $x+${a}-${w}=x+${a - w}$, 세로가 $x+${b}-${w}=x+${b - w}$인 직사각형으로 볼 수 있다.`,
          `따라서 남은 땅의 넓이는 $(x+${a - w})(x+${b - w})=${S.tex}$이다.`,
        ],
      };
    },
    check([a, b, w]) {
      const W = n(int(w));
      const L = minus(E(`x+${a}`), W);
      const S = product(L, minus(E(`x+${b}`), W));
      return res(S, [L]);
    },
  }),

  /* ── 응용 · 서술형 ──
   * 새로운 것: 계수의 합(x=1을 넣은 값)과 상수항이라는 두 조건으로 이차식의 두 상수를 정한다. 공개한 응용
   * 서술형은 특정 차수의 계수끼리 견준다(only-ends-remain, cross-equal-products). */
  spec<[string, number, number]>({
    key: "coefficient-sum-to-constants",
    format: "서술형",
    difficulty: "응용",
    title: "계수의 합과 상수항으로 정하는 두 상수",
    ability: "problem_solving",
    plan: "계수의 합은 x=1을 넣은 값이고 상수항은 두 상수항의 곱임을 써서 두 식을 세운다.",
    why: "전개하지 않고 «모든 계수의 합»을 x=1을 넣은 값으로 바꾸어 읽어야 한다.",
    concepts: [1, 3],
    pre: [EXPAND, VALUE],
    prompt:
      "$(x^2+ax+b)(@)$를 전개한 식에서 계수와 상수항을 모두 더한 값이 $@$이고, 상수항이 $@$이다. 상수 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "일차식 x+d의 d는 ±2, ±3, 4, a, b는 ±1~6",
      when: "d가 1이면 «상수항을 b로 봄»이, d가 0이나 -1이면 «x+d의 값을 곱하지 않음»이 정답과 겹치거나 풀 수 없으므로 뺀다. 계수의 합이 0이면 뺀다.",
      branch: "일차식의 상수항이 양수 / 음수",
      load: "계수의 합의 절댓값 60 이하",
      each: () =>
        spread(
          grid([2, 3, 4, -2, -3], nonzero(6), nonzero(6)).map(
            ([d, a, b]) => [`x${sgn(d)}`, (1 + a + b) * (1 + d), b * d] as [string, number, number],
          ),
          "coefficient-sum-to-constants",
        ),
      test: (fd, S) => (S === 0 && "계수의 합이 0") || (Math.abs(S) > 60 && "값이 큼"),
      // 갈래가 둘이어서 한 갈래 절반 이하를 지키는 가장 큰 수는 짝수이다.
      count: 8,
    },
    make(fd, S, T) {
      const d = p(fd).at("x", 0).n;
      const b = T / d;
      const v = S / (1 + d);
      const a = v - 1 - b;
      return {
        branch: d > 0 ? "일차식의 상수항이 양수" : "일차식의 상수항이 음수",
        slots: [fd, String(S), String(T)],
        answer: `$a=${a}$, $b=${b}$`,
        steps: [
          `전개하지 않고, 계수의 합과 상수항을 각각 $x$에 알맞은 수를 넣은 값으로 바꾸어 읽는다.`,
          [
            `계수와 상수항을 모두 더한 값은 $x=1$을 넣은 값이므로 $(1+a+b)(1${sgn(d)})=${S}$이고 $1+a+b=${v}$이다.`,
            `계수의 합이 $x=1$을 넣은 값임을 썼으나 $a$, $b$에 대한 식을 세우지 않았다.`,
            `전개한 식의 계수를 $a$, $b$로 모두 나타내어 더해도 된다.`,
            `$x=1$을 넣을 때 $x${sgn(d)}$의 값 $${1 + d}$를 곱하지 않아 $1+a+b=${S}$이라 하였다.`,
          ],
          [
            `상수항은 $b\\times ${wrap(d)}$이므로 $${d}b=${T}$이고 $b=${b}$이다.`,
            `상수항을 $${d}b$로 나타내었으나 $b$의 값을 구하지 않았다.`,
            `상수항은 $x=0$을 넣은 값이므로 $b\\times ${wrap(d)}=${T}$로 세워도 된다.`,
            `상수항을 $b$로만 보아 $b=${T}$이라 하였다.`,
          ],
          [
            `$1+a+b=${v}$에 $b=${b}$를 넣으면 $a=${a}$이다.`,
            `$b$를 넣었으나 $a$를 구하는 계산을 마치지 않았다.`,
            `$a=${v}-1-b$로 먼저 나타낸 뒤 $b$를 넣어도 된다.`,
            `$1+a+b$에서 $1$을 빼지 않아 $a=${a + 1}$이라 하였다.`,
          ],
          `따라서 $a=${a}$, $b=${b}$이다.`,
        ],
      };
    },
    check([fd, S, T]) {
      const g = product(E("x^2+ax+b"), E(fd));
      const [a, b] = solve(
        [minus(put(g, "x", 1), n(int(S))), minus(coef(g, "x", 0), n(int(T)))],
        ["a", "b"],
      );
      const v = put(put(E("1+a+b"), "a", rat(a)), "b", rat(b));
      need(int(v) * (1 + int(put(E(fd), "x", 0))) === int(S));
      return res(`$a=${a}$, $b=${b}$`, [eq("1+a+b", v)], [eq("b", b)], [eq("a", a)]);
    },
  }),

  /* ── 심화하 · 객관식 ──
   * 새로운 것: x=1과 x=-1을 넣은 두 값의 합으로 짝수 차수의 계수만 골라 낸다. 공개한 판의 대입은 x=1 하나로
   * 모든 계수의 합만 구한다(three-factor-total). */
  spec<[string, string]>({
    key: "even-degree-total",
    format: "객관식",
    difficulty: "심화하",
    title: "짝수 차수의 항의 계수의 합",
    ability: "reasoning",
    plan: "x=1과 x=-1을 넣은 값을 더하면 홀수 차수의 항이 지워지고 짝수 차수의 항이 두 번 더해짐을 쓴다.",
    why: "전개하지 않고 두 값을 넣어 원하는 계수만 남기는 방법을 스스로 골라야 한다.",
    concepts: [1, 3],
    pre: [EXPAND, VALUE],
    prompt: "$(@)(@)$를 전개한 식에서 차수가 짝수인 항의 계수와 상수항을 모두 더한 값은?",
    args: [],
    more: {
      domain: "삼차식(최고차항의 계수 1, 2, -1, 나머지 계수는 0이 아닌 ±1~4)과 이차식(최고차항의 계수 1, 2, 나머지는 ±1~4)",
      when: "x=-1을 넣은 값이 0이면 «x=-1을 넣은 값»과 «상수항만»이 겹치기 쉬워 뺀다.",
      branch: "x=-1을 넣은 값이 양수 / 음수",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid([1, 2, -1], nonzero(3), nonzero(3), nonzero(4), [1, 2], nonzero(4), nonzero(4)).map(
            ([a, b, c, d, e, f, g]) => [q(a, b, c, d), q(e, f, g)] as [string, string],
          ),
          "even-degree-total",
        ),
      test(a, b) {
        const look = ([u, v]: string[]) => {
          const f = p(u).times(p(v));
          const [s1, s2] = [f.put("x", 1).n, f.put("x", -1).n];
          // 중간값이 바뀌어도 답이 같으면 그 계수는 답에 닿지 않는다.
          return String(s1 + s2);
        };
        const f = p(a).times(p(b));
        const [s1, s2] = [f.put("x", 1).n, f.put("x", -1).n];
        return (
          (s2 === 0 && "x=-1을 넣은 값이 0") ||
          (Math.abs(s1 + s2) > 120 && "값이 큼") ||
          (idle([a, b], look) && "계수 하나를 바꾸어도 답이 같음")
        );
      },
      count: 10,
      twin(a, b) {
        const f = p(a).times(p(b));
        return `${f.put("x", 1).n}|${f.put("x", -1).n}`;
      },
    },
    make(a, b) {
      const [A, B] = [p(a), p(b)];
      const f = A.times(B);
      const [u1, v1, u2, v2] = [A.put("x", 1).n, B.put("x", 1).n, A.put("x", -1).n, B.put("x", -1).n];
      const [s1, s2] = [u1 * v1, u2 * v2];
      const r = (s1 + s2) / 2;
      const c0 = f.at("x", 0).n;
      return aim(
        {
          branch: s2 > 0 ? "x=-1을 넣은 값이 양수" : "x=-1을 넣은 값이 음수",
          slots: [a, b],
          answer: `$${r}$`,
          steps: [
            `$x=1$을 넣은 값은 모든 계수와 상수항의 합이고, $x=-1$을 넣은 값은 짝수 차수의 항의 계수는 그대로, 홀수 차수의 항의 계수는 부호를 바꾸어 더한 값이다.`,
            `$x=1$을 넣으면 $${wrap(u1)}\\times ${wrap(v1)}=${s1}$이고, $x=-1$을 넣으면 $${wrap(u2)}\\times ${wrap(v2)}=${s2}$이다.`,
            `두 값을 더하면 홀수 차수의 항은 지워지고 짝수 차수의 항과 상수항은 두 번 더해지므로 구하는 값은 $\\dfrac{${s1}+${wrap(s2)}}{2}=${r}$이다.`,
          ],
          wrong: real(r, [
            [s1, "모든 계수와 상수항을 더했다."],
            [(s1 - s2) / 2, "홀수 차수의 항의 계수를 더했다."],
            [s1 + s2, "두 값을 더하고 $2$로 나누지 않았다."],
            [s2, "$x=-1$을 넣은 값을 그대로 썼다."],
            [r - c0, "상수항을 넣지 않았다."],
            [c0, "상수항만 구했다."],
            ...near(r, "넣은 값을 잘못 계산했다."),
          ]),
        },
        seat([a, b]),
      );
    },
    check([a, b]) {
      const f = product(E(a), E(b));
      let r = 0;
      for (let e = 0; e <= 5; e += 2) r += cf(f, e);
      return res(r, [put(f, "x", 1)], [put(f, "x", -1)]);
    },
  }),

  /* ── 심화하 · 단답형 ──
   * 새로운 것: 일차식 n개의 곱에서 «한 괄호에서만 상수항을 고르는» 곱을 모두 세어 x^{n-1}의 계수를 구한다.
   * count-pairs-in-long-product는 두 식의 곱에서 지수의 짝을 센다. */
  spec<[string, string, string, string, number, number, number]>({
    key: "linear-chain-coefficient",
    format: "단답형",
    difficulty: "심화하",
    title: "일차식 여러 개의 곱에서 두 번째로 높은 차수의 계수",
    ability: "reasoning",
    plan: "x^{n-1}항은 한 괄호에서 상수항, 나머지 괄호에서 x를 고를 때만 생기므로 상수항을 모두 더한다.",
    why: "전개할 수 없을 만큼 긴 곱에서 어떤 고르기가 그 차수를 만드는지 스스로 정해야 한다.",
    concepts: [1, 4],
    pre: [EXPAND, EXP],
    prompt:
      "$(@)(@)(@)\\cdots(@)$은 상수항이 $@$부터 차례로 $@$씩 커지는 일차식 $@$개의 곱이다. 이 곱을 전개한 식에서 $x$의 차수가 두 번째로 높은 항의 계수를 구하시오.",
    args: [],
    more: {
      domain: "일차식의 개수 n은 5~10, 상수항은 d, 2d, …, nd(d는 1~4)",
      when: "x의 최고차항은 x^n이고 그다음은 x^{n-1}이다.",
      branch: "1씩 커짐 / 2 이상씩 커짐",
      load: "답 220 이하",
      each: () =>
        spread(
          grid(span(5, 10), [1, 2, 3, 4]).map(
            ([k, d]) =>
              [`x+${d}`, `x+${2 * d}`, `x+${3 * d}`, `x+${k * d}`, d, d, k] as [
                string,
                string,
                string,
                string,
                number,
                number,
                number,
              ],
          ),
          "linear-chain-coefficient",
        ),
      test: (a, b, c, z, d, e, k) => (d * k * (k + 1)) / 2 > 220 && "값이 큼",
      count: 10,
    },
    make(f1, f2, f3, fn, d, d2, k) {
      const r = (d * k * (k + 1)) / 2;
      const terms = span(1, k).map((i) => i * d);
      return {
        branch: d === 1 ? "1씩 커짐" : "2 이상씩 커짐",
        slots: [f1, f2, f3, fn, String(d), String(d2), String(k)],
        answer: `$${r}$`,
        steps: [
          `$${k}$개의 일차식의 곱이므로 최고차항은 $x^{${k}}$이고, 두 번째로 높은 차수의 항은 $x^{${k - 1}}$항이다.`,
          `$x^{${k - 1}}$항은 $${k}$개의 괄호 가운데 한 괄호에서 상수항을, 나머지 $${k - 1}$개의 괄호에서 $x$를 골라 곱할 때만 생긴다.`,
          `따라서 그 계수는 상수항을 모두 더한 $${terms.join("+")}=${r}$이다.`,
        ],
      };
    },
    check([f1, f2, f3, fn, d, d2, k]) {
      const [D, K] = [int(d), int(d2)];
      const cnt = int(k);
      need(D === K, "커지는 수가 다릅니다.");
      const fs = span(1, cnt).map((i) => E(`x+${i * D}`));
      const shown = [f1, f2, f3, fn].map((f) => int(put(E(f), "x", 0)));
      need(
        shown.join() === [D, 2 * D, 3 * D, cnt * D].join(),
        "인쇄된 일차식이 규칙과 다릅니다.",
      );
      return res(coef(product(...fs), "x", cnt - 1));
    },
  }),

  /* ── 심화하 · 서술형 ──
   * 새로운 것: 한 상수 k가 두 인수에 함께 들어 있어, x³의 계수로 k를 정한 뒤 그 값을 두 자리 모두에 넣어
   * 전개한다. 공개한 판의 모르는 수는 한 인수에만 있다. */
  spec<[string, string]>({
    key: "shared-constant-cancels-cube",
    format: "서술형",
    difficulty: "심화하",
    title: "두 인수에 함께 든 상수로 x³항 없애기",
    ability: "problem_solving",
    plan: "x³항이 나오는 두 곱으로 k를 정하고, k를 두 인수의 두 자리 모두에 넣어 전개한다.",
    why: "같은 문자가 두 식의 다른 자리에 있어, 계수 조건과 대입을 빠짐없이 해야 한다.",
    concepts: [1, 2],
    pre: [EXPAND, "m1-03-01-c1"],
    prompt:
      "$(@)(@)$를 전개한 식에 $x^3$항이 없도록 하는 상수 $k$의 값과 그때 전개한 식을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "x²+kx+p의 p는 ±1~6, x²+cx+k의 c는 ±2~5",
      when: "c가 ±1이면 x의 계수 표기가 1x가 되므로 뺀다.",
      branch: "k가 양수 / 음수",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(6), [2, 3, 4, 5, -2, -3, -4, -5]).map(
            ([pp, c]) => [`x^2+kx${sgn(pp)}`, `x^2${sgn(c)}x+k`] as [string, string],
          ),
          "shared-constant-cancels-cube",
        ),
      test(fa, fb) {
        const c = p(fb.replace("+k", "")).at("x", 1).n;
        const pp = p(fa.replace("+kx", "")).at("x", 0).n;
        const F = P.coef([1, -c, pp]).times(P.coef([1, c, -c]));
        return [0, 1, 2, 3, 4].some((e) => Math.abs(F.at("x", e).n) > 40) && "계수가 큼";
      },
      count: 10,
    },
    make(fa, fb) {
      const c = p(fb.replace("+k", "")).at("x", 1).n;
      const pp = p(fa.replace("+kx", "")).at("x", 0).n;
      const k = -c;
      const [A, B] = [P.coef([1, k, pp]), P.coef([1, c, k])];
      const F = A.times(B);
      return {
        branch: k > 0 ? "k가 양수" : "k가 음수",
        slots: [fa, fb],
        answer: `$k=${k}$, $${F.tex}$`,
        steps: [
          `$k$는 첫째 식의 $x$의 계수와 둘째 식의 상수항에 함께 들어 있다.`,
          [
            `$x^3$항은 $x^2\\times ${c < 0 ? `(${c}x)` : `${c}x`}$와 $kx\\times x^2$에서 나오므로 $x^3$의 계수는 $k${sgn(c)}$이다.`,
            `$x^3$항이 나오는 곱을 찾았으나 계수를 $k$에 대한 식으로 쓰지 않았다.`,
            `전개한 식 전체를 $k$가 든 채로 정리한 뒤 $x^3$의 계수를 읽어도 된다.`,
            `$x^3$항이 나오는 곱 가운데 $kx\\times x^2$를 빠뜨렸다.`,
          ],
          [
            `$k${sgn(c)}=0$이므로 $k=${k}$이다.`,
            `$k${sgn(c)}=0$을 세웠으나 $k$의 값을 구하지 않았다.`,
            `$x^3$의 계수 $k${sgn(c)}$가 $0$이 되는 $k$를 바로 찾아도 된다.`,
            `부호를 그대로 옮겨 $k=${c}$라 하였다.`,
          ],
          [
            `$k=${k}$를 두 식의 $k$에 모두 넣으면 $(${A.tex})(${B.tex})=${F.tex}$이다.`,
            `$k$를 넣은 두 식을 썼으나 전개를 마치지 않았다.`,
            `$x^3$항이 없음을 알고 나머지 차수의 항만 모아 전개해도 된다.`,
            `둘째 식의 상수항 $k$에 값을 넣지 않고 첫째 식에만 넣어 전개하였다.`,
          ],
          `따라서 $k=${k}$이고, 그때 전개한 식은 $${F.tex}$이다.`,
        ],
      };
    },
    check([fa, fb]) {
      const g = product(E(fa), E(fb));
      const [k] = solve([coef(g, "x", 3)], ["k"]);
      const F = put(g, "k", rat(k));
      return res(`$k=${k}$, ${show(F)}`, [coef(g, "x", 3)], [eq("k", k)], [F]);
    },
  }),

  /* ── 심화중 · 객관식 ──
   * 새로운 것: 거듭제곱만으로 된 두 식의 곱에서 지수의 합이 겹치는 곱을 묶어 항의 개수를 센다. 계수가 모두
   * 양수여서 없어지는 항이 없다는 판단과, 겹치는 차수를 세는 판단이 함께 필요하다. */
  spec<[number, number, number, number, number, number]>({
    key: "exponent-collisions",
    format: "객관식",
    difficulty: "심화중",
    title: "거듭제곱의 곱에서 동류항을 정리한 뒤의 항의 개수",
    ability: "reasoning",
    plan: "아홉 개의 곱의 지수의 합을 모두 쓰고, 계수가 양수여서 없어지는 항이 없음을 확인한 뒤 서로 다른 차수를 센다.",
    why: "곱의 개수와 항의 개수가 다르다는 것, 겹친 항이 지워지지 않는다는 것을 스스로 따져야 한다.",
    concepts: [1, 4],
    pre: [EXPAND, EXP],
    prompt: "$(x^@+x^@+x^@)(x^@+x^@+x^@)$를 전개하여 동류항끼리 정리하였을 때, 항의 개수는?",
    args: [],
    more: {
      domain: "두 식의 지수는 각각 2~9에서 서로 다른 셋(작은 것부터)",
      when: "모든 곱의 계수가 1이므로 동류항을 모아도 항이 없어지지 않는다. 겹치는 차수가 없으면 답이 9여서 뺀다.",
      branch: "서로 다른 차수가 여섯 이하 / 일곱 이상",
      load: "지수 14 이하",
      each: () => {
        const sets = grid(span(2, 9), span(2, 9), span(2, 9)).filter(
          ([a, b, c]) => a < b && b < c,
        );
        return spread(
          grid(sets, sets).map(([u, v]) => [...u, ...v] as [number, number, number, number, number, number]),
          "exponent-collisions",
        );
      },
      test(a, b, c, d, e, f) {
        const count = (es: string[]) => {
          const [u, v] = [es.slice(0, 3).map(Number), es.slice(3).map(Number)];
          return String(new Set(u.flatMap((x) => v.map((y) => x + y))).size);
        };
        const sums = [a, b, c].flatMap((u) => [d, e, f].map((v) => u + v));
        return (
          (new Set(sums).size === 9 && "겹치는 차수가 없음") ||
          (idle([a, b, c, d, e, f].map(String), count) && "지수 하나를 바꾸어도 항의 개수가 같음")
        );
      },
      count: 10,
      // 지수의 합의 모임이 같으면 같은 셈이다.
      twin(a, b, c, d, e, f) {
        const sums = [a, b, c].flatMap((u) => [d, e, f].map((v) => u + v));
        return sums.sort((x, y) => x - y).join(",");
      },
    },
    make(a, b, c, d, e, f) {
      const sums = [a, b, c].flatMap((u) => [d, e, f].map((v) => u + v));
      const uniq = [...new Set(sums)].sort((x, y) => x - y);
      const r = uniq.length;
      const once = uniq.filter((s) => sums.filter((t) => t === s).length === 1).length;
      const lo = Math.min(...sums);
      const hi = Math.max(...sums);
      return aim(
        {
          branch: r <= 6 ? "서로 다른 차수가 여섯 이하" : "서로 다른 차수가 일곱 이상",
          slots: [a, b, c, d, e, f].map(String),
          answer: `$${r}$`,
          steps: [
            `두 식에서 항을 하나씩 골라 곱하면 $3\\times 3=9$개의 곱이 생기고, 각 곱의 계수는 모두 $1$이다.`,
            `곱의 차수는 두 지수의 합이므로 차례로 ${sums.map((s) => `$${s}$`).join(", ")}이다.`,
            `계수가 모두 양수이므로 동류항끼리 더해도 없어지는 항은 없다. 서로 다른 차수는 ${uniq.map((s) => `$${s}$`).join(", ")}의 $${r}$개이다.`,
            `따라서 항의 개수는 $${r}$이다.`,
          ],
          wrong: real(r, [
            [9, "동류항을 정리하지 않았다."],
            [6, "두 식의 항의 개수를 더했다."],
            [hi - lo + 1, "가장 낮은 차수부터 가장 높은 차수까지 모든 차수가 있다고 보았다."],
            [once, "겹치는 차수의 항은 서로 지워진다고 보았다."],
            [
              new Set([a, b, c].flatMap((u) => [d, e, f].map((v) => u * v))).size,
              "거듭제곱끼리 곱할 때 지수를 곱하여 차수를 셌다.",
            ],
            [r - once, "동류항이 있는 차수만 셌다."],
            [9 - r, "동류항으로 묶여 줄어든 항의 개수를 구했다."],
          ]),
        },
        seat([a, b, c, d, e, f]),
      );
    },
    check(sl) {
      const [a, b, c, d, e, f] = sl.map((s) => int(s));
      const g = product(E(`x^${a}+x^${b}+x^${c}`), E(`x^${d}+x^${e}+x^${f}`));
      let r = 0;
      for (let k = 0; k <= 20; k++) if (cf(g, k) !== 0) r++;
      return res(r);
    },
  }),

  /* ── 심화중 · 단답형 ──
   * 새로운 것: 두 인수에 모르는 수가 하나씩 있고, x³과 x의 계수 두 조건으로 두 수를 정한 뒤 «주어지지 않은»
   * x²의 계수를 구한다. only-ends-remain은 한 인수의 두 수를 정하고 그 식을 쓸 뿐이다. */
  spec<[string, string, number, number]>({
    key: "two-conditions-third-coefficient",
    format: "단답형",
    difficulty: "심화중",
    title: "두 계수의 조건으로 남은 계수 구하기",
    ability: "problem_solving",
    plan: "x³과 x의 계수를 a, b의 일차식으로 써서 연립하고, 구한 a, b로 x²의 계수를 계산한다.",
    why: "조건이 없는 x²의 계수는 ab를 품고 있어, 두 수를 먼저 모두 정해야 한다는 판단이 필요하다.",
    concepts: [1, 2],
    pre: [EXPAND, "m2-02-03-c1"],
    prompt:
      "$(@)(@)$를 전개한 식에서 $x^3$의 계수가 $@$, $x$의 계수가 $@$일 때, $x^2$의 계수를 구하시오. (단, $a$, $b$는 상수이다.)",
    args: [],
    more: {
      domain: "x²+ax+p와 rx²+bx+s(p, s는 ±2~4와 5, r은 ±2, ±3), a, b는 ±1~4",
      when: "연립방정식의 해가 하나로 정해지도록 pr-s≠0. a, b가 둘 다 0이 아니다.",
      branch: "ab가 양수 / 음수",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid([2, 3, -2, -3, 4], [2, 3, -2, -3], [2, -2, 3, -3, 5, -4], nonzero(4), nonzero(4)).flatMap(
            ([pp, r, s, a, b]) =>
              pp * r - s === 0
                ? []
                : [
                    [`x^2+ax${sgn(pp)}`, `${r}x^2+bx${sgn(s)}`, r * a + b, s * a + pp * b] as [
                      string,
                      string,
                      number,
                      number,
                    ],
                  ],
          ),
          "two-conditions-third-coefficient",
        ),
      test(fa, fb, c3, c1) {
        const pp = p(fa.replace("+ax", "")).at("x", 0).n;
        const [r, s] = [p(fb.replace("+bx", "")).at("x", 2).n, p(fb.replace("+bx", "")).at("x", 0).n];
        const det = r * pp - s;
        const a = (c3 * pp - c1) / det;
        const b = c3 - r * a;
        return (c3 === 0 && "x³의 계수가 0") || (c1 === 0 && "x의 계수가 0") || (Math.abs(s + a * b + pp * r) > 40 && "값이 큼");
      },
      count: 10,
    },
    make(fa, fb, c3, c1) {
      const pp = p(fa.replace("+ax", "")).at("x", 0).n;
      const [r, s] = [p(fb.replace("+bx", "")).at("x", 2).n, p(fb.replace("+bx", "")).at("x", 0).n];
      const a = (c3 * pp - c1) / (r * pp - s);
      const b = c3 - r * a;
      const v = s + a * b + pp * r;
      const lin = (u: number, l: string) => `${u === 1 ? "" : u === -1 ? "-" : u}${l}`;
      return {
        branch: a * b > 0 ? "ab가 양수" : "ab가 음수",
        slots: [fa, fb, String(c3), String(c1)],
        answer: `$${v}$`,
        steps: [
          `$x^3$의 계수는 $${lin(r, "a")}+b$이고, $x$의 계수는 $${lin(s, "a")}${pp > 0 ? "+" : ""}${lin(pp, "b")}$이다.`,
          `$${lin(r, "a")}+b=${c3}$, $${lin(s, "a")}${pp > 0 ? "+" : ""}${lin(pp, "b")}=${c1}$을 연립하면 $a=${a}$, $b=${b}$이다.`,
          `$x^2$항은 $x^2\\times ${wrap(s)}$, $ax\\times bx$, $${wrap(pp)}\\times ${r < 0 ? `(${r}x^2)` : `${r}x^2`}$에서 나오므로 $x^2$의 계수는 $${s}+ab${sgn(pp * r)}=${s}+${wrap(a * b)}${sgn(pp * r)}=${v}$이다.`,
        ],
      };
    },
    check([fa, fb, c3, c1]) {
      const g = product(E(fa), E(fb));
      const [a, b] = solve(
        [minus(coef(g, "x", 3), n(int(c3))), minus(coef(g, "x", 1), n(int(c1)))],
        ["a", "b"],
      );
      const F = put(put(g, "a", rat(a)), "b", rat(b));
      return res(coef(F, "x", 2), [eq("a", a), eq("b", b)]);
    },
  }),

  /* ── 심화중 · 서술형 ──
   * 새로운 것: 세 일차식의 곱을 문자 a, b, c 그대로 전개하여 계수를 a+b+c, ab+bc+ca, abc로 읽고, 주어진
   * 조건을 넣는다. 공개한 판의 세 식의 곱(three-factor-total)은 수만 다룬다. */
  spec<[number, number]>({
    key: "symmetric-constants-product",
    format: "서술형",
    difficulty: "심화중",
    title: "세 상수의 합 · 두 수의 곱의 합 · 곱으로 나타낸 세 일차식의 곱",
    ability: "reasoning",
    plan: "(x+a)(x+b)(x+c)를 문자째 전개하여 차수마다의 계수를 세 상수의 식으로 읽고 조건을 넣는다.",
    why: "a, b, c를 몰라도 계수가 세 상수의 어떤 식인지 알아내면 전개한 식을 정할 수 있다는 판단이 필요하다.",
    concepts: [1, 2],
    pre: [EXPAND, EXP],
    prompt:
      "세 상수 $a$, $b$, $c$가 $a+b+c=0$, $ab+bc+ca=@$, $abc=@$를 만족할 때, $(x+a)(x+b)(x+c)$를 전개한 식을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "합이 0이고 0이 아닌 서로 다른 세 정수(절댓값 7 이하)에서 얻은 두 값",
      when: "세 정수가 실제로 있는 값만 쓴다. abc는 0이 아니다.",
      branch: "abc가 양수 / 음수",
      load: "값의 절댓값 80 이하",
      each: () => {
        const out: [number, number][] = [];
        for (const a of span(-7, 7))
          for (const b of span(a + 1, 7)) {
            const c = -a - b;
            if (c <= b || c > 7 || !a || !b || !c) continue;
            out.push([a * b + b * c + c * a, a * b * c]);
          }
        return spread(out, "symmetric-constants-product");
      },
      test: (s, t) => Math.abs(t) > 80 && "값이 큼",
      count: 10,
    },
    make(s, t) {
      const F = X.pow(3).plus(X.times(s)).plus(t);
      return {
        branch: t > 0 ? "abc가 양수" : "abc가 음수",
        slots: [String(s), String(t)],
        answer: `$${F.tex}$`,
        steps: [
          `$a$, $b$, $c$의 값을 몰라도 문자째 전개하여 계수를 세 상수의 식으로 읽는다.`,
          [
            `$(x+a)(x+b)=x^2+(a+b)x+ab$이고, 여기에 $x+c$를 곱하면 $x^3+(a+b+c)x^2+(ab+bc+ca)x+abc$이다.`,
            `$(x+a)(x+b)$를 전개하였으나 $x+c$를 곱하지 않았다.`,
            `세 괄호에서 하나씩 골라 곱하는 방법으로 차수마다 계수를 모아도 된다.`,
            `$x^2$의 계수와 $x$의 계수를 바꾸어 $x^3+(ab+bc+ca)x^2+(a+b+c)x+abc$라 하였다.`,
          ],
          [
            `$x^2$의 계수는 $a+b+c=0$이므로 $x^2$항은 없다.`,
            `$x^2$의 계수가 $a+b+c$임을 썼으나 주어진 조건을 넣지 않았다.`,
            `$c=-a-b$를 넣어 $x^2$의 계수가 $0$이 됨을 보여도 된다.`,
            `$x^2$의 계수를 $abc$로 보았다.`,
          ],
          [
            `$ab+bc+ca=${s}$, $abc=${t}$를 넣으면 $x$의 계수는 $${s}$, 상수항은 $${t}$이다.`,
            `$x$의 계수에 조건을 넣었으나 상수항에는 넣지 않았다.`,
            `$x=0$을 넣은 값이 $abc$임을 이용해 상수항을 구해도 된다.`,
            `상수항을 $-abc$로 보아 $${-t}$이라 하였다.`,
          ],
          `따라서 전개한 식은 $${F.tex}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const g = product(E("x+a"), E("x+b"), E("x+c"));
      const F = E(`x^3+(${int(s)})x+(${int(t)})`);
      return res(F, [g], [eq("a+b+c", 0)], [n(int(t))]);
    },
  }),

  /* ── 심화상 · 객관식 ──
   * 새로운 것: (1+x^a)(1+x^b)… 의 한 계수는 «지수의 합이 그 수가 되도록 괄호를 고르는 방법의 수»임을 읽고,
   * 고르는 괄호의 개수를 나누어 센다. count-pairs-in-long-product는 두 식에서 하나씩만 고른다. */
  spec<[number, number]>({
    key: "choose-factors-for-exponent",
    format: "객관식",
    difficulty: "심화상",
    title: "1+x^k 꼴의 곱에서 한 차수의 계수",
    ability: "reasoning",
    plan: "각 괄호에서 1과 x의 거듭제곱 가운데 하나를 고르므로, 지수의 합이 목표 차수인 괄호의 모임을 모두 센다.",
    why: "계수를 «고르는 방법의 수»로 바꾸어 읽고, 고르는 괄호의 개수마다 빠짐없이 나누어야 한다.",
    concepts: [1, 4],
    pre: [EXPAND, EXP],
    prompt: "$(1+x)(1+x^2)(1+x^3)\\cdots(1+x^{@})$를 전개한 식에서 $x^{@}$의 계수는?",
    args: [],
    more: {
      domain: "괄호의 개수 k는 5~9, 목표 차수 m은 k+1~k(k+1)/2-4",
      when: "지수가 1부터 k까지 하나씩이다. m이 k 이하이면 괄호를 하나 더 붙여도 계수가 같아 k가 조건이 되지 못하므로 뺀다. 모임이 셋 미만이거나 여덟을 넘거나, m을 1 키워도 개수가 같으면 뺀다.",
      branch: "괄호가 일곱 개 이하 / 여덟 개 이상",
      load: "답 8 이하",
      each: () =>
        spread(
          grid(span(5, 9), span(6, 41)).filter(([k, m]) => m > k && m <= (k * (k + 1)) / 2 - 4),
          "choose-factors-for-exponent",
        ),
      test(k, m) {
        const count = ([u, v]: string[]) => String(subsets(span(1, Number(u)), Number(v)).length);
        const r = subsets(span(1, k), m).length;
        return (
          (r < 3 && "모임이 둘 이하") ||
          (r > 8 && "모임이 많음") ||
          (idle([String(k), String(m)], count) && "수 하나를 바꾸어도 개수가 같음")
        );
      },
      count: 10,
    },
    make(k, m) {
      const es = span(1, k);
      const found = subsets(es, m);
      const r = found.length;
      const mul = (s: number[]) => s.reduce((u, v) => u * v, 1);
      const say = (s: number[]) => (s.length === 1 ? `$x^{${s[0]}}$ 하나만 고르는 것` : `$${s.join("+")}$`);
      return aim(
        {
          branch: k <= 7 ? "괄호가 일곱 개 이하" : "괄호가 여덟 개 이상",
          slots: [String(k), String(m)],
          answer: `$${r}$`,
          steps: [
            `각 괄호에서 $1$과 $x$의 거듭제곱 가운데 하나를 골라 곱하므로, $x^{${m}}$항은 고른 거듭제곱의 지수의 합이 $${m}$일 때 생기고 그 계수는 $1$이다.`,
            `지수의 합이 $${m}$이 되도록 고르는 경우는 ${found.map(say).join(", ")}이다.`,
            `따라서 $x^{${m}}$의 계수는 $${r}$이다.`,
          ],
          wrong: real(r, [
            [found.filter((s) => s.length === 2).length, "두 괄호에서만 거듭제곱을 고르는 경우를 셌다."],
            [sumOf(found.map((s) => fact(s.length))), "고르는 차례가 다르면 다른 경우로 셌다."],
            [multisets(es, m), "같은 거듭제곱을 여러 번 골라도 된다고 보았다."],
            [found.filter((s) => s.length !== 2).length, "두 괄호에서 거듭제곱을 고르는 경우를 빠뜨렸다."],
            [found.filter((s) => s.length < 3).length, "세 괄호 이상에서 거듭제곱을 고르는 경우를 빠뜨렸다."],
            [subsetsBy(es, m, mul).length, "거듭제곱끼리 곱할 때 지수를 곱하였다."],
            [r + subsetsBy(es, m, mul).filter((s) => s.length > 1).length, "지수를 곱한 경우까지 더 셌다."],
          ]),
        },
        seat([k, m]),
      );
    },
    check([k, m]) {
      const g = product(...span(1, int(k)).map((e) => E(`1+x^{${e}}`)));
      return res(cf(g, int(m)));
    },
  }),

  /* ── 심화상 · 단답형 ──
   * 새로운 것: 같은 식을 세 번 곱한 곱에서 한 계수를 «세 지수의 순서쌍» 개수로 바꾸고, 위쪽 끝(m)에 닿는
   * 경우를 나누어 센다. count-pairs-in-long-product는 서로 다른 두 식에서 순서쌍 (i, j)만 센다. */
  spec<[number, number]>({
    key: "cube-of-run",
    format: "단답형",
    difficulty: "심화상",
    title: "1+x+…+x^m을 세 번 곱한 식의 한 계수",
    ability: "reasoning",
    plan: "세 괄호에서 고른 지수 i, j, k의 합이 목표 차수인 순서쌍을 i마다 나누어 센다.",
    why: "세 지수의 순서쌍으로 바꾸어 읽고, 각 지수가 m을 넘지 못하는 경계를 경우마다 따져야 한다.",
    concepts: [1, 4],
    pre: [EXPAND, EXP],
    prompt: "$(1+x+x^2+\\cdots+x^@)^3$을 전개한 식에서 $x^{@}$의 계수를 구하시오.",
    args: [],
    more: {
      domain: "m은 4~10, 목표 차수 t는 m+1~3m/2",
      when: "t가 m 이하이면 위쪽 끝 m이 답에 닿지 않아 조건이 되지 못하므로 뺀다. t와 3m-t는 답이 같으므로 작은 쪽만 쓰고, t를 1 키워도 답이 같은 가운데 자리는 뺀다.",
      branch: "괄호 안의 항이 일곱 개 이하 / 여덟 개 이상",
      load: "답 100 이하",
      each: () =>
        spread(
          grid(span(4, 10), span(5, 15)).filter(([m, t]) => t > m && 2 * t <= 3 * m),
          "cube-of-run",
        ),
      test(m, t) {
        const count = ([u, v]: string[]) => String(sumOf(triples(Number(u), Number(v))));
        return idle([String(m), String(t)], count) && "수 하나를 바꾸어도 답이 같음";
      },
      count: 10,
    },
    make(m, t) {
      const per = triples(m, t);
      const r = sumOf(per);
      const used = per.map((v, i) => [i, v]).filter(([, v]) => v > 0);
      return {
        branch: m <= 6 ? "괄호 안의 항이 일곱 개 이하" : "괄호 안의 항이 여덟 개 이상",
        slots: [String(m), String(t)],
        answer: `$${r}$`,
        steps: [
          `세 괄호에서 고른 거듭제곱의 지수를 차례로 $i$, $j$, $k$라 하면 $x^{${t}}$의 계수는 $i+j+k=${t}$이고 $0\\le i, j, k\\le ${m}$인 순서쌍 $(i, j, k)$의 개수이다.`,
          `$i$를 정하면 $j+k=${t}-i$이고 $j$, $k$는 $0$ 이상 $${m}$ 이하이므로, $i$가 ${used.map(([i]) => `$${i}$`).join(", ")}일 때 $(j, k)$의 개수는 차례로 ${used.map(([, v]) => `$${v}$`).join(", ")}이다.`,
          `따라서 $x^{${t}}$의 계수는 $${used.map(([, v]) => v).join("+")}=${r}$이다.`,
        ],
      };
    },
    check([m, t]) {
      const M = int(m);
      const run = E(span(0, M).map((e) => (e === 0 ? "1" : e === 1 ? "x" : `x^${e}`)).join("+"));
      return res(coef(product(run, run, run), "x", int(t)));
    },
  }),

  /* ── 심화상 · 서술형 ──
   * 새로운 것: 두 이차식의 상수항이 같아 «x항이 없다»는 조건이 «x³항이 없다»에서 저절로 따라 나옴을 알아차리고,
   * x²의 계수에서 a를 두 값으로 정한다. 공개한 판의 조건은 저마다 새 식을 준다. */
  spec<[string, string, number]>({
    key: "equal-constants-redundant-condition",
    format: "서술형",
    difficulty: "심화상",
    title: "상수항이 같은 두 이차식의 곱에서 사라지는 항",
    ability: "reasoning",
    plan: "x³의 계수로 a+b=0을 얻고, x의 계수가 p(a+b)여서 새 조건이 아님을 밝힌 뒤 x²의 계수로 a를 정한다.",
    why: "세 조건 가운데 하나가 다른 조건에서 따라 나와 미지수가 하나로 정해지지 않을 것처럼 보이는 것을 따져야 한다.",
    concepts: [1, 2],
    pre: [EXPAND, "m2-02-03-c1"],
    prompt:
      "두 다항식 $A=@$, $B=@$에 대하여 $AB$를 전개한 식에 $x^3$항과 $x$항이 모두 없고 $x^2$의 계수가 $@$이다. 상수 $a$, $b$의 값을 모두 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "두 식의 상수항 p는 ±2~5, a의 절댓값 t는 1~4이고 x²의 계수는 2p-t²",
      when: "p가 ±1이면 x의 계수 표기가 1a가 되므로 뺀다. x²의 계수는 2p-t²로 잡아 a, b가 정수가 되게 한다.",
      branch: "상수항이 양수 / 음수",
      load: "x²의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid([2, 3, 4, 5, -2, -3, -4], [1, 2, 3, 4]).map(
            ([pp, t]) =>
              [`x^2+ax${sgn(pp)}`, `x^2+bx${sgn(pp)}`, 2 * pp - t * t] as [string, string, number],
          ),
          "equal-constants-redundant-condition",
        ),
      test: (a, b, m) => (m === 0 && "x²의 계수가 0") || (Math.abs(m) > 30 && "값이 큼"),
      count: 10,
    },
    make(fa, fb, m) {
      const pp = p(fa.replace("+ax", "")).at("x", 0).n;
      const t = Math.sqrt(2 * pp - m);
      return {
        branch: pp > 0 ? "상수항이 양수" : "상수항이 음수",
        slots: [fa, fb, String(m)],
        answer: `$a=${t}$, $b=${-t}$ 또는 $a=${-t}$, $b=${t}$`,
        steps: [
          `조건이 셋이지만, 각 조건이 새로운 식을 주는지부터 따진다.`,
          [
            `$AB$의 $x^3$항은 $x^2\\times bx$와 $ax\\times x^2$에서 나오므로 $x^3$의 계수는 $a+b$이고, $a+b=0$이다.`,
            `$x^3$항이 나오는 곱을 찾았으나 $a+b=0$을 세우지 않았다.`,
            `$b=-a$로 놓고 나머지 조건을 따져도 된다.`,
            `$x^3$의 계수를 $ab$로 보았다.`,
          ],
          [
            `$x$의 계수는 $${pp}a${sgn(pp)}b=${pp}(a+b)$이고 $a+b=0$이므로 $x$항은 언제나 없다. 곧 이 조건은 새로운 식을 주지 않는다.`,
            `$x$의 계수를 $a$, $b$로 나타내었으나 언제나 $0$이 됨을 밝히지 않았다.`,
            `두 식의 상수항이 같아 $x$의 계수가 $x^3$의 계수의 $${pp}$배임을 써도 된다.`,
            `$x$항의 조건에서 $a=0$, $b=0$이라 하였다.`,
          ],
          [
            `$x^2$의 계수는 $${2 * pp}+ab$이므로 $${2 * pp}+ab=${m}$이고 $ab=${m - 2 * pp}$이다. $b=-a$를 넣으면 $a^2=${t * t}$이다.`,
            `$a^2=${t * t}$을 얻었으나 $a$, $b$의 값을 구하지 않았다.`,
            `$ab<0$이므로 $a$와 $b$의 부호가 다름을 먼저 써도 된다.`,
            `$x^2$의 계수를 $ab$로만 보아 $ab=${m}$이라 하였다.`,
          ],
          `따라서 $a=${t}$, $b=${-t}$ 또는 $a=${-t}$, $b=${t}$이다.`,
        ],
      };
    },
    check([fa, fb, m]) {
      const g = product(E(fa), E(fb));
      const found: [number, number][] = [];
      for (let a = -10; a <= 10; a++)
        for (let b = -10; b <= 10; b++) {
          const F = put(put(g, "a", a), "b", b);
          if (cf(F, 3) === 0 && cf(F, 1) === 0 && cf(F, 2) === int(m)) found.push([a, b]);
        }
      need(found.length === 2, "답이 둘이 아닙니다.");
      const [[a1, b1], [a2, b2]] = found.sort((u, v) => v[0] - u[0]);
      const a2sq = a1 * a1;
      return res(
        `$a=${a1}$, $b=${b1}$ 또는 $a=${a2}$, $b=${b2}$`,
        [eq("a+b", 0)],
        [coef(g, "x", 1)],
        [eq("a^2", a2sq)],
      );
    },
  }),
];
