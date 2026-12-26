/**
 * 4-8 세 변의 중점이 주어질 때 무게중심 (기본 · 객관식 · 그림 없음). 설계 §4(원 #9).
 *
 * 재검토 HC20104a-3: 세 중점의 평균이 곧 답이라 «중점 삼각형의 무게중심이 같다»를 몰라도 맞는다. 판단 없이 맞는 문항은 다섯을
 * 넘기지 않으려고 고르는 수를 다섯으로 줄이고 기본으로 내렸다(갈래가 둘이라 갈래마다 둘 — 네 문항).
 *
 * 판단: 세 변의 중점을 꼭짓점으로 하는 삼각형의 무게중심은 처음 삼각형의 무게중심과 같다(세 중점의 좌표의 합 = 세 꼭짓점의
 * 좌표의 합). 꼭짓점을 먼저 구해도 되지만(A = D + F − E …) 길다.
 * 갈래: 무게중심의 두 좌표가 정수 / 분수인 좌표가 있다.
 *
 * 보기: 4-1 과 같은 거름(`choose` · `choiceFaults`, 직사각형은 세 중점을 둘러싼 것). 오답은 한 중점의 좌표를 빠뜨림 · 음수인
 * 좌표의 부호 · 꼭짓점 A 를 구해 중선을 1:2 로 내분 · 세 중점의 삼각형을 절반으로 보아 무게중심의 좌표를 2 배(정해진 관계 —
 * 문항마다 많아야 하나, 3 으로 나누지 않음 · 맞바꿈과 함께 고른다).
 *
 * 같은 수: 세 중점의 삼각형(`triKey`).
 */
import { int, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  AXIS,
  P,
  bent,
  byLane,
  centroid,
  choiceFaults,
  choose,
  close,
  ft,
  hashOf,
  isInt,
  onlyHead,
  pair,
  partial,
  sameP,
  seg,
  slipFault,
  sumOf,
  keptForLater,
  triKey,
  triangles,
  xy,
  type Pt,
  type Slip,
} from "./kit";

const KEY = "midpoints-centroid";
/** 변 AB, BC, CA 의 중점 D, E, F */
type Args = [
  dx: number,
  dy: number,
  ex: number,
  ey: number,
  fx: number,
  fy: number,
];
const SIDES = ["AB", "BC", "CA"] as const;

const parts = (...a: Args) => {
  const M: Pt[] = [
    [a[0], a[1]],
    [a[2], a[3]],
    [a[4], a[5]],
  ];
  const [D, E, F] = M;
  const A: Pt = [D[0] + F[0] - E[0], D[1] + F[1] - E[1]];
  const B: Pt = [D[0] + E[0] - F[0], D[1] + E[1] - F[1]];
  const C: Pt = [E[0] + F[0] - D[0], E[1] + F[1] - D[1]];
  return { M, A, B, C, G: centroid(D, E, F) };
};

function slips(...a: Args): { list: Slip[]; fixed: Slip[] } {
  const { M, A, G } = parts(...a);
  // 다른 길: 꼭짓점 A 와 변 BC 의 중점 E 를 이은 중선을 2:1 로 내분
  const alt: Pt = [(A[0] + 2 * M[1][0]) / 3, (A[1] + 2 * M[1][1]) / 3];
  const s = [0, 1].map((k) => M[0][k] + M[1][k] + M[2][k]);
  const list: Slip[] = [];
  for (const k of [0, 1] as const) {
    const j = hashOf([a, k, "omit"], 3);
    const v = M[j][k];
    list.push(
      partial(
        k,
        G,
        alt,
        (s[k] - v) / 3,
        alt[k] - v / 3,
        `${onlyHead(k)}에서 변 $${seg(SIDES[j])}$의 중점의 $${AXIS[k]}$좌표 $${v}$를 빠뜨리고 나머지 두 중점의 $${AXIS[k]}$좌표의 합 $${s[k] - v}$를 $3$으로 나누었다.`,
      ),
    );
    const neg = [0, 1, 2].filter((i) => M[i][k] < 0);
    if (neg.length) {
      const i = neg[hashOf([a, k, "neg"], neg.length)];
      const c = M[i][k];
      list.push(
        partial(
          k,
          G,
          alt,
          (s[k] - 2 * c) / 3,
          alt[k] - (2 * c) / 3,
          `${onlyHead(k)}에서 변 $${seg(SIDES[i])}$의 중점의 $${AXIS[k]}$좌표 $${c}$를 더할 때 부호를 바꾸어 $${-c}$를 더해 합을 $${s[k] - 2 * c}$로 놓았다.`,
        ),
      );
    }
  }
  // 꼭짓점 A 를 구하고 중선 AE 를 1:2 로 내분
  const rev: Pt = [(2 * A[0] + M[1][0]) / 3, (2 * A[1] + M[1][1]) / 3];
  list.push({
    v: rev,
    why: `꼭짓점 $${P("A")}${xy(A[0], A[1])}$를 구하고 $${P("A")}$와 변 $${seg("BC")}$의 중점 $${xy(M[1][0], M[1][1])}$을 이은 선분을 $2:1$이 아니라 $1:2$로 내분했다.`,
    again: [A[0] + (M[1][0] - A[0]) / 3, A[1] + (M[1][1] - A[1]) / 3],
  });
  const fixed: Slip[] = [
    {
      v: [2 * G[0], 2 * G[1]],
      why: "세 중점을 꼭짓점으로 하는 삼각형을 처음 삼각형의 절반으로 보아 세 중점의 무게중심의 좌표를 $2$배 했다.",
      again: [(2 * s[0]) / 3, (2 * s[1]) / 3],
    },
    {
      v: [s[0], s[1]],
      why: `세 중점의 $x$좌표의 합 $${s[0]}$, $y$좌표의 합 $${s[1]}$을 $3$으로 나누지 않았다.`,
      again: [3 * alt[0], 3 * alt[1]],
    },
    {
      v: [G[1], G[0]],
      why: "무게중심의 $x$좌표와 $y$좌표를 바꾸어 적었다.",
      again: [alt[1], alt[0]],
    },
  ];
  return { list, fixed };
}
const chosen = (...a: Args) => {
  const { G } = parts(...a);
  const { list, fixed } = slips(...a);
  return choose(G, list, fixed, a);
};
function bad(...a: Args): string | false {
  const { M, A, B, C, G } = parts(...a);
  return (
    ((close(G[0], 0) || close(G[1], 0)) && "무게중심이 좌표축 위에 있다") ||
    (close(Math.abs(G[0]), Math.abs(G[1])) && "두 좌표의 절댓값이 같다") ||
    ([A, B, C].some((p) => p.some((t) => Math.abs(t) > 12)) &&
      "꼭짓점이 멀다") ||
    (!bent(A, B, C) && "삼각형이 아니다") ||
    choiceFaults(G, chosen(...a), M)
  );
}
const branchOf = (...a: Args) =>
  parts(...a).G.every(isInt)
    ? "무게중심의 두 좌표가 정수"
    : "분수인 좌표가 있다";

