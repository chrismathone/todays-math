/**
 * 4-15 두 꼭짓점과 무게중심으로 삼각형 GAB 의 넓이 — 서술 (응용 · 서술형 · 그림 없음). 설계 §4(원 #16).
 *
 * 판단: 무게중심의 식을 거꾸로 써서 꼭짓점 C 를 구하면 C 와 A 의 y좌표가 같아 변 AC 가 x축에 평행하다 — 밑변과 높이로
 * 삼각형 ABC 의 넓이를 구한다. 무게중심은 중선을 2:1 로 내분하므로 삼각형 GAB 의 넓이는 삼각형 ABC 의 넓이의 1/3 이다(중2).
 * 묻는 삼각형 GAB 는 변이 모두 비스듬해 바로 재기 어렵다.
 * 갈래: 넓이가 자연수 / 넓이가 분수.
 *
 * 채점: ① 꼭짓점 C(2점) ② 삼각형 ABC 의 넓이(2점, ① 의 값으로) ③ 삼각형 GAB 의 넓이(2점, ② 의 값으로) ④ 답(1점).
 * 다른 풀이(중선의 2:1 로 C · 직사각형에서 빼기 · G, A, B 로 바로 재기)는 뒤 기준까지 만점이다.
 *
 * 같은 수: A 에서 B, G 까지의 좌표의 차(평행이동 · 부호를 지운다).
 */
import { int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, ft, hashOf, isInt, mix, seg, wr, type Pt } from "./kit";

const KEY = "centroid-area";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  gx: number,
  gy: number,
];

const area = (p: Pt, q: Pt, r: Pt) =>
  Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / 2;
const parts = (...a: Args) => {
  const A: Pt = [a[0], a[1]];
  const B: Pt = [a[2], a[3]];
  const G: Pt = [a[4], a[5]];
  const C: Pt = [3 * G[0] - A[0] - B[0], 3 * G[1] - A[1] - B[1]];
  const w = Math.abs(C[0] - A[0]);
  const h = Math.abs(B[1] - A[1]);
  const S = (w * h) / 2;
  return { A, B, G, C, w, h, S, T: S / 3 };
};
function bad(...a: Args): string | false {
  const { A, B, G, C, w, h, T } = parts(...a);
  // 3 을 곱하지 않고 구한 C
  const C1: Pt = [G[0] - A[0] - B[0], G[1] - A[1] - B[1]];
  return (
    (C[1] !== A[1] && "변 AC 가 x축에 평행하지 않다") ||
    ((w === 0 || h === 0) && "삼각형이 아니다") ||
    ((B[0] === A[0] || B[0] === C[0]) && "변 AB 또는 BC 가 y축에 평행하다") ||
    (G.some((t) => t === 0) && "무게중심이 좌표축 위에 있다") ||
    // G 가 A 나 B 와 한 좌표를 같이 하면 삼각형 GAB 의 넓이에서 한 수가 빠진다(쓸모없는 조건).
    ([A, B].some((p) => p[0] === G[0] || p[1] === G[1]) &&
      "무게중심이 A 나 B 와 한 좌표가 같다") ||
    (C.some((t) => t === 0 || Math.abs(t) > 10) &&
      "꼭짓점 C 가 축 위에 있거나 멀다") ||
    (Math.abs(G[0] - A[0]) === Math.abs(G[1] - A[1]) &&
      "두 좌표의 차가 같다") ||
    (T > 30 && "넓이가 크다") ||
    (Math.abs(area(A, B, C1) / 3 - T) < 1e-9 &&
      "3 을 곱하지 않아도 넓이가 같다")
  );
}
const R = [-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7];
function candidates(): Args[] {
  const out: Args[] = [];
  for (const ax of R)
    for (const ay of R)
      for (const bx of R)
        for (const by of R)
          for (const cx of R) {
            const [sx, sy] = [ax + bx + cx, 2 * ay + by];
            if (sx % 3 !== 0 || sy % 3 !== 0) continue;
            out.push([ax, ay, bx, by, sx / 3, sy / 3]);
          }
  return out;
}
const branchOf = (...a: Args) =>
  isInt(parts(...a).T) ? "넓이가 자연수" : "넓이가 분수";
