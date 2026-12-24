/**
 * 4-20 세 변을 같은 비로 내분한 점의 삼각형 — 서술 (심화하 · 서술형 · 그림 없음). 설계 §4(원 #25).
 *
 * 두 가지를 보여야 한다 — ① 변 BC 의 내분점 E 와 꼭짓점 B 로 꼭짓점 C 를 거꾸로 구한다(비의 차례가 답을 가른다)
 * ② 세 변을 같은 비로 내분한 세 점 D, E, F 의 좌표의 합은 세 꼭짓점의 좌표의 합과 같으므로, 삼각형 DEF 의 무게중심은
 * 삼각형 ABC 의 무게중심과 같다. 비는 ① 에서 쓰이므로 쓸모없는 조건이 아니다.
 * 갈래(비): 2:1 / 1:2.
 *
 * 흔한 오류(모두 정답과 다르게 거른다): 내분의 비를 거꾸로 봄 · 세 꼭짓점의 좌표의 합을 3 으로 나누지 않음.
 *
 * 같은 수: 비와 세 점 A, B, E 의 모양(평행이동 · 대칭 · x↔y 를 지운다).
 */
import { int, n, need, res } from "../../check";
import { spec } from "../../spec";
import {
  P,
  byLane,
  centroid,
  denOf,
  ft,
  isInt,
  seg,
  shapeKey,
  sumOf,
  triangles,
  wr,
  xy,
  type Pt,
} from "./kit";

const KEY = "division-triangle";
/** A, B, E(변 BC 의 내분점), 비 — form 0 은 2:1, form 1 은 1:2 */
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  ex: number,
  ey: number,
  form: number,
];
const RATIO = [
  [2, 1],
  [1, 2],
] as const;
const BRANCH = ["2:1 로 내분", "1:2 로 내분"] as const;

/** E = (n·B + m·C)/(m + n) 에서 C */
const back = (B: Pt, E: Pt, m: number, k: number): Pt => [
  ((m + k) * E[0] - k * B[0]) / m,
  ((m + k) * E[1] - k * B[1]) / m,
];
const parts = (...x: Args) => {
  const [m, k] = RATIO[x[6]];
  const A: Pt = [x[0], x[1]];
  const B: Pt = [x[2], x[3]];
  const E: Pt = [x[4], x[5]];
  const C = back(B, E, m, k);
  const G = centroid(A, B, C);
  /** 비를 거꾸로 본 C */
  const Cr = back(B, E, k, m);
  const at = (U: Pt, V: Pt): Pt => [
    (k * U[0] + m * V[0]) / (m + k),
    (k * U[1] + m * V[1]) / (m + k),
  ];
  return { m, k, A, B, C, E, G, Cr, D: at(A, B), F: at(C, A) };
};
function bad(...x: Args): string | false {
  const { A, B, C, E, G, Cr, D, F } = parts(...x);
  const pts = [A, B, C, E];
  return (
    (!C.every(isInt) && "꼭짓점 C 가 정수 좌표가 아니다") ||
    ([...C, ...E].some((t) => t === 0) && "점 C, E 의 좌표에 0 이 있다") ||
    (C.some((t) => Math.abs(t) > 9) && "꼭짓점 C 의 좌표가 크다") ||
    (G.some((t) => t === 0 || denOf(t) > 3) &&
      "무게중심이 좌표축 위에 있거나 분모가 크다") ||
    (pts.some((p, i) =>
      pts.some((q, j) => i < j && (p[0] === q[0] || p[1] === q[1])),
    ) &&
      "두 점의 한 좌표가 같다") ||
    (Cr[0] === C[0] && Cr[1] === C[1] && "비를 거꾸로 보아도 C 가 같다") ||
    ([D, F].some((p) => p.some((t) => denOf(t) > 3)) && "내분점의 분모가 크다")
  );
}
const branchOf = (...x: Args) => BRANCH[x[6]];
function candidates(): Args[] {
  const out: Args[] = [];
  for (const [A, B, C] of triangles(6, 1))
    for (const form of [0, 1]) {
      const [m, k] = RATIO[form];
      const E: Pt = [
        (k * B[0] + m * C[0]) / (m + k),
        (k * B[1] + m * C[1]) / (m + k),
      ];
      if (!E.every(isInt)) continue;
      out.push([A[0], A[1], B[0], B[1], E[0], E[1], form]);
    }
  return out;
}
const keyOf = (...x: Args) => {
  const { A, B, E } = parts(...x);
  return `div3:${x[6]}:${shapeKey([A, B, E])}`;
};

