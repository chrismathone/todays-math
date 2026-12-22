/** HC10108 다항식의 나눗셈과 항등식 */
import {
  E,
  at,
  cells,
  coef,
  degree,
  divide,
  eq,
  identity,
  int,
  ints,
  isNil,
  minus,
  n,
  need,
  only,
  plus,
  poly,
  power,
  put,
  range,
  res,
  same,
  scale,
  show,
  times,
  total,
  val,
  x,
  type Sum,
} from "../check";
import { P, lin, p, sgn } from "../mp";
import { spec, type HighLessonSpecs } from "../spec";
import { boxed, list, near, place, sign, tail } from "./kit";

const EXPAND = "m2-01-08-c1";
const VALUE = "m2-01-08-c3";
const PUT = "m2-01-08-c6";
const EQUATION = "m2-02-01-c3";
const SYSTEM = "m2-03-01-c5";
const ZERO = "m3-03-01-c4";
const X = P.v("x");
const V = (letter: string) => P.v(letter);
const C = (...cs: number[]) => P.coef(cs);
const value = (f: P, v: number) => f.put("x", v).n;
/** 두 식의 곱. 상수는 앞에 쓴다. */
const by = (a: P, b: P) =>
  b.deg() ? `(${a.tex})(${b.tex})` : `${b.tex}(${a.tex})`;
/** 나머지의 꼴에 따른 갈래 */
const shape = (r: P) => (r.deg() ? "나머지가 일차식" : "나머지가 상수");

/** 몫과 나머지에 관한 말. 참이면 까닭을, 거짓이면 바른 결과를 해설에 적는다. */
const CLAIMS = {
  A: [
    ["f(x)-R(x)", "g(x)", "나머지는", "0"],
    true,
    "$f(x)-R(x)=g(x)Q(x)$이므로 $f(x)-R(x)$를 $g(x)$로 나눈 나머지는 $0$이다.",
  ],
  B: [
    ["f(x)", "2g(x)", "나머지는", "R(x)"],
    true,
    "$f(x)=2g(x)\\times\\dfrac{1}{2}Q(x)+R(x)$이므로 $f(x)$를 $2g(x)$로 나눈 나머지는 $R(x)$이다.",
  ],
  C: [
    ["f(x)", "2g(x)", "몫은", "2Q(x)"],
    false,
    "$f(x)=2g(x)\\times\\dfrac{1}{2}Q(x)+R(x)$이므로 $f(x)$를 $2g(x)$로 나눈 몫은 $2Q(x)$가 아니라 $\\dfrac{1}{2}Q(x)$이다.",
  ],
  D: [
    ["2f(x)", "g(x)", "나머지는", "R(x)"],
    false,
    "$2f(x)=g(x)\\times 2Q(x)+2R(x)$이므로 $2f(x)$를 $g(x)$로 나눈 나머지는 $R(x)$가 아니라 $2R(x)$이다.",
  ],
  E: [
    ["2f(x)", "g(x)", "몫은", "2Q(x)"],
    true,
    "$2f(x)=g(x)\\times 2Q(x)+2R(x)$이므로 $2f(x)$를 $g(x)$로 나눈 몫은 $2Q(x)$이다.",
  ],
  F: [
    ["f(x)+g(x)", "g(x)", "나머지는", "R(x)"],
    true,
    "$f(x)+g(x)=g(x)\\{Q(x)+1\\}+R(x)$이므로 $f(x)+g(x)$를 $g(x)$로 나눈 나머지는 $R(x)$이다.",
  ],
  G: [
    ["f(x)+g(x)", "g(x)", "몫은", "Q(x)"],
    false,
    "$f(x)+g(x)=g(x)\\{Q(x)+1\\}+R(x)$이므로 $f(x)+g(x)$를 $g(x)$로 나눈 몫은 $Q(x)$가 아니라 $Q(x)+1$이다.",
  ],
  H: [
    ["f(x)", "Q(x)", "나머지는", "R(x)"],
    false,
    "$R(x)$의 차수가 $Q(x)$의 차수보다 작다고 할 수 없으므로 $f(x)$를 $Q(x)$로 나눈 나머지는 항상 $R(x)$인 것은 아니다.",
  ],
  I: [
    ["f(x)-g(x)", "g(x)", "몫은", "Q(x)-1"],
    true,
    "$f(x)-g(x)=g(x)\\{Q(x)-1\\}+R(x)$이므로 $f(x)-g(x)$를 $g(x)$로 나눈 몫은 $Q(x)-1$이다.",
  ],
  J: [
    ["-f(x)", "g(x)", "나머지는", "R(x)"],
    false,
    "$-f(x)=g(x)\\times\\{-Q(x)\\}-R(x)$이므로 $-f(x)$를 $g(x)$로 나눈 나머지는 $R(x)$가 아니라 $-R(x)$이다.",
  ],
} as const;
/** 위의 말을 확인할 실제 나눗셈. 몫의 차수가 나머지의 차수보다 작은 것도 넣는다. */
const SAMPLES = (
  [
    [[1, 0, 1], [3], [2, 5]],
    [
      [1, -1, 2],
      [1, 0, 3],
      [4, -1],
    ],
    [[2, 1, 1], [1, 4], [7]],
  ] as const
).map(([g, Q, R]) => ({ g: poly(g), Q: poly(Q), R: poly(R) }));

