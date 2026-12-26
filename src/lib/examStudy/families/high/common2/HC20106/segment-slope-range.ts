/**
 * 6-9 m 꼴 직선이 선분과 만나는 m 의 범위 (응용 · 단답형 · 그림 없음). 설계 §2.
 *
 * 묶음 «정점을 지나는 직선과 선분». 판단 둘: ① 주어진 식을 정리해 m 의 값에 관계없이 지나는 점 P 를 찾고, 기울기가 m 임을
 * 본다 ② 선분의 두 끝점까지의 기울기로 범위를 정한다 — 한 끝점이 P 의 바로 위 · 아래면 그 직선은 기울기가 없어 주어진 식으로
 * 나타낼 수 없고 범위가 한쪽으로 열린다. 선분과 «만나도록»이므로 끝점을 지나는 직선도 든다(등호).
 * 갈래: 두 끝점이 정점의 한쪽 / 한 끝점이 정점의 바로 위 · 아래. 두 끝점이 정점의 양쪽이면(범위가 둘로 갈린다) 6-10 의 것이다.
 * 막을 오해(`drop`): 정점의 좌표를 부호를 바꿔 읽음 — 그 범위가 모든 문항에서 정답과 다르다(`test`).
 * 흔한 실수(총괄 결정 5): 정점의 두 좌표를 맞바꿈 · 기울기를 x좌표의 차 / y좌표의 차로 뒤집음 — 그 범위가 정답과 같으면 거른다.
 * 검산(`check`)은 기울기의 공식을 쓰지 않는다: 두 끝점에서 식의 값의 곱이 0 이하인 m 을 m 의 부등식으로 푼다.
 */
import { E, type Q, eq, q as qn, res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  SYM,
  close,
  denOf,
  ft,
  kLineText,
  lineText,
  pick,
  placeKey,
  samePt,
  scrub,
  span,
  wr,
} from "./kit";
import { isZero, num, qat, qmeet, qtex, splitK } from "./read";

const KEY = "segment-slope-range";
/** 정점 P · 끝점 A · 끝점 B */
type Args = [
  p: number,
  q: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
];
const BRANCH = [
  "두 끝점이 정점의 한쪽",
  "한 끝점이 정점의 바로 위 · 아래",
] as const;

/** m 의 범위: 두 값 사이 · 한쪽 · 두 값의 바깥(범위가 둘로 갈림) · 정해지지 않음 */
export type Range =
  | { kind: "between" | "out"; lo: number; hi: number }
  | { kind: "ge" | "le"; at: number }
  | { kind: "other" };
/** 점 P 를 지나고 기울기가 m 인 직선이 선분 AB 와 만나는 m 의 범위 */
export function rangeOf(P: Pt, A: Pt, B: Pt): Range {
  const dx = [A[0] - P[0], B[0] - P[0]];
  if (samePt(A, P) || samePt(B, P)) return { kind: "other" };
  if (close(dx[0], 0) && close(dx[1], 0)) return { kind: "other" };
  if (close(dx[0], 0) || close(dx[1], 0)) {
    // 한 끝점 V 가 P 의 바로 위 · 아래: 다른 끝점 O 의 기울기에서 V 쪽으로 한없이
    const [V, O] = close(dx[0], 0) ? [A, B] : [B, A];
    const s = (O[1] - P[1]) / (O[0] - P[0]);
    const up = V[1] > P[1] === O[0] > P[0];
    return { kind: up ? "ge" : "le", at: s };
  }
  const sA = (A[1] - P[1]) / dx[0];
  const sB = (B[1] - P[1]) / dx[1];
  if (close(sA, sB)) return { kind: "other" };
  const [lo, hi] = [Math.min(sA, sB), Math.max(sA, sB)];
  return { kind: dx[0] * dx[1] > 0 ? "between" : "out", lo, hi };
}
/** 답의 글(`$…$` 째) */
export const rangeText = (r: Range): string =>
  r.kind === "between"
    ? `$${ft(r.lo)}\\le m\\le ${ft(r.hi)}$`
    : r.kind === "out"
      ? `$m\\le ${ft(r.lo)}$ 또는 $m\\ge ${ft(r.hi)}$`
      : r.kind === "ge"
        ? `$m\\ge ${ft(r.at)}$`
        : r.kind === "le"
          ? `$m\\le ${ft(r.at)}$`
          : "";
const sameRange = (r: Range, s: Range) =>
  r.kind !== "other" && rangeText(r) === rangeText(s);
