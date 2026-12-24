/**
 * 기본 · 서술형 — 정의역이 세 원소인 두 함수 f(x)=x³+px+q, g(x)=ax²+bx+c가 서로 같을 때 a+b+c.
 * 결정적인 판단: 서로 같은 함수는 정의역의 «모든» 원소에서 값이 같으므로 원소마다 등식을 세운다 — 미지수 셋에
 * 원소 셋이어서 어느 원소도 남지 않는다. manual 의 두 원소 · 미지수 둘(일차식과 이차식)과 짝이 다르다.
 * 대안: h=f−g 는 세 원소에서 0인 최고차항의 계수가 1인 삼차식이므로 h(x)=(x−r₁)(x−r₂)(x−r₃) (인수정리).
 */
import { E, eq, plus, put, rat, res, solve } from "../../check";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { listText, polyText, readList, tableKey, wrap } from "./kit";

const FUNC = "m2-04-01-c2";
const VALUE = "m2-04-01-c3";

/** 정의역의 세 원소, f(x)=x³+px+q 의 p, q */
type A = [r: number[], p: number, q: number];
const sums = ([r1, r2, r3]: readonly number[]) => [
  r1 + r2 + r3,
  r1 * r2 + r2 * r3 + r3 * r1,
  r1 * r2 * r3,
];
/** a, b, c (f−g=(x−r₁)(x−r₂)(x−r₃)) */
const coefsOf = (r: readonly number[], p: number, q: number) => {
  const [s1, s2, s3] = sums(r);
  return [s1, p - s2, q + s3];
};
/** 세 점을 지나는 이차식의 계수(크라메르). 오류 풀이를 끝까지 따라갈 때 쓴다. */
function through(xs: readonly number[], ys: readonly number[]): number[] {
  const det = (m: number[][]) =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const M = xs.map((x) => [x * x, x, 1]);
  const D = det(M);
  return [0, 1, 2].map(
    (k) => det(M.map((row, i) => row.map((v, j) => (j === k ? ys[i] : v)))) / D,
  );
}
const fOf = (p: number, q: number) => polyText([1, 0, p, q]);
/** «ka+mb»의 글 */
function two(k: number, m: number) {
  const term = (n: number, v: string, first: boolean) =>
    `${n < 0 ? "-" : first ? "" : "+"}${Math.abs(n) === 1 ? "" : Math.abs(n)}${v}`;
  return `${term(k, "a", true)}${term(m, "b", false)}`;
}
const gcdOf = (m: number, n: number): number =>
  n ? gcdOf(n, m % n) : Math.abs(m);
/**
 * b를 없애는 연립: ua²·a + u·b = F_u 꼴의 두 식(u²a+ub=F_u, v²a+vb=F_v)에 양수를 곱해 b의 계수의 절댓값을 맞추고,
 * b의 계수의 부호가 같으면 빼고 다르면 더한다(a의 계수가 양수가 되는 차례로).
 * wrong 은 흔한 오류 «우변을 반대로 묶음»(뺄 때 우변을 더하거나 더할 때 우변을 뺌)의 우변이다.
 */
function eliminate(u: number, v: number, Fu: number, Fv: number) {
  const L = (Math.abs(u) * Math.abs(v)) / gcdOf(u, v);
  const [m1, m2] = [L / Math.abs(u), L / Math.abs(v)];
  const name = (k: number, which: string, josa: [string, string]) =>
    k === 1 ? `${which} 식${josa[0]}` : `${which} 식의 $${k}$배${josa[1]}`;
  if (Math.sign(u) === Math.sign(v)) {
    let [A, B, R, S] = [m1 * u * u, m2 * v * v, m1 * Fu, m2 * Fv];
    let [p1, p2] = [
      name(m1, "첫째", ["에서", "에서"]),
      name(m2, "둘째", ["을", "를"]),
    ];
    if (A < B) {
      [A, B, R, S] = [B, A, S, R];
      [p1, p2] = [
        name(m2, "둘째", ["에서", "에서"]),
        name(m1, "첫째", ["을", "를"]),
      ];
    }
    return {
      how: `${p1} ${p2} 빼면`,
      coef: A - B,
      rhs: R - S,
      wrong: R + S,
      op: "뺄 때 우변을 더해",
    };
  }
  const [A, B, R, S] = [m1 * u * u, m2 * v * v, m1 * Fu, m2 * Fv];
  return {
    how: `${name(m1, "첫째", ["과", "와"])} ${name(m2, "둘째", ["을", "를"])} 더하면`,
    coef: A + B,
    rhs: R + S,
    wrong: R - S,
    op: "더할 때 우변을 빼서",
  };
}
/**
 * 채점 기준의 흔한 오류를 끝까지 풀어 나오는 a+b+c. 정수가 아니거나 정답과 같으면 undefined.
 * cube: 음수인 원소의 세제곱의 부호를 틀림 · moved: 연립에서 우변을 반대로 묶어 a를 얻고 그 값으로 첫째 식에서 b를 구함
 * · added: 더할 때 b의 부호를 틀림.
 */
