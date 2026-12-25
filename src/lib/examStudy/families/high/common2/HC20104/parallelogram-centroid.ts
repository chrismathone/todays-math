/**
 * 4-9 평행사변형의 세 꼭짓점이 주어질 때 삼각형의 무게중심 (응용 · 객관식 · 그림 없음). 설계 §4(원 #11).
 *
 * 판단: 평행사변형 ABCD 의 두 대각선 AC, BD 는 서로를 이등분하므로 넷째 꼭짓점은 D = A + C − B 이다(HC20103 중점).
 * 그 D 로 삼각형 ACD 의 무게중심을 구한다. 삼각형 ABD · BCD 는 무게중심이 (2A + C)/3 · (A + 2C)/3 이라 꼭짓점 B 가
 * 쓸모없는 조건이 되어 묻지 않는다(변조 검사).
 * 갈래: 무게중심의 두 좌표가 정수 / 분수인 좌표가 있다.
 *
 * 보기: 4-1 과 같은 거름(`choose` · `choiceFaults`, 직사각형은 평행사변형을 둘러싼 것). 오답은 대각선을 잘못 짝지어 구한 D
 * (두 가지) · D 를 구하지 않고 세 점 A, B, C 의 무게중심 · 한 꼭짓점의 좌표를 빠뜨림. 3 으로 나누지 않음 · 맞바꿈은 정해진
 * 관계라 문항마다 많아야 하나다.
 *
 * 같은 수: 세 꼭짓점 A, B, C 의 삼각형(`triKey`).
 */
import { int, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  AXIS,
  P,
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
  wr,
  xy,
  type Pt,
  type Slip,
} from "./kit";

const KEY = "parallelogram-centroid";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  form: number,
];
const ASK = [["A", "C", "D"]] as const;

const parts = (...a: Args) => {
  const A: Pt = [a[0], a[1]];
  const B: Pt = [a[2], a[3]];
  const C: Pt = [a[4], a[5]];
  const D: Pt = [A[0] + C[0] - B[0], A[1] + C[1] - B[1]];
  const pts = { A, B, C, D };
  const T = ASK[a[6]].map((n) => pts[n]);
  return { A, B, C, D, T, G: centroid(T[0], T[1], T[2]) };
};
/** 넷째 꼭짓점을 D' 로 잘못 구했을 때 묻는 삼각형의 꼭짓점 */
const withD = (...[a, D2]: [Args, Pt]) => {
  const { A, B, C } = parts(...a);
  const pts = { A, B, C, D: D2 };
  return ASK[a[6]].map((n) => pts[n]);
};
/** 다른 길: 첫 꼭짓점과 마주 보는 변의 중점을 이은 중선을 2:1 로 내분한 점 */
const viaMedian = (T: readonly Pt[]): Pt => {
  const m: Pt = [(T[1][0] + T[2][0]) / 2, (T[1][1] + T[2][1]) / 2];
  return [(T[0][0] + 2 * m[0]) / 3, (T[0][1] + 2 * m[1]) / 3];
};