/** 기울기를 x좌표의 차 / y좌표의 차로 뒤집어 읽은 범위(같은 짜임에서 두 기울기만 뒤집는다) */
function inverted(P: Pt, A: Pt, B: Pt, r: Range): Range {
  const inv = (X: Pt) =>
    close(X[1], P[1]) ? NaN : (X[0] - P[0]) / (X[1] - P[1]);
  if (r.kind === "between" || r.kind === "out") {
    const [u, v] = [inv(A), inv(B)];
    if (!Number.isFinite(u) || !Number.isFinite(v) || close(u, v))
      return { kind: "other" };
    return { kind: r.kind, lo: Math.min(u, v), hi: Math.max(u, v) };
  }
  if (r.kind === "ge" || r.kind === "le") {
    const O = close(A[0], P[0]) ? B : A;
    const u = inv(O);
    return Number.isFinite(u) ? { kind: r.kind, at: u } : { kind: "other" };
  }
  return r;
}

function solveIt(...[p, q, ax, ay, bx, by]: Args) {
  const P: Pt = [p, q];
  const A: Pt = [ax, ay];
  const B: Pt = [bx, by];
  const r = rangeOf(P, A, B);
  const slope = (X: Pt) => (close(X[0], p) ? NaN : (X[1] - q) / (X[0] - p));
  return {
    P,
    A,
    B,
    r,
    sA: slope(A),
    sB: slope(B),
    miss: rangeOf([-p, -q], A, B),
    traps: [rangeOf([q, p], A, B), inverted(P, A, B, r)],
  };
}

function bad(...a: Args): string | false {
  const [p, q, ax, , bx] = a;
  if (!p || !q || Math.abs(p) === Math.abs(q))
    return "정점이 축 위에 있거나 두 좌표의 절댓값이 같다";
  const { A, B, r, sA, sB, miss, traps } = solveIt(...a);
  const nice = (v: number) =>
    !Number.isFinite(v) || (denOf(v) <= 3 && Math.abs(v) <= 5);
  return (
    (samePt(A, B) && "두 끝점이 같다") ||
    ((r.kind === "other" || r.kind === "out") &&
      "한 구간이나 한쪽 범위가 아니다") ||
    (close(bx, p) && "바로 위 · 아래의 끝점은 A 로 둔다") ||
    (close(ax, p) && close(A[1], q) && "끝점이 정점이다") ||
    (![sA, sB].every(nice) && "기울기의 분모가 크거나 기울기가 크다") ||
    ([sA, sB].some((v) => close(v, 0)) && "끝점의 기울기가 0 이다") ||
    (miss.kind === "other" && "정점의 부호를 바꿔 읽으면 범위가 서지 않는다") ||
    (sameRange(miss, r) && "정점의 부호를 바꿔 읽어도 정답이다") ||
    (traps.some((t) => sameRange(t, r)) && "흔한 실수대로 풀어도 정답이다")
  );
}

function* candidates(): Generator<Args> {
  for (const p of span(-3, 3))
    for (const q of span(-3, 3)) {
      if (!p || !q) continue;
      for (const ax of span(-5, 5))
        for (const ay of span(-5, 5))
          for (const bx of span(-5, 5))
            for (const by of span(-5, 5)) {
              // 차례를 하나로: 두 끝점이 한쪽이면 A 의 x좌표가 B 보다 작다(바로 위 · 아래의 끝점은 A)
              if (ax !== p && ax >= bx) continue;
              yield [p, q, ax, ay, bx, by];
            }
    }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  const vertical = (a: Args) => a[2] === a[0];
  return (pool = [
    ...pick(
      ok.filter((a) => !vertical(a)),
      `${KEY}:${BRANCH[0]}`,
      1500,
    ),
    ...pick(ok.filter(vertical), `${KEY}:${BRANCH[1]}`, 1500),
  ]);
};

