/**
 * 5-34 계수가 문자인 직선이 좌표축과 만나지 않을 조건 (응용 · 단답형 · 그림 없음). 설계 §2.
 *
 * 묶음 «좌표축에 나란한 직선»(5-4 와 같은 판단: y축과 만나지 않는 직선은 x=c(c ≠ 0) 꼴, x축과 만나지 않는 직선은
 * y=c(c ≠ 0) 꼴). 더해지는 판단: 한 계수가 0 이 되는 a 의 값 둘 가운데, 다른 계수까지 0 이 되어 직선이 아니거나
 * 상수항이 0 이 되어 좌표축 자신이 되는 값을 버린다 — 빼면 두 값을 다 답한다(`drop`).
 *
 * 갈래: 버리는 까닭(두 계수가 함께 0 · 상수항이 0) × 축(y축과 만나지 않음 · x축과 만나지 않음).
 * 같은 수: 버리는 까닭과 두 값의 차 |r₁ − r₂|. 문자를 평행이동 · 부호를 바꾸거나 x 와 y 를 맞바꾼 문항은 같은 문항이다.
 */
import { E, coef, n, product, val } from "../../check";
import { spec } from "../../spec";
import { close, ft, konst, linText, pick, sg, term } from "./kit";

const KEY = "letter-axis-line";
/** 축(0: y축과 만나지 않음 · 1: x축과 만나지 않음), 버리는 까닭(0: 두 계수 · 1: 상수항), 두 근, 남은 계수 ka+e, 상수항 ja+f */
type Args = [
  axis: number,
  disc: number,
  r1: number,
  r2: number,
  k: number,
  e: number,
  j: number,
  f: number,
];
const ROOT = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const K = [-1, 1, 2, 3];
const E6 = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const J = [-1, 1, 2];

const lin = (c1: number, c0: number) => (a: number) => c1 * a + c0;
/** a 의 이차식 (a − r₁)(a − r₂) 를 전개한 글 */
const quadText = (r1: number, r2: number) =>
  `a^2${term(-(r1 + r2), "a", false)}${konst(r1 * r2, false)}`;
/** 인수 (a − r) 의 글 — r = 0 이면 a */
const fac = (r: number) => (r === 0 ? "a" : `(a${sg(-r)})`);
/** 계수 글: 두 항 이상이면 괄호 */
const wrapC = (t: string) => (/[+-]/.test(t.slice(1)) ? `(${t})` : t === "1" ? "" : t === "-1" ? "-" : t);
function equation(...[axis, , r1, r2, k, e, j, f]: Args) {
  const Q = quadText(r1, r2);
  const L = linText(k, e);
  const C = linText(j, f);
  const [X, Y] = axis === 0 ? [L, Q] : [Q, L];
  const yPart = wrapC(Y);
  return `${wrapC(X)}x${yPart.startsWith("-") ? "" : "+"}${yPart}y${C.startsWith("-") ? "" : "+"}${C}`;
}
const keyOf = (...[, disc, r1, r2]: Args) => `H:${disc}:${Math.abs(r1 - r2)}`;

