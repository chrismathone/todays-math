/**
 * 4-17 무게중심이 두 점에서 같은 거리에 있을 때 (심화하 · 단답형 · 그림 없음). 설계 §4(원 #21).
 *
 * 두 가지를 읽어야 한다 — ① 문자 a 가 두 꼭짓점에 있어 무게중심의 두 좌표가 모두 a 의 식이다 ② 두 점 P, Q 에서 같은 거리는
 * GP² = GQ² 이고, 전개하면 이차항이 지워져 일차방정식이 된다. 두 식을 이어 a 를 구한다.
 * 갈래: 무게중심의 좌표가 정수 / 분수인 좌표가 있다.
 *
 * 흔한 오류(모두 정답과 다르게 거른다): 무게중심의 좌표를 3 으로 나누지 않음 · 같은 거리에 있는 점을 선분 PQ 의 중점으로 보아
 * x좌표만 맞춤 · 꼭짓점 B 의 y좌표의 a 를 빠뜨림 · 전개할 때 일차항의 2 를 빠뜨림.
 *
 * 같은 수: a 를 넣은 다섯 점의 모양(평행이동 · 대칭 · x↔y 를 지운다).
 */
import { int, n, need, res } from "../../check";
import { spec } from "../../spec";
import {
  P,
  centroid,
  d2,
  ft,
  hashOf,
  isInt,
  mix,
  seg,
  shapeKey,
  wr,
  type Pt,
} from "./kit";

const KEY = "equidistant-centroid";
/** A(a, p), B(q, a + r), C(s, t), 두 점 P(px, py), Q(qx, qy) */
type Args = [
  p: number,
  q: number,
  r: number,
  s: number,
  t: number,
  px: number,
  py: number,
  qx: number,
  qy: number,
];

const parts = (...[p, q, r, s, t, px, py, qx, qy]: Args) => {
  const [K1, K2] = [q + s, p + r + t];
  const [dx, dy] = [qx - px, qy - py];
  const R = qx * qx + qy * qy - px * px - py * py;
  /** 2dx(a + K1)/c + 2dy(a + K2)/c = R 를 a 에 대해 푼다(c 는 무게중심의 분모, h 는 일차항의 계수 2) */
  const solve = (c: number, h = 2) =>
    (c * R - h * dx * K1 - h * dy * K2) / (h * (dx + dy));
  const a = solve(3);
  return { K1, K2, dx, dy, R, a, solve };
};
function slips(...x: Args): number[] {
  const [, , , , , px, , qx] = x;
  const { K1, K2, dx, dy, R, solve } = parts(...x);
  return [
    solve(1), // 3 으로 나누지 않음
    (3 * (px + qx)) / 2 - K1, // 중점의 x좌표에 맞춤
    dx === 0 ? NaN : (3 * R - 2 * dx * K1 - 2 * dy * K2) / (2 * dx), // B 의 y좌표의 a 를 빠뜨림: 2dx(a+K1) + 2dy·K2 = 3R
    solve(3, 1), // 일차항의 2 를 빠뜨림
  ];
}
const pts = (...x: Args): Pt[] => {
  const [p, q, r, s, t, px, py, qx, qy] = x;
  const { a } = parts(...x);
  return [
    [a, p],
    [q, a + r],
    [s, t],
    [px, py],
    [qx, qy],
  ];
};
function bad(...x: Args): string | false {
  const [p, q, r, s, t, px, py, qx, qy] = x;
  const { dx, dy, a } = parts(...x);
  if (dx + dy === 0) return "방정식의 a 의 계수가 0 이다";
  const V = pts(...x);
  const G = centroid(V[0], V[1], V[2]);
  const area =
    (V[1][0] - V[0][0]) * (V[2][1] - V[0][1]) -
    (V[1][1] - V[0][1]) * (V[2][0] - V[0][0]);
  return (
    (!Number.isInteger(a) && "a 가 정수가 아니다") ||
    ((a === 0 || Math.abs(a) > 9) && "a 가 0 이거나 크다") ||
    ([p, q, r, s, t, px, py, qx, qy].some((v) => v === 0) &&
      "주어진 수에 0 이 있다") ||
    ((dx === 0 || dy === 0) && "두 점 P, Q 의 한 좌표가 같다") ||
    (area === 0 && "세 꼭짓점이 한 직선 위에 있다") ||
    (G.some((v) => v === 0) && "무게중심이 좌표축 위에 있다") ||
    (close2(G, [(px + qx) / 2, (py + qy) / 2]) &&
      "무게중심이 선분 PQ 의 중점이다") ||
    (V.some((v) => Math.abs(v[0]) > 9 || Math.abs(v[1]) > 9) &&
      "좌표가 크다") ||
    (d2(G, [px, py]) > 200 && "거리가 크다") ||
    (slips(...x).some((v) => !Number.isFinite(v) || Math.abs(v - a) < 1e-9) &&
      "흔한 오류가 정답과 같다")
  );
}
const close2 = (u: Pt, v: Pt) =>
  Math.abs(u[0] - v[0]) < 1e-9 && Math.abs(u[1] - v[1]) < 1e-9;
