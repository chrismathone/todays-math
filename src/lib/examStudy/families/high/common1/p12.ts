/** HC10112 여러 가지 인수분해 1: 공통부분, 제곱의 차, 네 일차식의 곱, 짝수 차수의 사차식 */
import {
  E,
  at,
  coef,
  degree,
  divide,
  eq,
  int,
  ints,
  cells,
  isNil,
  isPrime,
  minus,
  n,
  need,
  only,
  plus,
  power,
  product,
  put,
  quadPairs,
  range,
  res,
  same,
  squareRoot,
  times,
  type Sum,
} from "../check";
import { P, frac, num, sgn, wrap } from "../mp";
import { spec, type HighLessonSpecs, type Wrong } from "../spec";
import { prime, prod, rootOf, span } from "./factor";
import { list, pt, split } from "./kit";
import { C, V, X } from "./linear";

const EXPAND = "m2-01-08-c1";
const PRIME = "m1-01-01-c1";
const DIVISORS = "m1-01-02-c5";
const CROSS = "m3-02-02-c7";
const SQUARE = "m3-02-02-c4";
const COMPLETE = "m3-02-02-c5";
const GAP = "m3-02-02-c6";
const SUB = "m3-02-03-c2";
const NUMBER = "m3-02-03-c3";
const FOUR = "m3-02-03-c4";
const ZERO = "m3-03-01-c4";
const QUADRATIC = "m3-03-01-c5";
const ROOT = "m3-01-01-c1";
const INEQUALITY = "m2-02-01-c7";

const Y = V("y");
const A = V("A");
/** 괄호나 문자 앞에 이어 쓰는 계수 */
const lead = (k: number) => (k === 1 ? "+" : k === -1 ? "-" : sgn(k));
/** `x^2+sx+m`의 두 정수근. 없으면 undefined */
function pairOf(s: number, m: number): [number, number] | undefined {
  const r = rootOf(s * s - 4 * m);
  return r === undefined || (r + s) % 2
    ? undefined
    : [(-s - r) / 2, (-s + r) / 2];
}
/** `x^2+sx+m`을 정수의 범위에서 인수분해한 인수들 */
const parts = (s: number, m: number): P[] =>
  pairOf(s, m)?.map((r) => X.minus(r)) ?? [C(1, s, m)];
/** 네 일차식의 곱을 지면에 쓴다. 0은 `x`로 앞에 둔다. */
const four = (as: readonly number[], x = X) =>
  prod(...as.map((a) => x.plus(a)));
const quartic = (b: number, c: number) => C(1, 0, b, 0, c);

/** 검산: 합과 곱이 정해진 두 정수 */
const pairBy = (sum: number, mul: number): [number, number] => {
  const m = only(
    range(-400, 400).filter((v) => 2 * v <= sum && v * (sum - v) === mul),
  );
  return [m, sum - m];
};
/** 검산: 정수근 모두 */
const rootsIn = (f: Sum, r = 40) =>
  range(-r, r).filter((v) => at(f, "x", v) === 0);
const lineAt = (r: number) => E(`x-(${r})`);
const c4 = (f: Sum, e: number) => int(coef(f, "x", e));