export const divisionTriangle = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화하",
  title: "세 변을 같은 비로 내분한 점의 삼각형과 무게중심",
  ability: "reasoning",
  plan: "변 BC 의 내분점 E 와 꼭짓점 B 로 꼭짓점 C 를 구하고, 같은 비로 내분한 세 점의 좌표의 합이 세 꼭짓점의 좌표의 합과 같음을 써서 삼각형 DEF 의 무게중심을 구한다.",
  why: "내분점의 식을 거꾸로 풀어 꼭짓점을 구할 때 비의 차례를 읽어야 하고, 세 내분점의 삼각형의 무게중심이 처음 삼각형의 무게중심과 같다는 성질을 함께 써야 한다.",
  concepts: [1],
  pre: ["h2-01-03-c2"],
  prompt: [
    `삼각형 $${P("ABC")}$의 두 꼭짓점이 $${P("A")}(@, @)$, $${P("B")}(@, @)$이고, 세 변 $${seg("AB")}$, $${seg("BC")}$, $${seg("CA")}$를 각각 $2:1$로 내분하는 점을 $${P("D")}$, $${P("E")}$, $${P("F")}$라 하자. 점 $${P("E")}$의 좌표가 $(@, @)$이고 삼각형 $${P("DEF")}$의 무게중심을 $${P("G")}$라 할 때, 꼭짓점 $${P("C")}$와 점 $${P("G")}$의 좌표를 구하고, 그 과정을 서술하시오.`,
    `삼각형 $${P("ABC")}$의 두 꼭짓점이 $${P("A")}(@, @)$, $${P("B")}(@, @)$이고, 세 변 $${seg("AB")}$, $${seg("BC")}$, $${seg("CA")}$를 각각 $1:2$로 내분하는 점을 $${P("D")}$, $${P("E")}$, $${P("F")}$라 하자. 점 $${P("E")}$의 좌표가 $(@, @)$이고 삼각형 $${P("DEF")}$의 무게중심을 $${P("G")}$라 할 때, 꼭짓점 $${P("C")}$와 점 $${P("G")}$의 좌표를 구하고, 그 과정을 서술하시오.`,
  ],
  args: [],
  more: {
    domain:
      "세 꼭짓점의 좌표는 절댓값 1 ~ 6 의 정수(세 각 25° 이상), 점 E 가 정수 좌표가 되는 것만",
    when: "꼭짓점 C 가 0 이 없는 절댓값 9 이하의 정수 좌표이다. 무게중심이 좌표축 위에 있지 않고 분모가 3 이하이다. 네 점의 x좌표 · y좌표가 서로 다르고, 비를 거꾸로 보면 C 가 달라진다.",
    branch: BRANCH.join(" / "),
    load: "꼭짓점 C 의 좌표의 절댓값 9 이하",
    each: () =>
      byLane(candidates(), (x) => !bad(...x) && branchOf(...x), KEY, 1500),
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    audit(...x) {
      // 다른 길: 세 내분점을 직접 구해 평균을 낸다.
      const { C, E, G, D, F, m, k, B } = parts(...x);
      const E2: Pt = [
        (k * B[0] + m * C[0]) / (m + k),
        (k * B[1] + m * C[1]) / (m + k),
      ];
      if (E2[0] !== E[0] || E2[1] !== E[1])
        return "점 E 가 변 BC 의 내분점이 아니다";
      const H = centroid(D, E, F);
      if (Math.abs(H[0] - G[0]) > 1e-9 || Math.abs(H[1] - G[1]) > 1e-9)
        return "세 내분점의 무게중심이 다르다";
      return false;
    },
  },
  make(...x) {
    const form = x[6];
    const { m, k, A, B, C, E, G, Cr } = parts(...x);
    const sum = m + k;
    const ans = `$${P("C")}${xy(C[0], C[1])}$, $${P("G")}${xy(G[0], G[1])}$`;
    const frac = (u: number) =>
      `\\dfrac{${k === 1 ? `${u}` : `${k}\\times ${wr(u)}`}+${m === 1 ? "" : m}`;
    const times = k % m === 0 ? `${k / m}` : `\\dfrac{${k}}{${m}}`;
    const C1 = [
      `$${P("C")}(p, q)$라 하면 $${frac(B[0])}p}{${sum}}=${E[0]}$, $${frac(B[1])}q}{${sum}}=${E[1]}$에서 $p=${C[0]}$, $q=${C[1]}$이다. 즉 $${P("C")}${xy(C[0], C[1])}$이다.`,
      "내분점의 식을 세웠으나 꼭짓점 $\\mathrm{C}$의 좌표 하나를 틀렸다.",
      `점 $${P("B")}$에서 점 $${P("E")}$까지 간 만큼의 $${times}$배를 점 $${P("E")}$에서 더 가서 구해도 된다.`,
      `점 $${P("E")}$를 변 $${seg("BC")}$를 $${k}:${m}$으로 내분하는 점으로 보아 $${P("C")}${xy(Cr[0], Cr[1])}$를 얻었다.`,
    ] as const;
    const S: Pt = [A[0] + B[0] + C[0], A[1] + B[1] + C[1]];
    /** 세 꼭짓점의 k 번째 좌표의 합을 3 으로 나눈 글 */
    const third = (i: 0 | 1) =>
      `\\dfrac{${sumOf([A[i], B[i], C[i]])}}{3}=${ft(S[i] / 3)}`;
    const C2 = [
      `삼각형 $${P("DEF")}$의 무게중심은 삼각형 $${P("ABC")}$의 무게중심과 같으므로 점 $${P("G")}$의 $x$좌표는 $${third(0)}$, $y$좌표는 $${third(1)}$이다.`,
      "무게중심의 식을 세웠으나 점 $\\mathrm{G}$의 좌표 하나를 틀렸다.",
      `세 점 $${P("D")}$, $${P("F")}$의 좌표를 직접 구해 세 점 $${P("D")}$, $${P("E")}$, $${P("F")}$의 좌표의 평균으로 구해도 된다.`,
      `세 꼭짓점의 좌표의 합을 $3$으로 나누지 않아 $${P("G")}${xy(S[0], S[1])}$로 놓았다.`,
      [0],
    ] as const;
    return {
      branch: branchOf(...x),
      form,
      slots: x.slice(0, 6),
      answer: ans,
      steps: [
        `점 $${P("E")}$는 변 $${seg("BC")}$를 $${m}:${k}$로 내분하므로 그 좌표는 $${k === 1 ? "" : k}${P("B")}$와 $${m === 1 ? "" : m}${P("C")}$의 좌표를 더해 $${sum}$으로 나눈 것이다.`,
        C1,
        `세 꼭짓점의 $x$좌표는 저마다 두 내분점의 식에 한 번은 $${k}$배, 한 번은 $${m}$배로 들어가므로, 세 점 $${P("D")}$, $${P("E")}$, $${P("F")}$의 $x$좌표의 합은 세 꼭짓점의 $x$좌표의 합과 같다. $y$좌표도 같으므로 두 삼각형의 무게중심이 같다.`,
        C2,
        `따라서 ${ans}이다.`,
      ],
    };
  },
  check(slots, form) {
    const [ax, ay, bx, by, ex, ey] = slots.map(int);
    // 다른 길: C 는 B 에서 E 로 가는 벡터를 늘인 끝점, G 는 세 내분점의 평균(9 배 해서 정수로 잰다).
    const [m, k] = RATIO[form];
    const C: Pt = [ex + ((ex - bx) * k) / m, ey + ((ey - by) * k) / m];
    need(C.every(isInt), "꼭짓점 C 가 정수 좌표가 아닙니다.");
    const at = (U: Pt, V: Pt): Pt => [k * U[0] + m * V[0], k * U[1] + m * V[1]];
    const [A, B]: Pt[] = [
      [ax, ay],
      [bx, by],
    ];
    const s = [at(A, B), at(B, C), at(C, A)];
    const nine: Pt = [s[0][0] + s[1][0] + s[2][0], s[0][1] + s[1][1] + s[2][1]];
    const den = 3 * (m + k);
    return res(
      `$${P("C")}${xy(C[0], C[1])}$, $${P("G")}${xy(nine[0] / den, nine[1] / den)}$`,
      [C[0], C[1]],
      [n(nine[0], den), n(nine[1], den)],
    );
  },
});
