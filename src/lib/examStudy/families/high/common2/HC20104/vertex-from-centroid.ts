/**
 * 4-2 무게중심이 주어질 때 한 꼭짓점 (기본 · 객관식 · 그림 ○ 두 꼭짓점과 무게중심, 답인 꼭짓점 C 는 그리지 않는다).
 * 설계 §4(원 #2).
 *
 * 묶음 «무게중심을 거꾸로»: 세 꼭짓점의 좌표의 합은 무게중심의 좌표의 3 배이다 — C = 3G − A − B.
 * 갈래(빼는 계산의 부담): 두 꼭짓점 A, B 의 네 좌표 가운데 음수인 것이 하나 이하 / 둘 / 셋 이상.
 *
 * 보기: 4-1 과 같은 거름(`choose` · `choiceFaults`). 직사각형은 삼각형 ABC 를 둘러싼 것이다. 오답은 3 을 곱하지 않음 · 옮길 때
 * 부호를 바꾸지 않음(한 좌표만) · G 를 셋째 꼭짓점으로 봄 · G 를 중선의 중점으로 봄 · 중선을 1:2 로 봄이고, 맞바꿈만 정답과
 * 정해진 관계라 문항마다 많아야 하나다.
 *
 * 같은 수: 삼각형 ABC 의 모양(`triKey`) — 4-1 과 같은 열쇠라 같은 삼각형에서 묻는 것만 바꾼 문항을 고르지 않는다.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec, type Wrong } from "../../spec";
import {
  P,
  bent,
  byLane,
  centroid,
  choiceFaults,
  choose,
  close,
  drawnOf,
  figure,
  ft,
  apart,
  layoutOf,
  mid,
  onlyHead,
  pair,
  pick,
  roundRobin,
  roundish,
  slipFault,
  partial,
  sameP,
  keptForLater,
  triKey,
  wr,
  xy,
  type Pt,
  type Slip,
} from "./kit";

const KEY = "vertex-from-centroid";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  gx: number,
  gy: number,
];
const AX = ["x", "y"] as const;

const parts = (...a: Args) => {
  const A: Pt = [a[0], a[1]];
  const B: Pt = [a[2], a[3]];
  const G: Pt = [a[4], a[5]];
  const C: Pt = [3 * G[0] - A[0] - B[0], 3 * G[1] - A[1] - B[1]];
  return { A, B, G, C };
};
/** 다른 길: G 는 C 와 변 AB 의 중점 M 을 이은 선분을 2:1 로 내분한다 — C = G + 2(G − M) */
const altOf = (A: Pt, B: Pt, G: Pt): Pt => {
  const M = mid(A, B);
  return [G[0] + 2 * (G[0] - M[0]), G[1] + 2 * (G[1] - M[1])];
};

