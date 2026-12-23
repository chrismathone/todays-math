/** HC10201 복소수. 뜻, 분류, 서로 같을 조건만 쓰고 복소수끼리의 사칙연산은 다음 차시로 미룬다. */
import {
  E,
  coef,
  eq,
  int,
  isNil,
  minus,
  n,
  need,
  only,
  plus,
  put,
  range,
  rat,
  res,
  same,
  scale,
  solve,
  times,
  total,
  divide,
  val,
  type Sum,
} from "../../check";
import { distinctRealRoots } from "../../../reasoning/high/exact";
import { P, frac, num, p, sgn, wrap } from "../../mp";
import { spec, type HighLessonSpecs } from "../../spec";
import { boxed, list, near } from "../kit";
import { C, at, bothRoots, im, parts, prime, re, roots } from "./check";
import { cnum, cross, elim, either, factored, isPrime, quad } from "./kit";

const LINEAR = "m1-03-06-c5";
const VALUE = "m1-03-01-c4";
const SYSTEM = "m2-03-02-c3";
const FACTOR = "m3-02-02-c7";
const SOLVE2 = "m3-03-01-c5";
const SQUARE = "m3-02-02-c5";
const REAL = "m3-01-02-c7";

/** 두 미지수의 값이 정해지는 문항의 답 */
const xy = (x: number, y: number) => `$x=${x}$, $y=${y}$`;
/** 두 식이 모두 0이 되는 x, y를 발문에서 다시 푼다. */
const solveXY = (f: Sum, g: Sum) =>
  solve([f, g], ["x", "y"]).map((v) => int(rat(v)));