export const letterAxisLine = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "계수가 문자인 직선이 좌표축과 만나지 않을 조건",
  ability: "reasoning",
  plan: "좌표축과 만나지 않는 직선은 x=c 또는 y=c(c≠0) 꼴이므로 한 계수가 0인 a의 값을 구하고, 다른 계수나 상수항이 0이 되는 값을 버린다.",
  why: "한 계수를 0으로 놓는 판단에, 그 값에서 식이 정말 좌표축과 만나지 않는 직선인지 따져 하나를 버리는 판단이 더해진다.",
  concepts: [4],
  pre: [],
  bundle: "좌표축에 나란한 직선",
  prompt: [
    `직선 $@=0$이 $y$축과 만나지 않을 때, 상수 $a$의 값을 구하시오.`,
    `직선 $@=0$이 $x$축과 만나지 않을 때, 상수 $a$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain: "두 근은 -4 ~ 4 의 서로 다른 정수, 남은 계수 ka+e(k = -1 · 1 · 2 · 3, |e| ≤ 6), 상수항 ja+f(j = -1 · 1 · 2, |f| ≤ 6)",
    when: "버리는 값 r₁ 에서 꼭 한 까닭(남은 계수가 0 · 상수항이 0)만 생기고, 남는 값 r₂ 에서는 남은 계수와 상수항이 모두 0 이 아니다.",
    branch: "두 계수가 함께 0 · y축 / 두 계수가 함께 0 · x축 / 상수항이 0 · y축 / 상수항이 0 · x축",
    load: "식의 계수 절댓값 12 이하",
    each: () =>
      pick(
        [0, 1].flatMap((axis) =>
          [0, 1].flatMap((disc) =>
            ROOT.flatMap((r1) =>
              ROOT.flatMap((r2) =>
                K.flatMap((k) =>
                  E6.flatMap((e) =>
                    J.flatMap((j) => E6.map((f): Args => [axis, disc, r1, r2, k, e, j, f])),
                  ),
                ),
              ),
            ),
          ),
        ),
        KEY,
        6000,
      ),
    test: (axis, disc, r1, r2, k, e, j, f) => {
      if (r1 === r2) return "두 근이 같다";
      const A = lin(k, e);
      const C = lin(j, f);
      if (disc === 0 && (A(r1) !== 0 || C(r1) === 0)) return "버리는 까닭이 두 계수가 아니다";
      if (disc === 1 && (A(r1) === 0 || C(r1) !== 0)) return "버리는 까닭이 상수항이 아니다";
      if (A(r2) === 0 || C(r2) === 0) return "남는 값도 버려진다";
      if (Math.abs(r1 + r2) > 6 || Math.abs(r1 * r2) > 12) return "계수가 크다";
      return false;
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    count: 8,
    drop: (...[, , r1, r2]) =>
      `$a=${ft(Math.min(r1, r2))}$ 또는 $a=${ft(Math.max(r1, r2))}$`,
  },
  make(...args) {
    const [axis, disc, r1, r2, k, e, j, f] = args;
    const A = lin(k, e);
    const C = lin(j, f);
    const [zero, keep] = axis === 0 ? ["y", "x"] : ["x", "y"];
    const form = axis === 0 ? "x=c" : "y=c";
    const [lo, hi] = [Math.min(r1, r2), Math.max(r1, r2)];
    const fs = r1 === lo ? `${fac(r1)}${fac(r2)}` : `${fac(r2)}${fac(r1)}`;
    const rest = (a: number) => `${term(A(a), keep, true)}${konst(C(a), false)}`;
    const why =
      disc === 0
        ? `$a=${ft(r1)}$이면 $${keep}$의 계수도 $0$이 되어 주어진 식에서 $x$, $y$가 모두 없어지고 좌변이 상수 $${ft(C(r1))}$만 남으므로 직선이 아니다.`
        : `$a=${ft(r1)}$이면 상수항이 $0$이 되어 주어진 식은 $${term(A(r1), keep, true)}=0$, 즉 $${keep}=0$이므로 ${axis === 0 ? "$y$축" : "$x$축"} 자신이다. 이 직선은 ${axis === 0 ? "$y$축" : "$x$축"}과 만나므로 조건에 맞지 않는다.`;
    return {
      branch: `${disc === 0 ? "두 계수가 함께 0" : "상수항이 0"} · ${axis === 0 ? "y축" : "x축"}`,
      form: axis,
      slots: [equation(...args)],
      answer: `$${ft(r2)}$`,
      steps: [
        `직선이 ${axis === 0 ? "$y$축" : "$x$축"}과 만나지 않으려면 $${form}$ ($c\\neq 0$) 꼴이어야 하므로 $${zero}$의 계수는 $0$, $${keep}$의 계수와 상수항은 $0$이 아니어야 한다.`,
        `$${zero}$의 계수가 $0$이므로 $${quadText(r1, r2)}=0$, $${fs}=0$에서 $a=${ft(lo)}$ 또는 $a=${ft(hi)}$이다.`,
        why,
        `$a=${ft(r2)}$이면 주어진 식은 $${rest(r2)}=0$, 즉 $${keep}=${ft(-C(r2) / A(r2))}$이므로 ${axis === 0 ? "$y$축" : "$x$축"}과 만나지 않는다. 따라서 $a=${ft(r2)}$이다.`,
      ],
    };
  },
  check([text], axis) {
    // 다른 길: 식을 x · y · a 의 다항식으로 읽어, 없어져야 할 계수가 0 인 정수 a 를 -20 ~ 20 에서 모두 찾고 조건으로 거른다.
    const f = E(String(text));
    const q = (s: Parameters<typeof val>[0]) => {
      const v = val(s);
      return Number(v.n) / Number(v.d);
    };
    const at = (p: ReturnType<typeof E>, a: number) =>
      [0, 1, 2, 3].reduce((s, d) => s + q(coef(p, "a", d)) * a ** d, 0);
    const X = coef(f, "x", 1);
    const Y = coef(f, "y", 1);
    const C = coef(coef(f, "x", 0), "y", 0);
    const [gone, other] = axis === 0 ? [Y, X] : [X, Y];
    const roots: number[] = [];
    for (let a = -20; a <= 20; a++) if (close(at(gone, a), 0)) roots.push(a);
    const ok = roots.filter((a) => !close(at(other, a), 0) && !close(at(C, a), 0));
    if (ok.length !== 1 || roots.length !== 2) throw Error(`조건에 맞는 a 가 ${ok.length}개입니다.`);
    const [r2] = ok as [number];
    const r1 = roots.find((a) => a !== r2)!;
    // 해설의 두 판단이 다 드러나야 한다: 버린 값에서 남는 것(좌변의 상수 또는 남은 항) · 남는 값에서 직선 x=c 또는 y=c 의 c.
    // 하나만 보면 버리는 까닭에 닿지 않는 계수를 바꾼 발문을 못 가른다.
    const keep = E(axis === 0 ? "x" : "y");
    const [o1, c1] = [Math.round(at(other, r1)), Math.round(at(C, r1))];
    const [o2, c2] = [Math.round(at(other, r2)), Math.round(at(C, r2))];
    const dropped = close(o1, 0) ? n(c1) : product(n(o1), keep);
    // 없어져야 할 계수 자체도 — 그 부호를 통째로 바꾼 발문은 근이 같아 위의 둘로는 못 가른다.
    return { answer: `$${ft(r2)}$`, facts: [[gone, dropped, n(-c2, o2)]] };
  },
});