function slips(...a: Args): { list: Slip[]; pool: Slip[]; fixed: Slip[] } {
  const { A, B, C, T, G } = parts(...a);
  const names = ASK[a[6]];
  const tri = names.join("");
  const alt = viaMedian(T);
  const list: Slip[] = [];
  const shares: Slip[] = [];
  // 대각선을 잘못 짝지음: AD 와 BC 를 대각선으로(D = B + C − A) · AB 와 CD 를 대각선으로(D = A + B − C)
  const D1: Pt = [B[0] + C[0] - A[0], B[1] + C[1] - A[1]];
  const D2: Pt = [A[0] + B[0] - C[0], A[1] + B[1] - C[1]];
  for (const [Dw, pairs] of [
    [D1, ["AD", "BC"]],
    [D2, ["AB", "CD"]],
  ] as const) {
    const Tw = withD(a, Dw);
    list.push({
      v: centroid(Tw[0], Tw[1], Tw[2]),
      why: `두 대각선을 $${seg(pairs[0])}$, $${seg(pairs[1])}$로 보아 꼭짓점 $${P("D")}$를 $${xy(Dw[0], Dw[1])}$로 놓고 삼각형 $${P(tri)}$의 무게중심을 구했다.`,
      again: viaMedian(Tw),
    });
  }
  const abc = centroid(A, B, C);
  list.push({
    v: abc,
    why: `꼭짓점 $${P("D")}$를 구하지 않고 주어진 세 점 $${P("A")}$, $${P("B")}$, $${P("C")}$의 무게중심을 구했다.`,
    again: [
      (A[0] + (2 * (B[0] + C[0])) / 2) / 3,
      (A[1] + (2 * (B[1] + C[1])) / 2) / 3,
    ],
  });
  // 한 꼭짓점의 좌표를 빠뜨림(묻는 삼각형의 꼭짓점 가운데)
  const omit = (k: 0 | 1, j: number) => {
    const s = T[0][k] + T[1][k] + T[2][k];
    const v = T[j][k];
    return partial(
      k,
      G,
      alt,
      (s - v) / 3,
      alt[k] - v / 3,
      `${onlyHead(k)}에서 점 $${P(names[j])}$의 $${AXIS[k]}$좌표 $${v}$를 빠뜨리고 나머지 두 점의 $${AXIS[k]}$좌표의 합 $${s - v}$를 $3$으로 나누었다.`,
    );
  };
  const js = [hashOf([a, 0, "omit"], 3), hashOf([a, 1, "omit"], 3)];
  shares.push(omit(0, js[0]), omit(1, js[1]));
  // 셋째: 음수인 좌표 하나의 부호를 바꾸어 더함 — 음수가 없으면 다른 꼭짓점의 좌표를 빠뜨림
  const kk = hashOf([a, "sign"], 2) as 0 | 1;
  const third = (() => {
    for (const k of [kk, (1 - kk) as 0 | 1]) {
      const neg = [0, 1, 2].filter((j) => T[j][k] < 0);
      if (!neg.length) continue;
      const j = neg[hashOf([a, k, "neg"], neg.length)];
      const v = T[j][k];
      const s = T[0][k] + T[1][k] + T[2][k];
      return partial(
        k,
        G,
        alt,
        (s - 2 * v) / 3,
        alt[k] - (2 * v) / 3,
        `${onlyHead(k)}에서 점 $${P(names[j])}$의 $${AXIS[k]}$좌표 $${v}$를 $${-v}$로 잘못 더했다.`,
      );
    }
    return omit(kk, (js[kk] + 1) % 3);
  })();
  shares.push(third);
  list.push(...shares);
  const sum: Pt = [T[0][0] + T[1][0] + T[2][0], T[0][1] + T[1][1] + T[2][1]];
  const fixed: Slip[] = [
    {
      v: sum,
      why: `삼각형 $${P(tri)}$의 세 꼭짓점의 $x$좌표의 합 $${sum[0]}$, $y$좌표의 합 $${sum[1]}$을 $3$으로 나누지 않았다.`,
      again: [3 * alt[0], 3 * alt[1]],
    },
    {
      v: [G[1], G[0]],
      why: "무게중심의 $x$좌표와 $y$좌표를 바꾸어 적었다.",
      again: [alt[1], alt[0]],
    },
  ];
  // 보기 넷: 한 좌표만 틀린 오답 셋 + 꼭짓점 D 를 잘못 구하거나 구하지 않은 오답 하나(대각선의 짝을 가리는 것이 이 유형의 판단)
  const other = list[hashOf([a, "other"], 3)];
  return { list, pool: [other, ...shares], fixed };
}
const chosen = (...a: Args) => {
  const { G } = parts(...a);
  const { pool, fixed } = slips(...a);
  return choose(G, pool, fixed, a);
};
function bad(...a: Args): string | false {
  const { A, B, C, D, G } = parts(...a);
  return (
    ((close(G[0], 0) || close(G[1], 0)) && "무게중심이 좌표축 위에 있다") ||
    (close(Math.abs(G[0]), Math.abs(G[1])) && "두 좌표의 절댓값이 같다") ||
    (D.some((t) => t === 0 || Math.abs(t) > 10) &&
      "꼭짓점 D 가 축 위에 있거나 멀다") ||
    choiceFaults(G, chosen(...a), [A, B, C, D])
  );
}
const BRANCH = ["무게중심의 두 좌표가 정수", "분수인 좌표가 있다"] as const;
const branchOf = (...a: Args) => BRANCH[parts(...a).G.every(isInt) ? 0 : 1];