function slips(...a: Args): { list: Slip[]; fixed: Slip[] } {
  const { A, B, G, C } = parts(...a);
  const alt = altOf(A, B, G);
  const M = mid(A, B);
  const list: Slip[] = [];
  for (const k of [0, 1] as const) {
    const s = A[k] + B[k];
    const L = AX[k];
    list.push(
      partial(
        k,
        C,
        alt,
        G[k] - s,
        alt[k] - 2 * G[k],
        `${onlyHead(k)}는 $\\dfrac{${ft(A[k])}+${wr(B[k])}+${L}}{3}=${ft(G[k])}$에서 양변에 $3$을 곱하지 않고 $${ft(A[k])}+${wr(B[k])}+${L}=${ft(G[k])}$로 놓았다.`,
      ),
      partial(
        k,
        C,
        alt,
        3 * G[k] + s,
        alt[k] + 2 * s,
        `${onlyHead(k)}는 $${ft(A[k])}+${wr(B[k])}+${L}=${3 * G[k]}$에서 $${s}$를 옮길 때 부호를 바꾸지 않아 $${L}=${3 * G[k]}+${wr(s)}$로 놓았다.`,
      ),
    );
  }
  const avg = centroid(A, B, G);
  list.push({
    v: avg,
    why: `점 $${P("G")}$를 셋째 꼭짓점으로 보고 세 점 $${P("A")}$, $${P("B")}$, $${P("G")}$의 무게중심 $${xy(avg[0], avg[1])}$을 구했다.`,
    again: [
      A[0] + ((mid(B, G)[0] - A[0]) * 2) / 3,
      A[1] + ((mid(B, G)[1] - A[1]) * 2) / 3,
    ],
  });
  const half: Pt = [2 * G[0] - M[0], 2 * G[1] - M[1]];
  list.push({
    v: half,
    why: `변 $\\overline{${P("AB")}}$의 중점 $${xy(M[0], M[1])}$과 꼭짓점 $${P("C")}$를 이은 선분의 중점을 무게중심 $${P("G")}$로 보았다.`,
    again: [G[0] + (G[0] - M[0]), G[1] + (G[1] - M[1])],
  });
  const rev: Pt = [(3 * G[0] - M[0]) / 2, (3 * G[1] - M[1]) / 2];
  list.push({
    v: rev,
    why: `무게중심 $${P("G")}$가 꼭짓점 $${P("C")}$와 변 $\\overline{${P("AB")}}$의 중점 $${xy(M[0], M[1])}$을 이은 선분을 $2:1$이 아니라 $1:2$로 내분한다고 보았다.`,
    again: [G[0] + (G[0] - M[0]) / 2, G[1] + (G[1] - M[1]) / 2],
  });
  const fixed: Slip[] = [
    {
      v: [C[1], C[0]],
      why: "점 $\\mathrm{C}$의 $x$좌표와 $y$좌표를 바꾸어 적었다.",
      again: [alt[1], alt[0]],
    },
  ];
  return { list, fixed };
}
const chosen = (...a: Args) => {
  const { C } = parts(...a);
  const { list, fixed } = slips(...a);
  return choose(C, list, fixed, a);
};
function bad(...a: Args): string | false {
  const { A, B, G, C } = parts(...a);
  return (
    ([0, 1].some((k) => A[k] + B[k] === 0) &&
      "두 좌표를 옮길 때 부호를 바꾸지 않아도 같은 좌표가 있다") ||
    (close(Math.abs(C[0]), Math.abs(C[1])) &&
      "두 좌표를 바꾸어 적어도 같거나 부호만 다르다") ||
    (C.some((v) => Math.abs(v) > FAR) && "꼭짓점 C 가 멀다") ||
    (!bent(A, B, C) && "세 점이 한 직선 위에 있다") ||
    (!roundish(A, B, C, 20) && "삼각형이 가늘다") ||
    choiceFaults(C, chosen(...a), [A, B, C])
  );
}
/** 그림: 두 꼭짓점과 무게중심의 세 점만(선분을 그으면 G 의 점선이 변에 닿는 조건이 대부분이라 긋지 않는다 — 발문이 조건을 다 적는다) */
const drawing = (A: Pt, B: Pt, G: Pt) => ({
  dots: [
    { at: A, name: "A" },
    { at: B, name: "B" },
    { at: G, name: "G" },
  ],
});
/** 그림을 그려 보기 전의 값싼 거름: A 와 B 가 원점에 대해 맞서지 않는다(HC20103 재검토 나) */
const roomy = (...a: Args) => {
  const { A, B } = parts(...a);
  return !(A[0] === -B[0] && A[1] === -B[1]);
};
const negatives = (...a: Args) =>
  [a[0], a[1], a[2], a[3]].filter((v) => v < 0).length;
const branchOf = (...a: Args) => {
  const k = negatives(...a);
  return k <= 1
    ? "빼는 좌표에 음수가 하나 이하"
    : k === 2
      ? "빼는 좌표에 음수가 둘"
      : "빼는 좌표에 음수가 셋 이상";
};
const R = [-8, -7, -6, -5, -4, -3, 3, 4, 5, 6, 7, 8];
const RG = [-6, -5, -4, -3, 3, 4, 5, 6];
/** 답인 꼭짓점 C 의 좌표의 절댓값 상한(그리지 않으므로 그림의 칸과 상관없다) */
const FAR = 12;
function candidates(): Args[] {
  const pts: Pt[] = R.flatMap((x) => R.map((y): Pt => [x, y]));
  const out: Args[] = [];
  for (let i = 0; i < pts.length; i++)
    for (let j = 0; j < pts.length; j++) {
      if (i === j) continue;
      const [A, B] = [pts[i], pts[j]];
      if (!apart(A, B)) continue;
      for (const gx of RG)
        for (const gy of RG) {
          const G: Pt = [gx, gy];
          if (!apart(A, B, G)) continue;
          const C: Pt = [3 * gx - A[0] - B[0], 3 * gy - A[1] - B[1]];
          if (C.some((v) => Math.abs(v) > FAR) || sameP(C, A) || sameP(C, B))
            continue;
          out.push([A[0], A[1], B[0], B[1], gx, gy]);
        }
    }
  return out;
}

