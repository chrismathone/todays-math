/** HC10107 항등식 */
import {
  E,
  at,
  cells,
  coef,
  degree,
  eq,
  identity,
  int,
  ints,
  isNil,
  minus,
  n,
  need,
  plus,
  poly,
  power,
  product,
  put,
  range,
  rat,
  res,
  same,
  scale,
  show,
  times,
  total,
  trySolve,
  x,
} from "../check";
import { P, p, sgn, wrap } from "../mp";
import { spec, type HighLessonSpecs } from "../spec";
import { boxed, list, near, place, sign, tail } from "./kit";

const EXPAND = "m2-01-08-c1";
const VALUE = "m2-01-08-c3";
const PUT = "m2-01-08-c6";
const EQUATION = "m2-02-01-c3";
const SYSTEM = "m2-03-01-c5";
const SQUARE = "m3-02-02-c5";
const BY_FACTOR = "m3-03-01-c5";
const X = P.v("x");
const Y = P.v("y");
const V = (letter: string) => P.v(letter);
const C = (...cs: number[]) => P.coef(cs);
/** 계수가 정해지지 않은 다항식 */
const unknown = (letters: string) =>
  [...letters].reduce(
    (s, l, i) => plus(s, times(E(l), power(x, letters.length - 1 - i))),
    n(0),
  );