export const c01: HighLessonSpecs = {
  lesson: "HC10201",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "read-parts",
      format: "객관식",
      difficulty: "기본",
      title: "실수부분과 허수부분으로 만든 식의 값",
      ability: "understanding",
      plan: "복소수를 실수부분과 허수부분이 드러나는 꼴로 고쳐 두 실수를 읽는다.",
      why: "쓴 차례가 바뀌거나 분수로 묶인 꼴에서도 허수부분을 부호까지 실수로 읽어야 한다.",
      concepts: [2, 3],
      pre: [VALUE, "m1-03-03-c4"],
      prompt: [
        "복소수 $@$의 실수부분을 $a$, 허수부분을 $b$라 할 때, $@a@b$의 값은?",
        "복소수 $@$의 실수부분을 $a$, 허수부분을 $b$라 할 때, $a@b$의 값은?",
      ],
      args: [
        [0, "4-7i", 4, -7, 2, 1],
        [0, "\\dfrac{6-8i}{2}", 3, -4, 1, -2],
        [1, "-5i", 0, -5, 1, -3],
        [0, "3i-2", -2, 3, 1, -2],
        [0, "\\dfrac{-9+12i}{3}", -3, 4, 2, 3],
      ],
      make(form, t, a, b, u, v) {
        const r = u * a + v * b;
        const std = cnum(a, b);
        return {
          branch: t.includes("frac")
            ? "분수로 묶인 꼴"
            : a
              ? "두 부분이 모두 있음"
              : "실수부분이 0",
          form,
          slots: form ? [t, sgn(v)] : [t, u, sgn(v)],
          answer: `$${r}$`,
          steps: [
            t === std
              ? a
                ? `복소수 $${t}$에서 $i$가 곱해지지 않은 부분이 실수부분이고, $i$에 곱해진 실수가 허수부분이다.`
                : `$${t}=0+(${b})i$이므로 $i$가 곱해지지 않은 부분은 $0$이다.`
              : `주어진 수를 실수부분과 허수부분이 드러나게 쓰면 $${t}=${std}$이다.`,
            `허수부분은 $i$를 뺀 실수이므로 $a=${a}$, $b=${b}$이다.`,
            `따라서 $${u === 1 ? "" : u}a${v === 1 ? "+" : sgn(v)}b=${u === 1 ? "" : `${u}\\times `}${u === 1 ? a : wrap(a)}${v < 0 ? "-" : "+"}${Math.abs(v) === 1 ? "" : `${Math.abs(v)}\\times `}${wrap(b)}=${r}$이다.`,
          ],
          wrong: [
            [u * a - v * b, "허수부분의 부호를 반대로 읽었다."],
            [u * b + v * a, "실수부분과 허수부분을 바꾸어 읽었다."],
            [v * b, "실수부분을 식에 넣지 않았다."],
            [u * a, "허수부분을 식에 넣지 않았다."],
            ...near(r, "식의 값을 계산할 때 덧셈을 잘못했다."),
          ],
        };
      },
      check(s, form) {
        const [a, b] = parts(s[0]);
        const [u, v] = form ? [1, int(s[1])] : [int(s[1]), int(s[2])];
        return res(plus(scale(a, u), scale(b, v)), eq("a", a), eq("b", b));
      },
    }),
    spec({
      key: "count-kinds",
      format: "객관식",
      difficulty: "기본",
      title: "허수와 순허수의 개수",
      ability: "understanding",
      plan: "허수단위의 제곱을 실수로 고친 뒤 허수부분과 실수부분이 0인지를 차례로 본다.",
      why: "겉모양에 $i$가 있어도 실수일 수 있고, 근호가 있어도 실수일 수 있음을 구별해야 한다.",
      concepts: [2, 4],
      pre: [REAL],
      prompt:
        "다음 여섯 개의 수 중에서 허수의 개수를 $m$, 순허수의 개수를 $n$이라 할 때, $m+n$의 값은?\n\n$@$, $@$, $@$, $@$, $@$, $@$",
      args: [
        [
          [
            "3-2i",
            "\\sqrt{5}",
            "i^2=-1",
            "-4i",
            "\\dfrac{7}{9}",
            "1+\\sqrt{2}",
          ],
        ],
        [["6i", "-7", "2+i", "i^2+3=2", "\\dfrac{i}{2}", "5-5i"]],
        [["\\sqrt{3}i", "4i^2=-4", "1-i", "-\\sqrt{7}", "8", "i^2+i=-1+i"]],
        [["-i", "3i^2-8=-11", "\\dfrac{1}{4}", "2i-9", "-6i", "\\sqrt{2}i"]],
        [
          [
            "i^2-i=-1-i",
            "\\dfrac{5-i}{3}",
            "\\sqrt{11}",
            "-2i",
            "-2",
            "7+\\sqrt{3}i",
          ],
        ],
      ],
      make(items) {
        const kind = (t: string) => {
          const v = t.split("=").at(-1)!;
          if (!v.includes("i")) return "real";
          return /^-?(?:\d+|\\sqrt\{\d+\}|\\dfrac\{i\}\{\d+\})?i?$/.test(v)
            ? "pure"
            : "mixed";
        };
        const by = (k: string) => items.filter((t) => kind(t) === k);
        const [real, pure, mixed] = [by("real"), by("pure"), by("mixed")];
        const [m, k] = [pure.length + mixed.length, pure.length];
        return {
          branch: items.some((t) => /=.*i/.test(t))
            ? "고쳐도 허수인 수가 있음"
            : items.some((t) => t.includes("="))
              ? "고치면 실수인 수가 있음"
              : "그대로 구별됨",
          slots: items.map((t) => t.split("=")[0]),
          answer: `$${m + k}$`,
          steps: [
            `$i^2=-1$을 써서 정리하였을 때 허수부분이 $0$이면 실수이고, $0$이 아니면 허수이다. 허수 가운데 실수부분이 $0$인 수가 순허수이다.`,
            `실수는 ${list(real)}이다.${real.some((t) => t.includes("sqrt")) ? " 근호가 있는 수도 $i$가 없으면 실수이다." : ""}`,
            `순허수는 ${list(pure)}이고, 순허수가 아닌 허수는 ${list(mixed)}이다.`,
            `따라서 $m=${m}$, $n=${k}$이므로 $m+n=${m + k}$이다. 실수 $${real.length}$개와 허수 $${m}$개를 더하면 $6$개이므로 빠뜨린 수가 없다.`,
          ],
          wrong: [
            [m, "순허수의 개수를 더하지 않았다."],
            [mixed.length, "순허수를 허수에서 뺐다."],
            [m + k + 1, "$i^2$이 들어 있는 실수를 허수로 세었다."],
            [m + k + 2, "근호가 있는 실수를 허수로 세었다."],
            ...near(m + k, "정리하지 않은 채로 개수를 세었다."),
          ],
        };
      },
      check(s) {
        const z = s.map(C);
        const m = z.filter((v) => !isNil(im(v)));
        const pure = m.filter((v) => isNil(re(v)));
        return res(m.length + pure.length, [
          ...z,
          eq("m", m.length),
          eq("n", pure.length),
        ]);
      },
    }),
    spec({
      key: "equal-one-letter-each",
      format: "단답형",
      difficulty: "기본",
      title: "실수부분끼리, 허수부분끼리 견주어 구하는 두 실수",
      ability: "calculation",
      plan: "양변의 실수부분끼리, 허수부분끼리 같다고 놓아 일차방정식 두 개를 푼다.",
      why: "등식 하나에서 실수의 등식 두 개가 나옴을 알고 어느 변에 미지수가 있는지 가려야 한다.",
      concepts: [1, 3],
      pre: [LINEAR],
      prompt: [
        "두 실수 $x$, $y$가 $(@)+(@)i=@$을 만족할 때, $x$, $y$의 값을 각각 구하시오.",
        "두 실수 $x$, $y$가 $(@)@i=@+(@)i$를 만족할 때, $x$, $y$의 값을 각각 구하시오.",
      ],
      args: [
        [0, [2, -3], [1, 1], 5, -4],
        [1, [3, 2], [2, -4], 8, 6],
        [0, [-1, 4], [3, -6], 9, 3],
        [1, [5, -1], [-1, 2], 14, -7],
        [0, [3, 7], [2, -6], -2, 0],
      ],
      make(form, f, g, a, b) {
        const [F, G] = [P.coef(f), P.coef(g, "y")];
        const [x, y] = [(a - f[1]) / f[0], (b - g[1]) / g[0]];
        return {
          branch: form
            ? "양변에 미지수가 나뉘어 있음"
            : b
              ? "우변이 허수"
              : "우변이 실수",
          form,
          slots: form ? [F.tex, sgn(b), a, G.tex] : [F.tex, G.tex, cnum(a, b)],
          answer: xy(x, y),
          steps: [
            `$x$, $y$가 실수이므로 $${F.tex}$과 $${G.tex}$도 실수이다. 두 복소수가 서로 같으면 실수부분끼리, 허수부분끼리 각각 같다.${b ? "" : ` 우변 $${a}$는 허수부분이 $0$인 복소수이다.`}`,
            `실수부분에서 $${F.tex}=${a}$이므로 $x=${x}$이고, 허수부분에서 $${G.tex}=${b}$이므로 $y=${y}$이다.`,
            `이 값을 대입하면 양변이 모두 $${cnum(a, b)}$이 되어 등식이 성립한다.`,
          ],
        };
      },
      check(s, form) {
        const f = form
          ? minus(E(`(${s[0]})${s[1]}i`), E(`${s[2]}+(${s[3]})i`))
          : minus(E(`(${s[0]})+(${s[1]})i`), E(s[2]));
        const [x, y] = solveXY(re(f), im(f));
        return res(xy(x, y), [eq("x", x), eq("y", y)]);
      },
    }),
    spec({
      key: "value-when-real",
      format: "단답형",
      difficulty: "기본",
      title: "실수가 되는 복소수의 값",
      ability: "calculation",
      plan: "허수부분을 0으로 놓아 문자의 값을 정하고 실수부분에 대입한다.",
      why: "실수라는 말을 허수부분의 등식으로 바꾸고, 구한 값이 아니라 수 자체를 답해야 한다.",
      concepts: [3, 4],
      pre: [LINEAR, VALUE],
      prompt:
        "실수 $k$에 대하여 복소수 $z=(@)+(@)i$가 실수일 때, $z$의 값을 구하시오.",
      args: [
        [
          [3, -1],
          [2, -6],
        ],
        [
          [-2, 5],
          [3, 6],
        ],
        [
          [4, 1],
          [2, -1],
        ],
        [
          [1, -7],
          [-1, 4],
        ],
        [
          [6, -5],
          [3, -2],
        ],
      ],
      make(f, g) {
        const [F, G] = [P.coef(f, "k"), P.coef(g, "k")];
        const whole = g[1] % g[0] === 0;
        const k = whole ? `${-g[1] / g[0]}` : `\\dfrac{${-g[1]}}{${g[0]}}`;
        const z = (-g[1] * f[0]) / g[0] + f[1];
        return {
          branch: whole ? "정수에서 실수가 됨" : "분수에서 실수가 됨",
          slots: [F.tex, G.tex],
          answer: `$${z}$`,
          steps: [
            `$k$가 실수이므로 $z$의 실수부분은 $${F.tex}$, 허수부분은 $${G.tex}$이다.`,
            `$z$가 실수이려면 허수부분이 $0$이어야 하므로 $${G.tex}=0$에서 $k=${k}$이다.`,
            `이때 $z$는 실수부분과 같으므로 $z=${f[0] === 1 ? "" : `${f[0]}\\times `}${whole ? (f[0] === 1 ? k : wrap(Number(k))) : k}${sgn(f[1])}=${z}$이다.`,
          ],
        };
      },
      check([f, g]) {
        const [k] = solve([E(g)], ["k"]);
        const z = put(E(f), "k", rat(k));
        return res(z, eq("k", k), E(g));
      },
    }),
    spec({
      key: "equal-with-letters-on-both-sides",
      format: "서술형",
      difficulty: "기본",
      title: "양변에 미지수가 섞인 두 복소수의 상등",
      ability: "calculation",
      plan: "부분별로 같다고 놓은 두 식을 정리하여 연립방정식으로 푼다.",
      why: "두 부분의 등식을 세운 뒤 같은 문자를 모아 연립방정식으로 잇는 과정을 써야 한다.",
      concepts: [1],
      pre: [SYSTEM, "m1-03-06-c1"],
      prompt:
        "두 실수 $x$, $y$가 $(@)+(@)i=(@)+(@)i$를 만족한다. $x$, $y$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        ["3x+y", "x-2y", "x+7", "y-7"],
        ["2x-y", "4x+3y", "y+8", "x+6"],
        ["x+4y", "5x-y", "2y+1", "3x-8"],
        ["x+y", "3x-2y", "5-x", "y+21"],
        ["2x+5y", "x+y", "3y-6", "-x-7"],
      ],
      make(a, b, c, d) {
        const [F, G] = [p(a).minus(p(c)), p(b).minus(p(d))];
        const [x, y] = cross(F, G);
        const row = (f: P) => {
          const k = f.put("x", 0).put("y", 0);
          return `${f.minus(k).tex}=${k.times(-1).tex}`;
        };
        return {
          branch:
            F.at("y", 1).n * G.at("y", 1).n < 0
              ? "한 문자의 계수의 부호가 다름"
              : "한 문자의 계수의 부호가 같음",
          slots: [a, b, c, d],
          answer: xy(x, y),
          steps: [
            `$x$, $y$가 실수이므로 괄호 안의 식은 모두 실수이다.`,
            `따라서 두 복소수가 서로 같으려면 실수부분끼리, 허수부분끼리 각각 같아야 한다.`,
            [
              `실수부분에서 $${a}=${c}$, 허수부분에서 $${b}=${d}$이고, 미지수를 좌변으로 모으면 $${row(F)}$, $${row(G)}$이다.`,
              `실수부분과 허수부분의 등식 가운데 하나를 바르게 세우고 정리하였다.`,
              `우변을 모두 좌변으로 옮겨 실수부분과 허수부분이 모두 $0$이라고 놓아도 된다.`,
              `한쪽 복소수의 실수부분을 다른 쪽의 허수부분과 같다고 놓았다.`,
            ],
            [
              `${elim(F, G)}이다.`,
              `한 문자를 없애 일차방정식 하나를 바르게 얻었다.`,
              `한 식을 한 문자에 대하여 정리하여 다른 식에 대입해도 된다.`,
              `한 문자를 없앨 때 우변의 수를 함께 계산하지 않았다.`,
            ],
            `대입하면 양변이 모두 $${cnum(p(a).put("x", x).put("y", y).n, p(b).put("x", x).put("y", y).n)}$이 되므로 구한 값이 맞다.`,
          ],
        };
      },
      check([a, b, c, d]) {
        const [f, g] = [minus(E(a), E(c)), minus(E(b), E(d))];
        const letters = (s: Sum) => minus(s, put(put(s, "x", 0), "y", 0));
        const [x, y] = solveXY(f, g);
        return res(
          xy(x, y),
          [letters(f), letters(g)],
          [eq("x", x), eq("y", y)],
        );
      },
    }),
    spec({
      key: "real-pure-never-zero",
      format: "서술형",
      difficulty: "기본",
      title: "실수가 될 때와 순허수가 될 때",
      ability: "reasoning",
      plan: "허수부분과 실수부분이 0이 되는 값을 따로 구하고 두 값이 다름을 확인한다.",
      why: "순허수의 두 조건과 0이 되는 조건을 구별하여 같은 값이 될 수 없음을 말해야 한다.",
      concepts: [3, 4],
      pre: [LINEAR],
      prompt:
        "실수 $k$에 대하여 $z=(@)+(@)i$이다. $z$가 실수가 되는 $k$의 값과 순허수가 되는 $k$의 값을 각각 구하고, $z=0$이 되는 실수 $k$가 없는 이유를 서술하시오.",
      args: [
        [
          [2, 4],
          [1, -3],
        ],
        [
          [3, -6],
          [2, 2],
        ],
        [
          [-1, 5],
          [4, -8],
        ],
        [
          [2, -8],
          [-3, -9],
        ],
        [
          [5, 10],
          [-2, 8],
        ],
      ],
      make(f, g) {
        const [F, G] = [P.coef(f, "k"), P.coef(g, "k")];
        const [a, b] = [-f[1] / f[0], -g[1] / g[0]];
        const rest = g[0] * a + g[1];
        return {
          branch: b > a ? "실수가 되는 값이 더 큼" : "순허수가 되는 값이 더 큼",
          slots: [F.tex, G.tex],
          answer: `실수일 때 $k=${b}$, 순허수일 때 $k=${a}$`,
          steps: [
            `$k$가 실수이므로 $z$의 실수부분은 $${F.tex}$, 허수부분은 $${G.tex}$이다.`,
            [
              `$z$가 실수이려면 허수부분이 $0$이어야 하므로 $${G.tex}=0$에서 $k=${b}$이다.`,
              `실수가 되는 조건을 허수부분의 등식으로 나타내었다.`,
              `$z$에서 $i$가 없어져야 한다고 설명하고 같은 식을 풀어도 된다.`,
              `실수부분을 $0$으로 놓았다.`,
            ],
            [
              `$z$가 순허수이려면 실수부분은 $0$이고 허수부분은 $0$이 아니어야 한다. $${F.tex}=0$에서 $k=${a}$이고, 이때 허수부분은 $${rest}$이므로 조건에 맞다.`,
              `실수부분을 $0$으로 놓아 $k$의 값을 구하였다.`,
              `$k=${a}$를 대입한 $z=${cnum(0, rest)}$를 써서 순허수임을 보여도 된다.`,
              `허수부분이 $0$이 아닌지 확인하지 않았다.`,
            ],
            `$z=0$이려면 실수부분과 허수부분이 동시에 $0$이어야 한다.`,
            `그런데 실수부분은 $k=${a}$에서만, 허수부분은 $k=${b}$에서만 $0$이 되고 두 값이 다르므로 $z=0$이 되는 실수 $k$는 없다.`,
          ],
        };
      },
      check([f, g]) {
        const [a] = solve([E(f)], ["k"]);
        const [b] = solve([E(g)], ["k"]);
        need(!a.eq(b));
        return res(
          `실수일 때 $k=${int(rat(b))}$, 순허수일 때 $k=${int(rat(a))}$`,
          eq("k", b),
          [eq("k", a), put(E(g), "k", rat(a))],
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "pure-from-two-quadratics",
      format: "객관식",
      difficulty: "응용",
      title: "두 이차식으로 된 복소수가 순허수가 되는 값",
      ability: "reasoning",
      plan: "실수부분의 근을 구한 뒤 허수부분도 0이 되는 근을 걸러 낸다.",
      why: "이차방정식의 두 근 가운데 허수부분까지 0으로 만드는 것은 버려야 한다.",
      concepts: [3, 4],
      pre: [FACTOR, SOLVE2],
      prompt:
        "복소수 $(@)+(@)i$가 순허수가 되도록 하는 모든 실수 $x$의 값의 합은?",
      args: [
        [
          [2, -3],
          [2, 5],
        ],
        [
          [1, 4],
          [-2, 3],
        ],
        [
          [-4, 6],
          [-4, 1],
        ],
        [
          [5, -1],
          [5, -6],
        ],
        [
          [-2, 7],
          [2, 3],
        ],
      ],
      make([r, s], [t, u]) {
        const [F, G] = [quad(r, s), quad(t, u)];
        const v = (x: number) => (x - t) * (x - u);
        const good = [r, s].filter((x) => v(x));
        const sum = good.reduce((a, b) => a + b, 0);
        const bad = [r, s].find((x) => !v(x));
        return {
          branch: bad === undefined ? "두 근이 모두 맞음" : "한 근을 버림",
          slots: [F.tex, G.tex],
          answer: `$${sum}$`,
          steps: [
            `순허수는 실수부분이 $0$이고 허수부분이 $0$이 아닌 복소수이다.`,
            `실수부분에서 $${F.tex}=${factored(r, s)}=0$이므로 ${either("x", [r, s])}이다.`,
            `허수부분은 $${G.tex}=${factored(t, u)}$이고, $x=${r}$일 때 $${v(r)}$, $x=${s}$일 때 $${v(s)}$이다.`,
            bad === undefined
              ? `두 값에서 허수부분이 모두 $0$이 아니므로 둘 다 조건에 맞고, 그 합은 $${r}+${wrap(s)}=${sum}$이다.`
              : `$x=${bad}$이면 복소수가 $0$이 되어 순허수가 아니다. 따라서 조건에 맞는 값은 $x=${sum}$뿐이고, 구하는 합도 $${sum}$이다.`,
          ],
          wrong: [
            bad === undefined
              ? [r, "두 근 가운데 하나만 구했다."]
              : [r + s, "허수부분이 $0$이 되는 근을 버리지 않았다."],
            [t + u, "허수부분이 $0$이 되는 값의 합을 구했다."],
            [-sum, "인수분해한 식에서 근의 부호를 반대로 읽었다."],
            bad === undefined
              ? [s, "두 근 가운데 하나만 구했다."]
              : [bad, "버려야 할 근을 답했다."],
            [r * s, "근의 합 대신 곱을 구했다."],
            ...near(sum, "근을 더할 때 계산을 잘못했다."),
          ],
        };
      },
      check([f, g]) {
        const all = bothRoots(E(f));
        const rest = all.map((v) => at(E(g), "x", v));
        const good = all.filter((_, i) => rest[i]);
        return res(
          good.reduce((a, b) => a + b, 0),
          [...all.map((v) => eq("x", v)), ...rest, E(g)],
        );
      },
    }),
    spec({
      key: "judge-statements-by-k",
      format: "객관식",
      difficulty: "응용",
      title: "문자의 값에 따른 복소수의 종류",
      ability: "understanding",
      plan: "각 값을 대입한 복소수를 직접 써서 실수, 순허수, 0인지를 판단한다.",
      why: "순허수와 0을 구별하고, 0이 되는 값이 있는지는 두 조건을 함께 보아야 한다.",
      concepts: [3, 4],
      pre: ["m1-03-01-c7", "m3-03-01-c7"],
      prompt: [
        "실수 $k$에 대하여 $z=(@)+(@)i$일 때, <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $k=@$이면 $z$는 실수이다.\nㄴ. $k=@$이면 $z$는 순허수이다.\nㄷ. $z=0$이 되는 실수 $k$가 있다.",
        "실수 $k$에 대하여 $z=(@)+(@)i$일 때, <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $k=@$이면 $z$는 실수이다.\nㄴ. $k=@$이면 $z$는 순허수이다.\nㄷ. $z$가 순허수가 되는 실수 $k$는 $@$개이다.",
      ],
      args: [
        [0, 3, 3, 3, -3, 0],
        [0, 2, 5, 5, 2, 0],
        [0, 4, -4, 4, 4, 0],
        [1, 1, 1, -1, 1, 1],
        [1, 5, 2, 2, -2, 2],
      ],
      make(form, m, c, a, b, count) {
        const [F, G] = [P.coef([1, 0, -m * m], "k"), P.coef([1, -c], "k")];
        const z = (k: number) => [k * k - m * m, k - c] as const;
        const [za, zb] = [z(a), z(b)];
        const pure = [m, -m].filter((k) => k !== c);
        const meets = pure.length < 2;
        const ok = [
          !za[1],
          !zb[0] && !!zb[1],
          form ? pure.length === count : meets,
        ];
        const { answer, wrong } = boxed(ok, [
          "허수부분이 $0$인지를 잘못 판단했다.",
          "순허수의 두 조건 가운데 하나를 확인하지 않았다.",
          "실수부분과 허수부분이 동시에 $0$이 되는 값이 있는지를 잘못 판단했다.",
        ]);
        const kind = ([u, v]: readonly [number, number]) =>
          v ? (u ? "순허수가 아닌 허수" : "순허수") : "실수";
        return {
          branch: meets ? "0이 되는 값이 있음" : "0이 되는 값이 없음",
          form,
          slots: form ? [F.tex, G.tex, a, b, count] : [F.tex, G.tex, a, b],
          answer,
          steps: [
            `ㄱ. $k=${a}$이면 $z=${cnum(...za)}$이므로 $z$는 ${kind(za)}이다. 따라서 ㄱ은 ${ok[0] ? "옳다" : "옳지 않다"}.`,
            `ㄴ. $k=${b}$이면 $z=${cnum(...zb)}$이므로 $z$는 ${kind(zb)}이다. 따라서 ㄴ은 ${ok[1] ? "옳다" : "옳지 않다"}.`,
            `ㄷ. 실수부분은 ${either("k", [m, -m])}일 때 $0$이고, 허수부분은 $k=${c}$일 때 $0$이다. ${meets ? `$k=${c}$이면 두 부분이 모두 $0$이므로 $z=0$이고, 순허수가 되는 값은 $k=${pure[0]}$ 하나이다.` : `두 부분이 동시에 $0$이 되는 값은 없으므로 $z=0$일 수 없고, 순허수가 되는 값은 ${either("k", pure)}의 $2$개이다.`} 따라서 ㄷ은 ${ok[2] ? "옳다" : "옳지 않다"}.`,
            `그러므로 옳은 것은 ${answer}이다.`,
          ],
          wrong,
        };
      },
      check([f, g, a, b, count]) {
        const z = (k: number) =>
          plus(put(E(f), "k", k), times(put(E(g), "k", k), E("i")));
        const [u, v] = [z(int(a)), z(int(b))];
        const zeros = bothRoots(E(f), "k");
        const pure = zeros.filter((k) => at(E(g), "k", k));
        const ok = [
          isNil(im(u)),
          isNil(re(v)) && !isNil(im(v)),
          count === undefined
            ? pure.length < zeros.length
            : pure.length === int(count),
        ];
        return res(["ㄱ", "ㄴ", "ㄷ"].filter((_, i) => ok[i]).join(", "), [
          eq("z", u),
          eq("z", v),
          ...roots(E(g), "k").map((k) => eq("k", k)),
        ]);
      },
    }),
    spec({
      key: "square-sum-from-equality",
      format: "단답형",
      difficulty: "응용",
      title: "서로 같은 복소수에서 얻는 제곱의 합",
      ability: "calculation",
      plan: "두 부분에서 합이나 차와 곱을 읽고 제곱의 합으로 고친다.",
      why: "두 미지수를 따로 구하지 않고 곱셈공식의 변형으로 바로 이어야 계산이 짧다.",
      concepts: [1],
      pre: ["m3-02-01-c9", "h1-01-04-c1"],
      prompt: [
        "두 실수 $x$, $y$에 대하여 $(x+y)+xyi=@$일 때, $x^2+y^2$의 값을 구하시오.",
        "두 실수 $x$, $y$에 대하여 $(x-y)+xyi=@$일 때, $x^2+y^2$의 값을 구하시오.",
      ],
      args: [
        [0, 5, 3],
        [1, 4, -1],
        [0, -6, 2],
        [1, -3, 5],
        [0, 7, -2],
      ],
      make(form, s, m) {
        const r = s * s + (form ? 2 : -2) * m;
        const [name, op] = form ? ["x-y", "+"] : ["x+y", "-"];
        return {
          branch: form ? "차와 곱이 주어짐" : "합과 곱이 주어짐",
          form,
          slots: [cnum(s, m)],
          answer: `$${r}$`,
          steps: [
            `$x$, $y$가 실수이면 $${name}$와 $xy$도 실수이므로 양변의 실수부분끼리, 허수부분끼리 견줄 수 있다.`,
            `따라서 $${name}=${s}$, $xy=${m}$이다.`,
            `$(${name})^2=x^2${form ? "-" : "+"}2xy+y^2$이므로 $x^2+y^2=(${name})^2${op}2xy=${wrap(s)}^2${op}2\\times ${wrap(m)}=${r}$이다.`,
          ],
        };
      },
      check([t], form) {
        const [s, m] = parts(t).map(int);
        // 두 수를 근호로 직접 나타내어 제곱을 더한다. y=x-s 또는 y=s-x
        const D = form ? s * s + 4 * m : s * s - 4 * m;
        need(D >= 0);
        const x = E(`\\dfrac{(${s})+\\sqrt{${D}}}{2}`);
        const y = form ? minus(x, n(s)) : minus(n(s), x);
        need(int(times(x, y)) === m);
        return res(plus(times(x, x), times(y, y)), [
          eq("xy", m),
          eq(form ? "x-y" : "x+y", s),
        ]);
      },
    }),
    spec({
      key: "absolute-value-real-part",
      format: "단답형",
      difficulty: "응용",
      title: "절댓값이 있는 실수부분",
      ability: "calculation",
      plan: "실수부분의 절댓값에서 두 경우를 나누고 허수부분으로 짝이 되는 값을 구한다.",
      why: "절댓값에서 생기는 두 경우를 끝까지 이어야 다른 미지수의 값이 모두 나온다.",
      concepts: [1, 3],
      pre: ["m1-02-02-c4", LINEAR],
      prompt:
        "두 실수 $x$, $y$가 $|x@|+(x+y)i=@$을 만족할 때, 가능한 모든 $y$의 값의 곱을 구하시오.",
      args: [
        [2, 5, 4],
        [-1, 3, 6],
        [4, 4, -1],
        [-3, 2, 0],
        [1, 6, 5],
      ],
      make(a, r, s) {
        const [x1, x2] = [a + r, a - r];
        const [y1, y2] = [s - x1, s - x2];
        return {
          branch: s ? "우변이 허수" : "우변이 실수",
          slots: [sgn(-a), cnum(r, s)],
          answer: `$${y1 * y2}$`,
          steps: [
            `$|x${sgn(-a)}|$와 $x+y$는 실수이므로 실수부분에서 $|x${sgn(-a)}|=${r}$, 허수부분에서 $x+y=${s}$이다.`,
            `절댓값이 $${r}$인 수는 $${r}$과 $${-r}$이므로 $x${sgn(-a)}=${r}$ 또는 $x${sgn(-a)}=${-r}$이고, $x=${x1}$ 또는 $x=${x2}$이다.`,
            `$x=${x1}$이면 $y=${s}-${wrap(x1)}=${y1}$이고, $x=${x2}$이면 $y=${s}-${wrap(x2)}=${y2}$이다.`,
            `두 경우 모두 처음 등식을 만족하므로 구하는 곱은 $${wrap(y1)}\\times ${wrap(y2)}=${y1 * y2}$이다.`,
          ],
        };
      },
      check([a, z]) {
        const [r, s] = parts(z).map(int);
        const xs = range(-60, 60).filter((x) => Math.abs(x + int(a)) === r);
        need(xs.length === 2);
        const ys = xs.map((x) => s - x);
        return res(ys[0] * ys[1], [
          ...xs.map((x) => eq("x", x)),
          ...ys.map((y) => eq("y", y)),
        ]);
      },
    }),
    spec({
      key: "imaginary-with-positive-real-part",
      format: "서술형",
      difficulty: "응용",
      title: "실수부분이 양수인 허수",
      ability: "reasoning",
      plan: "실수부분의 부등식으로 자연수의 범위를 정하고 허수부분이 0이 되는 수를 뺀다.",
      why: "부등식으로 얻은 범위와 허수라는 조건을 함께 만족하는 수만 남겨야 한다.",
      concepts: [3, 4],
      pre: ["m2-02-03-c1", SOLVE2],
      prompt:
        "자연수 $k$에 대하여 복소수 $(@)+(@)i$가 허수이고 실수부분이 양수이다. 이를 만족하는 모든 $k$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        [9, 2, [1, 3]],
        [20, 3, [2, 5]],
        [11, 2, [4, 9]],
        [13, 4, [3, -2]],
        [16, 3, [1, 5]],
      ],
      make(a, b, [r, s]) {
        const G = quad(r, s, "k");
        const top = Math.floor(a / b);
        const all = range(1, top);
        const good = all.filter((k) => k !== r && k !== s);
        const cut = [r, s].filter((k) => k >= 1 && k <= top);
        return {
          branch:
            cut.length === 2 ? "범위에서 두 수를 뺌" : "범위에서 한 수를 뺌",
          slots: [`${a}-${b}k`, G.tex],
          answer: list(good),
          steps: [
            `$k$가 자연수이므로 실수부분은 $${a}-${b}k$, 허수부분은 $${G.tex}$이다.`,
            [
              `실수부분이 양수이므로 $${a}-${b}k>0$에서 $k<\\dfrac{${a}}{${b}}$이고, 이를 만족하는 자연수는 ${list(all)}이다.`,
              `실수부분에 대한 부등식을 바르게 세웠다.`,
              `$k=1$부터 차례로 대입하여 실수부분이 양수인 동안의 수를 찾아도 된다.`,
              `양변을 음수로 나눌 때 부등호의 방향을 바꾸지 않았다.`,
            ],
            [
              `허수이려면 허수부분이 $0$이 아니어야 한다. $${G.tex}=${factored(r, s, "k")}=0$의 해는 ${either("k", [r, s])}이므로 이 값은 될 수 없다.`,
              `허수부분이 $0$이 되는 값을 구하였다.`,
              `범위 안의 수를 허수부분에 하나씩 대입하여 $0$이 되는지 보아도 된다.`,
              `허수부분이 $0$이 되는 값만 남기고 나머지를 버렸다.`,
            ],
            `범위 안의 자연수에서 ${list(cut)}를 빼면 ${list(good)}만 남는다.`,
            `남은 수에서는 실수부분이 양수이고 허수부분이 $0$이 아니므로 구하는 $k$의 값은 ${list(good)}이다.`,
          ],
        };
      },
      check([f, g]) {
        const F = E(f);
        const cut = bothRoots(E(g), "k");
        const good = range(1, 100).filter(
          (k) => at(F, "k", k) > 0 && !cut.includes(k),
        );
        const edge = val(put(F, "k", 0)).div(val(coef(F, "k", 1)).neg());
        return res(
          list(good),
          rat(edge),
          cut.map((k) => eq("k", k)),
        );
      },
    }),
    spec({
      key: "ratio-and-sum-of-parts",
      format: "서술형",
      difficulty: "응용",
      title: "두 부분의 비와 합으로 정하는 복소수",
      ability: "problem_solving",
      plan: "두 부분을 새 미지수로 놓아 값을 먼저 정하고, 그 값으로 다시 연립방정식을 세운다.",
      why: "두 부분의 관계에서 복소수를 먼저 정한 뒤 원래의 미지수로 돌아가는 두 번의 연립이 필요하다.",
      concepts: [1, 3],
      pre: [SYSTEM, "m2-03-06-c1"],
      prompt:
        "두 실수 $x$, $y$에 대하여 복소수 $z=(@)+(@)i$의 실수부분은 허수부분의 $@$배이고, 실수부분과 허수부분의 합은 $@$이다. $z$와 $x$, $y$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        ["x+y", "x-2y", 2, 9],
        ["x+y", "x-y", 3, -8],
        ["3x+y", "x-y", -2, 4],
        ["3x+2y", "x+y", 4, 10],
        ["x-2y", "x+y", -3, 6],
      ],
      make(f, g, m, s) {
        const b = s / (m + 1);
        const a = m * b;
        const [x, y] = cross(p(f).minus(a), p(g).minus(b));
        return {
          branch: m > 0 ? "두 부분의 부호가 같음" : "두 부분의 부호가 다름",
          slots: [f, g, m, s],
          answer: `$z=${cnum(a, b)}$, ${xy(x, y)}`,
          steps: [
            `$z$의 실수부분을 $a$, 허수부분을 $b$라 하면 $a$, $b$는 실수이다.`,
            [
              `조건에서 $a=${m}b$, $a+b=${s}$이다. 앞의 식을 뒤의 식에 대입하면 $${m}b+b=${s}$이므로 $b=${b}$, $a=${a}$이다.`,
              `두 조건을 $a$, $b$에 대한 등식으로 바르게 나타내었다.`,
              `$x$, $y$의 식을 그대로 두고 두 조건을 바로 연립방정식으로 써도 된다.`,
              `실수부분과 허수부분의 역할을 바꾸어 식을 세웠다.`,
            ],
            `따라서 $z=${cnum(a, b)}$이고, 두 복소수가 서로 같을 조건을 쓸 수 있다.`,
            [
              `두 부분을 견주면 $${f}=${a}$, $${g}=${b}$이다. ${elim(p(f).minus(a), p(g).minus(b))}이다.`,
              `$x$, $y$에 대한 연립방정식을 바르게 세웠다.`,
              `한 식에서 $x$를 $y$의 식으로 나타내어 대입해도 된다.`,
              `한 문자를 없앨 때 우변의 부호를 잘못 계산하였다.`,
            ],
            `실제로 $${a}=${m}\\times ${wrap(b)}$이고 $${a}+${wrap(b)}=${s}$이므로 두 조건을 모두 만족한다.`,
          ],
        };
      },
      check([f, g, m, s]) {
        const [F, G] = [E(f), E(g)];
        const [x, y] = solveXY(
          minus(F, scale(G, int(m))),
          minus(plus(F, G), n(int(s))),
        );
        const [a, b] = [F, G].map((h) => int(put(put(h, "x", x), "y", y)));
        need(a === int(m) * b);
        const z = a ? `${a}+(${b})i` : `(${b})i`;
        return res(
          `$z=${z}$, ${xy(x, y)}`,
          [eq("a", a), eq("b", b)],
          [eq("x", x), eq("y", y)],
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "count-neither-real-nor-pure",
      format: "객관식",
      difficulty: "심화하",
      title: "실수도 순허수도 아닌 복소수가 되는 정수의 개수",
      ability: "reasoning",
      plan: "두 부분이 모두 0이 아니어야 함을 찾고 범위에서 빼야 할 정수를 겹치지 않게 센다.",
      why: "실수도 순허수도 아니라는 말을 두 부분의 조건으로 바꾸고, 겹치는 값과 범위 밖의 값을 가려야 한다.",
      concepts: [3, 4],
      pre: [SOLVE2, FACTOR],
      prompt:
        "$@\\le n\\le @$인 정수 $n$에 대하여 복소수 $(@)+(@)i$가 실수도 순허수도 아닐 때, 정수 $n$의 개수는?",
      args: [
        [-5, 5, [2, -3], [2, 4]],
        [-4, 6, [1, 5], [-2, 7]],
        [-6, 3, [-1, -4], [-1, -5]],
        [-3, 8, [0, 6], [-2, 3]],
        [-7, 2, [-6, 1], [1, 4]],
      ],
      make(lo, hi, [r, s], [t, u]) {
        const [F, G] = [quad(r, s, "n"), quad(t, u, "n")];
        const every = hi - lo + 1;
        const cut = [...new Set([r, s, t, u])]
          .filter((v) => v >= lo && v <= hi)
          .sort((a, b) => a - b);
        const outside = [r, s, t, u].filter((v) => v < lo || v > hi);
        const c = every - cut.length;
        return {
          branch: `${r === t || s === t ? "겹치는 값이 있음" : "겹치는 값이 없음"}, ${outside.length ? "범위 밖의 값이 있음" : "모두 범위 안"}`,
          slots: [lo, hi, F.tex, G.tex],
          answer: `$${c}$`,
          steps: [
            `실수가 아니려면 허수부분이 $0$이 아니어야 하고, 그때 순허수도 아니려면 실수부분도 $0$이 아니어야 한다. 따라서 두 부분이 모두 $0$이 아닌 정수 $n$을 세면 된다.`,
            `실수부분은 $${factored(r, s, "n")}$이므로 ${either("n", [r, s])}일 때 $0$이고, 허수부분은 $${factored(t, u, "n")}$이므로 ${either("n", [t, u])}일 때 $0$이다.`,
            `이 가운데 주어진 범위에 있는 서로 다른 값은 ${list(cut)}의 $${cut.length}$개이다.${outside.length ? ` ${list(outside)}는 범위 밖에 있으므로 뺄 필요가 없다.` : ""}`,
            `$${lo}$부터 $${hi}$까지의 정수는 $${every}$개이므로 구하는 개수는 $${every}-${cut.length}=${c}$이다.`,
          ],
          wrong: [
            [every - 4, "겹치거나 범위 밖에 있는 값까지 따로 빼었다."],
            [every - 2, "한쪽 부분이 $0$이 되는 값만 빼었다."],
            [cut.length, "빼야 할 정수의 개수를 답했다."],
            [c - 1, "양 끝의 정수 가운데 하나를 세지 않았다."],
            [c + 1, "빼야 할 값 하나를 빠뜨렸다."],
            ...near(c, "정수의 개수를 잘못 세었다."),
          ],
        };
      },
      check([lo, hi, f, g]) {
        const [F, G] = [E(f), E(g)];
        const zeros = [...bothRoots(F, "n"), ...bothRoots(G, "n")];
        const all = range(int(lo), int(hi));
        const good = all.filter((v) => at(F, "n", v) && at(G, "n", v));
        return res(good.length, [
          ...zeros.map((v) => eq("n", v)),
          all.length,
          int(lo),
          int(hi),
        ]);
      },
    }),
    spec({
      key: "difference-of-squares-part",
      format: "객관식",
      difficulty: "심화하",
      title: "제곱의 차가 들어 있는 두 복소수의 상등",
      ability: "problem_solving",
      plan: "허수부분의 값을 제곱의 차의 인수로 써서 나머지 인수의 값을 구한다.",
      why: "두 이차의 조건을 그대로 풀지 않고 인수분해로 연립일차방정식으로 낮추어야 한다.",
      concepts: [1],
      pre: ["m3-02-02-c6", SYSTEM],
      prompt: [
        "두 실수 $x$, $y$에 대하여 $(x^2-y^2)+(x+y)i=@$일 때, $xy$의 값은?",
        "두 실수 $x$, $y$에 대하여 $(x^2-y^2)+(x-y)i=@$일 때, $xy$의 값은?",
        "두 실수 $x$, $y$에 대하여 $(4x^2-y^2)+(2x+y)i=@$일 때, $xy$의 값은?",
      ],
      args: [
        [0, 12, 6],
        [1, -15, 3],
        [2, 32, 8],
        [0, -24, 4],
        [1, 20, -2],
      ],
      make(form, a, b) {
        const k = form === 2 ? 2 : 1;
        const [head, given, other] = [
          ["x^2-y^2", "x+y", "x-y"],
          ["x^2-y^2", "x-y", "x+y"],
          ["4x^2-y^2", "2x+y", "2x-y"],
        ][form];
        const c = a / b;
        const x = (b + c) / (2 * k);
        const y = form === 1 ? (c - b) / 2 : (b - c) / 2;
        const r = x * y;
        return {
          branch: ["합이 주어짐", "차가 주어짐", "계수가 있는 합이 주어짐"][
            form
          ],
          form,
          slots: [cnum(a, b)],
          answer: `$${r}$`,
          steps: [
            `$x$, $y$가 실수이므로 양변의 두 부분을 각각 견주면 $${head}=${a}$, $${given}=${b}$이다.`,
            `$${head}=(${given})(${other})$이므로 $${wrap(b)}\\times(${other})=${a}$이고, $${other}=${c}$이다.`,
            `두 식 $${given}=${b}$, $${other}=${c}$를 변끼리 더하면 $${2 * k}x=${b + c}$이므로 $x=${x}$이고, 이를 $${given}=${b}$에 대입하면 $y=${y}$이다.`,
            `이때 $${head}=${k === 2 ? "4\\times " : ""}${wrap(x)}^2-${wrap(y)}^2=${a}$이므로 조건에 맞고, $xy=${wrap(x)}\\times ${wrap(y)}=${r}$이다.`,
          ],
          wrong: [
            [-r, "두 식을 연립할 때 한 문자의 부호를 반대로 구했다."],
            [c, "두 수의 곱 대신 나머지 인수의 값을 답했다."],
            [x * x + y * y, "곱 대신 제곱의 합을 구했다."],
            [x + y === r ? r + 4 : x + y, "두 수의 곱 대신 합을 구했다."],
            ...near(r, "연립방정식을 푼 뒤 곱을 잘못 계산했다."),
          ],
        };
      },
      check([t], form) {
        const [a, b] = parts(t).map(int);
        const [f, g] = [
          ["x^2-y^2", "x+y"],
          ["x^2-y^2", "x-y"],
          ["4x^2-y^2", "2x+y"],
        ][form].map(E);
        // 한 문자를 없앤 일차방정식을 푼다.
        const y = [E(`${b}-x`), E(`x-(${b})`), E(`${b}-2x`)][form];
        need(same(put(g, "y", y), n(b)));
        const [x] = solve([minus(put(f, "y", y), n(a))], ["x"]);
        const v = put(y, "x", rat(x));
        return res(times(rat(x), v), [eq("x", x), eq("y", v)]);
      },
    }),
    spec({
      key: "constant-for-every-k",
      format: "단답형",
      difficulty: "심화하",
      title: "문자의 값에 관계없이 일정한 복소수",
      ability: "reasoning",
      plan: "두 부분을 각각 한 문자에 대하여 정리하고 그 문자의 계수를 모두 0으로 놓는다.",
      why: "복소수가 일정하다는 말을 두 부분이 각각 일정하다는 항등식의 조건으로 바꾸어야 한다.",
      concepts: [1, 3],
      pre: ["h1-01-07-c1", SYSTEM],
      standards: ["10공수1-01-02"],
      prompt:
        "두 실수 $a$, $b$에 대하여 복소수 $(@)+(@)i$의 값이 실수 $k$의 값에 관계없이 항상 일정할 때, 그 일정한 복소수를 구하시오.",
      args: [
        ["ak-2k+b+1", "ak+bk-5k+3a"],
        ["ak+bk-4k+2a", "ak-bk-2k+b-6"],
        ["2ak-6k+a-b", "ak+bk+k+b"],
        ["bk+3k+5a", "2ak+bk-5k-b+2"],
        ["ak-bk+2a-1", "ak+2bk-9k+b"],
      ],
      make(f, g) {
        const [F, G] = [p(f), p(g)];
        const [u, v] = [F.at("k", 1), G.at("k", 1)];
        const rename = (h: P) => h.put("a", P.v("x")).put("b", P.v("y"));
        const [a, b] = cross(rename(u), rename(v));
        const last = (h: P) => h.at("k", 0).put("a", a).put("b", b).n;
        const [r, s] = [last(F), last(G)];
        const alone = (h: P) => h.at("a", 1).zero || h.at("b", 1).zero;
        return {
          branch: alone(u) ? "한 문자가 바로 정해짐" : "두 식을 연립함",
          slots: [f, g],
          answer: `$${cnum(r, s)}$`,
          steps: [
            `$a$, $b$, $k$가 실수이므로 복소수가 일정하려면 실수부분과 허수부분이 각각 일정해야 한다.`,
            `두 부분을 $k$에 대하여 정리하면 실수부분은 $(${u.tex})k+${F.at("k", 0).par}$, 허수부분은 $(${v.tex})k+${G.at("k", 0).par}$이다.`,
            `$k$의 값에 관계없이 일정하려면 $k$의 계수가 모두 $0$이어야 하므로 $${u.tex}=0$, $${v.tex}=0$이다. ${elim(u, v, "a", "b")}이다.`,
            `이때 실수부분은 $${F.at("k", 0).tex}=${r}$, 허수부분은 $${G.at("k", 0).tex}=${s}$이므로 구하는 복소수는 $${cnum(r, s)}$이다.`,
          ],
        };
      },
      check([f, g]) {
        const [F, G] = [E(f), E(g)];
        const [a, b] = solve([coef(F, "k", 1), coef(G, "k", 1)], ["a", "b"]);
        const set = (h: Sum, k: number) =>
          int(put(put(put(h, "a", rat(a)), "b", rat(b)), "k", k));
        need(set(F, 0) === set(F, 7) && set(G, 0) === set(G, 7));
        return res(plus(n(set(F, 0)), scale(E("i"), set(G, 0))), [
          eq("a", a),
          eq("b", b),
        ]);
      },
    }),
    spec({
      key: "pure-by-completing-squares",
      format: "단답형",
      difficulty: "심화하",
      title: "제곱의 합으로 고쳐지는 실수부분",
      ability: "reasoning",
      plan: "실수부분을 두 완전제곱식의 합으로 고쳐 두 실수를 한꺼번에 정한다.",
      why: "미지수가 둘인 등식 하나에서 실수의 제곱이 음수가 아님을 써서 두 값을 정해야 한다.",
      concepts: [3, 4],
      pre: [SQUARE, "m3-01-01-c8"],
      prompt:
        "두 실수 $x$, $y$에 대하여 복소수 $(@)+(@)i$가 순허수일 때, 이 순허수를 구하시오.",
      args: [
        [3, -1, 2, 1, -1],
        [-2, 4, 1, -1, 3],
        [1, 5, 3, 1, 2],
        [-3, -2, 2, -5, 1],
        [4, 2, 1, -3, -5],
      ],
      make(a, b, u, v, w) {
        const x = P.v("x");
        const y = P.v("y");
        const F = x.minus(a).pow(2).plus(y.minus(b).pow(2));
        const G = x.times(u).plus(y.times(v)).plus(w);
        const r = u * a + v * b + w;
        return {
          branch: r > 0 ? "허수부분이 양수" : "허수부분이 음수",
          slots: [F.tex, G.tex],
          answer: `$${cnum(0, r)}$`,
          steps: [
            `순허수이려면 실수부분이 $0$이어야 하므로 $${F.tex}=0$이다.`,
            `$x$의 항과 $y$의 항을 따로 모아 완전제곱식으로 고치면 $(${x.minus(a).tex})^2+(${y.minus(b).tex})^2=0$이다.`,
            `$x$, $y$는 실수이므로 두 제곱은 모두 $0$ 이상이다. 그 합이 $0$이려면 두 제곱이 모두 $0$이어야 하므로 $x=${a}$, $y=${b}$이다.`,
            `이때 허수부분은 $${G.tex}=${r}$로 $0$이 아니므로 순허수라는 조건에 맞고, 구하는 순허수는 $${cnum(0, r)}$이다.`,
          ],
        };
      },
      check([f, g]) {
        const F = E(f);
        const c = (l: string) => {
          const v = -int(put(coef(F, l, 1), l === "x" ? "y" : "x", 0)) / 2;
          need(Number.isInteger(v));
          return v;
        };
        const [a, b] = [c("x"), c("y")];
        need(same(F, E(`(x-(${a}))^2+(y-(${b}))^2`)));
        const r = int(put(put(E(g), "x", a), "y", b));
        need(r !== 0);
        return res(scale(E("i"), r), [eq("x", a), eq("y", b)]);
      },
    }),
    spec({
      key: "why-real-is-needed",
      format: "서술형",
      difficulty: "심화하",
      title: "두 문자가 실수라는 조건이 필요한 까닭",
      ability: "understanding",
      plan: "한 문자에 실수를 넣어 다른 문자가 허수가 되는 경우를 찾아 반례로 쓴다.",
      why: "상등의 조건에서 실수라는 전제가 빠지면 결론이 무너짐을 스스로 만든 수로 보여야 한다.",
      concepts: [1, 3],
      pre: ["m1-03-04-c4", LINEAR],
      prompt:
        "수호는 “$x+yi=@$이면 $x=@$, $y=@$이다.”라고 하였다. $y=@$일 때 이 등식을 만족하는 $x$의 값을 구하여 수호의 말이 항상 옳은 것은 아님을 설명하고, 수호의 말이 항상 옳게 되려면 $x$, $y$에 어떤 조건이 더 있어야 하는지 쓰시오.",
      args: [
        [2, 3, 0],
        [5, -4, 1],
        [-1, 6, 2],
        [-3, -2, 0],
        [0, 7, 5],
      ],
      make(a, b, y0) {
        const z = cnum(a, b);
        const x0 = cnum(a, b - y0);
        return {
          branch: y0 ? "한 문자에 0이 아닌 실수를 넣음" : "한 문자에 0을 넣음",
          slots: [z, a, b, y0],
          answer: `$x=${x0}$, 두 문자가 모두 실수라는 조건`,
          steps: [
            `수호의 말이 항상 옳은지는 $x$, $y$에 다른 수가 들어갈 수 있는지를 보면 알 수 있다.`,
            [
              `$y=${y0}$을 대입하면 $x+${cnum(0, y0)}=${z}$이고, 이 등식이 성립하려면 $x=${x0}$이어야 한다.`,
              `주어진 $y$의 값을 등식에 바르게 대입하였다.`,
              `$x=${x0}$, $y=${y0}$을 좌변에 넣어 우변과 같아짐을 보여도 된다.`,
              `$x$를 실수로만 생각하여 만족하는 값이 없다고 하였다.`,
            ],
            `이때 등식은 성립하지만 $x$는 $${a}$가 아니고 $y$도 $${b}$가 아니다. 따라서 수호의 말은 항상 옳은 것은 아니다.`,
            `이런 일이 생기는 까닭은 $x$가 허수이면 $x$ 안에도 $i$가 있어, $x$가 좌변의 실수부분이라고 할 수 없기 때문이다.`,
            [
              `$x$, $y$가 모두 실수이면 좌변의 실수부분은 $x$, 허수부분은 $y$이므로 $${z}$의 두 부분과 견주어 $x=${a}$, $y=${b}$로 정해진다.`,
              `두 문자가 실수이어야 한다는 조건을 찾았다.`,
              `$x$와 $y$가 각각 좌변의 실수부분과 허수부분이어야 한다고 써도 된다.`,
              `두 문자 가운데 하나만 실수이면 된다고 하였다.`,
            ],
            `그러므로 필요한 조건은 $x$, $y$가 모두 실수라는 것이다.`,
          ],
        };
      },
      check([z, a, b, y0]) {
        const [u, v] = parts(z);
        need(same(u, E(a)) && same(v, E(b)) && !same(v, E(y0)));
        const x = minus(C(z), scale(E("i"), int(y0)));
        const [c, d] = [re(x), im(x)].map(int);
        const t = c ? `${c}+(${d})i` : `(${d})i`;
        return res(
          `$x=${t}$, 두 문자가 모두 실수라는 조건`,
          [eq("x", x), eq("y", int(y0))],
          [eq("x", u), eq("y", v)],
        );
      },
    }),
    spec({
      key: "prove-zero-needs-both-zero",
      format: "서술형",
      difficulty: "심화하",
      title: "복소수가 0이면 두 부분이 모두 0인 까닭",
      ability: "reasoning",
      plan: "허수부분이 0이 아니라고 하면 허수단위가 실수가 되어 제곱이 음수일 수 없음을 보인다.",
      why: "외운 조건을 쓰지 않고 허수단위의 뜻에서 모순을 끌어내어 두 등식을 얻어야 한다.",
      concepts: [1, 2],
      pre: ["m3-01-01-c8", SYSTEM],
      prompt:
        "두 실수 $x$, $y$에 대하여 $(@)+(@)i=0$이다. $@=0$이어야 하는 까닭을 $i^2=-1$임을 이용하여 설명하고, $x$, $y$의 값을 구하시오.",
      args: [
        ["x-2y+4", "3x+y-9"],
        ["2x+y-1", "x-y-5"],
        ["x+3y+5", "2x-y+3"],
        ["3x-2y-8", "x+y-1"],
        ["x+4y-7", "x-3y+7"],
      ],
      make(f, g) {
        const [x, y] = cross(p(f), p(g));
        return {
          branch: x > y ? "앞의 값이 더 큼" : "뒤의 값이 더 큼",
          slots: [f, g, g],
          answer: xy(x, y),
          steps: [
            `$A=${f}$, $B=${g}$라 하면 $x$, $y$가 실수이므로 $A$, $B$도 실수이고 $A+Bi=0$이다.`,
            [
              `$B$가 $0$이 아니라고 하면 $i=-\\dfrac{A}{B}$이므로 $i$는 실수이다. 그런데 실수의 제곱은 $0$ 이상이고 $i^2=-1$은 음수이므로 이는 있을 수 없다. 따라서 $B=${g}=0$이다.`,
              `$B$가 $0$이 아니라고 하고 $i$를 두 실수의 나눗셈으로 나타내었다.`,
              `$Bi=-A$의 양변을 제곱하여 $-B^2=A^2$에서 두 수가 모두 $0$임을 보여도 된다.`,
              `두 복소수가 서로 같을 조건을 그대로 인용하고 까닭을 쓰지 않았다.`,
            ],
            `$B=0$이면 처음 등식은 $A=0$이 되므로 $${f}=0$이다.`,
            [
              `따라서 두 식은 $${f}=0$, $${g}=0$이다. ${elim(p(f), p(g))}이다.`,
              `연립방정식에서 한 문자를 바르게 없앴다.`,
              `한 식을 한 문자에 대하여 풀어 다른 식에 대입해도 된다.`,
              `상수항을 옮길 때 부호를 바꾸지 않았다.`,
            ],
            `이 값을 넣으면 두 식이 모두 $0$이 되므로 처음 등식이 성립한다.`,
          ],
        };
      },
      check([f, g, h]) {
        need(same(E(g), E(h)));
        const [x, y] = solveXY(E(f), E(g));
        return res(xy(x, y), [n(-1), E(g)], [E(f), eq("x", x), eq("y", y)]);
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "natural-pairs-from-parts",
      format: "객관식",
      difficulty: "심화중",
      title: "두 부분의 관계를 만족하는 자연수의 순서쌍",
      ability: "problem_solving",
      plan: "두 부분의 관계식을 두 일차식의 곱이 일정한 꼴로 고쳐 약수로 센다.",
      why: "미지수가 둘인 등식 하나를 곱의 꼴로 묶고, 음수인 인수의 쌍까지 가능한지 따져야 한다.",
      concepts: [3],
      pre: ["m3-02-03-c4", "m1-01-02-c5"],
      prompt: [
        "두 자연수 $x$, $y$에 대하여 복소수 $xy+(x+y)i$의 실수부분이 허수부분의 $@$배보다 $@$만큼 클 때, 순서쌍 $(x, y)$의 개수는?",
        "두 자연수 $x$, $y$에 대하여 복소수 $xy+(x+y)i$의 실수부분이 허수부분의 $@$배보다 $@$만큼 작을 때, 순서쌍 $(x, y)$의 개수는?",
      ],
      args: [
        [2, 6],
        [2, 8],
        [3, -5],
        [2, -3],
        [3, 7],
      ],
      make(m, c) {
        const N = c + m * m;
        const pairs = (from: number) =>
          range(1, N + m).flatMap((x) => {
            const d = x - m;
            return d && N % d === 0 && N / d + m >= from
              ? [[x, N / d + m] as const]
              : [];
          });
        const all = pairs(1);
        const plusOnes = all.filter(([x]) => x > m).length;
        const minusOnes = all.length - plusOnes;
        const r = all.length;
        const show = all.map(([x, y]) => `$(${x}, ${y})$`).join(", ");
        return {
          branch: minusOnes
            ? "두 인수가 모두 음수인 쌍도 있음"
            : "두 인수가 모두 양수",
          form: c > 0 ? 0 : 1,
          slots: [m, Math.abs(c)],
          answer: `$${r}$`,
          steps: [
            `실수부분은 $xy$, 허수부분은 $x+y$이므로 $xy=${m}(x+y)${sgn(c)}$이다.`,
            `이 식을 $xy-${m}x-${m}y=${c}$로 고치고 양변에 $${m * m}$를 더하면 $(x-${m})(y-${m})=${N}$이다.`,
            `$x$, $y$가 자연수이므로 $x-${m}$와 $y-${m}$는 $${1 - m}$ 이상의 정수이다. ${minusOnes ? `두 인수가 모두 양수인 쌍은 $${plusOnes}$개이고, 두 인수가 모두 음수인 쌍도 $${minusOnes}$개 있다.` : `두 인수가 모두 음수이면 곱이 $${(m - 1) ** 2}$ 이하이므로 $${N}$이 될 수 없고, 두 인수는 모두 $${N}$의 양의 약수이다.`}`,
            `따라서 순서쌍 $(x, y)$는 ${show}의 $${r}$개이다.`,
          ],
          wrong: [
            minusOnes
              ? [plusOnes, "두 인수가 모두 음수인 쌍을 빠뜨렸다."]
              : [r * 2, "음의 약수로 된 쌍까지 모두 세었다."],
            [Math.ceil(r / 2), "차례를 바꾼 순서쌍을 같은 것으로 보았다."],
            [r + 1, "약수 하나를 두 번 세었다."],
            [r + 2, "자연수가 되지 않는 쌍까지 세었다."],
            [r - 1, "두 수가 같은 쌍이나 끝의 쌍을 빠뜨렸다."],
            ...near(r, "약수의 개수를 잘못 세었다."),
          ],
        };
      },
      check([m, c], form) {
        const [k, d] = [int(m), int(c) * (form ? -1 : 1)];
        const pairs = range(1, 60).flatMap((x) =>
          range(1, 60).filter((y) => x * y === k * (x + y) + d),
        );
        return res(pairs.length, k * k + d);
      },
    }),
    spec({
      key: "least-real-part-when-real",
      format: "객관식",
      difficulty: "심화중",
      title: "실수가 되는 복소수의 최솟값",
      ability: "problem_solving",
      plan: "실수 조건으로 곱을 정하고 합의 제곱을 차의 제곱과 곱으로 나타내어 견준다.",
      why: "곱이 일정한 두 양수의 합을 완전제곱식의 부호로 견주고 등호가 되는 때까지 확인해야 한다.",
      concepts: [3, 4],
      pre: ["m3-02-01-c9", "m3-01-01-c3"],
      prompt:
        "두 양수 $x$, $y$에 대하여 복소수 $z=(@x+@y)+(xy@)i$가 실수일 때, $z$의 최솟값은?",
      args: [
        [1, 1, 16],
        [2, 3, 6],
        [5, 1, 5],
        [4, 1, 25],
        [1, 2, 32],
      ],
      make(a, b, q) {
        const D = 4 * a * b * q;
        const r = Math.sqrt(D);
        const [x, y] = [num(frac(r, 2 * a)), num(frac(r, 2 * b))];
        const t = (k: number, l: string) => (k === 1 ? l : `${k}${l}`);
        const [ax, by] = [t(a, "x"), t(b, "y")];
        const ab = 4 * a * b;
        return {
          branch: a === b ? "두 계수가 같음" : "두 계수가 다름",
          slots: [a, b, -q],
          answer: `$${r}$`,
          steps: [
            `$z$가 실수이므로 허수부분 $xy-${q}$는 $0$이고 $xy=${q}$이다. 이때 $z=${ax}+${by}$이다.`,
            `$(${ax}+${by})^2=(${ax}-${by})^2+${ab}xy=(${ax}-${by})^2+${D}$이고 $(${ax}-${by})^2\\ge 0$이므로 $z^2\\ge ${D}$이다.`,
            `$x$, $y$가 양수이면 $z$도 양수이므로 $z\\ge ${r}$이다.`,
            `$${ax}=${by}$일 때, 곧 $x=${x}$, $y=${y}$일 때 $xy=${q}$이고 $z=${r}$가 되므로 최솟값은 $${r}$이다.`,
          ],
          wrong: [
            [r / 2, "합의 제곱에서 곱의 계수를 절반만 더했다."],
            [a + b * q, "$x=1$일 때의 값을 가장 작은 값으로 보았다."],
            [D, "제곱한 값을 그대로 답했다."],
            [q, "두 수의 곱의 값을 답했다."],
            [2 * r, "합 대신 합의 두 배를 구했다."],
            ...near(r, "등호가 되는 때의 값을 잘못 계산했다."),
          ],
        };
      },
      check([a, b, c]) {
        const [u, v, w] = [int(a), int(b), -int(c)];
        need(u > 0 && v > 0 && w > 0);
        // 합을 s라 하면 ux²-sx+vw=0이 실수인 해를 가져야 하므로 s²은 4uvw 이상이다.
        const D = 4 * u * v * w;
        const least = E(`\\sqrt{${D}}`);
        const x = scale(least, 1);
        const half = times(x, n(1, 2 * u));
        return res(least, [n(D), eq("x", half)]);
      },
    }),
    spec({
      key: "sum-of-absolute-values",
      format: "단답형",
      difficulty: "심화중",
      title: "절댓값의 합이 실수부분인 복소수",
      ability: "reasoning",
      plan: "두 부분의 크기를 견주어 두 수의 부호 관계를 정하고 합과 차의 제곱을 더한다.",
      why: "네 가지 부호를 모두 풀지 않고 두 부분의 크기에서 부호 관계를 먼저 끌어내야 한다.",
      concepts: [1, 3],
      pre: ["m1-02-02-c3", "m3-02-01-c9"],
      prompt: [
        "두 실수 $x$, $y$에 대하여 $(|x|+|y|)+(x+y)i=@$일 때, $x^2+y^2$의 값을 구하시오.",
        "두 실수 $x$, $y$에 대하여 $(|x|+|y|)+(x-y)i=@$일 때, $x^2+y^2$의 값을 구하시오.",
      ],
      args: [
        [0, 8, 2],
        [1, 6, -4],
        [0, 7, -3],
        [1, 9, 5],
        [0, 10, 4],
      ],
      make(form, a, b) {
        const r = (a * a + b * b) / 2;
        const m = ((form ? 1 : -1) * (a * a - b * b)) / 4;
        const [have, miss] = form ? ["x-y", "x+y"] : ["x+y", "x-y"];
        return {
          branch: form ? "두 수의 부호가 같음" : "두 수의 부호가 다름",
          form,
          slots: [cnum(a, b)],
          answer: `$${r}$`,
          steps: [
            `양변의 두 부분을 각각 견주면 $|x|+|y|=${a}$, $${have}=${b}$이다.`,
            form
              ? `$x$, $y$의 부호가 다르거나 하나가 $0$이면 $|x-y|=|x|+|y|$가 되어 두 부분의 크기가 같아야 하므로 맞지 않는다. 따라서 두 수의 부호는 같고 $|x+y|=|x|+|y|=${a}$이다.`
              : `$x$, $y$의 부호가 같거나 하나가 $0$이면 $|x+y|=|x|+|y|$가 되어 두 부분의 크기가 같아야 하므로 맞지 않는다. 따라서 두 수의 부호는 다르고 $|x-y|=|x|+|y|=${a}$이다.`,
            `$(${have})^2+(${miss})^2=2(x^2+y^2)$이므로 $x^2+y^2=\\dfrac{${wrap(b)}^2+${a}^2}{2}=${r}$이다.`,
            `이때 $4xy=(x+y)^2-(x-y)^2$에서 $xy=${m}$이므로 두 수의 부호가 ${form ? "같다" : "다르다"}는 판단과 맞다.`,
          ],
        };
      },
      check([t], form) {
        const [a, b] = parts(t).map(int);
        const found: Sum[] = [];
        let xyv: Sum | undefined;
        for (const s of [1, -1])
          for (const u of [1, -1]) {
            if ((form ? -1 : 1) === s * u) continue; // 두 식이 비례하는 부호
            const [x, y] = solve(
              [
                E(`${s === 1 ? "" : "-"}x${u === 1 ? "+" : "-"}y-${a}`),
                minus(E(form ? "x-y" : "x+y"), n(b)),
              ],
              ["x", "y"],
            ).map(rat);
            const sign = (v: Sum) => Math.sign(Number(val(v).n));
            if (sign(x) !== s || sign(y) !== u) continue;
            found.push(plus(times(x, x), times(y, y)));
            xyv = times(x, y);
          }
        need(found.length === 2 && same(found[0], found[1]));
        need(Math.abs(b) !== a);
        return res(found[0], [eq("xy", xyv!), eq(form ? "x-y" : "x+y", b)]);
      },
    }),
    spec({
      key: "three-reals-from-one-equality",
      format: "단답형",
      difficulty: "심화중",
      title: "등식 하나로 정해지는 세 실수",
      ability: "problem_solving",
      plan: "두 부분에서 얻은 두 식을 섞어 세 완전제곱식의 합이 0인 꼴을 만든다.",
      why: "미지수가 셋이고 식이 둘이므로, 두 식을 알맞은 배수로 더해 제곱의 합을 만들 생각이 필요하다.",
      concepts: [1],
      pre: [SQUARE, "h1-01-04-c4"],
      prompt:
        "세 실수 $x$, $y$, $z$에 대하여 $(x^2+y^2+z^2)+(@x@y@z)i=@$일 때, $xyz$의 값을 구하시오.",
      args: [
        [1, 1, 1, 2],
        [1, 2, 3, 1],
        [2, 1, -2, 1],
        [1, -1, 2, 2],
        [1, 2, 2, -1],
      ],
      make(a, b, c, t) {
        const S = a * a + b * b + c * c;
        const v = [a, b, c].map((k) => k * t);
        const lin = P.v("x")
          .times(a)
          .plus(P.v("y").times(b))
          .plus(P.v("z").times(c)).tex;
        const sq = ["x", "y", "z"]
          .map((l, i) => `(${l}${sgn(-v[i])})^2`)
          .join("+");
        const r = v[0] * v[1] * v[2];
        const two = -2 * t;
        return {
          branch: a === b && b === c ? "계수가 모두 같음" : "계수가 다름",
          slots: [a, sgn(b), sgn(c), cnum(S * t * t, S * t)],
          answer: `$${r}$`,
          steps: [
            `양변의 두 부분을 각각 견주면 $x^2+y^2+z^2=${S * t * t}$, $${lin}=${S * t}$이다.`,
            `둘째 식에 $${two}$를 곱하여 첫째 식에 더하고, 다시 $${S * t * t}$를 더하면 우변은 $${S * t * t}${sgn(two * S * t)}+${S * t * t}=0$이고 좌변은 $${sq}$이다.`,
            `$x$, $y$, $z$가 실수이므로 세 제곱은 모두 $0$ 이상이고, 그 합이 $0$이므로 각각 $0$이다. 따라서 $x=${v[0]}$, $y=${v[1]}$, $z=${v[2]}$이다.`,
            `이 값은 $${lin}=${S * t}$도 만족하므로 구하는 값은 $xyz=${r}$이다.`,
          ],
        };
      },
      check([a, b, c, z]) {
        const k = [a, b, c].map(int);
        const [R, L] = parts(z).map(int);
        const S = k.reduce((s, v) => s + v * v, 0);
        // 평면 위에서 원점에 가장 가까운 점까지의 거리의 제곱이 R과 같을 때만 하나로 정해진다.
        need(L * L === R * S && L % S === 0);
        const v = k.map((q) => (q * L) / S);
        return res(v[0] * v[1] * v[2], [
          eq("x", v[0]),
          eq("y", v[1]),
          eq("z", v[2]),
        ]);
      },
    }),
    spec({
      key: "never-pure-imaginary",
      format: "서술형",
      difficulty: "심화중",
      title: "순허수가 될 수 없는 복소수",
      ability: "reasoning",
      plan: "실수부분을 완전제곱식과 양수의 합으로 고쳐 0이 될 수 없음을 보인다.",
      why: "근을 찾지 못했다는 말이 아니라 실수부분이 항상 양수임을 근거로 불가능을 보여야 한다.",
      concepts: [3, 4],
      pre: ["m3-03-01-c9", SOLVE2],
      prompt:
        "실수 $x$에 대하여 $z=(@)+(@)i$이다. $z$가 순허수가 될 수 없음을 설명하고, $z$가 실수가 되도록 하는 $x$의 값과 그때의 $z$의 값을 모두 구하시오.",
      args: [
        [3, 2, [1, 4]],
        [-2, 1, [-1, 3]],
        [1, 4, [0, 5]],
        [4, 3, [2, 2]],
        [-1, 6, [-3, 2]],
      ],
      make(a, q, [r, s]) {
        const X = P.v("x");
        const F = X.minus(a).pow(2).plus(q);
        const G = quad(r, s);
        const all = [...new Set([r, s])];
        const v = all.map((x) => F.put("x", x).n);
        const half = X.minus(a).tex;
        return {
          branch:
            all.length > 1 ? "실수가 되는 값이 둘" : "실수가 되는 값이 하나",
          slots: [F.tex, G.tex],
          answer: all.map((x, i) => `$x=${x}$일 때 $z=${v[i]}$`).join(", "),
          steps: [
            `$x$가 실수이므로 $z$의 실수부분은 $${F.tex}$, 허수부분은 $${G.tex}$이다.`,
            [
              `실수부분을 완전제곱식을 써서 고치면 $${F.tex}=(${half})^2+${q}$이고, 실수의 제곱은 $0$ 이상이므로 $(${half})^2+${q}\\ge ${q}$이다. 따라서 실수부분은 항상 양수이다.`,
              `실수부분을 완전제곱식과 상수의 합으로 바르게 고쳤다.`,
              `실수부분을 $0$으로 놓으면 실수의 제곱이 $${-q}$가 되어야 하므로 만족하는 실수가 없다고 해도 된다.`,
              `몇 개의 값을 대입해 보고 $0$이 되지 않는다고 하였다.`,
            ],
            `순허수는 실수부분이 $0$이어야 하는데 실수부분이 항상 양수이므로 $z$는 순허수가 될 수 없다.`,
            [
              `$z$가 실수이려면 허수부분이 $0$이어야 하므로 $${G.tex}=${factored(r, s)}=0$에서 ${either("x", all)}이다. ${all.map((x, i) => `$x=${x}$이면 $z=${v[i]}$`).join("이고, ")}이다.`,
              `허수부분을 $0$으로 놓아 $x$의 값을 바르게 구하였다.`,
              `구한 $x$의 값을 완전제곱식으로 고친 실수부분에 대입하여 $z$를 구해도 된다.`,
              `$x$의 값만 구하고 $z$의 값은 구하지 않았다.`,
            ],
            `구한 $z$의 값은 모두 $${q}$ 이상이어서 앞에서 보인 사실과도 맞는다.`,
          ],
        };
      },
      check([f, g]) {
        const F = E(f);
        const h = -int(coef(F, "x", 1)) / 2;
        need(Number.isInteger(h) && int(coef(F, "x", 2)) === 1);
        const least = at(F, "x", h);
        need(least > 0);
        const all = bothRoots(E(g));
        return res(
          all.map((x) => `$x=${x}$일 때 $z=${at(F, "x", x)}$`).join(", "),
          n(least),
          all.flatMap((x) => [eq("x", x), eq("z", at(F, "x", x))]),
        );
      },
    }),
    spec({
      key: "zero-at-a-common-root",
      format: "서술형",
      difficulty: "심화중",
      title: "0이 되는 실수가 있도록 하는 문자의 값",
      ability: "problem_solving",
      plan: "두 부분이 동시에 0이 되는 조건에서 두 식을 빼어 두 경우로 나눈다.",
      why: "두 등식의 차를 인수분해하여 경우를 나누고, 한 경우는 실수인 해가 없음을 보여 버려야 한다.",
      concepts: [1, 3],
      pre: ["m3-02-02-c3", "m3-03-01-c9"],
      prompt:
        "실수 $k$에 대하여 복소수 $(@)+(@)i$가 $0$이 되도록 하는 실수 $x$가 있다. $k$의 값과 그때의 $x$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 2],
        [1, 3],
        [2, 5],
        [3, 4],
        [-1, -2],
      ],
      make(m, a) {
        const [X, K] = [P.v("x"), P.v("k")];
        const F = X.pow(2)
          .plus(K.times(X))
          .plus(m * a);
        const G = X.pow(2).plus(X.times(a)).plus(K.times(m));
        const k = -(m + a);
        const H = X.pow(2)
          .plus(X.times(a))
          .plus(m * a);
        const low = 4 * m * a - a * a;
        const [hn, hd] = low % 4 === 0 ? [low / 4, 1] : [low, 4];
        const least = hd === 1 ? `${hn}` : `\\dfrac{${hn}}{4}`;
        const h =
          a % 2 === 0
            ? sgn(a / 2)
            : `${a > 0 ? "+" : "-"}\\dfrac{${Math.abs(a)}}{2}`;
        const sq = a % 2 === 0 ? `(x${h})^2` : `\\left(x${h}\\right)^2`;
        const [ka, xm] = [K.minus(a).tex, X.minus(m).tex];
        return {
          branch: m > 0 ? "공통인 해가 양수" : "공통인 해가 음수",
          slots: [F.tex, G.tex],
          answer: `$k=${k}$, $x=${m}$`,
          steps: [
            `복소수가 $0$이므로 실수부분과 허수부분이 모두 $0$이다. 곧 $${F.tex}=0$이고 $${G.tex}=0$이다.`,
            [
              `앞의 식에서 뒤의 식을 빼면 $(${ka})(${xm})=0$이므로 $k=${a}$ 또는 $x=${m}$이다.`,
              `두 식을 빼어 이차항을 없앴다.`,
              `한 식을 $k$에 대하여 풀어 다른 식에 대입해도 된다.`,
              `양변을 $${ka}$로 나누어 한 경우를 빠뜨렸다.`,
            ],
            [
              `$k=${a}$이면 두 식은 모두 $${H.tex}=0$이 된다. 그런데 좌변은 $${sq}+${least}$이고 $${sq}+${least}\\ge ${least}$이므로 이를 만족하는 실수 $x$가 없다.`,
              `이 경우의 이차방정식을 바르게 세웠다.`,
              `근의 공식에서 근호 안의 수가 음수가 됨을 보여도 된다.`,
              `실수인 해가 있는지 확인하지 않고 이 값도 답에 넣었다.`,
            ],
            [
              `$x=${m}$이면 $${m * m}${m < 0 ? "-" : "+"}${Math.abs(m) === 1 ? "" : Math.abs(m)}k${sgn(m * a)}=0$이므로 $k=${k}$이다. 따라서 $k=${k}$, $x=${m}$이다.`,
              `공통인 해를 식에 대입하여 $k$에 대한 등식을 세웠다.`,
              `두 식 가운데 어느 식에 대입해도 같은 값을 얻는다.`,
              `$x$의 값을 대입할 때 부호를 잘못 계산하였다.`,
            ],
            `$k=${k}$, $x=${m}$을 두 부분에 넣으면 모두 $0$이 되므로 조건을 만족한다.`,
          ],
        };
      },
      check([f, g]) {
        const [F, G] = [E(f), E(g)];
        // 허수부분에서 k를 x의 식으로 나타내어 실수부분에 넣은 삼차식의 실수인 해를 조사한다.
        const m = val(coef(G, "k", 1));
        const rest = put(G, "k", 0);
        const cubic = plus(
          times(put(F, "k", 0), rat(m)),
          minus(new Map(), times(coef(F, "k", 1), rest)),
        );
        const c = [0, 1, 2, 3].map((e) => val(coef(cubic, "x", e)));
        need(distinctRealRoots(c) === 1);
        const x = only(roots(cubic));
        const k = solve([put(F, "x", x)], ["k"])[0];
        need(isNil(put(put(G, "x", x), "k", rat(k))));
        // 두 식이 같아지는 k에서 이차식이 갖는 가장 작은 값
        const a = val(coef(coef(G, "x", 1), "k", 0));
        const H = put(F, "k", rat(a));
        const low = put(H, "x", rat(a.div(val(n(-2)))));
        return res(
          `$k=${int(rat(k))}$, $x=${x}$`,
          [eq("k", a), eq("x", x)],
          low,
          [eq("k", k), eq("x", x)],
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "both-parts-prime",
      format: "객관식",
      difficulty: "심화상",
      title: "두 부분이 모두 소수인 복소수",
      ability: "problem_solving",
      plan: "실수부분을 두 정수의 곱으로 묶어 한 인수의 크기가 1인 경우를 부호까지 나누고 허수부분으로 거른다.",
      why: "곱이 소수라는 조건에서 음수인 두 인수의 경우까지 찾아야 하고, 남은 값은 다른 부분으로 다시 걸러야 한다.",
      concepts: [3],
      pre: ["m1-01-01-c1", FACTOR],
      prompt:
        "자연수 $n$에 대하여 복소수 $(@)+(@)i$의 실수부분과 허수부분이 모두 소수일 때, 모든 $n$의 값의 합은?",
      args: [
        [3, 7, 1, 3],
        [4, 6, 2, 1],
        [5, 11, 1, 1],
        [2, 12, 2, 3],
        [6, 8, 2, -1],
      ],
      make(a, b, u, v) {
        const [F, G] = [quad(a, b, "n"), P.coef([u, v], "n")];
        const prod = b - a + 1;
        const cand = [b + 1, a - 1];
        const im = cand.map((k) => u * k + v);
        const good = cand.filter((_, i) => isPrime(im[i]));
        const r = good.reduce((s, k) => s + k, 0);
        return {
          branch: good.length > 1 ? "두 값이 모두 맞음" : "한 값만 맞음",
          slots: [F.tex, G.tex],
          answer: `$${r}$`,
          steps: [
            `실수부분을 인수분해하면 $${F.tex}=(n-${a})(n-${b})$이고, 두 인수는 정수이다. 정수 두 개의 곱이 소수이려면 두 인수의 부호가 같고 한 인수의 절댓값이 $1$이어야 한다.`,
            `두 인수가 모두 양수이면 더 작은 인수 $n-${b}$가 $1$이므로 $n=${cand[0]}$이고, 실수부분은 $${prod}\\times 1=${prod}$이다.`,
            `두 인수가 모두 음수이면 절댓값이 더 작은 인수 $n-${a}$가 $-1$이므로 $n=${cand[1]}$이고, 실수부분은 $(-1)\\times(${-prod})=${prod}$이다. $${prod}$은 소수이므로 두 값 모두 실수부분의 조건을 만족한다.`,
            `허수부분 $${G.tex}$의 값은 $n=${cand[0]}$일 때 $${im[0]}$, $n=${cand[1]}$일 때 $${im[1]}$이다. ${good.length > 1 ? "두 수가 모두 소수이므로 두 값이 모두 맞다." : `이 가운데 소수인 것은 $${im[cand.indexOf(good[0])]}$뿐이므로 $n=${good[0]}$만 맞다.`} 따라서 구하는 합은 $${r}$이다.`,
          ],
          wrong: [
            good.length > 1
              ? [cand[0], "두 인수가 모두 음수인 경우를 빠뜨렸다."]
              : [cand[0] + cand[1], "허수부분이 소수인지 확인하지 않았다."],
            good.length > 1
              ? [cand[1], "두 인수가 모두 양수인 경우를 빠뜨렸다."]
              : [
                  cand.find((k) => k !== good[0])!,
                  "허수부분이 소수가 아닌 값을 골랐다.",
                ],
            [a + b + prod, "소수의 값까지 더했다."],
            [prod, "실수부분의 값을 답했다."],
            ...near(r, "한 인수의 절댓값이 $1$이 되는 값을 잘못 구했다."),
          ],
        };
      },
      check([f, g]) {
        const [F, G] = [E(f), E(g)];
        const first = range(1, 120).filter((k) => prime(at(F, "n", k)));
        const good = first.filter((k) => prime(at(G, "n", k)));
        return res(
          good.reduce((s, k) => s + k, 0),
          first.flatMap((k) => [at(F, "n", k), at(G, "n", k), eq("n", k)]),
        );
      },
    }),
    spec({
      key: "exactly-one-pure-value",
      format: "객관식",
      difficulty: "심화상",
      title: "순허수가 되는 값이 하나뿐일 조건",
      ability: "reasoning",
      plan: "실수부분의 두 근 가운데 하나만 허수부분을 0으로 만드는 경우를 나누어 문자를 정한다.",
      why: "하나뿐이라는 조건을 두 근 중 꼭 하나가 버려지는 상황으로 바꾸고, 둘 다 버려지지 않는지도 보아야 한다.",
      concepts: [3, 4],
      pre: [SOLVE2, "m1-03-07-c1"],
      prompt:
        "실수 $k$에 대하여 복소수 $(@)+(@)i$가 순허수가 되도록 하는 실수 $x$가 하나뿐일 때, 모든 $k$의 값의 합은?",
      args: [
        [2, -3, 12],
        [1, 4, 8],
        [-1, 3, 6],
        [1, -5, 10],
        [3, -4, -24],
      ],
      make(a, b, m) {
        const F = quad(a, b);
        const X = P.v("x");
        const G = X.pow(2)
          .plus(X.times(P.v("k")))
          .minus(m);
        const kOf = (x: number) => (m - x * x) / x;
        const [u, v] = [kOf(a), kOf(b)];
        const r = u + v;
        const im = (x: number, k: number) => x * x + k * x - m;
        const put1 = (x: number) =>
          `${x * x}${x < 0 ? "-" : "+"}${Math.abs(x) === 1 ? "" : Math.abs(x)}k${sgn(-m)}`;
        return {
          branch: a * b > 0 ? "두 근의 부호가 같음" : "두 근의 부호가 다름",
          slots: [F.tex, G.tex],
          answer: `$${r}$`,
          steps: [
            `실수부분에서 $${F.tex}=${factored(a, b)}=0$이므로 순허수가 될 수 있는 실수는 $x=${a}$와 $x=${b}$뿐이다. 이 가운데 허수부분이 $0$이 되는 값은 버려야 한다.`,
            `조건에 맞는 $x$가 하나뿐이려면 두 값 가운데 꼭 하나에서만 허수부분이 $0$이어야 한다.`,
            `$x=${a}$에서 허수부분이 $0$이면 $${put1(a)}=0$이므로 $k=${u}$이다. 이때 $x=${b}$에서의 허수부분은 $${im(b, u)}$이므로 $x=${b}$ 하나만 남는다.`,
            `$x=${b}$에서 허수부분이 $0$이면 $${put1(b)}=0$이므로 $k=${v}$이다. 이때 $x=${a}$에서의 허수부분은 $${im(a, v)}$이므로 $x=${a}$ 하나만 남는다.`,
            `두 경우가 모두 맞으므로 구하는 합은 $${u}+${wrap(v)}=${r}$이다.`,
          ],
          wrong: [
            [u, "뒤의 근이 버려지는 경우를 빠뜨렸다."],
            [v, "앞의 근이 버려지는 경우를 빠뜨렸다."],
            [-r, "허수부분을 $k$에 대하여 풀 때 부호를 반대로 했다."],
            [a + b, "문자 $k$가 아니라 실수부분의 근을 더했다."],
            [u * v, "두 값의 합 대신 곱을 구했다."],
            ...near(r, "$k$의 값을 구할 때 나눗셈을 잘못했다."),
          ],
        };
      },
      check([f, g]) {
        const zeros = bothRoots(E(f));
        const G = E(g);
        const ks = zeros.map((x) => solve([put(G, "x", x)], ["k"])[0]);
        const left = ks.map((k) =>
          zeros
            .map((x) => put(put(G, "x", x), "k", rat(k)))
            .filter((w) => !isNil(w)),
        );
        need(left.every((w) => w.length === 1));
        return res(total(...ks.map(rat)), [
          ...ks.map((k) => eq("k", k)),
          ...left.flat(),
        ]);
      },
    }),
    spec({
      key: "symmetric-pair-of-equations",
      format: "단답형",
      difficulty: "심화상",
      title: "두 부분이 서로 대칭인 등식",
      ability: "problem_solving",
      plan: "두 부분의 식을 빼어 합을 구하고, 다시 더하여 곱을 구한 뒤 세제곱의 합으로 잇는다.",
      why: "두 식의 차에서 서로 다르다는 조건을 써야 합이 나오고, 그 합을 다시 더한 식에 넣어야 곱이 나온다.",
      concepts: [1],
      pre: ["m3-02-02-c6", "h1-01-04-c2"],
      prompt:
        "서로 다른 두 실수 $x$, $y$가 $(x^2@y)+(y^2@x)i=@$를 만족할 때, $x^3+y^3$의 값을 구하시오.",
      args: [
        [2, 5],
        [-3, 8],
        [1, 4],
        [4, 13],
        [-2, 6],
      ],
      make(a, c) {
        const q = a * a - c;
        const r = a ** 3 - 3 * a * q;
        const t = (l: string) =>
          `${a > 0 ? "+" : "-"}${Math.abs(a) === 1 ? "" : Math.abs(a)}${l}`;
        return {
          branch: q > 0 ? "두 수의 곱이 양수" : "두 수의 곱이 음수",
          slots: [sgn(a), sgn(a), cnum(c, c)],
          answer: `$${r}$`,
          steps: [
            `양변의 두 부분을 각각 견주면 $x^2${t("y")}=${c}$, $y^2${t("x")}=${c}$이다.`,
            `두 식을 빼면 $x^2-y^2${a > 0 ? "-" : "+"}${Math.abs(a) === 1 ? "" : Math.abs(a)}(x-y)=0$이고, 이를 인수분해하면 $(x-y)(x+y${sgn(-a)})=0$이다. $x$와 $y$는 서로 다르므로 $x+y=${a}$이다.`,
            `두 식을 더하면 $x^2+y^2${a > 0 ? "+" : "-"}${Math.abs(a) === 1 ? "" : Math.abs(a)}(x+y)=${2 * c}$이므로 $x^2+y^2=${2 * c - a * a}$이다. $(x+y)^2=x^2+y^2+2xy$에서 $xy=\\dfrac{${a * a}-${2 * c - a * a}}{2}=${q}$이다.`,
            `$(x-y)^2=(x+y)^2-4xy=${a * a - 4 * q}$이 양수이므로 이러한 서로 다른 두 실수가 실제로 있다.`,
            `따라서 $x^3+y^3=(x+y)^3-3xy(x+y)=${wrap(a)}^3-3\\times ${wrap(q)}\\times ${wrap(a)}=${r}$이다.`,
          ],
        };
      },
      check([a, b, z]) {
        need(a === b);
        const [c, d] = parts(z).map(int);
        need(c === d);
        const k = int(a);
        // 합이 k임을 써서 x를 근호로 나타내고 두 식을 모두 확인한다.
        const D = 4 * c - 3 * k * k;
        need(D > 0);
        const x = E(`\\dfrac{(${k})+\\sqrt{${D}}}{2}`);
        const y = E(`\\dfrac{(${k})-\\sqrt{${D}}}{2}`);
        const f = (u: Sum, v: Sum) => plus(times(u, u), scale(v, k));
        need(same(f(x, y), n(c)) && same(f(y, x), n(c)));
        const cube = (u: Sum) => times(times(u, u), u);
        return res(plus(cube(x), cube(y)), [
          eq("x+y", k),
          eq("xy", times(x, y)),
        ]);
      },
    }),
    spec({
      key: "count-by-remainders",
      format: "단답형",
      difficulty: "심화상",
      title: "나머지로 정해지는 복소수",
      ability: "problem_solving",
      plan: "한 나머지의 조건을 만족하는 수에서 두 나머지가 함께 맞는 수를 빼어 센다.",
      why: "순허수의 두 조건을 나머지의 조건으로 옮기고, 함께 맞는 수가 되풀이되는 간격을 찾아야 한다.",
      concepts: [3, 4],
      pre: ["m1-01-05-c4", "m1-01-04-c2"],
      prompt:
        "$@$ 이하의 자연수 $n$에 대하여 $n$을 $@$로 나눈 나머지를 $a$, $@$로 나눈 나머지를 $b$라 하자. 복소수 $(a-@)+(b-@)i$가 순허수가 되도록 하는 $n$의 개수를 구하시오.",
      args: [
        [100, 4, 6, 3, 1],
        [120, 5, 7, 2, 4],
        [150, 6, 4, 1, 2],
        [200, 9, 6, 5, 2],
        [90, 8, 5, 3, 3],
      ],
      make(N, u, v, r, s) {
        const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
        const L = (u * v) / gcd(u, v);
        const A = range(1, N).filter((k) => k % u === r);
        const B = A.filter((k) => k % v === s);
        const c = A.length - B.length;
        return {
          branch: B.length
            ? "두 나머지가 함께 맞는 수가 있음"
            : "두 나머지가 함께 맞는 수가 없음",
          slots: [N, u, v, r, s],
          answer: `$${c}$`,
          steps: [
            `순허수이려면 $a=${r}$이고 $b$는 $${s}$가 아니어야 한다. 따라서 $a=${r}$인 수의 개수에서 $a=${r}$, $b=${s}$인 수의 개수를 빼면 된다.`,
            `$${N}$ 이하에서 $${u}$로 나눈 나머지가 $${r}$인 수는 $${A[0]}$부터 $${u}$씩 커져 $${A.at(-1)}$까지이므로 $\\dfrac{${A.at(-1)}-${A[0]}}{${u}}+1=${A.length}$에서 $${A.length}$개이다.`,
            B.length
              ? `두 조건을 함께 만족하는 가장 작은 수는 $${B[0]}$이고, $${u}$와 $${v}$의 최소공배수가 $${L}$이므로 그 뒤로는 $${L}$씩 커진다. $${N}$ 이하에서는 ${list(B)}의 $${B.length}$개이다.`
              : `$${u}$로 나눈 나머지가 $${r}$인 수는 $${u}$가 짝수이므로 홀수이고, $${v}$로 나눈 나머지가 $${s}$인 수는 짝수이다. 따라서 두 조건을 함께 만족하는 수는 $0$개이다.`,
            `그러므로 순허수가 되는 $n$의 개수는 $${A.length}-${B.length}=${c}$이다.`,
          ],
        };
      },
      check(s) {
        const [N, u, v, r, t] = s.map(int);
        need(r < u && t < v);
        let [first, both] = [0, 0];
        for (let k = 1; k <= N; k++) {
          const a = k - u * Math.floor(k / u);
          const b = k - v * Math.floor(k / v);
          if (a !== r) continue;
          first++;
          if (b === t) both++;
        }
        return res(first - both, [
          first,
          n(both),
          eq("a", r),
          eq("b", t),
          n(N),
          n(u),
          n(v),
        ]);
      },
    }),
    spec({
      key: "both-parts-natural-roots",
      format: "서술형",
      difficulty: "심화상",
      title: "두 부분이 모두 자연수인 근호의 식",
      ability: "problem_solving",
      plan: "두 부분을 자연수로 놓아 제곱의 차를 만들고 약수의 짝으로 모든 경우를 조사한다.",
      why: "근호 두 개의 조건을 한 문자를 없앤 제곱의 차로 바꾸고 홀짝과 범위로 경우를 걸러야 한다.",
      concepts: [3],
      pre: ["m3-01-01-c8", "m3-02-02-c6"],
      prompt:
        "자연수 $n$에 대하여 복소수 $\\sqrt{@}+\\sqrt{@}i$의 실수부분과 허수부분이 모두 자연수이다. 이를 만족하는 $n$의 값을 모두 구하고, 없으면 없다고 쓰시오. 또 그 과정을 서술하시오.",
      args: [
        [5, 26],
        [2, 26],
        [4, 49],
        [-3, 32],
        [3, 13],
      ],
      make(a, b) {
        const d = b - a;
        const pairs = range(1, Math.floor(Math.sqrt(d)))
          .filter((k) => d % k === 0 && k * k !== d)
          .map((k) => [k, d / k] as const);
        const even = pairs.filter(([u, v]) => (u + v) % 2 === 0);
        const rows = even.map(([u, v]) => {
          const s = (v - u) / 2;
          return { u, v, s, t: (u + v) / 2, n: s * s - a };
        });
        const good = rows
          .filter((r) => r.n > 0)
          .map((r) => r.n)
          .sort((x, y) => x - y);
        return {
          branch: !rows.length
            ? "홀짝이 맞는 짝이 없음"
            : good.length === rows.length
              ? "모든 짝이 맞음"
              : "자연수가 아닌 값을 버림",
          slots: [`n${sgn(a)}`, `n${sgn(b)}`],
          answer: good.length ? list(good) : "없다",
          steps: [
            `실수부분을 $s$, 허수부분을 $t$라 하면 $s$, $t$는 자연수이고 $n${sgn(a)}=s^2$, $n${sgn(b)}=t^2$이다.`,
            [
              `두 식을 빼어 $n$을 없애면 $t^2-s^2=${d}$이므로 $(t-s)(t+s)=${d}$이다.`,
              `근호를 없애고 두 식에서 $n$을 없앴다.`,
              `$n$을 $s^2${sgn(-a)}$로 나타내어 다른 식에 대입해도 된다.`,
              `$n${sgn(a)}$와 $n${sgn(b)}$가 제곱수라는 것만 쓰고 두 수의 관계를 쓰지 않았다.`,
            ],
            `$t+s$는 $t-s$보다 크고 두 수의 합은 $2t$이므로 짝수이다. 따라서 두 수는 모두 짝수이거나 모두 홀수이다.`,
            [
              rows.length
                ? `곱이 $${d}$이고 홀짝이 같은 두 수의 짝을 모두 조사하면 ${rows.map((r) => `$t-s=${r.u}$, $t+s=${r.v}$일 때 $s=${r.s}$이고 $n=${r.n}$`).join("이며, ")}이다.`
                : `곱이 $${d}$인 두 자연수의 짝은 ${pairs.map(([u, v]) => `$${u}$과 $${v}$`).join(", ")}뿐이고, 모두 한 수는 홀수, 다른 수는 짝수이다. 따라서 $(t-s)(t+s)=${d}$를 만족하는 자연수 $s$, $t$가 없다.`,
              `$${d}$의 약수의 짝을 빠짐없이 썼다.`,
              `$t=s+k$로 놓고 자연수 $k$를 차례로 넣어 조사해도 된다.`,
              `홀짝이 다른 짝에서 자연수가 아닌 값을 얻고도 버리지 않았다.`,
            ],
            good.length
              ? `$n$은 자연수이어야 하므로 구하는 $n$의 값은 ${list(good)}이다.${good.length < rows.length ? ` ${list(rows.filter((r) => r.n <= 0).map((r) => r.n))}은 자연수가 아니므로 버린다.` : ""} 이 값을 넣으면 두 근호 안의 수가 모두 제곱수가 된다.`
              : `그러므로 두 부분이 모두 자연수가 되는 자연수 $n$은 없다.`,
          ],
        };
      },
      check([f, g]) {
        const [F, G] = [E(f), E(g)];
        const square = (v: number) =>
          v > 0 && Number.isInteger(Math.sqrt(v)) ? Math.sqrt(v) : 0;
        // 근호 안의 수를 앞의 자연수의 제곱으로 놓고 하나씩 대입한다.
        const shift = int(put(F, "n", 0));
        const d = int(minus(G, F));
        const s = range(1, 60).filter((k) => square(k * k + d));
        const good = s.map((k) => k * k - shift).filter((v) => v > 0);
        return res(good.length ? list(good) : "없다", n(d), [
          ...(s.length ? s.map((k) => eq("s", k)) : [n(d)]),
        ]);
      },
    }),
    spec({
      key: "zero-for-every-k-and-once-more",
      format: "서술형",
      difficulty: "심화상",
      title: "항상 0이 되는 값과 한 번만 0이 되는 값",
      ability: "reasoning",
      plan: "문자에 대한 항등식으로 항상 0이 되는 값을 찾고, 그 인수로 묶어 남은 인수를 연립한다.",
      why: "같은 식을 두 문자의 눈으로 번갈아 보아야 하고, 공통인 인수를 묶은 뒤 남은 조건을 따로 풀어야 한다.",
      concepts: [1, 3],
      pre: ["h1-01-07-c1", "m3-02-03-c1", SYSTEM],
      standards: ["10공수1-01-02", "10공수1-01-03"],
      prompt:
        "두 실수 $x$, $k$에 대하여 $z=(@)+(@)i$이다. $k$의 값에 관계없이 $z=0$이 되도록 하는 $x$의 값을 구하고, $x$가 이 값이 아닌데도 $z=0$이 되는 $k$와 $x$의 값을 구하시오. 또 그 과정을 서술하시오.",
      args: [
        [2, -1, 1, 5],
        [1, 3, 2, -3],
        [-1, -4, 1, 2],
        [3, 2, -2, -1],
        [-2, 1, 1, -3],
      ],
      make(r, a, m, b) {
        const [X, K] = [P.v("x"), P.v("k")];
        const [U, V] = [X.plus(K).plus(a), X.minus(K.times(m)).plus(b)];
        const L = X.minus(r);
        const [F, G] = [L.times(U), L.times(V)];
        const k = (b - a) / (m + 1);
        const x = -k - a;
        return {
          branch:
            m > 0
              ? "남은 두 인수의 문자의 부호가 다름"
              : "남은 두 인수의 문자의 부호가 같음",
          slots: [F.tex, G.tex],
          answer: `항상 $0$이 되는 값은 $x=${r}$, 그 밖에는 $k=${k}$, $x=${x}$`,
          steps: [
            `$x$, $k$가 실수이므로 $z=0$이려면 두 부분이 모두 $0$이어야 한다.`,
            [
              `두 부분을 $k$에 대하여 정리하면 실수부분은 $(${L.tex})k+(${F.at("k", 0).tex})$, 허수부분은 $${m === -1 ? "" : m === 1 ? "-" : -m}(${L.tex})k+(${G.at("k", 0).tex})$이다. $k$의 값에 관계없이 $0$이려면 $k$의 계수가 $0$이어야 하므로 $x=${r}$이고, 이때 $${F.at("k", 0).tex}=0$, $${G.at("k", 0).tex}=0$도 성립한다.`,
              `두 부분을 $k$에 대하여 바르게 정리하였다.`,
              `$k$에 서로 다른 두 수를 넣어 $x$를 정한 뒤 항상 성립함을 확인해도 된다.`,
              `$k$의 계수만 보고 나머지 항도 $0$이 되는지 확인하지 않았다.`,
            ],
            `따라서 두 부분은 모두 $${L.tex}$를 인수로 가지고, 인수분해하면 실수부분은 $(${L.tex})(${U.tex})$, 허수부분은 $(${L.tex})(${V.tex})$이다.`,
            [
              `$x$가 $${r}$이 아니면 남은 인수가 모두 $0$이어야 하므로 $${U.tex}=0$, $${V.tex}=0$이다. ${elim(U, V, "x", "k")}이다.`,
              `공통인 인수를 뺀 나머지 두 인수를 모두 $0$으로 놓았다.`,
              `한 식에서 $x$를 $k$의 식으로 나타내어 다른 식에 대입해도 된다.`,
              `나머지 두 인수 가운데 하나만 $0$으로 놓았다.`,
            ],
            `구한 $x=${x}$는 $${r}$과 다르고 두 부분을 모두 $0$으로 만들므로 조건에 맞다.`,
          ],
        };
      },
      check([f, g]) {
        const [F, G] = [E(f), E(g)];
        const [r] = solve([coef(F, "k", 1)], ["x"]);
        for (const h of [F, G])
          for (const k of [0, 1, 5])
            need(isNil(put(put(h, "k", k), "x", rat(r))));
        const L = minus(E("x"), rat(r));
        const found = range(-30, 30).flatMap((k) => {
          const rest = [F, G].map((h) => {
            const [q] = divide(put(h, "k", k), L);
            return solve([q], ["x"])[0];
          });
          return rest[0].eq(rest[1]) && !rest[0].eq(r)
            ? [[k, int(rat(rest[0]))] as const]
            : [];
        });
        const [k, x] = only(found);
        return res(
          `항상 $0$이 되는 값은 $x=${int(rat(r))}$, 그 밖에는 $k=${k}$, $x=${x}$`,
          [eq("x", r), put(F, "k", 0), put(G, "k", 0)],
          [eq("k", k), eq("x", x)],
        );
      },
    }),
  ],
};
