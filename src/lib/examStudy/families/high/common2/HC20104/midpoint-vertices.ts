/**
 * 4-7 변의 중점과 무게중심으로 꼭짓점 — 서술 (응용 · 서술형 · 그림 없음 — 재검토 HC20104a-4 로 기본에서 올렸다). 설계 §4(원 #8).
 *
 * 묶음 «무게중심을 거꾸로»: 4-2 와 같은 판단(세 꼭짓점의 좌표의 합은 무게중심의 좌표의 3 배)에 더해지는 판단이 있다 — 변 BC 의
 * 중점 M 에서 꼭짓점 C 를 거꾸로 구한다(C = 2M − B). `drop` 은 중점의 식을 거꾸로 쓰지 않고 B 와 M 의 중점을 C 로 본 풀이의 답이다.
 * 갈래(둘째 기준이 묻는 것): 꼭짓점 B · 중점 M · 무게중심 G 에서 A 와 C / 꼭짓점 A, B · 중점 M 에서 C 와 무게중심 G.
 *
 * 채점: ① 꼭짓점 C(2점) ② 갈래 0 은 꼭짓점 A, 갈래 1 은 무게중심 G(2점, ① 의 C 로) ③ 답(1점). 다른 풀이(중선 AM 을 2:1 로
 * 내분 — C 를 쓰지 않는다)는 뒤 기준까지 만점이다. 중점의 식에서 2 를 곱하지 않은 잘못은 ① 에서만 깎는다.
 *
 * 같은 수: 세 꼭짓점의 삼각형(`triKey`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import {
  P,
  centroid,
  ft,
  hashOf,
  mix,
  seg,
  sumOf,
  triKey,
  wr,
  xy,
  type Pt,
} from "./kit";

const KEY = "midpoint-vertices";
/** 갈래 0: B, M, G 의 좌표 · 갈래 1: A, B, M 의 좌표 */
type Args = [
  ux: number,
  uy: number,
  vx: number,
  vy: number,
  wx: number,
  wy: number,
  form: number,
];

function parts(...[ux, uy, vx, vy, wx, wy, form]: Args) {
  if (form === 0) {
    const [B, M, G]: Pt[] = [
      [ux, uy],
      [vx, vy],
      [wx, wy],
    ];
    const C: Pt = [2 * M[0] - B[0], 2 * M[1] - B[1]];
    const A: Pt = [3 * G[0] - B[0] - C[0], 3 * G[1] - B[1] - C[1]];
    return { A, B, C, M, G };
  }
  const [A, B, M]: Pt[] = [
    [ux, uy],
    [vx, vy],
    [wx, wy],
  ];
  const C: Pt = [2 * M[0] - B[0], 2 * M[1] - B[1]];
  return { A, B, C, M, G: centroid(A, B, C) };
}
/** 흔한 오류: 중점의 식에서 2 를 곱하지 않음(C = M − B) · 셋째 꼭짓점에서 3 을 곱하지 않음(A = G − B − C) · 3 으로 나누지 않음 */
function slips(...x: Args) {
  const { A, B, C, M, G } = parts(...x);
  const noTwo: Pt = [M[0] - B[0], M[1] - B[1]];
  const noThree: Pt = [G[0] - B[0] - C[0], G[1] - B[1] - C[1]];
  const noDiv: Pt = [A[0] + B[0] + C[0], A[1] + B[1] + C[1]];
  // drop: B 와 M 의 중점을 C 로 봄
  const half: Pt = [(B[0] + M[0]) / 2, (B[1] + M[1]) / 2];
  return { noTwo, noThree, noDiv, half };
}
const differs = (p: Pt, q: Pt) => p[0] !== q[0] && p[1] !== q[1];
function bad(...x: Args): string | false {
  const form = x[6];
  const { A, B, C, M, G } = parts(...x);
  const s = slips(...x);
  const all = [A, B, C, M, G];
  return (
    ((B[0] - A[0]) * (C[1] - A[1]) === (B[1] - A[1]) * (C[0] - A[0]) &&
      "세 점이 한 직선 위에 있다") ||
    (all.some((p) => p.some((t) => t === 0)) && "좌표에 0 이 있다") ||
    ([A, C, G].some((p) => p.some((t) => Math.abs(t) > 12)) && "좌표가 크다") ||
    (form === 1 &&
      G.some((t) => !Number.isInteger(t)) &&
      "무게중심의 좌표가 정수가 아니다") ||
    (!differs(s.noTwo, C) && "2 를 곱하지 않아도 C 의 한 좌표가 같다") ||
    (form === 0 &&
      !differs(s.noThree, A) &&
      "3 을 곱하지 않아도 A 의 한 좌표가 같다") ||
    (form === 1 &&
      !differs(s.noDiv, G) &&
      "3 으로 나누지 않아도 G 의 한 좌표가 같다") ||
    (!differs(s.half, C) && "B 와 M 의 중점이 C 와 한 좌표가 같다") ||
    (new Set(all.map((p) => `${p}`)).size < 5 && "같은 점이 있다") ||
    ((A[0] === M[0] || A[1] === M[1]) && "중선이 좌표축에 나란하다") ||
    (Math.abs(C[0]) === Math.abs(C[1]) && "C 의 두 좌표의 절댓값이 같다")
  );
}
const BRANCH = [
  "꼭짓점과 중점과 무게중심에서 두 꼭짓점",
  "두 꼭짓점과 중점에서 꼭짓점과 무게중심",
] as const;
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
function candidates(): Args[] {
  const out: Args[] = [];
  for (const ux of R)
    for (const uy of R)
      for (const vx of R)
        for (const vy of R) {
          const h = hashOf([ux, uy, vx, vy], R.length * R.length);
          const [wx, wy] = [R[h % R.length], R[Math.floor(h / R.length)]];
          out.push([ux, uy, vx, vy, wx, wy, hashOf([ux, uy, vx, vy, "f"], 2)]);
        }
  return out;
}
const keyOf = (...x: Args) => {
  const { A, B, C } = parts(...x);
  return triKey(A, B, C);
};

