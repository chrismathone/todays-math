/** HC10101 다항식의 덧셈과 뺄셈 */
import {
  E,
  coef,
  coefOf,
  degree,
  eq,
  int,
  minus,
  n,
  need,
  only,
  plus,
  power,
  product,
  put,
  range,
  rat,
  res,
  same,
  scale,
  solve,
  total,
  trySolve,
  val,
  x,
} from "../check";
import { P, p, sgn, wrap } from "../mp";
import { spec, type HighLessonSpecs, type Wrong } from "../spec";

const SUM = "m2-01-07-c2";
const DIFF = "m2-01-07-c3";
const PUT = "m2-01-08-c6";
const VALUE = "m2-01-08-c3";
const near = (v: number, why: readonly string[]): Wrong[] =>
  [v + 1, v - 1, v + 2, v - 2, v + 3].map((w, i) => [w, why[i % why.length]]);
/** x에 대하여 내림차순으로 묶은 식. 항이 둘 이상인 계수는 괄호로 묶는다. */
const byX = (f: P) =>
  Array.from({ length: f.deg() + 1 }, (_, i) => f.deg() - i)
    .map((e) => {
      const k = f.at("x", e);
      return e && /[+-]/.test(k.tex.slice(1))
        ? `(${k.tex})${P.v("x").pow(e).tex}`
        : k.times(P.v("x").pow(e)).tex;
    })
    .filter((t) => t !== "0")
    .map((t, i) => (i && !t.startsWith("-") ? `+${t}` : t))
    .join("");