/** 정점을 원점으로 옮긴 두 끝점의 배치(대칭 · 배수 · 끝점의 차례를 지운다) — 6-10 과 나눠 쓴다 */
export function segmentKey(P: Pt, A: Pt, B: Pt): string {
  const d = (X: Pt): Pt => [X[0] - P[0], X[1] - P[1]];
  const k1 = placeKey([d(A), d(B)], SYM);
  const k2 = placeKey([d(B), d(A)], SYM);
  return `ms:${k1 < k2 ? k1 : k2}`;
}
/** m 꼴 직선 mx-y-pm+q 의 지면 글과, 해설의 «y-q=m(x-p)» */
export const mLine = (P: Pt) => ({
  text: kLineText([0, -1, P[1]], [1, 0, -P[0]], "m"),
  pointSlope: `${lineText([0, 1, -P[1]])}=m(${lineText([1, 0, -P[0]])})`,
});
/** 해설의 첫 줄: 정점과 기울기 */
export const fixedStep = (P: Pt) =>
  `주어진 식을 정리하면 $${mLine(P).pointSlope}$이다. 이 식은 $m$의 값에 관계없이 $x=${ft(P[0])}$, $y=${ft(P[1])}$일 때 성립하므로, 이 직선은 점 $\\mathrm{P}(${ft(P[0])}, ${ft(P[1])})$을 지나고 기울기가 $m$인 직선이다.`;
/** 정점과 끝점을 잇는 직선의 기울기 글 */
export const slopeStep = (P: Pt, X: Pt, name: string) =>
  `직선 $\\mathrm{P${name}}$의 기울기는 $\\dfrac{${ft(X[1])}-${wr(P[1])}}{${ft(X[0])}-${wr(P[0])}}=${ft((X[1] - P[1]) / (X[0] - P[0]))}$`;
const side = (X: Pt, P: Pt) => (X[0] > P[0] ? "오른쪽" : "왼쪽");

export const segmentSlopeRange = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "m 꼴 직선이 선분과 만나는 m의 값의 범위",
  ability: "understanding",
  plan: "주어진 식을 정리해 m의 값에 관계없이 지나는 점과 기울기 m을 찾고, 그 점과 선분의 두 끝점을 잇는 직선의 기울기로 m의 범위를 정한다.",
  why: "정점을 찾는 판단과, 정점과 끝점을 잇는 직선의 기울기로 범위를 정하는 판단이 든다. 한 끝점이 정점의 바로 위나 아래에 있으면 그 직선은 기울기가 없어 주어진 식으로 나타낼 수 없고, 범위가 한쪽으로 열린다.",
  concepts: [3],
  pre: [],
  bundle: "정점을 지나는 직선과 선분",
  idle: {
    slots: [1],
    why: "끝점 A 가 정점의 바로 위 · 아래인 갈래에서 A 의 y좌표는 정점의 위인지 아래인지만 답에 든다 — 직선 PA 는 기울기가 없어 범위의 끝이 되지 않는다.",
  },
  prompt: `두 점 $\\mathrm{A}(@, @)$, $\\mathrm{B}(@, @)$에 대하여 직선 $@=0$이 선분 $\\overline{\\mathrm{AB}}$와 만나도록 하는 실수 $m$의 값의 범위를 구하시오.`,
  args: [],
  more: {
    domain:
      "정점은 좌표가 0 이 아니고 두 좌표의 절댓값이 다른 -3 ~ 3 의 정수. 끝점은 좌표가 -5 ~ 5 의 정수. 직선은 y-q=m(x-p) 를 옮긴 mx-y-pm+q=0 꼴",
    when: "두 끝점이 정점의 한쪽에 있고 정점과 한 직선 위에 있지 않거나, 끝점 A 가 정점의 바로 위 · 아래에 있다. 끝점까지의 기울기는 0 이 아니다.",
    branch: BRANCH.join(" / "),
    load: "기울기의 분모 3 이하 · 절댓값 5 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (p, q) => [`P:${p},${q}`],
    same: (...a) => {
      const { P, A, B } = solveIt(...a);
      return [segmentKey(P, A, B)];
    },
    count: 8,
    drop: (...a) => rangeText(solveIt(...a).miss),
    audit(...a) {
      // 다른 길: 범위 안의 기울기로 그은 직선은 선분과 만나고, 범위 밖의 기울기로 그은 직선은 만나지 않는다
      const { P, A, B, r } = solveIt(...a);
      const meets = (m: number) => {
        const f = (X: Pt) => m * (X[0] - P[0]) - (X[1] - P[1]);
        return f(A) * f(B) <= 1e-9;
      };
      if (r.kind === "between")
        return (
          (!meets((r.lo + r.hi) / 2) ||
            meets(r.hi + 0.5) ||
            meets(r.lo - 0.5)) &&
          "범위 안 · 밖의 기울기가 맞지 않는다"
        );
      if (r.kind === "ge")
        return (
          (!meets(r.at + 100) || meets(r.at - 0.5)) && "한쪽 범위가 맞지 않는다"
        );
      if (r.kind === "le")
        return (
          (!meets(r.at - 100) || meets(r.at + 0.5)) && "한쪽 범위가 맞지 않는다"
        );
      return "범위가 서지 않는다";
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const { P, A, B, r, sA, sB } = solveIt(...a);
    const [p] = P;
    const vertical = close(A[0], p);
    const steps = vertical
      ? [
          fixedStep(P),
          `점 $\\mathrm{A}$는 점 $\\mathrm{P}$와 $x$좌표가 같으므로 점 $\\mathrm{P}$의 바로 ${A[1] > P[1] ? "위" : "아래"}에 있다. 직선 $\\mathrm{PA}$는 직선 $x=${ft(p)}$이고 기울기가 없으므로 주어진 식으로 나타낼 수 없다.`,
          `${slopeStep(P, B, "B")}이다. 점 $\\mathrm{B}$가 점 $\\mathrm{P}$의 ${side(B, P)}에 있으므로, 점 $\\mathrm{P}$를 지나는 직선을 직선 $\\mathrm{PB}$에서 직선 $\\mathrm{PA}$ 쪽으로 돌리면 선분 $\\overline{\\mathrm{AB}}$와 계속 만나고 기울기는 $${ft(sB)}$에서 한없이 ${r.kind === "ge" ? "커진다" : "작아진다"}.`,
          `따라서 ${rangeText(r)}이다.`,
        ]
      : [
          fixedStep(P),
          `${slopeStep(P, A, "A")}, ${slopeStep(P, B, "B")}이다.`,
          `두 점 $\\mathrm{A}$, $\\mathrm{B}$가 모두 점 $\\mathrm{P}$의 ${side(A, P)}에 있으므로, 점 $\\mathrm{P}$를 지나는 직선은 기울기가 $${ft(sA)}$와 $${ft(sB)}$ 사이(두 값 포함)일 때 선분 $\\overline{\\mathrm{AB}}$와 만난다.`,
          `따라서 ${rangeText(r)}이다.`,
        ];
    return scrub({
      branch: BRANCH[vertical ? 1 : 0],
      slots: [ft(A[0]), ft(A[1]), ft(B[0]), ft(B[1]), mLine(P).text],
      answer: rangeText(r),
      steps,
    });
  },
  check([ax, ay, bx, by, text]) {
    return checkRange(text, [num(ax), num(ay)], [num(bx), num(by)]);
  },
});