export const midpointsCentroid = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "세 변의 중점이 주어질 때 무게중심",
  ability: "reasoning",
  plan: "세 변의 중점의 좌표의 합이 세 꼭짓점의 좌표의 합과 같으므로 세 중점의 무게중심을 구한다.",
  why: "꼭짓점이 주어지지 않아 무게중심의 공식을 바로 쓸 수 없다. 세 중점의 좌표의 합이 세 꼭짓점의 좌표의 합과 같다는 것을 알아차려야 한다.",
  concepts: [1],
  pre: ["h2-01-03-c3"],
  prompt: `삼각형 $${P("ABC")}$의 세 변 $${seg("AB")}$, $${seg("BC")}$, $${seg("CA")}$의 중점의 좌표가 각각 $(@, @)$, $(@, @)$, $(@, @)$일 때, 삼각형 $${P("ABC")}$의 무게중심의 좌표는?`,
  args: [],
  more: {
    domain:
      "세 중점의 좌표는 절댓값 1 ~ 7 의 정수(점끼리 x좌표 · y좌표가 2 이상 다르다), 세 각은 25° 이상, 꼭짓점의 좌표는 절댓값 12 이하",
    when: "무게중심이 좌표축 위에 있지 않고 두 좌표의 절댓값이 다르다. 보기 거름은 머리 주석.",
    branch: "무게중심의 두 좌표가 정수 / 분수인 좌표가 있다",
    load: "보기의 수는 절댓값 30 이하",
    each: () =>
      byLane(
        triangles(7, 1).map(([p, q, r]): Args => [
          p[0],
          p[1],
          q[0],
          q[1],
          r[0],
          r[1],
        ]),
        (a) => !bad(...a) && branchOf(...a),
        KEY,
        800,
      ),
    test: (...a) =>
      bad(...a) ||
      keptForLater([triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])]),
    twin: (...a) => triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]]),
    same: (...a) => [triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])],
    count: 5,
    audit(...a) {
      const { A, B, C, G } = parts(...a);
      if (!sameP(centroid(A, B, C), G)) return "꼭짓점의 무게중심과 다르다";
      const { list, fixed } = slips(...a);
      return slipFault([...list, ...fixed]);
    },
  },
  make(...a) {
    const { M, G } = parts(...a);
    const wrong: Wrong[] = chosen(...a).map((s) => [pair(s.v), s.why]);
    const line = (k: 0 | 1) => {
      const vs = M.map((p) => p[k]);
      return `\\dfrac{${sumOf(vs)}}{3}=${ft(G[k])}`;
    };
    return {
      branch: branchOf(...a),
      slots: [...a],
      answer: pair(G),
      steps: [
        `세 꼭짓점을 $${P("A")}(x_1, y_1)$, $${P("B")}(x_2, y_2)$, $${P("C")}(x_3, y_3)$이라 하면 세 변의 중점의 $x$좌표의 합은 $\\dfrac{x_1+x_2}{2}+\\dfrac{x_2+x_3}{2}+\\dfrac{x_3+x_1}{2}=x_1+x_2+x_3$이다.`,
        "$y$좌표의 합도 같으므로 세 중점을 꼭짓점으로 하는 삼각형의 무게중심은 삼각형 $\\mathrm{ABC}$의 무게중심과 같다.",
        `무게중심의 $x$좌표는 $${line(0)}$, $y$좌표는 $${line(1)}$이다.`,
        `따라서 삼각형 $${P("ABC")}$의 무게중심의 좌표는 $${xy(G[0], G[1])}$이다.`,
      ],
      wrong,
    };
  },
  check(slots) {
    const v = slots.map(int);
    const [D, E, F]: Pt[] = [
      [v[0], v[1]],
      [v[2], v[3]],
      [v[4], v[5]],
    ];
    // 다른 길: 꼭짓점을 구해 무게중심의 공식을 쓴다.
    const A: Pt = [D[0] + F[0] - E[0], D[1] + F[1] - E[1]];
    const B: Pt = [D[0] + E[0] - F[0], D[1] + E[1] - F[1]];
    const C: Pt = [E[0] + F[0] - D[0], E[1] + F[1] - D[1]];
    const G = centroid(A, B, C);
    return res(pair(G));
  },
});
