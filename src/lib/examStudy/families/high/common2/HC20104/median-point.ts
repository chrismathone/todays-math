/**
 * 4-5 무게중심은 중선을 2:1 로 내분한다 (기본 · 단답형 · 그림 없음 — 중선을 그리면 답인 점을 가리킨다). 설계 §4(원 #5).
 *
 * 묶음 «중선의 2:1»: 무게중심 G 는 꼭짓점 A 와 변 BC 의 중점 M 을 이은 중선 AM 을 꼭짓점 쪽에서 2:1 로 내분한다.
 * 갈래(주어진 두 점과 묻는 점): A, M → G / G, M → A / A, G → M.
 * `drop` 은 1:2 로 내분한 풀이(무게중심을 꼭짓점 쪽에 둔 것)의 답이다.
 *
 * 흔한 오류(모두 정답과 다르게 거른다): 1:2 로 내분 · 중선의 중점을 무게중심으로 봄 · (갈래 2, 3) 2 를 곱하지 않음.
 *
 * 같은 수: 갈래와 두 점의 좌표의 차(평행이동 · 부호 · x↔y 를 지운다).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { P, denOf, ft, hashOf, mix, seg, wr, xy, type Pt } from "./kit";

const KEY = "median-point";
/** 주어진 두 점(갈래 0: A, M · 갈래 1: G, M · 갈래 2: A, G)의 좌표와 갈래 */
type Args = [ux: number, uy: number, vx: number, vy: number, form: number];

/** 세 점 A, G, M 의 좌표(분수일 수 있다) */
function solve(...[ux, uy, vx, vy, form]: Args): {
  A: Pt;
  G: Pt;
  M: Pt;
  ask: Pt;
} {
  const U: Pt = [ux, uy];
  const V: Pt = [vx, vy];
  if (form === 0) {
    const G: Pt = [(U[0] + 2 * V[0]) / 3, (U[1] + 2 * V[1]) / 3];
    return { A: U, M: V, G, ask: G };
  }
  if (form === 1) {
    const A: Pt = [3 * U[0] - 2 * V[0], 3 * U[1] - 2 * V[1]];
    return { A, G: U, M: V, ask: A };
  }
  const M: Pt = [(3 * V[0] - U[0]) / 2, (3 * V[1] - U[1]) / 2];
  return { A: U, G: V, M, ask: M };
}
/** 1:2 로 내분한(무게중심을 꼭짓점 쪽 3 분의 1 에 둔) 풀이의 답 */
function flipped(...x: Args): Pt {
  const [ux, uy, vx, vy, form] = x;
  if (form === 0) return [(2 * ux + vx) / 3, (2 * uy + vy) / 3];
  // G = (2A + M)/3 → A = (3G − M)/2
  if (form === 1) return [(3 * ux - vx) / 2, (3 * uy - vy) / 2];
  // G = (2A + M)/3 → M = 3G − 2A
  return [3 * vx - 2 * ux, 3 * vy - 2 * uy];
}
/** 중선의 중점을 무게중심으로 본 풀이의 답 */
function halfway(...x: Args): Pt {
  const [ux, uy, vx, vy, form] = x;
  if (form === 0) return [(ux + vx) / 2, (uy + vy) / 2];
  if (form === 1) return [2 * ux - vx, 2 * uy - vy];
  return [2 * vx - ux, 2 * vy - uy];
}
/** 2 를 곱하지 않은 풀이의 답(갈래 1: A = 3G − M, 갈래 2: M = 3G − A) */
function noTwo(...x: Args): Pt | null {
  const [ux, uy, vx, vy, form] = x;
  if (form === 1) return [3 * ux - vx, 3 * uy - vy];
  if (form === 2) return [3 * vx - ux, 3 * vy - uy];
  return null;
}
const same = (p: Pt, q: Pt) => p[0] === q[0] && p[1] === q[1];
function bad(...x: Args): string | false {
  const [ux, uy, vx, vy] = x;
  const { ask } = solve(...x);
  const errs = [flipped(...x), halfway(...x), noTwo(...x)].filter(
    (v): v is Pt => !!v,
  );
  return (
    ((ux === vx || uy === vy) && "두 점의 한 좌표가 같다") ||
    (Math.abs(ux - vx) === Math.abs(uy - vy) && "두 좌표의 차가 같다") ||
    (ask.some((t) => t === 0) && "답의 좌표에 0 이 있다") ||
    (ask.some((t) => denOf(t) > 3) && "답의 분모가 크다") ||
    (ask.some((t) => Math.abs(t) > 12) && "답이 멀다") ||
    (Math.abs(ask[0]) === Math.abs(ask[1]) && "답의 두 좌표의 절댓값이 같다") ||
    (errs.some((e) => e[0] === ask[0] || e[1] === ask[1]) &&
      "흔한 오류의 한 좌표가 정답과 같다") ||
    (errs.some((e) => same(e, ask)) && "흔한 오류가 정답과 같다")
  );
}
const BRANCH = [
  "꼭짓점과 중점에서 무게중심",
  "무게중심과 중점에서 꼭짓점",
  "꼭짓점과 무게중심에서 중점",
] as const;
const R = [-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7];
function candidates(): Args[] {
  const out: Args[] = [];
  for (const ux of R)
    for (const uy of R)
      for (const vx of R)
        for (const vy of R)
          out.push([ux, uy, vx, vy, hashOf([ux, uy, vx, vy], 3)]);
  return out;
}
const keyOf = (...[ux, uy, vx, vy, form]: Args) =>
  `med:${form}:${[Math.abs(ux - vx), Math.abs(uy - vy)].sort((a, b) => a - b).join(",")}`;