/**
 * 검산: m 꼴 직선이 두 점을 잇는 선분과 만나는 m 의 범위. 식을 m 에 대하여 나눈 두 일차식 F0 + m·F1 에서, 끝점에서의 값
 * a + m·b 의 곱이 0 이하인 m 을 푼다(기울기의 공식을 쓰지 않는다). 정점은 F0 = F1 = 0 의 해.
 */
export function checkRange(
  text: string,
  A: readonly [Q, Q],
  B: readonly [Q, Q],
) {
  const [F0, F1] = splitK(text, "m");
  const P = qmeet(F0, F1);
  const [a1, b1] = [qat(F0, A), qat(F1, A)];
  const [a2, b2] = [qat(F0, B), qat(F1, B)];
  const zero = qn(0);
  const point = [eq("x", P[0]), eq("y", P[1])];
  if (isZero(b1) || isZero(b2)) {
    // 한 끝점이 정점의 바로 위 · 아래 — 그 끝점에서 식의 값은 m 과 무관한 수 c(0 이 아니다)
    const [c, a, b] = isZero(b1) ? [a1, a2, b2] : [a2, a1, b1];
    if (isZero(c) || isZero(b)) throw Error("범위가 정해지지 않습니다.");
    const root = a.neg().div(b);
    // c·(a + m·b) ≤ 0
    const le = c.mul(b).cmp(zero) > 0;
    return res(
      le ? `$m\\le ${qtex(root)}$` : `$m\\ge ${qtex(root)}$`,
      point,
      E(qtex(root)),
    );
  }
  const [r1, r2] = [a1.neg().div(b1), a2.neg().div(b2)];
  if (r1.eq(r2)) throw Error("범위가 정해지지 않습니다.");
  const [lo, hi] = r1.cmp(r2) < 0 ? [r1, r2] : [r2, r1];
  // b1·b2·(m − r1)(m − r2) ≤ 0
  const answer =
    b1.mul(b2).cmp(zero) > 0
      ? `$${qtex(lo)}\\le m\\le ${qtex(hi)}$`
      : `$m\\le ${qtex(lo)}$ 또는 $m\\ge ${qtex(hi)}$`;
  return res(answer, point, [E(qtex(r1)), E(qtex(r2))]);
}
