/**
 * 5-7 세 점이 한 직선 위에 있도록 하는 모든 a 의 값의 합 — 문자가 두 점에 (응용 · 객관식 · 그림 없음). 설계 §2.
 *
 * 묶음 «세 점이 한 직선 위»(5-6 과 같은 판단: 두 점씩 잡은 기울기가 같다). 더해지는 판단: 문자가 두 점에 들어 기울기의
 * 같음이 a 의 이차방정식이 된다 — 두 근을 모두 답에 넣는다(근이 정수면 인수분해, 아니면 근과 계수의 관계).
 * 빼면(근 하나만 답하면) 다른 값이 나온다(`drop`).
 * 갈래: 두 근이 정수 / 두 근이 무리수.
 * 이 유형에서는 두 근에서 세 점이 모두 서로 다르다(겹치는 점을 버리는 판단은 5-8 · 5-9 가 맡는다).
 *
 * 점은 A(p, a), B(a + u, q), C(s, t) 이다. u = 0 이면 두 근의 합이 늘 C 의 두 좌표의 합 s + t 가 되어 풀지 않고 맞히는
 * 꼴이 되므로 u ≠ 0 만 둔다(합은 s + t − u).
 *
 * 같은 수: a 에 대한 이차방정식(두 근의 합과 곱)이 같으면 같은 문항이다. 근이 정수면 그 a 에서의 세 점의 배치 열쇠를
 * 5-6 · 5-8 · 5-9 와 함께 쓴다.
 */
import { E, n, product, total } from "../../check";
import { seat, signSafe } from "../../more";
import { spec, type Wrong } from "../../spec";
import {
  P,
  close,
  denOf,
  ft,
  konst,
  lin,
  pick,
  sg,
  term,
  whole,
  wr,
} from "./kit";
import { collinearKey } from "./collinear-one";

const KEY = "collinear-sum";
/** A(p, a), B(a + u, q), C(s, t) */
type Args = [p: number, u: number, q: number, s: number, t: number];
const R = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
const U = [-3, -2, -1, 1, 2, 3];

/** B 의 x좌표 글 a + u */
const bxText = (u: number) => `a${konst(u, false)}`;
/**
 * (q − a)(s − p) = (t − a)(a + u − p) 를 a² − Sa + Π = 0 으로: S = s + t − u, Π = q(s − p) − t(u − p)
 */
const quadOf = (...[p, u, q, s, t]: Args) => ({
  S: s + t - u,
  Pi: q * (s - p) - t * (u - p),
});
const rootsOf = (S: number, Pi: number) => {
  const D = S * S - 4 * Pi;
  if (D <= 0) return null;
  const r = Math.sqrt(D);
  return [(S - r) / 2, (S + r) / 2] as const;
};
const quadText = (S: number, Pi: number) =>
  `a^2${term(-S, "a", false)}${konst(Pi, false)}`;
/** 분모 (a + u) − p 의 글 — 괄호를 풀어 a + (u − p) 로 */
const denText = (u: number, p: number) =>
  u - p === 0 ? "a" : `(a${sg(u - p)})`;