export const medianPoint = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "중선을 2:1 로 내분하는 무게중심",
  ability: "calculation",
  plan: "무게중심 G 가 중선 AM 을 꼭짓점 A 쪽에서 2:1 로 내분한다는 것으로 내분점의 공식을 세우고, 모르는 점의 좌표를 구한다.",
  why: "무게중심이 중선 위에서 꼭짓점과 중점 사이를 2:1 로 나눈다는 성질 하나를 내분점의 공식으로 쓴다(거꾸로 푸는 갈래는 일차방정식 하나를 더 푼다).",
  concepts: [2],
  pre: ["h2-01-03-c2"],
  bundle: "중선의 2:1",
  prompt: [
    `삼각형 $${P("ABC")}$의 꼭짓점 $${P("A")}$의 좌표가 $(@, @)$이고 변 $${seg("BC")}$의 중점 $${P("M")}$의 좌표가 $(@, @)$일 때, 삼각형 $${P("ABC")}$의 무게중심의 좌표를 구하시오.`,
    `삼각형 $${P("ABC")}$의 무게중심 $${P("G")}$의 좌표가 $(@, @)$이고 변 $${seg("BC")}$의 중점 $${P("M")}$의 좌표가 $(@, @)$일 때, 꼭짓점 $${P("A")}$의 좌표를 구하시오.`,
    `삼각형 $${P("ABC")}$의 꼭짓점 $${P("A")}$의 좌표가 $(@, @)$이고 무게중심 $${P("G")}$의 좌표가 $(@, @)$일 때, 변 $${seg("BC")}$의 중점 $${P("M")}$의 좌표를 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "주어진 두 점의 좌표는 0 이 아닌 -7 ~ 7 의 정수, 두 점의 x좌표 · y좌표가 다르고 두 좌표의 차가 같지 않다",
    when: "답의 좌표가 0 이 아니고 분모가 3 이하, 절댓값 12 이하이다. 1:2 로 내분한 풀이 · 중선의 중점을 무게중심으로 본 풀이 · 2 를 곱하지 않은 풀이가 정답과 한 좌표도 같지 않다.",
    branch: BRANCH.join(" / "),
    load: "답의 좌표의 절댓값 12 이하",
    each: () =>
      mix(candidates(), KEY)
        .filter((x) => !bad(...x))
        .slice(0, 3000),
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    drop: (...x) => `$${xy(...flipped(...x))}$`,
    audit(...x) {
      const { A, G, M } = solve(...x);
      // 다른 길: B, C 를 M 에서 같은 거리만큼 반대로 놓으면 세 점 A, B, C 의 무게중심이 G 이다.
      const B: Pt = [M[0] + 1, M[1] + 2];
      const C: Pt = [M[0] - 1, M[1] - 2];
      if (!same([(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3], G))
        return "다른 길로 구한 무게중심과 다르다";
      return false;
    },
  },
  make(...x) {
    const [ux, uy, vx, vy, form] = x;
    const { A, G, M, ask } = solve(...x);
    const line = (k: 0 | 1) => {
      const L = k === 0 ? "x" : "y";
      if (form === 0)
        return `$${L}$좌표는 $\\dfrac{2\\times ${wr(M[k])}+${wr(A[k])}}{2+1}=${ft(G[k])}$`;
      if (form === 1)
        return `$\\dfrac{2\\times ${wr(M[k])}+${L}}{3}=${ft(G[k])}$에서 $${L}=${3 * G[k]}-${wr(2 * M[k])}=${ft(A[k])}$`;
      return `$\\dfrac{2${L}+${wr(A[k])}}{3}=${ft(G[k])}$에서 $2${L}=${3 * G[k]}-${wr(A[k])}=${3 * G[k] - A[k]}$이므로 $${L}=${ft(M[k])}$`;
    };
    const head =
      form === 0
        ? ""
        : `구하는 점 $${P(form === 1 ? "A" : "M")}$의 좌표를 $(x, y)$라 하면 `;
    return {
      branch: BRANCH[form],
      form,
      slots: [ux, uy, vx, vy],
      answer: `$${xy(ask[0], ask[1])}$`,
      steps: [
        `무게중심 $${P("G")}$는 꼭짓점 $${P("A")}$와 변 $${seg("BC")}$의 중점 $${P("M")}$을 이은 선분 $${seg("AM")}$을 $2:1$로 내분하는 점이다.`,
        `${head}${line(0)}이다.`,
        `${line(1)}이다.`,
        `따라서 구하는 점의 좌표는 $${xy(ask[0], ask[1])}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [ux, uy, vx, vy] = slots.map(int);
    need(ux !== vx && uy !== vy, "두 점의 좌표가 같습니다.");
    // 다른 길: B + C = 2M 이고 A + B + C = 3G 이다.
    let ask: Pt;
    if (form === 0) ask = [(ux + 2 * vx) / 3, (uy + 2 * vy) / 3];
    else if (form === 1) ask = [3 * ux - 2 * vx, 3 * uy - 2 * vy];
    else ask = [(3 * vx - ux) / 2, (3 * vy - uy) / 2];
    return res(`$${xy(ask[0], ask[1])}$`);
  },
});