export const parallelogramCentroid = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "평행사변형의 세 꼭짓점으로 삼각형의 무게중심",
  ability: "reasoning",
  plan: "평행사변형의 두 대각선의 중점이 같다는 것으로 넷째 꼭짓점 D 를 구하고, 묻는 삼각형의 무게중심을 구한다.",
  why: "넷째 꼭짓점이 주어지지 않아 평행사변형의 성질(두 대각선은 서로를 이등분한다)로 먼저 구해야 한다. 마주 보는 꼭짓점의 짝을 가려야 한다.",
  concepts: [1],
  pre: ["h2-01-03-c3"],
  prompt: `평행사변형 $${P("ABCD")}$의 세 꼭짓점이 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$일 때, 삼각형 $${P("ACD")}$의 무게중심의 좌표는?`,
  args: [],
  more: {
    domain:
      "세 꼭짓점의 좌표는 절댓값 1 ~ 7 의 정수(점끼리 x좌표 · y좌표가 2 이상 다르다), 세 각은 25° 이상, 넷째 꼭짓점의 좌표는 0 이 아니고 절댓값 10 이하",
    when: "무게중심이 좌표축 위에 있지 않고 두 좌표의 절댓값이 다르다. 보기 거름은 머리 주석.",
    branch: BRANCH.join(" / "),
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
          0,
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
    count: 10,
    audit(...a) {
      const { A, B, C, D } = parts(...a);
      // 두 대각선의 중점이 같은가
      if (
        !sameP(
          [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2],
          [(B[0] + D[0]) / 2, (B[1] + D[1]) / 2],
        )
      )
        return "두 대각선의 중점이 다르다";
      const { list, fixed } = slips(...a);
      return slipFault([...list, ...fixed]);
    },
  },
  make(...a) {
    const form = a[6];
    const { A, B, C, D, T, G } = parts(...a);
    const wrong: Wrong[] = chosen(...a).map((s) => [pair(s.v), s.why]);
    const tri = ASK[form].join("");
    const dLine = (k: 0 | 1) => {
      const L = k === 0 ? "x" : "y";
      return `$\\dfrac{${ft(A[k])}+${wr(C[k])}}{2}=\\dfrac{${ft(B[k])}+${L}}{2}$에서 $${L}=${ft(D[k])}$`;
    };
    const gLine = (k: 0 | 1) =>
      `\\dfrac{${sumOf(T.map((p) => p[k]))}}{3}=${ft(G[k])}`;
    return {
      branch: branchOf(...a),
      slots: a.slice(0, 6),
      answer: pair(G),
      steps: [
        `평행사변형의 두 대각선은 서로를 이등분하므로 대각선 $${seg("AC")}$의 중점과 대각선 $${seg("BD")}$의 중점이 같다.`,
        `$${P("D")}(x, y)$라 하면 ${dLine(0)}, ${dLine(1)}이다. 즉 $${P("D")}${xy(D[0], D[1])}$이다.`,
        `삼각형 $${P(tri)}$의 무게중심의 $x$좌표는 $${gLine(0)}$, $y$좌표는 $${gLine(1)}$이다.`,
        `따라서 구하는 무게중심의 좌표는 $${xy(G[0], G[1])}$이다.`,
      ],
      wrong,
    };
  },
  check(slots) {
    const v = slots.map(int);
    const [A, B, C]: Pt[] = [
      [v[0], v[1]],
      [v[2], v[3]],
      [v[4], v[5]],
    ];
    need(
      (B[0] - A[0]) * (C[1] - A[1]) !== (B[1] - A[1]) * (C[0] - A[0]),
      "세 점이 한 직선 위에 있습니다.",
    );
    // 다른 길: 변 AB 와 변 DC 는 평행하고 길이가 같으므로 B 에서 A 로 가는 만큼 C 에서 가면 D
    const D: Pt = [C[0] + (A[0] - B[0]), C[1] + (A[1] - B[1])];
    const T = [A, C, D];
    const G: Pt = [
      (T[0][0] + T[1][0] + T[2][0]) / 3,
      (T[0][1] + T[1][1] + T[2][1]) / 3,
    ];
    return res(pair(G));
  },
});