export const vertexFromCentroid = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "무게중심과 두 꼭짓점이 주어질 때 나머지 꼭짓점",
  ability: "calculation",
  plan: "점 C 의 좌표를 (x, y) 로 놓고 세 꼭짓점의 x좌표의 합, y좌표의 합이 각각 무게중심의 좌표의 3 배라는 일차방정식을 푼다.",
  why: "무게중심의 공식을 거꾸로 쓴다. 판단할 것은 세 좌표의 합이 무게중심의 좌표의 3 배라는 것 하나이다.",
  concepts: [3],
  pre: ["h2-01-03-c2"],
  bundle: "무게중심을 거꾸로",
  figure: { both: "두 꼭짓점 A, B 와 무게중심 G 의 좌표" },
  prompt: `그림과 같이 삼각형 $${P("ABC")}$의 두 꼭짓점이 $${P("A")}(@, @)$, $${P("B")}(@, @)$이고 무게중심이 $${P("G")}(@, @)$일 때, 꼭짓점 $${P("C")}$의 좌표는?`,
  args: [],
  more: {
    domain:
      "두 꼭짓점의 좌표는 절댓값 3 ~ 8, 무게중심의 좌표는 절댓값 3 ~ 6 인 정수(세 점끼리 x좌표 · y좌표가 2 이상 다르다), 꼭짓점 C 의 좌표는 절댓값 12 이하",
    when: "두 꼭짓점의 x좌표의 합 · y좌표의 합이 0 이 아니다(옮길 때 부호를 바꾸지 않아도 같아지지 않는다). C 의 두 좌표의 절댓값이 다르다. 세 각이 20° 이상. 보기 거름은 머리 주석.",
    branch: "빼는 좌표에 음수가 하나 이하 / 둘 / 셋 이상",
    load: "보기의 수는 절댓값 30 이하",
    each: () =>
      roundRobin(
        byLane(
          pick(candidates(), KEY, 30000),
          (a) => !bad(...a) && roomy(...a) && branchOf(...a),
          KEY,
          400,
        ),
        (a) => {
          const { A, B, C } = parts(...a);
          return layoutOf([A, B, C]);
        },
      ),
    test: (...a) => {
      const { A, B, C } = parts(...a);
      return bad(...a) || keptForLater([triKey(A, B, C)]);
    },
    twin: (...a) => {
      const { A, B, C, G } = parts(...a);
      return [triKey(A, B, C), `v:${A}`, `v:${B}`, `c:${C}`, `g:${G}`];
    },
    same: (...a) => {
      const { A, B, C } = parts(...a);
      return [triKey(A, B, C)];
    },
    count: 10,
    // 묶음의 판단을 거꾸로 쓰지 않으면(세 점 A, B, G 의 평균) 다른 점이 나온다.
    drop: (...a) => {
      const { A, B, G } = parts(...a);
      return `$${xy(...centroid(A, B, G))}$`;
    },
    audit(...a) {
      const { A, B, G, C } = parts(...a);
      if (!sameP(C, altOf(A, B, G))) return "정답을 다른 길로 구한 값과 다르다";
      const { list, fixed } = slips(...a);
      return slipFault([...list, ...fixed]);
    },
  },
  make(...a) {
    const { A, B, G, C } = parts(...a);
    const wrong: Wrong[] = chosen(...a).map((s) => [pair(s.v), s.why]);
    const line = (k: 0 | 1) => {
      const L = AX[k];
      return `$\\dfrac{${ft(A[k])}+${wr(B[k])}+${L}}{3}=${ft(G[k])}$에서 $${ft(A[k])}+${wr(B[k])}+${L}=${3 * G[k]}$이므로 $${L}=${ft(C[k])}$`;
    };
    return {
      branch: branchOf(...a),
      slots: [...a],
      answer: pair(C),
      steps: [
        `꼭짓점 $${P("C")}$의 좌표를 $(x, y)$라 하면 삼각형 $${P("ABC")}$의 무게중심의 $x$좌표, $y$좌표는 각각 세 꼭짓점의 $x$좌표의 합, $y$좌표의 합을 $3$으로 나눈 값이다.`,
        `${line(0)}이다.`,
        `${line(1)}이다.`,
        `따라서 꼭짓점 $${P("C")}$의 좌표는 $${xy(C[0], C[1])}$이다.`,
      ],
      wrong,
      figure: figure(drawing(A, B, G)),
    };
  },
  check(slots, _form, _choices, g) {
    const v = slots.map(int);
    const [A, B, G]: Pt[] = [
      [v[0], v[1]],
      [v[2], v[3]],
      [v[4], v[5]],
    ];
    need(
      ["A", "B", "G"].every((n) => g.names.includes(n)) && g.marks.length === 3,
      "그림에 두 꼭짓점과 무게중심이 없습니다.",
    );
    // 다른 길: G 는 C 와 변 AB 의 중점 M 을 이은 선분을 2:1 로 내분한다.
    const C = altOf(A, B, G);
    need(
      (B[0] - A[0]) * (C[1] - A[1]) !== (B[1] - A[1]) * (C[0] - A[0]),
      "삼각형이 아닙니다.",
    );
    return withGraph(res(`$${xy(C[0], C[1])}$`), drawnOf(drawing(A, B, G)));
  },
});
