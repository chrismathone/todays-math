/** HC10106 다항식의 나눗셈(2) — 조립제법 */
import {
  E,
  at,
  coef,
  degree,
  divide,
  divisors,
  eq,
  identity,
  int,
  minus,
  n,
  need,
  plus,
  poly,
  power,
  product,
  put,
  range,
  res,
  same,
  show,
  solve,
  times,
} from "../check";
import { P, frac, num, p, sgn, wrap } from "../mp";
import { spec, type HighLessonSpecs } from "../spec";
import { list, near, place } from "./kit";

const PRODUCT = "m1-02-04-c1";
const EXPAND = "m2-01-08-c1";
const VALUE = "m2-01-08-c3";
const PUT = "m2-01-08-c6";
const EQUATION = "m2-02-01-c3";
const SYSTEM = "m2-03-01-c5";
const DIVISORS = "m1-01-02-c5";
const COMMON = "m3-02-02-c3";
const X = P.v("x");

/** 조립제법의 아래 줄 */
const low = (cs: readonly number[], k: number) =>
  cs.reduce<number[]>((r, c, i) => [...r, i ? c + k * r[i - 1] : c], []);
/** 아래 줄과 나누는 수로 되찾은 첫 줄 */
const top = (l: readonly number[], k: number) =>
  l.map((v, i) => (i ? v - k * l[i - 1] : v));
const mid = (cs: readonly number[], l: readonly number[]) =>
  cs.slice(1).map((c, i) => l[i + 1] - c);
const C = (cs: readonly number[]) => P.coef(cs);
/** 몫의 식. 아래 줄의 마지막 수는 나머지이다. */
const Q = (l: readonly number[]) => C(l.slice(0, -1));
const last = (l: readonly number[]) => l[l.length - 1];
const L = (k: number) => X.minus(k).tex;
const add = (v: number) => (v < 0 ? `${v}` : `+${v}`);
/** 아래 줄의 수를 구하는 덧셈 */
const sums = (cs: readonly number[], l: readonly number[]) =>
  l
    .map((v, i) => (i ? `$${cs[i]}${add(v - cs[i])}=${v}$` : `$${v}$`))
    .join(", ");
const run = (cs: readonly number[], k: number | string, l: readonly number[]) =>
  `왼쪽에 $${k}$를, 첫 줄에 ${list(cs)}를 쓰고 조립제법을 하면 아래 줄의 수는 차례로 ${sums(cs, l)}이다.`;
/** 네 칸짜리 표의 틀. 자리 열두 개는 왼쪽, 첫 줄, 둘째 줄, 아래 줄의 차례이다. */
const table = (
  k: string,
  a: readonly string[],
  b: readonly string[],
  c: readonly string[],
) =>
  `$\\begin{array}{r|rrrr}${k}&${a.join("&")}\\\\ &&${b.join("&")}\\\\ \\hline &${c.join("&")}\\end{array}$`;
const at4 = ["@", "@", "@", "@"];
const at3 = ["@", "@", "@"];
const HOLE = "\\square";
/** 나누는 식과 몫의 곱에 나머지를 더한 꼴 */
const split = (k: number, l: readonly number[]) =>
  `(${L(k)})(${Q(l).tex})${sgn(last(l))}`;
/** 둘째 줄의 첫 수에서 왼쪽의 수를 찾는 문장 */
const leftOf = (l0: number, k: number) =>
  l0 === 1
    ? `둘째 줄의 첫 수는 $k$와 아래 줄의 첫 수 $1$의 곱이므로 $k=${k}$이다.`
    : `둘째 줄의 첫 수는 $k$와 아래 줄의 첫 수의 곱이므로 $${l0}k=${l0 * k}$에서 $k=${k}$이다.`;
/** 이어 쓰는 곱. 곱하는 수가 1이면 쓰지 않는다. */
const mul = (c: number, t: number) =>
  `${c < 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : `${Math.abs(c)}\\times `}${wrap(t)}`;
const over = (d: number) => (d === 1 ? "빼면" : `빼고 $${d}$로 나누면`);
const bySign = (k: number) =>
  k > 0 ? "왼쪽에 쓰는 수가 양수" : "왼쪽에 쓰는 수가 음수";
/** 나누는 일차식 `x-k`에서 k를 읽는다. */
const rootOf = (s: string, letter = "x") => {
  const f = E(s);
  need(int(coef(f, letter, 1)) === 1);
  return -at(f, letter, 0);
};
const half = (b: number, a: number) => num(frac(b, a));