/** 평행이동 · 부호를 지운 열쇠: 첫 0 이 아닌 차가 양수가 되도록 */
const keyOf = (...a: Args) => {
  const canon = (u: number, v: number) =>
    u < 0 || (u === 0 && v < 0) ? [-u, -v] : [u, v];
  const xs = canon(a[2] - a[0], a[4] - a[0]);
  const ys = canon(a[3] - a[1], a[5] - a[1]);
  return `carea:${xs.join(",")}:${ys.join(",")}`;
};

export const centroidArea = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "두 꼭짓점과 무게중심으로 삼각형 GAB 의 넓이",
  ability: "reasoning",
  plan: "무게중심의 식을 거꾸로 써서 꼭짓점 C 를 구하고, 밑변 AC 와 높이로 삼각형 ABC 의 넓이를 구한 뒤, 무게중심이 중선을 2:1 로 내분하는 것으로 삼각형 GAB 의 넓이를 구한다.",
  why: "묻는 삼각형 GAB 는 바로 재기 어렵다. 셋째 꼭짓점을 구하면 한 변이 x축에 평행하다는 것을 알아차리고, 무게중심이 만드는 넓이의 비를 써야 한다.",
  concepts: [2, 3],
  pre: ["h2-01-03-c2"],
  bundle: "무게중심을 거꾸로",
  prompt: `삼각형 $${P("ABC")}$의 두 꼭짓점이 $${P("A")}(@, @)$, $${P("B")}(@, @)$이고 무게중심이 $${P("G")}(@, @)$일 때, 삼각형 $${P("GAB")}$의 넓이를 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "두 꼭짓점의 좌표는 0 이 아닌 -7 ~ 7 의 정수, 무게중심의 좌표는 0 이 아닌 정수, 꼭짓점 C 의 좌표는 0 이 아니고 절댓값 10 이하",
    when: "꼭짓점 C 와 A 의 y좌표가 같다(변 AC 가 x축에 평행). 변 AB · BC 는 y축에 평행하지 않다. 무게중심은 A, B 와 한 좌표도 같지 않다. 3 을 곱하지 않고 구한 C 로는 넓이가 다르다.",
    branch: "넓이가 자연수 / 넓이가 분수",
    load: "넓이 30 이하",
    each: () =>
      mix(candidates(), KEY)
        .filter((x) => !bad(...x))
        .slice(0, 3000),
    test: (...a) => bad(...a),
    twin: (...a) => keyOf(...a),
    same: (...a) => [keyOf(...a)],
    count: 10,
    // 3 을 곱하지 않으면(무게중심의 좌표에서 두 꼭짓점의 좌표를 빼면) 다른 C 가 나와 넓이가 달라진다.
    drop: (...a) => {
      const { A, B, G } = parts(...a);
      const C1: Pt = [G[0] - A[0] - B[0], G[1] - A[1] - B[1]];
      return `$${ft(area(A, B, C1) / 3)}$`;
    },
    audit(...a) {
      const { A, B, G, C, S, T } = parts(...a);
      if (Math.abs(area(A, B, C) - S) > 1e-9)
        return "밑변과 높이로 구한 넓이가 다르다";
      if (Math.abs(area(G, A, B) - T) > 1e-9)
        return "삼각형 GAB 의 넓이가 1/3 이 아니다";
      return false;
    },
  },
  make(...a) {
    const { A, B, G, C, w, h, S, T } = parts(...a);
    const C1: Pt = [G[0] - A[0] - B[0], G[1] - A[1] - B[1]];
    return {
      branch: branchOf(...a),
      slots: [...a],
      answer: `$${ft(T)}$`,
      steps: [
        `$${P("C")}(x, y)$라 하면 무게중심의 좌표에서 $\\dfrac{${A[0]}+${wr(B[0])}+x}{3}=${G[0]}$, $\\dfrac{${A[1]}+${wr(B[1])}+y}{3}=${G[1]}$이다.`,
        [
          `$x=3\\times ${wr(G[0])}-${wr(A[0])}-${wr(B[0])}=${C[0]}$, $y=3\\times ${wr(G[1])}-${wr(A[1])}-${wr(B[1])}=${C[1]}$이므로 $${P("C")}(${C[0]}, ${C[1]})$이다.`,
          "무게중심의 식을 세웠으나 꼭짓점 $\\mathrm{C}$의 좌표 하나를 틀렸다.",
          `변 $${seg("AB")}$의 중점 $${P("M")}$과 선분 $${seg("CM")}$의 $2:1$ 내분으로 구해도 된다.`,
          `무게중심의 좌표에 $3$을 곱하지 않아 꼭짓점 $${P("C")}$를 $(${C1[0]}, ${C1[1]})$로 놓았다. 이 답안은 이 기준에서 부분 점수를 받고, 그 점으로 넓이를 바르게 구했으면 다음 기준은 만점, 답의 기준은 $0$점이다.`,
        ],
        `두 점 $${P("A")}$, $${P("C")}$의 $y$좌표가 같으므로 변 $${seg("AC")}$는 $x$축에 평행하고, 높이는 두 점 $${P("B")}$, $${P("A")}$의 $y$좌표의 차이다.`,
        [
          `$${seg("AC")}=${w}$, 높이는 $${h}$이므로 삼각형 $${P("ABC")}$의 넓이는 $\\dfrac{1}{2}\\times ${w}\\times ${h}=${ft(S)}$이다.`,
          "밑변과 높이를 구했으나 넓이를 틀렸다.",
          "세 꼭짓점을 둘러싼 직사각형에서 세 직각삼각형을 빼도 된다.",
          `$\\dfrac{1}{2}$을 곱하지 않아 넓이를 $${w * h}$로 놓았다.`,
          [0],
        ],
        `변 $${seg("AB")}$의 중점을 $${P("M")}$이라 하면 무게중심 $${P("G")}$는 중선 $${seg("CM")}$을 $2:1$로 내분하므로, 점 $${P("G")}$와 변 $${seg("AB")}$ 사이의 거리는 점 $${P("C")}$와 변 $${seg("AB")}$ 사이의 거리의 $\\dfrac{1}{3}$이다.`,
        [
          `삼각형 $${P("GAB")}$의 넓이는 $${ft(S)}\\times \\dfrac{1}{3}=${ft(T)}$이다.`,
          "넓이를 $\\dfrac{1}{3}$로 구했으나 그 까닭을 밝히지 않았다.",
          `세 점 $${P("G")}$, $${P("A")}$, $${P("B")}$를 둘러싼 직사각형에서 세 직각삼각형을 빼서 바로 구해도 된다.`,
          `무게중심을 중선 $${seg("CM")}$의 중점으로 보아 넓이를 $${ft(S / 2)}$로 놓았다.`,
          [1],
        ],
        `따라서 삼각형 $${P("GAB")}$의 넓이는 $${ft(T)}$이다.`,
      ],
    };
  },
  check(slots) {
    const [ax, ay, bx, by, gx, gy] = slots.map(int);
    // 다른 길: 셋째 꼭짓점을 구하고 세 점 G, A, B 로 넓이를 바로 잰다(두 변의 좌표의 차로 만든 평행사변형의 반).
    const [cx, cy] = [3 * gx - ax - bx, 3 * gy - ay - by];
    const S = Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / 2;
    need(S > 0, "세 점이 한 직선 위에 있습니다.");
    const T = Math.abs((ax - gx) * (by - gy) - (ay - gy) * (bx - gx)) / 2;
    // 넓이는 반정수일 수 있어 분수로 넘긴다(S = 2S/2, T = 2T/2 — 2T 는 정수다: 세 점의 좌표가 정수).
    return res(`$${ft(T)}$`, [cx, cy], [n(2 * S, 2)], [n(2 * T, 2)]);
  },
});