export const p01: HighLessonSpecs = {
  lesson: "HC10101",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "sum-degree-lead",
      format: "객관식",
      difficulty: "기본",
      title: "합의 차수와 최고차항의 계수",
      ability: "understanding",
      plan: "동류항을 모두 모은 뒤 남은 항으로 차수를 정한다.",
      why: "두 식의 최고차항이 서로 없어질 수 있어 정리한 뒤에 차수를 읽어야 한다.",
      concepts: [2, 4],
      pre: [SUM],
      prompt:
        "두 다항식 $A=@$, $B=@$에 대하여 $A+B$의 차수를 $m$, 최고차항의 계수를 $n$이라 할 때, $m+n$의 값은?",
      args: [
        ["2x^3-x^2+4x-1", "-2x^3+6x^2-x+3"],
        ["x^3+3x^2-5", "4x^3-3x^2+2x"],
        ["-3x^3+x^2+7x", "3x^3-x^2-2x+6"],
        ["5x^2-2x^3+1", "x^2+9x^3-x"],
        ["4x^3-7x^2+2", "-4x^3+x+3x^2"],
      ],
      make(a, b) {
        const s = p(a).plus(p(b));
        const m = s.deg();
        const lead = s.at("x", m).n;
        const top = Math.max(p(a).deg(), p(b).deg());
        return {
          branch: m < top ? "최고차항이 없어짐" : "최고차항이 남음",
          slots: [a, b],
          answer: `$${m + lead}$`,
          steps: [
            `동류항끼리 모으면 $A+B=${s.tex}$이다.`,
            `차수는 $m=${m}$이고 최고차항의 계수는 $n=${lead}$이므로 $m+n=${m + lead}$이다.`,
          ],
          wrong: [
            [top + lead, "없어진 항의 차수를 그대로 썼다."],
            [m - lead, "계수의 부호를 바꾸어 읽었다."],
            [lead, "차수를 더하지 않았다."],
            [m, "계수를 더하지 않았다."],
            ...near(m + lead, ["동류항의 계수를 잘못 더했다."]),
          ],
        };
      },
      check([a, b]) {
        const s = plus(E(a), E(b));
        const m = degree(s);
        const lead = int(coef(s, "x", m));
        return res(m + lead, s, m, lead);
      },
    }),
    spec({
      key: "collect-by-letter",
      format: "객관식",
      difficulty: "기본",
      title: "한 문자에 대하여 정리한 식의 계수",
      ability: "understanding",
      plan: "정리할 문자가 아닌 문자를 수처럼 보고 묶는다.",
      why: "두 문자 가운데 하나만 변수로 보아야 계수가 식이 된다는 뜻을 이해해야 한다.",
      concepts: [1, 4],
      pre: ["m2-01-07-c1", "m1-02-04-c6"],
      prompt:
        "다항식 $@$을 $x$에 대하여 내림차순으로 정리하였을 때, $x$의 계수는?",
      args: [
        ["x^2-3xy+2y^2+5x-y+4", 1],
        ["2xy^2+x^2y-4x+3y-1", 2],
        ["3x^2+2xy-y^2-x+6y", 1],
        ["xy^2-5xy+x^3+2y-7", 2],
        ["4y^2-xy+6x+2x^2y-3", 1],
      ],
      make(t, form) {
        const f = p(t);
        const k = f.at("x", 1);
        const y = P.v("y");
        return {
          branch: form === 1 ? "계수가 일차식" : "계수가 이차식",
          slots: [t],
          answer: `$${k.tex}$`,
          steps: [
            `$y$를 수처럼 보고 $x$가 한 번 곱해진 항만 모으면 $${
              f.at("x", 1).times(P.v("x")).tex
            }=(${k.tex})x$이다.`,
            `다른 차수의 항도 묶어 내림차순으로 정리하면 $${byX(f)}$이다. 따라서 $x$의 계수는 $${k.tex}$이다.`,
          ],
          wrong: [
            [k.at("y", 0).tex, "$y$가 곱해진 항을 $x$의 계수에서 뺐다."],
            [k.minus(k.at("y", 0)).tex, "$y$가 없는 항을 빠뜨렸다."],
            [k.times(-1).tex, "묶을 때 부호를 모두 바꾸었다."],
            [f.at("x", 2).tex, "$x^2$의 계수를 썼다."],
            [k.plus(y).tex, "$y$만의 항까지 모았다."],
            [k.minus(1).tex, "상수항을 잘못 모았다."],
          ],
        };
      },
      check([t]) {
        const k = coef(E(t), "x", 1);
        return res(k, k, E(t));
      },
    }),
    spec({
      key: "zero-sum-third",
      format: "단답형",
      difficulty: "기본",
      title: "합이 0인 세 다항식에서 남은 식",
      ability: "calculation",
      plan: "두 식의 합을 먼저 구하고 부호를 바꾼다.",
      why: "합이 0이라는 조건을 한 식을 나머지 두 식으로 나타내는 관계로 바꾸어야 한다.",
      concepts: [2],
      pre: [SUM, DIFF],
      prompt:
        "세 다항식 $A$, $B$, $C$에 대하여 $A+B+C=0$이다. $A=@$, $B=@$일 때, 다항식 $C$를 구하시오.",
      args: [
        ["2x^2-3x+1", "x^2+5x-4"],
        ["x^3-2x+5", "-x^3+4x^2+x"],
        ["3x^2+xy-y^2", "-x^2+2xy+4y^2"],
        ["-x^2+6x-2", "5x^2-6x+7"],
        ["2x^3-x^2+3", "x^2-4x-8"],
      ],
      make(a, b) {
        const s = p(a).plus(p(b));
        return {
          branch: p(b).deg("y") ? "두 문자" : "한 문자",
          slots: [a, b],
          answer: `$${s.times(-1).tex}$`,
          steps: [
            `$A+B+C=0$이므로 $C=-(A+B)$이다.`,
            `$A+B=${s.tex}$이므로 모든 항의 부호를 바꾸면 $C=${s.times(-1).tex}$이다.`,
          ],
        };
      },
      check([a, b]) {
        const c = minus(minus(n(0), E(a)), E(b));
        return res(c, plus(E(a), E(b)));
      },
    }),
    spec({
      key: "simplify-letters-first",
      format: "단답형",
      difficulty: "기본",
      title: "문자식을 먼저 정리하고 대입하기",
      ability: "calculation",
      plan: "다항식을 나타내는 문자의 식을 먼저 간단히 한다.",
      why: "바로 대입해도 풀리지만 문자식을 먼저 정리하면 계산할 식이 하나로 줄어든다.",
      concepts: [2, 3],
      pre: ["m2-01-07-c5", PUT],
      prompt:
        "두 다항식 $A=@$, $B=@$에 대하여 $@A-(@A-@B)$를 $x$에 대한 식으로 나타내시오.",
      args: [
        ["x^2+4x-3", "2x^2-x+3", 5, 3, 2],
        ["3x^2-x+2", "-x^2+x+5", 4, 1, 3],
        ["x^3-2x", "x^2+2x-1", 7, 4, 3],
        ["2x^2+5x", "x^2-3x+4", 3, 5, 1],
        ["-x^2+3x+1", "4x^2-2", 6, 4, 1],
      ],
      make(a, b, k, l, m) {
        const r = p(a)
          .times(k - l)
          .plus(p(b).times(m));
        const simple = P.v("A")
          .times(k - l)
          .plus(P.v("B").times(m)).tex;
        return {
          branch:
            k - l === m
              ? "공통인 수로 묶임"
              : k < l
                ? "음의 계수"
                : "계수가 다름",
          slots: [a, b, k, l === 1 ? "" : l, m === 1 ? "" : m].map((v) =>
            v === "" ? "1" : v,
          ),
          answer: `$${r.tex}$`,
          steps: [
            `괄호를 풀어 정리하면 $${k}A-(${l}A-${m}B)=${simple}$이다.`,
            `$A$, $B$에 식을 대입하면 $${simple}=${r.tex}$이다.`,
          ],
        };
      },
      check([a, b, k, l, m]) {
        const v = put(put(E(`${k}A-(${l}A-${m}B)`), "A", E(a)), "B", E(b));
        return res(v, E(`(${k}-${l})A+${m}B`));
      },
    }),
    spec({
      key: "wrong-operation",
      format: "서술형",
      difficulty: "기본",
      title: "잘못 계산한 결과에서 바른 결과 구하기",
      ability: "reasoning",
      plan: "잘못한 계산의 식으로 처음 다항식을 되찾는다.",
      why: "결과만 고치지 않고 처음 다항식을 거쳐야 바른 계산의 근거를 쓸 수 있다.",
      concepts: [2],
      pre: [SUM, DIFF],
      prompt: [
        "다항식 $A$에서 $@$을 빼야 할 것을 잘못하여 더했더니 $@$이 되었다. 바르게 계산한 결과를 구하고, 그 과정을 서술하시오.",
        "다항식 $A$에 $@$을 더해야 할 것을 잘못하여 뺐더니 $@$이 되었다. 바르게 계산한 결과를 구하고, 그 과정을 서술하시오.",
      ],
      args: [
        [0, "x^2-3x+2", "4x^2+x-1"],
        [1, "2x^2+x-5", "x^2-4x+3"],
        [0, "-x^3+2x+1", "x^3+5x^2-2x"],
        [1, "x^2-6x+4", "-3x^2+2x+1"],
        [0, "3x^2+2x-7", "x^2-x+2"],
      ],
      make(form, b, w) {
        const sign = form ? 1 : -1;
        const a = p(w).plus(p(b).times(sign));
        const r = a.plus(p(b).times(sign));
        const [did, right] = form ? ["-", "+"] : ["+", "-"];
        return {
          branch: form ? "더할 것을 뺌" : "뺄 것을 더함",
          form,
          slots: [b, w],
          answer: `$${r.tex}$`,
          steps: [
            `잘못 계산한 식을 쓰면 $A${did}(${b})=${w}$이다.`,
            [
              `이 식에서 $A=${w}${right}(${b})$이므로 $A=${a.tex}$이다.`,
              `잘못 계산한 식을 $A$에 대한 식으로 바르게 바꾸었다.`,
              `구하는 결과를 잘못된 결과에서 $${b}$를 두 번 ${form ? "더한" : "뺀"} 것으로 보아도 된다.`,
              `잘못된 결과를 처음 다항식 $A$로 보았다.`,
            ],
            [
              `바르게 계산하면 $A${right}(${b})=${a.tex}${right}(${b})=${r.tex}$이다.`,
              `구한 $A$에 바른 연산을 하는 식을 세웠다.`,
              `$A$를 따로 쓰지 않고 한 식으로 이어 계산해도 된다.`,
              `괄호 앞의 부호를 뒤의 항에 적용하지 않았다.`,
            ],
            `이때 $A=${a.tex}$에 잘못된 연산을 하면 $${w}$이 되므로 주어진 조건과 맞는다.`,
            `따라서 바르게 계산한 결과는 $${r.tex}$이다.`,
          ],
        };
      },
      check([b, w], form) {
        const s = form ? 1 : -1;
        const a = plus(E(w), scale(E(b), s));
        const r = plus(E(w), scale(E(b), 2 * s));
        return res(r, a, r);
      },
    }),
    spec({
      key: "missing-term-coefficients",
      format: "서술형",
      difficulty: "기본",
      title: "정리한 식의 조건으로 계수 정하기",
      ability: "reasoning",
      plan: "차수별로 계수를 모아 조건을 식으로 바꾼다.",
      why: "항이 없다는 말을 그 항의 계수가 0이라는 식으로 바꾸어야 한다.",
      concepts: [2, 4],
      pre: [DIFF, "m1-02-04-c6"],
      prompt:
        "다항식 $(ax^2@x@)-(@x^2-bx@)$를 정리하였더니 $x^2$항이 없고 $x$의 계수가 $@$이었다. 상수 $a$, $b$의 값과 정리한 식을 각각 구하고, 그 과정을 서술하시오.",
      args: [
        [3, -1, 2, 4, 7],
        [-5, 2, 4, -3, 1],
        [2, 6, -3, 1, -4],
        [-1, -7, 5, 2, -6],
        [4, 3, -2, 5, 4],
      ],
      make(c, d, e, f, k) {
        const b = k - c;
        const r = P.coef([k, d - f]);
        return {
          branch: b === 0 ? "한 계수가 0" : b > 0 ? "양수" : "음수",
          slots: [sgn(c), sgn(d), e, sgn(f), k],
          answer: `$a=${e}$, $b=${b}$, $${r.tex}$`,
          steps: [
            `괄호를 풀면 $ax^2${sgn(c)}x${sgn(d)}${sgn(-e)}x^2+bx${sgn(-f)}$이다.`,
            [
              `차수별로 모으면 $x^2$의 계수는 $a${sgn(-e)}$이고, $x^2$항이 없으므로 $a${sgn(-e)}=0$에서 $a=${e}$이다.`,
              `$x^2$의 계수를 $a$에 대한 식으로 나타내었다.`,
              `두 식의 $x^2$의 계수가 같아야 차에서 없어진다고 보아도 된다.`,
              `항이 없다는 조건을 $a=0$으로 읽었다.`,
            ],
            [
              `$x$의 계수는 $b${sgn(c)}$이고 이 값이 $${k}$이므로 $b=${b}$이다.`,
              `$x$의 계수를 $b$에 대한 식으로 나타내었다.`,
              `두 식의 $x$의 계수의 차를 직접 계산해도 된다.`,
              `괄호 앞의 음의 부호를 $-bx$에 적용하지 않았다.`,
            ],
            `상수항은 $${d}-${wrap(f)}=${d - f}$이다.`,
            `따라서 정리한 식은 $${r.tex}$이고 $a=${e}$, $b=${b}$이다.`,
          ],
        };
      },
      check([c, d, e, f, k]) {
        const whole = E(`(ax^2${c}x${d})-(${e}x^2-bx${f})`);
        const [a, b] = solve(
          [coef(whole, "x", 2), minus(coef(whole, "x", 1), E(k))],
          ["a", "b"],
        );
        const r = put(put(whole, "a", rat(a)), "b", rat(b));
        const c0 = val(coef(r, "x", 0));
        need(degree(r) <= 1);
        return res(
          `$a=${a}$, $b=${b}$, $${k}x${c0.n < 0 ? "" : "+"}${c0}$`,
          rat(a),
          rat(b),
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "drop-degree-multiplier",
      format: "객관식",
      difficulty: "응용",
      title: "합이 일차식이 되게 하는 배수",
      ability: "understanding",
      plan: "최고차항의 계수가 0이 되는 배수를 정하고 남은 식을 읽는다.",
      why: "배수를 구한 뒤 그 값을 남은 항에 다시 적용하는 두 단계가 필요하다.",
      concepts: [2, 4],
      pre: [DIFF, PUT],
      prompt:
        "두 다항식 $A=@$, $B=@$에 대하여 $A+kB$가 $x$에 대한 일차식이다. 이 일차식의 $x$의 계수를 $l$이라 할 때, 상수 $k$에 대하여 $k+l$의 값은?",
      args: [
        ["4x^2+3x-1", "2x^2-x+5"],
        ["-3x^2+x+2", "x^2+2x-1"],
        ["6x^2-5x", "-2x^2+4x+3"],
        ["5x^2+2x-7", "-x^2+3x+1"],
        ["-8x^2-x+4", "4x^2-3x+2"],
      ],
      make(a, b) {
        const [a2, b2] = [p(a).at("x", 2).n, p(b).at("x", 2).n];
        const [a1, b1] = [p(a).at("x", 1).n, p(b).at("x", 1).n];
        const k = -a2 / b2;
        const l = a1 + k * b1;
        return {
          branch: k > 0 ? "양의 배수" : "음의 배수",
          slots: [a, b],
          answer: `$${k + l}$`,
          steps: [
            `$A+kB$의 $x^2$의 계수는 $${a2}${sgn(b2).replace(/1$/, "")}k$이다. 일차식이므로 이 값이 $0$이고 $k=${k}$이다.`,
            `이때 $x$의 계수는 $l=${a1}+${wrap(k)}\\times ${wrap(b1)}=${l}$이다. 실제로 $A+kB=${p(a).plus(p(b).times(k)).tex}$은 일차식이고 $k+l=${k + l}$이다.`,
          ],
          wrong: [
            [-k + (a1 - k * b1), "$k$의 부호를 반대로 구했다."],
            [k + a1 + b1, "$x$의 계수에 $k$를 곱하지 않았다."],
            [l, "$k$의 값을 더하지 않았다."],
            [k + a1, "$B$의 $x$항을 더하지 않았다."],
            ...near(k + l, ["$x$의 계수를 잘못 계산했다."]),
          ],
        };
      },
      check([a, b]) {
        const s = plus(E(a), product(E("k"), E(b)));
        const [k] = solve([coef(s, "x", 2)], ["k"]);
        const line = put(s, "k", rat(k));
        const l = coef(line, "x", 1);
        need(l.size > 0);
        return res(plus(rat(k), l), rat(k), l, eq("A+kB", line));
      },
    }),
    spec({
      key: "pair-sums-to-total",
      format: "객관식",
      difficulty: "응용",
      title: "두 식씩의 합으로 한 식 구하기",
      ability: "problem_solving",
      plan: "세 등식을 모두 더하여 전체의 합을 만든다.",
      why: "세 식을 하나씩 구하지 않고 전체의 합을 거치는 방법을 떠올려야 한다.",
      concepts: [2, 3],
      pre: [SUM, DIFF],
      prompt:
        "세 다항식 $A$, $B$, $C$에 대하여 $A+B=@$, $B+C=@$, $C+A=@$일 때, 다항식 $A$는?",
      args: [
        ["x^2+2x", "x^2-3x+1", "-x+3"],
        ["2x^2-x+3", "x^2+4x-2", "x^2+x+1"],
        ["x^2+x-2", "2x^2+3x+2", "x^2-2x-2"],
        ["-x^2+3x+2", "x^2-x+1", "2x^2+2x-1"],
        ["2x-5", "3x^2+x-1", "2x^2-3x+2"],
      ].map(([a, b, c]) => {
        // 가르는 식에서 세 합을 만든다.
        const [A, B, C] = [p(a), p(b), p(c)];
        return [A.plus(B).tex, B.plus(C).tex, C.plus(A).tex] as [
          string,
          string,
          string,
        ];
      }),
      make(ab, bc, ca) {
        const t = p(ab).plus(p(bc)).plus(p(ca));
        const half = t.over(2);
        const A = half.minus(p(bc));
        return {
          branch: A.deg() === half.deg() ? "차수가 같음" : "차수가 낮아짐",
          slots: [ab, bc, ca],
          answer: `$${A.tex}$`,
          steps: [
            `세 식을 모두 더하면 $2(A+B+C)=${t.tex}$이므로 $A+B+C=${half.tex}$이다.`,
            `여기에서 $B+C=${bc}$를 빼면 $A=${A.tex}$이다.`,
          ],
          wrong: [
            [half.minus(p(ca)).tex, "$C+A$를 빼서 $B$를 구했다."],
            [half.minus(p(ab)).tex, "$A+B$를 빼서 $C$를 구했다."],
            [t.minus(p(bc)).tex, "세 식의 합을 $2$로 나누지 않았다."],
            [half.tex, "전체의 합을 그대로 썼다."],
            [A.times(-1).tex, "빼는 차례를 바꾸었다."],
          ],
        };
      },
      check([ab, bc, ca]) {
        // A = (A+B)-(B+C)+(C+A) 를 2로 나눈 값
        const twice = plus(minus(E(ab), E(bc)), E(ca));
        const a = product(twice, n(1, 2));
        return res(a, plus(a, E(bc)), a);
      },
    }),
    spec({
      key: "combine-without-solving",
      format: "단답형",
      difficulty: "응용",
      title: "주어진 두 식을 묶어 새 식 만들기",
      ability: "problem_solving",
      plan: "구할 식을 주어진 두 식의 배수의 합으로 나타낸다.",
      why: "각 다항식을 구하지 않고 필요한 배수를 찾아야 분수 계산을 피할 수 있다.",
      concepts: [2, 3],
      pre: ["m2-01-07-c5", PUT],
      prompt:
        "두 다항식 $A$, $B$에 대하여 $2A+B=@$, $A-B=@$일 때, $@$를 $x$에 대한 식으로 나타내시오.",
      args: [
        ["3x^2+x-4", "x^2-2x+1", 1, 3],
        ["x^2+5x+2", "2x^2-x-3", 2, 1],
        ["-x^2+4x", "x^2+x-6", 3, -1],
        ["4x^2-x+5", "-x^2+3x+2", 1, -3],
        ["2x^2-7x+1", "3x^2+2x-2", 2, 3],
      ],
      make(u, v, r, s) {
        const goal = P.v("A")
          .times(2 * r + s)
          .plus(P.v("B").times(r - s));
        const out = p(u).times(r).plus(p(v).times(s));
        const part = (k: number, t: string, first = false) =>
          `${k < 0 ? "-" : first ? "" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}(${t})`;
        const mix = part(r, "2A+B", true) + part(s, "A-B");
        return {
          branch: s > 0 ? "두 배수가 양수" : "한 배수가 음수",
          slots: [u, v, goal.tex],
          answer: `$${out.tex}$`,
          steps: [
            `$A$와 $B$의 계수를 견주면 $${goal.tex}=${mix}$이다.`,
            `주어진 식을 대입하면 $${part(r, u, true)}${part(s, v)}=${out.tex}$이다.`,
          ],
        };
      },
      check([u, v, goal]) {
        // A와 B를 직접 구해 대입한다.
        const a = product(plus(E(u), E(v)), n(1, 3));
        const b = minus(a, E(v));
        const out = put(put(E(goal), "A", a), "B", b);
        return res(out, out);
      },
    }),
    spec({
      key: "equal-gap-middle",
      format: "단답형",
      difficulty: "응용",
      title: "이웃한 두 식의 차가 같은 다항식",
      ability: "problem_solving",
      plan: "차가 같다는 등식을 가운데 식에 대한 식으로 바꾼다.",
      why: "말로 주어진 규칙을 등식으로 옮겨 모르는 다항식을 다른 두 식으로 나타내야 한다.",
      concepts: [2],
      pre: ["m2-02-01-c3", "m2-01-07-c6"],
      prompt: [
        "세 다항식 $A$, $B$, $C$가 $B-A=C-B$를 만족한다. $A=@$, $C=@$일 때, 다항식 $B$를 구하시오.",
        "세 다항식 $A$, $B$, $C$가 $B-A=C-B$를 만족한다. $A=@$, $B=@$일 때, 다항식 $C$를 구하시오.",
      ],
      args: [
        [0, "x^2-4x+3", "5x^2+2x-7"],
        [1, "2x^2+x-1", "x^2+4x+3"],
        [0, "-3x^2+x+6", "x^2-9x+2"],
        [1, "x^3-2x+5", "x^3+x^2-x"],
        [0, "4x^2-3x-1", "-2x^2+7x+9"],
      ],
      make(form, a, c) {
        const r = form ? p(c).times(2).minus(p(a)) : p(a).plus(p(c)).over(2);
        return {
          branch: form ? "끝의 식" : "가운데 식",
          form,
          slots: [a, c],
          answer: `$${r.tex}$`,
          steps: form
            ? [
                `$B-A=C-B$에서 $C=2B-A$이다.`,
                `두 식을 대입하면 $C=2(${c})-(${a})=${r.tex}$이다.`,
              ]
            : [
                `$B-A=C-B$에서 $2B=A+C$이다.`,
                `$A+C=${p(a).plus(p(c)).tex}$이므로 $B=${r.tex}$이다.`,
              ],
        };
      },
      check([a, c], form) {
        const r = form
          ? plus(E(c), minus(E(c), E(a)))
          : plus(E(a), product(minus(E(c), E(a)), n(1, 2)));
        return res(r, r);
      },
    }),
    spec({
      key: "constant-difference",
      format: "서술형",
      difficulty: "응용",
      title: "문자의 값에 관계없이 일정한 차",
      ability: "reasoning",
      plan: "차를 정리하여 문자가 든 항의 계수를 모두 0으로 둔다.",
      why: "값이 일정하다는 말을 여러 계수가 동시에 0이라는 조건으로 바꾸어야 한다.",
      concepts: [2, 4],
      pre: [DIFF, "m1-02-04-c6"],
      prompt:
        "두 다항식 $A=ax^2@x@$, $B=@x^2+bx@$에 대하여 $@A-B$의 값이 $x$의 값에 관계없이 항상 일정하다. 상수 $a$, $b$의 값과 그 일정한 값을 각각 구하고, 그 과정을 서술하시오.",
      args: [
        [3, 1, 4, -2, 2],
        [-2, 4, 9, 5, 3],
        [5, -3, -6, 1, 2],
        [-4, 2, 6, -7, 3],
        [1, -5, -8, 3, 4],
      ],
      make(c, d, e, f, m) {
        const [a, b, v] = [e / m, m * c, m * d - f];
        return {
          branch: b > 0 ? "계수가 양수" : "계수가 음수",
          slots: [sgn(c).replace(/1$/, ""), sgn(d), e, sgn(f), m],
          answer: `$a=${a}$, $b=${b}$, $${v}$`,
          steps: [
            `$${m}A-B$를 $x$에 대하여 정리하면 $(${m}a${sgn(-e)})x^2+(${b}-b)x${sgn(v)}$이다.`,
            [
              `이 값이 $x$에 관계없이 일정하려면 $x$가 든 항이 없어야 하므로 $${m}a${sgn(-e)}=0$에서 $a=${a}$이다.`,
              `$x^2$의 계수가 $0$이어야 한다는 식을 세웠다.`,
              `두 식 $${m}A$와 $B$의 $x^2$의 계수가 같다고 놓아도 된다.`,
              `$A$에 곱한 수를 $x^2$의 계수에 곱하지 않았다.`,
            ],
            [
              `또 $${b}-b=0$에서 $b=${b}$이다.`,
              `$x$의 계수가 $0$이어야 한다는 식을 세웠다.`,
              `$${m}A$와 $B$의 $x$의 계수를 견주어도 된다.`,
              `$x^2$항만 없애고 $x$항을 그대로 두었다.`,
            ],
            [
              `이때 남는 값은 상수항뿐이고 $${m}\\times ${wrap(d)}-${wrap(f)}=${v}$이다.`,
              `상수항만 남는다고 하였다.`,
              `$x=0$을 대입하여 일정한 값을 구해도 된다.`,
              `상수항을 뺄 때 부호를 바꾸지 않았다.`,
            ],
            `$x$가 든 두 항의 계수가 모두 $0$이므로 $x$에 어떤 수를 대입해도 값은 $${v}$으로 같다.`,
          ],
        };
      },
      check([c, d, e, f, m]) {
        const s = minus(product(E(m), E(`ax^2${c}x${d}`)), E(`${e}x^2+bx${f}`));
        const [a, b] = solve([coef(s, "x", 2), coef(s, "x", 1)], ["a", "b"]);
        const v = val(coef(s, "x", 0));
        return res(`$a=${a}$, $b=${b}$, $${v}$`, rat(a), rat(b), rat(v));
      },
    }),
    spec({
      key: "choose-pair-lower-degree",
      format: "서술형",
      difficulty: "응용",
      title: "합의 차수가 낮아지는 두 식 고르기",
      ability: "reasoning",
      plan: "세 쌍의 합을 모두 구하여 차수를 견준다.",
      why: "한 쌍만 찾고 끝내지 않고 가능한 모든 쌍을 조사해야 한다.",
      concepts: [2, 4],
      pre: [SUM],
      prompt:
        "세 다항식 $A=@$, $B=@$, $C=@$ 가운데 서로 다른 두 식을 골라 더한 결과가 일차식이 되는 경우를 모두 찾고, 그 합을 각각 구하시오. 다른 경우가 없는 이유도 설명하시오.",
      args: [
        ["2x^2-3x+1", "-2x^2+5x+4", "2x^2+x-6"],
        ["x^2+4x-3", "3x^2-x+2", "-3x^2+2x+5"],
        ["-x^2+6x", "x^2-6x+7", "x^2+2x-1"],
        ["4x^2+x+3", "-x^2+2x-5", "x^2-7x+2"],
        ["5x^2-2x-1", "-5x^2+2x+8", "-5x^2+4x"],
      ],
      make(a, b, c) {
        const names = ["A", "B", "C"];
        const fs = [a, b, c].map(p);
        const pairs = [
          [0, 1],
          [1, 2],
          [0, 2],
        ].map(([i, j]) => ({
          name: `${names[i]}+${names[j]}`,
          s: fs[i].plus(fs[j]),
        }));
        const good = pairs.filter((q) => q.s.deg() === 1);
        const lost = pairs.some((q) => q.s.deg() === 0);
        const say = (q: (typeof pairs)[number]) => `$${q.name}=${q.s.tex}$`;
        const mean = (q: (typeof pairs)[number]) =>
          `$${q.name}=${q.s.tex}$${q.s.deg() === 2 ? "은 이차식" : q.s.deg() === 1 ? "은 일차식" : "은 상수"}이다.`;
        const alt =
          "세 식의 $x^2$의 계수의 합이 $0$이 되는 쌍을 먼저 고르고 $x$의 계수를 확인해도 된다.";
        return {
          branch: lost
            ? "상수가 되는 쌍이 있음"
            : good.length > 1
              ? "두 쌍"
              : "한 쌍",
          slots: [a, b, c],
          answer: good.map(say).join(", "),
          steps: [
            `서로 다른 두 식을 고르는 방법은 $A$와 $B$, $B$와 $C$, $A$와 $C$의 세 가지뿐이다.`,
            [
              mean(pairs[0]),
              `$A$와 $B$의 동류항을 바르게 모았다.`,
              alt,
              `동류항의 부호를 잘못 읽었다.`,
            ],
            [
              mean(pairs[1]),
              `$B$와 $C$의 동류항을 바르게 모았다.`,
              alt,
              `한 쌍을 찾은 뒤 나머지를 조사하지 않았다.`,
            ],
            [
              mean(pairs[2]),
              `$A$와 $C$의 동류항을 바르게 모았다.`,
              alt,
              `$x^2$항만 보고 $x$항이 남는지 확인하지 않았다.`,
            ],
            `세 경우를 모두 조사하였으므로 합이 일차식인 경우는 ${good.map(say).join(", ")}뿐이다.`,
          ],
        };
      },
      check([a, b, c]) {
        const list = [
          ["A+B", plus(E(a), E(b))],
          ["B+C", plus(E(b), E(c))],
          ["A+C", plus(E(a), E(c))],
        ] as const;
        const show = (s: ReturnType<typeof E>) => {
          const c1 = val(coef(s, "x", 1));
          const c0 = val(coef(s, "x", 0));
          return `${c1}x+(${c0})`.replace(/\+\((-?\d+)\)/, (_, v: string) =>
            v === "0" ? "" : v.startsWith("-") ? v : `+${v}`,
          );
        };
        return res(
          list
            .filter(([, s]) => degree(s) === 1)
            .map(([k, s]) => `$${k}=${show(s)}$`)
            .join(", "),
          ...list.map(([, s]) => s),
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "coefficient-total",
      format: "객관식",
      difficulty: "심화하",
      title: "두 값으로 상수항을 뺀 계수의 합 구하기",
      ability: "reasoning",
      plan: "문자에 1과 0을 대입한 값을 각각 계수의 합과 상수항으로 읽는다.",
      why: "두 다항식을 정할 수 없어도 1과 0을 대입한 두 식만으로 답이 정해짐을 알아채고 거꾸로 풀어야 한다.",
      concepts: [2, 4],
      pre: [VALUE, PUT],
      prompt:
        "두 다항식 $A$, $B$에 대하여 $@A+@B=@$이다. $A$의 상수항은 $@$이고, $A$의 상수항을 포함한 모든 계수의 합은 $@$이다. $B$에서 상수항을 뺀 나머지 모든 계수의 합은?",
      args: [
        [2, 3, "7x^2-4x+8", 1, 1],
        [3, 2, "x^3+5x^2-2x+1", 1, -1],
        [4, 5, "2x^3-x^2+9x+3", 2, 2],
        [5, 2, "x^2-6x-1", 1, -2],
        [2, 7, "3x^3+8x-5", 1, -4],
      ],
      make(k, l, t, c, s) {
        const [t1, t0] = [p(t).put("x", 1).n, p(t).put("x", 0).n];
        const [b1, b0] = [(t1 - k * s) / l, (t0 - k * c) / l];
        if (!Number.isInteger(b1) || !Number.isInteger(b0))
          throw Error(`나누어떨어지지 않음 ${t}`);
        const r = b1 - b0;
        return {
          branch: s > 0 ? "계수의 합이 양수" : "계수의 합이 음수",
          slots: [k, l, t, c, s],
          answer: `$${r}$`,
          steps: [
            `다항식에 $x=1$을 대입한 값은 상수항을 포함한 모든 계수의 합이고, $x=0$을 대입한 값은 상수항이다. $B$의 계수의 합을 $s$, 상수항을 $c$라 한다.`,
            `$x=1$을 대입하면 $${k}\\times ${wrap(s)}+${l}s=${t1}$이므로 $s=${b1}$이다. $x=0$을 대입하면 $${k}\\times ${wrap(c)}+${l}c=${t0}$이므로 $c=${b0}$이다.`,
            `상수항을 뺀 나머지 계수의 합은 $s-c=${r}$이다.`,
          ],
          wrong: [
            [b1, "상수항을 빼지 않았다."],
            [b0, "상수항만 구했다."],
            [b1 + b0, "상수항을 빼지 않고 더했다."],
            [r * l, `$B$에 곱한 ${l}로 나누지 않았다.`],
            [-r, "빼는 차례를 바꾸었다."],
            ...near(r, ["대입한 값을 잘못 계산했다."]),
          ],
        };
      },
      check([k, l, t, c, s]) {
        const at = (v: number, a: string) =>
          solve(
            [
              minus(
                plus(product(E(k), E(a)), product(E(l), E("s"))),
                put(E(t), "x", v),
              ),
            ],
            ["s"],
          )[0];
        const [b1, b0] = [at(1, s), at(0, c)];
        const r = minus(rat(b1), rat(b0));
        return res(r, eq("s", b1), eq("c", b0), eq("s-c", r));
      },
    }),
    spec({
      key: "degree-of-combination",
      format: "객관식",
      difficulty: "심화하",
      title: "배수의 합의 차수 판단",
      ability: "understanding",
      plan: "합의 차수가 낮아진 까닭을 최고차항의 계수의 관계로 옮긴다.",
      why: "구체적인 식 없이 최고차항의 계수의 관계만으로 다른 합의 차수를 판단해야 한다.",
      idle: {
        slots: [2, 5, 8],
        why: "옳지 않은 진술의 차수를 다른 틀린 수로 바꾸어도 그 진술은 여전히 옳지 않다.",
      },
      concepts: [2, 4],
      pre: [SUM, "m1-02-04-c6"],
      prompt:
        "두 다항식 $A$, $B$의 차수는 모두 $@$이고, $A+B$의 차수는 $@$이다. <보기>에서 항상 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $A-B$의 차수는 $@$이다.\nㄴ. $@A+@B$의 차수는 $@$이다.\nㄷ. $@A+@B$의 차수는 $@$이다.",
      args: [
        [3, 1, 3, 2, 2, 1, 1, 2, 1],
        [4, 2, 2, 3, 1, 4, 5, 5, 2],
        [3, 2, 3, 1, 3, 2, 4, 4, 3],
        [5, 3, 5, 2, 5, 5, 3, 3, 3],
        [4, 1, 1, 2, 2, 4, 1, 3, 4],
      ],
      make(m, r, a, k, l, b, u, v, c) {
        const deg = (i: number, j: number) => (i === j ? r : m);
        const ok = [a === m, b === deg(k, l), c === deg(u, v)];
        const pick = ["ㄱ", "ㄴ", "ㄷ"].filter((_, i) => ok[i]);
        const say = (i: number, j: number) =>
          i === j
            ? `$${i}A+${j}B=${i}(A+B)$이므로 차수는 $${r}$`
            : `$${i === 1 ? "" : i}A+${j === 1 ? "" : j}B$의 최고차항의 계수는 $${j - i === 1 ? "" : j - i === -1 ? "-" : j - i}b$로 $0$이 아니므로 차수는 $${m}$`;
        return {
          branch: `옳은 것 ${"영일이삼"[pick.length]} 개`,
          slots: [m, r, a, k, l, b, u, v, c],
          answer: pick.join(", "),
          steps: [
            `$A+B$의 차수가 $${m}$보다 낮으므로 $A$, $B$의 최고차항의 계수를 $a$, $b$라 하면 $a+b=0$, 곧 $a=-b$이다.`,
            `$A-B$의 최고차항의 계수는 $a-b=-2b$로 $0$이 아니므로 차수는 $${m}$이다. ${say(k, l)}이다. ${say(u, v)}이다.`,
            `따라서 옳은 것은 ${pick.join(", ")}이다.`,
          ],
          wrong: [
            ["ㄱ", "$A-B$만 확인하고 다른 배수의 합을 판단하지 않았다."],
            ["ㄴ", "ㄴ의 최고차항이 없어지는지만 보았다."],
            ["ㄷ", "ㄷ에서 묶을 수 있는지만 보았다."],
            ["ㄱ, ㄴ", "ㄷ의 차수를 잘못 판단했다."],
            ["ㄱ, ㄷ", "ㄴ의 차수를 잘못 판단했다."],
            ["ㄴ, ㄷ", "$A-B$의 최고차항도 없어진다고 보았다."],
            ["ㄱ, ㄴ, ㄷ", "배수가 다른 합의 차수를 구별하지 않았다."],
          ].filter(([w]) => w !== pick.join(", ")) as unknown as Wrong[],
        };
      },
      check(s) {
        const [m, r, a, k, l, b, u, v, c] = s.map((t) =>
          Number(t === "" ? 1 : t),
        );
        // 조건에 맞는 실제 식 셋으로 차수를 구해 본다.
        const real = (i: number, j: number) => {
          const ds = [2, -3, 5].map((h) => {
            const B = total(scale(power(x, m), h), scale(power(x, r), 7), n(1));
            const A = minus(scale(power(x, r), h * h), B);
            return degree(plus(scale(A, i), scale(B, j)));
          });
          return only([...new Set(ds)]);
        };
        const ok = [real(1, -1) === a, real(k, l) === b, real(u, v) === c];
        return res(
          ["ㄱ", "ㄴ", "ㄷ"].filter((_, i) => ok[i]).join(", "),
          m,
          real(1, 1),
          E(`${k}A+${l}B`),
          E(`${u}A+${v}B`),
        );
      },
    }),
    spec({
      key: "digits-as-coefficients",
      format: "단답형",
      difficulty: "심화하",
      title: "한 값으로 계수를 모두 정하기",
      ability: "problem_solving",
      plan: "계수의 범위 때문에 거듭제곱으로 나눈 몫이 하나로 정해짐을 쓴다.",
      why: "식의 값 하나만 주어졌으나 계수의 범위 조건이 답을 하나로 정한다는 점을 찾아야 한다.",
      concepts: [1, 4],
      pre: [VALUE, "m2-01-05-c1"],
      prompt:
        "계수와 상수항이 모두 $0$ 이상 $@$ 이하의 정수인 다항식 $A$가 있다. $x=@$일 때 $A$의 값이 $@$이다. 다항식 $A$를 구하시오.",
      args: [
        [4, 5, [2, 0, 3, 4]],
        [9, 10, [3, 0, 7, 2]],
        [5, 6, [1, 4, 0, 5]],
        [6, 7, [5, 3, 1]],
        [7, 8, [1, 0, 6, 3]],
      ],
      make(top, base, digits) {
        const f = P.coef(digits);
        const v = f.put("x", base).n;
        const lines: string[] = [];
        let rest = v;
        digits.forEach((d, i) => {
          const e = digits.length - 1 - i;
          const unit = base ** e;
          if (e) lines.push(`$${rest}=${d}\\times ${unit}+${rest - d * unit}$`);
          rest -= d * unit;
        });
        return {
          branch: digits.includes(0) ? "없는 항이 있음" : "모든 항이 있음",
          slots: [top, base, v],
          answer: `$${f.tex}$`,
          steps: [
            `계수가 모두 $${top}$ 이하이므로 낮은 차수의 항들의 값을 모두 더해도 바로 위 차수의 $${base}$의 거듭제곱보다 작다. 따라서 큰 거듭제곱부터 나눈 몫이 차례로 계수가 된다.`,
            `${lines.join(", ")}이므로 높은 차수부터 계수는 ${digits.map((d) => `$${d}$`).join(", ")}이다.`,
            `따라서 $A=${f.tex}$이다.`,
          ],
        };
      },
      check([top, base, v]) {
        const [t, b, w] = [Number(top), Number(base), Number(v)];
        need(t < b);
        // 낮은 차수부터 나머지를 뽑는다.
        let [rest, s, e] = [w, n(0), 0];
        while (rest) {
          need(rest % b <= t);
          s = plus(s, scale(power(x, e++), rest % b));
          rest = Math.floor(rest / b);
        }
        need(same(put(s, "x", b), n(w)));
        return res(s, s, w);
      },
    }),
    spec({
      key: "combination-coefficients",
      format: "단답형",
      difficulty: "심화하",
      title: "두 식의 배수의 합으로 나타내기",
      ability: "problem_solving",
      plan: "계수를 견준 세 식 가운데 둘로 풀고 남은 하나로 확인한다.",
      why: "미지수는 둘인데 식이 셋이므로 남은 식까지 맞는지 확인해야 한다.",
      concepts: [2, 4],
      pre: [PUT, "m2-01-07-c5"],
      prompt:
        "세 다항식 $A=@$, $B=@$, $C=@$에 대하여 $mA+nB=C$를 만족하는 상수 $m$, $n$이 있다. 이때 $@A+(m-n)B$를 $x$에 대한 식으로 나타내시오.",
      args: [
        ["x^2+2x-1", "2x^2-x+3", 3, -1, 2],
        ["3x^2-x+2", "x^2+x-4", 2, 5, 1],
        ["x^2-3x+4", "-2x^2+x+1", -1, 2, 5],
        ["2x^2+5x-3", "x^2+3x+1", 4, -3, 1],
        ["-x^2+x+6", "3x^2+2x-1", 1, 4, 3],
      ],
      make(a, b, m, k, q) {
        const c = p(a).times(m).plus(p(b).times(k));
        const r = p(a)
          .times(q)
          .plus(p(b).times(m - k));
        const eq = (e: number) => {
          const [u, v] = [p(a).at("x", e), p(b).at("x", e)];
          return `$${u.times(P.v("m")).plus(v.times(P.v("n"))).tex}=${c.at("x", e).tex}$`;
        };
        return {
          branch: m * k < 0 ? "한 배수가 음수" : "두 배수가 양수",
          slots: [a, b, c.tex, q],
          answer: `$${r.tex}$`,
          steps: [
            `$x^2$의 계수와 $x$의 계수를 견주면 ${eq(2)}, ${eq(1)}이고, 이를 풀면 $m=${m}$, $n=${k}$이다.`,
            `상수항에서도 ${eq(0)}이 성립하므로 구한 값은 조건에 맞는다.`,
            `$m-n=${m - k}$이므로 $${q}A+(m-n)B=${r.tex}$이다.`,
          ],
        };
      },
      check([a, b, c, q]) {
        const s = minus(
          plus(product(E("m"), E(a)), product(E("n"), E(b))),
          E(c),
        );
        const [m, k] = solve(
          [0, 1, 2].map((e) => coef(s, "x", e)),
          ["m", "n"],
        );
        const r = plus(
          product(E(q), E(a)),
          product(minus(rat(m), rat(k)), E(b)),
        );
        return res(r, rat(m), rat(k));
      },
    }),
    spec({
      key: "degree-by-parameter",
      format: "서술형",
      difficulty: "심화하",
      title: "상수의 값에 따른 합의 차수",
      ability: "reasoning",
      plan: "높은 차수의 계수부터 0이 되는 값을 찾아 경우를 나눈다.",
      why: "최고차항의 계수가 0이 되는 값마다 그 아래 계수까지 다시 확인해야 한다.",
      concepts: [2, 4],
      pre: [SUM, "m3-03-01-c4"],
      prompt:
        "두 다항식 $A=k^2x^3+kx^2+@x-1$, $B=@x^3@x^2+@x+4$에 대하여 $A+B$의 차수를 상수 $k$의 값에 따라 구하고, 모든 경우를 살폈음을 설명하시오.",
      args: [
        [2, 3, 3, 1],
        [1, 2, -2, 5],
        [4, 5, 5, 3],
        [3, 4, -4, 2],
        [5, 1, 1, 3],
      ],
      make(c, m, s, d) {
        const same = s; // k=s 에서 x^2의 계수도 0
        const other = -s;
        const one = c + d;
        const lead = `k^2-${m * m}`;
        const second = `k${sgn(-s)}`;
        return {
          branch: s > 0 ? "양수에서 두 항이 없어짐" : "음수에서 두 항이 없어짐",
          slots: [c, -m * m, sgn(-s).replace(/1$/, ""), d],
          answer: `$k=${same}$이면 $1$, $k=${other}$이면 $2$, 그 밖에는 $3$`,
          steps: [
            `두 식을 더하여 정리하면 $A+B=(${lead})x^3+(${second})x^2+${one}x+3$이다.`,
            [
              `$x^3$의 계수가 $0$인 경우는 $${lead}=(k+${m})(k-${m})=0$에서 $k=${m}$ 또는 $k=-${m}$이다. 그 밖의 $k$에서는 차수가 $3$이다.`,
              `$x^3$의 계수가 $0$이 되는 $k$의 값을 하나 이상 구하였다.`,
              `$k^2=${m * m}$에서 두 값을 바로 구해도 된다.`,
              `$k$의 양수인 값만 구하였다.`,
            ],
            [
              `$k=${other}$이면 $x^2$의 계수는 $${other}${sgn(-s)}=${other - s}$이다. $0$이 아니므로 차수는 $2$이다.`,
              `구한 $k$의 값을 $x^2$의 계수에 대입하였다.`,
              `$k=${other}$을 두 식에 먼저 대입하여 더해도 된다.`,
              `$x^3$항만 없어지면 언제나 이차식이라고 보고 확인하지 않았다.`,
            ],
            [
              `$k=${same}$이면 $x^2$의 계수도 $${same}${sgn(-s)}=0$이고 $x$의 계수는 $${one}$이다. $0$이 아니므로 차수는 $1$이다.`,
              `$x^2$의 계수도 $0$이 됨을 밝혔다.`,
              `$k=${same}$을 대입한 두 식을 더해 $${one}x+3$을 얻어도 된다.`,
              `$x^2$항이 없어진 뒤에도 차수를 $2$라 하였다.`,
            ],
            `$x^3$의 계수가 $0$이 아닌 경우와 $0$이 되는 두 값을 모두 살폈으므로 빠진 $k$는 없다.`,
          ],
        };
      },
      check([c, e, f, d]) {
        const s = plus(E(`k^2x^3+kx^2+${c}x-1`), E(`${e}x^3${f}x^2+${d}x+4`));
        const at = (k: number) => put(s, "k", k);
        const zeros = range(-30, 30).filter((k) => degree(at(k)) < 3);
        need(zeros.length === 2 && coefOf(s, "k^2x^3").eq(val(n(1))));
        const one = only(zeros.filter((k) => degree(at(k)) === 1));
        const two = only(zeros.filter((k) => degree(at(k)) === 2));
        return res(
          `$k=${one}$이면 $1$, $k=${two}$이면 $2$, 그 밖에는 $3$`,
          [one, two],
          [coef(at(two), "x", 2)],
          [coef(at(one), "x", 1)],
        );
      },
    }),
    spec({
      key: "bracket-order",
      format: "서술형",
      difficulty: "심화하",
      title: "괄호의 자리가 다른 두 결과로 세 식 찾기",
      ability: "reasoning",
      plan: "괄호를 푼 세 식을 더하고 빼어 한 식씩 남긴다.",
      why: "괄호의 자리에 따라 부호가 달라짐을 식으로 나타내고 없앨 다항식을 골라야 한다.",
      concepts: [2, 3],
      pre: ["m2-01-07-c5", "m2-01-07-c6"],
      prompt:
        "세 다항식 $A$, $B$, $C$에 대하여 $(A-B)-C=@$, $A-(B-C)=@$, $A+B+C=@$이다. 세 다항식 $A$, $B$, $C$를 각각 구하고, 그 과정을 서술하시오.",
      args: [
        ["3x^2+x-1", "x^2-2x+2", "x^2+4x"],
        ["2x^2-5x+3", "x^2+x-4", "-x^2+3x+1"],
        ["x^2+6x-2", "-2x^2+x+5", "3x+4"],
        ["4x^2-x+6", "x^2+3x-1", "2x^2-3"],
        ["-x^2+2x+7", "3x^2-4x", "x^2+x-2"],
      ],
      make(a, b, c) {
        const [A, B, C] = [a, b, c].map(p);
        const [u, v, w] = [
          A.minus(B).minus(C),
          A.minus(B).plus(C),
          A.plus(B).plus(C),
        ];
        return {
          branch: C.deg() < 2 ? "한 식이 일차식" : "모두 이차식",
          slots: [u.tex, v.tex, w.tex],
          answer: `$A=${a}$, $B=${b}$, $C=${c}$`,
          steps: [
            `괄호를 풀면 세 식의 좌변은 차례로 $A-B-C$, $A-B+C$, $A+B+C$이다.`,
            [
              `둘째 식에서 첫째 식을 빼면 $2C=${C.times(2).tex}$이므로 $C=${c}$이다.`,
              `두 식을 빼어 $C$만 남기는 식을 세웠다.`,
              `첫째 식에서 $A-B$를 $C$로 나타내어 둘째 식에 대입해도 된다.`,
              `$A-(B-C)$를 $A-B-C$로 풀었다.`,
            ],
            [
              `첫째 식과 셋째 식을 더하면 $2A=${A.times(2).tex}$이므로 $A=${a}$이다.`,
              `두 식을 더하여 $A$만 남기는 식을 세웠다.`,
              `구한 $C$를 셋째 식에 대입한 뒤 둘째 식과 더해도 된다.`,
              `두 식을 더하고 $2$로 나누지 않았다.`,
            ],
            [
              `셋째 식에서 $A$와 $C$를 빼면 $B=${b}$이다.`,
              `$A$와 $C$를 셋째 식에 대입하였다.`,
              `둘째 식에서 $B=A+C-(${v.tex})$로 구해도 된다.`,
              `한 식만 빼고 $B+C$를 $B$로 보았다.`,
            ],
            `구한 세 식을 첫째 식에 대입하면 $A-B-C=${u.tex}$이므로 조건에 맞는다.`,
          ],
        };
      },
      check([u, v, w]) {
        const h = n(1, 2);
        const c = product(minus(E(v), E(u)), h);
        const a = product(plus(E(u), E(w)), h);
        const b = product(minus(E(w), E(v)), h);
        need(same(minus(minus(a, b), c), E(u)));
        const t = (s: typeof a) =>
          [2, 1, 0]
            .map((e) => `(${val(coef(s, "x", e))})x^${e}`)
            .join("+")
            .replace("x^0", "")
            .replace("x^1", "x");
        return res(`$A=${t(a)}$, $B=${t(b)}$, $C=${t(c)}$`, c, a, b);
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "degrees-differ",
      format: "객관식",
      difficulty: "심화중",
      title: "두 합의 차수가 서로 다르게 되는 상수",
      ability: "reasoning",
      plan: "두 합의 최고차항이 없어지는 값을 각각 구하고 겹치는 값에서는 차수를 다시 견준다.",
      why: "제곱이 든 계수의 해가 있는지 가르고, 두 식의 최고차항이 함께 없어지는 값은 답에서 빼야 한다.",
      concepts: [2, 4],
      pre: [SUM, PUT, "m3-03-01-c5"],
      prompt:
        "두 다항식 $A=@$, $B=@$에 대하여 $A+kB$와 $A+k^2B$의 차수가 서로 다르도록 하는 모든 실수 $k$의 값의 곱은?",
      args: [
        ["4x^2+3x+1", "-x^2+2x+5"],
        ["2x^2+x-3", "-2x^2+5x+1"],
        ["3x^2-x+2", "x^2+4x-1"],
        ["-9x^2+2x+4", "x^2+x-6"],
        ["-3x^2+4x+1", "3x^2+x+2"],
      ],
      make(a, b) {
        const at = (f: string, e: number) => p(f).at("x", e).n;
        const u = -at(a, 2) / at(b, 2); // A+kB 의 최고차항이 없어지는 k
        const r = Math.sqrt(u);
        if (u > 0 && !Number.isInteger(r)) throw Error("제곱수가 아님");
        // 최고차항이 없어질 때 B에 곱하는 수는 어느 식에서나 u이다.
        const low = p(a).plus(p(b).times(u)).tex;
        const list = u < 0 ? [u] : u === 1 ? [-1] : [u, r, -r];
        const v = list.reduce((s, k) => s * k, 1);
        const c = (k: string) =>
          `$${at(a, 2)}${sgn(at(b, 2)).replace(/1$/, "")}${k}$`;
        return {
          branch:
            u < 0
              ? "제곱의 식에 해가 없음"
              : u === 1
                ? "두 식이 함께 낮아지는 값이 있음"
                : "낮아지는 값이 모두 다름",
          slots: [a, b],
          answer: `$${v}$`,
          steps: [
            `$A+kB$의 $x^2$의 계수는 ${c("k")}이므로 $k=${u}$일 때에만 $0$이다. $A+k^2B$의 $x^2$의 계수는 ${c("k^2")}이고, ` +
              (u < 0
                ? `$k^2=${u}$인 실수 $k$는 없으므로 이 식의 차수는 언제나 $2$이다.`
                : `$k^2=${u}$에서 $k=${r}$ 또는 $k=${-r}$일 때 $0$이다.`),
            u < 0
              ? `$k=${u}$일 때 $A+kB$는 $${low}$이므로 차수는 $1$이다. 두 차수가 다른 $k$는 $${u}$뿐이므로 구하는 곱은 $${v}$이다.`
              : u === 1
                ? `$k=1$이면 $A+kB$와 $A+k^2B$가 같은 식이므로 차수도 같다. $k=-1$이면 $A+k^2B$는 $${low}$이어서 차수가 $1$이고 $A+kB$의 차수는 $2$이다. 두 차수가 다른 $k$는 $-1$뿐이므로 구하는 곱은 $${v}$이다.`
                : `최고차항이 없어질 때의 식은 모두 $${low}$이므로 차수는 $1$이다. $${u}$, $${r}$, $${-r}$은 서로 다르므로 이 값마다 한 식의 차수는 $1$, 다른 식의 차수는 $2$이다. 따라서 구하는 곱은 $${u}\\times ${r}\\times (${-r})=${v}$이다.`,
          ],
          wrong: [
            ...(u > 1
              ? ([
                  [u, "$A+k^2B$의 차수가 낮아지는 값을 찾지 않았다."],
                  [u * r, "$k^2$의 식에서 음수인 해를 빠뜨렸다."],
                  [-u, "$A+kB$의 차수가 낮아지는 값을 빠뜨렸다."],
                ] as Wrong[])
              : u === 1
                ? ([
                    [1, "차수가 함께 낮아지는 값을 답으로 골랐다."],
                    [0, "$k=0$일 때 두 차수가 다르다고 보았다."],
                    [2, "조건에 맞는 값의 개수와 섞어 계산했다."],
                  ] as Wrong[])
                : ([
                    [-u, "$k$의 부호를 반대로 구했다."],
                    [u * u, "$k^2$의 식에도 해가 있다고 보고 곱했다."],
                    [-u * u, "없는 해를 음수로 하여 곱했다."],
                  ] as Wrong[])),
            [-v, "곱의 부호를 잘못 정했다."],
            ...near(v, ["최고차항이 없어지는 값을 잘못 구했다."]),
          ],
        };
      },
      check([a, b]) {
        const deg = (k: number) => degree(plus(E(a), scale(E(b), k)));
        // 최고차항의 계수는 정수이고 u=-a2/b2 가 정수이므로 후보는 정수뿐이다.
        const u = val(coef(E(a), "x", 2));
        need(Number(u.n) % int(coef(E(b), "x", 2)) === 0);
        const list = range(-60, 60).filter((k) => deg(k) !== deg(k * k));
        return res(
          list.reduce((s, k) => s * k, 1),
          ...list,
          ...list.map((k) =>
            plus(E(a), scale(E(b), deg(k) < deg(k * k) ? k : k * k)),
          ),
        );
      },
    }),
    spec({
      key: "natural-multipliers-extreme",
      format: "객관식",
      difficulty: "심화중",
      title: "자연수 배수의 합에서 계수의 최댓값",
      ability: "problem_solving",
      plan: "한 계수의 조건으로 자연수의 쌍을 모두 찾고 다른 계수를 견준다.",
      why: "자연수라는 조건으로 가능한 쌍이 유한해지고 그 안에서만 최댓값을 찾아야 한다.",
      concepts: [2, 4],
      pre: ["m1-02-04-c6", "m2-02-03-c1"],
      prompt:
        "두 다항식 $A=@$, $B=@$와 자연수 $m$, $n$에 대하여 $mA+nB$의 $x^2$의 계수가 $@$일 때, $mA+nB$의 $x$의 계수의 최댓값은?",
      args: [
        ["2x^2+x-1", "3x^2+4x+2", 17],
        ["3x^2-2x+5", "2x^2+3x-1", 19],
        ["x^2+4x", "2x^2-x+3", 12],
        ["5x^2+7x+1", "2x^2+x-4", 24],
        ["4x^2-x+2", "3x^2+2x+6", 29],
      ],
      make(a, b, t) {
        const c = (s: string, e: number) => p(s).at("x", e).n;
        const list: [number, number, number][] = [];
        for (let m = 1; m <= t; m++) {
          const k = (t - c(a, 2) * m) / c(b, 2);
          if (Number.isInteger(k) && k > 0)
            list.push([m, k, c(a, 1) * m + c(b, 1) * k]);
        }
        const values = list.map((l) => l[2]);
        const best = Math.max(...values);
        const real = c(b, 1) * (t / c(b, 2));
        return {
          branch:
            list[0][2] === best
              ? "첫째 배수가 가장 작을 때"
              : "첫째 배수가 가장 클 때",
          slots: [a, b, t],
          answer: `$${best}$`,
          steps: [
            `정리하면 $mA+nB=${byX(
              P.v("m")
                .times(p(a))
                .plus(P.v("n").times(p(b))),
            )}$이다. $x^2$의 계수에서 $${
              P.v("m")
                .times(c(a, 2))
                .plus(P.v("n").times(c(b, 2))).tex
            }=${t}$이다. 자연수 $m$, $n$의 순서쌍 $(m, n)$은 ${list.map(([m, k]) => `$(${m}, ${k})$`).join(", ")}뿐이다.`,
            `이때 $x$의 계수 $${
              P.v("m")
                .times(c(a, 1))
                .plus(P.v("n").times(c(b, 1))).tex
            }$의 값은 차례로 ${values.map((v) => `$${v}$`).join(", ")}이다. 따라서 최댓값은 $${best}$이다.`,
          ],
          wrong: [
            [Math.min(...values), "최솟값을 구했다."],
            ...values
              .filter((v) => v !== best)
              .map((v): Wrong => [v, "가능한 순서쌍을 끝까지 견주지 않았다."]),
            [Math.round(real), "한 배수가 $0$인 경우를 넣었다."],
            [best + c(b, 1), "$x^2$의 계수의 조건을 벗어난 쌍을 썼다."],
            [best - c(a, 1), "한 배수를 하나 적게 세었다."],
            ...near(best, ["$x$의 계수를 잘못 계산했다."]),
          ],
        };
      },
      check([a, b, t]) {
        const values: number[] = [];
        for (const m of range(1, 40))
          for (const k of range(1, 40)) {
            const s = plus(scale(E(a), m), scale(E(b), k));
            if (int(coef(s, "x", 2)) === Number(t))
              values.push(int(coef(s, "x", 1)));
          }
        const whole = plus(product(E("m"), E(a)), product(E("n"), E(b)));
        return res(Math.max(...values), eq("mA+nB", whole), ...values);
      },
    }),
    spec({
      key: "total-is-constant",
      format: "단답형",
      difficulty: "심화중",
      title: "전체의 합이 일정한 세 다항식",
      ability: "reasoning",
      plan: "세 합을 더하여 전체의 합을 만들고 문자가 든 항의 계수를 모두 0으로 둔다.",
      why: "세 다항식을 구할 수 없는 상태에서 전체의 합에만 조건을 걸고 두 상수를 함께 정해야 한다.",
      concepts: [2, 3, 4],
      pre: [SUM, PUT],
      prompt:
        "세 다항식 $A$, $B$, $C$에 대하여 $A+B=@$, $B+C=@$, $C+A=@$이다. $A+B+C$의 값이 $x$의 값에 관계없이 일정할 때, $x=@$에서 $B$의 값을 구하시오. (단, $a$, $b$는 상수이다.)",
      args: [
        [3, -2, 1, 4, 5, 1, 2],
        [2, 5, -4, 1, 3, 7, -1],
        [-1, 4, 6, 3, -2, 8, 1],
        [4, 1, -3, -5, 6, 3, -2],
        [-2, 3, 5, 2, -7, 0, 3],
      ],
      make(p2, p1, p0, q1, q0, r0, at) {
        // A+B = ax^2+p1x+p0, B+C = p2x^2+bx+q0, C+A = x^2+q1x+r0
        const [a, b] = [-(p2 + 1), -(p1 + q1)];
        const s = (p0 + q0 + r0) / 2;
        const ca = P.coef([1, q1, r0]);
        const B = P.num(frac2(p0 + q0 + r0)).minus(ca);
        const v = B.put("x", at);
        const half = P.num(frac2(p0 + q0 + r0)).tex;
        return {
          branch: Number.isInteger(s) ? "일정한 값이 정수" : "일정한 값이 분수",
          slots: [
            `ax^2${sgn(p1)}x${sgn(p0)}`.replace(/([+-])1x/, "$1x"),
            `${P.coef([p2, 0, 0]).tex}+bx${sgn(q0)}`,
            ca.tex,
            at,
          ],
          answer: `$${v.tex}$`,
          steps: [
            `세 식을 더하면 $2(A+B+C)=(a${sgn(p2 + 1)})x^2+(b${sgn(p1 + q1)})x${sgn(p0 + q0 + r0)}$이다. 이 값이 일정하므로 $a=${a}$, $b=${b}$이고 $A+B+C=${half}$이다.`,
            `$B$는 $A+B+C$에서 $C+A$를 뺀 식이므로 $B=${B.tex}$이다.`,
            `$x=${at}$을 대입하면 $B$의 값은 $${v.tex}$이다.`,
          ],
        };
      },
      check([ab, bc, ca, at]) {
        const t = product(total(E(ab), E(bc), E(ca)), n(1, 2));
        const [a, b] = solve([coef(t, "x", 2), coef(t, "x", 1)], ["a", "b"]);
        const s = coef(t, "x", 0);
        const v = minus(s, put(E(ca), "x", int(at)));
        return res(v, eq("a", a), eq("b", b), s, v);
      },
    }),
    spec({
      key: "reversed-coefficients",
      format: "단답형",
      difficulty: "심화중",
      title: "계수를 거꾸로 쓴 다항식",
      ability: "problem_solving",
      plan: "거꾸로 쓴 식과의 합에서 대칭인 계수의 합을 얻고 식의 값으로 나눈다.",
      why: "두 식의 합만으로는 양 끝 계수가 정해지지 않으므로 다른 조건과 이어야 한다.",
      concepts: [2, 4],
      pre: [VALUE, PUT],
      prompt:
        "다항식 $A=ax^2+bx+c$의 계수의 차례를 거꾸로 한 다항식을 $B=cx^2+bx+a$라 하자. $A+B=@$이고 $x=@$일 때 $A$의 값이 $@$이다. 다항식 $A-B$를 구하시오. (단, $a$, $b$, $c$는 상수이다.)",
      args: [
        [5, 3, 1, 2],
        [2, -4, 6, 3],
        [-1, 5, 4, -2],
        [7, 1, -2, -2],
        [3, -6, -5, 4],
      ],
      make(a, b, c, at) {
        const f = P.coef([a, b, c]);
        const s = a + c;
        const v = f.put("x", at).n;
        const m = at * at;
        return {
          branch: a > c ? "차의 최고차항이 양수" : "차의 최고차항이 음수",
          slots: [P.coef([s, 2 * b, s]).tex, at, v],
          answer: `$${P.coef([a - c, 0, c - a]).tex}$`,
          steps: [
            `$A+B=(a+c)x^2+2bx+(a+c)$이므로 $a+c=${s}$, $b=${b}$이다.`,
            `$x=${at}$일 때 $A$의 값은 $${m}a${sgn(at * b)}+c=${v}$이다. $c=${s}-a$를 대입하면 $${m - 1}a=${v - at * b - s}$이므로 $a=${a}$, $c=${c}$이다.`,
            `$A-B=(a-c)x^2+(c-a)$이므로 $A-B=${P.coef([a - c, 0, c - a]).tex}$이다.`,
          ],
        };
      },
      check([s, at, v]) {
        const A = E("ax^2+bx+c");
        const B = E("cx^2+bx+a");
        const d = minus(plus(A, B), E(s));
        const [a, b, c] = solve(
          [
            ...[0, 1, 2].map((e) => coef(d, "x", e)),
            minus(put(A, "x", int(at)), E(v)),
          ],
          ["a", "b", "c"],
        );
        const out = [a, b, c].reduce(
          (t, q, i) => put(t, "abc"[i], rat(q)),
          minus(A, B),
        );
        return res(out, rat(a), rat(b), rat(c));
      },
    }),
    spec({
      key: "only-one-multiplier",
      format: "서술형",
      difficulty: "심화중",
      title: "일차식이 되는 배수가 하나뿐인 이유",
      ability: "reasoning",
      plan: "최고차항의 계수의 관계를 구해 다른 합의 조건에 대입한다.",
      why: "두 다항식의 식이 주어지지 않으므로 최고차항의 계수를 문자로 두고 유일함을 증명해야 한다.",
      concepts: [2, 4],
      pre: ["m2-01-06-c2", PUT],
      prompt:
        "두 다항식 $A$, $B$는 모두 $x$에 대한 이차식이고 $@A+@B=@$이다. $kA+@B$의 차수가 $1$ 이하가 되도록 하는 상수 $k$의 값이 하나뿐임을 설명하고, 그때의 $kA+@B$를 구하시오.",
      args: [
        [1, 2, "4x+1", 6],
        [2, 3, "x-5", -6],
        [3, 1, "-2x+3", 4],
        [2, 5, "3x+4", 10],
        [4, 3, "x+2", -9],
      ],
      make(r, s, t, u) {
        const k = (r * u) / s;
        const times = u / s;
        const out = p(t).times(times);
        const c = (v: number, l: string) => `${v === 1 ? "" : v}${l}`;
        return {
          branch: times > 0 ? "양수를 곱함" : "음수를 곱함",
          slots: [c(r, "").replace(/^$/, "1"), s, t, u, u],
          answer: `$k=${k}$, $${out.tex}$`,
          steps: [
            `$A$, $B$의 $x^2$의 계수를 각각 $a$, $b$라 하면 $a$와 $b$는 모두 $0$이 아니다.`,
            [
              `$${r}A${sgn(s)}B$가 일차식이므로 $${r}a${sgn(s)}b=0$이고 $a=${P.v("b").times(-s).over(r).tex}$이다.`,
              `주어진 합의 $x^2$의 계수가 $0$이라는 식을 세웠다.`,
              `$b$를 $a$로 나타내어도 된다.`,
              `두 이차식의 합은 언제나 이차식이라고 하였다.`,
            ],
            [
              `$kA${sgn(u)}B$의 $x^2$의 계수는 $ka${sgn(u)}b=(${P.v("k").times(-s).over(r).plus(u).tex})b$이다. $b$가 $0$이 아니므로 이 값이 $0$인 $k$는 $k=${k}$뿐이다.`,
              `$kA${sgn(u)}B$의 $x^2$의 계수를 한 문자로 나타내었다.`,
              `두 식의 $x^2$의 계수의 비가 같아야 한다고 보아도 된다.`,
              `$b$가 $0$이 아니라는 조건을 쓰지 않아 하나뿐인 이유가 없다.`,
            ],
            [
              `$k=${k}$이면 $kA${sgn(u)}B$는 $${r}A${sgn(s)}B$에 $${times}$를 곱한 식이므로 $kA${sgn(u)}B=${out.tex}$이다.`,
              `주어진 식의 몇 배인지 찾았다.`,
              `$A$를 $B$로 나타내어 대입해도 된다.`,
              `우변에는 같은 수를 곱하지 않았다.`,
            ],
            `이 식의 차수는 $1$이므로 조건에 맞고, 다른 $k$에서는 $x^2$항이 남으므로 조건에 맞지 않는다.`,
          ],
        };
      },
      check([r, s, t, u, u2]) {
        need(u === u2);
        // B를 두 가지로 잡아 A를 정하고 k를 구한다.
        const got = ["x^2", "3x^2-2x+7"].map((b) => {
          const A = product(minus(E(t), product(E(s), E(b))), rat(val(E(r))));
          const a = product(A, n(1, int(product(E(r), E(r)))));
          const w = plus(product(E("k"), a), product(E(u), E(b)));
          const [k] = solve([coef(w, "x", 2)], ["k"]);
          return { k, w: put(w, "k", rat(k)) };
        });
        need(got[0].k.eq(got[1].k) && same(got[0].w, got[1].w));
        const { k, w } = got[0];
        const b = product(E(`-${s}b`), n(1, Number(r)));
        return res(
          `$k=${k}$, $${val(coef(w, "x", 1))}x+(${val(coef(w, "x", 0))})$`,
          b,
          rat(k),
          w,
        );
      },
    }),
    spec({
      key: "one-subtracted-results",
      format: "서술형",
      difficulty: "심화중",
      title: "한 식만 뺀 세 결과에서 처음 식 찾기",
      ability: "reasoning",
      plan: "세 결과의 합이 처음 세 식의 합임을 밝히고 하나씩 되찾는다.",
      why: "세 결과를 모두 더하면 부호가 정리됨을 발견하고 되찾은 식이 하나뿐임을 설명해야 한다.",
      concepts: [2, 3],
      pre: ["m2-01-07-c5", "m2-01-07-c6"],
      prompt:
        "세 다항식 가운데 두 식의 합에서 남은 한 식을 뺀 결과를 모두 구하였더니 $@$, $@$, $@$이었다. 처음 세 다항식을 모두 구하고, 다른 답이 없는 이유를 설명하시오.",
      args: [
        ["x^2+2x-1", "2x^2-x+3", "-x^2+4x+2"],
        ["3x^2+x", "x^2-2x+5", "x^2+3x-4"],
        ["x^3-x+2", "x^2+4x-3", "2x^2+x+1"],
        ["-2x^2+x+6", "x^2+x-1", "4x^2-3x+2"],
        ["x^3+2x^2-5", "-x^3+x+4", "x^2-3x+2"],
      ],
      make(a, b, c) {
        const f = [a, b, c].map(p);
        const T = f[0].plus(f[1]).plus(f[2]);
        const out = f.map((g) => T.minus(g.times(2)));
        return {
          branch: T.deg() === 3 ? "합이 삼차식" : "합이 이차식",
          slots: out.map((g) => g.tex),
          answer: `$${a}$, $${b}$, $${c}$`,
          steps: [
            `처음 세 다항식을 $A$, $B$, $C$라 하고 주어진 결과를 차례로 $B+C-A$, $C+A-B$, $A+B-C$라 해도 일반성을 잃지 않는다.`,
            [
              `세 결과를 모두 더하면 각 다항식이 두 번 더해지고 한 번 빼지므로 $A+B+C=${T.tex}$이다.`,
              `세 결과를 더하는 식을 세웠다.`,
              `두 결과씩 더하면 한 다항식의 $2$배가 됨을 이용해도 된다.`,
              `세 결과의 합을 $2(A+B+C)$라 하였다.`,
            ],
            [
              `전체의 합에서 첫째 결과를 빼면 $2A=${f[0].times(2).tex}$이므로 $A=${a}$이다.`,
              `전체의 합과 한 결과의 차가 한 식의 $2$배임을 밝혔다.`,
              `둘째 결과와 셋째 결과를 더해 $2A$를 구해도 된다.`,
              `전체의 합에서 뺀 식을 $2$로 나누지 않았다.`,
            ],
            [
              `같은 방법으로 $2B=${f[1].times(2).tex}$, $2C=${f[2].times(2).tex}$이므로 $B=${b}$, $C=${c}$이다.`,
              `나머지 두 식 가운데 하나를 바르게 구하였다.`,
              `구한 $A$를 다른 결과에 대입해도 된다.`,
              `세 결과에서 뺀 식의 자리를 섞어 썼다.`,
            ],
            `전체의 합이 세 결과로 하나로 정해지고 각 식도 그 합에서 하나로 정해지므로 다른 답은 없다. 결과를 놓는 차례를 바꾸어도 세 다항식의 이름만 바뀐다.`,
          ],
        };
      },
      check(s) {
        const r = s.map(E);
        const f = [
          [1, 2],
          [0, 2],
          [0, 1],
        ].map(([i, j]) => product(plus(r[i], r[j]), n(1, 2)));
        const t = (g: (typeof f)[number]) =>
          range(0, 3)
            .map((e) => `(${val(coef(g, "x", e))})x^${e}`)
            .join("+")
            .replace("x^0", "")
            .replace("x^1", "x");
        return res(f.map((g) => `$${t(g)}$`).join(", "), total(...r), f[0], [
          f[1],
          f[2],
        ]);
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "two-values-fix-polynomial",
      format: "객관식",
      difficulty: "심화상",
      title: "계수의 합과 한 값으로 정해지는 다항식",
      ability: "reasoning",
      plan: "계수의 합이 모든 계수의 범위를 막는다는 점으로 식을 하나로 정한다.",
      why: "계수의 합이라는 조건을 계수의 위 한계로 다시 해석하고 거듭제곱으로 나눈 나머지와 이어야 한다.",
      concepts: [1, 4],
      pre: [VALUE, "m2-01-05-c1"],
      prompt:
        "계수와 상수항이 모두 음이 아닌 정수인 다항식 $A$가 있다. $x=1$일 때 $A$의 값은 $@$이고, $x=@$일 때 $A$의 값은 $@$이다. $x=@$일 때 $A$의 값은?",
      args: [
        [[2, 0, 1, 2], 6, 2],
        [[1, 3, 0, 2], 7, 3],
        [[3, 0, 0, 4], 8, 2],
        [[1, 0, 4, 1], 7, -1],
        [[2, 1, 0, 5], 9, -2],
      ],
      make(ds, base, at) {
        const f = P.coef(ds);
        const s = ds.reduce((a: number, b) => a + b, 0);
        const v = f.put("x", base).n;
        const r = f.put("x", at).n;
        return {
          branch: at > 0 ? "양수를 대입" : "음수를 대입",
          slots: [s, base, v, at],
          answer: `$${r}$`,
          steps: [
            `$x=1$일 때의 값은 모든 계수의 합이다. 계수가 음이 아닌 정수이고 합이 $${s}$이므로 어느 계수도 $${s}$보다 크지 않고, 따라서 모두 $${base}$보다 작다.`,
            `$x=${base}$일 때의 값을 $${base}$으로 거듭 나눈 나머지가 상수항부터 차례로 계수가 된다. $${v}=${ds.map((d, i) => `${d}\\times ${base ** (ds.length - 1 - i)}`).join("+")}$이므로 $A=${f.tex}$이고, 이 식의 계수의 합도 $${s}$이다.`,
            `$x=${at}$을 대입하면 값은 $${r}$이다.`,
          ],
          wrong: [
            [f.put("x", -at).n, "대입하는 수의 부호를 바꾸었다."],
            [
              P.coef([...ds].reverse()).put("x", at).n,
              "계수를 낮은 차수부터 거꾸로 놓았다.",
            ],
            [
              P.coef(ds.filter((d) => d)).put("x", at).n,
              "계수가 $0$인 항을 빠뜨려 차수가 밀렸다.",
            ],
            [r - ds[ds.length - 1], "상수항을 더하지 않았다."],
            [s * at, "계수의 합에 대입하는 수를 곱했다."],
            ...near(r, ["대입한 값을 잘못 계산했다."]),
          ],
        };
      },
      check([s, base, v, at]) {
        // 차수 3 이하의 모든 계수를 세어 하나뿐인지 본다. 넷째 차수부터는 값이 넘친다.
        const [S, b, V] = [s, base, v].map(Number);
        need(b ** 4 > V);
        const hits: number[][] = [];
        for (const c3 of range(0, S))
          for (const c2 of range(0, S - c3))
            for (const c1 of range(0, S - c3 - c2)) {
              const c0 = S - c3 - c2 - c1;
              if (c3 * b ** 3 + c2 * b * b + c1 * b + c0 === V)
                hits.push([c3, c2, c1, c0]);
            }
        const f = only(hits).reduce(
          (t, c, i) => plus(t, scale(power(x, 3 - i), c)),
          n(0),
        );
        const r = put(f, "x", int(at));
        return res(r, f, r, S);
      },
    }),
    spec({
      key: "ordered-splits",
      format: "객관식",
      difficulty: "심화상",
      title: "합이 정해진 두 다항식의 순서쌍",
      ability: "reasoning",
      plan: "최고차항을 나누는 경우를 먼저 가르고 나머지 계수를 따로 센다.",
      why: "차수의 조건을 최고차항의 계수를 나누는 경우로 옮기고 0인 다항식을 따로 살펴야 한다.",
      concepts: [2, 4],
      pre: [SUM, "m1-02-04-c1"],
      prompt:
        "계수와 상수항이 모두 음이 아닌 정수이고 $0$이 아닌 두 다항식 $A$, $B$에 대하여 $A+B=@$이다. $A$의 차수가 $B$의 차수보다 낮지 않은 순서쌍 $(A, B)$의 개수는?",
      args: [
        [2, 1, 3],
        [3, 2, 1],
        [1, 4, 2],
        [2, 3, 2],
        [4, 1, 2],
      ],
      make(a, b, c) {
        const each = (b + 1) * (c + 1);
        const r = a * each - 1;
        return {
          branch: a === 1 ? "한쪽만 이차식" : "둘 다 이차식일 수 있음",
          slots: [P.coef([a, b, c]).tex],
          answer: `$${r}$`,
          steps: [
            `$A$의 차수가 $B$의 차수보다 낮지 않으려면 $A$는 이차식이어야 한다. $A$의 $x^2$의 계수는 $1$부터 $${a}$까지의 $${a}$가지이고, $B$의 $x^2$의 계수는 그에 따라 정해진다.`,
            `$A$의 $x$의 계수는 $0$부터 $${b}$까지의 $${b + 1}$가지, 상수항은 $0$부터 $${c}$까지의 $${c + 1}$가지이므로 모두 $${a}\\times ${b + 1}\\times ${c + 1}=${a * each}$가지이다.`,
            `이 가운데 $A=${P.coef([a, b, c]).tex}$인 한 가지는 $B=0$이 되어 조건에 맞지 않는다. 따라서 구하는 개수는 $${a * each}-1=${r}$이다.`,
          ],
          wrong: [
            [a * each, "$B=0$인 경우를 빼지 않았다."],
            [(a + 1) * each - 2, "차수의 조건을 쓰지 않았다."],
            [(a + 1) * each, "차수의 조건과 $0$이 아닌 조건을 쓰지 않았다."],
            [
              a > 1 ? (a - 1) * each : each,
              "두 식의 차수가 같은 경우만 세었다.",
            ],
            [a * b * c, "계수가 $0$인 경우를 세지 않았다."],
          ],
        };
      },
      check([t]) {
        const [c2, c1, c0] = [2, 1, 0].map((e) => int(coef(E(t), "x", e)));
        const deg = (u: number[]) => 2 - u.findIndex((v) => v);
        let count = 0;
        for (const i of range(0, c2))
          for (const j of range(0, c1))
            for (const k of range(0, c0)) {
              const A = [i, j, k];
              const B = [c2 - i, c1 - j, c0 - k];
              if (A.some(Boolean) && B.some(Boolean) && deg(A) >= deg(B))
                count++;
            }
        return res(count, count, count + 1);
      },
    }),
    spec({
      key: "six-arrangements",
      format: "단답형",
      difficulty: "심화상",
      title: "계수를 바꾸어 놓은 여섯 이차식의 합",
      ability: "problem_solving",
      plan: "같은 자리에 각 수가 두 번씩 놓임을 세어 합의 조건을 만들고 곱을 견준다.",
      why: "여섯 식을 모두 쓰지 않고 자리마다의 횟수를 세어 조건으로 바꾼 뒤 가능한 수를 빠짐없이 견주어야 한다.",
      concepts: [2, 4],
      pre: ["m1-02-04-c6", "m2-02-03-c1"],
      prompt:
        "서로 다른 세 자연수 $a$, $b$, $c$를 한 번씩 $x^2$의 계수, $x$의 계수, 상수항으로 써서 만든 이차식 $6$개를 모두 더하였더니 $@$이 되었다. $abc$의 @을 구하시오.",
      args: [
        [9, "최댓값"],
        [10, "최댓값"],
        [11, "최솟값"],
        [12, "최댓값"],
        [13, "최솟값"],
      ],
      make(s, want) {
        const list: number[][] = [];
        for (let a = 1; a < s; a++)
          for (let b = a + 1; b < s; b++)
            if (s - a - b > b) list.push([a, b, s - a - b]);
        const values = list.map(([a, b, c]) => a * b * c);
        const r = want === "최댓값" ? Math.max(...values) : Math.min(...values);
        const at = list[values.indexOf(r)];
        const t = P.coef([2 * s, 2 * s, 2 * s]).tex;
        return {
          branch:
            want === "최댓값" ? "세 수가 가까울 때" : "두 수가 가장 작을 때",
          slots: [t, want],
          answer: `$${r}$`,
          steps: [
            `한 자리에 $a$를 놓으면 나머지 두 수를 놓는 방법은 두 가지이다. 따라서 각 자리에는 $a$, $b$, $c$가 두 번씩 놓이고, 여섯 식의 합의 각 계수는 $2(a+b+c)$이다.`,
            `$2(a+b+c)=${2 * s}$에서 $a+b+c=${s}$이다. $a<b<c$로 두고 가능한 세 수와 곱을 모두 쓰면 ${list.map((l, i) => `$${l.join("\\times ")}=${values[i]}$`).join(", ")}이다.`,
            `따라서 $abc$의 ${want}은 세 수가 ${at.map((v) => `$${v}$`).join(", ")}일 때의 $${r}$이다.`,
          ],
        };
      },
      check([t, want]) {
        const k = int(coef(E(t), "x", 1));
        need(same(E(t), scale(E("x^2+x+1"), k)));
        const values: number[] = [];
        for (const a of range(1, k))
          for (const b of range(a + 1, k)) {
            const c = k / 2 - a - b;
            if (c > b) values.push(a * b * c);
          }
        const r = (want === "최댓값" ? Math.max : Math.min)(...values);
        return res(r, k / 2, ...values);
      },
    }),
    spec({
      key: "two-coefficients-vanish",
      format: "단답형",
      difficulty: "심화상",
      title: "두 계수가 함께 없어지는 상수",
      ability: "reasoning",
      plan: "두 계수가 0인 값을 각각 구해 공통인 값을 고르고 남은 항을 확인한다.",
      why: "두 이차방정식의 공통인 해를 찾은 뒤 차수가 정확히 1인지 다시 확인해야 한다.",
      concepts: [2, 4],
      pre: ["m3-03-01-c5", PUT],
      prompt:
        "세 다항식 $A=@$, $B=@$, $C=@$에 대하여 $A+kB+k^2C$가 $x$에 대한 일차식이다. 실수 $k$의 값을 $t$라 할 때, $A+tB+t^2C$를 구하시오.",
      args: [
        [3, 1, -2, 5, 2, 1],
        [-2, 4, -1, 1, 3, 2],
        [2, -5, 6, -3, 4, 1],
        [-3, -1, 2, 7, -2, 3],
        [4, 2, 1, 2, 5, -1],
      ],
      make(t, u, w, a1, b1, c1) {
        // x^3: (k-t)(k-u), x^2: (k-t)(k-w)
        const A = P.coef([t * u, t * w, a1, 1]);
        const B = P.coef([-(t + u), -(t + w), b1, -2]);
        const C = P.coef([1, 1, c1, 3]);
        const r = A.plus(B.times(t)).plus(C.times(t * t));
        const k = P.v("k");
        const q = (m: number) =>
          k
            .times(k)
            .minus(k.times(t + m))
            .plus(t * m).tex;
        return {
          branch: t > 0 ? "공통인 값이 양수" : "공통인 값이 음수",
          slots: [A.tex, B.tex, C.tex],
          answer: `$${r.tex}$`,
          steps: [
            `$A+kB+k^2C$의 $x^3$의 계수는 $${q(u)}=(k${sgn(-t)})(k${sgn(-u)})$이고, $x^2$의 계수는 $${q(w)}=(k${sgn(-t)})(k${sgn(-w)})$이다.`,
            `일차식이려면 두 계수가 모두 $0$이어야 한다. 첫째 식에서 $k=${t}$ 또는 $k=${u}$, 둘째 식에서 $k=${t}$ 또는 $k=${w}$이므로 공통인 값은 $k=${t}$뿐이다.`,
            `$t=${t}$를 대입하면 $A+tB+t^2C=${r.tex}$이고 $x$의 계수가 $0$이 아니므로 조건에 맞는다.`,
          ],
        };
      },
      check([a, b, c]) {
        const s = total(E(a), product(E("k"), E(b)), product(E("k^2"), E(c)));
        const t = only(
          range(-40, 40).filter((k) => degree(put(s, "k", k)) === 1),
        );
        // 두 계수의 차는 k의 일차식이므로 공통인 해는 이 하나뿐이다.
        const gap = minus(coef(s, "x", 3), coef(s, "x", 2));
        need(degree(gap, "k") === 1 && !put(gap, "k", t).size);
        return res(put(s, "k", t), t);
      },
    }),
    spec({
      key: "possible-third-degree",
      format: "서술형",
      difficulty: "심화상",
      title: "합이 정해졌을 때 남은 식의 차수",
      ability: "reasoning",
      plan: "가장 높은 차수의 항이 없어지는지를 따져 가능한 차수를 모두 정하고 예를 든다.",
      why: "차수만 주어진 상태에서 불가능한 차수의 이유와 가능한 차수의 예를 모두 제시해야 한다.",
      concepts: [2, 4],
      pre: [SUM, DIFF],
      prompt:
        "세 다항식 $A$, $B$, $C$에 대하여 $A+B+C=@$이고 $A$의 차수는 $@$, $B$의 차수는 $@$이다. $C$의 차수로 가능한 값을 모두 구하고, 각 값이 가능한 예와 다른 값이 불가능한 이유를 설명하시오. (단, $C$는 $0$이 아닌 다항식이다.)",
      args: [
        ["2x+1", 3, 2],
        ["x+4", 2, 2],
        ["x^2-x+3", 1, 1],
        ["x^2+5", 3, 3],
        ["x-2", 3, 3],
      ],
      make(t, a, b) {
        const s = p(t).deg();
        const eq = a === b && a > s;
        const top = Math.max(a, b, s);
        const list = eq ? Array.from({ length: a + 1 }, (_, i) => i) : [top];
        const say = list.map((v) => `$${v}$`).join(", ");
        const X = P.v("x");
        const show = eq
          ? `$C=x^r$이고 $r$가 $${a}$보다 작을 때에는 $A=x^${a}$, $B=${p(t).minus(X.pow(a)).tex}-x^r$로 잡으면 된다. $C=x^${a}$일 때에는 $A=x^${a}$, $B=${p(t).minus(X.pow(a).times(2)).tex}$로 잡으면 된다.`
          : `$A=${X.pow(a).tex}$, $B=${X.pow(b).tex}$로 잡으면 $C=${p(t).minus(X.pow(a)).minus(X.pow(b)).tex}$이고 차수는 $${top}$이다.`;
        const D = `C=${t}-(A+B)`;
        return {
          branch: eq
            ? "최고차항이 서로 없어질 수 있음"
            : top === s
              ? "주어진 합의 차수가 가장 높음"
              : "한 식의 차수가 가장 높음",
          slots: [t, a, b],
          answer: say,
          steps: [
            `주어진 등식에서 $${D}$이고 $${t}$의 차수는 $${s}$이다.`,
            [
              `$${t}$, $A$, $B$의 차수 가운데 가장 큰 값은 $${top}$이므로 $C$에는 차수가 $${top}$보다 높은 항이 없다.`,
              `$C$를 나머지 식으로 나타내고 차수를 견주었다.`,
              `$C$의 차수가 더 높다고 두고 최고차항이 없어지지 않음을 보여도 된다.`,
              `세 식의 차수를 더하거나 빼었다.`,
            ],
            eq
              ? [
                  `$A$와 $B$의 차수가 같으므로 $x^${a}$의 계수의 합은 $0$일 수도 있고 아닐 수도 있다. $0$이 아니면 $C$의 차수는 $${a}$이고, $0$이면 $C$의 차수는 $${a}$보다 낮다.`,
                  `두 최고차항이 없어질 수 있음을 밝혔다.`,
                  `$A+B$의 차수로 가능한 값을 먼저 구해도 된다.`,
                  `두 식의 차수가 같으면 합의 차수도 같다고 단정하였다.`,
                ]
              : [
                  `차수가 $${top}$인 식은 $${t}$, $A$, $B$ 가운데 하나뿐이다. 그 식의 최고차항을 없앨 동류항이 없으므로 $C$의 차수는 $${top}$이다.`,
                  `가장 높은 차수의 항이 한 식에만 있음을 밝혔다.`,
                  `$C$의 차수가 $${top}$보다 낮다고 두고 모순을 보여도 된다.`,
                  `최고차항이 없어질 수 있는지 살피지 않았다.`,
                ],
            [
              `${show}`,
              `조건에 맞는 예를 하나 들었다.`,
              `다른 계수를 가진 예를 들어도 된다.`,
              `예로 든 식의 차수나 합이 주어진 조건과 다르다.`,
            ],
            `따라서 $C$의 차수로 가능한 값은 ${say}이고 다른 값은 없다.`,
          ],
        };
      },
      check([t, a, b]) {
        const [m, k] = [Number(a), Number(b)];
        // 계수 -2, 0, 2 를 모두 넣어 실제로 나타나는 차수를 모은다.
        const seen = new Set<number>();
        const s = [0, 1, 2, 3, 4].map((e) => int(coef(E(t), "x", e)));
        const polys = (d: number): number[][] =>
          range(0, d).reduce<number[][]>(
            (list, e) =>
              list.flatMap((f) =>
                (e === d ? [-2, -1, 1, 2] : [-3, 0, 1, 4]).map((c) => [
                  ...f,
                  c,
                ]),
              ),
            [[]],
          );
        const [As, Bs] = [polys(m), polys(k)];
        for (const f of As)
          for (const g of Bs) {
            const c = s.map((v, e) => v - (f[e] ?? 0) - (g[e] ?? 0));
            const d = c.findLastIndex((v) => v !== 0);
            if (d >= 0) seen.add(d);
          }
        const list = [...seen].sort((u, v) => u - v);
        const top = list[list.length - 1];
        return res(
          list.map((v) => `$${v}$`).join(", "),
          top,
          top,
          m === k && list.length > 1
            ? eq("B", minus(E(t), scale(power(x, m), 2)))
            : eq("C", minus(minus(E(t), power(x, m)), power(x, k))),
        );
      },
    }),
    spec({
      key: "expressible-parameter",
      format: "서술형",
      difficulty: "심화상",
      title: "두 식의 배수의 합으로 나타낼 수 있기 위한 조건",
      ability: "reasoning",
      plan: "두 계수의 식을 더하여 상수의 조건을 얻고, 두 식이 같아지는 예외를 따로 살핀다.",
      why: "계수의 식을 더하고 빼는 전략을 스스로 찾고, 얻은 조건이 충분한지와 두 식이 같아지는 예외까지 밝혀야 한다.",
      concepts: [2, 4],
      pre: [PUT, "m2-01-07-c5", "m2-02-03-c1"],
      prompt:
        "세 다항식 $A=x^2+ax+1$, $B=ax^2+x+1$, $C=@$에 대하여 $mA+nB=C$를 만족하는 상수 $m$, $n$이 존재하도록 하는 실수 $a$를 모두 구하고, 구한 값에서는 $m$, $n$이 존재하며 다른 값에서는 존재하지 않는 이유를 서술하시오.",
      args: [
        [5, 4, 3],
        [3, 1, 2],
        [2, -2, 0],
        [3, 5, 2],
        [4, -1, 1],
      ],
      make(c2, c1, c0) {
        const s = c2 + c1;
        const d = c2 - c1;
        const a = c0 ? s / c0 - 1 : NaN;
        const kind = c0 === 0 ? "all" : a === 1 ? "none" : "one";
        const P2 = (v: number) => P.num(v).over(2).tex;
        // m+n=c0, (1-a)(m-n)=d
        const gap = d / (1 - a);
        const answer =
          kind === "one"
            ? `$a=${a}$`
            : kind === "none"
              ? "조건을 만족하는 $a$는 없다."
              : `$a\\ne 1$`;
        return {
          branch: {
            one: "한 값",
            none: "예외와 겹쳐 없음",
            all: "한 값만 제외",
          }[kind],
          slots: [P.coef([c2, c1, c0]).tex],
          answer,
          steps: [
            `$mA+nB=(m+an)x^2+(am+n)x+(m+n)$이므로 $C$와 같으려면 $m+an=${c2}$, $am+n=${c1}$, $m+n=${c0}$이어야 한다.`,
            [
              `앞의 두 식을 더하면 $(1+a)(m+n)=${s}$이고 $m+n=${c0}$이므로 ` +
                (kind === "all"
                  ? `$0=${s}$이다. 이 식은 $a$의 값에 관계없이 성립한다.`
                  : `$${c0}(1+a)=${s}$, 곧 $a=${a}$이어야 한다.`),
              `세 계수를 견준 식을 바르게 세웠다.`,
              `$n=${c0}-m$을 앞의 두 식에 대입하여 $m$을 없애도 된다.`,
              `두 계수만 견주고 상수항의 조건을 쓰지 않았다.`,
            ],
            [
              `앞의 두 식을 빼면 $(1-a)(m-n)=${d}$이다. $a=1$이면 좌변은 $0$이고 우변은 $${d}$이므로 이를 만족하는 $m$, $n$은 없다.`,
              `앞의 두 식의 차를 $1-a$와 $m-n$의 곱으로 나타내었다.`,
              `$a=1$이면 $A$와 $B$가 같아 $mA+nB$의 세 계수가 모두 같아짐을 보여도 된다.`,
              `$1-a$가 $0$일 수 있음을 살피지 않고 나누었다.`,
            ],
            kind === "one"
              ? [
                  `$a=${a}$이면 $m-n=${gap}$이고 $m+n=${c0}$이므로 $m=${P2(c0 + gap)}$, $n=${P2(c0 - gap)}$이다. 이 값은 세 식을 모두 만족한다.`,
                  `구한 $a$에서 $m$ 또는 $n$의 값을 구하였다.`,
                  `$a=${a}$를 처음의 세 식에 대입하여 두 식을 풀고 남은 식에서 확인해도 된다.`,
                  `필요한 조건만 구하고 $m$, $n$이 실제로 있는지 확인하지 않았다.`,
                ]
              : kind === "none"
                ? [
                    `첫째 결과에서 $a=1$이어야 하지만 둘째 결과에서 $a=1$이면 $m$, $n$이 없다. 따라서 두 조건을 함께 만족하는 $a$는 없다.`,
                    `두 결과를 함께 견주었다.`,
                    `$a=1$을 대입한 $m+n=${c2}$, $m+n=${c1}$이 서로 맞지 않음을 보여도 된다.`,
                    `$a=1$을 답으로 하고 $m$, $n$이 있는지 확인하지 않았다.`,
                  ]
                : [
                    `$a$가 $1$이 아니면 $n=-m$으로 두고 $(1-a)m=${c2}$에서 $m$을 하나 정할 수 있다. 이때 $m$, $n$은 세 식을 모두 만족한다.`,
                    `$a$가 $1$이 아닐 때 $m$, $n$을 정하는 식을 세웠다.`,
                    `$A-B=(1-a)(x^2-x)$임을 이용하여 $C$가 $A-B$의 배수임을 보여도 된다.`,
                    `$a$의 한 값에서만 확인하고 모든 값에서 성립한다고 하였다.`,
                  ],
            kind === "one"
              ? `다른 $a$에서는 앞에서 얻은 식이 성립하지 않으므로, $m$, $n$이 존재하도록 하는 $a$는 $a=${a}$뿐이다.`
              : kind === "none"
                ? `따라서 $m$, $n$이 존재하도록 하는 실수 $a$는 없다.`
                : `따라서 $a\\ne 1$인 모든 실수 $a$에서 $m$, $n$이 존재하고, $a=1$에서는 존재하지 않는다.`,
          ],
        };
      },
      check([c]) {
        const w = minus(E("m(x^2+ax+1)+n(ax^2+x+1)"), E(c));
        const ok = (a: number) =>
          trySolve(
            [0, 1, 2].map((e) => coef(put(w, "a", a), "x", e)),
            ["m", "n"],
          ) !== "none";
        const all = range(-30, 30);
        const good = all.filter(ok);
        const [c2, c1, c0] = [2, 1, 0].map((e) => int(coef(E(c), "x", e)));
        const facts = [
          eq("(1+a)(m+n)", c2 + c1),
          eq("(1-a)(m-n)", c2 - c1),
        ] as const;
        if (good.length === 1) {
          const [m] = solve(
            [0, 1, 2].map((e) => coef(put(w, "a", good[0]), "x", e)),
            ["m", "n"],
          );
          return res(`$a=${good[0]}$`, ...facts, eq("m", m));
        }
        if (!good.length) {
          need(c1 + c2 === 2 * c0);
          return res("조건을 만족하는 $a$는 없다.", ...facts, 1);
        }
        need(good.length === all.length - 1 && !ok(1));
        return res(`$a\\ne 1$`, ...facts, eq("(1-a)m", c2));
      },
    }),
  ],
};
/** 2로 나눈 분수 */
function frac2(v: number) {
  return v % 2 ? { n: v, d: 2 } : { n: v / 2, d: 1 };
}
