/**
 * 7-5 두 직선이 수직이 되는 상수 (기본 · 단답형 · 그림 없음). 설계 §2 #7-5.
 *
 * 묶음 B «일반형의 계수 조건». 판단: ax+by+c=0 과 a'x+b'y+c'=0 이 수직 ⇔ aa'+bb'=0.
 * 막을 오해: aa'−bb'=0 으로 봄(그대로 풀면 정답과 다른 값 — 모든 문항에서 거른다).
 * 갈래(form): 0 첫 직선의 x의 계수가 k · 1 첫 직선의 y의 계수가 k · 2 첫 직선의 x의 계수가 k, 둘째 직선의 y의 계수가 k+e.
 * 기본이라 답의 k 에서 계수가 0 이 되는 문항은 거른다(그 경우는 7-9 가 맡는다).
 * 같은 수: x ↔ y 로 k 를 x의 계수에 맞추고, 부호(축 대칭) · 둘째 직선의 배수 · 상수항(평행이동)을 지운 열쇠(머리 `pc:`
 * · 재검토 HC20107a-4).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { sgn } from "../../mp";
import { guard, lineTex, poly, wr } from "./kit";

const KEY = "perpendicular-coef";
/** form · 첫 직선(문자가 아닌 계수 u, c1) · 둘째 직선(a2, b2, c2) · e(form 2 의 둘째 직선 y 계수 k+e) */
type Args = [
  form: number,
  u: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number,
  e: number,
];
const FORMS = [
  "첫 직선의 x의 계수가 k",
  "첫 직선의 y의 계수가 k",
  "두 직선에 k 가 하나씩",
];

/** k 에서 두 직선의 계수 */
function linesAt(k: number, ...x: Args) {
  const [form, u, c1, a2, b2, c2, e] = x;
  const L1 = form === 1 ? [u, k, c1] : [k, u, c1];
  const L2 = form === 2 ? [a2, k + e, c2] : [a2, b2, c2];
  return [L1, L2] as const;
}
/** aa'+bb'=0 (s=1) · aa'−bb'=0 (s=−1) 을 k 에 대해 푼다 — 모두 k 의 일차식이다 */
function solveK(s: number, ...x: Args): number | null {
  const f = (k: number) => {
    const [L1, L2] = linesAt(k, ...x);
    return L1[0]! * L2[0]! + s * L1[1]! * L2[1]!;
  };
  const A = f(1) - f(0);
  const B = f(0);
  if (A === 0) return null;
  return -B / A;
}
const gcd2 = (s: number, t: number): number =>
  t === 0 ? Math.abs(s) : gcd2(t, s % t);
const keyOf = (...x: Args) => {
  const [form, u, , a2, b2, , e] = x;
  if (form === 2) return `pc:2:${Math.abs(u)}:${Math.abs(a2)}:${Math.abs(e)}`;
  const [p, q] = form === 1 ? [b2, a2] : [a2, b2];
  const g = gcd2(p, q);
  return `pc:0:${Math.abs(u)}:${Math.abs(p / g)},${Math.abs(q / g)}`;
};
/** 재검토 HC20107a 까지의 열(앞 판의 차례). 57 의 첫 직선 · 60 의 둘째 직선을 바꾸었다(겹침). */
const PIN: readonly Args[] = [
  [0, 1, -3, 5, 5, -2, 0],
  [1, 3, 4, 2, -1, -4, 0],
  [0, -3, -3, -6, 4, 3, 0],
  [1, 4, -1, -2, -1, 5, 0],
  [0, -3, -1, -1, 3, 1, 0],
  [1, -5, -1, -4, 2, -2, 0],
  [0, -5, -3, -2, -6, 5, 0],
  [1, 2, 2, -2, -4, -4, 0],
  [0, 6, -1, -4, -6, -2, 0],
  [1, -4, -1, 9, 3, 1, 0],
];