function slips(...a: Args) {
  const [p, u, q, s, t] = a;
  const { S, Pi } = quadOf(...a);
  const roots = rootsOf(S, Pi)!;
  const bx = bxText(u);
  // 두 근의 합의 부호만 바꾼 값(−S)은 두지 않는다 — 정답과 부호만 다른 보기는 `signSafe` 가 뺀다.
  // 잘못 세운 식도 a² − va + c = 0 꼴이다. 그 식이 서로 다른 두 실근을 가질 때만 «합 v»가 글대로 나온다.
  const out = [
    {
      v: Pi,
      c: null as number | null,
      why: `이차방정식 $${quadText(S, Pi)}=0$에서 두 근의 합 대신 두 근의 곱 $${ft(Pi)}$를 구했다.`,
    },
    {
      // (q − a)(s − p) = (t − a)(a + u + p)
      v: s + t - u - 2 * p,
      c: q * (s - p) - t * (u + p),
      why: `두 점 $${P("A")}$, $${P("B")}$를 지나는 직선의 기울기의 분모에서 $${ft(p)}$를 빼지 않고 더해 $${bx}+${wr(p)}$로 세웠다.`,
    },
    {
      // (q − a)(t − a) = (s − p)(a + u − p)
      v: q + t + s - p,
      c: q * t - (s - p) * (u - p),
      why: `한쪽 기울기의 분자와 분모를 바꾸어 $\\dfrac{${ft(q)}-a}{${bx}-${wr(p)}}=\\dfrac{${ft(s)}-${wr(p)}}{${ft(t)}-a}$로 세웠다.`,
    },
    {
      // (q − a)(s − p) = (t − a)(p − a − u)
      v: t - u - s + 2 * p,
      c: -t * (u - p) - q * (s - p),
      why: `한쪽 기울기만 빼는 순서를 바꾸어 $\\dfrac{${ft(q)}-a}{${ft(p)}-(${bx})}=\\dfrac{${ft(t)}-a}{${ft(s)}-${wr(p)}}$로 세웠다.`,
    },
  ].filter((w) => w.c === null || w.v * w.v - 4 * w.c > 0);
  if (whole(roots[1]))
    out.push(
      {
        v: roots[1],
        c: null,
        why: `두 근 $${ft(roots[0])}$, $${ft(roots[1])}$ 가운데 큰 근 하나만 답했다.`,
      },
      {
        v: roots[0],
        c: null,
        why: `두 근 $${ft(roots[0])}$, $${ft(roots[1])}$ 가운데 작은 근 하나만 답했다.`,
      },
    );
  return out;
}
const distinct = (...a: Args) => {
  // 정답과 부호만 다른 값은 `signSafe` 가 빼므로 처음부터 센 값에 넣어 둔다.
  const { S } = quadOf(...a);
  const seen = [S, -S];
  return slips(...a).filter(
    (w) =>
      whole(w.v * 6) &&
      denOf(w.v) <= 6 &&
      !seen.some((v) => close(v, w.v)) &&
      seen.push(w.v),
  );
};
const pointsAt =
  (...[p, u, q, s, t]: Args) =>
  (a: number) =>
    [
      [p, a],
      [a + u, q],
      [s, t],
    ] as const;