export const p08: HighLessonSpecs = {
  lesson: "HC10108",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "choose-the-identity",
      format: "객관식",
      difficulty: "기본",
      title: "나눗셈을 나타내는 항등식",
      ability: "understanding",
      plan: "나누는 식과 몫의 곱에 나머지를 더한 식을 찾는다.",
      why: "나눗셈의 식을 그대로 쓰면 바로 답이 정해진다.",
      concepts: [1],
      pre: [EXPAND],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $@$이고 나머지가 $@$일 때, 다음 중 $x$에 대한 항등식인 것은?",
      args: [
        ["x^2+1", "x-2", "3x+1"],
        ["x^2-3", "2x+1", "5"],
        ["x-4", "x^2+x+2", "-3"],
        ["x^2+x+1", "x-3", "-x+2"],
        ["2x^2-1", "x+4", "x-6"],
      ],
      make(b, q, r) {
        const [B, Q, R] = [p(b), p(q), p(r)];
        const say = (s: string) => `f(x)=${s}`;
        return {
          branch: shape(R),
          slots: [b, q, r],
          answer: `$${say(by(B, Q) + tail(R))}$`,
          steps: [
            `나누어지는 식은 나누는 식과 몫을 곱한 것에 나머지를 더한 식과 같으므로 $f(x)=${by(B, Q)}${tail(R)}$이다.`,
            `이 등식은 $x$에 어떤 값을 대입하여도 성립하므로 $x$에 대한 항등식이다.`,
          ],
          wrong: [
            [say(by(B, Q) + tail(R.times(-1))), "나머지를 더하지 않고 뺐다."],
            [say(by(B, R) + tail(Q)), "몫과 나머지의 자리를 바꾸었다."],
            [say(by(Q, R) + tail(B)), "나누는 식과 나머지의 자리를 바꾸었다."],
            [say(by(B, Q.plus(R))), "나머지에도 나누는 식을 곱했다."],
          ],
        };
      },
      check([b, q, r]) {
        need(degree(E(r)) < degree(E(b)));
        const f = plus(times(E(b), E(q)), E(r));
        return res(`$f(x)=${show(f).slice(1, -1)}$`, eq("f(x)", f));
      },
    }),
    spec({
      key: "claims-about-a-division",
      format: "객관식",
      difficulty: "기본",
      title: "몫과 나머지에 관한 옳은 말",
      ability: "understanding",
      plan: "나눗셈의 식을 고쳐 써서 새 나눗셈의 몫과 나머지를 읽는다.",
      why: "하나의 식을 조금씩 고쳐 몫과 나머지를 읽는 일을 세 번 한다.",
      concepts: [1],
      pre: [EQUATION, EXPAND],
      prompt:
        "다항식 $f(x)$를 다항식 $g(x)$로 나누었을 때의 몫을 $Q(x)$, 나머지를 $R(x)$라 할 때, <보기>에서 항상 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $@$를 $@$로 나눈 @ $@$이다.\nㄴ. $@$를 $@$로 나눈 @ $@$이다.\nㄷ. $@$를 $@$로 나눈 @ $@$이다.",
      args: [
        ["A", "C", "F"],
        ["B", "D", "E"],
        ["H", "E", "G"],
        ["D", "A", "B"],
        ["B", "I", "J"],
      ] as const,
      make(...keys) {
        const rows = keys.map((k) => CLAIMS[k]);
        const ok = rows.map((r) => r[1]);
        const why = rows.map(([[a, b, kind]]) =>
          kind === "몫은"
            ? `$${a}$를 $${b}$로 나눈 몫을 잘못 읽었다.`
            : `$${a}$를 $${b}$로 나눈 나머지를 잘못 읽었다.`,
        );
        return {
          branch:
            ok.filter(Boolean).length > 1 ? "옳은 것이 둘" : "옳은 것이 하나",
          slots: rows.flatMap((r) => [...r[0]]),
          steps: [
            "나눗셈의 식은 $f(x)=g(x)Q(x)+R(x)$이고, $R(x)$는 $0$이거나 $g(x)$보다 차수가 작다.",
            ...rows.map((r, i) => `${"ㄱㄴㄷ"[i]}에서 ${r[2]}`),
          ],
          ...boxed(ok, [why[0], why[1], why[2]]),
        };
      },
      check(slots) {
        const names = ["f", "g", "Q", "R"] as const;
        const read = (text: string, s: Record<(typeof names)[number], Sum>) => {
          const e = E(text);
          const parts = names.map((l) =>
            times(coef(coef(e, l, 1), "x", 1), s[l]),
          );
          const rest = names.reduce((r, l) => put(r, l, 0), e);
          return total(rest, ...parts);
        };
        const ok = [0, 1, 2].filter((i) => {
          const [a, b, kind, c] = slots.slice(4 * i, 4 * i + 4);
          need(kind === "몫은" || kind === "나머지는");
          return SAMPLES.every((s) => {
            const all = { ...s, f: plus(times(s.g, s.Q), s.R) };
            const [q, r] = divide(read(a, all), read(b, all));
            return same(kind === "몫은" ? q : r, read(c, all));
          });
        });
        const facts = slots.filter((_, i) => i % 4 !== 2).map((s) => E(s));
        return res(ok.map((i) => "ㄱㄴㄷ"[i]).join(", "), ...facts);
      },
    }),
    spec({
      key: "value-of-the-quotient",
      format: "단답형",
      difficulty: "기본",
      title: "함숫값으로 구하는 몫의 값",
      ability: "calculation",
      plan: "나눗셈의 식에 같은 수를 대입하여 몫의 값을 구한다.",
      why: "항등식에 수를 한 번 대입하면 된다.",
      concepts: [1],
      pre: [VALUE],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $Q(x)$, 나머지가 $@$이다. $f(@)=@$일 때, $Q(@)$의 값을 구하시오.",
      args: [
        ["x+2", "5", 1, 3],
        ["x^2+1", "x-4", 2, 3],
        ["x-3", "-2", 1, -4],
        ["x^2-2", "3x+1", 3, 2],
        ["x^2+x+1", "2x", 1, -5],
      ],
      make(b, r, v, q) {
        const [B, R] = [p(b), p(r)];
        const all = value(B, v) * q + value(R, v);
        return {
          branch: shape(R),
          slots: [b, r, v, all, v],
          answer: `$${q}$`,
          steps: [
            `나눗셈의 식은 $f(x)=(${b})Q(x)${tail(R)}$이고, 이 등식은 $x$에 대한 항등식이다.`,
            `$x=${v}$를 대입하면 $${all}=${value(B, v)}Q(${v})${sgn(value(R, v))}$이므로 $Q(${v})=${q}$이다.`,
          ],
        };
      },
      check([b, r, v, f, w]) {
        const k = int(v);
        need(k === int(w) && degree(E(r)) < degree(E(b)));
        const [B, R] = [at(E(b), "x", k), at(E(r), "x", k)];
        const q = int(n(int(f) - R, B));
        return res(q, eq("x", k), eq(`Q(${k})`, q), int(f));
      },
    }),
    spec({
      key: "constant-remainder",
      format: "단답형",
      difficulty: "기본",
      title: "몫이 주어진 나눗셈의 계수",
      ability: "calculation",
      plan: "나눗셈의 식을 전개하여 양변의 계수를 비교한다.",
      why: "전개한 식과 계수를 차례로 견주면 된다.",
      concepts: [2],
      pre: [EXPAND, EQUATION],
      prompt:
        "다항식 $x^3+ax^2+bx@$를 $@$로 나누었을 때의 몫이 $@$이고 나머지가 상수 $c$일 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값을 구하시오.",
      args: [
        [-1, 2, 3, 1],
        [1, 3, -2, 4],
        [2, -1, 1, -3],
        [-3, 4, 2, -5],
        [1, 1, -4, 6],
      ],
      make(m, k, h, c) {
        const [B, Q] = [C(1, m, k), X.plus(h)];
        const all = B.times(Q);
        const [a, b, d] = [2, 1, 0].map((e) => all.at("x", e).n);
        return {
          branch: sign(c, "나머지"),
          slots: [sgn(d + c), B.tex, Q.tex],
          answer: `$${a + b + c}$`,
          steps: [
            `나눗셈의 식은 $x^3+ax^2+bx${sgn(d + c)}=(${B.tex})(${Q.tex})+c$이고, 우변을 전개하면 $${all.tex}+c$이다.`,
            `이 등식은 $x$에 대한 항등식이므로 양변의 계수를 비교하면 $a=${a}$, $b=${b}$이고, $${d}+c=${d + c}$에서 $c=${c}$이다. 따라서 $a+b+c=${a + b + c}$이다.`,
          ],
        };
      },
      check([s, b, q]) {
        const f = minus(E(`x^3+ax^2+bx${s}`), plus(times(E(b), E(q)), E("c")));
        const [a, b1, c] = ints(identity(f), ["a", "b", "c"]);
        return res(a + b1 + c, eq("a", a), eq("b", b1), eq("c", c));
      },
    }),
    spec({
      key: "division-by-comparing-coefficients",
      format: "서술형",
      difficulty: "기본",
      title: "계수를 비교하여 구하는 몫과 나머지",
      ability: "calculation",
      plan: "몫과 나머지를 미지수로 놓고 높은 차수의 계수부터 비교한다.",
      why: "정해진 꼴로 놓은 식의 계수를 차례로 비교하면 된다.",
      concepts: [2],
      pre: [EXPAND, EQUATION],
      prompt:
        "다항식 $@$를 $@$로 나누었을 때의 몫을 $ax+b$, 나머지를 $cx+d$라 하자. 항등식의 성질을 이용하여 상수 $a$, $b$, $c$, $d$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        [1, -1, 2, -1, 3, 4],
        [0, 2, 3, 1, -5, 2],
        [-2, 1, 1, 4, 2, -3],
        [1, 3, 2, -3, -1, 5],
        [0, -3, 1, -2, 4, 1],
      ],
      make(m, k, a, b, c, d) {
        const B = C(1, m, k);
        const F = B.times(C(a, b)).plus(C(c, d));
        const all = B.times(X.times(V("a")).plus(V("b")))
          .plus(X.times(V("c")))
          .plus(V("d"));
        const at4 = [3, 2, 1, 0].map((e) => all.at("x", e));
        const f4 = [3, 2, 1, 0].map((e) => F.at("x", e).n);
        return {
          branch: m ? "나누는 식에 일차항이 있음" : "나누는 식에 일차항이 없음",
          slots: [F.tex, B.tex],
          answer: `$a=${a}$, $b=${b}$, $c=${c}$, $d=${d}$`,
          steps: [
            [
              `나눗셈의 식은 $${F.tex}=(${B.tex})(ax+b)+cx+d$이고, 이 등식은 $x$에 대한 항등식이다.`,
              `나누는 식과 몫의 곱에 나머지를 더하는 꼴로 썼다.`,
              `세로로 직접 나누어 얻은 결과와 견주어도 된다.`,
              `나머지 $cx+d$에도 나누는 식을 곱하였다.`,
            ],
            `우변을 전개하여 정리하면 $ax^3+${at4[1].par}x^2+${at4[2].par}x${tail(at4[3])}$이다.`,
            [
              `$x^3$의 계수와 $x^2$의 계수를 비교하면 $a=${f4[0]}$, $${at4[1].tex}=${f4[1]}$${m ? `이므로 $a=${a}$, $b=${b}$` : ""}이다.`,
              `두 계수 가운데 하나를 바르게 비교하였다.`,
              `$x$에 네 수를 대입하여 연립해도 된다.`,
              `$x^2$의 계수를 $b$로만 보았다.`,
            ],
            [
              `$x$의 계수와 상수항을 비교하면 $${at4[2].tex}=${f4[2]}$, $${at4[3].tex}=${f4[3]}$이므로 $c=${c}$, $d=${d}$이다.`,
              `앞에서 구한 값을 넣어 $c$나 $d$ 가운데 하나를 구하였다.`,
              `$x=0$을 대입하여 $d$를 먼저 구해도 된다.`,
              `나누는 식의 상수항과 $b$의 곱을 빠뜨렸다.`,
            ],
            `따라서 몫은 $${C(a, b).tex}$, 나머지는 $${C(c, d).tex}$이고 $a=${a}$, $b=${b}$, $c=${c}$, $d=${d}$이다.`,
          ],
        };
      },
      check([F, B]) {
        const all = plus(times(E(B), E("ax+b")), E("cx+d"));
        const [a, b, c, d] = ints(identity(minus(all, E(F))), [
          "a",
          "b",
          "c",
          "d",
        ]);
        return res(
          `$a=${a}$, $b=${b}$, $c=${c}$, $d=${d}$`,
          all,
          [eq("a", a), eq("b", b)],
          [eq("c", c), eq("d", d)],
        );
      },
    }),
    spec({
      key: "what-to-add-to-divide-exactly",
      format: "서술형",
      difficulty: "기본",
      title: "나누어떨어지게 하는 일차식",
      ability: "reasoning",
      plan: "나눗셈의 식에 일차식을 더해 새 나머지를 읽고 그것을 0으로 놓는다.",
      why: "나머지만 달라진다는 것을 식으로 쓰면 바로 풀린다.",
      concepts: [1, 4],
      pre: ["m2-01-07-c2", EQUATION],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. 다항식 $f(x)+ax+b$가 $@$로 나누어떨어지도록 하는 상수 $a$, $b$의 값을 구하고, 그 값이 하나씩뿐인 까닭을 서술하시오.",
      args: [
        ["x^2+2", 4, -1],
        ["x^2-x+3", -2, 5],
        ["x^2+3x-1", 1, 6],
        ["x^2-5", -3, -2],
        ["2x^2+1", 5, -4],
      ],
      make(b, u, v) {
        const R = C(u, v);
        return {
          branch: sign(u, "나머지의 일차항의 계수"),
          slots: [b, R.tex, b],
          answer: `$a=${-u}$, $b=${-v}$`,
          steps: [
            [
              `$f(x)$를 $${b}$로 나누었을 때의 몫을 $Q(x)$라 하면 $f(x)=(${b})Q(x)${tail(R)}$이다.`,
              `몫을 문자로 놓고 나눗셈의 식을 썼다.`,
              `$f(x)-(${R.tex})$이 나누어떨어진다는 것에서 시작해도 된다.`,
              `나머지를 빼는 꼴로 썼다.`,
            ],
            [
              `따라서 $f(x)+ax+b=(${b})Q(x)+(a${sgn(u)})x+(b${sgn(v)})$이다. $(a${sgn(u)})x+(b${sgn(v)})$는 차수가 $1$ 이하이므로 $f(x)+ax+b$를 $${b}$로 나눈 나머지이다.`,
              `더한 일차식과 처음 나머지를 한데 모았다.`,
              `더한 일차식의 나머지는 자기 자신이므로 두 나머지를 더해도 된다.`,
              `몫까지 달라진다고 보아 식을 바르게 정리하지 못했다.`,
            ],
            [
              `나누어떨어지려면 나머지가 $0$이어야 하므로 $a${sgn(u)}=0$, $b${sgn(v)}=0$이고 $a=${-u}$, $b=${-v}$이다.`,
              `나머지가 $0$이라는 조건을 썼다.`,
              `나머지의 부호를 바꾼 식을 더한다고 설명해도 된다.`,
              `나머지를 그대로 더하면 된다고 보았다.`,
            ],
            `다항식의 나눗셈에서 나머지는 하나로 정해지고, 그 나머지가 $0$이 되는 $a$, $b$의 값은 각각 하나뿐이다.`,
            `따라서 구하는 값은 $a=${-u}$, $b=${-v}$이다.`,
          ],
        };
      },
      check([b, r, c]) {
        need(same(E(b), E(c)) && degree(E(r)) < degree(E(b)));
        const R = plus(E(r), E("ax+b"));
        const [u, v] = ints(identity(R), ["a", "b"]);
        return res(
          `$a=${u}$, $b=${v}$`,
          eq("f(x)", E(`(${b})Q(x)+(${r})`)),
          R,
          [eq("a", u), eq("b", v)],
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "shift-the-division",
      format: "객관식",
      difficulty: "응용",
      title: "문자를 바꾼 나눗셈의 나머지",
      ability: "reasoning",
      plan: "x 대신 일차식을 대입하여 새 나눗셈의 식을 얻는다.",
      why: "항등식에 식을 대입하면 다른 나눗셈의 식이 됨을 알아보아야 한다.",
      concepts: [1],
      pre: [PUT, EXPAND],
      prompt:
        "다항식 $Q(x)$에 대하여 등식 $f(x)=(@)Q(x)@$이 $x$에 대한 항등식일 때, $f(@)$를 $@$로 나누었을 때의 나머지는?",
      args: [
        [-1, 1, 2, -3, 1],
        [1, 2, 3, 1, -1],
        [2, 3, -1, 4, 1],
        [-3, 3, 4, -5, 2],
        [0, 5, 2, 7, -2],
      ],
      make(m, k, a, b, h) {
        const [B, R, T] = [C(1, m, k), C(a, b), X.plus(h)];
        const D = B.put("x", T);
        const r = R.put("x", T);
        return {
          branch: sign(h, "더한 수"),
          slots: [B.tex, tail(R), T.tex, D.tex],
          answer: `$${r.tex}$`,
          steps: [
            `항등식이므로 $x$ 대신 $${T.tex}$를 대입하여도 성립한다. $(${T.tex})^2${m ? `${m === 1 ? "+" : m === -1 ? "-" : sgn(m)}(${T.tex})` : ""}${sgn(k)}=${D.tex}$이므로 $f(${T.tex})=(${D.tex})Q(${T.tex})${a === 1 ? "+" : a === -1 ? "-" : sgn(a)}(${T.tex})${sgn(b)}$이다.`,
            `$${a}(${T.tex})${sgn(b)}=${r.tex}$는 나누는 식보다 차수가 작으므로 구하는 나머지는 $${r.tex}$이다.`,
          ],
          wrong: [
            [R.tex, "처음 나머지가 그대로라고 보았다."],
            [r.minus(2 * a * h).tex, "대입하는 수의 부호를 반대로 하였다."],
            [R.plus(h).tex, "나머지에 수를 더하면 된다고 보았다."],
            [r.minus(b).tex, "처음 나머지의 상수항을 빠뜨렸다."],
            [C(-a, a * h + b).tex, "일차항의 부호를 잘못 썼다."],
            [r.plus(1).tex, "상수항을 잘못 정리했다."],
          ],
        };
      },
      check([b, r, t, d]) {
        const T = E(t);
        need(same(put(E(b), "x", T), E(d)));
        const R = put(E(`0${r}`), "x", T);
        need(degree(R) < 2);
        return res(R, E(d));
      },
    }),
    spec({
      key: "quotient-equals-remainder",
      format: "객관식",
      difficulty: "응용",
      title: "몫과 나머지가 같은 나눗셈",
      ability: "problem_solving",
      plan: "몫과 나머지를 같은 일차식으로 놓고 한 식으로 묶어 계수를 비교한다.",
      why: "몫의 꼴을 정하고 나머지까지 묶은 식으로 바꾸어 계수를 견주어야 한다.",
      concepts: [2],
      pre: [EXPAND, "m3-02-02-c3"],
      prompt:
        "다항식 $x^3+ax^2+bx@$를 $@$로 나누었을 때의 몫과 나머지가 서로 같을 때, 상수 $a$, $b$에 대하여 $a+b$의 값은?",
      args: [
        [0, 1, 3, 1],
        [1, 2, -2, 3],
        [-1, 3, 2, 1],
        [2, 1, -4, 0],
        [0, -3, 5, 0],
      ],
      make(m, k, h, under) {
        const B = C(1, m, k);
        const D = B.plus(1);
        const all = D.times(X.plus(h));
        const [a, b, d] = [2, 1, 0].map((e) => all.at("x", e).n);
        const slips: [number, string][] = [
          [a + b - 1, "나머지의 일차항을 더하지 않았다."],
          [a - b, "일차항의 계수의 부호를 잘못 보았다."],
          [a + b + h, "몫의 상수항까지 더했다."],
          [a * b, "두 상수의 곱을 구했다."],
          ...[1, -1, 2, -2, 3, -3].map((e): [number, string] => [
            a + b + e,
            "전개한 식의 계수를 잘못 모았다.",
          ]),
        ];
        const once = slips.filter(
          ([v], i) => slips.findIndex(([w]) => w === v) === i,
        );
        return {
          branch: sign(h, "몫의 상수항"),
          slots: [sgn(d), B.tex],
          answer: `$${a + b}$`,
          steps: [
            `$x^3$의 계수가 $1$이므로 몫을 $x+c$라 하면 나머지도 $x+c$이다. 따라서 $x^3+ax^2+bx${sgn(d)}=(${B.tex})(x+c)+x+c=(${D.tex})(x+c)$이다.`,
            `상수항을 비교하면 $${V("c").times(k + 1).tex}=${d}$이므로 $c=${h}$이다. 우변을 전개하면 $${all.tex}$이므로 $a=${a}$, $b=${b}$이고 $a+b=${a + b}$이다.`,
          ],
          wrong: place(
            once.filter(([v]) => v < a + b),
            once.filter(([v]) => v > a + b),
            under,
          ),
        };
      },
      check([s, b]) {
        const D = plus(E(b), n(1));
        const c = int(n(int(s), int(coef(D, "x", 0))));
        const all = plus(times(E(b), poly([1, c])), poly([1, c]));
        const [d, b1, a] = identity(all).map((v) => int(v));
        need(d === int(s));
        return res(a + b1, eq("c", c), eq("a", a), eq("b", b1));
      },
    }),
    spec({
      key: "remainder-from-a-multiple",
      format: "단답형",
      difficulty: "응용",
      title: "나누어떨어지는 식에서 되찾는 나머지",
      ability: "reasoning",
      plan: "나누어떨어진다는 조건을 식으로 쓰고 f(x)에 대하여 정리한다.",
      why: "식을 옮긴 뒤 남은 식의 차수가 충분히 작은지 살펴 정리해야 한다.",
      concepts: [1, 4],
      pre: ["m2-01-07-c3", EXPAND],
      prompt:
        "다항식 $f(x)@$가 $@$로 나누어떨어질 때, $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        ["x^2-5", "2x-1"],
        ["x^2+x+2", "x^2+3x+5"],
        ["x^2-2x+3", "-3x+4"],
        ["x^2+4", "2x^2-x+1"],
        ["x^2-3x-1", "x^2+2x-6"],
      ],
      make(b, g) {
        const [B, G] = [p(b), p(g)];
        const back = G.times(-1);
        const [q, r] = back.div(B);
        const high = G.deg() === 2;
        return {
          branch: high ? "더한 식이 이차식" : "더한 식이 일차식",
          slots: [tail(G), b, b],
          answer: `$${r.tex}$`,
          steps: [
            `$f(x)${tail(G)}=(${b})Q(x)$라 하면 $f(x)=(${b})Q(x)${tail(back)}$이다.`,
            high
              ? `$${back.tex}$는 차수가 $2$이므로 다시 나누면 $${back.tex}=${q.tex}(${b})${tail(r)}$이다. 따라서 $f(x)=(${b})\\{Q(x)${tail(q)}\\}${tail(r)}$이고, 구하는 나머지는 $${r.tex}$이다.`
              : `$${back.tex}$는 나누는 식보다 차수가 작으므로 구하는 나머지는 $${r.tex}$이다.`,
          ],
        };
      },
      check([g, b, c]) {
        need(same(E(b), E(c)));
        const back = scale(E(`0${g}`), -1);
        const [, r] = divide(back, E(b));
        return res(r, back, r);
      },
    }),
    spec({
      key: "remainder-from-given-values",
      format: "단답형",
      difficulty: "응용",
      title: "몫의 값을 함께 쓰는 나머지",
      ability: "problem_solving",
      plan: "두 수를 대입하여 나머지의 두 계수에 대한 식을 세운다.",
      why: "몫의 값까지 써서 연립방정식을 세우고 풀어야 한다.",
      concepts: [1, 2],
      pre: [VALUE, SYSTEM],
      prompt:
        "다항식 $f(x)$를 $(x@)^2$으로 나누었을 때의 몫이 $Q(x)$, 나머지가 $ax+b$이다. $f(@)=@$, $f(@)=@$, $Q(@)=@$일 때, 상수 $a$, $b$에 대하여 $ab$의 값을 구하시오.",
      args: [
        [1, 3, 2, 3, 2],
        [-1, 1, -2, 2, 5],
        [2, 4, 1, -1, 6],
        [-2, -1, 4, 3, 1],
        [3, 1, -1, 4, -5],
      ],
      make(u, w, q, a, b) {
        const [s, t] = [a * u + b, a * w + b];
        const sq = (w - u) ** 2;
        const row = (k: number) => V("a").times(k).plus(V("b")).tex;
        return {
          branch: a * b > 0 ? "두 계수의 부호가 같음" : "두 계수의 부호가 다름",
          slots: [sgn(-u), u, s, w, sq * q + t, w, q],
          answer: `$${a * b}$`,
          steps: [
            `나눗셈의 식은 $f(x)=${lin(u)}^2Q(x)+ax+b$이고, 이 등식은 $x$에 대한 항등식이다.`,
            `$x=${u}$를 대입하면 $${row(u)}=${s}$이다. $x=${w}$를 대입하면 $${sq * q + t}=${sq === 1 ? "" : `${sq}\\times `}${q < 0 && sq !== 1 ? `(${q})` : q}+(${row(w)})$이므로 $${row(w)}=${t}$이다.`,
            `두 식을 연립하여 풀면 $a=${a}$, $b=${b}$이므로 $ab=${a * b}$이다.`,
          ],
        };
      },
      check([u, k, s, w, t, w2, q]) {
        const B = power(E(`x${u}`), 2);
        need(at(B, "x", int(k)) === 0 && int(w) === int(w2));
        const rest = int(t) - at(B, "x", int(w)) * int(q);
        const row = (v: string, r: number) => minus(E(`(${v})a+b`), n(r));
        const [a, b] = ints([row(k, int(s)), row(w, rest)], ["a", "b"]);
        return res(a * b, eq("a", a), eq("b", b), rest);
      },
    }),
    spec({
      key: "difference-of-values-divides",
      format: "서술형",
      difficulty: "응용",
      title: "함숫값을 뺀 식의 나눗셈",
      ability: "reasoning",
      plan: "함숫값을 빼어 상수를 없앤 뒤 계수를 비교하여 몫을 정한다.",
      why: "상수가 사라짐을 확인하고 나누어떨어짐을 식으로 보여야 한다.",
      concepts: [1, 2],
      pre: [VALUE, EXPAND],
      prompt:
        "상수 $c$에 대하여 $f(x)=@+c$일 때, 다항식 $f(x)-f(@)$가 $c$의 값에 관계없이 $@$로 나누어떨어짐을 보이고, 그 몫을 구하시오.",
      args: [
        ["x^3-2x^2+3x", 2],
        ["x^3+x^2-4x", 1],
        ["2x^3-5x", -1],
        ["x^3-3x^2+x", 3],
        ["-x^3+4x^2+2x", -2],
      ],
      make(f, k) {
        const F = p(f);
        const s = value(F, k);
        const G = F.minus(s);
        const T = X.minus(k);
        const [q] = G.div(T);
        const [a, b, d] = [2, 1, 0].map((e) => q.at("x", e).n);
        const cube = F.at("x", 3).n;
        return {
          branch: sign(k, "대입하는 값"),
          slots: [f, k, T.tex],
          answer: `$${q.tex}$`,
          steps: [
            [
              `$x=${k}$를 대입하면 $f(${k})=${s}+c$이다.`,
              `$x=${k}$를 대입하는 식을 세웠다.`,
              `$f(x)$에서 $c$를 뗀 식의 값을 먼저 구해도 된다.`,
              `$f(${k})$에서 $c$를 빠뜨렸다.`,
            ],
            [
              `따라서 $f(x)-f(${k})=${G.tex}$이고, 이 식에는 $c$가 없다.`,
              `두 식을 빼어 $c$가 없어짐을 보였다.`,
              `상수만 다른 두 식은 같은 차를 준다고 설명해도 된다.`,
              `$f(${k})$를 뺄 때 부호를 잘못 썼다.`,
            ],
            `$${G.tex}=(${T.tex})(${cube === 1 ? "" : cube === -1 ? "-" : cube}x^2+px+q)$로 놓으면 $x^2$의 계수에서 $p${sgn(-k * a)}=${G.at("x", 2).n}$, $x$의 계수에서 $q${V("p").times(-k).tex.startsWith("-") ? "" : "+"}${V("p").times(-k).tex}=${G.at("x", 1).n}$이다.`,
            [
              `두 식에서 $p=${b}$, $q=${d}$이고, 이때 상수항도 $${-k}\\times ${d < 0 ? `(${d})` : d}=${-k * d}$로 서로 같다. 따라서 $f(x)-f(${k})=(${T.tex})(${q.tex})$이다.`,
              `두 계수를 비교하여 $p$나 $q$를 구하였다.`,
              `조립제법으로 나누어 나머지가 $0$임을 보여도 된다.`,
              `상수항이 서로 같은지 확인하지 않았다.`,
            ],
            `그러므로 $f(x)-f(${k})$는 $c$의 값에 관계없이 $${T.tex}$로 나누어떨어지고, 몫은 $${q.tex}$이다.`,
          ],
        };
      },
      check([f, k, t]) {
        const F = plus(E(f), E("c"));
        const v = int(k);
        need(at(E(t), "x", v) === 0);
        const s = put(F, "x", v);
        const G = minus(F, s);
        need(isNil(coef(G, "c", 1)));
        const [q, r] = divide(G, E(t));
        need(isNil(r));
        const [d, b] = identity(q).map((c) => int(c));
        return res(q, eq(`f(${v})`, s), G, [eq("p", b), eq("q", d)]);
      },
    }),
    spec({
      key: "dividend-from-one-value",
      format: "서술형",
      difficulty: "응용",
      title: "함숫값 하나로 완성하는 삼차식",
      ability: "problem_solving",
      plan: "나눗셈의 식에 수를 대입하여 몫을 정한 뒤 전개한다.",
      why: "몫의 미지수를 대입으로 구하고 전개까지 이어야 한다.",
      concepts: [1, 2],
      pre: [VALUE, EXPAND],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $x+a$, 나머지가 $@$이고 $f(@)=@$이다. 상수 $a$의 값과 다항식 $f(x)$를 구하고, 그 과정을 서술하시오.",
      args: [
        ["x^2+3x", "2x+1", 1, 2],
        ["x^2-2", "x-3", 2, -1],
        ["x^2+x+1", "-x+4", -2, 3],
        ["x^2-x+3", "3x-2", 1, -4],
        ["x^2+4", "-2x+5", -1, 2],
      ],
      make(b, r, v, a) {
        const [B, R, Q] = [p(b), p(r), X.plus(a)];
        const F = B.times(Q).plus(R);
        const [bv, rv, fv] = [value(B, v), value(R, v), value(F, v)];
        return {
          branch: sign(a, "몫의 상수항"),
          slots: [b, r, v, fv],
          answer: `$a=${a}$, $f(x)=${F.tex}$`,
          steps: [
            [
              `나눗셈의 식은 $f(x)=(${b})(x+a)${tail(R)}$이다.`,
              `나누는 식과 몫의 곱에 나머지를 더하는 꼴로 썼다.`,
              `전개한 식을 먼저 구한 뒤 대입해도 된다.`,
              `나머지를 더하지 않았다.`,
            ],
            [
              `이 등식은 $x$에 대한 항등식이므로 $x=${v}$를 대입하면 $${fv}=${bv}(${v}+a)${sgn(rv)}$이다.`,
              `나누는 식이나 나머지의 값 가운데 하나를 바르게 구하였다.`,
              `전개한 식에 $x=${v}$를 대입해도 된다.`,
              `나머지에는 $x=${v}$를 대입하지 않았다.`,
            ],
            [
              `$${bv}(${v}+a)=${fv - rv}$에서 $${v}+a=${v + a}$이므로 $a=${a}$이다.`,
              `나머지의 값을 옮겨 몫의 값을 구하는 식을 세웠다.`,
              `괄호를 풀어 $a$에 대한 일차방정식을 풀어도 된다.`,
              `옮긴 수의 부호를 바꾸지 않았다.`,
            ],
            `따라서 $f(x)=(${b})(${Q.tex})${tail(R)}$이다.`,
            `이를 전개하여 정리하면 $f(x)=${F.tex}$이다.`,
          ],
        };
      },
      check([b, r, v, f]) {
        const all = plus(times(E(b), E("x+a")), E(r));
        const k = int(v);
        const [a] = ints([minus(put(all, "x", k), E(f))], ["a"]);
        const F = put(all, "a", a);
        return res(
          `$a=${a}$, $f(x)=${show(F).slice(1, -1)}$`,
          eq("f(x)", all),
          [eq("x", k), int(f)],
          eq("a", a),
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "divisor-that-contains-a-factor",
      format: "객관식",
      difficulty: "심화하",
      title: "나누는 식의 인수로 다시 나눈 나머지",
      ability: "reasoning",
      plan: "사차식이 이차식의 배수임을 확인하고 주어진 나머지를 이차식으로 나눈다.",
      why: "두 나누는 식의 배수 관계를 알아내고 한 식을 다른 나눗셈의 식으로 고쳐야 한다.",
      concepts: [3],
      pre: [EXPAND, "m3-02-02-c3"],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$일 때, $f(x)$를 $@$로 나누었을 때의 나머지는?",
      args: [
        ["x^2+x+1", "x^2-x+1", 1, 2, 3, -1],
        ["x^2+2", "x^2-3", 2, -1, 1, 4],
        ["x^2-x+2", "x^2+x+2", 1, -3, -2, 5],
        ["x^2+1", "x^2+2x-1", -1, 2, 4, 3],
        ["x^2+2x+3", "x^2-2x+3", 1, 1, -1, -6],
      ],
      make(b, c, u, w, a, d) {
        const [B, D] = [p(b), p(c)];
        const [q, r] = [C(u, w), C(a, d)];
        const all = B.times(D);
        const R = B.times(q).plus(r);
        const low = R.at("x", 1).times(X).plus(R.at("x", 0));
        return {
          branch: B.at("x", 1).zero
            ? "나누는 이차식에 일차항이 없음"
            : "나누는 이차식에 일차항이 있음",
          slots: [all.tex, R.tex, b],
          answer: `$${r.tex}$`,
          steps: [
            `$${all.tex}=(${b})(${c})$이므로 $f(x)=(${b})(${c})Q(x)${tail(R)}$으로 쓸 수 있다.`,
            `앞의 항은 $${b}$로 나누어떨어지므로 $${R.tex}$을 $${b}$로 나눈 나머지만 구하면 된다. 이 식을 나누면 몫은 $${q.tex}$, 나머지는 $${r.tex}$이다.`,
            `따라서 $f(x)=(${b})\\{(${c})Q(x)${tail(q)}\\}${tail(r)}$이고, 구하는 나머지는 $${r.tex}$이다.`,
          ],
          wrong: [
            [low.tex, "높은 차수의 항을 지우고 남은 식을 답했다."],
            [q.tex, "나눗셈의 몫을 답했다."],
            [r.times(-1).tex, "나머지의 부호를 반대로 썼다."],
            [r.plus(q).tex, "몫과 나머지를 더했다."],
            [C(a, -d).tex, "상수항의 부호를 잘못 썼다."],
            [r.plus(1).tex, "상수항을 잘못 계산했다."],
          ],
        };
      },
      check([all, r, b]) {
        const B = E(b);
        need(isNil(divide(E(all), B)[1]) && degree(E(r)) < degree(E(all)));
        const [q, s] = divide(E(r), B);
        return res(s, q, E(r), E(all));
      },
    }),
    spec({
      key: "remainder-free-of-a-parameter",
      format: "객관식",
      difficulty: "심화하",
      title: "문자의 값에 관계없이 일정한 나머지",
      ability: "problem_solving",
      plan: "문자가 든 항을 따로 묶어 그 부분이 나누어떨어질 조건을 찾는다.",
      why: "나누어지는 식을 두 부분으로 갈라 문자가 든 부분만 배수가 되게 해야 한다.",
      concepts: [1, 4],
      pre: [EXPAND, EQUATION],
      prompt:
        "다항식 $x^3+kx^2+(ak@)x+bk@$를 $@$로 나누었을 때의 나머지가 실수 $k$의 값에 관계없이 항상 $cx+d$일 때, 상수 $a$, $b$, $c$, $d$에 대하여 $a+b+c+d$의 값은?",
      args: [
        [2, 3, 1, 5],
        [1, -2, 4, -1],
        [-1, 3, -2, 6],
        [3, 1, 5, 2],
        [-2, -1, 3, 4],
      ],
      make(m, k, s, t) {
        const B = C(1, m, k);
        const F = C(1, 0, s, t);
        const [q, r] = F.div(B);
        const [c, d] = [r.at("x", 1).n, r.at("x", 0).n];
        const sum = m + k + c + d;
        return {
          branch: sign(k, "나누는 식의 상수항"),
          slots: [sgn(s), sgn(t), B.tex],
          answer: `$${sum}$`,
          steps: [
            `$k$가 든 항을 묶으면 주어진 식은 $${F.tex}+k(x^2+ax+b)$이다.`,
            `$k$의 값에 관계없이 나머지가 같으려면 $x^2+ax+b$를 $${B.tex}$로 나눈 나머지가 $0$이어야 한다. 두 식은 모두 $x^2$의 계수가 $1$인 이차식이므로 서로 같고, $a=${m}$, $b=${k}$이다.`,
            `이때 나머지는 $${F.tex}$를 $${B.tex}$로 나눈 나머지와 같다. $${F.tex}=(${B.tex})(${q.tex})${tail(r)}$이므로 $c=${c}$, $d=${d}$이고 $a+b+c+d=${sum}$이다.`,
          ],
          wrong: [
            [m + k, "$a$와 $b$의 합만 구했다."],
            [c + d, "$c$와 $d$의 합만 구했다."],
            [c + d - m - k, "두 상수의 합을 더하지 않고 뺐다."],
            [m + k + s + t, "나누지 않은 식의 계수를 그대로 더했다."],
            ...near(sum, "나머지를 구하는 계산을 잘못했다."),
          ],
        };
      },
      check([s, t, b]) {
        const f = E(`x^3+kx^2+(ak${s})x+bk${t}`);
        const q = E("x+hk+m");
        const rest = minus(f, plus(times(E(b), q), E("cx+d")));
        const [a, b1, c, d] = ints(cells(rest, ["x", "k"]), [
          "a",
          "b",
          "c",
          "d",
          "h",
          "m",
        ]);
        return res(
          a + b1 + c + d,
          eq("a", a),
          eq("b", b1),
          eq("c", c),
          eq("d", d),
        );
      },
    }),
    spec({
      key: "quartic-without-odd-terms",
      format: "단답형",
      difficulty: "심화하",
      title: "홀수 차수의 항이 없는 사차식의 몫",
      ability: "reasoning",
      plan: "몫을 이차식으로 놓고 없는 항의 계수가 0임을 이용한다.",
      why: "보이지 않는 두 항의 계수를 조건으로 읽어 몫을 먼저 정해야 한다.",
      concepts: [2],
      pre: [EXPAND, SYSTEM],
      prompt:
        "두 상수 $a$, $b$에 대하여 다항식 $x^4+ax^2+b$가 $@$로 나누어떨어질 때의 몫을 $Q(x)$라 할 때, $a+Q(@)$의 값을 구하시오.",
      args: [
        [2, 3, 2],
        [-1, 4, 3],
        [3, -2, 1],
        [-4, 1, -1],
        [1, 5, -2],
      ],
      make(m, k, v) {
        const [B, Q] = [C(1, m, k), C(1, -m, k)];
        const a = 2 * k - m * m;
        const r = a + value(Q, v);
        const mid = V("d").times(m).plus(V("c").times(k));
        return {
          branch: sign(m, "나누는 식의 일차항의 계수"),
          slots: [B.tex, v],
          answer: `$${r}$`,
          steps: [
            `$Q(x)=x^2+cx+d$로 놓으면 $x^4+ax^2+b=(${B.tex})(x^2+cx+d)$이고, 이 등식은 $x$에 대한 항등식이다.`,
            `좌변에는 $x^3$의 항과 $x$의 항이 없으므로 $c${sgn(m)}=0$, $${mid.tex}=0$이다. 두 식에서 $c=${-m}$, $d=${k}$이므로 $Q(x)=${Q.tex}$이다.`,
            `$x^2$의 계수를 비교하면 $a=d${V("c").times(m).tex.startsWith("-") ? "" : "+"}${V("c").times(m).tex}${sgn(k)}=${a}$이고 $Q(${v})=${value(Q, v)}$이므로 $a+Q(${v})=${r}$이다.`,
          ],
        };
      },
      check([b, v]) {
        const f = minus(times(E(b), E("x^2+cx+d")), E("x^4+ax^2+b"));
        const [a, , c, d] = ints(identity(f), ["a", "b", "c", "d"]);
        const Q = poly([1, c, d]);
        const q = at(Q, "x", int(v));
        return res(a + q, eq("a", a), eq("c", c), eq("d", d), eq(`Q(${v})`, q));
      },
    }),
    spec({
      key: "product-with-the-reflected-polynomial",
      format: "단답형",
      difficulty: "심화하",
      title: "부호를 바꾼 식과의 곱의 나머지",
      ability: "problem_solving",
      plan: "x 대신 -x를 대입한 나눗셈의 식을 얻고 두 나머지의 곱을 다시 나눈다.",
      why: "나누는 식이 바뀌지 않음을 알아보고 곱의 나머지를 두 단계로 구해야 한다.",
      concepts: [1, 4],
      pre: ["m3-02-01-c5", PUT],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$일 때, $f(x)f(-x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [3, 2, 1],
        [-2, 1, 4],
        [5, 1, -3],
        [-1, 3, 2],
        [2, -3, 5],
      ],
      make(m, a, b) {
        const B = C(1, 0, -m);
        const [R, S] = [C(a, b), C(-a, b)];
        const all = R.times(S);
        const r = b * b - a * a * m;
        return {
          branch: sign(-m, "나누는 식의 상수항"),
          slots: [B.tex, R.tex, B.tex],
          answer: `$${r}$`,
          steps: [
            `$f(x)=(${B.tex})Q(x)${tail(R)}$이라 하고 $x$ 대신 $-x$를 대입하면 $(-x)^2=x^2$이므로 $f(-x)=(${B.tex})Q(-x)${tail(S)}$이다.`,
            `두 식을 곱하면 $(${R.tex})(${S.tex})$를 뺀 모든 항에 $${B.tex}$가 곱해져 있으므로, 구하는 나머지는 $(${R.tex})(${S.tex})=${all.tex}$을 $${B.tex}$로 나눈 나머지와 같다.`,
            `$${all.tex}=${-a * a}(${B.tex})${sgn(r)}$이므로 구하는 나머지는 $${r}$이다.`,
          ],
        };
      },
      check([b, r, c]) {
        const B = E(b);
        const flip = (s: Sum) => put(s, "x", scale(x, -1));
        need(same(B, E(c)) && same(flip(B), B));
        const all = times(E(r), flip(E(r)));
        const [, s] = divide(all, B);
        return res(
          s,
          all,
          eq("f(-x)", E(`(${b})Q(-x)+${show(flip(E(r))).slice(1, -1)}`)),
        );
      },
    }),
    spec({
      key: "multiplier-that-acts-like-a-number",
      format: "서술형",
      difficulty: "심화하",
      title: "곱하는 식을 수로 바꾸는 나머지",
      ability: "reasoning",
      plan: "곱하는 식을 나누는 식으로 먼저 나누어 상수만 남긴다.",
      why: "곱하는 식의 나머지가 상수임을 찾아 곱 전체의 나머지로 이어야 한다.",
      concepts: [3, 4],
      pre: [EXPAND, "m3-02-02-c3"],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. 다항식 $(@)f(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
      args: [
        ["x^2+2", 1, 1, 3, "3x+1"],
        ["x^2-x+1", 1, 2, -2, "x-4"],
        ["x^2+3x-1", 0, 1, 4, "2x-3"],
        ["x^2-3", 2, -1, 5, "-x+2"],
        ["x^2+x+4", 1, -1, -3, "2x+5"],
      ],
      make(b, c, d, k, r) {
        const [B, N, R] = [p(b), C(c, d), p(r)];
        const M = B.times(N).plus(k);
        const out = R.times(k);
        const one = N.eq(1);
        return {
          branch: sign(k, "곱하는 식의 나머지"),
          slots: [b, r, M.tex, b],
          answer: `$${out.tex}$`,
          steps: [
            [
              `$f(x)$를 $${b}$로 나누었을 때의 몫을 $Q(x)$라 하면 $f(x)=(${b})Q(x)${tail(R)}$이다.`,
              `몫을 문자로 놓고 나눗셈의 식을 썼다.`,
              `곱의 나머지는 나머지끼리 곱하여 구한다고 먼저 밝혀도 된다.`,
              `나머지를 빼는 꼴로 썼다.`,
            ],
            [
              `곱하는 식을 $${b}$로 나누면 $${M.tex}=${one ? `(${b})` : `(${b})(${N.tex})`}${sgn(k)}$이므로 나머지는 $${k}$이다.`,
              `곱하는 식을 $${b}$로 나누는 식을 세웠다.`,
              `곱하는 식에서 $${b}$의 배수를 차례로 빼어도 된다.`,
              `곱하는 식을 나눌 때 몫의 상수항을 잘못 구하였다.`,
            ],
            `따라서 $(${M.tex})f(x)=(${b})${one ? "" : `(${N.tex})`}f(x)${k === 1 ? "+" : k === -1 ? "-" : sgn(k)}f(x)$이고, 앞의 항은 $${b}$로 나누어떨어진다.`,
            [
              `남은 $${k}f(x)=${k}(${b})Q(x)${sgn(k)}(${r})$에서 앞의 항도 나누어떨어지므로 나머지는 $${k}(${r})=${out.tex}$이다.`,
              `$f(x)$의 나머지에 상수 $${k}$를 곱하였다.`,
              `$(${k})(${r})$의 차수가 $1$ 이하임을 확인하고 바로 답해도 된다.`,
              `나머지에 $${k}$를 곱하지 않고 더하였다.`,
            ],
            `$${out.tex}$는 나누는 식보다 차수가 작으므로 구하는 나머지이다.`,
          ],
        };
      },
      check([b, r, m, c]) {
        need(same(E(b), E(c)));
        const k = divide(E(m), E(b))[1];
        need(degree(k) === 0);
        const out = divide(times(E(m), E(r)), E(b))[1];
        need(same(out, times(k, E(r))));
        return res(out, eq("f(x)", E(`(${b})Q(x)+(${r})`)), [E(m), k], out);
      },
    }),
    spec({
      key: "remainder-of-even-or-odd-polynomial",
      format: "서술형",
      difficulty: "심화하",
      title: "부호를 바꾼 조건이 정하는 나머지",
      ability: "reasoning",
      plan: "x 대신 -x를 대입한 나눗셈의 식을 견주어 나머지의 한 계수를 없앤다.",
      why: "나머지가 하나뿐이라는 성질로 두 식의 나머지를 견주는 생각이 필요하다.",
      concepts: [1, 2],
      pre: [PUT, VALUE],
      prompt:
        "다항식 $f(x)$가 모든 실수 $x$에 대하여 $f(-x)=@$를 만족시키고 $f(@)=@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
      args: [
        [2, 7, 1],
        [3, -6, -1],
        [1, -4, 1],
        [2, 10, -1],
        [4, 3, 1],
      ],
      make(k, v, e) {
        const even = e > 0;
        const B = C(1, 0, -k * k);
        const r = even ? P.num(v) : X.times(v / k);
        const ka = V("a").times(k).tex;
        return {
          branch: even
            ? "부호를 바꾸어도 같은 식"
            : "부호를 바꾸면 부호만 바뀌는 식",
          slots: [even ? "f(x)" : "-f(x)", k, v, B.tex],
          answer: `$${r.tex}$`,
          steps: [
            [
              `몫을 $Q(x)$, 나머지를 $ax+b$라 하면 $f(x)=(${B.tex})Q(x)+ax+b$이다.`,
              `나머지를 일차 이하의 식으로 놓았다.`,
              `$x=${k}$와 $x=${-k}$를 대입하여 두 식을 세워도 된다.`,
              `나머지를 처음부터 상수로 놓았다.`,
            ],
            [
              `$x$ 대신 $-x$를 대입하면 $f(-x)=(${B.tex})Q(-x)-ax+b$이므로 $f(-x)$를 $${B.tex}$로 나눈 나머지는 $-ax+b$이다.`,
              `나누는 식이 바뀌지 않음을 이용하였다.`,
              `$f(-x)$의 값에 $x=${k}$를 대입해도 된다.`,
              `나머지의 상수항까지 부호를 바꾸었다.`,
            ],
            even
              ? [
                  `$f(-x)=f(x)$이고 나머지는 하나로 정해지므로 $-ax+b=ax+b$이다. 이 등식은 $x$에 대한 항등식이므로 $a=0$이다.`,
                  `두 나머지가 서로 같음을 썼다.`,
                  `$f(${k})=f(${-k})$에서 $a$의 값을 구해도 된다.`,
                  `나머지가 같아야 하는 까닭을 쓰지 않고 $a=0$이라 하였다.`,
                ]
              : [
                  `$-f(x)$를 $${B.tex}$로 나눈 나머지는 $-ax-b$이다. $f(-x)=-f(x)$이고 나머지는 하나로 정해지므로 $-ax+b=-ax-b$이고 $b=0$이다.`,
                  `$-f(x)$의 나머지를 구하여 견주었다.`,
                  `$f(${-k})=-f(${k})$에서 $b$의 값을 구해도 된다.`,
                  `$-f(x)$의 나머지를 $ax+b$로 보았다.`,
                ],
            `처음 식에 $x=${k}$를 대입하면 $${B.tex}$의 값이 $0$이므로 $f(${k})=${ka}+b=${v}$이다.`,
            even
              ? `$a=0$이므로 $b=${v}$이고, 구하는 나머지는 $${v}$이다.`
              : `$b=0$이므로 $a=${v / k}$이고, 구하는 나머지는 $${r.tex}$이다.`,
          ],
        };
      },
      check([g, k, v, b]) {
        const e = g === "f(x)" ? 1 : g === "-f(x)" ? -1 : 0;
        const [c, w] = [int(k), int(v)];
        const B = E(b);
        need(e !== 0 && at(B, "x", c) === 0 && at(B, "x", -c) === 0);
        // f(c)=w, f(-c)=ew에서 나머지 ax+b를 정한다.
        const [a, d] = ints(
          [minus(E(`(${c})a+b`), n(w)), minus(E(`(${-c})a+b`), n(e * w))],
          ["a", "b"],
        );
        return res(
          poly([a, d]),
          E(`(${b})Q(x)+ax+b`),
          E("-ax+b"),
          e > 0 ? eq("a", a) : eq("b", d),
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "count-exponents-that-divide",
      format: "객관식",
      difficulty: "심화중",
      title: "나누어떨어지게 하는 지수의 개수",
      ability: "problem_solving",
      plan: "거듭제곱의 나머지가 되풀이됨을 보이고 조건에 맞는 지수를 센다.",
      why: "나머지가 되풀이되는 까닭을 찾고 지수를 경우로 나누어 세어야 한다.",
      concepts: [3, 4],
      pre: [EXPAND, "m1-01-01-c5"],
      prompt:
        "다항식 $x^n@$가 $@$로 나누어떨어지도록 하는 $@$ 이하의 자연수 $n$의 개수는?",
      args: [
        [1, 3, 2, 30, 1],
        [0, 4, 3, 50, 3],
        [-1, 6, 2, 40, 0],
        [1, 3, 1, 25, 2],
        [-1, 6, 4, 50, 4],
      ],
      make(m, T, j, N, front) {
        const B = C(1, m, 1);
        const rest = (e: number) => X.pow(e).div(B)[1];
        const G = rest(j).times(-1);
        const count = Math.floor((N - j) / T) + 1;
        const [q] = X.pow(T).minus(1).div(B);
        const last = j + T * (count - 1);
        return {
          branch: `나머지가 ${T}개씩 되풀이됨`,
          slots: [tail(G), B.tex, N],
          answer: `$${count}$`,
          steps: [
            `$x^${T}-1=(${B.tex})(${q.tex})$이므로 $x^${T}$을 $${B.tex}$로 나눈 나머지는 $1$이다. 또 $x^{n+${T}}-x^n=x^n(x^${T}-1)$도 $${B.tex}$로 나누어떨어지므로 $x^n$의 나머지는 $n$의 값이 $${T}$ 커질 때마다 되풀이된다.`,
            `$n$이 $1$부터 $${T}$까지일 때 $x^n$을 $${B.tex}$로 나눈 나머지는 차례로 ${list(range(1, T).map((e) => rest(e).tex))}이다.`,
            `$x^n${tail(G)}$가 나누어떨어지려면 $x^n$의 나머지가 $${rest(j).tex}$이어야 한다. 따라서 $n\\leq ${N}$에서 $n$의 값은 $${j}, ${j + T}, ${j + 2 * T}, \\cdots, ${last}$이고, 그 개수는 $${count}$이다.`,
          ],
          wrong: place(
            [
              [count - 1, "처음 값이나 마지막 값을 빠뜨렸다."],
              [count - 2, "처음 값과 마지막 값을 모두 빠뜨렸다."],
              [count - 3, "되풀이되는 묶음의 수를 잘못 나누었다."],
              [count - 4, "되풀이되는 묶음의 수를 잘못 나누었다."],
            ],
            [
              [count + 1, "범위를 벗어난 값을 하나 더 세었다."],
              [count + 2, "범위를 벗어난 값까지 세었다."],
              [2 * count, "부호가 반대인 나머지도 함께 세었다."],
              [N, "모든 자연수에서 나누어떨어진다고 보았다."],
            ],
            front,
          ),
        };
      },
      check([g, b, N]) {
        const [B, G] = [E(b), E(`0${g}`)];
        let r = n(1);
        const rests: Sum[] = [];
        const hits = range(1, int(N)).filter(() => {
          r = divide(times(r, x), B)[1];
          rests.push(r);
          return isNil(divide(plus(r, G), B)[1]);
        });
        const T = rests.findIndex((s) => same(s, n(1))) + 1;
        need(T > 0 && hits.length > 0);
        return res(
          hits.length,
          ...rests.slice(0, T),
          hits[hits.length - 1],
          int(N),
        );
      },
    }),
    spec({
      key: "square-divided-by-a-shifted-polynomial",
      format: "객관식",
      difficulty: "심화중",
      title: "자신의 제곱을 나눈 나머지",
      ability: "reasoning",
      plan: "합과 차의 곱으로 제곱을 고쳐 쓰고 남은 이차항을 한 번 더 나눈다.",
      why: "전개하지 않고 곱셈공식으로 나눗셈의 식을 만든 뒤 계수를 비교해야 한다.",
      concepts: [2, 4],
      pre: ["m3-02-01-c5", EXPAND, EQUATION],
      prompt:
        "이차식 $f(x)=x^2+ax+b$에 대하여 $\\{f(x)\\}^2$을 $f(x)@$로 나누었을 때의 나머지가 $@$일 때, $f(@)$의 값은? (단, $a$, $b$는 상수이다.)",
      args: [
        [1, -4, 2, 3],
        [2, 1, -3, 1],
        [-1, 3, 1, 2],
        [1, 2, -5, -1],
        [-2, 5, 1, 1],
      ],
      make(k, a, b, v) {
        const K = X.times(k);
        const F = C(1, a, b);
        const sq = k * k;
        const R = C(a + k, b).times(-sq);
        const r = value(F, v);
        const w = (h: P) => value(h, v);
        const g = `f(x)${tail(K)}`;
        const one = V("a").plus(k).times(-sq);
        const two = V("b").times(-sq);
        return {
          branch: sign(k, "더한 일차항의 계수"),
          slots: [tail(K), R.tex, v],
          answer: `$${r}$`,
          steps: [
            `합과 차의 곱을 이용하면 $\\{f(x)\\}^2=\\{${g}\\}\\{f(x)${tail(K.times(-1))}\\}+${X.pow(2).times(sq).tex}$이다.`,
            `$${g}=x^2+(a${sgn(k)})x+b$이므로 $x^2=\\{${g}\\}-(a${sgn(k)})x-b$이다. 이를 대입하면 $\\{f(x)\\}^2=\\{${g}\\}\\{f(x)${tail(K.times(-1))}${sgn(sq)}\\}+(${one.tex})x${tail(two)}$이므로 나머지는 $(${one.tex})x${tail(two)}$이다.`,
            `주어진 나머지와 계수를 비교하면 $${one.tex}=${R.at("x", 1).n}$, $${two.tex}=${R.at("x", 0).n}$이므로 $a=${a}$, $b=${b}$이다. 따라서 $f(x)=${F.tex}$이고 $f(${v})=${r}$이다.`,
          ],
          wrong: [
            [w(C(1, a + k, b)), "나누는 식의 일차항의 계수를 답했다."],
            [w(C(1, a, -b)), "상수항을 비교할 때 부호를 잘못 보았다."],
            [w(C(1, -a, b)), "일차항의 계수를 비교할 때 부호를 잘못 보았다."],
            ...near(r, "값을 대입하는 계산을 잘못했다."),
          ],
        };
      },
      check([k, r, v]) {
        const [f, K] = [E("x^2+ax+b"), E(`0${k}`)];
        const c = int(coef(K, "x", 1));
        const rest = minus(
          power(f, 2),
          times(plus(f, K), plus(minus(f, K), n(c * c))),
        );
        need(degree(rest) === 1);
        const [a, b] = ints(identity(minus(rest, E(r))), ["a", "b"]);
        const F = poly([1, a, b]);
        const R = divide(power(F, 2), plus(F, K))[1];
        need(same(R, E(r)));
        const w = at(F, "x", int(v));
        return res(w, eq("a", a), eq("b", b), eq("f(x)", F), eq(`f(${v})`, w));
      },
    }),
    spec({
      key: "sum-of-squares-from-sum-and-product",
      format: "단답형",
      difficulty: "심화중",
      title: "합과 곱의 나머지로 구하는 제곱의 합의 나머지",
      ability: "problem_solving",
      plan: "곱셈공식의 변형으로 제곱의 합을 고치고 나머지끼리 계산한다.",
      why: "곱셈공식의 변형과 나머지의 계산을 함께 쓰고 넘치는 차수를 다시 낮추어야 한다.",
      concepts: [4],
      pre: ["m3-02-01-c9", EXPAND],
      prompt:
        "두 다항식 $f(x)$, $g(x)$에 대하여 $f(x)+g(x)$를 $@$로 나누었을 때의 나머지는 $@$이고, $f(x)g(x)$를 $@$로 나누었을 때의 나머지는 $@$이다. $\\{f(x)\\}^2+\\{g(x)\\}^2$을 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [1, "x+2", "x-1"],
        [-2, "x+3", "2x-1"],
        [3, "2x+1", "-x+2"],
        [-1, "x-4", "x+3"],
        [2, "3x-1", "-x+2"],
      ],
      make(m, u, v) {
        const B = C(1, 0, m);
        const [U, W] = [p(u), p(v)];
        const s = U.plus(W);
        const t = U.times(W).div(B)[1];
        const sq = s.pow(2);
        const [q, r] = sq.div(B);
        const out = r.minus(t.times(2));
        return {
          branch: sign(m, "나누는 식의 상수항"),
          slots: [B.tex, s.tex, B.tex, t.tex, B.tex],
          answer: `$${out.tex}$`,
          steps: [
            `$\\{f(x)\\}^2+\\{g(x)\\}^2=\\{f(x)+g(x)\\}^2-2f(x)g(x)$이다.`,
            `$f(x)+g(x)$는 $${B.tex}$의 배수에 $${s.tex}$를 더한 식이므로 그 제곱의 나머지는 $(${s.tex})^2$의 나머지와 같다. $(${s.tex})^2=${sq.tex}=${q.tex}(${B.tex})${tail(r)}$이므로 이 나머지는 $${r.tex}$이다.`,
            `$2f(x)g(x)$의 나머지는 $2(${t.tex})=${t.times(2).tex}$이다. 따라서 구하는 나머지는 $${r.tex}-(${t.times(2).tex})=${out.tex}$이다.`,
          ],
        };
      },
      check([b, s, b2, t, b3]) {
        const B = E(b);
        need(same(B, E(b2)) && same(B, E(b3)));
        const r = divide(power(E(s), 2), B)[1];
        const out = divide(minus(power(E(s), 2), scale(E(t), 2)), B)[1];
        return res(out, r, scale(E(t), 2), out);
      },
    }),
    spec({
      key: "quotient-is-the-square-of-the-remainder",
      format: "단답형",
      difficulty: "심화중",
      title: "몫이 나머지의 제곱인 사차식",
      ability: "reasoning",
      plan: "나머지를 일차식으로 놓고 두 계수를 비교하여 두 경우를 나눈다.",
      why: "제곱에서 나오는 두 부호를 모두 살펴 두 사차식을 찾아야 한다.",
      concepts: [2],
      pre: ["m3-01-01-c1", EXPAND],
      prompt:
        "$x^4$의 계수가 $1$이고 $x^3$의 계수가 $@$인 사차식 $f(x)$를 $@$로 나누었을 때의 몫이 나머지의 제곱과 같다. 가능한 $f(@)$의 값을 모두 구하시오.",
      args: [
        [2, 1, 1],
        [-3, 2, 1],
        [1, -2, 3],
        [-1, 3, 2],
        [4, -1, -2],
      ],
      make(a, m, v) {
        const B = C(1, 0, m);
        const R = X.plus(a);
        const [bv, rv] = [value(B, v), value(R, v)];
        const [s, t] = [bv * rv * rv + rv, bv * rv * rv - rv];
        const out = [s, t].sort((i, j) => i - j);
        return {
          branch: sign(a, "나머지의 상수항"),
          slots: [2 * a, B.tex, v],
          answer: list(out),
          steps: [
            `$f(x)$가 사차식이고 나누는 식이 이차식이므로 몫은 이차식이다. 몫이 나머지의 제곱이므로 나머지는 일차식이고, $px+q$로 놓으면 $f(x)=(${B.tex})(px+q)^2+px+q$이다.`,
            `$x^4$의 계수에서 $p^2=1$, $x^3$의 계수에서 $2pq=${2 * a}$이다. $p=1$이면 $q=${a}$이고, $p=-1$이면 $q=${-a}$이므로 나머지는 $${R.tex}$ 또는 $${R.times(-1).tex}$이다.`,
            `두 경우 모두 몫은 $(${R.tex})^2$이다. $x=${v}$를 대입하면 $f(${v})=${bv * rv * rv}${sgn(rv)}=${s}$ 또는 $f(${v})=${bv * rv * rv}${sgn(-rv)}=${t}$이다.`,
          ],
        };
      },
      check([a, b, v]) {
        const c = int(a);
        const k = int(v);
        const found = [1, -1].map((s) => {
          const R = poly([s, int(n(c, 2 * s))]);
          const f = plus(times(E(b), power(R, 2)), R);
          need(int(coef(f, "x", 4)) === 1 && int(coef(f, "x", 3)) === c);
          need(degree(R) < degree(E(b)));
          return { R, w: at(f, "x", k) };
        });
        return res(
          found.map(({ w }) => `$${w}$`).join(", "),
          ...found.flatMap(({ R, w }) => [R, eq(`f(${k})`, w)]),
          eq("2pq", c),
        );
      },
    }),
    spec({
      key: "cubic-divisible-by-some-square",
      format: "서술형",
      difficulty: "심화중",
      title: "어떤 일차식의 제곱으로 나누어떨어지는 삼차식",
      ability: "problem_solving",
      plan: "몫을 놓고 계수를 비교하여 k에 대한 이차방정식을 세운다.",
      why: "항등식의 계수 비교와 이차방정식을 이어 두 경우를 모두 찾아야 한다.",
      concepts: [2],
      pre: [EXPAND, "m3-03-01-c5"],
      prompt:
        "다항식 $x^3@x^2@x+c$가 어떤 실수 $k$에 대하여 $(x-k)^2$으로 나누어떨어질 때, 가능한 상수 $c$의 값을 모두 구하고, 그 과정을 서술하시오.",
      args: [
        [2, -4],
        [1, -3],
        [-1, 3],
        [2, 4],
        [-1, -5],
      ],
      make(i, j) {
        const s = (-3 * (i + j)) / 2;
        const a = 3 * i * j;
        const rows = [i, j].map((k) => ({
          k,
          m: s + 2 * k,
          c: k * k * (s + 2 * k),
        }));
        const out = rows.map((r) => r.c).sort((u, v) => u - v);
        const eqn = P.coef([3, 2 * s, a], "k");
        return {
          branch: i * j > 0 ? "두 경우의 부호가 같음" : "두 경우의 부호가 다름",
          slots: [sgn(s), sgn(a)],
          answer: list(out),
          steps: [
            [
              `$x^3$의 계수가 $1$이므로 몫을 $x+m$으로 놓으면 $x^3${sgn(s)}x^2${sgn(a)}x+c=(x-k)^2(x+m)$이다. 우변을 전개하면 $x^3+(m-2k)x^2+(k^2-2km)x+k^2m$이다.`,
              `몫을 일차식으로 놓고 나누어떨어지는 식을 세웠다.`,
              `$x-k$로 조립제법을 두 번 써서 두 나머지를 $0$으로 놓아도 된다.`,
              `몫의 일차항의 계수를 미지수로만 두고 정하지 않았다.`,
            ],
            [
              `$x^2$의 계수를 비교하면 $m-2k=${s}$이므로 $m=2k${sgn(s)}$이다. $x$의 계수를 비교하면 $k^2-2k(2k${sgn(s)})=${a}$이고, 정리하면 $${eqn.tex}=0$이다.`,
              `두 계수 가운데 하나를 바르게 비교하였다.`,
              `$k$를 $m$으로 나타내어 $m$에 대한 방정식을 세워도 된다.`,
              `$m$을 대입할 때 $-2k$를 곱하지 않았다.`,
            ],
            `양변을 $3$으로 나누어 인수분해하면 $${lin(i, "k")}${lin(j, "k")}=0$이므로 $k=${i}$ 또는 $k=${j}$이다.`,
            [
              `$k=${i}$이면 $m=${rows[0].m}$이고 $c=k^2m=${rows[0].c}$이다. $k=${j}$이면 $m=${rows[1].m}$이고 $c=k^2m=${rows[1].c}$이다.`,
              `두 경우 가운데 하나에서 $c$의 값을 구하였다.`,
              `$k$의 값마다 $x=k$를 대입하여 $c$를 구해도 된다.`,
              `한 경우만 답하고 다른 경우를 버렸다.`,
            ],
            `따라서 가능한 $c$의 값은 ${list(out)}이다.`,
          ],
        };
      },
      check([s, a]) {
        const [u, w] = [int(s), int(a)];
        const g = E(`3k^2+2(${u})k+(${w})`);
        const roots = range(-60, 60).filter((k) => at(g, "k", k) === 0);
        need(roots.length === 2);
        const cs = roots.map((k) => {
          const m = u + 2 * k;
          const f = times(power(poly([1, -k]), 2), poly([1, m]));
          need(int(coef(f, "x", 2)) === u && int(coef(f, "x", 1)) === w);
          return int(coef(f, "x", 0));
        });
        return res(
          cs.map((c) => `$${c}$`).join(", "),
          times(power(E("x-k"), 2), E("x+m")),
          [eq("m-2k", u), g],
          cs.map((c) => eq("c", c)),
        );
      },
    }),
    spec({
      key: "same-remainder-for-two-quadratics",
      format: "서술형",
      difficulty: "심화중",
      title: "두 이차식으로 나눈 나머지가 같은 사차식",
      ability: "reasoning",
      plan: "나머지를 뺀 식을 두 가지 곱으로 쓰고 계수를 비교하여 몫을 정한다.",
      why: "같은 식을 두 곱으로 나타내어 네 미지수를 정하는 구조를 세워야 한다.",
      concepts: [2, 3],
      pre: [EXPAND, SYSTEM, ZERO],
      prompt:
        "$x^4$의 계수가 $@$인 사차식 $f(x)$를 $@$로 나누었을 때의 나머지와 $@$로 나누었을 때의 나머지가 모두 $@$이다. $f(x)$를 구하고, 그 과정을 서술하시오.",
      args: [
        [2, 1, 3, "3x+1"],
        [1, -2, 2, "x-5"],
        [3, 1, -1, "-2x+4"],
        [-1, 2, 5, "4x+3"],
        [1, -3, 4, "-x+6"],
      ],
      make(c, m, k, r) {
        const [A, B, R] = [C(1, 0, m), C(1, 0, k), p(r)];
        const F = A.times(B).times(c).plus(R);
        const cx = X.pow(2).times(c).tex;
        const mul = (v: number, l: string) => V(l).times(v).tex;
        return {
          branch:
            m * k > 0 ? "두 상수항의 부호가 같음" : "두 상수항의 부호가 다름",
          slots: [c, A.tex, B.tex, r],
          answer: `$${F.tex}$`,
          steps: [
            [
              `$f(x)$에서 나머지를 뺀 식은 $${A.tex}$와 $${B.tex}$로 모두 나누어떨어지므로 $f(x)-(${r})=(${A.tex})(${cx}+ax+b)=(${B.tex})(${cx}+px+q)$로 놓을 수 있다.`,
              `나머지를 뺀 식이 두 이차식으로 모두 나누어떨어짐을 썼다.`,
              `두 이차식의 차가 상수임을 이용하여 몫의 관계를 구해도 된다.`,
              `나머지를 빼지 않고 $f(x)$가 나누어떨어진다고 하였다.`,
            ],
            [
              `$x^3$의 계수를 비교하면 $a=p$이고, $x$의 계수를 비교하면 $${mul(m, "a")}=${mul(k, "p")}$이다. 두 식에서 $a=0$, $p=0$이다.`,
              `두 계수 가운데 하나를 바르게 비교하였다.`,
              `$x$ 대신 $-x$를 대입한 식과 견주어도 된다.`,
              `$a$와 $p$가 같다는 것만으로 $0$이라고 하였다.`,
            ],
            [
              `$x^2$의 계수를 비교하면 $b${sgn(c * m)}=q${sgn(c * k)}$이고, 상수항을 비교하면 $${mul(m, "b")}=${mul(k, "q")}$이다. 두 식을 연립하여 풀면 $b=${c * k}$, $q=${c * m}$이다.`,
              `$b$와 $q$에 대한 두 식을 세웠다.`,
              `$q$를 없애 $b$에 대한 일차방정식을 풀어도 된다.`,
              `$x^2$의 계수에서 $${cx}$에 곱해지는 상수를 빠뜨렸다.`,
            ],
            `따라서 $f(x)=(${A.tex})(${C(c, 0, c * k).tex})${tail(R)}$이다.`,
            `이를 전개하여 정리하면 $f(x)=${F.tex}$이다.`,
          ],
        };
      },
      check([c, a, b, r]) {
        const lead = scale(power(x, 2), int(c));
        const one = times(E(a), plus(lead, E("ax+b")));
        const two = times(E(b), plus(lead, E("px+q")));
        const [u, v, s, t] = ints(identity(minus(one, two)), [
          "a",
          "b",
          "p",
          "q",
        ]);
        const F = plus(times(E(a), plus(lead, poly([u, v]))), E(r));
        need(same(divide(F, E(a))[1], E(r)) && same(divide(F, E(b))[1], E(r)));
        return res(
          F,
          [one, two],
          [eq("a", u), eq("p", s)],
          [eq("b", v), eq("q", t)],
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "square-leaves-a-multiple-of-itself",
      format: "객관식",
      difficulty: "심화상",
      title: "제곱의 나머지가 자신의 배수인 식",
      ability: "reasoning",
      plan: "계수를 비교한 두 식에서 일차항의 계수가 0인지에 따라 경우를 나눈다.",
      why: "조건을 만족시키는 네 식을 경우로 나누어 모두 찾은 뒤 값을 견주어야 한다.",
      concepts: [2],
      pre: [ZERO, "m3-01-01-c1", EXPAND],
      prompt:
        "차수가 $1$ 이하인 다항식 $f(x)$에 대하여 $\\{f(x)\\}^2$을 $@$로 나누었을 때의 나머지가 $@f(x)$와 같을 때, $f(@)$의 최댓값은? (단, $f(x)=0$인 경우도 포함한다.)",
      args: [
        [2, 4, 6],
        [1, 2, 3],
        [2, -4, 4],
        [3, 6, -5],
        [1, -6, 2],
      ],
      make(k, t, v) {
        const B = C(1, 0, -k * k);
        const a = Math.abs(t) / (2 * k);
        const [half, side] = [t / 2, Math.abs(a * v)];
        const all = [0, t, half + a * v, half - a * v];
        const r = Math.max(...all);
        const ta = V("a").times(t).tex;
        const tb = V("b").times(t).tex;
        return {
          branch: sign(t, "곱한 수"),
          slots: [B.tex, t, v],
          answer: `$${r}$`,
          steps: [
            `$f(x)=ax+b$로 놓으면 $(ax+b)^2=a^2(${B.tex})+2abx+${
              V("a")
                .pow(2)
                .times(k * k).tex
            }+b^2$이므로 나머지는 $2abx+${
              V("a")
                .pow(2)
                .times(k * k).tex
            }+b^2$이다. 이것이 $${t}(ax+b)$와 같으므로 $2ab=${ta}$, $${
              V("a")
                .pow(2)
                .times(k * k).tex
            }+b^2=${tb}$이다.`,
            `$a=0$이면 $b^2=${tb}$이므로 $b=0$ 또는 $b=${t}$이고, $f(x)=0$ 또는 $f(x)=${t}$이다. $a$가 $0$이 아니면 첫째 식에서 $b=${half}$이고, 둘째 식에서 $a^2=${a * a}$이므로 $f(x)=${C(a, half).tex}$ 또는 $f(x)=${C(-a, half).tex}$이다.`,
            `네 식에서 $f(${v})$의 값은 차례로 ${list(all)}이므로 최댓값은 $${r}$이다.`,
          ],
          wrong: [
            [half - side, "부호가 반대인 식의 값을 답했다."],
            [Math.max(0, t), "일차항이 없는 경우만 살폈다."],
            [half, "일차항의 값을 더하지 않았다."],
            [side, "상수항을 더하지 않았다."],
            ...near(r, "일차항의 계수를 잘못 구했다."),
          ],
        };
      },
      check([b, t, v]) {
        const [k2, c, w] = [-at(E(b), "x", 0), int(t), int(v)];
        need(same(E(b), poly([1, 0, -k2])));
        const a = Math.sqrt((c * c) / 4 / k2);
        need(Number.isInteger(a) && a > 0 && c % 2 === 0);
        const found = [
          poly([0]),
          poly([c]),
          poly([a, c / 2]),
          poly([-a, c / 2]),
        ];
        for (const f of found)
          need(same(divide(power(f, 2), E(b))[1], scale(f, c)));
        const vs = found.map((f) => at(f, "x", w));
        return res(
          Math.max(...vs),
          eq("a^2", a * a),
          eq("b", c / 2),
          ...found.map((f) => eq("f(x)", f)),
          ...vs,
        );
      },
    }),
    spec({
      key: "remainder-written-in-the-divisor",
      format: "객관식",
      difficulty: "심화상",
      title: "나누는 식에 든 문자로 나타낸 나머지",
      ability: "problem_solving",
      plan: "나누는 식이 0이 되는 두 값을 대입하여 문자에 대한 항등식을 얻는다.",
      why: "나누는 식의 문자를 변수로 다시 보고 나머지로부터 식 전체를 되찾아야 한다.",
      concepts: [1, 2],
      pre: [VALUE, PUT, EQUATION],
      prompt:
        "$@$이 아닌 모든 실수 $k$에 대하여 다항식 $f(x)$를 $(x@)(x-k)$로 나누었을 때의 나머지가 $(@k@)x+ak@$일 때, $f(@)$의 값은? (단, $a$는 상수이다.)",
      args: [
        [1, 1, 2, 3, 3],
        [2, 1, -1, 4, 1],
        [-1, 2, 1, -3, 2],
        [3, 1, 4, -2, -2],
        [-2, 3, -1, 5, 1],
      ],
      make(u, c, m, b, v) {
        const a = -c * u;
        const F = C(c, m + a, b);
        const r = value(F, v);
        const ck = V("k").times(c).plus(m);
        const atU = V("a")
          .plus(c * u)
          .print(["a"]);
        const free = m * u + b;
        return {
          branch: sign(u, "제외한 수"),
          slots: [u, sgn(-u), c, sgn(m), sgn(b), v],
          answer: `$${r}$`,
          steps: [
            `나눗셈의 식에 $x=${u}$를 대입하면 $f(${u})=${u === 1 ? `${ck.tex}` : `${u === -1 ? "-" : u}(${ck.tex})`}+ak${sgn(b)}=(${atU})k${sgn(free)}$이다. $f(${u})$는 $k$의 값에 따라 달라지지 않으므로 $${atU}=0$이고 $a=${a}$이다.`,
            `이번에는 $x=k$를 대입하면 $f(k)=(${ck.tex})k${tail(V("k").times(a))}${sgn(b)}=${F.put("x", V("k")).tex}$이다.`,
            `이 등식은 $${u}$이 아닌 모든 실수 $k$에 대하여 성립하므로 양변은 서로 같은 다항식이다. 따라서 $f(x)=${F.tex}$이고 $f(${v})=${r}$이다.`,
          ],
          wrong: [
            [value(C(c, m, b), v), "$a$를 $0$으로 보았다."],
            [value(C(c, m - a, b), v), "$a$의 부호를 반대로 구했다."],
            [value(C(m + a, b), v), "$k$에 대한 이차항을 빠뜨렸다."],
            [r - b, "상수항을 더하지 않았다."],
            ...near(r, "값을 대입하는 계산을 잘못했다."),
          ],
        };
      },
      check([u, s, c, m, b, v]) {
        const w = int(u);
        need(at(E(`x${s}`), "x", w) === 0);
        const R = E(`((${c})k${m})x+ak${b}`);
        const [a] = ints([coef(put(R, "x", w), "k", 1)], ["a"]);
        const inK = put(put(R, "a", a), "x", E("k"));
        const f = put(inK, "k", x);
        // 되찾은 식을 몇 개의 k로 실제로 나누어 본다.
        for (const k of [w + 1, w + 3, w - 2]) {
          const B = times(poly([1, -w]), poly([1, -k]));
          need(same(divide(f, B)[1], put(put(R, "a", a), "k", k)));
        }
        const r = at(f, "x", int(v));
        return res(
          r,
          eq("a", a),
          eq("f(k)", inK),
          eq("f(x)", f),
          eq(`f(${v})`, r),
        );
      },
    }),
    spec({
      key: "least-degree-with-two-remainders",
      format: "단답형",
      difficulty: "심화상",
      title: "두 나머지를 갖는 차수가 가장 작은 다항식",
      ability: "problem_solving",
      plan: "한 나눗셈의 식을 다른 나누는 식으로 고쳐 써서 몫의 조건을 찾는다.",
      why: "몫의 차수에 따라 가능한지를 따져 차수가 가장 작은 식임을 보장해야 한다.",
      concepts: [1, 3],
      pre: [EXPAND, EQUATION],
      prompt:
        "$@$로 나누었을 때의 나머지가 $@$이고 $@$로 나누었을 때의 나머지가 $@$인 다항식 중에서 차수가 가장 작은 것을 $f(x)$라 할 때, $f(@)$의 값을 구하시오.",
      args: [
        [1, 2, -2, 1, "x+2", 2],
        [3, 1, 1, 2, "2x-1", 1],
        [-1, 2, 1, -1, "4x+1", -2],
        [-2, -3, 2, 1, "-x+3", 3],
        [4, 5, 3, -2, "x+1", 1],
      ],
      make(m, k, a, b, r, v) {
        const [A, B, Q, R] = [C(1, 0, m), C(1, 0, k), C(a, b), p(r)];
        const d = m - k;
        const S = Q.times(d).plus(R);
        const F = A.times(Q).plus(R);
        const w = value(F, v);
        const dq = `${d === 1 ? "" : d === -1 ? "-" : d}Q(x)`;
        const gap = R.minus(S);
        return {
          branch:
            d > 0 ? "첫째 식의 상수항이 더 큼" : "둘째 식의 상수항이 더 큼",
          slots: [A.tex, r, B.tex, S.tex, v],
          answer: `$${w}$`,
          steps: [
            `$f(x)$를 $${A.tex}$로 나누었을 때의 몫을 $Q(x)$라 하면 $f(x)=(${A.tex})Q(x)${tail(R)}=(${B.tex})Q(x)${d > 0 ? "+" : ""}${dq}${tail(R)}$이다.`,
            `이 식을 $${B.tex}$로 나눈 나머지가 $${S.tex}$이므로 $${dq}${tail(R)}-(${S.tex})=${dq}${tail(gap)}$이 $${B.tex}$로 나누어떨어져야 한다.`,
            `$Q(x)$의 차수가 $1$ 이하이면 이 식의 차수도 $1$ 이하이므로 나누어떨어지는 것은 $0$일 때뿐이고, 이때 $Q(x)=${Q.tex}$ 하나로 정해진다. $Q(x)$의 차수가 $2$ 이상이면 $f(x)$의 차수는 $4$ 이상이므로 차수가 가장 작은 것은 $f(x)=(${A.tex})(${Q.tex})${tail(R)}=${F.tex}$이다. 따라서 $f(${v})=${w}$이다.`,
          ],
        };
      },
      check([a, r, b, s, v]) {
        // 차수가 3 이하인 식을 모두 미지수로 두고 두 나머지의 조건을 푼다.
        const one = plus(times(E(a), E("px+q")), E(r));
        const two = plus(times(E(b), E("cx+d")), E(s));
        const [u, w] = ints(identity(minus(one, two)), ["p", "q", "c", "d"]);
        need(u !== 0);
        const f = put(put(one, "p", u), "q", w);
        const out = at(f, "x", int(v));
        return res(
          out,
          eq("Q(x)", poly([u, w])),
          eq("f(x)", f),
          eq(`f(${v})`, out),
        );
      },
    }),
    spec({
      key: "divides-its-own-value-at-a-square",
      format: "단답형",
      difficulty: "심화상",
      title: "제곱을 대입한 식을 나누는 이차식",
      ability: "reasoning",
      plan: "몫을 놓고 네 계수를 비교한 뒤 곱이 0이 되는 조건으로 경우를 나눈다.",
      why: "낯선 조건을 계수의 관계로 옮기고 두 번 갈라지는 경우를 모두 찾아야 한다.",
      concepts: [2],
      pre: [ZERO, "m3-03-01-c5", EXPAND],
      prompt:
        "$x^2$의 계수가 $1$인 이차식 $f(x)$에 대하여 $f(x^2)$이 $f(x)$로 나누어떨어질 때, 가능한 모든 $f(@)$의 값의 합을 구하시오.",
      args: [[2], [3], [-3], [5], [-4]],
      make(v) {
        const all = [
          C(1, 0, 0),
          C(1, -1, 0),
          C(1, 0, -1),
          C(1, 1, 1),
          C(1, -2, 1),
        ];
        const vs = all.map((f) => value(f, v));
        const r = vs.reduce((a, b) => a + b, 0);
        return {
          branch: sign(v, "대입하는 값"),
          slots: [v],
          answer: `$${r}$`,
          steps: [
            `$f(x)=x^2+ax+b$라 하면 $f(x^2)=x^4+ax^2+b$이다. 몫을 $x^2+cx+d$로 놓고 $x^4+ax^2+b=(x^2+ax+b)(x^2+cx+d)$의 계수를 비교하면 $a+c=0$, $b+d+ac=a$, $ad+bc=0$, $bd=b$이다.`,
            `$c=-a$이므로 $a(d-b)=0$, $b+d=a^2+a$이고, $b(d-1)=0$에서 $b=0$ 또는 $d=1$이다. $b=0$이면 $ad=0$, $d=a^2+a$이므로 $a^2(a+1)=0$이고 $a=0$ 또는 $a=-1$이다.`,
            `$d=1$이면 $a(1-b)=0$이다. $a=0$이면 $b=-1$이고, $b=1$이면 $a^2+a-2=0$에서 $a=1$ 또는 $a=-2$이다.`,
            `따라서 가능한 $f(x)$는 ${list(all.map((f) => f.tex))}이다. 이때 $f(${v})$의 값은 차례로 ${list(vs)}이므로 구하는 합은 $${r}$이다.`,
          ],
        };
      },
      check([v]) {
        // bd=b, a(d-b)=0, b+d=a²+a인 (a, b, d)를 b=0과 d=1로 나누어 찾는다.
        const small = range(-9, 9);
        const pairs = small.flatMap((a) => [
          [a, 0, a * a + a],
          [a, a * a + a - 1, 1],
        ]);
        const found = new Map<string, Sum>();
        for (const [a, b, d] of pairs) {
          if (a * (d - b) !== 0) continue;
          const f = poly([1, a, b]);
          need(isNil(divide(put(f, "x", power(x, 2)), f)[1]));
          found.set(`${a},${b}`, f);
        }
        need(found.size === 5);
        const vs = [...found.values()].map((f) => at(f, "x", int(v)));
        need(new Set(vs).size === 5);
        return res(
          vs.reduce((a, b) => a + b, 0),
          ...found.values(),
          ...vs,
        );
      },
    }),
    spec({
      key: "difference-is-a-multiple",
      format: "서술형",
      difficulty: "심화상",
      title: "한 칸 옮긴 식과의 차가 나누어떨어지는 삼차식",
      ability: "problem_solving",
      plan: "차를 정리하면 이차식이 됨을 이용해 몫을 상수로 정하고 계수를 비교한다.",
      why: "차의 차수가 낮아짐을 발견하여 몫을 상수로 정하고 네 계수를 모두 이어야 한다.",
      concepts: [2],
      pre: [PUT, EXPAND, SYSTEM],
      prompt:
        "삼차식 $f(x)$에 대하여 $f(x+1)-f(x)$가 $@$로 나누어떨어지고, $f(0)=@$, $f(1)=@$이다. $f(x)$를 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 1, 1, 2],
        [3, 1, 2, -1],
        [-1, 2, 1, 4],
        [1, -1, 2, 3],
        [-3, 1, -1, 5],
      ],
      make(m, k, a, d) {
        const b = (3 * a * (m - 1)) / 2;
        const c = 3 * a * k - a - b;
        const [F, B] = [C(a, b, c, d), C(1, m, k)];
        const one = value(F, 1);
        const three = V("a").times(3);
        return {
          branch: sign(a, "삼차항의 계수"),
          slots: [B.tex, d, one],
          answer: `$${F.tex}$`,
          steps: [
            [
              `$f(x)=ax^3+bx^2+cx+d$로 놓고 $f(x+1)-f(x)$를 전개하여 정리하면 $3ax^2+(3a+2b)x+a+b+c$이다.`,
              `삼차식을 문자로 놓고 $x+1$을 대입하였다.`,
              `각 항마다 $x+1$을 대입한 차를 따로 구하여 더해도 된다.`,
              `$(x+1)^3$을 전개할 때 가운데 두 항을 빠뜨렸다.`,
            ],
            [
              `$a$가 $0$이 아니므로 이 식은 이차식이고, 이차식 $${B.tex}$로 나누어떨어질 때의 몫은 상수 $3a$이다. 따라서 $3a+2b=${three.times(m).tex}$, $a+b+c=${three.times(k).tex}$이다.`,
              `몫이 상수임을 밝히고 계수를 비교하였다.`,
              `직접 나누어 나머지의 두 계수를 $0$으로 놓아도 된다.`,
              `몫을 $1$로 보아 $x^2$의 계수를 맞추지 않았다.`,
            ],
            [
              `$f(1)-f(0)=a+b+c=${one - d}$이므로 $${three.times(k).tex}=${one - d}$이고 $a=${a}$이다. 이를 대입하면 $b=${b}$, $c=${c}$이다.`,
              `주어진 두 값의 차를 계수의 합과 이었다.`,
              `$f(0)$과 $f(1)$을 각각 식으로 써서 연립해도 된다.`,
              `$f(1)$의 값에서 $d$를 빼지 않았다.`,
            ],
            `$f(0)=${d}$에서 $d=${d}$이다.`,
            `따라서 $f(x)=${F.tex}$이다.`,
          ],
        };
      },
      check([b, s, t]) {
        const f = E("ax^3+bx^2+cx+d");
        const diff = minus(put(f, "x", E("x+1")), f);
        const [a, b1, c, d] = ints(
          [
            ...identity(minus(diff, times(E("3a"), E(b)))),
            minus(put(f, "x", 0), E(s)),
            minus(put(f, "x", 1), E(t)),
          ],
          ["a", "b", "c", "d"],
        );
        need(a !== 0);
        const F = poly([a, b1, c, d]);
        const gap = minus(put(F, "x", E("x+1")), F);
        need(isNil(divide(gap, E(b))[1]));
        return res(
          F,
          diff,
          [
            eq("3a+2b", scale(E("a"), 3 * int(coef(E(b), "x", 1)))),
            eq("a+b+c", scale(E("a"), 3 * int(coef(E(b), "x", 0)))),
          ],
          [eq("a", a), eq("b", b1), eq("c", c), eq("a+b+c", int(t) - int(s))],
        );
      },
    }),
    spec({
      key: "when-two-remainders-can-coexist",
      format: "서술형",
      difficulty: "심화상",
      title: "두 나머지의 조건이 함께 성립할 조건",
      ability: "reasoning",
      plan: "공통인 인수가 0이 되는 값을 대입해 필요한 조건을 얻고 실제로 식을 만든다.",
      why: "필요한 조건을 찾은 뒤 그 조건이면 충분함을 식을 만들어 보여야 한다.",
      concepts: [1, 3],
      pre: [VALUE, EXPAND, EQUATION],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지는 $@$이고, $@$로 나누었을 때의 나머지는 $@x+k$이다. 이러한 $f(x)$가 있도록 하는 상수 $k$의 값을 구하고, 그때의 $f(x)$ 중에서 차수가 가장 작은 것을 구하시오.",
      args: [
        [1, 2, 3, 3, 1, 5],
        [2, -1, 1, 1, 3, 3],
        [-1, 1, 2, 2, 5, -1],
        [3, 1, -1, 4, -2, 6],
        [-2, 1, 3, -1, 2, 5],
      ],
      make(u, v, w, a, b, c) {
        const k = a * u + b - c * u;
        const s = (c - a) / (w - v);
        const R = C(a, b);
        const [A, B] = [lin(u) + lin(v), lin(u) + lin(w)];
        const D = X.minus(u).times(X.minus(v));
        const F = D.times(s).plus(R);
        const S = C(c, k);
        const dw = value(D, w);
        const ss = s === 1 ? "" : s === -1 ? "-" : s;
        return {
          branch: sign(s, "가장 작은 차수의 식의 이차항의 계수"),
          slots: [A, R.tex, B, c],
          answer: `$k=${k}$, $f(x)=${F.tex}$`,
          steps: [
            [
              `두 나누는 식은 모두 $x=${u}$일 때 $0$이 되므로 두 나눗셈의 식에 $x=${u}$를 대입하면 $f(${u})=${value(R, u)}$, $f(${u})=${c * u}+k$이다. 따라서 $k=${k}$이어야 한다.`,
              `공통인 인수가 $0$이 되는 값을 대입하였다.`,
              `두 나눗셈의 식을 서로 빼어 공통인 인수로 묶어도 된다.`,
              `두 나머지가 서로 같아야 한다고 보았다.`,
            ],
            [
              `$f(x)$의 차수가 $1$ 이하이면 $f(x)$는 두 나머지와 각각 같아야 하는데, $${R.tex}$와 $${S.tex}$는 $x$의 계수가 다르므로 그런 식은 없다. 따라서 차수는 $2$ 이상이다.`,
              `일차 이하의 식이 될 수 없음을 말하였다.`,
              `두 나머지의 차가 $0$이 아님을 이용해도 된다.`,
              `차수가 가장 작은 까닭을 밝히지 않았다.`,
            ],
            [
              `이차식 $f(x)=s${A}${tail(R)}$이 둘째 조건도 만족시키려면 $f(${w})=${value(S, w)}$이어야 한다. $x=${w}$를 대입하면 $${V("s").times(dw).tex}${sgn(value(R, w))}=${value(S, w)}$이므로 $s=${s}$이다.`,
              `첫째 조건을 만족시키는 이차식을 놓았다.`,
              `두 나눗셈의 몫을 같은 상수로 놓고 계수를 비교해도 된다.`,
              `$x=${w}$를 나머지에는 대입하지 않았다.`,
            ],
            `이때 $f(x)=${ss}${A}${tail(R)}=${F.tex}$이다.`,
            `이 식에서 $${S.tex}$를 빼면 $${F.minus(S).tex}=${ss}${B}$이므로 둘째 나머지는 $${S.tex}$이고, $k=${k}$이면 조건을 만족시키는 식이 실제로 있다. 따라서 $k=${k}$이고, 구하는 식은 $f(x)=${F.tex}$이다.`,
          ],
        };
      },
      check([a, r, b, c]) {
        const [A, B] = [E(a), E(b)];
        const roots = range(-20, 20).filter(
          (v) => at(A, "x", v) === 0 && at(B, "x", v) === 0,
        );
        const u = only(roots);
        const S = E(`(${c})x+k`);
        const f = plus(times(E("s"), A), E(r));
        const g = plus(times(E("t"), B), S);
        const [k, s] = ints(identity(minus(f, g)), ["k", "s", "t"]);
        need(s !== 0);
        const F = put(f, "s", s);
        const T = put(S, "k", k);
        need(same(divide(F, A)[1], E(r)) && same(divide(F, B)[1], T));
        const fu = val(put(E(r), "x", u));
        return res(
          `$k=${k}$, $f(x)=${show(F).slice(1, -1)}$`,
          [eq("k", k), eq(`f(${u})`, fu)],
          [E(r), T],
          eq("s", s),
        );
      },
    }),
  ],
};
