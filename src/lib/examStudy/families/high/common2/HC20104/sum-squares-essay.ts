/**
 * 4-19★ 거리의 제곱의 합이 최소가 되는 점과 최솟값 — 서술 (심화하 · 서술형 · 그림 없음). 설계 §4(원 #24 — 공통수학1 HC10213
 * 이차함수의 최대 · 최소).
 *
 * 묶음 «PA²+PB²+PC²»: 4-16 을 서술로 묻는다. 두 가지를 보여야 한다 — ① 합을 x 에 대한 식과 y 에 대한 식으로 나눈다
 * ② 각각을 완전제곱식으로 고쳐 최소가 되는 좌표와 최솟값을 구하고, 두 식이 서로 다른 문자의 식이라 동시에 최소가 됨을 쓴다.
 * 최소가 되는 점은 무게중심이다. `drop` 은 두 점일 때처럼 한 변의 중점에서 최소라고 본 답이다.
 * 갈래: 무게중심의 두 좌표가 정수 / 분수인 좌표가 있다.
 *
 * 같은 수: 세 꼭짓점의 삼각형(`triKey`) — 4-16 과 같은 열쇠를 써서 같은 삼각형이 두 유형에 나오지 않는다.
 */
import { n, int, need, res } from "../../check";
import { spec } from "../../spec";
import {
  P,
  centroid,
  d2,
  denOf,
  ft,
  hashOf,
  isInt,
  mid,
  seg,
  triKey,
  xy,
  type Pt,
} from "./kit";

const KEY = "sum-squares-essay";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
];
const NAMES = ["A", "B", "C"] as const;

const parts = (...a: Args) => {
  const V: Pt[] = [
    [a[0], a[1]],
    [a[2], a[3]],
    [a[4], a[5]],
  ];
  const G = centroid(V[0], V[1], V[2]);
  const S: Pt = [V[0][0] + V[1][0] + V[2][0], V[0][1] + V[1][1] + V[2][1]];
  const Q: Pt = [
    V.reduce((s, p) => s + p[0] ** 2, 0),
    V.reduce((s, p) => s + p[1] ** 2, 0),
  ];
  /** x 쪽 · y 쪽의 최솟값 */
  const m: Pt = [Q[0] - (S[0] * S[0]) / 3, Q[1] - (S[1] * S[1]) / 3];
  return { V, G, S, Q, m, min: m[0] + m[1] };
};
/** 두 점일 때처럼 한 변의 중점에서 최소라고 본 풀이 */
function atMid(...a: Args) {
  const { V } = parts(...a);
  const j = hashOf([a, "mid"], 3);
  const [u, w] = [(j + 1) % 3, (j + 2) % 3];
  const M = mid(V[u], V[w]);
  return {
    M,
    side: NAMES[u] + NAMES[w],
    v: V.reduce((s, p) => s + d2(p, M), 0),
  };
}
function bad(...a: Args): string | false {
  const { G, Q, m, min } = parts(...a);
  const no3 = [Q[0] - G[0] ** 2, Q[1] - G[1] ** 2];
  return (
    (G.some((t) => t === 0) && "무게중심이 좌표축 위에 있다") ||
    (G.some((t) => denOf(t) > 3) && "무게중심의 분모가 3 보다 크다") ||
    (G.every((t) => !isInt(t)) &&
      "무게중심의 두 좌표가 모두 분수다(별책 한 쪽을 넘는다)") ||
    (Math.abs(atMid(...a).v - min) < 1e-9 && "중점에서의 값이 최솟값과 같다") ||
    (no3.some((v, k) => Math.abs(v - m[k]) < 1e-9) &&
      "3 을 곱하지 않아도 최솟값이 같다") ||
    (min > 200 && "최솟값이 크다") ||
    (Math.abs(m[0] - m[1]) < 1e-9 && "두 식의 최솟값이 같다")
  );
}
const branchOf = (...a: Args) =>
  parts(...a).G.every(isInt)
    ? "무게중심의 두 좌표가 정수"
    : "분수인 좌표가 있다";
/** 3v² − 2S v + Q 의 글 */
const quadText = (v: string, S: number, Q: number) =>
  `3${v}^2${S === 0 ? "" : 2 * S > 0 ? `-${2 * S}${v}` : `+${-2 * S}${v}`}+${Q}`;
/** 3(v − g)² + m 의 글 */
const doneText = (v: string, g: number, m: number) =>
  `3\\left(${v}${g > 0 ? `-${ft(g)}` : `+${ft(-g)}`}\\right)^2+${ft(m)}`;