function mistakes(r: readonly number[], p: number, q: number) {
  const [a, b, c] = coefsOf(r, p, q);
  const right = a + b + c;
  const f = (x: number) => x ** 3 + p * x + q;
  const total = (ys: number[]) => through(r, ys).reduce((s, v) => s + v, 0);
  const whole = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
  // 대입의 실수: 음수의 세제곱의 부호 · px항의 부호. 끝까지 풀어 정수이고 정답과 다른 첫 실수를 쓴다.
  const tries: (readonly [number[], string])[] = [
    ...r
      .filter((x) => x < 0)
      .map(
        (x) =>
          [
            r.map((z) => (z === x ? -(z ** 3) + p * z + q : f(z))),
            `$${wrap(x)}^3$만 $${-(x ** 3)}$로 잘못 계산하고`,
          ] as const,
      ),
    ...r
      .filter((x) => x && p)
      .map(
        (x) =>
          [
            r.map((z) => (z === x ? z ** 3 - p * z + q : f(z))),
            `$f(${x})$를 구할 때 $${polyText([p, 0])}$의 부호를 바꾸어 $f(${x})=${x ** 3 - p * x + q}$로 계산하고`,
          ] as const,
      ),
  ];
  const slip = tries
    .map(([ys, how]) => [total(ys), how] as const)
    .find(([v]) => whole(v) && Math.round(v) !== right);
  if (!slip) return undefined;
  const [u, v] = r.filter((x) => x);
  const [Fu, Fv] = [u, v].map((x) => f(x) - c);
  const e = eliminate(u, v, Fu, Fv);
  const aErr = e.wrong / e.coef;
  if (!Number.isInteger(aErr)) return undefined;
  const bErr = (Fu - u * u * aErr) / u;
  const moved = aErr + bErr + c;
  const added = a - b + c;
  const out = {
    cube: Math.round(slip[0]),
    how: slip[1],
    moved,
    aErr,
    bErr,
    added,
    e,
  };
  return [out.moved, out.added].includes(right) ? undefined : out;
}
/** x에 수를 넣은 g의 글: x=−2 → «4a-2b+c», x=0 → «c» */
function line(x: number) {
  const term = (k: number, v: string) =>
    !k ? "" : `${k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${v}`;
  return `${term(x * x, "a")}${term(x, "b")}+c`.replace(/^\+/, "");
}