export const p06: HighLessonSpecs = {
  lesson: "HC10106",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "read-the-table",
      format: "객관식",
      difficulty: "기본",
      title: "조립제법의 표에서 읽는 몫과 나머지",
      ability: "understanding",
      plan: "아래 줄의 마지막 수를 나머지로, 앞의 수를 몫의 계수로 읽는다.",
      why: "표의 각 자리가 뜻하는 것을 알면 바로 답할 수 있다.",
      concepts: [2],
      pre: ["m2-01-07-c1"],
      prompt: `다음은 어떤 삼차식을 일차식으로 나누는 조립제법이다.\n\n${table("@", at4, at3, at4)}\n\n이 나눗셈의 몫과 나머지는?`,
      args: [
        [2, 1, -1, 3, 5],
        [-1, 2, 3, -4, 1],
        [3, 1, 4, -2, 7],
        [-2, 1, -5, 6, -3],
        [2, 3, -2, 1, -6],
      ],
      make(k, ...l) {
        const cs = top(l, k);
        const m = mid(cs, l);
        const say = (q: P, r: number) => `몫은 $${q.tex}$, 나머지는 $${r}$`;
        return {
          branch: bySign(k),
          slots: [k, ...cs, ...m, ...l],
          answer: say(Q(l), last(l)),
          steps: [
            `나누어지는 식이 삼차식이고 나누는 식이 일차식이므로 몫은 이차식이다. 아래 줄의 앞의 세 수 ${list(l.slice(0, 3))}이 차례로 몫의 이차항의 계수, 일차항의 계수, 상수항이므로 몫은 $${Q(l).tex}$이다.`,
            `아래 줄의 마지막 수가 나머지이므로 나머지는 $${last(l)}$이다.`,
          ],
          wrong: [
            [say(Q(l), -last(l)), "나머지의 부호를 바꾸었다."],
            [say(Q(cs), last(l)), "첫 줄의 수를 몫의 계수로 읽었다."],
            [say(C(m), last(l)), "둘째 줄의 수를 몫의 계수로 읽었다."],
            [say(C(l), 0), "아래 줄의 네 수를 모두 몫의 계수로 읽었다."],
          ],
        };
      },
      check(slots) {
        const [k, ...v] = slots.map(int);
        const [f, m, l] = [v.slice(0, 4), v.slice(4, 7), v.slice(7)];
        need(m.every((w, i) => w === k * l[i] && f[i + 1] + w === l[i + 1]));
        const [q, r] = divide(poly(f), poly([1, -k]));
        return res(`몫은 ${show(q)}, 나머지는 ${show(r)}`, q, r);
      },
    }),
    spec({
      key: "quotient-with-missing-terms",
      format: "객관식",
      difficulty: "기본",
      title: "빠진 항이 있는 사차식의 몫",
      ability: "calculation",
      plan: "빠진 항의 계수를 0으로 써서 조립제법을 한다.",
      why: "계수의 자리를 맞추어 조립제법을 한 번 하면 된다.",
      concepts: [1, 2],
      pre: [PRODUCT],
      prompt: "$@$를 $@$로 나누었을 때의 몫은?",
      args: [
        [2, 1, 0, -3, 0, 5],
        [-1, 1, 2, 0, -5, 3],
        [1, 2, 0, 0, -7, 4],
        [-3, 1, 0, -6, 0, -4],
        [2, 3, -5, 0, 0, 6],
      ],
      make(k, ...cs) {
        const l = low(cs, k);
        const packed = low(
          cs.filter((c) => c),
          k,
        );
        const gone = cs.filter((c) => !c).length;
        return {
          branch: gone > 1 ? "빠진 항이 둘" : "빠진 항이 하나",
          slots: [C(cs).tex, L(k)],
          answer: `$${Q(l).tex}$`,
          steps: [
            `빠진 항의 계수를 $0$으로 보고 ${run(cs, k, l)}`,
            `마지막 수 $${last(l)}$은 나머지이고, 앞의 네 수가 몫의 계수이므로 몫은 $${Q(l).tex}$이다. 이를 관계식으로 쓰면 $${C(cs).tex}=${split(k, l)}$이다.`,
          ],
          wrong: [
            [Q(packed).tex, "빠진 항의 자리에 $0$을 쓰지 않았다."],
            [Q(low(cs, -k)).tex, "왼쪽에 쓰는 수의 부호를 반대로 하였다."],
            [C(l).tex, "나머지까지 몫의 계수로 읽었다."],
            [Q(cs).tex, "첫 줄의 수를 몫의 계수로 읽었다."],
          ],
        };
      },
      check([A, B]) {
        const [q, r] = divide(E(A), E(B));
        need(degree(E(B)) === 1);
        return res(q, E(A), r);
      },
    }),
    spec({
      key: "remainder-of-quartic",
      format: "단답형",
      difficulty: "기본",
      title: "조립제법으로 구하는 나머지",
      ability: "calculation",
      plan: "사차식의 계수로 조립제법을 하고 마지막 수를 읽는다.",
      why: "곱하고 더하는 계산을 차례로 되풀이하면 된다.",
      concepts: [1, 2],
      pre: [PRODUCT],
      prompt:
        "조립제법을 이용하여 $@$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [2, 1, -2, 3, -4, 5],
        [-2, 2, 3, -1, 4, 6],
        [3, 1, -5, 2, 9, -3],
        [-1, 3, 1, -2, 5, 1],
        [-3, 1, 2, -7, 2, 8],
      ],
      make(k, ...cs) {
        const l = low(cs, k);
        return {
          branch: bySign(k),
          slots: [C(cs).tex, L(k)],
          answer: `$${last(l)}$`,
          steps: [
            run(cs, k, l),
            `몫은 $${Q(l).tex}$이고, 마지막 수가 나머지이므로 구하는 나머지는 $${last(l)}$이다.`,
          ],
        };
      },
      check([A, B]) {
        const [q, r] = divide(E(A), E(B));
        return res(r, q, r);
      },
    }),
    spec({
      key: "top-entry-of-the-table",
      format: "단답형",
      difficulty: "기본",
      title: "표에서 되찾는 계수",
      ability: "understanding",
      plan: "아래 줄의 수에서 둘째 줄의 수를 빼어 첫 줄의 수를 구한다.",
      why: "표의 한 자리에서 곱하고 더하는 관계를 거꾸로 읽으면 된다.",
      concepts: [1],
      pre: [EQUATION],
      prompt: `다음은 어떤 삼차식을 일차식으로 나누는 조립제법에서 둘째 줄의 수를 지운 것이다.\n\n${table("@", ["@", "@", "a", "@"], [HOLE, HOLE, HOLE], at4)}\n\n$a$의 값을 구하시오.`,
      args: [
        [2, 1, 3, -1, 4],
        [-3, 2, -1, 5, -7],
        [4, 1, -2, 3, 6],
        [-1, 3, 5, -2, 9],
        [5, 1, 2, -4, -8],
      ],
      make(k, ...l) {
        const cs = top(l, k);
        const m = k * l[1];
        return {
          branch: bySign(k),
          slots: [k, cs[0], cs[1], cs[3], ...l],
          answer: `$${cs[2]}$`,
          steps: [
            `$a$의 바로 아래에는 왼쪽의 수와 앞 열의 아래 줄에 있는 수를 곱한 $${wrap(k)}\\times ${wrap(l[1])}=${m}$이 놓인다.`,
            `첫 줄의 수와 둘째 줄의 수의 합이 아래 줄의 수이므로 $a${sgn(m)}=${l[2]}$이다. 따라서 $a=${cs[2]}$이다.`,
          ],
        };
      },
      check(slots) {
        const [k, c0, c1, c3, l0, l1, l2, l3] = slots.map(int);
        need(c0 === l0 && c1 + k * l0 === l1 && c3 + k * l2 === l3);
        const f = E(`(${c0})x^3+(${c1})x^2+ax+(${c3})`);
        const g = plus(times(poly([1, -k]), poly([l0, l1, l2])), n(l3));
        const [a] = solve(identity(minus(f, g)), ["a"]);
        return res(int(n(Number(a.n))), k * l1, eq("a", l2 - k * l1));
      },
    }),
    spec({
      key: "larger-remainder",
      format: "서술형",
      difficulty: "기본",
      title: "두 나눗셈의 나머지 견주기",
      ability: "calculation",
      plan: "두 일차식으로 각각 조립제법을 하여 나머지를 견준다.",
      why: "같은 계산을 두 번 하고 마지막 수를 비교하면 된다.",
      concepts: [1, 2],
      pre: [PRODUCT],
      prompt:
        "다항식 $@$를 $@$와 $@$로 각각 나누었을 때, 나머지가 더 큰 일차식과 그때의 나머지를 차례로 구하고, 그 과정을 서술하시오.",
      args: [
        [1, -2, 1, 2, -5, 1],
        [2, -1, 2, -3, 1, 4],
        [3, -1, 1, -4, 2, 7],
        [1, -2, 3, 1, -6, 2],
        [3, 2, 1, 2, -8, 3],
      ],
      make(u, v, ...cs) {
        const [a, b] = [low(cs, u), low(cs, v)];
        const first = last(a) > last(b);
        const [w, r] = first ? [u, last(a)] : [v, last(b)];
        return {
          branch: first ? "앞의 나머지가 더 큼" : "뒤의 나머지가 더 큼",
          slots: [C(cs).tex, L(u), L(v)],
          answer: `$${L(w)}$, $${r}$`,
          steps: [
            `$x-k$로 나눌 때 조립제법의 왼쪽에는 $k$를 쓰고, 아래 줄의 마지막 수가 나머지이다.`,
            [
              `$${L(u)}$로 나누는 경우, ${run(cs, u, a)} 따라서 나머지는 $${last(a)}$이다.`,
              `$${L(u)}$로 나누는 조립제법의 첫 줄과 왼쪽의 수를 바르게 썼다.`,
              `직접 나누어 나머지를 구해도 된다.`,
              `왼쪽에 쓰는 수의 부호를 반대로 하였다.`,
            ],
            [
              `$${L(v)}$로 나누는 경우, ${run(cs, v, b)} 따라서 나머지는 $${last(b)}$이다.`,
              `$${L(v)}$로 나누는 조립제법의 첫 줄과 왼쪽의 수를 바르게 썼다.`,
              `두 표를 하나로 이어 첫 줄을 한 번만 써도 된다.`,
              `앞의 표의 아래 줄을 첫 줄로 다시 썼다.`,
            ],
            `두 나머지를 견주면 $${Math.max(last(a), last(b))}>${Math.min(last(a), last(b))}$이다.`,
            `따라서 나머지가 더 큰 일차식은 $${L(w)}$이고 그때의 나머지는 $${r}$이다.`,
          ],
        };
      },
      check([A, B, D]) {
        const [r, s] = [B, D].map((g) => int(divide(E(A), E(g))[1]));
        need(r !== s);
        const [g, w] = r > s ? [B, r] : [D, s];
        return res(`$${g}$, $${w}$`, [E(B), r], [E(D), s]);
      },
    }),
    spec({
      key: "forgotten-zero",
      format: "서술형",
      difficulty: "기본",
      title: "빠진 항을 놓친 조립제법 바로잡기",
      ability: "understanding",
      plan: "빠진 항의 자리에 0을 넣어 조립제법을 다시 한다.",
      why: "잘못된 자리를 찾아 고치고 조립제법을 한 번 하면 된다.",
      concepts: [1, 2],
      pre: [PRODUCT],
      prompt:
        "민서는 $x^3@x@$를 $@$로 나누려고 조립제법의 첫 줄에 $1$, $@$, $@$를 차례로 썼다. 민서가 잘못한 점을 설명하고, 바른 몫과 나머지를 차례로 구하시오.",
      args: [
        [3, -5, 2],
        [-1, 4, -7],
        [-2, -9, 1],
        [1, 2, 6],
        [4, -3, -8],
      ],
      make(k, a, b) {
        const cs = [1, 0, a, b];
        const l = low(cs, k);
        return {
          branch: bySign(k),
          slots: [sgn(a), sgn(b), L(k), a, b],
          answer: `$${Q(l).tex}$, $${last(l)}$`,
          steps: [
            `조립제법의 첫 줄에는 나누어지는 식의 계수를 높은 차수부터 빠짐없이 써야 한다.`,
            [
              `주어진 식에는 $x^2$의 항이 없으므로 그 계수 $0$을 써야 하는데, 민서는 이 자리를 빠뜨리고 다음 계수를 당겨 썼다.`,
              `빠진 항이 있음을 찾았다.`,
              `민서가 쓴 세 수는 이차식 $${C([1, a, b]).tex}$의 계수임을 밝혀도 된다.`,
              `왼쪽에 쓰는 수의 부호가 잘못되었다고 설명하였다.`,
            ],
            [
              `바르게 하여 ${run(cs, k, l)}`,
              `첫 줄에 $0$을 넣어 조립제법을 시작하였다.`,
              `직접 나누어 몫과 나머지를 구해도 된다.`,
              `첫 줄에 $0$을 넣고도 둘째 줄의 수를 더하지 않았다.`,
            ],
            `앞의 세 수가 몫의 계수이고 마지막 수가 나머지이다.`,
            `따라서 바른 몫은 $${Q(l).tex}$이고 나머지는 $${last(l)}$이다.`,
          ],
        };
      },
      check([a, b, g, c, d]) {
        need(int(a) === int(c) && int(b) === int(d));
        const [q, r] = divide(E(`x^3${a}x${b}`), E(g));
        return res(`${show(q)}, ${show(r)}`, 0, [
          int(coef(q, "x", 1)),
          int(coef(q, "x", 0)),
          int(r),
        ]);
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "table-for-scaled-divisor",
      format: "객관식",
      difficulty: "응용",
      title: "분수가 든 조립제법에서 고쳐 읽는 몫",
      ability: "understanding",
      plan: "표에서 읽은 몫을 나누는 식의 일차항의 계수로 나눈다.",
      why: "표가 나타내는 나눗셈과 묻는 나눗셈이 달라 관계식을 고쳐 써야 한다.",
      concepts: [2, 3],
      pre: [COMMON, "m2-01-07-c6"],
      prompt: `다음은 삼차식 $f(x)$를 일차식으로 나누는 조립제법이다.\n\n${table("@", at4, at3, at4)}\n\n$f(x)$를 $@$로 나누었을 때의 몫은?`,
      args: [
        [2, 1, 1, -2, 3, 5],
        [3, -1, 1, 1, -2, 4],
        [2, 3, 2, -1, 1, -1],
        [3, 2, 1, 3, -1, 7],
        [2, -1, 3, -2, 2, 6],
      ],
      make(a, b, q2, q1, q0, r) {
        const q = [q2, q1, q0];
        const D = X.times(a).minus(b);
        const f = D.times(C(q)).plus(r);
        const cs = [3, 2, 1, 0].map((e) => f.at("x", e).n);
        const l = [...q.map((v) => a * v), r];
        const H = X.minus(P.num(frac(b, a)));
        return {
          branch: b > 0 ? "왼쪽의 분수가 양수" : "왼쪽의 분수가 음수",
          slots: [half(b, a), ...cs, ...mid(cs, l), ...l, D.tex],
          answer: `$${C(q).tex}$`,
          steps: [
            `표에서 $f(x)$를 $${H.tex}$로 나눈 몫은 $${Q(l).tex}$이고 나머지는 $${r}$이다.`,
            `따라서 $f(x)=\\left(${H.tex}\\right)(${Q(l).tex})${sgn(r)}$이고, 둘째 식을 $${a}(${C(q).tex})$로 묶으면 $f(x)=(${D.tex})(${C(q).tex})${sgn(r)}$이다.`,
            `그러므로 $f(x)$를 $${D.tex}$로 나눈 몫은 $${C(q).tex}$이다.`,
          ],
          wrong: [
            [Q(l).tex, "표에서 읽은 몫을 고치지 않았다."],
            [Q(l).times(a).tex, `몫을 $${a}$로 나누지 않고 $${a}$를 곱했다.`],
            [C(q).plus(r).tex, "몫에 나머지를 더했다."],
            [Q(cs).tex, "첫 줄의 수를 몫의 계수로 읽었다."],
            [C(q).times(-1).tex, "묶어 낸 수의 부호를 반대로 했다."],
          ],
        };
      },
      check(slots) {
        const k = E(slots[0]);
        const v = slots.slice(1, 12).map(int);
        const [f, m, l] = [v.slice(0, 4), v.slice(4, 7), v.slice(7)];
        need(f[0] === l[0]);
        need(
          m.every(
            (w, i) =>
              same(n(w), times(k, n(l[i]))) && f[i + 1] + w === l[i + 1],
          ),
        );
        const D = E(slots[12]);
        need(!put(D, "x", k).size);
        const [q, r] = divide(poly(f), D);
        return res(q, q, r);
      },
    }),
    spec({
      key: "dividend-from-two-rows",
      format: "객관식",
      difficulty: "응용",
      title: "두 줄만 남은 표에서 되찾는 다항식",
      ability: "reasoning",
      plan: "둘째 줄과 아래 줄의 비로 왼쪽의 수를 찾고 두 줄의 차로 계수를 구한다.",
      why: "왼쪽의 수와 첫 줄을 모두 거꾸로 찾아야 한다.",
      concepts: [1, 2],
      pre: [EQUATION],
      prompt: `다음은 삼차식 $f(x)$를 $x-k$로 나누는 조립제법에서 첫 줄의 수를 지운 것이다.\n\n${table("k", [HOLE, HOLE, HOLE, HOLE], at3, at4)}\n\n$f(x)$를 $x+k$로 나누었을 때의 나머지는?`,
      args: [
        [3, 1, 2, -1, 4],
        [-2, 2, 1, 3, -5],
        [2, 1, -3, -2, 6],
        [-1, 3, 2, -4, 1],
        [4, 1, -1, 2, 3],
      ],
      make(k, ...l) {
        const cs = top(l, k);
        const m = mid(cs, l);
        const o = low(cs, -k);
        const r = last(o);
        return {
          branch: bySign(k),
          slots: [...m, ...l],
          answer: `$${r}$`,
          steps: [
            leftOf(l[0], k),
            `첫 줄의 수는 아래 줄의 수에서 둘째 줄의 수를 뺀 것이므로 $f(x)=${C(cs).tex}$이다.`,
            `$${L(-k)}$로 나누는 경우, ${run(cs, -k, o)} 따라서 나머지는 $${r}$이다.`,
          ],
          wrong: [
            [last(l), "처음의 표에 있는 나머지를 그대로 썼다."],
            [-last(l), "처음의 나머지의 부호만 바꾸었다."],
            [cs[3], "$f(x)$의 상수항을 나머지로 썼다."],
            [
              last(
                low(
                  cs.map((_, i) => (i ? l[i] + m[i - 1] : l[0])),
                  -k,
                ),
              ),
              "첫 줄의 수를 구할 때 둘째 줄의 수를 더했다.",
            ],
            ...near(r, "곱하고 더하는 과정에서 부호를 잘못 썼다."),
          ],
        };
      },
      check(slots) {
        const v = slots.map(int);
        const [m, l] = [v.slice(0, 3), v.slice(3)];
        const k = m[0] / l[0];
        need(Number.isInteger(k) && m.every((w, i) => w === k * l[i]));
        const f = plus(times(poly([1, -k]), poly(l.slice(0, 3))), n(l[3]));
        return res(put(f, "x", -k), eq("k", k), f);
      },
    }),
    spec({
      key: "quotient-from-remainder",
      format: "단답형",
      difficulty: "응용",
      title: "나머지로 정하는 계수와 몫",
      ability: "reasoning",
      plan: "문자가 든 채로 조립제법을 하고 마지막 수를 나머지와 같게 놓는다.",
      why: "문자가 든 조립제법과 방정식을 이어서 풀고 몫까지 되돌려 구해야 한다.",
      concepts: [1, 2],
      pre: [EQUATION, PUT],
      prompt:
        "상수 $a$에 대하여 $x^3+ax^2@x@$를 $@$로 나누었을 때의 나머지가 $@$이다. 이 나눗셈의 몫을 구하시오.",
      args: [
        [2, 1, -4, 3],
        [-1, 4, 2, 5],
        [3, -2, 1, -6],
        [-2, 3, -5, 1],
        [1, -6, 2, 8],
      ],
      make(k, a, b, c) {
        const l = low([1, a, b, c], k);
        const A = P.v("a").plus(k);
        const B = A.times(k).plus(b);
        const R = B.times(k).plus(c);
        return {
          branch: bySign(k),
          slots: [sgn(b), sgn(c), L(k), last(l)],
          answer: `$${Q(l).tex}$`,
          steps: [
            `왼쪽에 $${k}$를, 첫 줄에 $1$, $a$, $${b}$, $${c}$를 쓰고 조립제법을 하면 아래 줄의 수는 차례로 $1$, $${A.tex}$, $${B.tex}$, $${R.tex}$이다.`,
            `마지막 수가 나머지이므로 $${R.tex}=${last(l)}$에서 $a=${a}$이다.`,
            `앞의 세 수에 $a=${a}$를 대입하면 $1$, $${l[1]}$, $${l[2]}$이므로 몫은 $${Q(l).tex}$이다.`,
          ],
        };
      },
      check([b, c, g, r]) {
        const k = rootOf(g);
        const f = E(`x^3+ax^2${b}x${c}`);
        const [a] = solve([minus(put(f, "x", k), E(r))], ["a"]);
        const v = int(n(Number(a.n), Number(a.d)));
        return res(divide(put(f, "a", v), E(g))[0], eq("a", v));
      },
    }),
    spec({
      key: "remainder-of-the-quotient",
      format: "단답형",
      difficulty: "응용",
      title: "몫을 다시 나눈 나머지",
      ability: "calculation",
      plan: "첫째 표의 아래 줄에서 나머지를 뺀 수를 둘째 표의 첫 줄로 쓴다.",
      why: "두 조립제법을 잇고 나머지를 넘기지 않는 판단이 필요하다.",
      concepts: [2, 4],
      pre: [PRODUCT],
      prompt:
        "$@$를 $@$로 나누었을 때의 몫을 $Q(x)$라 하자. $Q(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [1, -2, 1, -2, 4, 1],
        [-1, 2, 2, 1, -3, 5],
        [2, -1, 1, 3, 1, -2],
        [1, 3, 3, -4, 1, 6],
        [-3, 1, 1, 2, -5, 4],
      ],
      make(u, v, ...cs) {
        const a = low(cs, u);
        const b = low(a.slice(0, 3), v);
        return {
          branch: u > 0 ? "먼저 쓰는 수가 양수" : "먼저 쓰는 수가 음수",
          slots: [C(cs).tex, L(u), L(v)],
          answer: `$${last(b)}$`,
          steps: [
            `$${L(u)}$로 나누는 경우, ${run(cs, u, a)} 따라서 $${C(cs).tex}=${split(u, a)}$이고 $Q(x)=${Q(a).tex}$이다.`,
            `$Q(x)$를 $${L(v)}$로 나누는 경우, ${run(a.slice(0, 3), v, b)} 따라서 구하는 나머지는 $${last(b)}$이다.`,
          ],
        };
      },
      check([A, B, D]) {
        const [q, r] = divide(E(A), E(B));
        return res(divide(q, E(D))[1], eq("Q(x)", q), r, E(A));
      },
    }),
    spec({
      key: "why-the-table-works",
      format: "서술형",
      difficulty: "응용",
      title: "조립제법의 수가 몫의 계수인 까닭",
      ability: "understanding",
      plan: "몫과 나머지를 문자로 놓고 전개한 계수의 관계를 표의 계산과 견준다.",
      why: "계산 방법을 쓰는 데서 그치지 않고 전개식의 계수로 까닭을 설명해야 한다.",
      concepts: [1, 2],
      pre: [EXPAND, EQUATION],
      prompt:
        "$@$를 $@$로 나누었을 때의 몫을 $px^2+qx+r$, 나머지를 $s$라 하자. 전개한 식의 계수를 견주어 조립제법의 아래 줄에 $p$, $q$, $r$, $s$가 차례로 나오는 까닭을 설명하고, 네 수의 값을 구하시오.",
      args: [
        [2, 1, -5, 7, 3],
        [-3, 2, 5, -1, 4],
        [4, 1, -3, -6, 5],
        [-2, 3, 4, -1, 7],
        [3, 2, -7, 5, -4],
      ],
      make(k, ...cs) {
        const l = low(cs, k);
        const t = (letter: string) => `${add(-k)}${letter}`;
        const v = (letter: string) => `${add(k)}${letter}`;
        return {
          branch: bySign(k),
          slots: [C(cs).tex, L(k)],
          answer: `$p=${l[0]}$, $q=${l[1]}$, $r=${l[2]}$, $s=${l[3]}$`,
          steps: [
            `나눗셈의 관계식에서 $${C(cs).tex}=(${L(k)})(px^2+qx+r)+s$이다.`,
            [
              `우변을 전개하면 $px^3+(q${t("p")})x^2+(r${t("q")})x+(s${t("r")})$이다.`,
              `나누는 식과 몫의 곱을 전개하였다.`,
              `직접 나누는 과정에서 각 단계의 최고차항의 계수를 살펴도 된다.`,
              `나머지 $s$를 상수항에 더하지 않았다.`,
            ],
            [
              `양변의 계수를 견주면 $p=${cs[0]}$, $q=${cs[1]}${v("p")}$, $r=${cs[2]}${v("q")}$, $s=${cs[3]}${v("r")}$이다.`,
              `같은 차수의 계수끼리 같게 놓았다.`,
              `상수항부터 거꾸로 견주어도 같은 관계를 얻는다.`,
              `이항할 때 부호를 바꾸지 않았다.`,
            ],
            `앞에서 구한 수에 $${k}$를 곱하여 다음 계수에 더하는 이 계산이 곧 조립제법이므로 아래 줄에는 $p$, $q$, $r$, $s$가 차례로 나온다.`,
            [
              `차례로 계산하면 $p=${l[0]}$, $q=${cs[1]}${add(k * l[0])}=${l[1]}$, $r=${cs[2]}${add(k * l[1])}=${l[2]}$, $s=${cs[3]}${add(k * l[2])}=${l[3]}$이다.`,
              `관계식에 앞의 값을 대입하여 $q$의 값을 구하였다.`,
              `조립제법의 표를 써서 네 수를 구해도 된다.`,
              `곱하는 수로 $${-k}$를 썼다.`,
            ],
          ],
        };
      },
      check([A, B]) {
        const [q, r] = divide(E(A), E(B));
        const l = [...[2, 1, 0].map((e) => int(coef(q, "x", e))), int(r)];
        const k = rootOf(B);
        const c = [3, 2, 1, 0].map((e) => int(coef(E(A), "x", e)));
        return res(
          `$p=${l[0]}$, $q=${l[1]}$, $r=${l[2]}$, $s=${l[3]}$`,
          plus(times(E(B), E("px^2+qx+r")), E("s")),
          [
            eq("q", E(`${c[1]}+(${k})p`)),
            eq("r", E(`${c[2]}+(${k})q`)),
            eq("s", E(`${c[3]}+(${k})r`)),
          ],
          ["p", "q", "r", "s"].map((t, i) => eq(t, l[i])),
        );
      },
    }),
    spec({
      key: "synthetic-for-scaled-divisor",
      format: "서술형",
      difficulty: "응용",
      title: "일차항의 계수가 1이 아닐 때 고치는 까닭",
      ability: "reasoning",
      plan: "일차항의 계수를 묶어 낸 식으로 조립제법을 하고 묶은 수를 몫으로 옮긴다.",
      why: "조립제법을 쓸 수 있는 꼴로 식을 바꾸고 몫만 달라지는 까닭을 밝혀야 한다.",
      concepts: [1, 3],
      pre: [COMMON, "m2-01-07-c6"],
      prompt:
        "조립제법을 이용하여 $@$를 $@$로 나누었을 때의 몫과 나머지를 차례로 구하시오. 또 조립제법의 아래 줄에서 읽은 식을 그대로 몫으로 쓸 수 없는 까닭을 서술하시오.",
      args: [
        [2, 1, 1, 3, -2, 4],
        [3, 1, 1, -1, 2, -5],
        [2, -3, 1, 2, -1, 6],
        [3, -2, 2, 1, -1, 3],
        [2, -1, 2, -3, 4, -7],
      ],
      make(a, b, q2, q1, q0, r) {
        const q = C([q2, q1, q0]);
        const D = X.times(a).minus(b);
        const f = D.times(q).plus(r);
        const cs = [3, 2, 1, 0].map((e) => f.at("x", e).n);
        const l = [a * q2, a * q1, a * q0, r];
        const H = X.minus(P.num(frac(b, a))).tex;
        return {
          branch: b > 0 ? "왼쪽의 분수가 양수" : "왼쪽의 분수가 음수",
          slots: [f.tex, D.tex],
          answer: `$${q.tex}$, $${r}$`,
          steps: [
            `$${D.tex}=${a}\\left(${H}\\right)$이므로 먼저 $${H}$로 나눈다.`,
            [
              run(cs, half(b, a), l),
              `왼쪽에 $${half(b, a)}$를 쓰고 조립제법을 시작하였다.`,
              `$x$를 묶어 내지 않고 직접 나누어 견주어도 된다.`,
              `왼쪽에 $${b}$를 썼다.`,
            ],
            `이 표가 나타내는 식은 주어진 다항식을 $f(x)$라 할 때 $f(x)=\\left(${H}\\right)(${Q(l).tex})${sgn(r)}$이다.`,
            [
              `둘째 식에서 $${a}$를 묶어 앞의 식에 곱하면 $f(x)=(${D.tex})(${q.tex})${sgn(r)}$이다. 아래 줄에서 읽은 식은 $${H}$로 나눈 몫이어서 $${D.tex}$로 나눈 몫의 $${a}$배이므로 그대로 쓸 수 없다.`,
              `묶어 낸 수를 나누는 식으로 옮겼다.`,
              `나누는 식이 $${a}$배가 되면 몫은 $${a}$로 나눈 것이 됨을 써도 된다.`,
              `나머지도 $${a}$로 나누었다.`,
            ],
            `따라서 몫은 $${q.tex}$이고 나머지는 $${r}$이다.`,
          ],
        };
      },
      check([A, B]) {
        const [q, r] = divide(E(A), E(B));
        const a = int(coef(E(B), "x", 1));
        return res(
          `${show(q)}, ${show(r)}`,
          [...[1, 0].map((e) => a * int(coef(q, "x", e))), int(r)],
          plus(times(E(B), q), r),
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "recover-the-blanks",
      format: "객관식",
      difficulty: "심화하",
      title: "빈칸이 여럿인 조립제법",
      ability: "reasoning",
      plan: "둘째 줄의 첫 수에서 왼쪽의 수를 찾고 나머지 빈칸을 차례로 채운다.",
      why: "어느 칸부터 정해지는지 순서를 찾고 앞뒤로 오가며 계산해야 한다.",
      concepts: [1, 2],
      pre: [EQUATION],
      prompt: `다음은 어떤 삼차식을 $x-k$로 나누는 조립제법의 일부를 지운 것이다.\n\n${table("k", ["@", "a", "b", "@"], ["@", HOLE, HOLE], ["@", "@", "@", "c"])}\n\n$a+b+c$의 값은?`,
      args: [
        [3, 2, 1, -4, 5],
        [-2, 1, 3, 2, 6],
        [2, 3, -1, 4, -3],
        [-1, 4, 2, -3, 1],
        [4, 1, -2, 3, -9],
      ],
      make(k, l0, l1, l2, t3) {
        const [a, b, c] = [l1 - k * l0, l2 - k * l1, t3 + k * l2];
        const s = a + b + c;
        return {
          branch: bySign(k),
          slots: [l0, t3, k * l0, l0, l1, l2],
          answer: `$${s}$`,
          steps: [
            leftOf(l0, k),
            `$x^2$의 계수의 열에서 $a${sgn(k * l0)}=${l1}$이므로 $a=${a}$이다. 다음 열의 둘째 줄은 $${wrap(k)}\\times ${wrap(l1)}=${k * l1}$이므로 $b${sgn(k * l1)}=${l2}$에서 $b=${b}$이다.`,
            `마지막 열의 둘째 줄은 $${wrap(k)}\\times ${wrap(l2)}=${k * l2}$이므로 $c=${t3}${add(k * l2)}=${c}$이다. 따라서 $a+b+c=${s}$이다.`,
          ],
          wrong: [
            [
              l1 + k * l0 + l2 + k * l1 + c,
              "첫 줄의 수를 구할 때 둘째 줄의 수를 빼지 않고 더했다.",
            ],
            [a + b + t3 - k * l2, "마지막 열에서 둘째 줄의 수를 뺐다."],
            [a + b, "마지막 열의 수를 더하지 않았다."],
            [s + k, "왼쪽의 수까지 더했다."],
            ...near(s, "빈칸 하나의 덧셈을 잘못했다."),
          ],
        };
      },
      check(slots) {
        const [t0, t3, m, l0, l1, l2] = slots.map(int);
        const k = m / l0;
        need(t0 === l0 && Number.isInteger(k));
        const f = plus(times(poly([1, -k]), poly([l0, l1, l2])), E("c"));
        const [c] = solve([minus(put(f, "x", 0), n(t3))], ["c"]);
        const [a, b] = [2, 1].map((e) => int(coef(f, "x", e)));
        const r = int(n(Number(c.n)));
        return res(a + b + r, eq("k", k), eq("a", a), eq("b", b), eq("c", r));
      },
    }),
    spec({
      key: "unknowns-on-both-sides",
      format: "객관식",
      difficulty: "심화하",
      title: "나누는 식과 몫이 모두 미지수인 나눗셈",
      ability: "reasoning",
      plan: "문자로 쓴 조립제법의 아래 줄을 몫, 나머지와 견주어 차례로 푼다.",
      why: "미지수 셋을 표의 세 열에 나누어 놓고 풀 차례를 스스로 정해야 한다.",
      concepts: [1, 2],
      pre: [EQUATION],
      prompt:
        "세 상수 $a$, $b$, $k$에 대하여 $x^3@x^2+ax@$를 $x-k$로 나누었을 때의 몫이 $x^2@x+b$이고 나머지가 $@$일 때, $a$의 값은?",
      args: [
        [2, 3, 10, 1],
        [-1, -2, 4, 3],
        [4, -3, 2, 7],
        [-3, 2, -4, 5],
        [1, 4, 6, -9],
      ],
      make(t, k, b, c) {
        const u = t + k;
        const r = c + k * b;
        const a = b - k * u;
        return {
          branch: bySign(k),
          slots: [sgn(t), sgn(c), sgn(u), r],
          answer: `$${a}$`,
          steps: [
            `왼쪽에 $k$를, 첫 줄에 $1$, $${t}$, $a$, $${c}$를 쓰고 조립제법을 하면 아래 줄의 첫 수는 $1$이고 나머지 세 수는 차례로 $${t}+k$, $a${add(u)}k$, $${c}+bk$가 된다. 이는 각각 $${u}$, $b$, $${r}$과 같다.`,
            `$${t}+k=${u}$에서 $k=${k}$이다. $${c}+bk=${r}$에 대입하면 $${k * b}=${k}b$이므로 $b=${b}$이다.`,
            `$a${add(u)}k=b$에서 $a${add(u * k)}=${b}$이므로 $a=${a}$이다.`,
          ],
          wrong: [
            [b + k * u, "둘째 줄의 수를 빼지 않고 더했다."],
            [b, "아래 줄의 수를 첫 줄의 수로 읽었다."],
            [-a, "이항하면서 부호를 잘못 옮겼다."],
            [b - u, "몫의 일차항의 계수에 $k$를 곱하지 않았다."],
            ...near(a, "곱셈의 결과를 잘못 더했다."),
          ],
        };
      },
      check([t, c, u, r]) {
        const k = int(u) - int(t);
        need(k !== 0);
        const g = plus(times(poly([1, -k]), E(`x^2${u}x+b`)), E(r));
        const f = E(`x^3${t}x^2+ax${c}`);
        const [a, b] = solve(identity(minus(f, g)), ["a", "b"]).map((v) =>
          int(n(Number(v.n), Number(v.d))),
        );
        return res(a, eq("k", k), eq("b", b), eq("a", a));
      },
    }),
    spec({
      key: "remainder-by-square",
      format: "단답형",
      difficulty: "심화하",
      title: "일차식의 제곱으로 나눈 나머지",
      ability: "problem_solving",
      plan: "같은 일차식으로 조립제법을 두 번 하고 두 나머지를 한 식으로 모은다.",
      why: "두 번의 나눗셈을 하나로 이어 나머지가 일차식이 됨을 알아야 한다.",
      concepts: [2, 4],
      pre: [PUT, EXPAND],
      prompt: "$@$를 $(@)^2$으로 나누었을 때의 나머지를 구하시오.",
      args: [
        [1, 1, -1, 4, 2],
        [-1, 1, 4, -1, 3],
        [2, 2, -5, 1, 3],
        [-2, 1, 1, -6, 5],
        [3, 1, -4, 2, 7],
      ],
      make(k, ...cs) {
        const a = low(cs, k);
        const b = low(a.slice(0, 3), k);
        const [d, c] = [last(a), last(b)];
        const T = X.minus(k);
        const r = T.times(c).plus(d);
        const f = "f(x)";
        return {
          branch: bySign(k),
          slots: [C(cs).tex, L(k)],
          answer: `$${r.tex}$`,
          steps: [
            `주어진 식을 $${f}$라 한다. ${run(cs, k, a)} 따라서 $${f}=(${L(k)})(${Q(a).tex})${sgn(d)}$이다.`,
            `몫의 계수로 한 번 더 조립제법을 하면 아래 줄의 수는 차례로 ${sums(a.slice(0, 3), b)}이므로 $${Q(a).tex}=(${L(k)})(${Q(b).tex})${sgn(c)}$이다.`,
            `이를 대입하면 $${f}=(${L(k)})^2(${Q(b).tex})${sgn(c)}(${L(k)})${sgn(d)}$이다. 뒤의 두 항을 정리한 $${r.tex}$는 일차식이므로 이것이 구하는 나머지이다.`,
          ],
        };
      },
      check([A, B]) {
        const r = divide(E(A), power(E(B), 2))[1];
        return res(r, r, divide(E(A), E(B))[0]);
      },
    }),
    spec({
      key: "value-near-hundred",
      format: "단답형",
      difficulty: "심화하",
      title: "식을 고쳐 쓰고 구하는 큰 수의 값",
      ability: "problem_solving",
      plan: "조립제법을 거듭하여 일차식의 거듭제곱으로 정리한 뒤 100을 대입한다.",
      why: "직접 대입하지 않고 계산이 쉬워지는 꼴로 식을 바꾸어야 한다.",
      concepts: [2, 4],
      pre: [PUT, VALUE],
      prompt:
        "조립제법을 거듭 이용하여 $@$를 $@$에 대한 식으로 고치고, 이를 이용하여 $x=@$일 때의 식의 값을 구하시오.",
      args: [
        [1, 2, 3, 4],
        [-1, 3, -2, 5],
        [2, -1, 4, 6],
        [-2, 5, 1, -3],
        [3, 1, -4, 2],
      ],
      make(k, b, c, d) {
        const T = X.minus(k);
        const f = T.pow(3).plus(T.pow(2).times(b)).plus(T.times(c)).plus(d);
        const cs = [3, 2, 1, 0].map((e) => f.at("x", e).n);
        const one = low(cs, k);
        const two = low(one.slice(0, 3), k);
        const three = low(two.slice(0, 2), k);
        const v = 1000000 + 10000 * b + 100 * c + d;
        return {
          branch: bySign(k),
          slots: [f.tex, T.tex, 100 + k],
          answer: `$${v}$`,
          steps: [
            run(cs, k, one),
            `마지막 수를 빼고 남은 수로 한 번 더 하면 아래 줄은 ${list(two)}이고, 다시 한 번 더 하면 아래 줄은 ${list(three)}이다. 각 줄의 마지막 수와 끝에 남은 $1$에서 주어진 식은 $(${T.tex})^3${sgn(b)}(${T.tex})^2${sgn(c)}(${T.tex})${sgn(d)}$이다.`,
            `$x=${100 + k}$이면 $${T.tex}=100$이므로 구하는 값은 $1000000${add(10000 * b)}${add(100 * c)}${add(d)}=${v}$이다.`,
          ],
        };
      },
      check([A, B, v]) {
        const f = E(A);
        const k = rootOf(B);
        need(int(v) - k === 100);
        return res(at(f, "x", int(v)), f, int(divide(f, E(B))[1]));
      },
    }),
    spec({
      key: "constant-middle-row",
      format: "서술형",
      difficulty: "심화하",
      title: "둘째 줄의 수가 모두 같은 조립제법",
      ability: "reasoning",
      plan: "둘째 줄이 같으면 아래 줄도 같음을 이용하여 표 전체를 되찾는다.",
      why: "둘째 줄의 조건을 아래 줄의 조건으로 바꾸는 추론이 먼저 필요하다.",
      concepts: [1, 2],
      pre: [EQUATION],
      prompt:
        "$x^3$의 계수가 $@$인 삼차식 $f(x)$를 $x-k$로 나누는 조립제법에서 둘째 줄에 쓴 세 수가 모두 $@$이고 나머지가 $@$이다. 삼차식 $f(x)$를 구하고, 그 과정을 서술하시오.",
      args: [
        [2, 3, 5],
        [1, -2, 4],
        [3, 2, -1],
        [1, 4, 7],
        [2, -1, 3],
      ],
      make(q, k, r) {
        const m = q * k;
        const cs = [q, q - m, q - m, r - m];
        return {
          branch: bySign(k),
          slots: [q, m, r],
          answer: `$${C(cs).tex}$`,
          steps: [
            `아래 줄의 첫 수는 $x^3$의 계수인 $${q}$이다.`,
            [
              leftOf(q, k),
              `둘째 줄의 첫 수를 $k$와 아래 줄의 첫 수의 곱으로 나타내었다.`,
              `둘째 줄의 수를 아래 줄의 수로 나눈 몫이 $k$임을 바로 써도 된다.`,
              `둘째 줄의 수를 그대로 $k$로 보았다.`,
            ],
            [
              `둘째 줄의 다음 두 수도 $${m}$이므로 아래 줄의 둘째 수와 셋째 수는 각각 $${m}$을 $${k}$로 나눈 $${q}$이다. 따라서 아래 줄은 차례로 $${q}$, $${q}$, $${q}$, $${r}$이다.`,
              `아래 줄의 둘째 수가 첫 수와 같음을 밝혔다.`,
              `둘째 줄의 세 수가 같으면 $k$로 나눈 세 수도 같음을 한꺼번에 써도 된다.`,
              `아래 줄의 세 수가 같은 까닭을 쓰지 않았다.`,
            ],
            [
              `첫 줄의 수는 아래 줄의 수에서 둘째 줄의 수를 뺀 것이므로 $x^2$의 계수와 $x$의 계수는 $${q}${add(-m)}=${q - m}$이고, 상수항은 $${r}${add(-m)}=${r - m}$이다.`,
              `아래 줄에서 둘째 줄을 빼는 식을 세웠다.`,
              `나누는 식과 몫의 곱에 나머지를 더하여 전개해도 된다.`,
              `아래 줄의 수에 둘째 줄의 수를 더하였다.`,
            ],
            `따라서 $f(x)=${C(cs).tex}$이다.`,
          ],
        };
      },
      check([q, m, r]) {
        const [a, w, d] = [int(q), int(m), int(r)];
        const k = w / a;
        need(Number.isInteger(k) && k !== 0);
        const f = plus(times(poly([1, -k]), poly([a, a, a])), n(d));
        return res(
          f,
          eq("k", k),
          [a, d],
          [int(coef(f, "x", 1)), int(coef(f, "x", 0))],
        );
      },
    }),
    spec({
      key: "wrong-number-on-the-left",
      format: "서술형",
      difficulty: "심화하",
      title: "왼쪽에 잘못 쓴 수 바로잡기",
      ability: "problem_solving",
      plan: "잘못 쓴 표에서 첫 줄의 수를 되찾은 뒤 바른 수로 다시 조립제법을 한다.",
      why: "잘못된 결과를 거꾸로 풀어 원래의 식을 찾고 새로 계산해야 한다.",
      concepts: [1, 2],
      pre: [EQUATION],
      prompt:
        "서준은 어떤 삼차식을 $@$로 나누는 조립제법에서 왼쪽에 $@$를 잘못 써서 아래 줄의 수를 차례로 $@$, $@$, $@$, $@$로 얻었다. 바른 몫과 나머지를 차례로 구하고, 그 과정을 서술하시오.",
      args: [
        [-2, 1, 3, 1, 7],
        [1, 2, -3, 5, 1],
        [-1, 1, 4, 2, -3],
        [2, 1, -4, 3, 2],
        [3, 1, -5, 8, -9],
      ],
      make(k, ...l) {
        const cs = top(l, -k);
        const o = low(cs, k);
        return {
          branch: bySign(k),
          slots: [L(k), -k, ...l],
          answer: `$${Q(o).tex}$, $${last(o)}$`,
          steps: [
            `잘못 쓴 표에서도 첫 줄의 수는 어떤 삼차식의 계수이므로 이를 먼저 되찾는다.`,
            [
              `첫 줄의 수는 아래 줄의 수에서 왼쪽의 수 $${-k}$와 앞 열의 아래 줄의 수의 곱을 뺀 것이므로 차례로 ${l.map((v, i) => (i ? `$${v}${add(k * l[i - 1])}=${cs[i]}$` : `$${v}$`)).join(", ")}이다. 따라서 어떤 삼차식은 $${C(cs).tex}$이다.`,
              `아래 줄의 수에서 둘째 줄의 수를 빼는 식을 세웠다.`,
              `$(${L(-k)})(${Q(l).tex})${sgn(last(l))}$을 전개하여 구해도 된다.`,
              `아래 줄의 수를 어떤 삼차식의 계수로 보았다.`,
            ],
            `$${L(k)}$로 나눌 때 왼쪽에 써야 하는 수는 $${k}$이다.`,
            [
              `바르게 하여 ${run(cs, k, o)}`,
              `왼쪽에 바른 수를 쓰고 조립제법을 시작하였다.`,
              `되찾은 식을 $${L(k)}$로 직접 나누어도 된다.`,
              `잘못 얻은 몫과 나머지의 부호만 바꾸었다.`,
            ],
            `따라서 바른 몫은 $${Q(o).tex}$이고 나머지는 $${last(o)}$이다.`,
          ],
        };
      },
      check([g, w, ...v]) {
        const l = v.map(int);
        need(rootOf(g) === -int(w));
        const f = plus(times(poly([1, -int(w)]), poly(l.slice(0, 3))), n(l[3]));
        const [q, r] = divide(f, E(g));
        return res(`${show(q)}, ${show(r)}`, f, [
          int(coef(q, "x", 1)),
          int(coef(q, "x", 0)),
          int(r),
        ]);
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "least-coefficient-by-divisors",
      format: "객관식",
      difficulty: "심화중",
      title: "나누어떨어지는 조건과 계수의 최솟값",
      ability: "reasoning",
      plan: "조립제법의 마지막 수를 0으로 놓아 약수의 조건을 얻고 모든 경우를 견준다.",
      why: "표에서 얻은 곱의 관계를 약수와 잇고 가능한 경우를 모두 조사해야 한다.",
      concepts: [1, 2],
      pre: [DIVISORS, EQUATION],
      prompt:
        "음의 정수 $k$와 세 정수 $a$, $b$, $c$에 대하여 $x^3+ax^2+bx+@$를 $x-k$로 나누면 나누어떨어지고 몫은 $x^2+@x+c$이다. $b$의 최솟값은?",
      args: [
        [3, 12],
        [1, 20],
        [5, 18],
        [4, 30],
        [6, 28],
      ],
      make(t, N) {
        const all = divisors(N).map((m) => ({ m, c: N / m, b: N / m + t * m }));
        const r = Math.min(...all.map((v) => v.b));
        const best = all.filter((v) => v.b === r);
        const next = all.map((v) => v.b).sort((u, v) => u - v);
        return {
          branch:
            best.length > 1
              ? "최솟값이 되는 약수가 둘"
              : "최솟값이 되는 약수가 하나",
          slots: [N, t],
          answer: `$${r}$`,
          steps: [
            `왼쪽에 $k$를 쓰는 조립제법에서 아래 줄의 수는 차례로 $1$, $${t}$, $c$, $0$이다. $x$의 계수의 열에서 $b+${t}k=c$이고, 마지막 열에서 $${N}+ck=0$이다.`,
            `$k=-m$으로 놓으면 $m$은 자연수이고 $cm=${N}$이므로 $m$은 $${N}$의 약수이다. 이때 $b=c+${t}m$이다.`,
            `$m$이 ${list(all.map((v) => v.m))}일 때 $b$의 값은 차례로 ${list(all.map((v) => v.b))}이다. 각각에 대하여 $a=${t}+m$도 정수이므로 $b$의 최솟값은 $${r}$이다.`,
          ],
          wrong: place(
            [
              [r - t, "$k$에 몫의 일차항의 계수를 한 번 덜 곱했다."],
              [r - 1, "두 수의 덧셈을 잘못했다."],
            ],
            [
              [N + t, "$k=-1$인 경우만 조사했다."],
              [1 + t * N, "$c=1$인 경우만 조사했다."],
              [next.find((v) => v > r)!, "약수를 하나 빠뜨렸다."],
              [r + 1, "덧셈을 잘못했다."],
              [r + 2, "나눗셈을 잘못했다."],
            ],
            t % 3,
          ),
        };
      },
      check([N, t]) {
        const [c, q] = [int(N), int(t)];
        const all = range(-c, -1).flatMap((k) => {
          if (c % k) return [];
          const f = times(poly([1, -k]), poly([1, q, -c / k]));
          need(at(f, "x", 0) === c);
          return [int(coef(f, "x", 1))];
        });
        return res(Math.min(...all), eq("cm", c), ...all);
      },
    }),
    spec({
      key: "rebuild-from-two-divisions",
      format: "객관식",
      difficulty: "심화중",
      title: "이어진 두 나눗셈에서 되찾는 다항식",
      ability: "problem_solving",
      plan: "뒤의 나눗셈부터 거꾸로 식을 되찾고 새 일차식으로 조립제법을 한다.",
      why: "두 관계식을 거꾸로 이어 식을 세운 뒤 또 다른 나눗셈으로 옮겨야 한다.",
      concepts: [2, 4],
      pre: [EXPAND, PUT],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지는 $@$이고, 그 몫을 $@$로 나누었을 때의 몫은 $@$, 나머지는 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지는?",
      args: [
        [1, 3, -1, -2, "x+3", 2],
        [2, -1, 1, 4, "x-5", 4],
        [-1, 5, 2, 3, "2x+1", 3],
        [-2, 4, -1, -3, "x-1", 3],
        [3, 2, -2, 1, "x+4", -1],
      ],
      make(k, r, h, s, t, w) {
        const [A, B, T] = [X.minus(k), X.minus(h), p(t)];
        const q = B.times(T).plus(s);
        const f = A.times(q).plus(r);
        const cs = [3, 2, 1, 0].map((e) => f.at("x", e).n);
        const l = low(cs, w);
        const v = last(l);
        const g = (u: P) => u.put("x", w).n;
        return {
          branch:
            T.at("x", 1).n > 1
              ? "마지막 몫의 일차항의 계수가 1이 아님"
              : "마지막 몫의 일차항의 계수가 1",
          slots: [A.tex, r, B.tex, t, s, L(w)],
          answer: `$${v}$`,
          steps: [
            `$f(x)$를 $${A.tex}$로 나눈 몫을 $Q(x)$라 하면 $Q(x)=(${B.tex})(${t})${sgn(s)}=${q.tex}$이다.`,
            `따라서 $f(x)=(${A.tex})(${q.tex})${sgn(r)}=${f.tex}$이다.`,
            `$${L(w)}$로 나누는 경우, ${run(cs, w, l)} 따라서 구하는 나머지는 $${v}$이다.`,
          ],
          wrong: [
            [g(A) * g(B) * g(T) + r + s, "두 나머지를 그대로 더했다."],
            [g(q), "$f(x)$가 아니라 첫째 몫을 나누었다."],
            [v - r, "첫째 나머지를 더하지 않았다."],
            [g(A) * g(B) * g(T) + r, "둘째 나머지를 더하지 않았다."],
            ...near(v, "전개한 식의 계수를 잘못 모았다."),
          ],
        };
      },
      check([A, r, B, T, s, D]) {
        const q = plus(times(E(B), E(T)), E(s));
        const f = plus(times(E(A), q), E(r));
        return res(divide(f, E(D))[1], q, f);
      },
    }),
    spec({
      key: "swap-the-two-divisors",
      format: "단답형",
      difficulty: "심화중",
      title: "나누는 순서를 바꾼 두 나눗셈의 나머지",
      ability: "reasoning",
      plan: "두 나눗셈을 한 등식으로 모은 뒤 남은 일차식을 다른 나누는 식으로 다시 묶는다.",
      why: "나누어지는 식을 알 수 없으므로 두 나머지가 이루는 일차식만으로 순서를 바꾼 몫과 나머지를 정해야 한다.",
      concepts: [3, 4],
      pre: [EXPAND, "m2-01-07-c6"],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지는 $@$이고, 그 몫을 $@$로 나누었을 때의 나머지는 $@$이다. 순서를 바꾸어 $f(x)$를 $@$로 먼저 나누었을 때의 몫을 $Q(x)$, 나머지를 $R$라 하자. $Q(x)$를 $@$로 나누었을 때의 나머지와 $R$의 합을 구하시오.",
      args: [
        [2, 1, 5, 1, -1, 3],
        [3, -2, 4, 1, 2, -1],
        [1, 3, -2, 2, 1, 4],
        [2, 3, 1, 3, -1, 3],
        [4, 1, 7, 2, -3, -3],
      ],
      make(a, b, r, c, d, s) {
        const [A, B] = [X.times(a).minus(b), X.times(c).minus(d)];
        const rest = A.times(s).plus(r);
        const m = (s * a) / c;
        const R = rest.minus(B.times(m)).at("x", 0).n;
        // 괄호 앞에 쓰는 계수. 1은 쓰지 않는다.
        const by = (k: number) => (k === 1 ? "" : k === -1 ? "-" : `${k}`);
        return {
          branch:
            c === 1
              ? "먼저 나누게 되는 식의 일차항의 계수가 1"
              : "먼저 나누게 되는 식의 일차항의 계수가 1이 아님",
          slots: [A.tex, r, B.tex, s, B.tex, A.tex],
          answer: `$${m + R}$`,
          steps: [
            `$f(x)$를 $${A.tex}$로 나눈 몫을 다시 $${B.tex}$로 나눈 몫을 $T(x)$라 하면 첫째 몫은 $(${B.tex})T(x)${sgn(s)}$이다. 따라서 $f(x)=(${A.tex})(${B.tex})T(x)${s > 0 ? "+" : ""}${by(s)}(${A.tex})${sgn(r)}$이고, 뒤의 두 항을 정리하면 $${rest.tex}$이다.`,
            `이 일차식을 $${B.tex}$로 묶으면 $${rest.tex}=${by(m)}(${B.tex})${sgn(R)}$이므로 $f(x)=(${B.tex})\\{(${A.tex})T(x)${sgn(m)}\\}${sgn(R)}$이다.`,
            `그러므로 $${B.tex}$로 먼저 나눈 나머지는 $R=${R}$이고 몫은 $Q(x)=(${A.tex})T(x)${sgn(m)}$이다. $Q(x)$를 $${A.tex}$로 나눈 나머지는 $${m}$이므로 구하는 합은 $${m}${sgn(R)}=${m + R}$이다.`,
          ],
        };
      },
      check([A, r, B, s, D, G]) {
        need(same(E(B), E(D)) && same(E(A), E(G)));
        // f(x)는 하나로 정해지지 않는다. 조건에 맞는 세 식을 실제로 나누어 두 나머지가 같은지 본다.
        const seen = [poly([1]), poly([1, 4]), poly([1, -2, 5])].map((T) => {
          const f = plus(times(E(A), plus(times(E(B), T), E(s))), E(r));
          const [q, R] = divide(f, E(B));
          return [int(divide(q, E(A))[1]), int(R)];
        });
        const [m, R] = seen[0];
        need(seen.every((v) => v[0] === m && v[1] === R));
        return res(
          m + R,
          plus(times(E(A), E(s)), E(r)),
          eq("Q(x)", E(`(${A})T(x)+(${m})`)),
          eq("R", R),
          m,
        );
      },
    }),
    spec({
      key: "quotient-divides-exactly",
      format: "단답형",
      difficulty: "심화중",
      title: "몫이 나누어떨어지는 조건으로 정하는 두 계수",
      ability: "reasoning",
      plan: "몫을 문자로 놓고 두 조립제법의 마지막 수에서 식을 하나씩 얻는다.",
      why: "미지수가 둘인 표를 이어 쓰고 나머지와 나누어떨어짐의 조건을 연립해야 한다.",
      concepts: [2, 4],
      pre: [SYSTEM, EQUATION],
      prompt:
        "두 상수 $a$, $b$에 대하여 $x^3+ax^2+bx@$를 $@$로 나누었을 때의 나머지가 $@$이고, 그 몫은 $@$로 나누어떨어진다. $ab$의 값을 구하시오.",
      args: [
        [1, -2, -4, 10],
        [2, 1, -4, 3],
        [-1, 3, 2, 4],
        [3, -1, -5, 5],
        [-2, -1, 4, 6],
      ],
      make(k, h, m, r) {
        const [u, w] = [-(h + m), h * m];
        const [a, b, c] = [u - k, w - k * u, r - k * w];
        return {
          branch: bySign(k),
          slots: [sgn(c), L(k), r, L(h)],
          answer: `$${a * b}$`,
          steps: [
            `$${L(k)}$로 나누는 조립제법의 아래 줄을 $1$, $q$, $t$, $${r}$이라 하면 몫은 $x^2+qx+t$이다. 마지막 열에서 $${c}${add(k)}t=${r}$이므로 $t=${w}$이다.`,
            `몫 $x^2+qx${sgn(w)}$를 $${L(h)}$로 나누는 조립제법에서 아래 줄은 $1$, $q${sgn(h)}$, $${w}${add(h)}(q${sgn(h)})$이다. 나누어떨어지므로 마지막 수가 $0$이고 $q=${u}$이다.`,
            `첫째 표에서 $a${sgn(k)}=q$, $b${add(k)}q=t$이므로 $a=${a}$, $b=${b}$이다. 따라서 $ab=${a * b}$이다.`,
          ],
        };
      },
      check([c, A, r, B]) {
        const [k, h] = [rootOf(A), rootOf(B)];
        const f = E(`x^3+ax^2+bx${c}`);
        const g = plus(times(E(A), E("x^2+qx+t")), E(r));
        const rows = [...identity(minus(f, g)), put(E("x^2+qx+t"), "x", h)];
        need(k !== h);
        const [a, b, q, t] = solve(rows, ["a", "b", "q", "t"]).map((v) =>
          int(n(Number(v.n), Number(v.d))),
        );
        return res(a * b, eq("q", q), eq("t", t), eq("a", a), eq("b", b));
      },
    }),
    spec({
      key: "least-value-by-recentering",
      format: "서술형",
      difficulty: "심화중",
      title: "식을 고쳐 써서 구하는 사차식의 최솟값",
      ability: "problem_solving",
      plan: "조립제법을 거듭하여 짝수 차수의 항만 남기고 제곱의 성질로 최솟값을 정한다.",
      why: "사차식을 제곱의 합으로 바꾸는 꼴을 찾고 최솟값을 가지는 까닭을 밝혀야 한다.",
      concepts: [2, 4],
      pre: ["m3-02-03-c2", "m3-02-02-c5", "m2-02-01-c7"],
      prompt:
        "조립제법을 거듭 이용하여 $@$를 $@$에 대한 식으로 고치시오. 또 실수 $x$에 대하여 이 식의 최솟값과 그때의 $x$의 값을 차례로 구하고, 그 까닭을 서술하시오.",
      args: [
        [1, 2, 3],
        [2, 1, -5],
        [-1, 3, 4],
        [-2, 2, 1],
        [1, 5, -2],
      ],
      make(k, m, v) {
        const T = X.minus(k);
        const f = T.pow(4).plus(T.pow(2).times(m)).plus(v);
        const cs = [4, 3, 2, 1, 0].map((e) => f.at("x", e).n);
        const rows = [low(cs, k)];
        for (let i = 0; i < 3; i++) rows.push(low(rows[i].slice(0, -1), k));
        const t4 = `t^4${sgn(m)}t^2${sgn(v)}`;
        return {
          branch: bySign(k),
          slots: [f.tex, T.tex],
          answer: `$${v}$, $${k}$`,
          steps: [
            [
              run(cs, k, rows[0]),
              `왼쪽의 수와 첫 줄의 계수를 바르게 썼다.`,
              `주어진 식에서 $(${T.tex})^4$을 전개한 식을 빼어 차수를 낮추어도 된다.`,
              `빠진 항이 있는지 살피지 않고 계수를 썼다.`,
            ],
            `마지막 수를 빼고 남은 수로 되풀이하면 아래 줄은 차례로 ${rows
              .slice(1)
              .map((r) => `(${list(r)})`)
              .join(", ")}이다.`,
            [
              `각 줄의 마지막 수가 낮은 차수부터의 계수이고 끝에 남은 $1$이 가장 높은 차수의 계수이므로 $t=${T.tex}$로 놓으면 주어진 식은 $${t4}$이다.`,
              `각 줄의 마지막 수를 $t$에 대한 식의 계수로 읽으려 하였다.`,
              `$x=t${sgn(k)}$를 대입하고 전개하여 정리해도 된다.`,
              `나머지를 높은 차수의 계수부터 거꾸로 놓았다.`,
            ],
            [
              `$t$가 실수이면 $t^4$과 $t^2$은 모두 $0$ 이상이고, $t=0$일 때 함께 $0$이 된다. 따라서 이 식은 $t=0$일 때 가장 작은 값 $${v}$를 가진다.`,
              `두 거듭제곱이 $0$ 이상임을 밝혔다.`,
              `$t^2=s$로 놓고 $s\\ge 0$에서 이차식의 값을 살펴도 된다.`,
              `두 항이 함께 $0$이 되는 $t$가 있는지 확인하지 않았다.`,
            ],
            `$t=0$은 $x=${k}$일 때이므로 최솟값은 $${v}$이고 그때의 $x$의 값은 $${k}$이다.`,
          ],
        };
      },
      check([A, B]) {
        const f = E(A);
        const k = rootOf(B);
        const g = put(f, "x", E(`t+(${k})`));
        const c = range(0, 4).map((e) => int(coef(g, "t", e)));
        need(c[1] === 0 && c[3] === 0 && c[2] > 0 && c[4] > 0);
        return res(`$${c[0]}$, $${k}$`, int(divide(f, E(B))[1]), g, c[0]);
      },
    }),
    spec({
      key: "tables-with-the-same-last-row",
      format: "서술형",
      difficulty: "심화중",
      title: "아래 줄이 같은 두 조립제법",
      ability: "reasoning",
      plan: "한 표에서 아래 줄을 구하고 다른 표의 왼쪽의 수와 첫 줄을 거꾸로 정한다.",
      why: "아래 줄이 같다는 조건으로 두 표를 잇고 순방향과 역방향의 계산을 함께 써야 한다.",
      concepts: [1, 2],
      pre: [EQUATION],
      prompt:
        "두 삼차식 $f(x)=@$, $g(x)=@x^3@x^2+px+q$가 있다. $f(x)$를 $@$로 나누는 조립제법과 $g(x)$를 $x-k$로 나누는 조립제법에서 아래 줄의 네 수가 차례로 서로 같다. 상수 $k$, $p$, $q$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        [2, 4, 1, -1, 2, 3],
        [1, 2, 1, 3, -2, 1],
        [3, -2, 1, -4, 5, -2],
        [-1, 3, 2, 1, -3, 4],
        [-2, 1, 1, 0, 4, -5],
      ],
      make(a, u, ...cs) {
        const l = low(cs, a);
        const k = (l[1] - u) / l[0];
        const g = top(l, k);
        return {
          branch: bySign(k),
          slots: [C(cs).tex, cs[0], sgn(u), L(a)],
          answer: `$k=${k}$, $p=${g[2]}$, $q=${g[3]}$`,
          steps: [
            [
              `$f(x)$의 계수를 쓰는 표에서 ${run(cs, a, l)}`,
              `$f(x)$의 조립제법을 바르게 시작하였다.`,
              `$f(x)$를 직접 나누어 몫의 계수와 나머지를 구해도 된다.`,
              `빠진 항의 계수를 쓰지 않았다.`,
            ],
            `$g(x)$를 나누는 표의 아래 줄도 ${list(l)}이고, 두 식의 $x^3$의 계수가 같으므로 첫 열은 서로 맞는다.`,
            [
              `$x^2$의 계수의 열에서 $${u}${add(l[0])}k=${l[1]}$이므로 $k=${k}$이다.`,
              `$x^2$의 계수의 열에서 $k$에 대한 식을 세웠다.`,
              `$(x-k)$와 몫의 곱을 전개하여 $x^2$의 계수를 견주어도 된다.`,
              `두 표의 왼쪽의 수가 같다고 보았다.`,
            ],
            [
              `$x$의 계수의 열에서 $p${add(k * l[1])}=${l[2]}$이므로 $p=${g[2]}$이고, 마지막 열에서 $q${add(k * l[2])}=${l[3]}$이므로 $q=${g[3]}$이다.`,
              `아래 줄의 수에서 둘째 줄의 수를 빼는 식을 세웠다.`,
              `$(x-k)$와 몫의 곱에 나머지를 더하여 한꺼번에 구해도 된다.`,
              `둘째 줄의 수를 앞 열의 첫 줄의 수로 계산하였다.`,
            ],
            `따라서 $k=${k}$, $p=${g[2]}$, $q=${g[3]}$이다.`,
          ],
        };
      },
      check([F, l0, u, G]) {
        const [q, r] = divide(E(F), E(G));
        need(int(coef(q, "x", 2)) === int(l0));
        const [s, t] = [1, 0].map((e) => int(coef(q, "x", e)));
        const k = (s - int(u)) / int(l0);
        need(Number.isInteger(k) && k !== 0);
        const g = plus(times(poly([1, -k]), q), r);
        const [v, w] = [1, 0].map((e) => int(coef(g, "x", e)));
        return res(`$k=${k}$, $p=${v}$, $q=${w}$`, [s, t, int(r)], eq("k", k), [
          eq("p", v),
          eq("q", w),
        ]);
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "exact-twice-by-the-same-divisor",
      format: "객관식",
      difficulty: "심화상",
      title: "두 번 나누어떨어지게 하는 정수",
      ability: "reasoning",
      plan: "두 표를 이어 상수항을 제곱수와 정수의 곱으로 나타내고 제곱인 약수를 센다.",
      why: "거듭 나누어떨어지는 조건을 상수항의 약수 조건으로 바꾸고 거꾸로도 확인해야 한다.",
      concepts: [2, 4],
      pre: [DIVISORS, EXPAND],
      prompt:
        "두 정수 $a$, $b$에 대하여 $x^3+ax^2+bx+@$가 $x-k$로 나누어떨어지고, 그 몫도 $x-k$로 나누어떨어진다. 가능한 정수 $k$의 개수는?",
      args: [[12], [36], [16], [144], [50]],
      make(N) {
        const roots = range(1, N).filter((m) => N % (m * m) === 0);
        const r = 2 * roots.length;
        const both = roots.flatMap((m) => [m, -m]);
        return {
          branch: isSquare(N) ? "상수항이 제곱수" : "상수항이 제곱수가 아님",
          slots: [N],
          answer: `$${r}$`,
          steps: [
            `$x^3$의 계수가 $1$이므로 두 번 나눈 마지막 몫을 $x+m$으로 놓으면 주어진 식은 $(x-k)^2(x+m)$이다. 전개하면 $x^3+(m-2k)x^2+(k^2-2km)x+k^2m$이다.`,
            `$a=m-2k$에서 $m=a+2k$이므로 $m$도 정수이고, 상수항에서 $k^2m=${N}$이다. 따라서 $k^2$은 $${N}$의 약수이고, 가능한 $k$는 ${list(both)}이다.`,
            `거꾸로 이 가운데 어떤 $k$를 고르더라도 $m=\\dfrac{${N}}{k^2}$이 정수이므로 $a=m-2k$, $b=k^2-2km$도 정수가 되어 조건을 만족한다. 따라서 정수 $k$의 개수는 $${r}$이다.`,
          ],
          wrong: place(
            [
              [r / 2, "음의 정수를 빠뜨렸다."],
              [r - 2, "$k$가 $1$ 또는 $-1$인 경우를 빠뜨렸다."],
              [r - 1, "가능한 정수 하나를 빠뜨렸다."],
            ],
            [
              [
                2 * divisors(N).length,
                "한 번만 나누어떨어지는 조건으로 세었다.",
              ],
              [divisors(N).length, "$k$가 약수이기만 하면 된다고 보았다."],
              [r + 2, "제곱하여 약수가 되지 않는 수까지 세었다."],
              [r + 1, "$k=0$인 경우까지 세었다."],
              [r + 3, "제곱인 약수를 거듭 세었다."],
              [r + 4, "약수의 제곱근을 잘못 구했다."],
            ],
            (N / 2) % 4,
          ),
        };
      },
      check([N]) {
        const c = int(N);
        const all = range(-c, c).filter((k) => {
          if (!k || c % (k * k)) return false;
          const f = times(power(poly([1, -k]), 2), poly([1, c / (k * k)]));
          return at(f, "x", 0) === c;
        });
        return res(all.length, eq("k^2m", c), ...all);
      },
    }),
    spec({
      key: "integer-value-by-two-divisions",
      format: "객관식",
      difficulty: "심화상",
      title: "제곱식으로 나눈 값이 정수가 되는 자연수",
      ability: "reasoning",
      plan: "조립제법을 두 번 하여 나머지만 분수로 남기고 약수 조건으로 후보를 줄인다.",
      why: "두 번의 나눗셈을 정수의 조건으로 옮기고 필요한 조건과 실제 성립을 구별해야 한다.",
      concepts: [2, 4],
      pre: [DIVISORS, PUT],
      prompt:
        "$n>@$인 자연수 $n$에 대하여 $\\dfrac{@}{(@)^2}$의 값이 정수가 되도록 하는 $n$의 개수는?",
      args: [
        [1, 6, 1, 2],
        [1, 2, 2, 1],
        [3, 4, 1, 3],
        [2, 24, 1, 2],
        [2, 8, 2, 3],
      ],
      make(A, B, k, s) {
        const N = P.v("n");
        const D = N.minus(k);
        const f = D.pow(2).times(N.plus(s)).plus(D.times(A)).plus(B);
        const cs = [3, 2, 1, 0].map((e) => f.at("n", e).n);
        const one = low(cs, k);
        const two = low(one.slice(0, 3), k);
        const all = divisors(B);
        const good = all.filter((m) => (A * m + B) % (m * m) === 0);
        const bad = all.filter((m) => !good.includes(m));
        const r = good.length;
        const Am = A === 1 ? "m" : `${A}m`;
        return {
          branch: bad.length ? "버리는 후보가 있음" : "후보가 모두 맞음",
          slots: [k, f.tex, D.tex],
          answer: `$${r}$`,
          steps: [
            `분자의 계수로 ${run(cs, k, one)} 앞의 세 수로 한 번 더 하면 아래 줄의 수는 차례로 ${sums(one.slice(0, 3), two)}이다. 따라서 분자는 $(${D.tex})^2(${N.plus(s).tex})+${A === 1 ? "" : A}(${D.tex})+${B}$이다.`,
            `$${D.tex}=m$으로 놓으면 $m$은 자연수이고, $\\dfrac{${Am}+${B}}{m^2}$이 정수이면 된다. 이때 $${Am}+${B}$는 $m$의 배수이므로 $m$은 $${B}$의 약수인 ${list(all)} 가운데 하나이다.`,
            `차례로 확인하면 ${bad.length ? `$m$이 ${list(bad)}일 때에는 $${Am}+${B}$가 $m^2$의 배수가 아니고, ` : ""}$m$이 ${list(good)}일 때에는 $${Am}+${B}$가 $m^2$의 배수이다. 각각의 $m$에 대하여 $n=m+${k}$가 하나씩 정해지므로 $n$의 개수는 $${r}$이다.`,
          ],
          wrong: place(
            [
              [r - 1, "$m=1$인 경우를 빠뜨렸다."],
              [r - 2 || r + 5, "$m$이 짝수인 경우만 세었다."],
            ],
            [
              [all.length, "후보를 거꾸로 확인하지 않았다."],
              [2 * all.length, "음의 약수까지 세었다."],
              [r + 1, "후보 하나를 잘못 남겼다."],
              [r + 2, "후보 둘을 잘못 남겼다."],
              [r + 3, "분모를 제곱하지 않고 확인했다."],
              [r + 4, "약수가 아닌 수까지 세었다."],
            ],
            (A + s + 3) % 3,
          ),
        };
      },
      check([k, F, D]) {
        const [f, d] = [E(F), E(D)];
        need(rootOf(D, "n") === int(k));
        const all = range(int(k) + 1, 300).filter(
          (v) => at(f, "n", v) % at(d, "n", v) ** 2 === 0,
        );
        const [q, b] = divide(f, d, "n");
        const a = int(divide(q, d, "n")[1]);
        return res(all.length, int(b), a, E(`(${a})m+(${int(b)})`));
      },
    }),
    spec({
      key: "sum-of-recentered-coefficients",
      format: "단답형",
      difficulty: "심화상",
      title: "다른 일차식으로 거듭 나눈 나머지의 합",
      ability: "problem_solving",
      plan: "나머지와 마지막 몫의 합을 한 함숫값으로 읽어 새 조립제법을 하지 않고 구한다.",
      why: "거듭 나눈 결과를 하나의 식으로 묶고 합을 만드는 대입값을 스스로 찾아야 한다.",
      concepts: [2, 4],
      pre: [PUT, VALUE],
      prompt:
        "삼차식 $f(x)$를 $@$로 나누고, 그 몫을 다시 같은 식으로 나누는 일을 세 번 하였더니 나머지는 차례로 $@$, $@$, $@$, 마지막 몫은 $@$가 되었다. 같은 방법으로 $f(x)$를 $@$로 세 번 나눌 때 나오는 세 나머지와 마지막 몫의 합을 구하시오.",
      args: [
        [1, 4, 3, 2, 1, -1],
        [2, 1, -3, 4, 1, 3],
        [-1, 5, 2, -1, 2, 1],
        [1, -2, 6, 1, 1, 3],
        [-2, 3, 1, 5, 1, -4],
      ],
      make(k, d, c, b, a, h) {
        const [T, S] = [X.minus(k), X.minus(h)];
        const v = h + 1;
        const t = v - k;
        const r = a * t ** 3 + b * t * t + c * t + d;
        const aa = a === 1 ? "" : a;
        return {
          branch:
            t > 0 ? "대입한 일차식의 값이 양수" : "대입한 일차식의 값이 음수",
          slots: [T.tex, d, c, b, a, S.tex],
          answer: `$${r}$`,
          steps: [
            `첫째 몫과 둘째 몫을 차례로 대입하면 $f(x)=${aa}(${T.tex})^3${sgn(b)}(${T.tex})^2${sgn(c)}(${T.tex})${sgn(d)}$이다.`,
            `$${S.tex}$로 세 번 나눈 나머지를 차례로 $s$, $r$, $q$, 마지막 몫을 $p$라 하면 $f(x)=p(${S.tex})^3+q(${S.tex})^2+r(${S.tex})+s$이다. $${S.tex}=1$이 되는 $x=${v}$를 대입하면 $f(${v})=p+q+r+s$이므로 구하는 합은 $f(${v})$이다.`,
            `$x=${v}$일 때 $${T.tex}=${t}$이므로 $f(${v})=${a === 1 ? "" : `${a}\\times `}${wrap(t)}^3${mul(b, t)}^2${mul(c, t)}${sgn(d)}=${r}$이다.`,
          ],
        };
      },
      check([A, d, c, b, a, B]) {
        const f = plus(
          times(plus(times(plus(times(E(a), E(A)), E(b)), E(A)), E(c)), E(A)),
          E(d),
        );
        // 새 일차식으로 실제로 세 번 나누어 더한다.
        let q = f;
        let sum = 0;
        for (let i = 0; i < 3; i++) {
          const [next, r] = divide(q, E(B));
          sum += int(r);
          q = next;
        }
        const v = rootOf(B) + 1;
        return res(sum + int(q), f, eq(`f(${v})`, sum + int(q)));
      },
    }),
    spec({
      key: "sum-of-quotient-coefficients",
      format: "단답형",
      difficulty: "심화상",
      title: "차수가 높은 식의 몫의 계수의 합",
      ability: "reasoning",
      plan: "아래 줄의 수가 앞의 계수를 차례로 더한 것임을 보고 같은 수가 이어지는 개수를 센다.",
      why: "표를 모두 쓰지 않고 같은 수가 이어지는 규칙과 자리의 개수를 찾아야 한다.",
      concepts: [1, 2],
      pre: ["m2-01-05-c1", VALUE],
      prompt:
        "$x^{@}@x^{@}@$를 $x-1$로 나누었을 때의 몫의 모든 계수와 상수항의 합을 구하시오.",
      args: [
        [12, -3, 5, 4],
        [10, 2, 4, -7],
        [15, -4, 6, 1],
        [9, 5, 3, -2],
        [20, -2, 8, 5],
      ],
      make(m, a, k, c) {
        const s = m + a * k;
        const b = 1 + a;
        const r = b + c;
        return {
          branch: b < 0 ? "뒤쪽의 계수가 음수" : "뒤쪽의 계수가 양수",
          slots: [m, sgn(a), k, sgn(c)],
          answer: `$${s}$`,
          steps: [
            `왼쪽에 쓰는 수가 $1$이므로 둘째 줄에는 앞 열의 아래 줄의 수가 그대로 놓인다. 따라서 아래 줄의 수는 첫 줄의 계수를 처음부터 그 자리까지 더한 것이다.`,
            `첫 줄에서 $0$이 아닌 수는 $x^{${m}}$의 계수 $1$, $x^{${k}}$의 계수 $${a}$, 상수항 $${c}$뿐이다. 그러므로 아래 줄에는 $x^{${m}}$의 자리부터 $${m}-${k}=${m - k}$개의 수가 모두 $1$이고, $x^{${k}}$의 자리부터 $x$의 자리까지 $${k}$개의 수가 모두 $1${add(a)}=${b}$이다. 마지막 수는 나머지이므로 이를 $R$이라 하면 $R=${b}${add(c)}=${r}$이다.`,
            `몫의 계수와 상수항은 나머지를 뺀 $${m}$개의 수이므로 그 합은 $${m - k}\\times 1+${k}\\times ${wrap(b)}=${s}$이다.`,
          ],
        };
      },
      check([m, a, k, c]) {
        const [d, e] = [int(m), int(k)];
        need(d > e && e > 0);
        const cs = range(0, d).map((i) =>
          i === 0 ? 1 : i === d - e ? int(a) : i === d ? int(c) : 0,
        );
        // 몫과 x-1을 곱해 처음의 식이 되는 계수를 낮은 차수부터 정한다.
        const r = cs.reduce((u, v) => u + v, 0);
        const q: number[] = [];
        for (const i of range(0, d - 1))
          q.push((i ? q[i - 1] : 0) - (cs[d - i] - (i ? 0 : r)));
        need(q[d - 1] === 1);
        return res(
          q.reduce((u, v) => u + v, 0),
          eq("R", r),
          d - e,
          eq(`1${int(a) < 0 ? a : `+${int(a)}`}`, 1 + int(a)),
        );
      },
    }),
    spec({
      key: "same-remainder-for-three-divisors",
      format: "서술형",
      difficulty: "심화상",
      title: "세 일차식으로 나눈 나머지가 모두 같은 삼차식",
      ability: "reasoning",
      plan: "세 조립제법의 마지막 수를 문자로 구해 서로 빼고 계수를 차례로 정한다.",
      why: "세 조건을 문자로 된 표에서 얻어 연립하고 찾은 식이 조건을 모두 만족하는지 밝혀야 한다.",
      concepts: [1, 2],
      pre: [SYSTEM, PUT],
      prompt:
        "세 상수 $a$, $b$, $c$에 대하여 $x^3+ax^2+bx+c$를 $@$, $@$, $@$로 나누었을 때의 나머지가 모두 $@$이다. 조립제법을 이용하여 $a$, $b$, $c$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        [1, -1, 2, 5],
        [1, 2, -3, 4],
        [-1, -2, 1, 3],
        [1, 3, -2, -6],
        [2, -1, -2, 7],
      ],
      make(u, v, w, r) {
        const [a, b, c] = [-(u + v + w), u * v + v * w + w * u, r - u * v * w];
        const V = (s: string) => P.v(s);
        const R = (k: number) =>
          V("a")
            .times(k * k)
            .plus(V("b").times(k))
            .plus(V("c"))
            .plus(k ** 3);
        const cut = (s: number, t: number) =>
          R(s)
            .minus(R(t))
            .over(s - t);
        const f = C([1, a, b, c]);
        return {
          branch:
            a === 0
              ? "이차항이 없어짐"
              : a > 0
                ? "이차항의 계수가 양수"
                : "이차항의 계수가 음수",
          slots: [L(u), L(v), L(w), r],
          answer: `$a=${a}$, $b=${b}$, $c=${c}$`,
          steps: [
            `왼쪽에 $k$를 쓰는 조립제법에서 아래 줄은 차례로 $1$, $a+k$, $b+ak+k^2$, $c+bk+ak^2+k^3$이고, 마지막 수가 나머지이다.`,
            [
              `$k$에 $${u}$, $${v}$, $${w}$를 넣으면 세 나머지는 차례로 $${R(u).tex}$, $${R(v).tex}$, $${R(w).tex}$이고, 이 값이 모두 $${r}$이다.`,
              `세 나머지 가운데 하나를 $a$, $b$, $c$의 식으로 나타내었다.`,
              `조립제법을 세 번 따로 써서 마지막 수를 구해도 된다.`,
              `왼쪽에 쓰는 수의 부호를 반대로 하였다.`,
            ],
            [
              `첫째 식에서 둘째 식을 ${over(u - v)} $${cut(u, v).tex}=0$이고, 둘째 식에서 셋째 식을 ${over(v - w)} $${cut(v, w).tex}=0$이다. 두 식을 연립하여 풀면 $a=${a}$, $b=${b}$이다.`,
              `두 나머지의 차로 $c$를 없앤 식을 하나 얻었다.`,
              `나머지를 뺀 식이 세 일차식의 곱임을 이용하여 전개해도 된다.`,
              `$c$를 없앤 두 식 가운데 하나만 쓰고 값을 정하였다.`,
            ],
            [
              `첫째 나머지의 식에 대입하면 $c=${c}$이다. 이때 $${f.tex}=${prod([u, v, w])}${sgn(r)}$이므로 세 일차식으로 나눈 나머지는 모두 $${r}$이다.`,
              `구한 두 값을 대입하여 $c$에 대한 식을 세웠다.`,
              `구한 식으로 조립제법을 세 번 하여 나머지를 확인해도 된다.`,
              `구한 식이 세 조건을 모두 만족하는지 확인하지 않았다.`,
            ],
            `따라서 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
          ],
        };
      },
      check([A, B, D, r]) {
        const f = E("x^3+ax^2+bx+c");
        const ks = [A, B, D].map((g) => rootOf(g));
        const rows = ks.map((k) => put(f, "x", k));
        const [a, b, c] = solve(
          rows.map((s) => minus(s, E(r))),
          ["a", "b", "c"],
        ).map((v) => int(n(Number(v.n), Number(v.d))));
        return res(
          `$a=${a}$, $b=${b}$, $c=${c}$`,
          rows,
          [eq("a", a), eq("b", b)],
          [eq("c", c), plus(product(E(A), E(B), E(D)), E(r))],
        );
      },
    }),
    spec({
      key: "only-one-recentered-form",
      format: "서술형",
      difficulty: "심화상",
      title: "일차식의 거듭제곱으로 정리한 식이 하나뿐인 까닭",
      ability: "reasoning",
      plan: "정리한 식을 거듭 묶어 네 계수가 차례로 나머지임을 밝히고 조립제법으로 구한다.",
      why: "계산에 앞서 네 수가 나눗셈의 나머지로 하나씩 정해짐을 이어서 설명해야 한다.",
      concepts: [2, 4],
      pre: [COMMON, EXPAND],
      prompt:
        "$@$를 $a(@)^3+b(@)^2+c(@)+d$의 꼴로 나타내는 상수 $a$, $b$, $c$, $d$가 한 가지뿐인 까닭을 나눗셈의 몫과 나머지를 이용하여 설명하고, 네 수의 값을 구하시오.",
      args: [
        [1, 2, -3, 4, 1],
        [-1, 1, 5, -2, 3],
        [2, 3, -4, 1, 2],
        [-2, 1, 2, -6, 4],
        [3, 2, 1, -5, 7],
      ],
      make(k, ...cs) {
        const T = L(k);
        const one = low(cs, k);
        const two = low(one.slice(0, 3), k);
        const three = low(two.slice(0, 2), k);
        const [a, b, c, d] = [three[0], three[1], two[2], one[3]];
        return {
          branch: bySign(k),
          slots: [C(cs).tex, T, T, T],
          answer: `$a=${a}$, $b=${b}$, $c=${c}$, $d=${d}$`,
          steps: [
            [
              `주어진 꼴을 $(${T})\\{a(${T})^2+b(${T})+c\\}+d$로 묶으면 $d$는 상수이므로 처음의 식을 $${T}$로 나눈 나머지이고, 중괄호 안의 식은 그 몫이다. 나눗셈의 몫과 나머지는 하나로 정해지므로 $d$와 중괄호 안의 식도 하나로 정해진다.`,
              `$${T}$로 묶어 $d$가 나머지임을 밝혔다.`,
              `두 가지로 나타낸다고 놓고 두 식의 차의 최고차항을 살펴도 된다.`,
              `$d$가 하나로 정해지는 까닭을 쓰지 않았다.`,
            ],
            [
              `중괄호 안의 식도 $(${T})\\{a(${T})+b\\}+c$로 묶을 수 있으므로 $c$는 첫째 몫을 $${T}$로 나눈 나머지이다. 같은 까닭으로 $b$는 둘째 몫을 $${T}$로 나눈 나머지, $a$는 마지막 몫이다. 따라서 네 수는 한 가지뿐이다.`,
              `$c$도 같은 방법으로 하나로 정해짐을 설명하였다.`,
              `차수가 하나씩 낮아지는 과정을 한꺼번에 설명해도 된다.`,
              `첫째 나머지에 대해서만 설명하고 멈추었다.`,
            ],
            [
              `${run(cs, k, one)} 따라서 $d=${d}$이다.`,
              `첫째 조립제법을 바르게 시작하였다.`,
              `$x=${k}$를 대입하여 $d$의 값을 먼저 구해도 된다.`,
              `왼쪽에 쓰는 수의 부호를 반대로 하였다.`,
            ],
            [
              `앞의 세 수로 되풀이하면 아래 줄은 차례로 ${sums(one.slice(0, 3), two)}이므로 $c=${c}$이고, 다시 앞의 두 수로 되풀이하면 $${three[0]}$, $${two[1]}${add(three[1] - two[1])}=${three[1]}$이므로 $b=${b}$, $a=${a}$이다.`,
              `둘째 조립제법에서 $c$의 값을 구하였다.`,
              `주어진 꼴을 전개하여 계수를 견주어도 된다.`,
              `나머지까지 다음 조립제법의 첫 줄에 썼다.`,
            ],
            `따라서 $a=${a}$, $b=${b}$, $c=${c}$, $d=${d}$이다.`,
          ],
        };
      },
      check([F, A, B, D]) {
        need(same(E(A), E(B)) && same(E(B), E(D)));
        const g = put(E(F), "x", E(`t+(${rootOf(A)})`));
        const [d, c, b, a] = range(0, 3).map((e) => int(coef(g, "t", e)));
        return res(
          `$a=${a}$, $b=${b}$, $c=${c}$, $d=${d}$`,
          E("d"),
          E("c"),
          eq("d", d),
          [eq("c", c), eq("b", b), eq("a", a)],
        );
      },
    }),
  ],
};
function isSquare(v: number) {
  return Number.isInteger(Math.sqrt(v));
}
/** 근이 주어진 일차식의 곱 */
function prod(roots: readonly number[]) {
  return roots.map((r) => `(${L(r)})`).join("");
}