/** (v − c)² 의 글 */
const sq = (v: string, c: number) => `(${v}${c > 0 ? `-${c}` : `+${-c}`})^2`;
const answerOf = (G: Pt, min: number) =>
  `$${P("P")}${xy(G[0], G[1])}$, $${ft(min)}$`;

export const sumSquaresEssay = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화하",
  title: "거리의 제곱의 합이 최소가 되는 점과 최솟값",
  ability: "reasoning",
  plan: "PA²+PB²+PC² 을 x 에 대한 식과 y 에 대한 식으로 나누고, 각각을 완전제곱식으로 고쳐 최소가 되는 좌표와 최솟값을 구한 뒤, 두 식이 동시에 최소가 되는 점과 최솟값을 쓴다.",
  why: "합이 두 좌표의 식으로 나뉜다는 것과 각 이차식이 세 좌표의 평균에서 최소라는 것을 함께 읽어야 한다. 두 점일 때의 중점을 세 점에 그대로 옮기면 틀린다.",
  concepts: [1],
  pre: ["h2-01-01-c2", "h1-02-12-c1"],
  bundle: "PA²+PB²+PC²",
  prompt: `세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$과 좌표평면 위의 점 $${P("P")}$에 대하여 $${seg("PA")}^2+${seg("PB")}^2+${seg("PC")}^2$의 값이 최소가 되는 점 $${P("P")}$의 좌표와 그때의 최솟값을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "세 꼭짓점의 좌표는 절댓값 1 ~ 6 의 정수(점끼리 x좌표 · y좌표가 2 이상 다르다), 세 각은 25° 이상",
    when: "무게중심이 좌표축 위에 있지 않고 분모가 3 이하이며, 두 좌표가 모두 분수이지는 않다. 중점에서의 값 · 3 을 곱하지 않은 값이 정답과 다르고, x 쪽과 y 쪽의 최솟값이 다르다. 최솟값 200 이하.",
    branch: "무게중심의 두 좌표가 정수 / 분수인 좌표가 있다",
    load: "최솟값 200 이하",
    // 재검토 HC20104a-14: 앞 판 열 문항 가운데 A(5, -3), B(-6, -5), C(-2, 5)(4-16 의 한 문항과 같은 셈)와
    // A(6, -5), B(-4, -2), C(4, 4)(이 유형의 A(4, -4), B(-2, -6), C(-5, 4)와 같은 셈)를 뺐다. 묶음이 40 에 닿아 있어 뺀다.
    // 나머지 여덟은 앞 판(-6 ~ 6 의 삼각형을 갈래마다 섞어 고른 것) 그대로이고 고른 차례도 같다.
    each: (): Args[] => [
      [-2, -6, -6, 2, 5, -3],
      [4, -4, -2, -6, -5, 4],
      [6, 6, -3, -2, -6, 3],
      [6, -6, 2, -2, 4, 5],
      [-6, 2, 3, 6, 6, -6],
      [-2, -5, 4, 3, -4, 5],
      [-4, -2, -6, 3, 4, 5],
      [2, -5, 4, 2, -5, 6],
    ],
    test: (...a) => bad(...a),
    twin: (...a) => triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]]),
    same: (...a) => [triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])],
    count: 10,
    // 두 점일 때처럼 한 변의 중점에서 최소라고 본 답
    drop: (...a) => {
      const { M, v } = atMid(...a);
      return answerOf(M, v);
    },
    audit(...a) {
      const { V, G, min } = parts(...a);
      const f = (p: Pt) => V.reduce((s, q) => s + d2(p, q), 0);
      for (const [dx, dy] of [
        [0.5, 0],
        [-0.5, 0],
        [0, 0.5],
        [0, -0.5],
      ])
        if (f([G[0] + dx, G[1] + dy]) <= f(G))
          return "무게중심에서 최소가 아니다";
      if (Math.abs(f(G) - min) > 1e-9) return "최솟값이 다르다";
      return false;
    },
  },
  make(...a) {
    const { V, G, S, Q, m, min } = parts(...a);
    const answer = answerOf(G, min);
    const k = hashOf([a, "C2"], 2);
    const C1 = [
      `$x$에 대한 식은 $${doneText("x", G[0], m[0])}$이므로 $x=${ft(G[0])}$일 때 최소이고 최솟값은 $${ft(m[0])}$이다.`,
      "$x$에 대한 식을 정리했으나 최소가 되는 $x$의 값이나 최솟값 하나를 틀렸다.",
      "꼭짓점의 공식으로 구해도 된다. 무게중심에서 최소임을 밝히고 세 거리의 제곱의 합(또는 세 변의 제곱의 합의 $\\dfrac{1}{3}$)으로 한꺼번에 구했으면 이 기준의 점수를 준다.",
      `상수항에서 $x$좌표의 제곱에 $3$을 곱하지 않고 빼서 최솟값을 $${ft(Q[0] - G[0] ** 2)}$로 놓았다.`,
    ] as const;
    const C2 = [
      `$y$에 대한 식은 $${doneText("y", G[1], m[1])}$이므로 $y=${ft(G[1])}$일 때 최소이고 최솟값은 $${ft(m[1])}$이다.`,
      "$y$에 대한 식을 정리했으나 최소가 되는 $y$의 값이나 최솟값 하나를 틀렸다.",
      "꼭짓점의 공식으로 구해도 된다. 앞 기준의 무게중심 풀이로 한꺼번에 구했으면 이 기준의 점수도 준다.",
      k === 0
        ? `일차항의 계수를 반으로 나누지 않아 $y=${ft((2 * S[1]) / 3)}$일 때 최소라고 놓았다.`
        : `상수항에서 $y$좌표의 제곱에 $3$을 곱하지 않고 빼서 최솟값을 $${ft(Q[1] - G[1] ** 2)}$로 놓았다.`,
    ] as const;
    const { M, side, v } = atMid(...a);
    const C3 = [
      `$x$만의 식과 $y$만의 식이 따로 최소일 때 합도 최소이므로, 점 $${P("P")}${xy(G[0], G[1])}$일 때 최솟값은 $${ft(m[0])}+${ft(m[1])}=${ft(min)}$이다.`,
      "최소가 되는 점과 최솟값 가운데 하나를 틀렸다.",
      `최소가 되는 점이 무게중심 $${P("G")}$임을 밝히고 $${P("GA")}^2+${P("GB")}^2+${P("GC")}^2$으로 최솟값을 구해도 된다.`,
      `두 점일 때처럼 변 $${seg(side)}$의 중점 $${xy(M[0], M[1])}$에서 최소라고 보아 최솟값을 $${ft(v)}$로 놓았다.`,
      [0, 1],
    ] as const;
    return {
      branch: branchOf(...a),
      slots: [...a],
      answer,
      steps: [
        `$${P("P")}(x, y)$라 하면 $${seg("PA")}^2+${seg("PB")}^2+${seg("PC")}^2=\\{${V.map((p) => sq("x", p[0])).join("+")}\\}+\\{${V.map((p) => sq("y", p[1])).join("+")}\\}$이다.`,
        `앞의 $x$에 대한 식을 정리하면 $${quadText("x", S[0], Q[0])}$이다.`,
        C1,
        `뒤의 $y$에 대한 식을 정리하면 $${quadText("y", S[1], Q[1])}$이다.`,
        C2,
        C3,
        `최소가 되는 점 $${xy(G[0], G[1])}$은 삼각형 $${P("ABC")}$의 무게중심이다. 따라서 점 $${P("P")}$의 좌표는 $${xy(G[0], G[1])}$이고 최솟값은 $${ft(min)}$이다.`,
      ],
    };
  },
  check(slots) {
    const v = slots.map(int);
    const V: Pt[] = [
      [v[0], v[1]],
      [v[2], v[3]],
      [v[4], v[5]],
    ];
    need(
      (V[1][0] - V[0][0]) * (V[2][1] - V[0][1]) !==
        (V[1][1] - V[0][1]) * (V[2][0] - V[0][0]),
      "세 점이 한 직선 위에 있습니다.",
    );
    // 다른 길: 최소가 되는 점은 무게중심이고, 최솟값은 GA² + GB² + GC² — 9 배 해서 정수로 잰다.
    const [Sx, Sy] = [V[0][0] + V[1][0] + V[2][0], V[0][1] + V[1][1] + V[2][1]];
    const nx = V.reduce((s, p) => s + (3 * p[0] - Sx) ** 2, 0);
    const ny = V.reduce((s, p) => s + (3 * p[1] - Sy) ** 2, 0);
    return res(
      `$${P("P")}${xy(Sx / 3, Sy / 3)}$, $${ft((nx + ny) / 9)}$`,
      [n(Sx, 3), n(nx, 9)],
      [n(Sy, 3), n(ny, 9)],
      [n(nx + ny, 9)],
    );
  },
});