export const sameCoef = spec<A>({
  key: "same-function-three-coefficients",
  format: "서술형",
  difficulty: "기본",
  title: "세 원소에서 서로 같은 두 함수의 미정계수",
  ability: "calculation",
  plan: "정의역의 원소마다 f(x)=g(x)를 세워 a, b, c에 대한 연립방정식을 푼다.",
  why: "서로 같은 함수는 정의역의 모든 원소에서 함숫값이 같으므로 원소 셋에서 등식 셋을 세워야 a, b, c가 정해진다.",
  concepts: [4, 3],
  pre: [FUNC, VALUE],
  bundle: "같은 함수",
  prompt:
    "정의역이 $X=\\{@\\}$이고 공역이 실수 전체의 집합인 두 함수 $f(x)=@$, $g(x)=ax^2+bx+c$가 서로 같은 함수일 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "정의역은 0과 −4~4 에서 0 · 1 이 아닌 서로 다른 두 정수(1 은 넣지 않음 — a+b+c=g(1)=f(1)이 바로 나온다), p · q 는 −3~3",
    when: "0이 정의역에 있어 c가 바로 정해진다(기본). 음수인 원소가 있고, 세 원소의 합 · a · b · c 가 0 이 아니다. 흔한 오류 셋을 끝까지 풀면 모두 정답과 다른 정수가 나온다. a, b, c 의 절댓값 15 이하.",
    branch: "음수인 원소가 하나 / 둘",
    load: "함숫값의 절댓값 70 이하",
    each: () =>
      spread(
        grid(span(-4, 4), span(-4, 4), span(-3, 3), span(-3, 3))
          .filter(([u, v]) => u < v && u && v)
          .map(([u, v, p, q]) => [[u, 0, v].sort((s, t) => s - t), p, q] as A),
        "h2-0301-same-coef",
      ),
    test: (r, p, q) => {
      const [a, b, c] = coefsOf(r, p, q);
      const w = mistakes(r, p, q);
      return (
        (!r.includes(0) && "0 이 정의역에 없음") ||
        (r.includes(1) && "1 이 정의역에 있음") ||
        (!r.some((x) => x < 0) && "음수인 원소가 없음") ||
        (!sums(r)[0] && "세 원소의 합이 0") ||
        (!a || !b || !c ? "a, b, c 가운데 0" : false) ||
        ([a, b, c].some((v) => Math.abs(v) > 15) && "계수가 큼") ||
        (r.some((x) => Math.abs(x ** 3 + p * x + q) > 70) && "함숫값이 큼") ||
        (!(a + b + c) && "답이 0") ||
        (a + b + c === p + q && "항등식으로 견준 답과 같음") ||
        (!p && !q && "f가 x³뿐") ||
        (!w && "오류의 답이 정수가 아니거나 정답과 같음") ||
        (() => {
          const [u, v] = r.filter((x) => x);
          const F = (x: number) => x ** 3 + p * x + q - c;
          const e = eliminate(u, v, F(u), F(v));
          return e.coef <= 0 || e.rhs / e.coef !== a
            ? "소거의 줄이 a 를 주지 않음"
            : false;
        })()
      );
    },
    twin: (r, p, q) => `${r}|${p}|${q}`,
    // 0이 아닌 두 원소를 x→−x 로 뒤집은 것과 견준다(0은 제자리). f의 p, q 는 열쇠에 넣지 않는다 — 정의역이 같으면
    // 연립의 짜임이 같다(HC20301 첫 검토 51·57, 52·56).
    same: (r, p, q) => {
      const a = r.join(","),
        b = r
          .map((x) => -x)
          .sort((s, t) => s - t)
          .join(",");
      // 객관식 «같은 함수 고르기»(sameChoice)와 같은 값의 표 열쇠도 함께 쓴다(비슷한 유형은 함께 돌린다).
      return [
        `h2f1:coef:${a < b ? a : b}`,
        `h2f1:same:${tableKey(
          r,
          r.map((x) => x ** 3 + p * x + q),
        )}`,
      ];
    },
    count: 10,
    // 묶음 «같은 함수»에 더하는 판단: 등식은 정의역의 원소에서만 세운다. 빼면 두 식을 항등식으로 보아 계수를
    // 견주고(a=0, b=p, c=q) a+b+c=p+q 를 얻는다.
    drop: (_r, p, q) => `$${p + q}$`,
    audit: (r, p, q) => {
      const [a, b, c] = coefsOf(r, p, q);
      const right = a + b + c;
      const w = mistakes(r, p, q);
      if (!w) return "오류의 답을 못 만듦";
      if ([w.cube, w.moved, w.added].includes(right)) return "오류가 같은 답";
      // 대안: h(1)=(1−r₁)(1−r₂)(1−r₃) 로 a+b+c=f(1)−h(1).
      const h1 = r.reduce((s, x) => s * (1 - x), 1);
      if (1 + p + q - h1 !== right) return "대안의 답이 다름";
      return false;
    },
  },
  make(r, p, q) {
    const [a, b, c] = coefsOf(r, p, q);
    const fx = fOf(p, q);
    const fs = r.map((x) => x ** 3 + p * x + q);
    const eqs = r.map((x, i) => `$${line(x)}=${fs[i]}$`);
    const h = r
      .map((x) => `(x${x > 0 ? "-" : "+"}${Math.abs(x)})`.replace("(x+0)", "x"))
      .join("");
    const h1 = r.reduce((s, x) => s * (1 - x), 1);
    const [u, v] = r.filter((x) => x);
    const [Fu, Fv] = [u, v].map((x) => x ** 3 + p * x + q - c);
    const w = mistakes(r, p, q)!;
    const e = eliminate(u, v, Fu, Fv);
    return {
      branch:
        r.filter((x) => x < 0).length > 1
          ? "음수인 원소가 둘"
          : "음수인 원소가 하나",
      slots: [listText(r), fx],
      answer: `$${a + b + c}$`,
      steps: [
        `두 함수의 정의역은 $X$로 같고 공역도 실수 전체의 집합으로 같으므로, 서로 같은 함수이려면 정의역의 모든 원소에서 $f(x)=g(x)$이어야 한다.`,
        [
          `${r.map((x, i) => `$f(${x})=${fs[i]}$`).join(", ")}이므로 $x=${r.join(", ")}$을 넣으면 ${eqs.join(", ")}이다.`,
          `정의역의 원소를 넣어 등식을 세웠으나 세 원소 가운데 한 원소의 등식이 빠졌다.`,
          `두 식의 차 $${fx}-(ax^2+bx+c)$는 $x^3$의 계수가 $1$인 삼차식이고 $x=${r.join(", ")}$에서 값이 $0$이므로 인수정리에 따라 $${h}$와 같다.`,
          `${w.how} 끝까지 풀어 $a+b+c=${w.cube}$를 얻었다.`,
          undefined,
          {
            evidence: `정의역의 세 원소를 넣은 등식 셋(또는 두 식의 차를 인수정리로 쓴 식)`,
          },
        ],
        [
          `$x=0$의 식에서 $c=${c}$이다. 나머지 두 식에 $c=${c}$를 넣어 정리하면 $${two(u * u, u)}=${Fu}$, $${two(v * v, v)}=${Fv}$이다. ${e.how} $${e.coef}a=${e.rhs}$이므로 $a=${a}$이고, 이것을 첫째 식에 넣으면 $b=${b}$이다.`,
          `$c$를 구했으나 $a$, $b$ 가운데 하나 이상이 빠졌다.`,
          `두 식의 차가 $${h}$와 같다는 등식을 전개해 계수를 견주어 $a$, $b$, $c$를 구하거나, 이 등식이 $x$에 대한 항등식이므로 양변에 $x=1$을 넣어 $${1 + p + q}-(a+b+c)=${h1}$로 $a+b+c$를 바로 구해도 된다.`,
          `두 식을 ${e.op} $${e.coef}a=${e.wrong}$로 놓아 $a=${w.aErr}$를 얻고, 첫째 식에서 $b=${w.bErr}$를 구해 $a+b+c=${w.moved}$를 얻었다.`,
          undefined,
          {
            points: 3,
            evidence: `$c$를 먼저 구하고 남은 두 식에서 $b$를 없애 $a$, $b$를 구한 줄`,
          },
        ],
        `이때 $g(x)=${polyText([a, b, c])}$이고 ${r.map((x, i) => `$g(${x})=${fs[i]}$`).join(", ")}이므로 정의역의 세 원소에서 모두 $f(x)=g(x)$이다.`,
        [
          `따라서 $a+b+c=${wrap(a)}+${wrap(b)}+${wrap(c)}=${a + b + c}$이다.`,
          `$a$, $b$, $c$를 구했으나 $a+b+c$를 계산하지 않았다.`,
          `$x=1$을 넣은 항등식 $${1 + p + q}-(a+b+c)=${h1}$에서 $a+b+c=${a + b + c}$로 구해도 된다.`,
          `$a+b+c$에 값을 넣었으나 $b$의 부호를 바꾸어 계산해 $${w.added}$를 얻었다.`,
          undefined,
          { points: 1, evidence: `$a+b+c$의 계산` },
        ],
      ],
    };
  },
  check([xsText, fx]) {
    // 인쇄된 정의역의 원소마다 f(x)=ax²+bx+c 를 세워 a, b, c 를 푼다.
    const xs = readList(String(xsText));
    const f = E(String(fx));
    const g = E("ax^2+bx+c");
    const system = xs.map((x) => plus(put(g, "x", x), put(f, "x", x), -1));
    const [a, b, c] = solve(system, ["a", "b", "c"]);
    const sum = plus(plus(rat(a), rat(b)), rat(c));
    return res(
      sum,
      xs.map((x) => eq(`f(${x})`, put(f, "x", x))),
      [eq("a", a), eq("b", b), eq("c", c)],
      [eq("a+b+c", sum)],
    );
  },
});