export const collinearSum = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "세 점이 한 직선 위에 있도록 하는 모든 a의 값의 합",
  ability: "calculation",
  plan: "두 점 A, B를 지나는 직선과 두 점 A, C를 지나는 직선의 기울기가 같다고 놓고 분모를 없애 a의 이차방정식을 세운 뒤, 두 근의 합을 구한다.",
  why: "기울기가 같다는 판단에, 문자가 두 점에 들어 이차방정식이 되므로 두 근을 모두 답에 넣는 판단이 더해진다.",
  concepts: [5],
  pre: [],
  bundle: "세 점이 한 직선 위",
  prompt: `세 점 $${P("A")}(@, a)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$가 한 직선 위에 있도록 하는 모든 실수 $a$의 값의 합은?`,
  args: [],
  more: {
    domain:
      "p, q, s, t 는 0 이 아닌 -5 ~ 5 의 정수, u 는 0 이 아닌 -3 ~ 3 의 정수",
    when: "이차방정식이 서로 다른 두 실근을 가지고, 두 근 어느 것에서도 세 점이 서로 다르며 A, B 의 x좌표가 다르다. 근에 0 이 없다(근 하나만 답해도 합이 되는 꼴). 서로 다른 오답이 넷이다.",
    branch: "두 근이 정수 / 두 근이 무리수",
    load: "근의 합의 절댓값 10 이하",
    each: () =>
      pick(
        R.flatMap((p) =>
          U.flatMap((u) =>
            R.flatMap((q) =>
              R.flatMap((s) => R.map((t): Args => [p, u, q, s, t])),
            ),
          ),
        ),
        KEY,
        5000,
      ),
    test: (...a) => {
      const [p, u, q, s, t] = a;
      if (p === s || q === t) return "근에서 두 점이 겹칠 수 있다";
      if (u === p) return "분모가 a 하나";
      const { S, Pi } = quadOf(...a);
      const roots = rootsOf(S, Pi);
      if (!roots) return "서로 다른 두 실근이 없다";
      // 근에서 A 와 B 의 x좌표가 같으면 기울기를 쓸 수 없다. A 와 B 가 겹치는지도 함께 본다.
      if (roots.some((r) => close(r + u, p)))
        return "근에서 A, B 의 x좌표가 같다";
      // 근 하나가 0 이면 다른 근 하나만 답해도 합과 같다.
      if (roots.some((r) => close(r, 0))) return "근이 0";
      if (Math.abs(S) > 10 || close(S, 0)) return "합이 크거나 0";
      if (!whole(roots[0]) && whole(roots[0] * 2)) return "근이 분수";
      if (Math.abs(Pi) > 40) return "곱이 크다";
      if (distinct(...a).length < 4) return "서로 다른 오답이 넷이 안 된다";
      return false;
    },
    twin: (...a) => {
      const { S, Pi } = quadOf(...a);
      return `C7:${S}:${Pi}`;
    },
    same: (...a) => {
      const { S, Pi } = quadOf(...a);
      const roots = rootsOf(S, Pi)!;
      const at = pointsAt(...a);
      return [
        `C7:${S}:${Pi}`,
        ...(whole(roots[0])
          ? roots.map((r) => collinearKey(at(Math.round(r))))
          : []),
      ];
    },
    count: 10,
    drop: (...a) => {
      const { S, Pi } = quadOf(...a);
      const roots = rootsOf(S, Pi)!;
      return whole(roots[1]) ? `$${ft(roots[1])}$` : `$${ft(Pi)}$`;
    },
    audit: (...a) => {
      const [p, u, q, s, t] = a;
      const { S, Pi } = quadOf(...a);
      // 식 (좌변) − (우변) 을 a = 0, ±1 에서 재어 이차식의 계수를 얻는다.
      const coefs = (f: (a: number) => number) => {
        const c0 = f(0);
        const c1 = (f(1) - f(-1)) / 2;
        const c2 = (f(1) + f(-1)) / 2 - c0;
        return [c2, c1, c0] as const;
      };
      // 다른 길: 세 점의 넓이 식 (xB − xA)(yC − yA) − (yB − yA)(xC − xA) = 0
      const [b2, b1, b0] = coefs(
        (x) => (x + u - p) * (t - x) - (q - x) * (s - p),
      );
      if (!close(-b1 / b2, S) || !close(b0 / b2, Pi))
        return "넓이 식의 이차식이 다르다";
      // 오류를 글대로: 잘못 세운 식의 두 실근의 합
      const sumOf = (f: (a: number) => number) => {
        const [c2, c1, c0] = coefs(f);
        return c2 !== 0 && c1 * c1 - 4 * c2 * c0 > 0 ? -c1 / c2 : null;
      };
      const literal = [
        sumOf((x) => (q - x) * (s - p) - (t - x) * (x + u + p)), // 분모에서 p 를 더함
        sumOf((x) => (q - x) * (t - x) - (s - p) * (x + u - p)), // 한쪽의 분자와 분모를 바꿈
        sumOf((x) => (q - x) * (s - p) - (t - x) * (p - x - u)), // 한쪽만 빼는 순서를 바꿈
      ];
      for (const w of slips(...a))
        if (w.c !== null && !literal.some((v) => v !== null && close(v, w.v)))
          return "오답 설명대로 다시 구한 값이 다르다";
      return false;
    },
  },
  make(p, u, q, s, t) {
    const { S, Pi } = quadOf(p, u, q, s, t);
    const roots = rootsOf(S, Pi)!;
    const ints = whole(roots[0]);
    const bx = bxText(u);
    const wrong: Wrong[] = distinct(p, u, q, s, t).map((x) => [ft(x.v), x.why]);
    const fac = (r: number) => `(a${sg(-Math.round(r))})`;
    const last = ints
      ? `$${quadText(S, Pi)}=0$에서 $${fac(roots[0])}${fac(roots[1])}=0$이므로 $a=${ft(roots[0])}$ 또는 $a=${ft(roots[1])}$이고, 두 근에서 세 점은 모두 서로 다르다. 따라서 모든 $a$의 값의 합은 $${ft(roots[0])}+${wr(roots[1])}=${ft(S)}$이다.`
      : `이차방정식 $${quadText(S, Pi)}=0$의 판별식은 $${wr(-S)}^2-4\\times ${wr(Pi)}=${ft(S * S - 4 * Pi)}>0$이므로 서로 다른 두 실근을 가지고, 두 근에서 세 점은 모두 서로 다르다. 따라서 근과 계수의 관계에 의하여 모든 $a$의 값의 합은 $${ft(S)}$이다.`;
    return signSafe(
      {
        branch: ints ? "두 근이 정수" : "두 근이 무리수",
        slots: [p, bx, q, s, t],
        answer: `$${ft(S)}$`,
        steps: [
          `$${bx}=${ft(p)}$, 곧 $a=${ft(p - u)}$이면 두 점 $${P("A")}(${ft(p)}, ${ft(p - u)})$, $${P("B")}(${ft(p)}, ${ft(q)})$의 $x$좌표가 같아 직선 $${P("AB")}$는 $x=${ft(p)}$이고, 점 $${P("C")}$의 $x$좌표 $${ft(s)}$는 $${ft(p)}$가 아니므로 세 점은 한 직선 위에 있지 않다. 그래서 $a\\ne ${ft(p - u)}$이고 두 점 $${P("A")}$, $${P("B")}$의 $x$좌표는 다르다.`,
          `두 점 $${P("A")}$, $${P("B")}$를 지나는 직선의 기울기 $\\dfrac{${ft(q)}-a}{${bx}-${wr(p)}}$와 두 점 $${P("A")}$, $${P("C")}$를 지나는 직선의 기울기 $\\dfrac{${ft(t)}-a}{${ft(s)}-${wr(p)}}$가 같아야 한다.`,
          `분모를 없애면 $(${ft(q)}-a)\\times ${wr(s - p)}=(${ft(t)}-a)${denText(u, p)}$이고, 정리하면 $${quadText(S, Pi)}=0$이다.`,
          last,
        ],
        wrong,
      },
      seat([p, u, q, s, t]),
    );
  },
  check(slots) {
    const [p, bx, q, s, t] = slots.map(String);
    const [k, u] = lin(bx!);
    const [P0, Q0, S0, T0] = [p, q, s, t].map((x) => lin(x!)[1]) as [
      number,
      number,
      number,
      number,
    ];
    if (k !== 1) throw Error("B 의 x좌표가 a + u 꼴이 아닙니다.");
    // 다른 길: 세 점의 넓이 식 (a + u − p)(t − a) − (q − a)(s − p) = 0 을 전개해 a² 계수와 a 의 계수로 두 근의 합을 구한다.
    const A2 = -1;
    const A1 = T0 - (u - P0) + (S0 - P0);
    const A0 = (u - P0) * T0 - Q0 * (S0 - P0);
    if (A1 * A1 - 4 * A2 * A0 <= 0)
      throw Error("서로 다른 두 실근이 없습니다.");
    if (P0 === S0 || Q0 === T0) throw Error("세 점이 겹칠 수 있습니다.");
    // 두 근의 합만으로는 A · B 의 좌표를 바꾼 발문을 못 가르므로, 해설에 이차식 전체가 있어야 한다.
    const a = E("a");
    const f = total(product(a, a), product(n(A1 / A2), a), n(A0 / A2));
    return { answer: `$${ft(-A1 / A2)}$`, facts: [[f]] };
  },
});