export const p12: HighLessonSpecs = {
  lesson: "HC10112",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "linear-factor-after-substitution",
      format: "객관식",
      difficulty: "기본",
      title: "공통부분을 치환한 식의 일차식인 인수",
      ability: "calculation",
      plan: "공통부분을 한 문자로 놓아 인수분해하고 원래의 식을 넣어 다시 인수분해한다.",
      why: "공통부분이 그대로 보이므로 치환과 이차식의 인수분해만 차례로 하면 된다.",
      concepts: [1],
      pre: [SUB, CROSS],
      prompt: "다음 중 다항식 $(@)^2@(@)@$의 인수인 것은?",
      args: [
        [-4, 1, -1, -2],
        [3, -1, 4, -2],
        [-5, 1, -3, -1],
        [1, 4, 6, -1],
        [-3, 2, -2, 1],
      ],
      make(r, s, u, v) {
        const a = -(r + s);
        const T = C(1, a, 0);
        const [m, k] = [r * s, u * v];
        const roots = [r, s, u, v];
        const flip = roots
          .filter((w) => !roots.includes(-w))
          .map((w): Wrong => [
            X.plus(w).tex,
            "일차식인 인수의 상수항의 부호를 반대로 썼다.",
          ]);
        const more = [5, -7, 7, -6, 8, -8]
          .filter((w) => !roots.includes(-w) && !roots.includes(w))
          .map((w): Wrong => [
            X.plus(w).tex,
            "이차식을 인수분해할 때 곱과 합이 맞는 두 수를 잘못 골랐다.",
          ]);
        return {
          branch:
            m * k > 0
              ? "치환한 식의 상수항이 양수"
              : "치환한 식의 상수항이 음수",
          slots: [T.tex, lead(m + k), T.tex, sgn(m * k)],
          answer: `$${X.minus(r).tex}$`,
          steps: [
            `$${T.tex}=A$로 놓으면 주어진 식은 $${
              A.pow(2)
                .plus(A.times(m + k))
                .plus(m * k).tex
            }=${prod(A.plus(m), A.plus(k))}$이다.`,
            `$A$에 $${T.tex}$를 다시 넣으면 두 인수는 $${T.plus(m).tex}$, $${T.plus(k).tex}$이고, 두 이차식을 각각 인수분해하면 주어진 식은 $${prod(X.minus(r), X.minus(s), X.minus(u), X.minus(v))}$이다.`,
            `따라서 보기 가운데 주어진 식의 인수인 것은 $${X.minus(r).tex}$이다.`,
          ],
          wrong: [...flip, ...more].slice(0, 4),
        };
      },
      check([t, b, u, c], _, choices) {
        need(same(E(t), E(u)));
        const g = E(`y^2${b}y${c}`);
        const f = put(g, "y", E(t));
        const hit = only(
          choices.filter((s) => isNil(divide(f, E(s.replace(/\$/g, "")))[1])),
        );
        const [m, k] = pairBy(int(coef(g, "y", 1)), int(coef(g, "y", 0)));
        return res(
          hit,
          put(g, "y", E("A")),
          plus(E(t), n(m)),
          plus(E(t), n(k)),
          product(...rootsIn(f).map(lineAt)),
        );
      },
    }),
    spec({
      key: "even-quartic-with-one-square",
      format: "객관식",
      difficulty: "기본",
      title: "짝수 차수의 사차식을 끝까지 인수분해하기",
      ability: "understanding",
      plan: "제곱을 한 문자로 보아 인수분해하고 제곱의 차인 이차식만 다시 나눈다.",
      why: "이차식의 인수분해와 제곱의 차 공식을 한 번씩 쓰면 된다.",
      concepts: [4],
      pre: [CROSS, GAP],
      prompt:
        "다항식 $@$를 인수분해하면 $(x+a)(x-a)(x^2+b)$일 때, 자연수 $a$와 정수 $b$에 대하여 $a+b$의 값은?",
      args: [
        [2, 3, 2],
        [1, 5, 1],
        [3, -2, 3],
        [2, -5, 0],
        [3, 1, 2],
      ],
      make(p, k, under) {
        const F = quartic(k - p * p, -k * p * p);
        const out = p + k;
        return {
          branch:
            k > 0
              ? "남은 이차식의 상수항이 양수"
              : "남은 이차식의 상수항이 음수",
          slots: [F.tex],
          answer: `$${out}$`,
          steps: [
            `$x^2=A$로 놓으면 $${F.tex}=${
              A.pow(2)
                .plus(A.times(k - p * p))
                .minus(k * p * p).tex
            }=${prod(A.minus(p * p), A.plus(k))}$이다.`,
            `$A$에 $x^2$을 다시 넣으면 $(x^2-${p * p})(x^2${sgn(k)})$이고, $x^2-${p * p}=${prod(X.plus(p), X.minus(p))}$이다.`,
            `$x^2${sgn(k)}$에서 $${wrap(-k)}$는 어떤 자연수의 제곱도 아니므로 $a=${p}$, $b=${k}$이고 $a+b=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [p - k, "상수항의 부호를 반대로 보았다."],
              [p * p + k, "제곱인 수를 다시 인수분해하지 않고 그대로 더했다."],
              [-p + k, "자연수라는 조건을 쓰지 않았다."],
              [p * p - k, "두 상수항의 부호를 모두 반대로 보았다."],
              [out + 1, "합과 곱이 맞는 두 수를 잘못 찾았다."],
            ],
            under,
          ),
        };
      },
      check([F]) {
        const f = E(F);
        const [a, b] = only(
          range(1, 20).flatMap((p) => {
            const [m, left] = divide(f, E(`x^2-${p * p}`));
            return isNil(left) ? [[p, c4(m, 0)]] : [];
          }),
        );
        return res(
          a + b,
          times(E(`x+${a}`), E(`x-${a}`)),
          eq("a", a),
          eq("b", b),
        );
      },
    }),
    spec({
      key: "two-letter-common-part",
      format: "단답형",
      difficulty: "기본",
      title: "두 문자의 일차식이 공통부분인 식",
      ability: "calculation",
      plan: "두 문자가 든 일차식을 한 문자로 놓고 합과 곱이 맞는 두 수를 찾는다.",
      why: "이차식의 인수분해 하나로 풀리고 다시 나눌 식이 없다.",
      concepts: [1],
      pre: [SUB, CROSS],
      prompt:
        "다항식 $(@)^2@(@)@$를 인수분해하면 $(@+a)(@+b)$일 때, $a<b$인 두 정수 $a$, $b$에 대하여 $2a+b$의 값을 구하시오.",
      args: [
        [-3, 2, -1],
        [1, 4, 2],
        [-5, -2, 3],
        [-1, 6, -2],
        [-4, 3, 1],
      ],
      make(a, b, k) {
        const T = X.plus(Y.times(k)).tex;
        return {
          branch: a * b > 0 ? "두 상수의 부호가 같음" : "두 상수의 부호가 다름",
          slots: [T, lead(a + b), T, sgn(a * b), T, T],
          answer: `$${2 * a + b}$`,
          steps: [
            `$${T}=A$로 놓으면 주어진 식은 $${
              A.pow(2)
                .plus(A.times(a + b))
                .plus(a * b).tex
            }$이다.`,
            `더하여 $${a + b}$, 곱하여 $${a * b}$가 되는 두 수는 $${a}$, $${b}$이므로 이 식은 $${prod(A.plus(a), A.plus(b))}$로 인수분해된다.`,
            `$A$에 $${T}$를 다시 넣으면 두 인수는 $${T}${sgn(a)}$, $${T}${sgn(b)}$이고, $a<b$이므로 $a=${a}$, $b=${b}$이다. 따라서 $2a+b=${2 * a + b}$이다.`,
          ],
        };
      },
      check([t, b, u, c, v, w]) {
        need([u, v, w].every((s) => same(E(s), E(t))));
        const g = E(`y^2${b}y${c}`);
        const [p, k] = pairBy(int(coef(g, "y", 1)), int(coef(g, "y", 0)));
        return res(
          2 * p + k,
          put(g, "y", E("A")),
          plus(E(t), n(p)),
          plus(E(t), n(k)),
          eq("a", p),
          eq("b", k),
        );
      },
    }),
    spec({
      key: "even-quartic-as-gap-of-squares",
      format: "단답형",
      difficulty: "기본",
      title: "제곱의 차로 고쳐 나누는 사차식",
      ability: "understanding",
      plan: "양 끝의 항으로 완전제곱식을 만들고 남는 항을 빼어 제곱의 차로 고친다.",
      why: "더하고 뺄 항을 한 번 정하면 제곱의 차 공식으로 끝난다.",
      concepts: [2, 4],
      pre: [GAP, SQUARE],
      prompt:
        "다항식 $@$를 인수분해하면 $(x^2+ax+b)(x^2-ax+b)$일 때, 자연수 $a$와 정수 $b$에 대하여 $a+b$의 값을 구하시오.",
      args: [
        [1, 2],
        [2, 3],
        [1, -1],
        [3, -2],
        [4, 5],
      ],
      make(a, b) {
        const F = quartic(2 * b - a * a, b * b);
        const sq = X.pow(2).plus(b).tex;
        const ax = X.times(a);
        return {
          branch:
            b > 0 ? "완전제곱식의 상수항이 양수" : "완전제곱식의 상수항이 음수",
          slots: [F.tex],
          answer: `$${a + b}$`,
          steps: [
            `$(${sq})^2=${X.pow(2).plus(b).pow(2).tex}$이므로 $${F.tex}=(${sq})^2-${ax.pow(2).tex}$이다.`,
            `$${ax.pow(2).tex}=${a === 1 ? "x^2" : `(${ax.tex})^2`}$이므로 제곱의 차를 인수분해하면 $(${C(1, a, b).tex})(${C(1, -a, b).tex})$이다.`,
            `상수항을 $${-b}$로 하여 $(${X.pow(2).minus(b).tex})^2$에서 빼면 남는 항은 $${X.pow(2).times(a * a - 4 * b).tex}$이고, $${a * a - 4 * b}$는 자연수의 제곱이 아니므로 이 방법으로는 나눌 수 없다. 따라서 $a=${a}$, $b=${b}$이고 $a+b=${a + b}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const [a, b] = only(
          range(1, 20).flatMap((p) =>
            range(-20, 20)
              .filter((k) =>
                same(times(E(`x^2+${p}x+(${k})`), E(`x^2-${p}x+(${k})`)), f),
              )
              .map((k) => [p, k]),
          ),
        );
        return res(
          a + b,
          power(E(`x^2+(${b})`), 2),
          eq("a", a),
          eq("b", b),
          n(a * a - 4 * b),
        );
      },
    }),
    spec({
      key: "substitute-and-check-again",
      format: "서술형",
      difficulty: "기본",
      title: "치환한 뒤 더 나눌 수 있는지 확인하기",
      ability: "reasoning",
      plan: "공통부분을 치환하여 전개한 뒤 인수분해하고, 되돌린 두 이차식을 각각 살핀다.",
      why: "치환한 식을 정리하고 되돌린 이차식을 한 번 더 확인하는 과정만 설명하면 된다.",
      concepts: [1],
      pre: [SUB, CROSS],
      prompt:
        "공통부분을 한 문자로 놓아 다항식 $(@)(@)@$를 계수가 정수인 범위에서 더 나눌 수 없을 때까지 인수분해하고, 그 과정을 서술하시오.",
      args: [
        [3, 1, -3, -4],
        [1, 2, -1, -2],
        [-2, 1, -2, -3],
        [4, 1, 6, 3],
        [-5, 3, 5, 6],
      ],
      make(a, b, c, m) {
        const T = C(1, a, 0);
        const k = b + c - m;
        const d = m * k - b * c;
        const [f, g] = [parts(a, m), parts(a, k)];
        const both = g.length > 1;
        return {
          branch: both ? "두 이차식을 모두 더 나눔" : "한 이차식만 더 나눔",
          slots: [T.plus(b).tex, T.plus(c).tex, sgn(d)],
          answer: `$${prod(...f, ...g)}$`,
          steps: [
            [
              `두 괄호에 $${T.tex}$가 함께 들어 있으므로 $${T.tex}=A$로 놓으면 주어진 식은 $${prod(A.plus(b), A.plus(c))}${sgn(d)}=${
                A.pow(2)
                  .plus(A.times(b + c))
                  .plus(m * k).tex
              }$이다.`,
              `공통부분을 한 문자로 놓았다.`,
              `한 괄호 전체를 한 문자로 놓아도 된다.`,
              `두 괄호의 곱에 상수항을 더하지 않았다.`,
            ],
            [
              `이 식을 인수분해하면 $${prod(A.plus(m), A.plus(k))}$이다.`,
              `곱하여 상수항이 되는 두 수를 찾았다.`,
              `완전제곱식을 만들어 인수분해하여도 된다.`,
              `두 수의 합의 부호를 확인하지 않았다.`,
            ],
            [
              `$A$에 $${T.tex}$를 다시 넣으면 두 인수는 $${T.plus(m).tex}$, $${T.plus(k).tex}$이고, 이 가운데 $${T.plus(m).tex}=${prod(...f)}$이다.`,
              `치환한 문자를 원래의 식으로 되돌렸다.`,
              `상수항의 약수를 대입하여 일차식인 인수를 찾아도 된다.`,
              `치환한 문자로 쓴 식을 답으로 적었다.`,
            ],
            [
              both
                ? `다른 인수도 $${T.plus(k).tex}=${prod(...g)}$로 인수분해된다.`
                : `다른 인수 $${T.plus(k).tex}$는 곱하여 $${k}$, 더하여 $${a}$가 되는 두 정수가 없으므로 더 나눌 수 없다.`,
              `남은 이차식을 더 나눌 수 있는지 살폈다.`,
              `이차식이 $0$이 되는 정수가 있는지 살펴도 된다.`,
              `남은 이차식을 확인하지 않고 끝냈다.`,
            ],
            `따라서 주어진 식은 $${prod(...f, ...g)}$로 인수분해된다.`,
          ],
        };
      },
      check([p, r, d]) {
        const [b, c] = [p, r].map((s) => int(coef(E(s), "x", 0)));
        const t = minus(E(p), n(b));
        need(same(t, minus(E(r), n(c))));
        const g = E(`(y+(${b}))(y+(${c}))${d}`);
        const [m, k] = pairBy(int(coef(g, "y", 1)), int(coef(g, "y", 0)));
        const f = put(g, "y", t);
        const has = (v: number) => rootsIn(plus(t, n(v))).length > 0;
        need(has(m) || has(k));
        const first = has(m) ? m : k;
        const other = m + k - first;
        return res(
          f,
          put(g, "y", E("A")),
          times(E(`A+(${m})`), E(`A+(${k})`)),
          [plus(t, n(first)), plus(t, n(other))],
          plus(t, n(other)),
        );
      },
    }),
    spec({
      key: "group-three-terms-into-square",
      format: "서술형",
      difficulty: "기본",
      title: "세 항을 묶어 제곱의 차 만들기",
      ability: "understanding",
      plan: "완전제곱식이 되는 세 항을 골라 묶고 남은 항과 함께 제곱의 차로 본다.",
      why: "묶을 세 항을 고르는 한 번의 판단과 제곱의 차 공식으로 끝난다.",
      concepts: [2],
      pre: [FOUR, GAP],
      prompt:
        "다항식 $@$에서 완전제곱식이 되는 세 항을 골라 묶는 까닭을 밝히고, 이 다항식을 인수분해하는 과정을 서술하시오.",
      args: [
        [3, 1],
        [-2, 1],
        [1, 2],
        [-5, 3],
        [4, 3],
      ],
      make(p, k) {
        const F = X.plus(p).pow(2).minus(Y.times(k).pow(2));
        const L = X.plus(p);
        const [u, w] = [L.plus(Y.times(k)), L.minus(Y.times(k))];
        const ky = Y.times(k);
        const sq = k === 1 ? "y^2" : `(${ky.tex})^2`;
        return {
          branch: p > 0 ? "일차항의 계수가 양수" : "일차항의 계수가 음수",
          slots: [F.tex],
          answer: `$${prod(u, w)}$`,
          steps: [
            [
              `$x$가 들어 있는 두 항 $x^2${lead(2 * p)}x$와 상수항 $${p * p}$을 모으면 $${L.pow(2).tex}$이고, $${p * p}=${wrap(p)}^2$이다.`,
              `한 문자만 들어 있는 세 항을 모았다.`,
              `$x$에 대한 이차식으로 보고 상수항을 인수분해하여도 된다.`,
              `두 항씩 묶어 공통인수가 없는 식을 만들었다.`,
            ],
            [
              `가운데 항의 계수가 $2\\times ${wrap(p)}=${2 * p}$이므로 세 항은 완전제곱식 $(${L.tex})^2$이 된다.`,
              `완전제곱식이 되는 조건을 확인하였다.`,
              `$(${L.tex})^2$을 전개하여 확인하여도 된다.`,
              `완전제곱식 안의 부호를 반대로 썼다.`,
            ],
            [
              `남은 항은 $-${ky.pow(2).tex}$${k === 1 ? "" : `이고 $${ky.pow(2).tex}=${sq}$`}이므로 주어진 식은 $(${L.tex})^2-${sq}$으로 제곱의 차이다.`,
              `남은 항을 제곱으로 보았다.`,
              `$${L.tex}$를 한 문자로 놓아도 된다.`,
              `남은 항의 계수를 제곱으로 고치지 않았다.`,
            ],
            [
              `제곱의 차를 합과 차의 곱으로 고치면 $${prod(u, w)}$이다.`,
              `두 인수 가운데 하나를 바르게 썼다.`,
              `두 인수의 곱을 전개하여 확인하여도 된다.`,
              `두 인수에서 $y$의 부호를 같게 썼다.`,
            ],
            `세 항을 이렇게 묶는 까닭은 네 항에 공통인 인수가 없고, 세 항이 완전제곱식이 되어야 제곱의 차 공식을 쓸 수 있기 때문이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const g = put(f, "y", 0);
        const p = int(coef(g, "x", 1)) / 2;
        need(same(g, power(E(`x+(${p})`), 2)));
        const k = squareRoot(-int(coef(put(f, "x", 0), "y", 2)))!;
        return res(
          times(E(`x+(${p})+${k}y`), E(`x+(${p})-${k}y`)),
          g,
          n(2 * p),
          E(`-${k * k}y^2`),
          times(E(`x+(${p})+${k}y`), E(`x+(${p})-${k}y`)),
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "pair-four-linear-factors",
      format: "객관식",
      difficulty: "응용",
      title: "네 일차식의 곱에서 나오는 이차식인 인수",
      ability: "problem_solving",
      plan: "상수항의 합이 같은 두 개씩 짝지어 공통부분을 만들고 인수분해한다.",
      why: "공통부분이 보이지 않으므로 어떤 두 일차식을 먼저 곱할지 정해야 한다.",
      concepts: [3, 1],
      pre: [EXPAND, SUB],
      prompt: "다음 중 다항식 $@@$의 인수인 것은?",
      args: [
        [0, 1, 2, 3, -4],
        [1, 2, 3, 4, 0],
        [-1, 1, 2, 4, -10],
        [-3, -1, 0, 2, -12],
        [-2, 0, 1, 3, -20],
      ],
      make(a, b, c, d, m) {
        const s = a + d;
        const [u, w] = [a * d, b * c];
        const k = u + w - m;
        const T = C(1, s, 0);
        const G = T.plus(k);
        const [r1, r2] = pairOf(s, m)!;
        const e = m * k - u * w;
        const all = [r1, r2];
        const safe = (r: number) => (all.includes(-r) ? r + 9 : r);
        return {
          branch:
            s > 0 ? "공통부분의 일차항이 양수" : "공통부분의 일차항이 음수",
          slots: [four([a, b, c, d]), sgn(e)],
          answer: `$${G.tex}$`,
          steps: [
            `상수항의 합이 $${s}$로 같도록 두 개씩 짝지으면 $${prod(X.plus(a), X.plus(d))}=${T.plus(u).tex}$, $${prod(X.plus(b), X.plus(c))}=${T.plus(w).tex}$이다.`,
            `$${T.tex}=A$로 놓으면 주어진 식은 $${prod(A.plus(u), A.plus(w))}${sgn(e)}=${
              A.pow(2)
                .plus(A.times(u + w))
                .plus(m * k).tex
            }=${prod(A.plus(m), A.plus(k))}$이다.`,
            `$A$에 $${T.tex}$를 다시 넣으면 두 인수는 $${T.plus(m).tex}$, $${G.tex}$이고 $${T.plus(m).tex}=${prod(...parts(s, m))}$이다. $${G.tex}$는 정수의 범위에서 더 나눌 수 없으므로 보기 가운데 인수인 것은 $${G.tex}$이다.`,
          ],
          wrong: [
            [
              C(1, -s, k).tex,
              "공통부분을 되돌릴 때 일차항의 부호를 반대로 썼다.",
            ],
            [T.plus(u + w).tex, "치환한 식의 계수를 상수항으로 보았다."],
            [
              X.plus(safe(r1)).tex,
              "일차식인 인수의 상수항의 부호를 반대로 썼다.",
            ],
            [
              X.plus(safe(r2)).tex,
              "일차식인 인수의 상수항의 부호를 반대로 썼다.",
            ],
            [T.minus(k).tex, "이차식인 인수의 상수항의 부호를 반대로 썼다."],
            [T.plus(k + 1).tex, "합과 곱이 맞는 두 수를 잘못 찾았다."],
          ],
        };
      },
      check([g, e], _, choices) {
        const f = E(`${g}${e}`);
        const hit = only(
          choices.filter((s) => isNil(divide(f, E(s.replace(/\$/g, "")))[1])),
        );
        const q0 = E(hit.replace(/\$/g, ""));
        const [m] = divide(f, q0);
        const rs = rootsIn(f);
        need(rs.length === 2 && same(m, product(...rs.map(lineAt))));
        return res(hit, m, q0);
      },
    }),
    spec({
      key: "common-part-without-the-linear-term",
      format: "객관식",
      difficulty: "응용",
      title: "일차항만 다른 두 이차식의 곱",
      ability: "problem_solving",
      plan: "이차항과 상수항을 묶어 한 문자로 놓고 두 문자의 이차식으로 인수분해한다.",
      why: "일차항이 아니라 나머지 두 항이 공통부분임을 찾아 두 문자의 식으로 보아야 한다.",
      concepts: [1],
      pre: [SUB, "m3-02-02-c9"],
      prompt:
        "다항식 $(@)(@)@$를 인수분해하면 $(x^2+ax+c)(x^2+bx+c)$일 때, $a<b$인 정수 $a$, $b$와 상수 $c$에 대하여 $b-a+c$의 값은?",
      args: [
        [1, 3, -1, 2, 2],
        [2, -5, -4, 3, 1],
        [4, 1, 2, -5, 3],
        [-2, -3, -6, 4, 0],
        [6, -1, 1, 7, 2],
      ],
      make(p, r, a, c, under) {
        const b = p + r - a;
        const k = a * b - p * r;
        const Q = X.pow(2).plus(c);
        const out = b - a + c;
        const Ax = (v: number) => A.plus(X.times(v)).print(["A", "x"]);
        const mid = A.pow(2)
          .plus(A.times(X).times(p + r))
          .plus(X.pow(2).times(a * b))
          .print(["A", "x"])
          .replace("xA", "Ax");
        return {
          branch:
            c > 0 ? "공통부분의 상수항이 양수" : "공통부분의 상수항이 음수",
          slots: [
            C(1, p, c).tex,
            C(1, r, c).tex,
            `${k > 0 ? "+" : ""}${X.pow(2).times(k).tex}`,
          ],
          answer: `$${out}$`,
          steps: [
            `두 괄호에 $${Q.tex}$가 함께 들어 있으므로 $${Q.tex}=A$로 놓으면 주어진 식은 $(${Ax(p)})(${Ax(r)})${k > 0 ? "+" : ""}${X.pow(2).times(k).tex}=${mid}$이다.`,
            `더하여 $${p + r}$, 곱하여 $${a * b}$가 되는 두 수는 $${a}$, $${b}$이므로 이 식은 $(${Ax(a)})(${Ax(b)})$로 인수분해된다.`,
            `$A$에 $${Q.tex}$를 다시 넣으면 $(${C(1, a, c).tex})(${C(1, b, c).tex})$이다. 따라서 $a=${a}$, $b=${b}$, $c=${c}$이고 $b-a+c=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [a - b + c, "두 수의 크기를 반대로 보았다."],
              [b - a - c, "공통부분의 상수항의 부호를 반대로 썼다."],
              [a + b + c, "두 수의 차가 아니라 합을 구했다."],
              [Math.abs(p - r) + c, "마지막 항을 더하기 전의 식에서 구했다."],
              [out + 1, "합과 곱이 맞는 두 수를 잘못 찾았다."],
            ],
            under,
          ),
        };
      },
      check([u, w, k]) {
        const f = plus(times(E(u), E(w)), E(`0${k}`));
        const c = int(coef(E(u), "x", 0));
        const hits = range(-30, 30).filter((a) => {
          const b = c4(f, 3) - a;
          return (
            a < b &&
            same(times(E(`x^2+(${a})x+(${c})`), E(`x^2+(${b})x+(${c})`)), f)
          );
        });
        const a = only(hits);
        const b = c4(f, 3) - a;
        return res(b - a + c, eq("a", a), eq("b", b), eq("c", c), n(a * b));
      },
    }),
    spec({
      key: "square-root-of-four-number-product",
      format: "단답형",
      difficulty: "응용",
      title: "간격이 같은 네 수의 곱으로 만든 제곱수",
      ability: "problem_solving",
      plan: "가장 작은 수를 문자로 놓고 바깥의 두 수와 안쪽의 두 수를 먼저 곱한다.",
      why: "수를 식으로 바꾸고 짝을 정하여 완전제곱식을 만드는 해석이 필요하다.",
      concepts: [3, 5],
      pre: [NUMBER, COMPLETE],
      prompt: "$@=N^2$을 만족시키는 자연수 $N$의 값을 구하시오.",
      args: [
        [10, 1],
        [20, 1],
        [11, 2],
        [15, 2],
        [10, 3],
      ],
      make(v, d) {
        const xs = [0, 1, 2, 3].map((i) => v + i * d);
        const N = v * v + 3 * d * v + d * d;
        const T = C(1, 3 * d, 0);
        return {
          branch: d === 1 ? "이어진 네 수" : "간격이 1보다 큰 네 수",
          slots: [`${xs.join("\\times ")}+${d ** 4}`],
          answer: `$${N}$`,
          steps: [
            `$${v}=x$로 놓으면 네 수는 차례로 $x$, $x+${d}$, $x+${2 * d}$, $x+${3 * d}$이고, 바깥의 두 수의 곱은 $${T.tex}$, 안쪽의 두 수의 곱은 $${T.plus(2 * d * d).tex}$이다.`,
            `$${T.tex}=A$로 놓으면 좌변은 $A(A+${2 * d * d})+${d ** 4}=${
              A.pow(2)
                .plus(A.times(2 * d * d))
                .plus(d ** 4).tex
            }=(A+${d * d})^2$이다.`,
            `$N$은 자연수이므로 $N=${T.plus(d * d).tex}$이다. $x=${v}$를 대입하면 $N=${v * v}+${3 * d * v}+${d * d}=${N}$이다.`,
          ],
        };
      },
      check([t]) {
        const v = int(t);
        const N = squareRoot(v)!;
        const xs = [...t.matchAll(/\d+/g)].map((m) => Number(m[0]));
        const d = xs[1] - xs[0];
        need(xs.slice(0, 4).every((w, i) => w === xs[0] + i * d));
        return res(N, eq("N", N), eq("x", xs[0]), E(`x^2+${3 * d}x+${d * d}`));
      },
    }),
    spec({
      key: "find-the-hidden-common-part",
      format: "단답형",
      difficulty: "응용",
      title: "전개된 식에 숨은 두 문자의 공통부분",
      ability: "reasoning",
      plan: "두 문자의 이차인 세 항을 완전제곱식으로 묶어 공통부분을 만들고 인수분해한다.",
      why: "전개된 여섯 항에서 공통부분이 되는 일차식을 스스로 찾아 묶어야 한다.",
      concepts: [1],
      pre: [SQUARE, FOUR],
      prompt:
        "다항식 $@$를 인수분해하면 $(x+ay+b)(x+ay+c)$일 때, $b<c$인 정수 $b$, $c$와 상수 $a$에 대하여 $a-b+c$의 값을 구하시오.",
      args: [
        [2, -3, 1],
        [-1, 2, 5],
        [3, -4, 2],
        [-2, -5, -1],
        [-3, -2, 4],
      ],
      make(a, b, c) {
        const L = X.plus(Y.times(a));
        const F = L.plus(b).times(L.plus(c));
        const rest = X.times(b + c).plus(Y.times(a * (b + c)));
        return {
          branch: b * c > 0 ? "두 상수의 부호가 같음" : "두 상수의 부호가 다름",
          slots: [F.tex],
          answer: `$${a - b + c}$`,
          steps: [
            `이차인 세 항을 모으면 $${L.pow(2).tex}=(${L.tex})^2$이고, 일차인 두 항을 모으면 $${rest.tex}=${b + c === 1 ? "" : b + c === -1 ? "-" : b + c}(${L.tex})$이다.`,
            `$${L.tex}=A$로 놓으면 주어진 식은 $${
              A.pow(2)
                .plus(A.times(b + c))
                .plus(b * c).tex
            }=${prod(A.plus(b), A.plus(c))}$이다.`,
            `$A$에 $${L.tex}$를 다시 넣으면 $(${L.plus(b).tex})(${L.plus(c).tex})$이므로 $a=${a}$, $b=${b}$, $c=${c}$이고 $a-b+c=${a - b + c}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const g = put(f, "y", 0);
        const [b, c] = pairBy(c4(g, 1), c4(g, 0));
        const a = only(
          range(-9, 9).filter((v) =>
            same(times(E(`x+(${v})y+(${b})`), E(`x+(${v})y+(${c})`)), f),
          ),
        );
        return res(
          a - b + c,
          power(E(`x+(${a})y`), 2),
          eq("a", a),
          eq("b", b),
          eq("c", c),
        );
      },
    }),
    spec({
      key: "complete-two-squares-at-once",
      format: "서술형",
      difficulty: "응용",
      title: "상수항을 나누어 두 완전제곱식 만들기",
      ability: "reasoning",
      plan: "두 문자의 항을 따로 모으고 상수항을 두 수의 차로 나누어 완전제곱식을 두 개 만든다.",
      why: "상수항을 알맞은 두 제곱수의 차로 나누는 판단이 있어야 제곱의 차가 된다.",
      concepts: [2],
      pre: [COMPLETE, GAP],
      prompt:
        "다항식 $@$를 $x$에 대한 완전제곱식과 $y$에 대한 완전제곱식의 차로 고쳐 인수분해하고, 그 과정을 서술하시오.",
      args: [
        [3, 1],
        [2, -4],
        [-1, 3],
        [-5, 2],
        [4, -3],
      ],
      make(p, k) {
        const [L, M] = [X.plus(p), Y.plus(k)];
        const F = L.pow(2).minus(M.pow(2));
        const [u, w] = [L.plus(M), L.minus(M)];
        const c = p * p - k * k;
        return {
          branch: c > 0 ? "상수항이 양수" : "상수항이 음수",
          slots: [F.tex],
          answer: `$${prod(u, w)}$`,
          steps: [
            [
              `$x$가 든 항 $x^2${lead(2 * p)}x$가 완전제곱식의 일부가 되려면 $${p * p}$이 필요하고, $x^2${lead(2 * p)}x+${p * p}=(${L.tex})^2$이다.`,
              `일차항의 계수의 반을 제곱하였다.`,
              `$x$에 대한 이차식으로 보고 인수분해하여도 된다.`,
              `일차항의 계수를 그대로 제곱하였다.`,
            ],
            [
              `$y$가 든 항은 $-(y^2${lead(2 * k)}y)$이고, 괄호 안에 $${k * k}$을 더하면 $y^2${lead(2 * k)}y+${k * k}=(${M.tex})^2$이다.`,
              `괄호 앞의 부호를 살펴 묶었다.`,
              `$y$에 대하여 먼저 정리하여도 된다.`,
              `괄호 안의 일차항의 부호를 바꾸지 않았다.`,
            ],
            [
              `상수항은 $${c}=${p * p}-${k * k}$으로 나눌 수 있으므로 주어진 식은 $(${L.tex})^2-(${M.tex})^2$과 같다.`,
              `상수항을 두 제곱수의 차로 나누었다.`,
              `두 완전제곱식을 전개하여 상수항을 비교하여도 된다.`,
              `상수항이 맞는지 확인하지 않았다.`,
            ],
            [
              `제곱의 차를 인수분해하면 $(${L.tex}+${M.tex})\\{${L.tex}-(${M.tex})\\}=${prod(u, w)}$이다.`,
              `합과 차의 곱으로 나타내었다.`,
              `두 완전제곱식의 밑을 각각 한 문자로 놓아도 된다.`,
              `빼는 식의 괄호를 풀 때 부호를 바꾸지 않았다.`,
            ],
            `두 인수를 다시 곱하면 $${F.tex}$이 되므로 인수분해가 바르다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const [g, h] = [put(f, "y", 0), put(f, "x", 0)];
        const p = c4(g, 1) / 2;
        const k = -int(coef(h, "y", 1)) / 2;
        const [L, M] = [E(`x+(${p})`), E(`y+(${k})`)];
        need(same(f, minus(power(L, 2), power(M, 2))));
        return res(
          times(plus(L, M), minus(L, M)),
          power(L, 2),
          power(M, 2),
          n(c4(g, 0)),
          times(plus(L, M), minus(L, M)),
        );
      },
    }),
    spec({
      key: "shared-factors-of-two-quartics",
      format: "서술형",
      difficulty: "응용",
      title: "두 사차식에 함께 들어 있는 일차식",
      ability: "problem_solving",
      plan: "모양이 다른 두 사차식을 각각 알맞게 치환하여 인수분해하고 인수를 견준다.",
      why: "두 식에 서로 다른 치환을 쓰고 일차식까지 나눈 결과를 견주어야 한다.",
      concepts: [1, 4],
      pre: [GAP, CROSS],
      prompt:
        "두 다항식 $@$, $(@)^2@(@)@$에 공통으로 들어 있는, $x$의 계수가 $1$인 일차식인 인수를 모두 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 2, -4, 1, -1, -2],
        [2, 3, 3, -1, 4, -2],
        [1, 5, -5, 1, -3, -1],
        [1, 4, 1, 4, 6, -1],
        [2, 5, -3, 2, -5, 4],
      ],
      make(p, k, r, s, u, v) {
        const F = quartic(-p * p - k * k, (p * k) ** 2);
        const T = C(1, -(r + s), 0);
        const [m, w] = [r * s, u * v];
        const both = [p, -p, k, -k]
          .filter((t) => [r, s, u, v].includes(t))
          .sort((a, b) => a - b);
        const out = both.map((t) => `$${X.minus(t).tex}$`).join(", ");
        return {
          branch:
            both.length > 2
              ? "공통인 인수가 셋"
              : both.length > 1
                ? "공통인 인수가 둘"
                : "공통인 인수가 하나",
          slots: [F.tex, T.tex, lead(m + w), T.tex, sgn(m * w)],
          answer: out,
          steps: [
            [
              `첫째 식에서 $x^2=A$로 놓으면 $${
                A.pow(2)
                  .minus(A.times(p * p + k * k))
                  .plus((p * k) ** 2).tex
              }=${prod(A.minus(p * p), A.minus(k * k))}$이다.`,
              `제곱을 한 문자로 놓았다.`,
              `완전제곱식을 만들어 제곱의 차로 나누어도 된다.`,
              `곱과 합이 맞는 두 수의 부호를 잘못 정하였다.`,
            ],
            [
              `따라서 첫째 식은 $${prod(X.plus(p), X.minus(p), X.plus(k), X.minus(k))}$이다.`,
              `두 이차식 가운데 하나를 일차식으로 나누었다.`,
              `상수항의 약수를 대입하여 인수를 찾아도 된다.`,
              `이차식에서 멈추고 일차식으로 나누지 않았다.`,
            ],
            [
              `둘째 식에서 $${T.tex}=B$로 놓으면 $${
                V("B")
                  .pow(2)
                  .plus(V("B").times(m + w))
                  .plus(m * w).tex
              }=${prod(V("B").plus(m), V("B").plus(w))}$이다.`,
              `공통부분을 한 문자로 놓았다.`,
              `식을 전개한 뒤 인수를 찾아도 된다.`,
              `두 식에 같은 치환을 쓰려고 하였다.`,
            ],
            [
              `$B$에 $${T.tex}$를 다시 넣어 인수분해하면 둘째 식은 $${prod(X.minus(r), X.minus(s), X.minus(u), X.minus(v))}$이다.`,
              `두 이차식 가운데 하나를 일차식으로 나누었다.`,
              `첫째 식의 인수를 하나씩 확인하여도 된다.`,
              `일차식의 상수항의 부호를 반대로 썼다.`,
            ],
            `두 식의 인수를 견주면 공통으로 들어 있는 일차식은 ${out}이다.`,
          ],
        };
      },
      check([F, t, b, u, c]) {
        need(same(E(t), E(u)));
        const [f, g] = [E(F), E(`(${t})^2${b}(${u})${c}`)];
        const [p, r] = [rootsIn(f), rootsIn(g)];
        need(p.length === 4 && r.length === 4);
        const both = p.filter((v) => r.includes(v));
        const h = E(`B^2${b}B${c}`);
        const sq = p.filter((v) => v > 0).map((v) => v * v);
        return res(
          both.map((v) => `$x-(${v})$`).join(", "),
          product(...sq.map((v) => E(`A-${v}`))),
          product(...p.map(lineAt)),
          h,
          product(...r.map(lineAt)),
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "constant-making-a-perfect-square",
      format: "객관식",
      difficulty: "심화하",
      title: "네 일차식의 곱을 완전제곱식으로 만드는 상수",
      ability: "reasoning",
      plan: "짝지어 만든 이차식의 상수항의 차를 이용하여 완전제곱식이 될 조건을 세운다.",
      why: "짝을 정한 뒤 치환한 식에 완전제곱식의 조건을 쓰고 원래의 식으로 되돌려야 한다.",
      concepts: [3, 5],
      pre: ["m3-02-02-c8", EXPAND],
      prompt:
        "다항식 $@+k$가 $(x^2+ax+b)^2$으로 인수분해될 때, 상수 $a$, $b$, $k$에 대하여 $a+b+k$의 값은?",
      args: [
        [0, 2, 4, 6, 2],
        [-1, 1, 3, 5, 3],
        [-3, 0, 1, 4, 2],
        [-5, -3, 0, 2, 1],
        [-6, -2, 0, 4, 3],
      ],
      make(a, b, c, d, under) {
        const s = a + d;
        const [u, w] = [a * d, b * c];
        const h = (u + w) / 2;
        const k = ((u - w) / 2) ** 2;
        const T = C(1, s, 0);
        const out = s + h + k;
        return {
          branch:
            s > 0 ? "공통부분의 일차항이 양수" : "공통부분의 일차항이 음수",
          slots: [four([a, b, c, d])],
          answer: `$${out}$`,
          steps: [
            `상수항의 합이 같도록 짝지으면 $${prod(X.plus(a), X.plus(d))}=${T.plus(u).tex}$, $${prod(X.plus(b), X.plus(c))}=${T.plus(w).tex}$이다. $${T.tex}=A$로 놓으면 주어진 식은 $${prod(A.plus(u), A.plus(w))}+k=${
              A.pow(2)
                .plus(A.times(u + w))
                .plus(u * w).tex
            }+k$이다.`,
            `이 식이 $A$에 대한 완전제곱식이 되려면 상수항이 일차항의 계수의 반의 제곱이어야 하므로 $${u * w}+k=${wrap(h)}^2=${h * h}$에서 $k=${k}$이다.`,
            `이때 주어진 식은 $(A${sgn(h)})^2=(${T.plus(h).tex})^2$이다. $(x^2+ax+b)^2$의 $x^3$, $x^2$의 계수를 주어진 식의 계수와 비교하면 $a$와 $b$가 하나로 정해지므로 다른 경우는 없다. 따라서 $a=${s}$, $b=${h}$, $k=${k}$이고 $a+b+k=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [k, "더한 상수만 답했다."],
              [s + h, "더한 상수를 빠뜨리고 더했다."],
              [s + h + 4 * k, "상수항의 차의 반이 아니라 차를 제곱했다."],
              [s + u + w + k, "일차항의 계수의 반을 쓰지 않았다."],
              [out - 2 * s, "일차항의 부호를 반대로 썼다."],
              [out + 1, "완전제곱식의 상수항을 잘못 계산했다."],
            ],
            under,
          ),
        };
      },
      check([g]) {
        const f = E(g);
        const a = c4(f, 3) / 2;
        const b = (c4(f, 2) - a * a) / 2;
        const gap = minus(power(E(`x^2+(${a})x+(${b})`), 2), f);
        need(degree(gap) === 0);
        const k = int(gap);
        return res(a + b + k, eq("a", a), eq("b", b), eq("k", k));
      },
    }),
    spec({
      key: "integers-with-negative-quartic-value",
      format: "객관식",
      difficulty: "심화하",
      title: "사차식의 값이 음수가 되는 정수",
      ability: "reasoning",
      plan: "두 이차식의 곱으로 고치고 두 인수의 부호가 다른 경우를 제곱의 범위로 나타낸다.",
      why: "인수분해한 결과를 부호 조건으로 바꾸고 음의 정수까지 빠짐없이 세어야 한다.",
      concepts: [4],
      pre: [CROSS, INEQUALITY, "m2-01-05-c1"],
      prompt: "다항식 $@$의 값이 음수가 되도록 하는 정수 $x$의 개수는?",
      args: [
        [4, 30, 3],
        [2, 50, 4],
        [9, 49, 2],
        [5, 40, 3],
        [16, 60, 1],
      ],
      make(p, k, under) {
        const F = quartic(-p - k, p * k);
        const hit = span(1, 20).filter((v) => v * v > p && v * v < k);
        const out = 2 * hit.length;
        const edge = [p, k].some((v) => rootOf(v) !== undefined);
        return {
          branch: edge ? "경계에 제곱수가 있음" : "경계에 제곱수가 없음",
          slots: [F.tex],
          answer: `$${out}$`,
          steps: [
            `$x^2=A$로 놓으면 $${
              A.pow(2)
                .minus(A.times(p + k))
                .plus(p * k).tex
            }=${prod(A.minus(p), A.minus(k))}$이므로 주어진 식은 $(x^2-${p})(x^2-${k})$이다.`,
            `두 수의 곱이 음수이면 두 수의 부호가 서로 다르다. $x^2-${k}$이 $x^2-${p}$보다 작으므로 $x^2-${p}>0$이고 $x^2-${k}<0$이어야 한다. 즉 $${p}<x^2<${k}$이다.`,
            `이 범위에 있는 제곱수는 ${list(hit.map((v) => v * v))}이고, 각각에 대하여 $x$의 값은 양수와 음수로 두 개씩 있다. 따라서 정수 $x$의 개수는 $2\\times ${hit.length}=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [hit.length, "양의 정수만 세었다."],
              [k - p - 1, "제곱의 값이 될 수 있는 자연수를 모두 세었다."],
              [out + 2, "경계 바깥의 정수를 함께 세었다."],
              [out - 2, "가장 큰 정수와 가장 작은 정수를 빠뜨렸다."],
              [out + 1, "0을 함께 세었다."],
            ],
            under,
          ),
        };
      },
      check([F]) {
        const f = E(F);
        const xs = range(-60, 60).filter((v) => at(f, "x", v) < 0);
        const [p, k] = pairBy(-c4(f, 2), c4(f, 0));
        return res(
          xs.length,
          times(E(`x^2-${p}`), E(`x^2-${k}`)),
          ...xs.filter((v) => v > 0).map((v) => v * v),
        );
      },
    }),
    spec({
      key: "one-factor-gives-its-mirror",
      format: "단답형",
      difficulty: "심화하",
      title: "인수 하나로 정해지는 짝수 차수의 사차식",
      ability: "reasoning",
      plan: "부호를 바꾸어도 같은 식임을 이용하여 다른 인수를 찾고 전개한다.",
      why: "식의 모양에서 부호를 바꾼 이차식도 인수임을 이끌어 내야 한다.",
      concepts: [2, 4],
      pre: [EXPAND, GAP],
      prompt:
        "다항식 $x^4+ax^2+b$가 $@$를 인수로 가질 때, 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.",
      args: [
        [3, 5],
        [-2, 4],
        [5, -1],
        [-4, -3],
        [1, 6],
      ],
      make(p, k) {
        const [G, H] = [C(1, p, k), C(1, -p, k)];
        const a = 2 * k - p * p;
        const b = k * k;
        return {
          branch: k > 0 ? "인수의 상수항이 양수" : "인수의 상수항이 음수",
          slots: [G.tex],
          answer: `$${a + b}$`,
          steps: [
            `나머지 인수는 이차항의 계수가 $1$인 이차식이므로 $x^2+cx+d$라 하면 $x^4+ax^2+b=(${G.tex})(x^2+cx+d)$이다. 좌변에는 $x^3$의 항과 $x$의 항이 없다.`,
            `$x^3$의 계수에서 $c${sgn(p)}=0$이므로 $c=${-p}$이다. $x$의 계수에서 $${V("d").times(p).plus(V("c").times(k)).print(["d", "c"])}=0$이므로 $${V("d").times(p).tex}=${p * k}$이고 $d=${k}$이다. 따라서 다른 인수는 $x$의 계수의 부호만 바꾼 $${H.tex}$이다.`,
            `$(${G.tex})(${H.tex})=(${X.pow(2).plus(k).tex})^2-${p === 1 || p === -1 ? "x^2" : `(${X.times(Math.abs(p)).tex})^2`}=${quartic(a, b).tex}$이므로 $a=${a}$, $b=${b}$이고 $a+b=${a + b}$이다.`,
          ],
        };
      },
      check([g]) {
        // 다른 인수까지 문자로 놓고 전개하여 계수를 비교한다.
        const [p, k] = [c4(E(g), 1), c4(E(g), 0)];
        const [a, b, c, d] = ints(
          cells(minus(times(E(g), E("x^2+cx+d")), E("x^4+ax^2+b")), ["x"]),
          ["a", "b", "c", "d"],
        );
        need(c === -p && d === k);
        return res(
          a + b,
          eq("c", -p),
          eq("d", k),
          E(`x^2-(${p})x+(${k})`),
          eq("a", a),
          eq("b", b),
        );
      },
    }),
    spec({
      key: "refactor-then-pair-again",
      format: "단답형",
      difficulty: "심화하",
      title: "두 이차식을 나누었다가 다시 짝짓기",
      ability: "problem_solving",
      plan: "두 이차식을 일차식으로 나눈 뒤 상수항의 합이 같도록 다시 짝지어 치환한다.",
      why: "주어진 짝으로는 공통부분이 없으므로 일차식으로 풀어 새 짝을 만들어야 한다.",
      concepts: [3, 1],
      pre: [CROSS, SUB],
      prompt:
        "다항식 $(@)(@)@$를 인수분해하면 $(x+a)(x+b)(x^2+cx+d)$일 때, $a<b$인 정수 $a$, $b$와 상수 $c$, $d$에 대하여 $ab+c+d$의 값을 구하시오.",
      args: [
        [1, 3, 5, 7, 12],
        [1, 2, 4, 5, 0],
        [-2, 1, 3, 6, -21],
        [-5, -3, 1, 3, -8],
        [-4, -1, 1, 4, -25],
      ],
      make(a, b, c, d, m) {
        // 바깥과 안쪽이 아니라 이웃한 것끼리 묶어 낸다.
        const s = a + d;
        const [u, w] = [a * d, b * c];
        const k = u + w - m;
        const e = m * k - u * w;
        const T = C(1, s, 0);
        const [r1, r2] = pairOf(s, m)!;
        const [p, q0] = [-r2, -r1];
        const out = p * q0 + s + k;
        const G = T.plus(k);
        const [f, g] = [C(1, a + b, a * b), C(1, c + d, c * d)];
        return {
          branch:
            s > 0
              ? "새 공통부분의 일차항이 양수"
              : s < 0
                ? "새 공통부분의 일차항이 음수"
                : "새 공통부분에 일차항이 없음",
          slots: [f.tex, g.tex, sgn(e)],
          answer: `$${out}$`,
          steps: [
            `두 이차식에는 공통부분이 없으므로 먼저 일차식으로 나누면 $${f.tex}=${prod(X.plus(a), X.plus(b))}$, $${g.tex}=${prod(X.plus(c), X.plus(d))}$이다.`,
            `상수항의 합이 $${s}$로 같도록 다시 짝지으면 $${prod(X.plus(a), X.plus(d))}=${T.plus(u).tex}$, $${prod(X.plus(b), X.plus(c))}=${T.plus(w).tex}$이다. $${T.tex}=A$로 놓으면 주어진 식은 $${prod(A.plus(u), A.plus(w))}${sgn(e)}=${
              A.pow(2)
                .plus(A.times(u + w))
                .plus(m * k).tex
            }=${prod(A.plus(m), A.plus(k))}$이다.`,
            `$${T.plus(m).tex}=${prod(X.plus(p), X.plus(q0))}$이고 $${G.tex}$는 정수의 범위에서 더 나눌 수 없으므로 주어진 식은 $${prod(X.plus(p), X.plus(q0), G)}$이다. 따라서 $a=${p}$, $b=${q0}$, $c=${s}$, $d=${k}$이고 $ab+c+d=${out}$이다.`,
          ],
        };
      },
      check([f, g, e]) {
        const h = plus(times(E(f), E(g)), n(int(E(`0${e}`))));
        const rs = rootsIn(h);
        need(rs.length === 2);
        const [a, b] = [-rs[1], -rs[0]];
        const [m, left] = divide(h, product(...rs.map(lineAt)));
        need(isNil(left));
        const [c, d] = [c4(m, 1), c4(m, 0)];
        return res(
          a * b + c + d,
          eq("a", a),
          eq("b", b),
          eq("c", c),
          eq("d", d),
          m,
        );
      },
    }),
    spec({
      key: "integers-for-a-given-square",
      format: "서술형",
      difficulty: "심화하",
      title: "간격이 같은 네 정수의 곱과 제곱수",
      ability: "reasoning",
      plan: "모든 정수에서 제곱수임을 보인 뒤 제곱근의 두 부호로 나누어 정수를 모두 찾는다.",
      why: "완전제곱식으로 증명한 다음 음의 제곱근까지 살펴야 정수를 모두 찾을 수 있다.",
      concepts: [3, 5],
      pre: [ROOT, QUADRATIC, COMPLETE],
      prompt:
        "모든 정수 $n$에 대하여 $@$의 값이 어떤 정수의 제곱임을 설명하고, 그 값이 $@$이 되는 정수 $n$을 모두 구하시오.",
      args: [
        [1, 11],
        [1, 1],
        [2, 4],
        [2, 20],
        [2, 5],
      ],
      make(d, K) {
        const N = V("n");
        const s = 3 * d;
        const T = N.pow(2).plus(N.times(s));
        const M = T.plus(d * d);
        const f = (v: number) => pairOf(s, d * d - v);
        const say = (v: number) => {
          const rs = f(v);
          const g = M.minus(v);
          return rs
            ? `$${M.tex}=${v}$이면 $${g.tex}=0$, 즉 $${rs[0] === rs[1] ? `(${N.minus(rs[0]).tex})^2` : prod(N.minus(rs[0]), N.minus(rs[1]))}=0$이므로 $n=${rs[0]}$${rs[0] === rs[1] ? "" : ` 또는 $n=${rs[1]}$`}이다.`
            : `$${M.tex}=${v}$이면 $${g.tex}=0$이고, 이를 만족시키는 정수 $n$은 없다.`;
        };
        const all = [...new Set([...(f(K) ?? []), ...(f(-K) ?? [])])].sort(
          (a, b) => a - b,
        );
        const four4 = prod(N, N.plus(d), N.plus(2 * d), N.plus(3 * d));
        return {
          branch: f(-K)
            ? "음의 제곱근에서도 정수를 얻음"
            : "양의 제곱근에서만 정수를 얻음",
          slots: [`${four4}+${d ** 4}`, K * K],
          answer: list(all),
          steps: [
            [
              `바깥의 두 인수와 안쪽의 두 인수를 각각 곱하면 $${prod(N, N.plus(3 * d))}=${T.tex}$, $${prod(N.plus(d), N.plus(2 * d))}=${T.plus(2 * d * d).tex}$이다.`,
              `공통부분이 생기도록 두 개씩 짝지었다.`,
              `가운데 값을 문자로 놓고 전개하여도 된다.`,
              `앞의 두 인수와 뒤의 두 인수를 곱하여 공통부분을 만들지 못하였다.`,
            ],
            [
              `$${T.tex}=A$로 놓으면 주어진 식은 $A(A+${2 * d * d})+${d ** 4}=(A+${d * d})^2=(${M.tex})^2$이다. $n$이 정수이면 $${M.tex}$도 정수이므로 주어진 식의 값은 정수의 제곱이다.`,
              `치환한 식을 완전제곱식으로 고쳤다.`,
              `완전제곱식을 전개하여 주어진 식과 같음을 보여도 된다.`,
              `몇 개의 정수를 넣어 확인하고 항상 성립한다고 보았다.`,
            ],
            `이 값이 $${K * K}$이면 $(${M.tex})^2=${K}^2$이므로 $${M.tex}$는 $${K}$ 또는 $${-K}$이다.`,
            [
              say(K),
              `제곱근 가운데 양수인 경우를 이차방정식으로 나타내었다.`,
              `완전제곱식을 이용하여 이차방정식을 풀어도 된다.`,
              `상수항을 옮길 때 부호를 잘못 썼다.`,
            ],
            [
              `${say(-K)} 따라서 구하는 정수 $n$은 ${list(all)}이다.`,
              `제곱근 가운데 음수인 경우를 살폈다.`,
              `두 경우를 제곱의 차로 묶어 한꺼번에 풀어도 된다.`,
              `음의 제곱근을 빠뜨렸다.`,
            ],
          ],
        };
      },
      check([g, k]) {
        const f = put(E(g), "n", E("x"));
        const s = c4(f, 3) / 2;
        const h = (c4(f, 2) - s * s) / 2;
        const m = E(`x^2+(${s})x+(${h})`);
        need(same(power(m, 2), f));
        const v = int(k);
        const xs = range(-60, 60).filter((t) => at(f, "x", t) === v);
        const K = squareRoot(v)!;
        const inN = (e: Sum) => put(e, "x", E("n"));
        return res(
          xs.map((t) => `$${t}$`).join(", "),
          inN(minus(m, n(h))),
          inN(m),
          inN(minus(m, n(K))),
          [inN(plus(m, n(K))), ...xs],
        );
      },
    }),
    spec({
      key: "triangle-from-fourth-powers",
      format: "서술형",
      difficulty: "심화하",
      title: "네제곱의 관계식이 정하는 삼각형",
      ability: "problem_solving",
      plan: "관계식을 인수분해하여 삼각형의 모양을 가리고 주어진 길이로 넓이를 구한다.",
      why: "인수분해한 두 경우를 도형의 모양으로 해석하고 조건에 맞는 경우를 골라야 한다.",
      concepts: [2, 4],
      pre: ["m2-08-01-c5", ZERO, "m3-02-01-c3"],
      prompt:
        "세 변의 길이가 $a$, $b$, $c$인 삼각형에서 $a^4-b^4=c^2(a^2-b^2)$이 성립한다. 이 삼각형이 어떤 삼각형인지 모두 말하고, $a\\ne b$, $a+b=@$, $c=@$일 때 삼각형의 넓이를 구하시오. 그 과정도 서술하시오.",
      args: [
        [3, 4, 5],
        [5, 12, 13],
        [6, 8, 10],
        [8, 15, 17],
        [7, 24, 25],
      ],
      make(a, b, c) {
        const S = a + b;
        const area = (a * b) / 2;
        return {
          branch: c % 2 ? "빗변의 길이가 홀수" : "빗변의 길이가 짝수",
          slots: [S, c],
          answer: `$a=b$인 이등변삼각형 또는 빗변의 길이가 $c$인 직각삼각형, 넓이 $${area}$`,
          steps: [
            [
              `$a^4-b^4=(a^2+b^2)(a^2-b^2)$이므로 우변을 좌변으로 옮겨 묶으면 $(a^2-b^2)(a^2+b^2-c^2)=0$이다.`,
              `네제곱의 차를 제곱의 차로 보고 인수분해하였다.`,
              `$a^2$과 $b^2$을 각각 한 문자로 놓고 인수분해하여도 된다.`,
              `양변을 $a^2-b^2$으로 나누어 한 경우를 잃었다.`,
            ],
            [
              `$a^2-b^2=0$이면 $a$, $b$가 양수이므로 $a=b$인 이등변삼각형이다. $a^2+b^2-c^2=0$이면 $a^2+b^2=c^2$이므로 빗변의 길이가 $c$인 직각삼각형이다.`,
              `두 경우 가운데 하나를 바르게 해석하였다.`,
              `$a^2-b^2$을 다시 인수분해하여 $a+b$가 $0$이 아님을 밝혀도 된다.`,
              `두 경우를 함께 만족해야 한다고 보았다.`,
            ],
            [
              `$a\\ne b$이면 직각삼각형이므로 $a^2+b^2=${c}^2=${c * c}$이다. $(a+b)^2=a^2+b^2+2ab$에서 $${S * S}=${c * c}+2ab$이므로 $ab=${a * b}$이다.`,
              `직각삼각형인 경우를 골라 관계식을 썼다.`,
              `한 변을 문자로 놓고 이차방정식을 풀어도 된다.`,
              `$(a+b)^2$을 $a^2+b^2$과 같다고 보았다.`,
            ],
            [
              `직각을 낀 두 변의 길이가 $a$, $b$이므로 넓이는 $\\dfrac{1}{2}ab=\\dfrac{1}{2}\\times ${a * b}=${area}$이다.`,
              `넓이를 두 변의 곱으로 나타내었다.`,
              `두 변의 길이 $${a}$, $${b}$를 직접 구하여 계산하여도 된다.`,
              `넓이를 구할 때 곱을 반으로 나누지 않았다.`,
            ],
            `실제로 두 변의 길이는 $${a}$, $${b}$로 서로 다르고 $${a}+${b}>${c}$이므로 이러한 삼각형이 있다.`,
          ],
        };
      },
      check([s, k]) {
        const [S, c] = [int(s), int(k)];
        const hits = range(1, S - 1)
          .map((a) => [a, S - a])
          .filter(
            ([a, b]) =>
              a < b && a ** 4 - b ** 4 === c * c * (a * a - b * b) && S > c,
          );
        const [a, b] = only(hits);
        return res(
          `$a=b$인 이등변삼각형 또는 빗변의 길이가 $c$인 직각삼각형, 넓이 $${(a * b) / 2}$`,
          times(E("a^2-b^2"), E("a^2+b^2-c^2")),
          E("a^2+b^2-c^2"),
          [eq("a^2+b^2", c * c), eq("ab", a * b)],
          (a * b) / 2,
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "count-of-splitting-coefficients",
      format: "객관식",
      difficulty: "심화중",
      title: "두 이차식의 곱이 되게 하는 계수의 개수",
      ability: "reasoning",
      plan: "일차항이 없는 두 이차식의 곱과 일차항의 부호가 반대인 곱으로 나누어 계수를 모두 구한다.",
      why: "두 가지 인수분해의 꼴을 모두 떠올리고 겹치는 값을 한 번만 세어야 한다.",
      concepts: [2, 4],
      pre: [DIVISORS, GAP, EXPAND],
      prompt:
        "다항식 $x^4+kx^2+@$가 계수가 정수인 두 이차식의 곱으로 인수분해되도록 하는 자연수 $k$의 개수는?",
      args: [
        [4, 2],
        [6, 3],
        [3, 1],
        [5, 2],
        [9, 4],
      ],
      make(m, under) {
        const c = m * m;
        const us = span(1, m).filter((v) => c % v === 0);
        const first = us.map((v) => v + c / v);
        const as = span(1, 20).filter((v) => 2 * m - v * v > 0);
        const second = as.map((v) => 2 * m - v * v);
        const all = [...new Set([...first, ...second])];
        const out = all.length;
        return {
          branch:
            rootOf(m) === undefined
              ? "상수항이 네제곱수가 아님"
              : "상수항이 네제곱수",
          slots: [c],
          answer: `$${out}$`,
          steps: [
            `두 이차식을 $x^2+ax+b$, $x^2+cx+d$라 하면 $x^3$의 계수가 $0$이므로 $c=-a$이고, $x$의 계수가 $0$이므로 $a(d-b)=0$이다. 따라서 $a=0$이거나 $b=d$이다. 이차항의 계수가 모두 $-1$인 경우는 두 식의 부호를 함께 바꾸면 되므로 따로 볼 필요가 없다.`,
            `$a=0$이면 $bd=${c}$, $k=b+d$이다. $k$가 자연수이므로 $b$, $d$는 모두 양수이고, $k$의 값은 ${list(first)}이다.`,
            `$a$가 $0$이 아니면 $b=d$이고 $b^2=${c}$, $k=2b-a^2$이다. $k$가 자연수이려면 $b=${m}$이어야 하고 $a^2<${2 * m}$이므로, $k=${2 * m}-a^2$의 값은 ${list(second)}이다.`,
            `두 경우에서 겹치는 값은 없으므로 자연수 $k$의 개수는 $${first.length}+${second.length}=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [first.length, "일차항이 없는 두 이차식의 곱만 생각했다."],
              [second.length, "제곱의 차로 나누는 경우만 생각했다."],
              [out - 1, "두 상수항이 같은 경우를 빠뜨렸다."],
              [out + 1, "자연수가 되지 않는 값을 함께 세었다."],
              [out + 2, "같은 값을 두 번 세었다."],
            ],
            under,
          ),
        };
      },
      check([s]) {
        const c = int(s);
        const ks = range(1, 2 * c + 5).filter(
          (k) => quadPairs(E(`x^4+${k}x^2+${c}`)).length > 0,
        );
        return res(ks.length, ...ks);
      },
    }),
    spec({
      key: "pair-by-equal-products",
      format: "객관식",
      difficulty: "심화중",
      title: "상수항의 곱이 같도록 짝짓는 네 일차식",
      ability: "problem_solving",
      plan: "상수항의 곱이 같은 두 개씩 짝지어 공통부분을 만들고 이차항까지 함께 인수분해한다.",
      why: "합이 아니라 곱을 같게 하는 짝을 찾아야 이차항이 섞인 식을 정리할 수 있다.",
      concepts: [3, 1],
      pre: ["m3-02-01-c6", "m3-02-02-c9", SUB],
      prompt:
        "다항식 $@@$를 인수분해하면 $(x^2+ax+c)(x^2+bx+c)$일 때, $a<b$인 정수 $a$, $b$와 상수 $c$에 대하여 $ab-c$의 값은?",
      args: [
        [1, 2, 3, 6, 4, 2],
        [1, 2, 4, 8, 7, 1],
        [-1, 2, -3, 6, 1, 3],
        [1, 3, 4, 12, 9, 2],
        [2, 3, 4, 6, 5, 3],
      ],
      make(a, b, c, d, p, under) {
        // ad=bc
        const m = a * d;
        const [s, t] = [a + d, b + c];
        const q0 = s + t - p;
        const k = p * q0 - s * t;
        const Q = X.pow(2).plus(m);
        const Ax = (v: number) => A.plus(X.times(v)).print(["A", "x"]);
        const kx = `${k > 0 ? "+" : ""}${X.pow(2).times(k).tex}`;
        const mid = A.pow(2)
          .plus(A.times(X).times(s + t))
          .plus(X.pow(2).times(p * q0))
          .print(["A", "x"])
          .replace("xA", "Ax");
        const [lo, hi] = [Math.min(p, q0), Math.max(p, q0)];
        const out = p * q0 - m;
        return {
          branch:
            m > 0 ? "공통부분의 상수항이 양수" : "공통부분의 상수항이 음수",
          slots: [four([a, b, c, d]), kx],
          answer: `$${out}$`,
          steps: [
            `상수항의 합이 같은 짝은 없지만 $${wrap(a)}\\times ${wrap(d)}=${wrap(b)}\\times ${wrap(c)}=${m}$이므로 곱이 같도록 짝지으면 $${prod(X.plus(a), X.plus(d))}=${C(1, s, m).tex}$, $${prod(X.plus(b), X.plus(c))}=${C(1, t, m).tex}$이다.`,
            `$${Q.tex}=A$로 놓으면 주어진 식은 $(${Ax(s)})(${Ax(t)})${kx}=${mid}$이고, 더하여 $${s + t}$, 곱하여 $${p * q0}$이 되는 두 수가 $${lo}$, $${hi}$이므로 $(${Ax(lo)})(${Ax(hi)})$로 인수분해된다.`,
            `$A$에 $${Q.tex}$를 다시 넣으면 $(${C(1, lo, m).tex})(${C(1, hi, m).tex})$이다. 따라서 $a=${lo}$, $b=${hi}$, $c=${m}$이고 $ab-c=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [p * q0 + m, "공통부분의 상수항의 부호를 반대로 썼다."],
              [s * t - m, "이차항을 더하기 전의 식에서 구했다."],
              [p * q0, "공통부분의 상수항을 빼지 않았다."],
              [p + q0 - m, "두 수의 곱이 아니라 합을 썼다."],
              [out + 1, "합과 곱이 맞는 두 수를 잘못 찾았다."],
            ],
            under,
          ),
        };
      },
      check([g, k]) {
        const f = E(`${g}${k}`);
        const hits = range(-40, 40).flatMap((a) => {
          const b = c4(f, 3) - a;
          if (a >= b) return [];
          const c = (c4(f, 2) - a * b) / 2;
          return Number.isInteger(c) &&
            Math.abs(c) < 100 &&
            same(times(E(`x^2+(${a})x+(${c})`), E(`x^2+(${b})x+(${c})`)), f)
            ? [[a, b, c]]
            : [];
        });
        const [a, b, c] = only(hits);
        return res(a * b - c, eq("a", a), eq("b", b), eq("c", c), n(a * b));
      },
    }),
    spec({
      key: "two-ways-to-complete-the-square",
      format: "단답형",
      difficulty: "심화중",
      title: "제곱의 차로 고치는 두 가지 방법",
      ability: "reasoning",
      plan: "상수항의 두 제곱근으로 완전제곱식을 따로 만들고 두 결과의 관계를 이용한다.",
      why: "같은 식을 두 방법으로 고쳐야 하고 어느 쪽도 답을 하나씩만 주므로 함께 살펴야 한다.",
      concepts: [2, 4],
      pre: [GAP, COMPLETE, ROOT],
      prompt:
        "다항식 $@$가 $(x^2+ax+c)(x^2-ax+c)$와 $(x^2+bx-c)(x^2-bx-c)$의 두 가지로 인수분해될 때, 자연수 $a$, $b$, $c$에 대하여 $ab+c$의 값을 구하시오.",
      args: [
        [3, 1],
        [5, 1],
        [7, 5],
        [4, 2],
        [7, 3],
      ],
      make(a, b) {
        const c = (a * a - b * b) / 4;
        const B = -(a * a - 2 * c);
        const F = quartic(B, c * c);
        const x2 = (v: number) => X.pow(2).times(v).tex;
        const sq = (v: number) => (v === 1 ? "x^2" : `(${v}x)^2`);
        const u = (a + b) / 2;
        const w = (a - b) / 2;
        return {
          branch:
            b === 1
              ? "한 방법에서 빼는 항의 계수가 1"
              : "두 방법에서 빼는 항의 계수가 모두 1보다 큼",
          slots: [F.tex],
          answer: `$${a * b + c}$`,
          steps: [
            `상수항이 $${c * c}=${c}^2=(-${c})^2$이고 $c$는 자연수이므로 $c=${c}$이다. 완전제곱식은 $(x^2+${c})^2$과 $(x^2-${c})^2$의 두 가지로 만들 수 있다.`,
            `$(x^2+${c})^2=x^4+${x2(2 * c)}+${c * c}$에서 $${x2(a * a)}$을 빼면 주어진 식이 되므로 $(x^2+${c})^2-${sq(a)}=(${C(1, a, c).tex})(${C(1, -a, c).tex})$이고 $a=${a}$이다.`,
            `$(x^2-${c})^2=x^4-${x2(2 * c)}+${c * c}$에서 $${x2(b * b)}$을 빼면 주어진 식이 되므로 $(x^2-${c})^2-${sq(b)}=(${C(1, b, -c).tex})(${C(1, -b, -c).tex})$이고 $b=${b}$이다.`,
            `두 결과를 일차식까지 나누면 모두 $${prod(X.plus(u), X.minus(u), X.plus(w), X.minus(w))}$로 같으므로 서로 어긋나지 않는다. 따라서 $ab+c=${a}\\times ${b}+${c}=${a * b + c}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const c = squareRoot(c4(f, 0))!;
        const pick = (k: number) =>
          only(
            range(1, 40).filter((v) =>
              same(times(E(`x^2+${v}x+(${k})`), E(`x^2-${v}x+(${k})`)), f),
            ),
          );
        const [a, b] = [pick(c), pick(-c)];
        return res(
          a * b + c,
          eq("a", a),
          eq("b", b),
          eq("c", c),
          product(...rootsIn(f).map(lineAt)),
        );
      },
    }),
    spec({
      key: "polynomial-put-into-itself",
      format: "단답형",
      difficulty: "심화중",
      title: "자신을 대입한 식에서 문자를 뺀 식의 인수분해",
      ability: "problem_solving",
      plan: "같은 모양의 두 식을 빼어 제곱의 차와 일차식의 차를 만들고 공통인수로 묶는다.",
      why: "치환만으로는 문자가 남으므로 같은 식을 더하고 빼어 공통인수를 만들어야 한다.",
      concepts: [1, 2],
      pre: ["m3-02-02-c3", GAP, "m2-01-08-c6"],
      prompt:
        "다항식 $(@)^2@(@)@-x$를 인수분해하면 $(x^2+ax+b)(x^2+cx+d)$일 때, $a<c$인 정수 $a$, $b$, $c$, $d$에 대하여 $ad-bc$의 값을 구하시오.",
      args: [
        [3, 5],
        [-2, 3],
        [2, 4],
        [-3, 6],
        [4, 7],
      ],
      make(p, k) {
        const T = C(1, p, k);
        const [f, g] = [C(1, p - 1, k), C(1, p + 1, p + k + 1)];
        const out = (p - 1) * (p + k + 1) - k * (p + 1);
        const AA = A.pow(2).plus(A.times(p)).plus(k).tex;
        return {
          branch: p > 0 ? "일차항의 계수가 양수" : "일차항의 계수가 음수",
          slots: [T.tex, lead(p), T.tex, sgn(k)],
          answer: `$${out}$`,
          steps: [
            `$${T.tex}=A$로 놓으면 주어진 식은 $${AA}-x$이다. 한편 $x^2${lead(p)}x${sgn(k)}-A=0$이므로 이 식을 빼어도 값이 달라지지 않는다.`,
            `$(${AA}-x)-(x^2${lead(p)}x${sgn(k)}-A)=(A^2-x^2)${lead(p)}(A-x)+(A-x)$이고, $A-x$로 묶으면 $(A-x)(A+x${sgn(p + 1)})$이다.`,
            `$A$에 $${T.tex}$를 다시 넣으면 $A-x=${f.tex}$, $A+x${sgn(p + 1)}=${g.tex}$이다.`,
            `따라서 $a=${p - 1}$, $b=${k}$, $c=${p + 1}$, $d=${p + k + 1}$이고 $ad-bc=${wrap(p - 1)}\\times ${wrap(p + k + 1)}-${wrap(k)}\\times ${wrap(p + 1)}=${out}$이다.`,
          ],
        };
      },
      check([t, b, u, k]) {
        need(same(E(t), E(u)));
        const f = E(`(${t})^2${b}(${u})${k}-x`);
        const [g, h] = only(quadPairs(f)).sort((v, w) => c4(v, 1) - c4(w, 1));
        const [p, q0, r, s] = [c4(g, 1), c4(g, 0), c4(h, 1), c4(h, 0)];
        return res(
          p * s - q0 * r,
          g,
          h,
          eq("a", p),
          eq("b", q0),
          eq("c", r),
          eq("d", s),
        );
      },
    }),
    spec({
      key: "constants-with-a-shared-linear-factor",
      format: "서술형",
      difficulty: "심화중",
      title: "사차식과 이차식이 공통인 인수를 갖는 조건",
      ability: "reasoning",
      plan: "사차식을 네 일차식으로 나누고 각 일차식이 이차식의 인수가 되는 조건을 모두 구한다.",
      why: "네 경우를 빠짐없이 살피고 서로 다른 경우가 같은 상수를 주는지 가려야 한다.",
      concepts: [4],
      pre: [GAP, "m3-03-01-c1", "m3-02-02-c1"],
      prompt:
        "두 다항식 $@$, $@+k$가 일차식인 공통인수를 갖도록 하는 상수 $k$의 값을 모두 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 2, 1],
        [1, 3, -1],
        [2, 3, -5],
        [1, 4, 3],
        [2, 5, 2],
      ],
      make(p, k, s) {
        const F = quartic(-p * p - k * k, (p * k) ** 2);
        const G = C(1, s, 0);
        const rs = [p, -p, k, -k];
        const ks = rs.map((r) => -(r * r + s * r));
        const all = [...new Set(ks)].sort((a, b) => a - b);
        const twin = all.length < 4;
        const same2 = rs.filter(
          (r, i) => ks.indexOf(ks[i]) !== i || ks.lastIndexOf(ks[i]) !== i,
        );
        return {
          branch: twin ? "두 경우의 상수가 겹침" : "네 경우의 상수가 모두 다름",
          slots: [F.tex, G.tex],
          answer: list(all),
          steps: [
            [
              `$x^2=A$로 놓으면 $${
                A.pow(2)
                  .minus(A.times(p * p + k * k))
                  .plus((p * k) ** 2).tex
              }=${prod(A.minus(p * p), A.minus(k * k))}$이므로 첫째 다항식은 $${prod(X.plus(p), X.minus(p), X.plus(k), X.minus(k))}$이다.`,
              `첫째 다항식을 두 이차식의 곱으로 나누었다.`,
              `상수항의 약수를 대입하여 인수를 찾아도 된다.`,
              `일차식까지 나누지 않고 이차식에서 멈추었다.`,
            ],
            [
              `공통인수가 되는 일차식은 이 네 일차식의 상수배뿐이다. $x-r$이 $${G.tex}+k$의 인수이면 $x=r$을 대입한 값이 $0$이므로 $k=-(r^2${lead(s)}r)$이다.`,
              `공통인수의 후보가 네 개임을 알았다.`,
              `이차식을 $(x-r)(x-t)$로 놓고 계수를 비교하여도 된다.`,
              `두 다항식의 값이 같아지는 조건을 세웠다.`,
            ],
            [
              `$r=${rs[0]}$이면 $k=${ks[0]}$, $r=${rs[1]}$이면 $k=${ks[1]}$이다.`,
              `두 값 가운데 하나를 바르게 대입하였다.`,
              `각 일차식으로 직접 나누어 나머지를 구하여도 된다.`,
              `음수를 대입할 때 부호를 잘못 계산하였다.`,
            ],
            [
              `$r=${rs[2]}$이면 $k=${ks[2]}$, $r=${rs[3]}$이면 $k=${ks[3]}$이다.`,
              `두 값 가운데 하나를 바르게 대입하였다.`,
              `각 일차식으로 직접 나누어 나머지를 구하여도 된다.`,
              `네 후보 가운데 일부를 빠뜨렸다.`,
            ],
            twin
              ? `이 가운데 $r$의 값이 ${list(same2)}일 때는 $k$의 값이 같고, 이때 $${G.tex}+k$는 두 일차식을 모두 인수로 갖는다. 따라서 $k$의 값은 ${list(all)}이다.`
              : `네 값은 모두 다르므로 $k$의 값은 ${list(all)}이다.`,
          ],
        };
      },
      check([F, g]) {
        const f = E(F);
        const rs = rootsIn(f);
        need(rs.length === 4 && degree(f) === 4);
        const val0 = (r: number) => -at(E(g), "x", r);
        const ks = range(-200, 200).filter((k) =>
          rs.some((r) => at(E(g), "x", r) + k === 0),
        );
        const [q1, q2] = rs.filter((r) => r > 0);
        return res(
          ks.map((k) => `$${k}$`).join(", "),
          product(...rs.map(lineAt)),
          E(`-(r^2+(${c4(E(g), 1)})r)`),
          [val0(q1), val0(-q1)],
          [val0(q2), val0(-q2)],
        );
      },
    }),
    spec({
      key: "real-numbers-behind-a-substitution",
      format: "서술형",
      difficulty: "심화중",
      title: "치환한 값이 실수 조건을 만족하는지 가리기",
      ability: "reasoning",
      plan: "제곱의 합을 한 문자로 놓아 값을 구하고 실수가 되는 조건으로 맞지 않는 값을 버린다.",
      why: "인수분해로 얻은 두 값이 실제 실수에서 나올 수 있는지 따로 확인해야 한다.",
      concepts: [1],
      pre: [ZERO, "m3-02-01-c9", ROOT],
      prompt:
        "두 실수 $x$, $y$가 $(x^2+y^2)^2@(x^2+y^2)@=0$, $xy=@$를 만족시킬 때, $x+y$의 값을 모두 구하고, 그 과정을 서술하시오.",
      args: [
        [5, 3, 2],
        [10, -4, 3],
        [13, 11, 6],
        [20, -1, -8],
        [10, 5, -3],
      ],
      make(m, k, w) {
        const S = rootOf(m + 2 * w)!;
        const gap = m - 2 * w;
        const low = 2 * Math.abs(w);
        const sg = w > 0 ? "-" : "+";
        const [B, D] = [-(m + k), m * k];
        const At = A.pow(2).plus(A.times(B)).plus(D).tex;
        return {
          branch:
            k < 0
              ? "음수인 값을 버림"
              : "양수이지만 실수가 되지 않는 값을 버림",
          slots: [lead(B), sgn(D), w],
          answer: `$${-S}$, $${S}$`,
          steps: [
            [
              `$x^2+y^2=A$로 놓으면 $${At}=0$, 즉 $${prod(A.minus(m), A.minus(k))}=0$이므로 $A=${m}$ 또는 $A=${k}$이다.`,
              `공통부분을 한 문자로 놓고 인수분해하였다.`,
              `완전제곱식을 만들어 $A$의 값을 구하여도 된다.`,
              `두 인수에서 얻는 값의 부호를 반대로 썼다.`,
            ],
            [
              `$x$, $y$가 실수이므로 $(x${sg}y)^2\\geq 0$이고, 이 식을 정리하면 $x^2+y^2\\geq ${low}$이다.`,
              `실수의 제곱이 $0$ 이상임을 이용하였다.`,
              `$x+y$와 $x-y$의 제곱을 모두 구하여 부호를 살펴도 된다.`,
              `제곱의 합이 양수라는 조건만 확인하였다.`,
            ],
            [
              `$${k}<${low}$이므로 $A=${k}$는 알맞지 않고, $${m}\\geq ${low}$이므로 $x^2+y^2=${m}$이다.`,
              `알맞지 않은 값을 가려내었다.`,
              `$A=${k}$일 때 $(x${sg}y)^2$의 값이 음수가 됨을 보여도 된다.`,
              `두 값을 모두 알맞다고 보았다.`,
            ],
            [
              `$(x+y)^2=x^2+y^2+2xy=${m}+2\\times ${wrap(w)}=${S * S}$이므로 $x+y$의 값은 $${S}$ 또는 $${-S}$이다.`,
              `합의 제곱을 구하였다.`,
              `두 수를 직접 구하여 더하여도 된다.`,
              `음수인 제곱근을 빠뜨렸다.`,
            ],
            `$(x-y)^2=${m}-2\\times ${wrap(w)}=${gap}$도 $0$ 이상이므로 두 값을 갖는 실수 $x$, $y$가 실제로 있다. 따라서 구하는 값은 $${-S}$, $${S}$이다.`,
          ],
        };
      },
      check([b, c, w]) {
        const g = E(`y^2${b}y${c}`);
        const ts = pairBy(-int(coef(g, "y", 1)), int(coef(g, "y", 0)));
        const v = int(w);
        const ok = ts.filter((t) => t + 2 * v >= 0 && t - 2 * v >= 0);
        const t = only(ok);
        const bad = ts[0] + ts[1] - t;
        const s = squareRoot(t + 2 * v)!;
        need(s > 0);
        return res(
          `$${-s}$, $${s}$`,
          [eq("A", t), eq("A", bad)],
          n(2 * Math.abs(v)),
          eq("x^2+y^2", t),
          [n(s * s), s, -s],
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "integer-points-on-a-fourth-power-curve",
      format: "객관식",
      difficulty: "심화상",
      title: "네제곱의 관계식을 만족하는 정수의 순서쌍",
      ability: "problem_solving",
      plan: "두 이차식의 곱으로 고쳐 자연수의 곱으로 나누고, 합과 곱에서 정수를 모두 찾는다.",
      why: "인수분해와 약수의 짝, 두 수의 부호와 순서를 모두 살펴야 순서쌍이 빠지지 않는다.",
      concepts: [2],
      pre: [DIVISORS, "m2-03-01-c5", "m3-02-01-c9"],
      prompt:
        "$x^4+x^2y^2+y^4=@$을 만족시키는 두 정수 $x$, $y$의 순서쌍 $(x, y)$의 개수는?",
      args: [
        [1, 2, 3],
        [1, 1, 1],
        [1, 3, 4],
        [2, 2, 2],
        [3, 4, 3],
      ],
      make(a, b, under) {
        const N = a ** 4 + a * a * b * b + b ** 4;
        const ds = span(1, N).filter((v) => N % v === 0 && v * v <= N);
        const rows = ds.map((lo) => {
          const hi = N / lo;
          const [s, d] = [frac(hi + lo, 2), frac(hi - lo, 2)];
          const ok =
            s.d === 1 &&
            d.d === 1 &&
            rootOf(s.n + 2 * d.n) !== undefined &&
            s.n >= 2 * d.n &&
            rootOf(s.n - 2 * d.n) !== undefined;
          return { lo, hi, s, d, ok };
        });
        const good = rows.filter((r) => r.ok);
        const out = a === b ? 4 : 8;
        if (good.length !== 1) throw Error("짝이 하나가 아닙니다.");
        const [{ lo, hi }] = good;
        const [s, m] = [a * a + b * b, a * b];
        return {
          branch: a === b ? "두 수의 절댓값이 같음" : "두 수의 절댓값이 다름",
          slots: [N],
          answer: `$${out}$`,
          steps: [
            `$x^4+x^2y^2+y^4=(x^2+y^2)^2-(xy)^2=(x^2+xy+y^2)(x^2-xy+y^2)$이다. 두 인수의 합 $2(x^2+y^2)$이 양수이고 곱도 양수이므로 두 인수는 모두 자연수이다.`,
            `$xy$가 양수인 경우를 먼저 살피면 큰 인수와 작은 인수의 짝은 ${rows.map((r) => `$${pt(r.hi, r.lo)}$`).join(", ")}이다. 두 인수를 더하고 빼면 $(x^2+y^2, xy)$는 차례로 ${rows.map((r) => `$\\left(${num(r.s)}, ${num(r.d)}\\right)$`).join(", ")}이다.`,
            `$x^2+y^2+2xy$와 $x^2+y^2-2xy$는 각각 두 정수의 합과 차의 제곱이므로 $0$ 이상의 제곱수여야 한다. 이를 만족시키는 것은 두 인수가 $${hi}$, $${lo}$일 때뿐이고, 이때 $x^2+y^2=${s}$, $xy=${m}$이다.`,
            `두 정수의 절댓값은 $${a}$, $${b}$이므로 $xy=${m}$인 순서쌍은 ${a === b ? `$${pt(a, a)}$, $${pt(-a, -a)}$의 두 개` : `$${pt(a, b)}$, $${pt(b, a)}$, $${pt(-a, -b)}$, $${pt(-b, -a)}$의 네 개`}이다. $xy=${-m}$인 경우도 같은 수만큼 있고, $xy=0$이면 $${N}$이 네제곱수여야 하므로 알맞지 않다. 따라서 모두 $${out}$개이다.`,
          ],
          wrong: split(
            out,
            [
              [out / 2, "두 수의 곱이 양수인 경우만 세었다."],
              [out / 4, "양의 정수만 세었다."],
              [out * 2, "같은 순서쌍을 두 번 세었다."],
              [out + 2, "제곱수가 되지 않는 짝을 함께 세었다."],
              [out - 2, "두 수를 바꾼 순서쌍을 빠뜨렸다."],
              [out + 4, "두 수의 곱이 0인 경우를 함께 세었다."],
            ],
            under,
          ),
        };
      },
      check([s]) {
        const N = int(s);
        const all = range(-12, 12).flatMap((x) =>
          range(-12, 12)
            .filter((y) => x ** 4 + x * x * y * y + y ** 4 === N)
            .map((y) => [x, y]),
        );
        need(all.length > 0 && 13 ** 4 > N);
        const [x, y] = all[0];
        return res(
          all.length,
          eq("x^2+y^2", x * x + y * y),
          eq("xy", Math.abs(x * y)),
        );
      },
    }),
    spec({
      key: "all-constants-for-a-perfect-square",
      format: "객관식",
      difficulty: "심화상",
      title: "이차항을 더하여 완전제곱식이 되는 모든 상수",
      ability: "reasoning",
      plan: "완전제곱식의 꼴을 놓고 계수를 비교하여 일차항이 없는 경우를 따로 나눈다.",
      why: "일차항이 사라지면 상수항의 부호가 하나로 정해지지 않아 새로운 상수가 더 나온다.",
      concepts: [1, 5],
      pre: ["m3-02-02-c8", EXPAND, ZERO],
      prompt:
        "다항식 $(@)(@)+kx^2$이 $x$에 대한 이차식의 제곱이 되도록 하는 모든 상수 $k$의 값의 합은?",
      args: [
        [4, -4, 3, 2],
        [6, 2, 5, 1],
        [3, -3, 2, 3],
        [5, -5, -2, 1],
        [7, -1, 3, 2],
      ],
      make(p, r, m, under) {
        const [F, G] = [C(1, p, m), C(1, r, m)];
        const s = p + r;
        const full = F.times(G);
        const c2 = 2 * m + p * r;
        const ks = s ? [((p - r) / 2) ** 2] : [2 * m - c2, -2 * m - c2];
        const out = ks.reduce((a, b) => a + b, 0);
        const head = full.minus(X.pow(2).times(c2));
        const [hi, lo] = [
          [4, 3].reduce(
            (f, e) => f.plus(head.at("x", e).times(X.pow(e))),
            P.num(0),
          ),
          [1, 0].reduce(
            (f, e) => f.plus(head.at("x", e).times(X.pow(e))),
            P.num(0),
          ),
        ];
        const mid = `(k${sgn(c2)})x^2`;
        const u = s / 2;
        return {
          branch: s ? "일차항이 남는 경우" : "일차항이 없어지는 경우",
          slots: [F.tex, G.tex],
          answer: `$${out}$`,
          steps: [
            `주어진 식을 전개하면 $${hi.tex}+${mid}${lo.tex.startsWith("-") ? "" : "+"}${lo.tex}$이다. 이 식이 이차식의 제곱이면 부호를 바꾸어 이차항의 계수를 $1$로 할 수 있으므로 $(x^2+ax+b)^2=x^4+2ax^3+(a^2+2b)x^2+2abx+b^2$으로 놓을 수 있다.`,
            s
              ? `$x^3$의 계수에서 $2a=${s}$이므로 $a=${u}$이다. $x$의 계수에서 $2ab=${s * m}$이므로 $b=${m}$으로 하나만 정해지고, 이때 $b^2=${m * m}$도 성립한다.`
              : `$x^3$의 계수에서 $2a=0$이므로 $a=0$이다. 이때 $x$의 계수는 $b$의 값에 관계없이 $0$이므로 $b$는 $b^2=${m * m}$에서만 정해지고, $b=${Math.abs(m)}$ 또는 $b=${-Math.abs(m)}$이다.`,
            s
              ? `$x^2$의 계수에서 $k${sgn(c2)}=a^2+2b=${u * u + 2 * m}$이므로 $k=${ks[0]}$이고, 이때 주어진 식은 $(${C(1, u, m).tex})^2$이다. 다른 값은 없으므로 구하는 합은 $${out}$이다.`
              : `$x^2$의 계수에서 $k${sgn(c2)}=2b$이므로 $b=${m}$이면 $k=${ks[0]}$, $b=${-m}$이면 $k=${ks[1]}$이다. 두 경우 모두 주어진 식이 이차식의 제곱이 되므로 구하는 합은 $${ks[0]}+${ks[1]}=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [
                s ? out - 4 * m : ks[0],
                s
                  ? "상수항의 부호를 반대로 놓아 구했다."
                  : "상수항의 부호가 같은 경우만 생각했다.",
              ],
              [
                s ? 2 * out - 4 * m : ks[1],
                s
                  ? "있을 수 없는 경우의 값까지 더했다."
                  : "상수항의 부호가 반대인 경우만 생각했다.",
              ],
              [4 * ks[0], "두 일차항의 계수의 차를 반으로 나누지 않았다."],
              [out + 2 * m, "이차항의 계수를 잘못 전개했다."],
              [out + 1, "계수를 비교하는 계산이 틀렸다."],
            ],
            under,
          ),
        };
      },
      check([f, g]) {
        const h = times(E(f), E(g));
        const a = c4(h, 3) / 2;
        const b0 = squareRoot(c4(h, 0))!;
        const ks = [b0, -b0]
          .filter((b) => 2 * a * b === c4(h, 1))
          .map((b) => a * a + 2 * b - c4(h, 2));
        for (const k of ks) {
          const [t] = [plus(h, E(`${k}x^2`))];
          need(
            range(-9, 9).every((v) => squareRoot(at(t, "x", v)) !== undefined),
          );
        }
        return res(
          ks.reduce((s, v) => s + v, 0),
          eq("a", a),
          ...ks.map((k) => eq("k", k)),
        );
      },
    }),
    spec({
      key: "natural-number-giving-a-prime",
      format: "단답형",
      difficulty: "심화상",
      title: "사차식의 값이 소수가 되는 자연수",
      ability: "reasoning",
      plan: "두 이차식의 곱으로 고치고 작은 인수가 1이 되는 자연수를 모두 찾아 소수인지 확인한다.",
      why: "한 인수가 1이라는 필요한 조건을 찾은 뒤 다른 인수가 소수인지까지 확인해야 한다.",
      concepts: [2],
      pre: [PRIME, QUADRATIC, GAP],
      prompt:
        "$@$의 값이 소수가 되도록 하는 자연수 $n$은 하나뿐이다. 이때의 소수를 $p$라 할 때, $n+p$의 값을 구하시오.",
      args: [
        [2, 2],
        [4, 5],
        [6, 10],
        [5, 7],
        [7, 13],
      ],
      make(a, b) {
        const N = V("n");
        const F = N.pow(4)
          .plus(N.pow(2).times(2 * b - a * a))
          .plus(b * b);
        const [u, w] = [
          N.pow(2).plus(N.times(a)).plus(b),
          N.pow(2).minus(N.times(a)).plus(b),
        ];
        const rs = [...new Set(pairOf(-a, b - 1)!)];
        const big = (v: number) => u.put("n", v).n;
        const v0 = rs.filter((v) => prime(big(v)));
        if (v0.length !== 1) throw Error("하나가 아닙니다.");
        const [v] = v0;
        const p = big(v);
        const other = rs.find((t) => t !== v);
        const g = w.minus(1);
        const least = frac(4 * b - a * a, 4);
        return {
          branch:
            rs.length > 1
              ? "작은 인수가 1인 자연수가 둘"
              : "작은 인수가 1인 자연수가 하나",
          slots: [F.tex],
          answer: `$${v + p}$`,
          steps: [
            `$(n^2+${b})^2$에서 $(${N.times(a).tex})^2$을 빼면 주어진 식이 되므로 $${F.tex}=(${u.tex})(${w.tex})$이다.`,
            `$n$이 자연수이면 $${u.tex}$는 $1$보다 크다. 또 $${w.tex}=\\left(n-${num(frac(a, 2))}\\right)^2+${num(least)}$이므로 양수이다. 따라서 두 인수의 곱이 소수이려면 작은 인수인 $${w.tex}$가 $1$이어야 한다.`,
            `$${w.tex}=1$에서 $${g.tex}=0$, 즉 $${prod(...pairOf(-a, b - 1)!.map((r) => N.minus(r)))}=0$이므로 $n=${rs[0]}$${rs.length > 1 ? ` 또는 $n=${rs[1]}$` : ""}이다.`,
            `${other === undefined ? "" : `$n=${other}$이면 $${u.tex}=${big(other)}$이고, 이 수는 소수가 아니다. `}$n=${v}$이면 $${u.tex}=${p}$이고, 이 수는 소수이다. 따라서 $n=${v}$, $p=${p}$이고 $n+p=${v + p}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = put(E(F), "n", E("x"));
        const v = only(range(1, 200).filter((t) => isPrime(at(f, "x", t))));
        const p = at(f, "x", v);
        const pairs = quadPairs(f);
        need(pairs.length === 1);
        return res(
          v + p,
          ...pairs[0].map((e) => put(e, "x", E("n"))),
          eq("n", v),
          eq("p", p),
        );
      },
    }),
    spec({
      key: "square-numbers-near-a-product",
      format: "단답형",
      difficulty: "심화상",
      title: "네 수의 곱에 더하여 제곱수가 되는 자연수",
      ability: "problem_solving",
      plan: "완전제곱식과의 차를 두 자연수의 곱으로 나타내고 홀짝이 같은 짝을 모두 살핀다.",
      why: "완전제곱식을 기준으로 두 제곱의 차를 만들고 모든 약수의 짝에서 자연수를 가려야 한다.",
      concepts: [3, 2],
      pre: [DIVISORS, GAP, QUADRATIC],
      prompt:
        "$n(n+1)(n+2)(n+3)+@$의 값이 어떤 자연수의 제곱이 되도록 하는 모든 자연수 $n$의 값의 합을 구하시오.",
      args: [[25], [49], [76], [169], [81]],
      make(k) {
        const e = k - 1;
        const rows = span(1, e)
          .filter((v) => e % v === 0 && v * v < e && (v + e / v) % 2 === 0)
          .map((lo) => {
            const hi = e / lo;
            const M = (hi - lo) / 2;
            const r = pairOf(3, 1 - M)?.[1];
            return { lo, hi, M, v: r !== undefined && r > 0 ? r : undefined };
          });
        const ns = rows
          .flatMap((r) => (r.v === undefined ? [] : [r.v]))
          .sort((a, b) => a - b);
        const out = ns.reduce((a, b) => a + b, 0);
        return {
          branch: ns.length > 1 ? "자연수가 둘 이상" : "자연수가 하나",
          slots: [k],
          answer: `$${out}$`,
          steps: [
            `$n(n+3)=n^2+3n$, $(n+1)(n+2)=n^2+3n+2$이므로 $n(n+1)(n+2)(n+3)=(n^2+3n)^2+2(n^2+3n)=(n^2+3n+1)^2-1$이다.`,
            `$M=n^2+3n+1$이라 하고 주어진 값을 자연수 $w$의 제곱이라 하면 $M^2+${e}=w^2$, 즉 $(w-M)(w+M)=${e}$이다. $w-M$과 $w+M$은 자연수이고 합 $2w$가 짝수이므로 홀짝이 같다.`,
            `이러한 $(w-M, w+M)$은 ${rows.map((r) => `$${pt(r.lo, r.hi)}$`).join(", ")}이고, $M$의 값은 차례로 ${list(rows.map((r) => r.M))}이다.`,
            `$n$이 자연수이면 $M$은 $5$ 이상이다. $n^2+3n+1$의 값이 위의 수가 되는 자연수는 ${rows
              .filter((r) => r.v !== undefined)
              .map((r) => `$M=${r.M}$일 때 $n=${r.v}$`)
              .join(
                ", ",
              )}${rows.some((r) => r.v === undefined) ? "뿐이고, 나머지 값에서는 자연수 $n$이 나오지 않는다" : "이다"}. 따라서 모든 $n$의 값의 합은 $${out}$이다.`,
          ],
        };
      },
      check([s]) {
        const k = int(s);
        const f = E(`x(x+1)(x+2)(x+3)+${k}`);
        const ns = range(1, 60).filter(
          (v) => squareRoot(at(f, "x", v)) !== undefined,
        );
        need(k - 1 < 2 * 60 * 60);
        return res(
          ns.reduce((a, b) => a + b, 0),
          k - 1,
          ...ns.map((v) => eq("M", v * v + 3 * v + 1)),
          ...ns.map((v) => eq("n", v)),
        );
      },
    }),
    spec({
      key: "prove-no-integer-splitting",
      format: "서술형",
      difficulty: "심화상",
      title: "정수 계수의 두 이차식으로 나눌 수 없음의 증명",
      ability: "reasoning",
      plan: "두 이차식의 계수를 놓고 비교하여 두 경우로 나누고 정수가 없음을 보인 뒤 가능한 계수를 찾는다.",
      why: "나눌 수 없음을 모든 경우에서 보이고, 같은 조건으로 가능한 가장 작은 계수까지 찾아야 한다.",
      concepts: [2, 4],
      pre: [DIVISORS, ZERO, EXPAND],
      prompt:
        "다항식 $@$가 계수가 정수인 두 이차식의 곱으로 인수분해되지 않음을 설명하시오. 또 $x^2$의 계수를 자연수 $k$로 바꾸어 계수가 정수인 두 이차식의 곱으로 인수분해되게 할 때, $k$의 최솟값과 그때의 인수분해를 구하시오.",
      args: [
        [6, 4],
        [5, 6],
        [3, 3],
        [4, 5],
        [6, 7],
      ],
      make(B, m) {
        const c = m * m;
        const us = span(1, m).filter((v) => c % v === 0);
        const sums = us.map((v) => v + c / v);
        const a = Math.max(...span(1, 20).filter((v) => 2 * m - v * v > 0));
        const k = 2 * m - a * a;
        const [u, w] = [C(1, a, m), C(1, -a, m)];
        return {
          branch:
            a % 2
              ? "가장 작은 계수에서 일차항이 홀수"
              : "가장 작은 계수에서 일차항이 짝수",
          slots: [quartic(B, c).tex],
          answer: `$k=${k}$, $${prod(u, w)}$`,
          steps: [
            [
              `계수가 정수인 두 이차식의 곱이 된다면 이차항의 계수를 모두 $1$로 할 수 있으므로 $(x^2+ax+b)(x^2+cx+d)$로 놓는다. $x^3$의 계수에서 $c=-a$이고, $x$의 계수에서 $a(d-b)=0$이므로 $a=0$ 또는 $b=d$이다.`,
              `두 이차식을 놓고 계수를 비교하였다.`,
              `이차식 하나를 놓고 나머지가 $0$이 되는 조건을 구하여도 된다.`,
              `일차항이 없는 두 이차식만 생각하였다.`,
            ],
            [
              `$a=0$이면 $b+d=${B}$, $bd=${c}$이다. 합과 곱이 양수이므로 $b$, $d$는 자연수이고, 곱이 $${c}$인 두 자연수의 합은 ${list(sums)}뿐이므로 $${B}$이 될 수 없다.`,
              `곱이 상수항이 되는 두 수의 합을 살폈다.`,
              `$x^2$을 한 문자로 놓은 이차식이 정수의 범위에서 나누어지지 않음을 보여도 된다.`,
              `곱이 맞는 두 수의 짝을 일부만 살폈다.`,
            ],
            [
              `$b=d$이면 $b^2=${c}$, $2b-a^2=${B}$이다. $b=${m}$이면 $a^2=${2 * m - B}$이고 이를 만족시키는 정수 $a$는 없다. $b=${-m}$이면 $a^2=${-2 * m - B}$로 음수가 되어 알맞지 않다. 따라서 주어진 식은 계수가 정수인 두 이차식의 곱으로 인수분해되지 않는다.`,
              `상수항의 두 제곱근 가운데 하나를 살폈다.`,
              `완전제곱식을 만들고 남는 항이 제곱이 아님을 보여도 된다.`,
              `상수항의 음의 제곱근을 살피지 않았다.`,
            ],
            [
              `$x^2$의 계수가 $k$이면 같은 방법으로 $k$는 ${list(sums)} 가운데 하나이거나 $k=${2 * m}-a^2$이다. $k$가 자연수이고 가장 작으려면 $a^2$이 $${2 * m}$보다 작은 가장 큰 제곱수여야 하므로 $a^2=${a * a}$이고 $k=${k}$이다.`,
              `가능한 $k$의 값을 두 경우로 나누어 나타내었다.`,
              `작은 자연수부터 차례로 넣어 확인하여도 된다.`,
              `제곱의 차로 나누는 경우를 빠뜨려 큰 값을 답하였다.`,
            ],
            `이때 $${quartic(k, c).tex}=(x^2+${m})^2-${a === 1 ? "x^2" : `(${a}x)^2`}=${prod(u, w)}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        need(quadPairs(f).length === 0);
        const c = c4(f, 0);
        const B = c4(f, 2);
        const k = range(1, 2 * c).find(
          (v) => quadPairs(E(`x^4+${v}x^2+${c}`)).length > 0,
        )!;
        const [u, w] = only(quadPairs(E(`x^4+${k}x^2+${c}`)));
        const m = squareRoot(c)!;
        const show2 = (g: Sum) => `(x^2+(${c4(g, 1)})x+(${c4(g, 0)}))`;
        return res(
          `$k=${k}$, $${show2(u)}${show2(w)}$`,
          times(E("a"), E("d-b")),
          [eq("b+d", B), eq("bd", c)],
          [eq("a^2", 2 * m - B), eq("a^2", -2 * m - B)],
          [eq("a^2", c4(u, 1) ** 2), eq("k", k)],
        );
      },
    }),
    spec({
      key: "coefficients-with-exact-number-of-negatives",
      format: "서술형",
      difficulty: "심화상",
      title: "음수가 되는 정수의 개수로 정하는 계수",
      ability: "problem_solving",
      plan: "두 이차식의 곱으로 고친 뒤 계수가 정해진 수보다 큰 경우와 작은 경우로 나누어 범위를 구한다.",
      why: "문자가 든 식을 인수분해하고 두 경우의 경계가 들어가는지까지 따져 개수를 세어야 한다.",
      concepts: [4],
      pre: [INEQUALITY, GAP, "m2-01-05-c1"],
      prompt:
        "자연수 $k$에 대하여 다항식 $x^4-(k+@)x^2+@k$의 값이 음수가 되는 정수 $x$가 꼭 $@$개일 때, 자연수 $k$의 개수를 구하고, 그 과정을 서술하시오.",
      args: [
        [4, 1],
        [5, 2],
        [3, 2],
        [6, 1],
        [4, 3],
      ],
      make(p, m) {
        const q0 = p * p;
        const [a, b] = [(p + m) ** 2, (p + m + 1) ** 2];
        const [c, d] = [(p - 1 - m) ** 2, (p - m) ** 2];
        const low = p - 1 - m >= 1;
        const cnt2 = low ? d - c : 0;
        const cnt1 = b - a;
        const out = cnt1 + cnt2;
        return {
          branch: low
            ? "두 경우에 모두 자연수가 있음"
            : "한 경우에만 자연수가 있음",
          slots: [q0, q0, 2 * m],
          answer: `$${out}$`,
          steps: [
            [
              `$x^2=A$로 놓으면 $A^2-(k+${q0})A+${q0}k=(A-k)(A-${q0})$이므로 주어진 식은 $(x^2-k)(x^2-${q0})$이다. $k=${q0}$이면 이 값은 제곱이므로 음수가 될 수 없다.`,
              `주어진 식을 두 이차식의 곱으로 나누었다.`,
              `$k$에 대하여 정리하여 공통인수로 묶어도 된다.`,
              `두 인수의 부호를 반대로 썼다.`,
            ],
            [
              `$k>${q0}$이면 값이 음수일 조건은 $${q0}<x^2<k$이다. 양의 정수 $x$는 $${p + 1}$부터 차례로 $${m}$개, 즉 $${p + m}$까지여야 하므로 $${p + m}^2<k$이고 $${p + m + 1}^2\\geq k$이다. 따라서 $${a}<k\\leq ${b}$이고 자연수 $k$는 $${cnt1}$개이다.`,
              `값이 음수일 조건을 $x^2$의 범위로 나타내었다.`,
              `$k$에 제곱수를 차례로 넣어 개수가 바뀌는 곳을 찾아도 된다.`,
              `오른쪽 경계의 수를 빠뜨렸다.`,
            ],
            [
              low
                ? `$k<${q0}$이면 값이 음수일 조건은 $k<x^2<${q0}$이다. 양의 정수 $x$는 $${p - 1}$부터 거꾸로 $${m}$개, 즉 $${p - m}$까지여야 하므로 $${p - m - 1}^2\\leq k<${p - m}^2$이다. 따라서 $${c}\\leq k<${d}$이고 자연수 $k$는 $${cnt2}$개이다.`
                : `$k<${q0}$이면 값이 음수일 조건은 $k<x^2<${q0}$이다. $k$는 $1$ 이상이므로 양의 정수 $x$는 $2$부터 $${p - 1}$까지의 수 가운데에서만 나오고, 많아야 $${p - 2}$개이다. $${m}$개가 될 수 없으므로 이 경우의 자연수 $k$는 $0$개이다.`,
              `계수가 정해진 수보다 작은 경우를 살폈다.`,
              `$k$에 작은 자연수부터 넣어 확인하여도 된다.`,
              `계수가 더 큰 경우만 생각하였다.`,
            ],
            `두 경우 모두 $x$가 알맞으면 $-x$도 알맞고 $x=0$이면 값은 $${q0}k$로 양수이므로, 음수가 되는 정수의 개수는 양의 정수의 개수의 $2$배이다.`,
            [
              `따라서 구하는 자연수 $k$의 개수는 $${cnt1}+${cnt2}=${out}$이다.`,
              `한 경우의 개수를 바르게 구하였다.`,
              `알맞은 $k$의 값을 모두 적어 세어도 된다.`,
              `두 경우의 개수를 더하지 않았다.`,
            ],
          ],
        };
      },
      check([a, b, c]) {
        const q0 = int(a);
        need(q0 === int(b));
        const want = int(c);
        const count = (k: number) =>
          range(-40, 40).filter((x) => x ** 4 - (k + q0) * x * x + q0 * k < 0)
            .length;
        const ks = range(1, 900).filter((k) => count(k) === want);
        const [hi, lo] = [ks.filter((k) => k > q0), ks.filter((k) => k < q0)];
        need(!ks.includes(q0) && hi.at(-1)! < 800);
        return res(
          ks.length,
          times(E("x^2-k"), E(`x^2-${q0}`)),
          [hi[0] - 1, hi.at(-1)!, hi.length],
          lo.length ? [lo[0], lo.at(-1)! + 1, lo.length] : lo.length,
          ks.length,
        );
      },
    }),
  ],
};