const R7 = [-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7];
function candidates(): Args[] {
  const out: Args[] = [];
  // 세 꼭짓점과 두 점을 정해진 씨앗의 수열로 뽑는다(조합이 너무 많다).
  let seed = 20104;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return R7[Math.floor((seed / 2147483648) * R7.length)];
  };
  for (let i = 0; i < 400000 && out.length < 6000; i++) {
    const v = Array.from({ length: 9 }, next) as Args;
    if (!bad(...v)) out.push(v);
  }
  return out;
}
const branchOf = (...x: Args) => {
  const V = pts(...x);
  return centroid(V[0], V[1], V[2]).every(isInt)
    ? "무게중심의 좌표가 정수"
    : "분수인 좌표가 있다";
};
/** k·v 의 일차항 글(첫 항이면 + 를 빼고, 1 은 생략) */
const term = (k: number, v: string, first = false) =>
  `${k < 0 ? "-" : first ? "" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${v}`;
const plusC = (c: number) => (c === 0 ? "" : c > 0 ? `+${c}` : `${c}`);
/** (v − c)² 의 글 */
const sq = (v: string, c: number) => `(${v}${c > 0 ? `-${c}` : `+${-c}`})^2`;

export const equidistantCentroid = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "무게중심이 두 점에서 같은 거리에 있을 때",
  ability: "reasoning",
  plan: "무게중심의 두 좌표를 a 의 식으로 나타내고, 두 점까지의 거리의 제곱이 같다는 식을 전개해 일차방정식으로 a 를 구한다.",
  why: "문자가 무게중심의 두 좌표에 모두 들어간다는 것과, 같은 거리의 조건이 거리의 제곱을 같게 놓아 이차항이 지워지는 일차식이라는 것을 함께 읽어야 한다.",
  concepts: [1],
  pre: ["h2-01-01-c2"],
  signed: true,
  prompt: `세 점 $${P("A")}(a, @)$, $${P("B")}(@, a+@)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심 $${P("G")}$가 두 점 $${P("P")}(@, @)$, $${P("Q")}(@, @)$에서 같은 거리에 있을 때, 상수 $a$의 값을 구하시오.`,
  args: [],
  more: {
    domain:
      "주어진 수는 0 이 아닌 -7 ~ 7 의 정수, 두 점 P, Q 는 x좌표 · y좌표가 다르다",
    when: "a 는 0 이 아닌 절댓값 9 이하의 정수이다. 무게중심이 좌표축 위에 있지 않고 선분 PQ 의 중점이 아니다. 흔한 오류 넷이 정답과 다르다.",
    branch: "무게중심의 좌표가 정수 / 분수인 좌표가 있다",
    load: "꼭짓점의 좌표의 절댓값 9 이하, GP² 200 이하",
    each: () => mix(candidates(), KEY).slice(0, 3000),
    test: (...x) => bad(...x),
    twin: (...x) => shapeKey(pts(...x)),
    same: (...x) => [shapeKey(pts(...x))],
    count: 10,
    audit(...x) {
      const V = pts(...x);
      const G = centroid(V[0], V[1], V[2]);
      const [px, py, qx, qy] = x.slice(5);
      if (Math.abs(d2(G, [px, py]) - d2(G, [qx, qy])) > 1e-9)
        return "같은 거리가 아니다";
      return false;
    },
  },
  make(...x) {
    const [p, q, r, s, t, px, py, qx, qy] = x;
    const { K1, K2, dx, dy, R, a } = parts(...x);
    const V = pts(...x);
    const G = centroid(V[0], V[1], V[2]);
    const gx = `\\dfrac{a${plusC(K1)}}{3}`;
    const gy = `\\dfrac{a${plusC(K2)}}{3}`;
    const lhs = `${term(2 * dx, "x", true)}${term(2 * dy, "y")}`;
    const coef = 2 * (dx + dy);
    const rhs = 3 * R - 2 * dx * K1 - 2 * dy * K2;
    return {
      branch: branchOf(...x),
      slots: [p, q, r, s, t, px, py, qx, qy],
      answer: `$${a}$`,
      steps: [
        `무게중심 $${P("G")}$의 좌표는 $\\left(\\dfrac{a+${wr(q)}+${wr(s)}}{3}, \\dfrac{${p}+(a${plusC(r)})+${wr(t)}}{3}\\right)=\\left(${gx}, ${gy}\\right)$이다.`,
        `$${P("G")}(x, y)$라 하면 $${seg("GP")}=${seg("GQ")}$에서 $${seg("GP")}^2=${seg("GQ")}^2$이므로 $${sq("x", px)}+${sq("y", py)}=${sq("x", qx)}+${sq("y", qy)}$이다.`,
        `전개하면 $x^2$, $y^2$이 지워져 $${lhs}=${R}$이다.`,
        `$x=${gx}$, $y=${gy}$를 대입하고 양변에 $3$을 곱하면 $${2 * dx}(a${plusC(K1)})${2 * dy < 0 ? "" : "+"}${2 * dy}(a${plusC(K2)})=${3 * R}$, 곧 $${coef}a=${rhs}$이다.`,
        `따라서 $a=${a}$이다. 이때 무게중심은 $(${ft(G[0])}, ${ft(G[1])})$이다.`,
      ],
    };
  },
  check(slots) {
    const [p, q, r, s, t, px, py, qx, qy] = slots.map(int);
    // 다른 길: 무게중심은 선분 PQ 의 수직이등분선 위에 있다 — 중점 M 과 G 를 잇는 벡터가 PQ 와 수직이다.
    // G = ((a + q + s)/3, (a + p + r + t)/3), M = ((px+qx)/2, (py+qy)/2), (G − M)·(Q − P) = 0 을 6 배 해서 정수로 푼다.
    const [dx, dy] = [qx - px, qy - py];
    need(dx + dy !== 0, "a 가 정해지지 않습니다.");
    // 6(G − M) = (2(a + q + s) − 3(px + qx), 2(a + p + r + t) − 3(py + qy))
    const c0x = 2 * (q + s) - 3 * (px + qx);
    const c0y = 2 * (p + r + t) - 3 * (py + qy);
    // (2a + c0x)·dx + (2a + c0y)·dy = 0
    const a = -(c0x * dx + c0y * dy) / (2 * (dx + dy));
    need(Number.isInteger(a), "a 가 정수가 아닙니다.");
    // 사실: 전개한 일차식의 우변과, 대입해 정리한 식의 우변
    return res(
      `$${a}$`,
      [n(qx * qx + qy * qy - px * px - py * py, 1)],
      [n(-(c0x * dx + c0y * dy), 1)],
    );
  },
});