export const p07: HighLessonSpecs = {
  lesson: "HC10107",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "fill-the-blank",
      format: "객관식",
      difficulty: "기본",
      title: "항등식이 되도록 채우는 빈칸",
      ability: "understanding",
      plan: "좌변을 전개한 뒤 상수항을 뺀 나머지 항을 x로 묶는다.",
      why: "좌변을 정리하여 우변과 같은 꼴로 쓰면 된다.",
      concepts: [1, 3],
      pre: [EXPAND, "m3-02-02-c3"],
      prompt:
        "등식 $@=(\\square)x@$가 $x$에 대한 항등식이 되도록 할 때, $\\square$에 알맞은 식은?",
      args: [
        [2, 2, -3],
        [3, -1, 2],
        [-2, 5, 1],
        [-3, -3, 4],
        [1, 4, -2],
      ],
      make(a, b, m) {
        const squared = a === b;
        const head = squared ? `(x${sgn(a)})^2` : `(x${sgn(a)})(x${sgn(b)})`;
        const all = C(1, a + b + m, a * b);
        const f = X.plus(a + b + m);
        return {
          branch: squared ? "완전제곱식의 전개" : "두 일차식의 곱의 전개",
          slots: [`${head}${tail(X.times(m))}`, sgn(a * b)],
          answer: `$${f.tex}$`,
          steps: [
            `좌변을 전개하여 정리하면 $${all.tex}$이다.`,
            `상수항은 양변에서 서로 같으므로 $${all.minus(a * b).tex}=(\\square)x$이다. 좌변은 $x(${f.tex})$이므로 빈칸에 알맞은 식은 $${f.tex}$이다.`,
          ],
          wrong: [
            [
              X.plus(a + b).tex,
              "곱을 전개한 뒤에 남은 일차항을 더하지 않았다.",
            ],
            [X.plus(a + b - m).tex, "남은 일차항의 부호를 반대로 보았다."],
            [X.plus(m).tex, "곱을 전개할 때 생기는 일차항을 빠뜨렸다."],
            [X.plus(a * b + m).tex, "일차항의 계수를 두 수의 곱으로 썼다."],
            [X.plus(a + b + m + 1).tex, "덧셈을 잘못했다."],
          ],
        };
      },
      check([l, c]) {
        const f = E(l);
        need(at(f, "x", 0) === int(c));
        const [, b, a] = identity(f);
        return res(plus(times(a, x), b), f);
      },
    }),
    spec({
      key: "which-identities",
      format: "객관식",
      difficulty: "기본",
      title: "항등식 가려내기",
      ability: "understanding",
      plan: "세 등식의 좌변을 정리하여 우변과 계수를 견준다.",
      why: "양변을 정리하여 같은 식인지 살피는 일을 세 번 하면 된다.",
      concepts: [1],
      pre: [EXPAND, EQUATION],
      prompt:
        "<보기>에서 $x$에 대한 항등식인 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $@=@$\nㄴ. $@=@$\nㄷ. $@=@$",
      args: [
        [
          ["(x+1)^2", "x^2+2x+1", "x^2+1"],
          ["(x+2)(x-2)", "x^2-4", "x^2-4"],
          ["2(x-1)+3", "2x+1", "2x+1"],
        ],
        [
          ["x(x+3)-x", "x^2+2x", "x^2+2x"],
          ["(x-3)^2", "x^2-6x+9", "x^2-9"],
          ["4x-2-x", "3x-2", "x+4"],
        ],
        [
          ["(x+1)(x+2)", "x^2+3x+2", "x^2+2x+3"],
          ["(x-1)^2+2x", "x^2+1", "x^2+1"],
          ["3(x+1)+2x", "5x+3", "2x+9"],
        ],
        [
          ["4(x+1)-x", "3x+4", "3x+4"],
          ["(x+4)^2-16", "x^2+8x", "x^2+8x"],
          ["x(x-2)", "x^2-2x", "x^2-2"],
        ],
        [
          ["(2x+1)(x-1)", "2x^2-x-1", "2x^2-x-1"],
          ["(x-2)^2", "x^2-4x+4", "x^2-2x+4"],
          ["(x+3)^2-6x", "x^2+9", "x^2+9"],
        ],
      ],
      make(...rows) {
        const ok = rows.map(([, a, b]) => p(a).eq(p(b)));
        const why = rows.map(([, a, b], i) =>
          ok[i]
            ? `좌변을 정리한 $${a}$가 우변과 같은 식임을 확인하지 않았다.`
            : `$${a}$와 $${b}$를 같은 식으로 보았다.`,
        );
        return {
          branch:
            ok.filter(Boolean).length > 1 ? "옳은 것이 둘" : "옳은 것이 하나",
          slots: rows.flatMap(([l, , r]) => [l, r]),
          steps: rows.map(
            ([, a, b], i) =>
              `${"ㄱㄴㄷ"[i]}의 좌변을 정리하면 $${a}$이고 우변은 $${b}$이다. ${ok[i] ? "두 식의 계수가 모두 같으므로 항등식이다." : "두 식에 서로 다른 계수가 있으므로 항등식이 아니다."}`,
          ),
          ...boxed(ok, [why[0], why[1], why[2]]),
        };
      },
      check(slots) {
        const s = slots.map((v) => E(v));
        const ok = [0, 1, 2].filter((i) => same(s[2 * i], s[2 * i + 1]));
        return res(ok.map((i) => "ㄱㄴㄷ"[i]).join(", "), ...s);
      },
    }),
    spec({
      key: "all-coefficients-zero",
      format: "단답형",
      difficulty: "기본",
      title: "항상 0이 되는 일차식",
      ability: "calculation",
      plan: "일차항의 계수와 상수항을 각각 0으로 놓는다.",
      why: "항등식의 성질을 한 번 적용하면 된다.",
      concepts: [1],
      pre: [EQUATION],
      prompt:
        "등식 $(a@)x+b@=0$이 $x$의 값에 관계없이 항상 성립할 때, 상수 $a$, $b$에 대하여 $ab$의 값을 구하시오.",
      args: [
        [-3, 5],
        [2, 7],
        [-4, -6],
        [5, -1],
        [-8, 3],
      ],
      make(s, t) {
        return {
          branch: s * t > 0 ? "두 상수의 부호가 같음" : "두 상수의 부호가 다름",
          slots: [sgn(s), sgn(t)],
          answer: `$${s * t}$`,
          steps: [
            `$x$의 값에 관계없이 항상 성립하므로 $x$에 대한 항등식이고, 일차항의 계수와 상수항이 모두 $0$이어야 한다.`,
            `$a${sgn(s)}=0$, $b${sgn(t)}=0$에서 $a=${-s}$, $b=${-t}$이므로 $ab=${s * t}$이다.`,
          ],
        };
      },
      check([s, t]) {
        const [a, b] = ints(identity(E(`(a${s})x+b${t}`)), ["a", "b"]);
        return res(a * b, eq("a", a), eq("b", b));
      },
    }),
    spec({
      key: "value-does-not-change",
      format: "단답형",
      difficulty: "기본",
      title: "값이 일정한 식",
      ability: "understanding",
      plan: "식을 정리하여 x가 든 항의 계수를 모두 0으로 놓는다.",
      why: "값이 일정하다는 말을 계수의 조건으로 옮기면 바로 풀린다.",
      concepts: [1, 3],
      pre: ["m2-01-07-c3"],
      prompt:
        "식 $ax^2@x@-(@x^2+bx)$의 값이 $x$의 값에 관계없이 항상 $c$일 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값을 구하시오.",
      args: [
        [3, 7, 2],
        [-5, 4, 3],
        [2, -9, 4],
        [-4, -1, 6],
        [6, 3, 5],
      ],
      make(m, c, a) {
        return {
          branch: sign(m, "일차항의 계수"),
          slots: [sgn(m), sgn(c), a],
          answer: `$${a + m + c}$`,
          steps: [
            `주어진 식을 정리하면 $(a-${a})x^2+(${m}-b)x${sgn(c)}$이다.`,
            `$x$의 값에 관계없이 값이 일정하므로 $x^2$의 계수와 $x$의 계수가 모두 $0$이고, 그때의 값은 상수항이다. 따라서 $a=${a}$, $b=${m}$, $c=${c}$이고 $a+b+c=${a + m + c}$이다.`,
          ],
        };
      },
      check([m, c, a2]) {
        const f = E(`ax^2${m}x${c}-(${a2}x^2+bx)-c`);
        const [a, b, c0] = ints(identity(f), ["a", "b", "c"]);
        return res(a + b + c0, eq("a", a), eq("b", b), eq("c", c0));
      },
    }),
    spec({
      key: "two-ways-to-find-constants",
      format: "서술형",
      difficulty: "기본",
      title: "계수를 견주는 방법과 수를 대입하는 방법",
      ability: "calculation",
      plan: "우변을 전개하여 계수를 견주고, 다시 두 수를 대입하여 같은 값을 얻는다.",
      why: "두 가지 기본 방법을 차례로 적용하면 된다.",
      concepts: [1, 2],
      pre: [EXPAND, EQUATION],
      prompt:
        "등식 $@=a(@)+b$가 $x$에 대한 항등식이다. 양변의 계수를 비교하는 방법과 $x$에 수를 대입하는 방법으로 각각 상수 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        [2, 5, 1],
        [3, -4, -2],
        [-2, 7, 3],
        [5, 1, -1],
        [4, -9, 2],
      ],
      make(m, c, h) {
        const f = C(m, c);
        const T = X.minus(h);
        const b = m * h + c;
        const right = V("a").times(-h).plus(V("b"));
        return {
          branch: sign(h, "일차식이 0이 되는 값"),
          slots: [f.tex, T.tex],
          answer: `$a=${m}$, $b=${b}$`,
          steps: [
            `우변을 전개하면 $a(${T.tex})+b=ax+(${right.tex})$이다.`,
            [
              `양변의 일차항의 계수와 상수항을 각각 비교하면 $a=${m}$, $${right.tex}=${c}$이므로 $b=${b}$이다.`,
              `두 계수 가운데 하나를 바르게 비교하였다.`,
              `좌변을 $${m}(${T.tex})${sgn(b)}$로 고쳐 바로 비교해도 된다.`,
              `우변을 전개하지 않고 $b=${c}$로 썼다.`,
            ],
            [
              `이번에는 $x=${h}$를 대입하면 우변의 $a(${T.tex})$가 $0$이 되므로 $b=${m}\\times ${wrap(h)}${sgn(c)}=${b}$이다.`,
              `한 문자가 없어지는 $x$의 값을 골랐다.`,
              `$x=0$과 $x=1$을 대입하여 연립해도 된다.`,
              `좌변에는 $x=${h}$를 대입하지 않았다.`,
            ],
            [
              `$x=${h + 1}$을 대입하면 $a+b=${m}\\times ${wrap(h + 1)}${sgn(c)}=${b + m}$이므로 $a=${m}$이다.`,
              `또 다른 수를 대입하여 $a$에 대한 식을 세웠다.`,
              `다른 수를 대입해도 같은 값을 얻는다.`,
              `앞에서 구한 $b$의 값을 쓰지 않았다.`,
            ],
            `두 방법으로 구한 값은 모두 $a=${m}$, $b=${b}$이다.`,
          ],
        };
      },
      check([f, t]) {
        const g = times(E("a"), E(t));
        const [a, b] = ints(identity(minus(E(f), plus(g, E("b")))), ["a", "b"]);
        const h = -at(E(t), "x", 0);
        need(at(E(f), "x", h) === b);
        return res(
          `$a=${a}$, $b=${b}$`,
          [eq("a", a), eq("b", b), coef(plus(g, E("b")), "x", 0)],
          [eq("x", h), eq("b", b)],
          [eq("x", h + 1), eq("a+b", at(E(f), "x", h + 1))],
        );
      },
    }),
    spec({
      key: "holds-at-two-values-only",
      format: "서술형",
      difficulty: "기본",
      title: "두 값에서 성립하는 등식",
      ability: "reasoning",
      plan: "두 값에서는 성립하지만 다른 값에서는 성립하지 않음을 보인다.",
      why: "몇 개의 값에서 성립하는 것과 항상 성립하는 것을 구별하면 된다.",
      concepts: [1],
      pre: [VALUE],
      prompt:
        "등식 $@=@$는 $x=@$일 때와 $x=@$일 때 모두 성립한다. 이 사실만으로 이 등식을 $x$에 대한 항등식이라고 할 수 없는 까닭을 서술하고, $x=@$일 때의 좌변과 우변의 값을 차례로 구하시오.",
      args: [
        [1, 2, 3, -1, 4],
        [-1, 2, 2, 5, 3],
        [1, -3, 4, 1, 2],
        [2, 4, -1, 6, 1],
        [-2, 3, 5, -4, 1],
      ],
      make(u, v, m, c, w) {
        const r = C(m, c);
        const l = r.plus(X.minus(u).times(X.minus(v)));
        const g = (f: P, k: number) => f.put("x", k).n;
        return {
          branch: g(l, w) > g(r, w) ? "좌변의 값이 더 큼" : "우변의 값이 더 큼",
          slots: [l.tex, r.tex, u, v, w],
          answer: `$${g(l, w)}$, $${g(r, w)}$`,
          steps: [
            `항등식은 $x$에 어떤 값을 대입하여도 항상 성립하는 등식이다.`,
            [
              `$x=${u}$일 때 양변의 값은 모두 $${g(r, u)}$이고, $x=${v}$일 때 양변의 값은 모두 $${g(r, v)}$이다.`,
              `주어진 두 값을 양변에 대입하여 등식이 성립함을 확인하였다.`,
              `두 변의 차에 두 값을 대입하여 $0$이 됨을 보여도 된다.`,
              `한쪽 변에만 값을 대입하였다.`,
            ],
            [
              `그러나 $x=${w}$일 때 좌변의 값은 $${g(l, w)}$이고 우변의 값은 $${g(r, w)}$이므로 등식이 성립하지 않는다.`,
              `$x=${w}$일 때 한쪽 변의 값을 바르게 구하였다.`,
              `양변의 $x^2$의 계수가 서로 다름을 써도 된다.`,
              `계산한 두 값이 다른데도 성립한다고 하였다.`,
            ],
            `등식이 성립하지 않는 $x$의 값이 하나라도 있으면 항등식이 아니다.`,
            `따라서 몇 개의 값에서 성립한다는 사실만으로는 항등식이라고 할 수 없고, $x=${w}$일 때의 좌변과 우변의 값은 차례로 $${g(l, w)}$, $${g(r, w)}$이다.`,
          ],
        };
      },
      check([l, r, u, v, w]) {
        const [f, g] = [E(l), E(r)];
        const [a, b, c] = [int(u), int(v), int(w)];
        need(a !== b && !same(f, g));
        for (const k of [a, b]) need(at(f, "x", k) === at(g, "x", k));
        const [s, t] = [at(f, "x", c), at(g, "x", c)];
        need(s !== t);
        return res(
          `$${s}$, $${t}$`,
          [at(f, "x", a), at(f, "x", b), eq("x", a), eq("x", b)],
          [s, t, eq("x", c)],
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "undo-a-substitution",
      format: "객관식",
      difficulty: "응용",
      title: "문자를 바꾸어 되찾는 다항식",
      ability: "reasoning",
      plan: "모든 x에서 성립하므로 x 대신 일차식을 대입하여 f(x)를 만든다.",
      why: "어떤 식을 대입해야 하는지 정한 뒤 전개하여 정리해야 한다.",
      concepts: [1],
      pre: [PUT, EXPAND],
      prompt:
        "다항식 $f(x)$가 모든 실수 $x$에 대하여 $f(@)=@$를 만족시킬 때, $f(x)$는?",
      args: [
        [1, 1, 3, -2],
        [-2, 1, -1, 4],
        [2, 2, 5, 1],
        [-1, 3, -2, 5],
        [3, 1, 4, -6],
      ],
      make(h, a, b, c) {
        const g = C(a, b, c);
        const T = X.minus(h);
        const f = g.put("x", T);
        const aa = a === 1 ? "" : a;
        return {
          branch: sign(h, "더한 수"),
          slots: [X.plus(h).tex, g.tex],
          answer: `$${f.tex}$`,
          steps: [
            `모든 실수 $x$에 대하여 성립하는 등식이므로 $x$ 대신 $${T.tex}$를 대입하여도 성립한다.`,
            `이때 좌변은 $f(x)$가 되므로 $f(x)=${aa}(${T.tex})^2${sgn(b)}(${T.tex})${sgn(c)}=${f.tex}$이다.`,
          ],
          wrong: [
            [g.put("x", X.plus(h)).tex, "대입할 식의 부호를 반대로 하였다."],
            [
              T.pow(2).times(a).plus(X.times(b)).plus(c).tex,
              "이차항에만 대입하고 일차항은 그대로 두었다.",
            ],
            [
              X.pow(2).times(a).plus(T.times(b)).plus(c).tex,
              "일차항에만 대입하고 이차항은 그대로 두었다.",
            ],
            [g.minus(h).tex, "식 전체에서 수를 빼면 된다고 보았다."],
            [f.plus(1).tex, "상수항을 잘못 정리했다."],
          ],
        };
      },
      check([t, g]) {
        const h = at(E(t), "x", 0);
        need(same(E(t), plus(x, n(h))));
        const f = put(E(g), "x", plus(x, n(-h)));
        need(same(put(f, "x", E(t)), E(g)));
        return res(f, eq("f(x)", f));
      },
    }),
    spec({
      key: "constant-ratio",
      format: "객관식",
      difficulty: "응용",
      title: "값이 일정한 분수식",
      ability: "problem_solving",
      plan: "일정한 값을 한 문자로 놓고 분모를 곱한 항등식의 계수를 견준다.",
      why: "일정한 값을 새 문자로 놓아 항등식으로 바꾸는 단계가 필요하다.",
      concepts: [1, 3],
      pre: [EQUATION],
      prompt:
        "분모가 $0$이 되지 않는 모든 실수 $x$에 대하여 $\\dfrac{ax@}{@}$의 값이 항상 일정할 때, 상수 $a$의 값은?",
      args: [
        [2, -3, -2],
        [3, 2, 4],
        [5, -1, 3],
        [4, 3, -3],
        [2, 5, 3],
      ],
      make(m, c, k) {
        const D = C(m, c);
        const a = m * k;
        return {
          branch: sign(k, "일정한 값"),
          slots: [sgn(c * k), D.tex],
          answer: `$${a}$`,
          steps: [
            `일정한 값을 $k$라 하면 $ax${sgn(c * k)}=k(${D.tex})$이고, 이 등식은 $x$에 대한 항등식이다.`,
            `상수항을 비교하면 $${c * k}=${c}k$이므로 $k=${k}$이다. 일차항의 계수를 비교하면 $a=${m}k=${a}$이다.`,
          ],
          wrong: [
            [k, "일정한 값을 그대로 답했다."],
            [-a, "상수항을 비교할 때 부호를 잘못 보았다."],
            [m, "분자와 분모의 일차항의 계수가 같다고 보았다."],
            [c * k, "분자의 상수항과 계수가 같다고 보았다."],
            ...near(a, "일차항의 계수를 비교하는 곱셈을 잘못했다."),
          ],
        };
      },
      check([c, d]) {
        const D = E(d);
        const f = minus(E(`ax${c}`), times(E("k"), D));
        const [a, k] = ints(identity(f), ["a", "k"]);
        return res(a, eq("k", k), times(E("k"), D));
      },
    }),
    spec({
      key: "identity-in-two-letters",
      format: "단답형",
      difficulty: "응용",
      title: "두 문자에 대한 항등식의 계수",
      ability: "calculation",
      plan: "좌변을 x와 y로 묶어 두 문자의 계수를 각각 비교한다.",
      why: "두 문자로 정리한 뒤 연립방정식으로 이어야 한다.",
      concepts: [4, 3],
      pre: [SYSTEM, EXPAND],
      prompt:
        "등식 $a(@)+b(@)=@$가 $x$, $y$에 대한 항등식일 때, 상수 $a$, $b$에 대하여 $ab$의 값을 구하시오.",
      args: [
        [1, -2, 3, 2],
        [2, -1, -1, 4],
        [3, 1, 2, -5],
        [-1, 4, 5, 1],
        [-3, 2, -2, 3],
      ],
      make(s, t, a, b) {
        const [A, B] = [X.plus(Y.times(s)), X.plus(Y.times(t))];
        const f = A.times(a).plus(B.times(b));
        const g = V("a").times(s).plus(V("b").times(t));
        return {
          branch: a * b > 0 ? "두 상수의 부호가 같음" : "두 상수의 부호가 다름",
          slots: [A.tex, B.tex, f.tex],
          answer: `$${a * b}$`,
          steps: [
            `좌변을 $x$, $y$에 대하여 정리하면 $(a+b)x+(${g.tex})y$이다.`,
            `$x$, $y$에 대한 항등식이므로 $x$의 계수와 $y$의 계수를 각각 비교하면 $a+b=${a + b}$, $${g.tex}=${s * a + t * b}$이다. 두 식을 연립하여 풀면 $a=${a}$, $b=${b}$이므로 $ab=${a * b}$이다.`,
          ],
        };
      },
      check([A, B, F]) {
        const f = plus(times(E("a"), E(A)), times(E("b"), E(B)));
        const [a, b] = ints(cells(minus(f, E(F)), ["x", "y"]), ["a", "b"]);
        return res(a * b, eq("a", a), eq("b", b), coef(f, "y", 1));
      },
    }),
    spec({
      key: "replace-x-by-minus-x",
      format: "단답형",
      difficulty: "응용",
      title: "부호를 바꾼 식과 연립하기",
      ability: "problem_solving",
      plan: "x 대신 -x를 대입한 식을 하나 더 얻어 두 식을 연립한다.",
      why: "주어진 등식에서 새 등식을 만들어 두 식으로 하나를 없애야 한다.",
      concepts: [1],
      pre: [PUT, SYSTEM],
      prompt:
        "다항식 $f(x)$가 모든 실수 $x$에 대하여 $f(x)+@f(-x)=@$를 만족시킬 때, $f(@)$의 값을 구하시오.",
      args: [
        [2, 1, 2, 3, 2],
        [3, 1, -1, 2, 3],
        [2, 2, -3, -1, 1],
        [3, -1, 2, 5, 2],
        [2, 1, 4, -2, -1],
      ],
      make(k, a, b, c, v) {
        const f = C(a, b, c);
        const flip = (g: P) => g.put("x", X.times(-1));
        const g = f.plus(flip(f).times(k));
        const r = f.put("x", v).n;
        const all = f.times(k * k - 1);
        return {
          branch: sign(v, "대입하는 값"),
          slots: [k, g.tex, v],
          answer: `$${r}$`,
          steps: [
            `모든 실수 $x$에 대하여 성립하므로 $x$ 대신 $-x$를 대입하면 $f(-x)+${k}f(x)=${flip(g).tex}$이다.`,
            `이 식의 양변에 $${k}$를 곱한 식에서 주어진 식을 빼면 $f(-x)$가 없어져 $${k * k - 1}f(x)=${all.tex}$이므로 $f(x)=${f.tex}$이다.`,
            `따라서 $f(${v})=${r}$이다.`,
          ],
        };
      },
      check([k, G, v]) {
        const f = unknown("pqr");
        const minusX = scale(x, -1);
        const s = plus(f, scale(put(f, "x", minusX), int(k)));
        const cs = ints(identity(minus(s, E(G))), ["p", "q", "r"]);
        const g = poly(cs);
        const r = at(g, "x", int(v));
        return res(r, put(E(G), "x", minusX), eq("f(x)", g), eq(`f(${v})`, r));
      },
    }),
    spec({
      key: "from-three-values",
      format: "서술형",
      difficulty: "응용",
      title: "세 함숫값으로 정하는 이차식",
      ability: "problem_solving",
      plan: "괄호가 0이 되는 값부터 대입하여 세 상수를 차례로 정한다.",
      why: "대입하는 차례를 정해 상수를 하나씩 구하고 전개까지 해야 한다.",
      concepts: [2],
      pre: [VALUE, EXPAND],
      prompt:
        "세 상수 $a$, $b$, $c$에 대하여 $f(x)=a(@)(@)+b(@)+c$이고, $f(@)=@$, $f(@)=@$, $f(@)=@$이다. 다항식 $f(x)$를 내림차순으로 정리하여 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 2, 3, 2, -1, 4],
        [-1, 1, 2, 1, 3, -2],
        [2, 3, 4, -1, 2, 5],
        [1, -2, 2, 2, 3, -1],
        [-2, -1, 1, 1, -4, 3],
      ],
      make(u, v, w, a, b, c) {
        const [S, T] = [X.minus(u), X.minus(v)];
        const f = S.times(T).times(a).plus(S.times(b)).plus(c);
        const g = (k: number) => f.put("x", k).n;
        const lead = (coefficient: number, letter: string) =>
          V(letter).times(coefficient).tex;
        return {
          branch: sign(a, "이차항의 계수"),
          slots: [S.tex, T.tex, S.tex, u, g(u), v, g(v), w, g(w)],
          answer: `$${f.tex}$`,
          steps: [
            [
              `$x=${u}$를 대입하면 앞의 두 항이 모두 $0$이 되므로 $c=${c}$이다.`,
              `두 항이 없어지는 $x$의 값을 찾아 대입하였다.`,
              `세 값을 모두 대입하여 얻은 세 식을 연립해도 된다.`,
              `$f(${u})$의 값을 $a$나 $b$의 값으로 보았다.`,
            ],
            [
              `$x=${v}$를 대입하면 첫째 항이 $0$이 되므로 $${lead(v - u, "b")}${sgn(c)}=${g(v)}$이고, $b=${b}$이다.`,
              `$b$만 남는 $x$의 값을 대입하여 식을 세웠다.`,
              `$x=${v}$일 때의 값에서 $x=${u}$일 때의 값을 빼어 구해도 된다.`,
              `$${S.tex}$에 $x=${v}$를 대입한 값을 곱하지 않았다.`,
            ],
            [
              `$x=${w}$를 대입하면 $${lead((w - u) * (w - v), "a")}${sgn(b * (w - u))}${sgn(c)}=${g(w)}$이므로 $a=${a}$이다.`,
              `앞에서 구한 두 상수를 넣어 $a$에 대한 식을 세웠다.`,
              `구한 $b$, $c$를 먼저 대입하여 정리한 식에 넣어도 된다.`,
              `둘째 항의 값을 빠뜨렸다.`,
            ],
            `따라서 $f(x)=${a === 1 ? "" : a === -1 ? "-" : a}(${S.tex})(${T.tex})${b === 1 ? "+" : b === -1 ? "-" : sgn(b)}(${S.tex})${sgn(c)}$이다.`,
            `이를 전개하여 정리하면 $f(x)=${f.tex}$이다.`,
          ],
        };
      },
      check([A, B, D, u, r, v, s, w, t]) {
        const f = total(
          product(E("a"), E(A), E(B)),
          times(E("b"), E(D)),
          E("c"),
        );
        const rows = [
          [u, r],
          [v, s],
          [w, t],
        ].map(([k, m]) => minus(put(f, "x", int(k)), E(m)));
        const [a, b, c] = ints(rows, ["a", "b", "c"]);
        const g = [a, b, c].reduce((q, k, i) => put(q, "abc"[i], k), f);
        return res(
          g,
          [eq("c", c), eq("x", int(u))],
          [eq("b", b), eq("x", int(v))],
          [eq("a", a), eq("x", int(w))],
        );
      },
    }),
    spec({
      key: "square-of-a-linear-expression",
      format: "서술형",
      difficulty: "응용",
      title: "완전제곱식과 같은 이차식",
      ability: "reasoning",
      plan: "좌변을 전개하여 세 계수를 비교하고 양수라는 조건으로 하나를 고른다.",
      why: "제곱에서 나온 두 값 가운데 조건에 맞는 것을 고르고 나머지를 이어 구해야 한다.",
      concepts: [3],
      pre: [SQUARE, "m3-01-01-c1"],
      prompt:
        "양수 $a$와 두 상수 $b$, $c$에 대하여 등식 $(ax+b)^2=@+c$가 $x$에 대한 항등식이다. $a$, $b$, $c$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        [2, 3],
        [3, -2],
        [5, 1],
        [4, -3],
        [3, 5],
      ],
      make(a, b) {
        const f = C(a * a, 2 * a * b, 0);
        return {
          branch: sign(b, "좌변의 상수항"),
          slots: [f.tex],
          answer: `$a=${a}$, $b=${b}$, $c=${b * b}$`,
          steps: [
            `좌변을 전개하면 $a^2x^2+2abx+b^2$이다.`,
            [
              `이차항의 계수를 비교하면 $a^2=${a * a}$이고, $a$는 양수이므로 $a=${a}$이다.`,
              `이차항의 계수를 비교한 식을 세웠다.`,
              `우변의 이차항이 $(${a}x)^2$임을 이용해도 된다.`,
              `$a$가 양수라는 조건을 쓰지 않아 두 값을 모두 답하였다.`,
            ],
            [
              `일차항의 계수를 비교하면 $2ab=${2 * a * b}$이므로 $${2 * a}b=${2 * a * b}$에서 $b=${b}$이다.`,
              `일차항의 계수를 비교한 식을 세웠다.`,
              `$2\\times ${a}x\\times b$가 일차항과 같음을 써도 된다.`,
              `일차항의 계수를 $ab$로 보았다.`,
            ],
            `상수항을 비교하면 $c=b^2=${b * b}$이다.`,
            `따라서 $a=${a}$, $b=${b}$, $c=${b * b}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const [c0, c1, c2] = [0, 1, 2].map((e) => int(coef(f, "x", e)));
        need(c0 === 0 && c2 > 0);
        const a = Math.sqrt(c2);
        const b = c1 / (2 * a);
        need(Number.isInteger(a) && Number.isInteger(b));
        const all = power(poly([a, b]), 2);
        need(same(minus(all, f), n(b * b)));
        return res(
          `$a=${a}$, $b=${b}$, $c=${b * b}$`,
          [eq("a^2", c2), eq("a", a)],
          [eq("2ab", c1), eq("b", b)],
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "square-of-a-quadratic",
      format: "객관식",
      difficulty: "심화하",
      title: "이차식의 제곱이 되는 사차식",
      ability: "reasoning",
      plan: "높은 차수의 계수부터 비교하여 이차식을 정하고 나머지 계수를 되돌려 구한다.",
      why: "네 미지수를 정할 차례를 찾아 앞에서 구한 값을 계속 이어 써야 한다.",
      concepts: [3],
      pre: ["m3-02-01-c3", EQUATION],
      prompt:
        "등식 $@+px+q=(x^2+ax+b)^2$이 $x$에 대한 항등식일 때, 상수 $p$, $q$에 대하여 $p+q$의 값은?",
      args: [
        [2, -1],
        [1, 3],
        [-3, 1],
        [-1, -2],
        [4, 2],
      ],
      make(a, b) {
        const lead = X.pow(4)
          .plus(X.pow(3).times(2 * a))
          .plus(X.pow(2).times(a * a + 2 * b));
        const [s, t] = [2 * a * b, b * b];
        return {
          branch: sign(b, "이차식의 상수항"),
          slots: [lead.tex],
          answer: `$${s + t}$`,
          steps: [
            `우변을 전개하여 정리하면 $x^4+2ax^3+(a^2+2b)x^2+2abx+b^2$이다.`,
            `$x^3$의 계수를 비교하면 $2a=${2 * a}$이므로 $a=${a}$이다. $x^2$의 계수를 비교하면 $a^2+2b=${a * a + 2 * b}$이므로 $b=${b}$이다.`,
            `$x$의 계수와 상수항을 비교하면 $p=2ab=${s}$, $q=b^2=${t}$이므로 $p+q=${s + t}$이다.`,
          ],
          wrong: [
            [a * b + t, "일차항의 계수에서 $2$배를 빠뜨렸다."],
            [s - t, "상수항의 부호를 반대로 보았다."],
            [s, "상수항을 더하지 않았다."],
            [s + b, "상수항을 제곱하지 않았다."],
            ...near(s + t, "이차항의 계수를 비교하는 계산을 잘못했다."),
          ],
        };
      },
      check([F]) {
        const f = E(F);
        need(int(coef(f, "x", 4)) === 1 && isNil(coef(f, "x", 1)));
        const a = int(coef(f, "x", 3)) / 2;
        const b = (int(coef(f, "x", 2)) - a * a) / 2;
        need(Number.isInteger(a) && Number.isInteger(b));
        const rest = minus(power(poly([1, a, b]), 2), f);
        const [q, s] = [0, 1].map((e) => int(coef(rest, "x", e)));
        need(degree(rest) <= 1);
        return res(s + q, eq("a", a), eq("b", b), eq("p", s), eq("q", q));
      },
    }),
    spec({
      key: "cyclic-coefficients",
      format: "객관식",
      difficulty: "심화하",
      title: "두 상수의 합으로 된 세 계수",
      ability: "problem_solving",
      plan: "세 계수를 비교한 식을 모두 더해 세 상수의 합을 먼저 구한다.",
      why: "세 식을 따로 풀지 않고 합을 이용하는 구조를 찾아야 한다.",
      concepts: [3],
      pre: [SYSTEM],
      prompt:
        "등식 $(a+b)x^2+(b+c)x+c+a=@$가 $x$에 대한 항등식일 때, 상수 $a$, $b$, $c$에 대하여 $abc$의 값은?",
      args: [
        [1, 2, 4],
        [3, -1, 2],
        [2, 5, -3],
        [-2, 4, 3],
        [1, 3, 5],
      ],
      make(a, b, c) {
        const [u, v, w] = [a + b, b + c, c + a];
        const s = a + b + c;
        const r = a * b * c;
        return {
          branch: sign(r, "세 상수의 곱"),
          slots: [C(u, v, w).tex],
          answer: `$${r}$`,
          steps: [
            `양변의 계수를 비교하면 $a+b=${u}$, $b+c=${v}$, $c+a=${w}$이다.`,
            `세 식을 변끼리 더하면 $2(a+b+c)=${2 * s}$이므로 $a+b+c=${s}$이다.`,
            `이 식에서 세 식을 각각 빼면 $c=${c}$, $a=${a}$, $b=${b}$이므로 $abc=${r}$이다.`,
          ],
          wrong: [
            [-r, "한 상수의 부호를 잘못 구했다."],
            [u * v * w, "세 계수를 그대로 곱했다."],
            [s, "세 상수의 합을 답했다."],
            [2 * s, "세 식을 더한 값을 답했다."],
            ...near(r, "두 상수를 뺄 때 계산을 잘못했다."),
          ],
        };
      },
      check([F]) {
        const f = minus(E("(a+b)x^2+(b+c)x+c+a"), E(F));
        const [a, b, c] = ints(identity(f), ["a", "b", "c"]);
        return res(
          a * b * c,
          eq("a", a),
          eq("b", b),
          eq("c", c),
          eq("a+b+c", a + b + c),
        );
      },
    }),
    spec({
      key: "product-of-two-letter-factors",
      format: "단답형",
      difficulty: "심화하",
      title: "두 문자의 일차식의 곱으로 나타낸 식",
      ability: "reasoning",
      plan: "우변을 전개하여 x의 계수와 y의 계수에서 두 상수를 구한다.",
      why: "두 문자의 식을 전개하여 쓸모 있는 두 계수를 골라 연립해야 한다.",
      concepts: [4],
      pre: [EXPAND, SYSTEM],
      prompt:
        "등식 $@+k=(@+a)(@+b)$가 $x$, $y$에 대한 항등식일 때, 상수 $k$의 값을 구하시오. (단, $a$, $b$는 상수이다.)",
      args: [
        [1, -2, 3, 1],
        [2, -1, -2, 5],
        [3, 1, 4, -1],
        [-1, 2, -3, -2],
        [-3, 1, 2, 6],
      ],
      make(s, t, a, b) {
        const [A, B] = [X.plus(Y.times(s)), X.plus(Y.times(t))];
        const f = A.plus(a)
          .times(B.plus(b))
          .minus(a * b);
        const g = V("a").times(t).plus(V("b").times(s));
        return {
          branch: a * b > 0 ? "두 상수의 부호가 같음" : "두 상수의 부호가 다름",
          slots: [f.tex, A.tex, B.tex],
          answer: `$${a * b}$`,
          steps: [
            `우변을 전개하면 $(${A.tex})(${B.tex})+(a+b)x+(${g.tex})y+ab$이다.`,
            `$x$의 계수와 $y$의 계수를 각각 비교하면 $a+b=${a + b}$, $${g.tex}=${t * a + s * b}$이다. 두 식을 연립하여 풀면 $a=${a}$, $b=${b}$이다.`,
            `이차항은 $(${A.tex})(${B.tex})=${A.times(B).tex}$로 양변이 서로 같고, 상수항을 비교하면 $k=ab=${a * b}$이다.`,
          ],
        };
      },
      check([F, A, B]) {
        const g = times(plus(E(A), E("a")), plus(E(B), E("b")));
        const f = minus(g, E(F));
        const row = (i: number, j: number) => coef(coef(f, "x", i), "y", j);
        for (const [i, j] of [
          [2, 0],
          [1, 1],
          [0, 2],
        ])
          need(isNil(row(i, j)));
        const [a, b] = ints([row(1, 0), row(0, 1)], ["a", "b"]);
        return res(a * b, eq("a", a), eq("b", b), times(E(A), E(B)));
      },
    }),
    spec({
      key: "remove-the-unknown-polynomial",
      format: "단답형",
      difficulty: "심화하",
      title: "모르는 식을 없애는 대입",
      ability: "problem_solving",
      plan: "모르는 일차식의 앞이 0이 되는 값을 대입하여 상수부터 구한다.",
      why: "모르는 식이 없어지는 값을 스스로 찾고, 그 뒤에 계수를 비교해야 한다.",
      concepts: [2, 3],
      pre: [VALUE, EXPAND],
      prompt:
        "일차식 $f(x)$와 상수 $c$가 모든 실수 $x$에 대하여 $(@)f(x)+c(@)=@$를 만족시킬 때, $f(@)$의 값을 구하시오.",
      args: [
        [1, -2, 2, 3, 1, 4],
        [-1, 2, 1, 5, -2, 3],
        [2, -1, 3, -1, 2, 2],
        [3, 1, 2, 1, -1, 5],
        [-2, 1, -1, 4, 3, -3],
      ],
      make(u, w, a, b, c, v) {
        const [A, B, F] = [X.minus(u), X.minus(w), C(a, b)];
        const G = A.times(F).plus(B.times(c));
        const N = A.times(F);
        const q = V("q").minus(V("p").times(u));
        return {
          branch: sign(c, "상수"),
          slots: [A.tex, B.tex, G.tex, v],
          answer: `$${a * v + b}$`,
          steps: [
            `$x=${u}$를 대입하면 $f(x)$가 든 항이 $0$이 되므로 $${V("c").times(u - w).tex}=${G.put("x", u).n}$이고, $c=${c}$이다.`,
            `따라서 $(${A.tex})f(x)=${G.tex}-${wrap(c)}(${B.tex})=${N.tex}$이다.`,
            `$f(x)=px+q$로 놓으면 $(${A.tex})(px+q)$의 $x^2$의 계수는 $p$, $x$의 계수는 $${q.tex}$이다. $p=${a}$이고 $${q.tex}=${b - a * u}$이므로 $q=${b}$이다. 따라서 $f(x)=${F.tex}$이고 $f(${v})=${a * v + b}$이다.`,
          ],
        };
      },
      check([A, B, G, v]) {
        const f = unknown("pq");
        const s = plus(times(E(A), f), times(E("c"), E(B)));
        const [a, b, c] = ints(identity(minus(s, E(G))), ["p", "q", "c"]);
        const r = a * int(v) + b;
        return res(
          r,
          eq("c", c),
          eq("f(x)", poly([a, b])),
          times(E(A), poly([a, b])),
          eq(`f(${v})`, r),
        );
      },
    }),
    spec({
      key: "unchanged-by-minus-x",
      format: "서술형",
      difficulty: "심화하",
      title: "부호를 바꾸어도 같은 사차식",
      ability: "reasoning",
      plan: "x 대신 -x를 대입한 식과 계수를 비교하여 홀수 차수의 항을 없앤다.",
      why: "치환 조건을 계수의 조건으로 옮기고 두 상수를 차례로 정해야 한다.",
      concepts: [1, 3],
      pre: [PUT, VALUE],
      prompt:
        "두 상수 $a$, $b$에 대하여 다항식 $f(x)=x^4+(a@)x^3@x^2+(a+b@)x@$가 있다. 모든 실수 $x$에 대하여 $f(-x)=f(x)$일 때, $a$, $b$, $f(@)$의 값을 차례로 구하고, 그 과정을 서술하시오.",
      args: [
        [-3, 2, 1, -5, 2],
        [2, -3, -5, 4, 1],
        [-1, 4, 6, 3, 2],
        [4, -2, -1, 7, 3],
        [-5, 3, 2, -8, 1],
      ],
      make(s, m, t, r, v) {
        const [a, b] = [-s, s - t];
        const g = v ** 4 + m * v * v + r;
        const one = `(a${sgn(s)})x^3`;
        const two = `(a+b${sgn(t)})x`;
        return {
          branch: sign(a, "첫째 상수"),
          slots: [sgn(s), sgn(m), sgn(t), sgn(r), v],
          answer: `$a=${a}$, $b=${b}$, $f(${v})=${g}$`,
          steps: [
            [
              `$x$ 대신 $-x$를 대입하면 $f(-x)=x^4-${one}${sgn(m)}x^2-${two}${sgn(r)}$이다.`,
              `홀수 차수의 항만 부호가 바뀜을 썼다.`,
              `$f(x)-f(-x)$를 먼저 계산해도 된다.`,
              `짝수 차수의 항의 부호까지 바꾸었다.`,
            ],
            `$f(-x)=f(x)$가 $x$에 대한 항등식이므로 양변의 같은 차수의 계수가 서로 같다.`,
            [
              `$x^3$의 계수를 비교하면 $-(a${sgn(s)})=a${sgn(s)}$이므로 $a${sgn(s)}=0$이고 $a=${a}$이다.`,
              `$x^3$의 계수를 비교한 식을 세웠다.`,
              `$x=1$과 $x=2$를 대입한 두 식을 연립해도 된다.`,
              `계수가 서로 같다는 것에서 $0$이 됨을 끌어내지 않았다.`,
            ],
            [
              `$x$의 계수를 비교하면 $a+b${sgn(t)}=0$이므로 $b=${b}$이다.`,
              `$x$의 계수가 $0$이 되어야 함을 썼다.`,
              `두 계수의 조건을 한꺼번에 연립해도 된다.`,
              `앞에서 구한 $a$의 값을 대입하지 않았다.`,
            ],
            `따라서 $f(x)=x^4${sgn(m)}x^2${sgn(r)}$이고 $f(${v})=${g}$이다.`,
          ],
        };
      },
      check([s, m, t, r, v]) {
        const f = E(`x^4+(a${s})x^3${m}x^2+(a+b${t})x${r}`);
        const flipped = put(f, "x", scale(x, -1));
        const [a, b] = ints(identity(minus(f, flipped)), ["a", "b"]);
        const g = put(put(f, "a", a), "b", b);
        const w = at(g, "x", int(v));
        return res(
          `$a=${a}$, $b=${b}$, $f(${v})=${w}$`,
          eq("f(-x)", flipped),
          eq("a", a),
          eq("b", b),
        );
      },
    }),
    spec({
      key: "natural-number-coefficients",
      format: "서술형",
      difficulty: "심화하",
      title: "자연수 조건으로 가려지는 상수",
      ability: "problem_solving",
      plan: "일차항의 계수를 비교한 식의 자연수인 해를 모두 찾아 상수항을 구한다.",
      why: "계수 비교에 자연수 조건을 더해 가능한 경우를 빠짐없이 나누어야 한다.",
      concepts: [3],
      pre: [EXPAND, "m2-02-03-c1"],
      prompt:
        "두 자연수 $a$, $b$에 대하여 등식 $(@x+a)(x+b)=@+c$가 $x$에 대한 항등식이다. 가능한 상수 $c$의 값을 모두 구하고, 그 과정을 서술하시오.",
      args: [
        [2, 7],
        [2, 8],
        [3, 10],
        [3, 11],
        [2, 9],
      ],
      make(m, s) {
        const pairs = range(1, s)
          .map((b) => [s - m * b, b])
          .filter(([a]) => a > 0);
        const values = [...new Set(pairs.map(([a, b]) => a * b))].sort(
          (u, v) => u - v,
        );
        return {
          branch:
            values.length < pairs.length
              ? "같은 값을 주는 두 경우가 있음"
              : "경우마다 값이 다름",
          slots: [m, C(m, s, 0).tex],
          answer: list(values),
          steps: [
            `좌변을 전개하면 $${m}x^2+(a+${m}b)x+ab$이다.`,
            [
              `양변의 일차항의 계수와 상수항을 비교하면 $a+${m}b=${s}$, $c=ab$이다.`,
              `두 계수 가운데 하나를 바르게 비교하였다.`,
              `$x=1$을 대입한 식을 함께 써도 된다.`,
              `일차항의 계수를 $a+b$로 썼다.`,
            ],
            [
              `$a$, $b$가 자연수이므로 $${m}b<${s}$이고, $b$는 ${list(pairs.map(([, b]) => b))}만 될 수 있다. 이때 $a$의 값은 차례로 ${list(pairs.map(([a]) => a))}이다.`,
              `$b$에 자연수를 차례로 넣어 $a$의 값을 구하였다.`,
              `$a$의 값을 먼저 정하고 $b$가 자연수인지 살펴도 된다.`,
              `$a$가 $0$이나 음수가 되는 경우까지 넣었다.`,
            ],
            [
              `각 경우의 $c=ab$의 값은 차례로 ${list(pairs.map(([a, b]) => a * b))}이다.`,
              `찾은 순서쌍의 두 수를 곱하였다.`,
              `$c=b(${s}-${m}b)$로 나타내어 구해도 된다.`,
              `한 경우를 빠뜨렸다.`,
            ],
            `따라서 가능한 $c$의 값은 ${list(values)}이다.`,
          ],
        };
      },
      check([m, F]) {
        const [k, s] = [int(m), int(coef(E(F), "x", 1))];
        need(same(E(F), poly([k, s, 0])));
        const pairs = range(1, s).flatMap((b) =>
          range(1, s)
            .filter((a) =>
              same(times(poly([k, a]), poly([1, b])), poly([k, s, a * b])),
            )
            .map((a) => [a, b]),
        );
        const values = [...new Set(pairs.map(([a, b]) => a * b))];
        return res(
          values.map((v) => `$${v}$`).join(", "),
          eq(`a+${k}b`, s),
          pairs.flat(),
          pairs.map(([a, b]) => a * b),
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "constant-under-a-condition",
      format: "객관식",
      difficulty: "심화중",
      title: "조건식 아래에서 일정한 이차식",
      ability: "reasoning",
      plan: "조건식으로 한 문자를 없애 남은 문자의 항등식으로 바꾼다.",
      why: "조건식을 대입해 항등식의 문자를 줄이고 세 계수를 연립해야 한다.",
      concepts: [5, 1],
      pre: [PUT, SYSTEM],
      prompt:
        "$@=@$을 만족시키는 모든 실수 $x$, $y$에 대하여 등식 $ax^2+bxy+cy^2=@$이 성립할 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값은?",
      args: [
        [1, 2, 3],
        [2, 3, 1],
        [-2, 2, 5],
        [3, 1, 2],
        [-3, 2, -1],
      ],
      make(m, s, a) {
        const [b, c] = [2 * m * a, m * m * a];
        const r = a + b + c;
        const T = X.plus(Y.times(m));
        const S = P.num(s).minus(Y.times(m));
        // x를 없앤 뒤 y의 계수들
        const y1 = V("a")
          .times(-2 * m * s)
          .plus(V("b").times(s));
        const y2 = V("a")
          .times(m * m)
          .minus(V("b").times(m))
          .plus(V("c"));
        const sub = S.print([]);
        return {
          branch: sign(m, "조건식의 y의 계수"),
          slots: [T.tex, s, a * s * s],
          answer: `$${r}$`,
          steps: [
            `$${T.tex}=${s}$에서 $x=${sub}$이다. 이를 대입하면 $a(${sub})^2+b(${sub})y+cy^2=${a * s * s}$이 모든 실수 $y$에 대하여 성립한다.`,
            `좌변을 $y$에 대하여 정리하면 $(${y2.tex})y^2+(${y1.tex})y+${V("a").times(s * s).tex}$이다.`,
            `상수항에서 $a=${a}$이고, $y$의 계수 $${y1.tex}$가 $0$이므로 $b=${b}$이다. $y^2$의 계수 $${y2.tex}$도 $0$이므로 $c=${c}$이다. 따라서 $a+b+c=${r}$이다.`,
          ],
          wrong: [
            [a + m * a + c, "일차항의 계수를 구할 때 $2$배를 빠뜨렸다."],
            [a - b + c, "$y$의 계수를 비교할 때 부호를 잘못 옮겼다."],
            [a * s * s, "일정한 값을 그대로 답했다."],
            [a + c, "$b$의 값을 더하지 않았다."],
            ...near(r, "세 상수의 덧셈을 잘못했다."),
          ],
        };
      },
      check([T, s, K]) {
        const m = int(coef(E(T), "y", 1));
        need(same(E(T), E(`x+(${m})y`)));
        const f = minus(put(E("ax^2+bxy+cy^2"), "x", E(`${s}-(${m})y`)), E(K));
        const [a, b, c] = ints(identity(f, "y"), ["a", "b", "c"]);
        return res(a + b + c, eq("a", a), eq("b", b), eq("c", c));
      },
    }),
    spec({
      key: "degree-comes-first",
      format: "객관식",
      difficulty: "심화중",
      title: "차수부터 정하는 다항식",
      ability: "reasoning",
      plan: "양변의 차수를 비교하여 차수를 정한 뒤 남은 계수를 비교한다.",
      why: "식의 꼴이 주어지지 않아 차수의 경우를 나누어 먼저 정해야 한다.",
      concepts: [1, 3],
      pre: [PUT, EXPAND],
      prompt:
        "최고차항의 계수가 $@$인 다항식 $f(x)$가 모든 실수 $x$에 대하여 $f(x^2)=x^2f(x)@$를 만족시킬 때, $f(@)$의 값은?",
      args: [
        [1, 2, 5, 2],
        [2, -3, 1, 3],
        [3, 1, -4, 2],
        [1, -2, 3, 4],
        [2, 4, -1, -1],
      ],
      make(a, b, c, v) {
        const g = C(-b, b - c, 0, c);
        const f = C(a, b, c);
        const r = f.put("x", v).n;
        const w = (h: P) => h.put("x", v).n;
        return {
          branch: sign(b, "일차항의 계수"),
          slots: [a, tail(g), v],
          answer: `$${r}$`,
          steps: [
            `$f(x)$의 차수를 $n$이라 하면 $f(x^2)$의 차수는 $2n$이고 $x^2f(x)$의 차수는 $n+2$이다. $n$이 $3$ 이상이면 좌변의 차수가 우변의 차수보다 크므로 성립하지 않는다.`,
            `$n$이 $1$ 이하이면 좌변에는 $x^3$의 항이 없으므로 우변의 $x^3$의 항도 없어야 한다. 그러려면 $f(x)$는 일차항의 계수가 $${b}$인 일차식이어야 하는데, 최고차항의 계수가 $${a}$이므로 맞지 않는다. 따라서 $n=2$이다.`,
            `$f(x)=${a === 1 ? "" : a}x^2+px+q$로 놓고 양변의 차를 정리하면 $x^3$의 계수에서 $p=${b}$, 상수항에서 $q=${c}$이고, $x^2$의 계수도 서로 같다. 따라서 $f(x)=${f.tex}$이고 $f(${v})=${r}$이다.`,
          ],
          wrong: [
            [w(C(a, -b, c)), "$x^3$의 계수를 비교할 때 부호를 잘못 보았다."],
            [w(C(a, b, -c)), "상수항을 비교할 때 부호를 잘못 보았다."],
            [w(C(b, c)), "$f(x)$를 일차식으로 보았다."],
            [w(C(a, b, 0)), "상수항을 더하지 않았다."],
            ...near(r, "값을 대입하는 계산을 잘못했다."),
          ],
        };
      },
      check([a, g, v]) {
        // 차수를 0부터 5까지 두고 가능한 식을 모두 찾는다.
        const extra = E(`0${g}`);
        const found = range(0, 5).flatMap((d) => {
          const letters = "pqrst".slice(0, d);
          const f = [...letters].reduce(
            (s, l, i) => plus(s, times(E(l), power(x, i))),
            scale(power(x, d), int(a)),
          );
          const rows = identity(
            minus(put(f, "x", power(x, 2)), plus(times(power(x, 2), f), extra)),
          );
          if (!d) return rows.every(isNil) ? [f] : [];
          const r = trySolve(rows, [...letters]);
          if (r === "none") return [];
          need(r !== "many");
          return [
            [...letters].reduce(
              (s, l, i) => put(s, l, rat((r as Exclude<typeof r, string>)[i])),
              f,
            ),
          ];
        });
        need(found.length === 1);
        const f = found[0];
        return res(
          at(f, "x", int(v)),
          eq("f(x)", f),
          eq("n", degree(f)),
          eq(`f(${v})`, at(f, "x", int(v))),
        );
      },
    }),
    spec({
      key: "sum-rule-with-cross-term",
      format: "단답형",
      difficulty: "심화중",
      title: "두 문자의 항등식에서 이어지는 값",
      ability: "problem_solving",
      plan: "한 문자에 1을 대입하여 이웃한 두 값의 관계를 얻고 차례로 구한다.",
      why: "두 문자의 항등식에 알맞은 값을 대입해 값들의 관계식을 스스로 만들어야 한다.",
      concepts: [4, 2],
      pre: [PUT, VALUE],
      prompt:
        "다항식 $f(x)$가 모든 실수 $x$, $y$에 대하여 $f(x+y)=f(x)+f(y)@xy@$를 만족시키고 $f(1)=@$일 때, $f(@)$의 값을 구하시오.",
      args: [
        [2, -3, 4, 4],
        [4, 1, -2, 4],
        [-2, 5, 3, 5],
        [6, -2, 1, 3],
        [-4, 3, 7, 4],
      ],
      make(k, d, one, N) {
        const step = X.times(k).plus(one + d);
        const values = [one];
        for (let i = 1; i < N; i++)
          values.push(values[i - 1] + k * i + one + d);
        const r = values[N - 1];
        return {
          branch: sign(k, "두 문자의 곱의 계수"),
          slots: [sgn(k), sgn(d), one, N],
          answer: `$${r}$`,
          steps: [
            `모든 실수 $x$, $y$에 대하여 성립하므로 $y=1$을 대입하면 $f(x+1)=f(x)+f(1)${sgn(k)}x${sgn(d)}$이고, $f(1)=${one}$이므로 $f(x+1)=f(x)${tail(step)}$이다.`,
            `이 식에 $x=1$부터 차례로 대입하면 ${range(2, N)
              .map(
                (i) =>
                  `$f(${i})=f(${i - 1})${sgn(k * (i - 1) + one + d)}=${values[i - 1]}$`,
              )
              .join(", ")}이다.`,
            `따라서 구하는 값은 $${r}$이다.`,
          ],
        };
      },
      check([k, d, one, N]) {
        const f = unknown("pqr");
        const s = plus(x, E("y"));
        const right = total(f, put(f, "x", E("y")), E(`0${k}xy${d}`));
        const rows = cells(minus(put(f, "x", s), right), ["x", "y"]);
        const cs = ints(
          [...rows, minus(put(f, "x", 1), E(one))],
          ["p", "q", "r"],
        );
        const g = poly(cs);
        return res(
          at(g, "x", int(N)),
          ...range(1, int(N)).map((i) => eq(`f(${i})`, at(g, "x", i))),
        );
      },
    }),
    spec({
      key: "two-quadratics-in-one-identity",
      format: "단답형",
      difficulty: "심화중",
      title: "두 이차식을 잇는 항등식",
      ability: "reasoning",
      plan: "두 이차식을 문자로 놓고 상수항부터 차례로 계수를 비교한다.",
      why: "네 미지수를 두고 어느 계수부터 비교할지 정해 연립해야 한다.",
      concepts: [3],
      pre: [EXPAND, SYSTEM],
      prompt:
        "이차항의 계수가 $1$인 두 이차식 $f(x)$, $g(x)$가 모든 실수 $x$에 대하여 $(@)f(x)=(@)g(x)$를 만족시키고 $f(0)=@$일 때, $g(@)$의 값을 구하시오.",
      args: [
        [1, 3, 2, 4],
        [2, -1, 3, 1],
        [-1, 2, -4, 3],
        [3, 1, 5, 2],
        [-2, -3, 1, 1],
      ],
      make(u, w, h, v) {
        const f = X.minus(w).times(X.plus(h));
        const g = X.minus(u).times(X.plus(h));
        const [a, b] = [f.at("x", 1).n, f.at("x", 0).n];
        const [c, d] = [g.at("x", 1).n, g.at("x", 0).n];
        const r = g.put("x", v).n;
        const one = V("a").minus(u);
        const two = V("c").minus(w);
        const left = P.num(b).minus(V("a").times(u));
        const right = P.num(d).minus(V("c").times(w));
        return {
          branch: u * w > 0 ? "두 수의 부호가 같음" : "두 수의 부호가 다름",
          slots: [X.minus(u).tex, X.minus(w).tex, b, v],
          answer: `$${r}$`,
          steps: [
            `$f(0)=${b}$이므로 $f(x)=x^2+ax${sgn(b)}$, $g(x)=x^2+cx+d$로 놓는다. 주어진 등식의 양변의 상수항을 비교하면 $${-u * b}=${V("d").times(-w).tex}$이므로 $d=${d}$이다.`,
            `$x^2$의 계수를 비교하면 $${one.tex}=${two.tex}$이고, $x$의 계수를 비교하면 $${left.tex}=${right.tex}$이다. 두 식을 연립하여 풀면 $a=${a}$, $c=${c}$이다.`,
            `따라서 $g(x)=${g.tex}$이고 $g(${v})=${r}$이다.`,
          ],
        };
      },
      check([A, B, b, v]) {
        const f = E(`x^2+ax+(${b})`);
        const g = E("x^2+cx+d");
        const [a, c, d] = ints(
          identity(minus(times(E(A), f), times(E(B), g))),
          ["a", "c", "d"],
        );
        const G = poly([1, c, d]);
        const r = at(G, "x", int(v));
        return res(
          r,
          eq("a", a),
          eq("c", c),
          eq("d", d),
          eq("g(x)", G),
          eq(`g(${v})`, r),
        );
      },
    }),
    spec({
      key: "three-values-are-enough",
      format: "서술형",
      difficulty: "심화중",
      title: "세 값에서 성립하면 항등식인 까닭",
      ability: "reasoning",
      plan: "양변의 차를 이차 이하의 식으로 놓고 세 값을 대입해 모든 계수가 0임을 보인다.",
      why: "특정한 값에서 성립한다는 조건으로 모든 값에서 성립함을 증명해야 한다.",
      concepts: [1, 2],
      pre: [SYSTEM, PUT],
      prompt:
        "세 상수 $a$, $b$, $c$에 대하여 등식 $ax^2+bx+c=@$가 $x=@$, $x=@$, $x=@$일 때 모두 성립한다. 이 등식이 $x$에 대한 항등식임을 보이고, $a$, $b$, $c$의 값을 구하시오.",
      args: [
        [1, 2, 4, 3, -5, 2],
        [-1, 1, 3, 2, 7, -4],
        [0, 2, 3, -1, 4, 6],
        [1, -2, 5, 4, -3, 1],
        [2, 3, -1, 5, 2, -8],
      ],
      make(u, v, w, a, b, c) {
        const f = C(a, b, c);
        const at3 = (k: number) =>
          V("p")
            .times(k * k)
            .plus(V("q").times(k))
            .plus(V("r"));
        const cut = (s: number, t: number) =>
          V("p")
            .times(s + t)
            .plus(V("q"));
        // 나누는 수가 양수가 되도록 큰 쪽에서 작은 쪽을 뺀다.
        const drop = (one: string, two: string, d: number) =>
          `${d > 0 ? `${one} 식에서 ${two} 식을` : `${two} 식에서 ${one} 식을`} ${Math.abs(d) === 1 ? "빼면" : `빼고 $${Math.abs(d)}$로 나누면`}`;
        return {
          branch: [u, v, w].includes(0)
            ? "대입하는 값에 0이 있음"
            : "대입하는 값에 0이 없음",
          slots: [f.tex, u, v, w],
          answer: `$a=${a}$, $b=${b}$, $c=${c}$`,
          steps: [
            [
              `좌변에서 우변을 뺀 식을 $px^2+qx+r$이라 하면 $p=a${sgn(-a)}$, $q=b${sgn(-b)}$, $r=c${sgn(-c)}$이다. 세 값에서 등식이 성립하므로 $${at3(u).tex}=0$, $${at3(v).tex}=0$, $${at3(w).tex}=0$이다.`,
              `양변의 차를 놓고 세 값을 대입하였다.`,
              `$a$, $b$, $c$에 대한 세 식을 바로 연립해도 된다.`,
              `한 값만 대입하고 항등식이라고 하였다.`,
            ],
            [
              `${drop("첫째", "둘째", u - v)} $${cut(u, v).tex}=0$이고, ${drop("둘째", "셋째", v - w)} $${cut(v, w).tex}=0$이다.`,
              `두 식을 빼어 $r$을 없앴다.`,
              `다른 두 식을 골라 $r$을 없애도 된다.`,
              `나누는 수로 양변을 나눌 때 부호를 잘못 썼다.`,
            ],
            `두 식을 다시 변끼리 빼면 $${V("p").times(Math.abs(u - w)).tex}=0$이므로 $p=0$이다.`,
            [
              `이를 차례로 대입하면 $q=0$, $r=0$이다. 따라서 양변의 차는 $x$의 값에 관계없이 항상 $0$이고, 주어진 등식은 $x$에 대한 항등식이다.`,
              `$p=0$에서 $q=0$임을 끌어내었다.`,
              `세 식의 해가 하나뿐임을 밝혀도 된다.`,
              `세 계수가 모두 $0$임을 보이지 않고 결론을 썼다.`,
            ],
            `항등식의 양변의 계수를 비교하면 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
          ],
        };
      },
      check([F, u, v, w]) {
        const ks = [u, v, w].map(int);
        need(new Set(ks).size === 3);
        const f = E("ax^2+bx+c");
        const [a, b, c] = ints(
          ks.map((k) => minus(put(f, "x", k), put(E(F), "x", k))),
          ["a", "b", "c"],
        );
        const g = E("px^2+qx+r");
        return res(
          `$a=${a}$, $b=${b}$, $c=${c}$`,
          [
            ...ks.map((k) => put(g, "x", k)),
            eq("p", E(`a-(${a})`)),
            eq("q", E(`b-(${b})`)),
            eq("r", E(`c-(${c})`)),
          ],
          [E(`(${ks[0] + ks[1]})p+q`), E(`(${ks[1] + ks[2]})p+q`)],
          [eq("q", 0), eq("r", 0)],
        );
      },
    }),
    spec({
      key: "root-that-ignores-the-parameter",
      format: "서술형",
      difficulty: "심화중",
      title: "문자의 값에 관계없이 고정된 근",
      ability: "reasoning",
      plan: "근을 대입한 식을 k에 대한 항등식으로 보아 상수를 정하고, 나머지 한 근을 k의 식으로 나타낸다.",
      why: "x가 아닌 k에 대한 항등식임을 알아내야 하고, 찾은 근으로 인수분해하여 나머지 근의 최솟값까지 이어 가야 한다.",
      concepts: [5, 1],
      pre: [BY_FACTOR, SQUARE],
      prompt:
        "$x$에 대한 이차방정식 $x^2-(@)x@+ak+b=0$이 실수 $k$의 값에 관계없이 항상 $x=p$를 한 근으로 가진다. 상수 $p$, $a$, $b$의 값과 나머지 한 근의 최솟값을 차례로 구하고, 그 과정을 서술하시오.",
      args: [
        [2, 4, 7],
        [3, -2, 6],
        [-2, 6, 4],
        [-3, -4, 2],
        [4, 2, 8],
      ],
      make(r, g, s) {
        const K = V("k");
        const middle = K.times(K).plus(K.times(g)).plus(s);
        const other = middle.minus(r);
        const [a, b] = [r * g, r * s - r * r];
        const h = g / 2;
        const least = s - r - h * h;
        return {
          branch: sign(r, "고정된 근"),
          slots: [middle.tex, `${sgn(r)}k^2`],
          answer: `$p=${r}$, $a=${a}$, $b=${b}$, 최솟값 $${least}$`,
          steps: [
            [
              `$x=p$를 대입하여 $k$에 대하여 정리하면 $(${r}-p)k^2+(a${sgn(-g)}p)k+(p^2${sgn(-s)}p+b)=0$이다.`,
              `근을 대입하였으나 $k$에 대하여 정리하지 않았다.`,
              `$k$에 서로 다른 세 수를 대입하여 얻은 세 식을 연립해도 된다.`,
              `$x$에 대한 항등식으로 보고 $x$의 계수를 $0$으로 놓았다.`,
            ],
            [
              `이 등식은 모든 실수 $k$에 대하여 성립하므로 각 계수가 $0$이다. 따라서 $p=${r}$, $a=${a}$, $b=${b}$이다.`,
              `$k^2$의 계수에서 $p$의 값만 구하였다.`,
              `먼저 구한 $p$의 값을 처음 식에 대입한 뒤 $a$, $b$를 구해도 된다.`,
              `상수항에서 $p^2$을 빠뜨렸다.`,
            ],
            [
              `이 값을 대입하여 좌변을 인수분해하면 $(x${sgn(-r)})(x-(${other.tex}))=0$이므로 나머지 한 근은 $${other.tex}$이다.`,
              `좌변이 $x${sgn(-r)}$를 인수로 가짐을 나타내었다.`,
              `좌변을 $x${sgn(-r)}$로 직접 나누어 몫에서 구해도 된다.`,
              `나머지 한 근도 $k$의 값에 관계없이 일정하다고 보았다.`,
            ],
            `완전제곱식을 이용하여 고치면 $${other.tex}=(k${sgn(h)})^2${least ? sgn(least) : ""}$이다.`,
            `$(k${sgn(h)})^2$은 $0$ 이상이므로 나머지 한 근은 $k=${-h}$일 때 최소이고, 최솟값은 $${least}$이다.`,
          ],
        };
      },
      check([M, L]) {
        const tail = E(`0${L}+ak+b`);
        const f = plus(minus(E("x^2"), times(E(M), x)), tail);
        // 근을 대입한 식에서 k의 각 계수를 0으로 놓는다.
        const g = put(f, "x", E("p"));
        const [r] = ints([coef(g, "k", 2)], ["p"]);
        const [a, b] = ints(identity(put(g, "p", r), "k"), ["a", "b"]);
        // 두 근의 합에서 고정된 근을 뺀다. 곱도 상수항과 같아야 한다.
        const other = minus(E(M), n(r));
        need(same(scale(other, r), put(put(tail, "a", a), "b", b)));
        const c = int(coef(other, "k", 1));
        need(c % 2 === 0 && int(coef(other, "k", 2)) === 1);
        const least = at(other, "k", -c / 2);
        need(range(-30, 30).every((k) => at(other, "k", k) >= least));
        return res(
          `$p=${r}$, $a=${a}$, $b=${b}$, 최솟값 $${least}$`,
          g,
          [eq("p", r), eq("a", a), eq("b", b)],
          other,
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "values-linked-by-an-identity",
      format: "객관식",
      difficulty: "심화상",
      title: "항등식이 이어 주는 함숫값의 합",
      ability: "problem_solving",
      plan: "정수를 차례로 대입하여 0이 되는 값과 이웃한 값의 비를 찾는다.",
      why: "식을 구하지 않고 대입만으로 값의 규칙을 발견하고 0이 되는 값까지 챙겨야 한다.",
      concepts: [1, 2],
      pre: [VALUE, EQUATION],
      prompt:
        "다항식 $f(x)$가 모든 실수 $x$에 대하여 $xf(x-1)=(@)f(x)$를 만족시키고 $f(@)=@$일 때, $f(0)+f(1)+f(2)+\\cdots+f(@)$의 값은?",
      args: [
        [2, 3, 5],
        [3, 2, 6],
        [2, -1, 6],
        [4, 1, 7],
        [3, -2, 5],
      ],
      make(m, K, N) {
        const values = new Map([[m, K]]);
        for (let i = m + 1; i <= N; i++)
          values.set(i, (values.get(i - 1)! * i) / (i - m));
        const all = [...values.values()];
        const r = all.reduce((u, v) => u + v, 0);
        const zeros = range(0, m - 1);
        const T = X.minus(m);
        return {
          branch: sign(K, "주어진 함숫값"),
          slots: [T.tex, m, K, N],
          answer: `$${r}$`,
          steps: [
            `$x=0$을 대입하면 $0=${-m}f(0)$이므로 $f(0)=0$이다. 이어서 ${zeros
              .slice(1)
              .map((i) => `$x=${i}$`)
              .join(
                ", ",
              )}을 ${m > 2 ? "차례로 " : ""}대입하면 우변의 $${T.tex}$는 $0$이 아니고 좌변은 $0$이므로 ${zeros
              .slice(1)
              .map((i) => `$f(${i})=0$`)
              .join(", ")}이다.`,
            `$x$에 $${m + 1}$부터 차례로 대입하면 ${range(m + 1, N)
              .map(
                (i) =>
                  `$${i}f(${i - 1})=${i - m === 1 ? "" : i - m}f(${i})$에서 $f(${i})=${values.get(i)}$`,
              )
              .join(", ")}이다.`,
            `따라서 구하는 합은 $${all.map((v, i) => (i ? sgn(v) : v)).join("")}=${r}$이다.`,
          ],
          wrong: [
            [all[all.length - 1], "마지막 값만 답했다."],
            [r - K, `주어진 $f(${m})$의 값을 더하지 않았다.`],
            [r + m * K, "$0$이 되는 값들을 주어진 값과 같다고 보았다."],
            [K * (N - m + 1), "모든 값이 주어진 값과 같다고 보았다."],
            ...near(r, "이웃한 두 값의 비를 잘못 계산했다."),
          ],
        };
      },
      check([T, m, K, N]) {
        // 차수를 늘려 가며 계수를 모두 미지수로 두고 푼다.
        const found = range(1, 5).flatMap((d) => {
          const letters = [..."pqrstu".slice(0, d + 1)];
          const f = unknown(letters.join(""));
          const rows = [
            ...identity(
              minus(times(x, put(f, "x", plus(x, n(-1)))), times(E(T), f)),
            ),
            minus(put(f, "x", int(m)), E(K)),
          ];
          const r = trySolve(rows, letters);
          if (r === "none") return [];
          need(r !== "many");
          return [
            letters.reduce(
              (s, l, i) => put(s, l, rat((r as Exclude<typeof r, string>)[i])),
              f,
            ),
          ];
        });
        need(found.length > 0 && found.every((f) => same(f, found[0])));
        const vs = range(0, int(N)).map((i) => at(found[0], "x", i));
        return res(
          vs.reduce((u, v) => u + v, 0),
          ...vs.flatMap((v, i) => (i === int(m) ? [] : [eq(`f(${i})`, v)])),
          vs[vs.length - 1],
        );
      },
    }),
    spec({
      key: "count-integer-factorizations",
      format: "객관식",
      difficulty: "심화상",
      title: "두 이차식의 곱이 되는 정수 순서쌍",
      ability: "reasoning",
      plan: "계수를 비교한 네 식에서 두 경우를 나누고 겹치는 순서쌍을 살핀다.",
      why: "곱이 0이 되는 조건으로 경우를 나누고 모든 정수해를 빠짐없이 세어야 한다.",
      concepts: [3],
      pre: ["m3-03-01-c4", "m1-01-02-c5", EXPAND],
      prompt:
        "등식 $@=(x^2+ax+b)(x^2+cx+d)$가 $x$에 대한 항등식이 되도록 하는 정수 $a$, $b$, $c$, $d$의 순서쌍 $(a, b, c, d)$의 개수는?",
      args: [
        [-5, 4, 2],
        [-8, 16, 1],
        [3, 4, 0],
        [4, 3, 1],
        [-17, 16, 3],
      ],
      make(s, t, front) {
        const f = C(1, 0, s, 0, t);
        const zero = range(-60, 60)
          .filter((b) => b * (s - b) === t)
          .map((b) => [b, s - b]);
        const b0 = Math.sqrt(t);
        const roots = Number.isInteger(b0) ? [b0, -b0] : [];
        const other = roots.flatMap((b) => {
          const a = Math.sqrt(2 * b - s);
          return Number.isInteger(a) && a
            ? [
                [a, b],
                [-a, b],
              ]
            : [];
        });
        const r = zero.length + other.length;
        const count = (k: number, text: string) =>
          k ? `${text} $${k}$개이다` : "이를 만족시키는 정수는 없다";
        const pair = (v: readonly number[]) => `$(${v.join(", ")})$`;
        return {
          branch: !zero.length
            ? "가운데 항이 있는 경우만 있음"
            : !other.length
              ? "가운데 항이 없는 경우만 있음"
              : "두 경우가 모두 있음",
          slots: [f.tex],
          answer: `$${r}$`,
          steps: [
            `우변을 전개하여 계수를 비교하면 $a+c=0$, $b+d+ac=${s}$, $ad+bc=0$, $bd=${t}$이다. $c=-a$를 셋째 식에 대입하면 $a(d-b)=0$이므로 $a=0$이거나 $b=d$이다.`,
            `$a=0$이면 $c=0$이고 $b+d=${s}$, $bd=${t}$이다. ${zero.length ? `이를 만족시키는 정수 $b$, $d$의 순서쌍 $(b, d)$는 ${zero.map(pair).join(", ")}이므로 ${count(zero.length, "순서쌍은")}.` : "이를 만족시키는 정수 $b$, $d$는 없다."}`,
            `$a$가 $0$이 아니면 $b=d$이므로 $b^2=${t}$, $a^2=2b${sgn(-s)}$이다. ${
              !roots.length
                ? `$b^2=${t}$인 정수 $b$가 없으므로 순서쌍은 없다.`
                : `${roots.map((b) => `$b=${b}$이면 $a^2=${2 * b - s}$`).join(", ")}이므로 ${other.length ? `$0$이 아닌 정수 $a$와 $b$의 순서쌍 $(a, b)$는 ${other.map(pair).join(", ")}이고 ${count(other.length, "순서쌍은")}.` : "이를 만족시키는 정수 $a$는 없다."}`
            } 따라서 구하는 순서쌍의 개수는 $${r}$이다.`,
          ],
          wrong: place(
            [
              [r - 1, "순서쌍 하나를 빠뜨렸다."],
              [r - 2, "부호가 반대인 두 순서쌍을 빠뜨렸다."],
              [r - 3, "한 경우를 통째로 빠뜨렸다."],
            ],
            [
              [2 * r, "두 이차식의 차례를 바꾼 것을 거듭 세었다."],
              [r + 2, "정수가 아닌 값까지 세었다."],
              [r + 1, "겹치는 순서쌍을 두 번 세었다."],
              [r + 3, "두 경우에 모두 드는 것을 거듭 세었다."],
              [r + 4, "음수인 제곱의 값도 넣어 세었다."],
            ],
            front,
          ),
        };
      },
      check([F]) {
        const f = E(F);
        const [t, , s] = range(0, 4).map((e) => int(coef(f, "x", e)));
        need(same(f, poly([1, 0, s, 0, t])) && t !== 0);
        // bd=t에서 b는 t의 약수이고, a²=b+d-s이다.
        const found = range(-Math.abs(t), Math.abs(t)).flatMap((b) => {
          if (!b || t % b) return [];
          const d = t / b;
          return range(-60, 60)
            .filter((a) => b + d - a * a === s && a * (d - b) === 0)
            .map((a) => [a, b, d]);
        });
        for (const [a, b, d] of found)
          need(same(times(poly([1, a, b]), poly([1, -a, d])), f));
        return res(found.length, eq("bd", t), eq("b+d", s), E(`2b-(${s})`));
      },
    }),
    spec({
      key: "square-equals-multiple-plus-quartic",
      format: "단답형",
      difficulty: "심화상",
      title: "제곱이 자신의 식으로 나타나는 다항식",
      ability: "problem_solving",
      plan: "양변에 같은 수를 더해 제곱 꼴로 묶고 그 안의 이차식을 정한다.",
      why: "완전제곱으로 고치는 발상을 찾고 부호와 차수를 정한 뒤 계수를 비교해야 한다.",
      concepts: [3],
      pre: [SQUARE, "m3-02-03-c2"],
      prompt:
        "최고차항의 계수가 양수인 다항식 $f(x)$가 모든 실수 $x$에 대하여 $\\{f(x)\\}^2=@f(x)@$를 만족시킬 때, $f(@)$의 값을 구하시오.",
      args: [
        [1, 2, 3, 1],
        [2, -1, 1, 3],
        [-1, 1, -2, 2],
        [3, -2, 4, 1],
        [-2, 3, 1, 2],
      ],
      make(m, a, b, v) {
        const g = C(1, a, b);
        const all = g.pow(2);
        const F = g.plus(m);
        const r = F.put("x", v).n;
        const at0 = (e: number) => all.at("x", e).n;
        return {
          branch: sign(m, "다항식의 일차항의 계수"),
          slots: [2 * m, tail(all.minus(m * m)), v],
          answer: `$${r}$`,
          steps: [
            `우변의 $${2 * m}f(x)$를 이항하고 양변에 $${m * m}$을 더하면 $\\{f(x)${sgn(-m)}\\}^2=${all.tex}$이다.`,
            `$g(x)=f(x)${sgn(-m)}$이라 하면 $\\{g(x)\\}^2$이 사차식이므로 $g(x)$는 이차식이다. $f(x)$의 최고차항의 계수가 양수이고 $\\{g(x)\\}^2$의 최고차항의 계수가 $1$이므로 $g(x)=x^2+ax+b$로 놓을 수 있다.`,
            `$\\{g(x)\\}^2$의 $x^3$의 계수에서 $2a=${at0(3)}$이므로 $a=${a}$이고, $x^2$의 계수에서 $a^2+2b=${at0(2)}$이므로 $b=${b}$이다. 이때 $2ab=${at0(1)}$, $b^2=${at0(0)}$이므로 나머지 계수도 서로 같다. 따라서 $f(x)=${F.tex}$이고 $f(${v})=${r}$이다.`,
          ],
        };
      },
      check([k, G, v]) {
        const m = int(k) / 2;
        need(Number.isInteger(m));
        const all = plus(E(`0${G}`), n(m * m));
        const c = range(0, 4).map((e) => int(coef(all, "x", e)));
        need(degree(all) === 4 && c[4] === 1);
        const a = c[3] / 2;
        const b = (c[2] - a * a) / 2;
        need(Number.isInteger(a) && Number.isInteger(b));
        const f = poly([1, a, b + m]);
        need(same(power(f, 2), plus(scale(f, 2 * m), E(`0${G}`))));
        const r = at(f, "x", int(v));
        return res(
          r,
          all,
          eq("a", a),
          eq("b", b),
          eq("f(x)", f),
          eq(`f(${v})`, r),
        );
      },
    }),
    spec({
      key: "reversed-coefficients",
      format: "단답형",
      difficulty: "심화상",
      title: "역수를 대입해도 이어지는 사차식",
      ability: "reasoning",
      plan: "역수를 대입한 항등식에서 계수의 대칭을 찾아 미지수를 셋으로 줄인다.",
      why: "낯선 등식에서 계수의 대칭을 발견한 뒤 세 값의 조건을 연립해야 한다.",
      concepts: [3, 2],
      pre: [SYSTEM, "m2-01-05-c1"],
      prompt:
        "사차식 $f(x)$가 $0$이 아닌 모든 실수 $x$에 대하여 $f(x)=x^4f\\left(\\dfrac{1}{x}\\right)$을 만족시킨다. $f(1)=@$, $f(-1)=@$, $f(2)=@$일 때, $f(@)$의 값을 구하시오.",
      args: [
        [1, 2, 3, 3],
        [2, -1, 1, -2],
        [1, -3, 5, 3],
        [3, 1, -4, -2],
        [-1, 2, 6, 3],
      ],
      make(a, b, c, v) {
        const f = C(a, b, c, b, a);
        const g = (k: number) => f.put("x", k).n;
        const half = (g(1) + g(-1)) / 2;
        const rest = g(2) - 10 * b;
        return {
          branch: sign(b, "홀수 차수의 항의 계수"),
          slots: [g(1), g(-1), g(2), v],
          answer: `$${g(v)}$`,
          steps: [
            `$f(x)=ax^4+bx^3+cx^2+dx+e$로 놓으면 $x^4f\\left(\\dfrac{1}{x}\\right)=ex^4+dx^3+cx^2+bx+a$이다. 두 식의 값이 $0$이 아닌 모든 실수 $x$에서 같으므로 계수를 비교하면 $e=a$, $d=b$이다.`,
            `따라서 $f(1)=2a+2b+c=${g(1)}$, $f(-1)=2a-2b+c=${g(-1)}$이다. 두 식을 변끼리 빼면 $4b=${4 * b}$이므로 $b=${b}$이고, 더하여 $2$로 나누면 $2a+c=${half}$이다.`,
            `$f(2)=17a+10b+4c=${g(2)}$에서 $17a+4c=${rest}$이고, 여기에서 $2a+c=${half}$의 $4$배를 빼면 $9a=${9 * a}$이다. 따라서 $a=${a}$, $c=${c}$이고 $f(x)=${f.tex}$이므로 $f(${v})=${g(v)}$이다.`,
          ],
        };
      },
      check([r, s, t, v]) {
        const f = unknown("abcde");
        const back = unknown("edcba");
        const rows = [
          ...identity(minus(f, back)),
          minus(put(f, "x", 1), E(r)),
          minus(put(f, "x", -1), E(s)),
          minus(put(f, "x", 2), E(t)),
        ];
        const cs = ints(rows, ["a", "b", "c", "d", "e"]);
        need(cs[0] !== 0);
        const g = poly(cs);
        const w = at(g, "x", int(v));
        return res(
          w,
          eq("a", cs[0]),
          eq("b", cs[1]),
          eq("c", cs[2]),
          eq("f(x)", g),
          eq(`f(${v})`, w),
        );
      },
    }),
    spec({
      key: "unchanged-by-reflection",
      format: "서술형",
      difficulty: "심화상",
      title: "치환하여도 바뀌지 않는 다항식",
      ability: "reasoning",
      plan: "일반적인 꼴에 대입한 식의 계수를 비교해 꼴을 정하고 거꾸로 확인한다.",
      why: "조건을 만족시키는 모든 꼴을 찾고 필요한 조건이 충분한지까지 밝혀야 한다.",
      concepts: [1, 3],
      pre: [PUT, EXPAND, SYSTEM],
      prompt:
        "차수가 $3$ 이하인 다항식 $f(x)$가 모든 실수 $x$에 대하여 $f(@-x)=f(x)$를 만족시키고, $f(0)=@$, $f(1)=@$이다. $f(x)$를 구하고, 구한 식이 조건을 만족시킴을 확인하는 과정까지 서술하시오.",
      args: [
        [2, 3, 1],
        [3, -1, 4],
        [4, 2, -5],
        [-1, 1, 3],
        [-2, 2, -3],
      ],
      make(s, b, d) {
        const f = C(b, -b * s, d);
        const one = f.put("x", 1).n;
        const S = `${s}-x`;
        const sum = V("b").plus(V("c"));
        const x1 = V("a")
          .times(-3 * s * s)
          .minus(V("b").times(2 * s))
          .minus(V("c"));
        return {
          branch: sign(s, "대입하는 식의 상수항"),
          slots: [s, d, one],
          answer: `$${f.tex}$`,
          steps: [
            [
              `$f(x)=ax^3+bx^2+cx+d$로 놓는다. $f(${S})$에서 $x^3$의 계수는 $-a$이므로 $-a=a$이고 $a=0$이다.`,
              `일반적인 꼴로 놓고 $x^3$의 계수를 비교하였다.`,
              `차수가 홀수이면 최고차항의 부호가 바뀌어 맞지 않음을 써도 된다.`,
              `처음부터 이차식이라고 두고 까닭을 쓰지 않았다.`,
            ],
            [
              `$f(${S})$에서 $x$의 계수는 $${x1.tex}$이므로 $a=0$일 때 $${
                V("b")
                  .times(-2 * s)
                  .minus(V("c")).tex
              }=c$이다. 따라서 $c=${V("b").times(-s).tex}$이다.`,
              `$x$의 계수를 비교한 식을 세웠다.`,
              `$x=0$을 대입한 $f(${s})=f(0)$을 이용해도 된다.`,
              `$(${S})^2$을 전개할 때 가운데 항을 빠뜨렸다.`,
            ],
            [
              `$f(0)=${d}$에서 $d=${d}$이고, $f(1)=${one}$에서 $${sum.tex}${sgn(d)}=${one}$이다. $c=${V("b").times(-s).tex}$를 대입하면 $b=${b}$, $c=${-b * s}$이다.`,
              `두 함숫값의 조건 가운데 하나를 바르게 썼다.`,
              `$f(x)=bx(x${sgn(-s)})+d$로 놓고 구해도 된다.`,
              `$c$를 $b$로 나타낸 식을 쓰지 않았다.`,
            ],
            `따라서 $f(x)=${f.tex}$이다.`,
            [
              `거꾸로 $f(x)=${X.times(b).tex}(x${sgn(-s)})${sgn(d)}$이고, $x$ 대신 $${S}$를 대입하면 $x(x${sgn(-s)})$은 $(${S})(-x)$가 되어 처음과 같다. 그러므로 $f(${S})=f(x)$가 모든 실수 $x$에 대하여 성립한다.`,
              `구한 식에 $${S}$를 대입하여 정리하려 하였다.`,
              `$f(${S})$를 끝까지 전개하여 $f(x)$와 견주어도 된다.`,
              `구한 식이 조건을 만족시키는지 확인하지 않았다.`,
            ],
          ],
        };
      },
      check([s, d0, d1]) {
        const f = unknown("abcd");
        const back = put(f, "x", E(`${s}-x`));
        const rows = [
          ...identity(minus(back, f)),
          minus(put(f, "x", 0), E(d0)),
          minus(put(f, "x", 1), E(d1)),
        ];
        // 계수를 비교한 식은 서로 겹칠 수 있으나 해는 하나이다.
        const [a, b, c, d] = ints(rows, ["a", "b", "c", "d"]);
        const g = poly([a, b, c, d]);
        need(same(put(g, "x", E(`${s}-x`)), g));
        return res(
          g,
          eq("a", a),
          coef(back, "x", 1),
          [eq("b", b), eq("c", c), eq("d", d)],
          eq("f(x)", g),
        );
      },
    }),
    spec({
      key: "all-polynomials-with-a-square-rule",
      format: "서술형",
      difficulty: "심화상",
      title: "조건을 만족시키는 다항식 모두 찾기",
      ability: "reasoning",
      plan: "계수를 비교한 다섯 식에서 이차항의 계수가 0인지에 따라 경우를 나눈다.",
      why: "계수의 관계식을 모두 만족시키는 경우를 빠짐없이 나누어 전체를 증명해야 한다.",
      concepts: [1, 3],
      pre: ["m3-03-01-c4", EXPAND],
      prompt:
        "차수가 $2$ 이하인 다항식 $f(x)$ 중에서 모든 실수 $x$에 대하여 $\\{f(x)\\}^2=@f(x^2)$을 만족시키는 것을 모두 구하고, 그 밖에는 없는 까닭을 서술하시오. (단, $f(x)=0$인 경우도 포함한다.)",
      args: [[2], [3], [-2], [5], [-3]],
      make(k) {
        const kx = V("b").times(k).tex;
        return {
          branch: sign(k, "곱한 수"),
          slots: [k],
          answer: `$0$, $${k}$, $${k}x$, $${k}x^2$`,
          steps: [
            [
              `$f(x)=ax^2+bx+c$로 놓으면 $\\{f(x)\\}^2=a^2x^4+2abx^3+(b^2+2ac)x^2+2bcx+c^2$이고 $${k}f(x^2)=${V("a").times(k).tex}x^4${tail(V("b").times(k))}x^2${tail(V("c").times(k))}$이다.`,
              `두 식 가운데 하나를 바르게 전개하였다.`,
              `차수가 $0$, $1$, $2$인 경우로 먼저 나누어도 된다.`,
              `$f(x^2)$에 $x^3$이나 $x$의 항이 있다고 보았다.`,
            ],
            [
              `계수를 비교하면 $a^2=${V("a").times(k).tex}$, $ab=0$, $b^2+2ac=${kx}$, $bc=0$, $c^2=${V("c").times(k).tex}$이다.`,
              `다섯 식 가운데 셋 이상을 바르게 세웠다.`,
              `$x=0$과 $x=1$을 대입한 식을 함께 써도 된다.`,
              `$x^2$의 계수에서 $2ac$를 빠뜨렸다.`,
            ],
            [
              `$a$가 $0$이 아니면 $a=${k}$이고 $ab=0$에서 $b=0$이다. 이때 셋째 식에서 $2ac=0$이므로 $c=0$이고 $f(x)=${k}x^2$이다.`,
              `$a$가 $0$이 아닌 경우에 $b=0$임을 보였다.`,
              `$c$의 값을 먼저 나누어 살펴도 된다.`,
              `$a=${k}$일 때 $c=${k}$도 된다고 하였다.`,
            ],
            [
              `$a=0$이고 $b$가 $0$이 아니면 셋째 식에서 $b=${k}$, $bc=0$에서 $c=0$이므로 $f(x)=${k}x$이다. $a=0$, $b=0$이면 $c^2=${V("c").times(k).tex}$에서 $c=0$ 또는 $c=${k}$이므로 $f(x)=0$ 또는 $f(x)=${k}$이다.`,
              `$a=0$인 경우를 $b$의 값에 따라 나누었다.`,
              `$f(x)=bx+c$를 바로 제곱하여 비교해도 된다.`,
              `$f(x)=0$인 경우를 빠뜨렸다.`,
            ],
            `네 식은 모두 다섯 식을 만족시키고, $a$, $b$의 값으로 모든 경우를 나누었으므로 이 밖에는 없다. 따라서 구하는 다항식은 $0$, $${k}$, $${k}x$, $${k}x^2$이다.`,
          ],
        };
      },
      check([m]) {
        const k = int(m);
        need(k !== 0);
        // a²=ka, c²=kc이고 b가 0이 아니면 a=c=0, b=k이다. 세 계수는 모두 0 또는 k이다.
        const found = [0, k].flatMap((a) =>
          [0, k].flatMap((b) =>
            [0, k].flatMap((c) => {
              const f = poly([a, b, c]);
              return same(power(f, 2), scale(put(f, "x", power(x, 2)), k))
                ? [f]
                : [];
            }),
          ),
        );
        need(found.length === 4);
        return res(
          found.map((f) => (isNil(f) ? "$0$" : show(f))).join(", "),
          power(E("ax^2+bx+c"), 2),
          [eq("a^2", E(`(${k})a`)), eq("b^2+2ac", E(`(${k})b`))],
          [eq("a", k), eq("f(x)", E(`(${k})x^2`))],
          [eq("b", k), eq("c", k), eq("f(x)", E(`(${k})x`))],
        );
      },
    }),
  ],
};