export const midpointVertices = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "변의 중점과 무게중심으로 꼭짓점 구하기",
  ability: "calculation",
  plan: "변 BC 의 중점 M 의 식을 거꾸로 써서 꼭짓점 C 를 구하고, 세 꼭짓점의 좌표의 합이 무게중심의 좌표의 3 배라는 것으로 나머지 점을 구한다.",
  why: "중점의 공식을 거꾸로 쓰는 판단과 무게중심의 공식을 차례로 쓴다.",
  concepts: [3],
  pre: ["h2-01-03-c3"],
  bundle: "무게중심을 거꾸로",
  prompt: [
    `삼각형 $${P("ABC")}$의 꼭짓점 $${P("B")}$의 좌표가 $(@, @)$, 변 $${seg("BC")}$의 중점 $${P("M")}$의 좌표가 $(@, @)$, 무게중심 $${P("G")}$의 좌표가 $(@, @)$일 때, 두 꼭짓점 $${P("A")}$, $${P("C")}$의 좌표를 구하고, 그 과정을 서술하시오.`,
    `삼각형 $${P("ABC")}$의 두 꼭짓점 $${P("A")}$, $${P("B")}$의 좌표가 각각 $(@, @)$, $(@, @)$이고 변 $${seg("BC")}$의 중점 $${P("M")}$의 좌표가 $(@, @)$일 때, 꼭짓점 $${P("C")}$와 무게중심 $${P("G")}$의 좌표를 구하고, 그 과정을 서술하시오.`,
  ],
  args: [],
  more: {
    domain: "주어진 세 점의 좌표는 0 이 아닌 -6 ~ 6 의 정수",
    when: "구하는 점의 좌표가 0 이 아니고 절댓값 12 이하, 무게중심의 좌표가 정수이다. 2 를 곱하지 않은 풀이 · 3 을 곱하거나 나누지 않은 풀이 · B 와 M 의 중점을 C 로 본 풀이가 정답과 한 좌표도 같지 않다.",
    branch: BRANCH.join(" / "),
    load: "구하는 점의 좌표의 절댓값 12 이하",
    each: () =>
      mix(candidates(), KEY)
        .filter((x) => !bad(...x))
        .slice(0, 3000),
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    // 중점의 식을 거꾸로 쓰지 않고 B 와 M 의 중점을 C 로 보면 다른 점이 나온다.
    drop: (...x) => {
      const { A, B, G } = parts(...x);
      const C = slips(...x).half;
      if (x[6] === 0) {
        const A2: Pt = [3 * G[0] - B[0] - C[0], 3 * G[1] - B[1] - C[1]];
        return `$${P("A")}${xy(A2[0], A2[1])}$, $${P("C")}${xy(C[0], C[1])}$`;
      }
      const G2 = centroid(A, B, C);
      return `$${P("C")}${xy(C[0], C[1])}$, $${P("G")}${xy(G2[0], G2[1])}$`;
    },
    audit(...x) {
      const { A, B, C, M, G } = parts(...x);
      if ((B[0] + C[0]) / 2 !== M[0] || (B[1] + C[1]) / 2 !== M[1])
        return "M 이 변 BC 의 중점이 아니다";
      // 다른 길: G 는 중선 AM 을 2:1 로 내분한다.
      if ((2 * M[0] + A[0]) / 3 !== G[0] || (2 * M[1] + A[1]) / 3 !== G[1])
        return "G 가 중선을 2:1 로 내분하지 않는다";
      return false;
    },
  },
  make(...x) {
    const form = x[6];
    const { A, B, C, M, G } = parts(...x);
    const s = slips(...x);
    const C1 = [
      `점 $${P("M")}$은 변 $${seg("BC")}$의 중점이므로 $${P("C")}(x, y)$라 하면 $\\dfrac{${ft(B[0])}+x}{2}=${ft(M[0])}$, $\\dfrac{${ft(B[1])}+y}{2}=${ft(M[1])}$에서 $x=${2 * M[0]}-${wr(B[0])}=${C[0]}$, $y=${2 * M[1]}-${wr(B[1])}=${C[1]}$이다. 즉 $${P("C")}${xy(C[0], C[1])}$이다.`,
      "중점의 식을 세웠으나 $2$를 곱하지 않았거나 점 $\\mathrm{C}$의 좌표를 틀렸다.",
      `점 $${P("B")}$에서 점 $${P("M")}$까지 간 만큼 점 $${P("M")}$에서 한 번 더 가서 $(${ft(M[0])}+${wr(M[0] - B[0])}, ${ft(M[1])}+${wr(M[1] - B[1])})$로 구해도 된다.`,
      `중점의 식의 양변에 $2$를 곱하지 않아 $${ft(B[0])}+x=${ft(M[0])}$, $${ft(B[1])}+y=${ft(M[1])}$로 놓고 $${P("C")}${xy(s.noTwo[0], s.noTwo[1])}$를 얻었다. 이 답안은 이 기준에서 부분 점수를 받고, 그 점으로 다음 점을 바르게 구했으면 다음 기준은 만점, 답의 기준은 $0$점이다.`,
    ] as const;
    const C2 =
      form === 0
        ? ([
            `세 꼭짓점의 좌표의 합이 무게중심의 좌표의 $3$배이므로 $${P("A")}(p, q)$라 하면 $p+${wr(B[0])}+${wr(C[0])}=3\\times ${wr(G[0])}$, $q+${wr(B[1])}+${wr(C[1])}=3\\times ${wr(G[1])}$에서 $p=${A[0]}$, $q=${A[1]}$이다. 즉 $${P("A")}${xy(A[0], A[1])}$이다.`,
            "무게중심의 식을 세웠으나 $3$을 곱하지 않았거나 점 $\\mathrm{A}$의 좌표를 틀렸다.",
            `무게중심은 중선 $${seg("AM")}$을 $2:1$로 내분하므로 $\\dfrac{2\\times ${wr(M[0])}+p}{3}=${ft(G[0])}$, $\\dfrac{2\\times ${wr(M[1])}+q}{3}=${ft(G[1])}$로 구해도 된다(점 $${P("C")}$를 쓰지 않는다).`,
            `세 꼭짓점의 좌표의 합을 무게중심의 좌표와 같게 놓아 $p+${wr(B[0])}+${wr(C[0])}=${ft(G[0])}$, $q+${wr(B[1])}+${wr(C[1])}=${ft(G[1])}$에서 $${P("A")}${xy(s.noThree[0], s.noThree[1])}$를 얻었다.`,
            [0],
          ] as const)
        : ([
            `무게중심 $${P("G")}$의 $x$좌표는 $\\dfrac{${sumOf([A[0], B[0], C[0]])}}{3}=${ft(G[0])}$, $y$좌표는 $\\dfrac{${sumOf([A[1], B[1], C[1]])}}{3}=${ft(G[1])}$이므로 $${P("G")}${xy(G[0], G[1])}$이다.`,
            "세 꼭짓점의 좌표의 합을 구했으나 $3$으로 나누지 않았거나 무게중심의 좌표 하나를 틀렸다.",
            `무게중심은 중선 $${seg("AM")}$을 $2:1$로 내분하므로 $\\left(\\dfrac{2\\times ${wr(M[0])}+${wr(A[0])}}{3}, \\dfrac{2\\times ${wr(M[1])}+${wr(A[1])}}{3}\\right)$로 구해도 된다(점 $${P("C")}$를 쓰지 않는다).`,
            `세 꼭짓점의 좌표의 합을 $3$으로 나누지 않아 무게중심을 $${xy(s.noDiv[0], s.noDiv[1])}$로 놓았다.`,
            [0],
          ] as const);
    const answer =
      form === 0
        ? `$${P("A")}${xy(A[0], A[1])}$, $${P("C")}${xy(C[0], C[1])}$`
        : `$${P("C")}${xy(C[0], C[1])}$, $${P("G")}${xy(G[0], G[1])}$`;
    return {
      branch: BRANCH[form],
      form,
      slots: form === 0 ? [...B, ...M, ...G] : [...A, ...B, ...M],
      answer,
      steps: [
        `변 $${seg("BC")}$의 중점의 좌표는 두 점 $${P("B")}$, $${P("C")}$의 좌표의 평균이고, 세 꼭짓점의 좌표의 합은 무게중심의 좌표의 $3$배이다.`,
        C1,
        C2,
        `세 꼭짓점의 $x$좌표의 합 $${sumOf([A[0], B[0], C[0]])}=${A[0] + B[0] + C[0]}$과 $y$좌표의 합 $${sumOf([A[1], B[1], C[1]])}=${A[1] + B[1] + C[1]}$이 각각 무게중심의 좌표의 $3$배이고, 두 점 $${P("B")}$, $${P("C")}$의 중점이 $${P("M")}${xy(M[0], M[1])}$이다.`,
        `따라서 ${answer}이다.`,
      ],
    };
  },
  check(slots, form) {
    const v = slots.map(int);
    const U: Pt = [v[0], v[1]];
    const V: Pt = [v[2], v[3]];
    const W: Pt = [v[4], v[5]];
    // 다른 길: C 는 B 를 M 에 대하여 맞선 점(B + 2(M − B)), A 는 G 가 AM 을 2:1 로 내분하는 점
    if (form === 0) {
      const [B, M, G] = [U, V, W];
      const C: Pt = [B[0] + 2 * (M[0] - B[0]), B[1] + 2 * (M[1] - B[1])];
      const A: Pt = [3 * G[0] - 2 * M[0], 3 * G[1] - 2 * M[1]];
      need(
        (B[0] - A[0]) * (C[1] - A[1]) !== (B[1] - A[1]) * (C[0] - A[0]),
        "삼각형이 아닙니다.",
      );
      return res(
        `$${P("A")}${xy(A[0], A[1])}$, $${P("C")}${xy(C[0], C[1])}$`,
        [C[0], C[1]],
        [A[0], A[1]],
      );
    }
    const [A, B, M] = [U, V, W];
    const C: Pt = [B[0] + 2 * (M[0] - B[0]), B[1] + 2 * (M[1] - B[1])];
    const G: Pt = [(A[0] + 2 * M[0]) / 3, (A[1] + 2 * M[1]) / 3];
    need(
      (B[0] - A[0]) * (C[1] - A[1]) !== (B[1] - A[1]) * (C[0] - A[0]),
      "삼각형이 아닙니다.",
    );
    return res(
      `$${P("C")}${xy(C[0], C[1])}$, $${P("G")}${xy(G[0], G[1])}$`,
      [C[0], C[1]],
      [G[0], G[1]],
    );
  },
});