export const perpendicularCoef = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "두 직선이 수직이 되는 상수",
  ability: "calculation",
  plan: "두 직선 ax+by+c=0, a'x+b'y+c'=0 이 수직일 조건 aa'+bb'=0 에 계수를 넣어 k 의 방정식을 푼다.",
  why: "일반형의 계수로 수직 조건을 세우는 판단 하나로 k 를 구한다.",
  concepts: [2, 3],
  pre: ["HC20105"],
  bundle: "일반형의 계수 조건",
  signed: true,
  prompt: [
    "두 직선 $kx+@y+@=0$, $@x+@y+@=0$이 서로 수직일 때, 상수 $k$의 값을 구하시오.",
    "두 직선 $@x+ky+@=0$, $@x+@y+@=0$이 서로 수직일 때, 상수 $k$의 값을 구하시오.",
    "두 직선 $kx+@y+@=0$, $@x+(k+@)y+@=0$이 서로 수직일 때, 상수 $k$의 값을 구하시오.",
  ],
  args: [],
  idle: {
    slots: [1, 4],
    why: "두 직선의 상수항은 기울기를 바꾸지 않으므로 수직 조건과 관계없다",
  },
  more: {
    domain:
      "계수는 0 이 아닌 -9 ~ 9 의 정수, 상수항은 0 이 아닌 -6 ~ 6 의 정수",
    when: "k 가 0 이 아닌 정수이고 발문에 없는 수다. aa'−bb'=0 으로 푼 값이 정답과 다르거나 없다. 답의 k 에서 네 계수가 모두 0 이 아니다.",
    branch: FORMS.join(" / "),
    load: "k 의 절댓값은 15 이하",
    each: () => PIN,
    test: (...x) => {
      const k = solveK(1, ...x);
      if (k === null || !Number.isInteger(k) || k === 0)
        return "k 가 0 이 아닌 정수가 아니다";
      if (Math.abs(k) > 15) return "k 가 크다";
      const [L1, L2] = linesAt(k, ...x);
      if ([...L1.slice(0, 2), ...L2.slice(0, 2)].some((v) => v === 0))
        return "답의 k 에서 계수가 0 이다";
      const w = solveK(-1, ...x);
      if (w === k) return "aa'−bb'=0 으로 푼 값이 정답과 같다";
      const [form, u, c1, a2, b2, c2, e] = x;
      const shown = [u, c1, a2, form === 2 ? e : b2, c2];
      if (shown.includes(k)) return "답이 발문에 있는 수다";
      if (form === 2 && Math.abs(u) === Math.abs(a2))
        return "두 직선의 문자가 아닌 계수가 같다";
      return false;
    },
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    audit: (...x) => {
      // 다른 길: 기울기의 곱이 −1 — 답의 k 에서 계수가 0 이 아니므로 같은 값이 나와야 한다
      const k = solveK(1, ...x)!;
      const [L1, L2] = linesAt(k, ...x);
      const prod = ((-L1[0]! / L1[1]!) * -L2[0]!) / L2[1]!;
      return Math.abs(prod + 1) > 1e-9 ? "기울기의 곱이 −1 이 아니다" : false;
    },
  },
  make(...x) {
    const [form, u, c1, a2, b2, c2, e] = x;
    const k = solveK(1, ...x)!;
    const l1 =
      form === 1
        ? `${poly([
            [u, "x"],
            [1, "ky"],
            [c1, ""],
          ])}=0`
        : `${poly([
            [1, "kx"],
            [u, "y"],
            [c1, ""],
          ])}=0`;
    const l2 =
      form === 2
        ? `${poly([[a2, "x"]])}+(k${sgn(e)})y${sgn(c2)}=0`
        : lineTex([a2, b2, c2]);
    // aa'+bb' 에 계수를 넣은 식
    const [A1, B1] = form === 1 ? [wr(u), "k"] : ["k", wr(u)];
    const [A2, B2] = form === 2 ? [wr(a2), `(k${sgn(e)})`] : [wr(a2), wr(b2)];
    const prodText = `${A1}\\times ${A2}+${B1}\\times ${B2}`;
    const expand = (() => {
      // 정리한 일차식 Ak+B
      const f = (t: number) => {
        const [L1, L2] = linesAt(t, ...x);
        return L1[0]! * L2[0]! + L1[1]! * L2[1]!;
      };
      const A = f(1) - f(0);
      const B = f(0);
      return { A, B };
    })();
    const lin = poly([
      [expand.A, "k"],
      [expand.B, ""],
    ]);
    const steps = [
      `두 직선 $ax+by+c=0$, $a'x+b'y+c'=0$이 서로 수직이면 $aa'+bb'=0$이다.`,
      `두 직선 $${l1}$, $${l2}$에서 $${prodText}=0$이다.`,
      `정리하면 $${lin}=0$이므로 $k=${k}$이다.`,
      `이때 두 직선의 기울기는 $${slopeTex(linesAt(k, ...x)[0])}$, $${slopeTex(linesAt(k, ...x)[1])}$이고, 그 곱이 $-1$임을 확인할 수 있다.`,
    ];
    return guard({
      branch: FORMS[form]!,
      form,
      slots:
        form === 2
          ? [u, c1, a2, e, c2]
          : form === 1
            ? [u, c1, a2, b2, c2]
            : [u, c1, a2, b2, c2],
      answer: `$${k}$`,
      steps,
    });
  },
  check(slots, form) {
    const v = slots.map(int);
    // 다른 길: k 를 -30 ~ 30 에서 넣어 기울기의 곱이 −1 인 값(계수가 0 이 아닌 경우)을 찾는다
    const hits: number[] = [];
    for (let k = -30; k <= 30; k++) {
      const L1 = form === 1 ? [v[0]!, k] : [k, v[0]!];
      const L2 = form === 2 ? [v[2]!, k + v[3]!] : [v[2]!, v[3]!];
      if ([...L1, ...L2].some((t) => t === 0)) continue;
      if (L1[0]! * L2[0]! === -L1[1]! * L2[1]!) hits.push(k);
    }
    need(hits.length === 1, "그런 k 가 하나가 아닙니다.");
    return res(hits[0]!);
  },
});

/** 기울기 −a/b 의 글 */
function slopeTex(L: readonly number[]) {
  const [a, b] = L as [number, number];
  const g = gcdLocal(a, b);
  let [p, q] = [-a / g, b / g];
  if (q < 0) [p, q] = [-p, -q];
  return q === 1 ? `${p}` : `${p < 0 ? "-" : ""}\\dfrac{${Math.abs(p)}}{${q}}`;
}
const gcdLocal = (x: number, y: number): number =>
  y ? gcdLocal(y, x % y) : Math.abs(x);
