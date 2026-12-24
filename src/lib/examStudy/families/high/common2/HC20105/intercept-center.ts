/**
 * 5-11 두 축과 만나는 두 점 · 원점이 만드는 도형의 중점 · 무게중심 · 내분점으로 정한 직선 (응용 · 단답형 · 그림 없음 —
 * 그리면 절편이 보인다). 설계 §2.
 *
 * 판단: 직선이 x축, y축과 만나는 점을 P(p, 0), Q(0, q) 로 놓고, 주어진 점(선분 PQ 의 중점 · 삼각형 OPQ 의 무게중심 · 선분
 * PQ 의 내분점)의 좌표로 두 절편을 거꾸로 구한 뒤(HC20103 · HC20104), 절편 꼴 x/p + y/q = 1 로 직선 위의 점을 구한다(5-10).
 * 막을 오해: 주어진 점의 좌표를 그대로 절편으로 삼는다 · 무게중심을 중점처럼 2 배 · 중점을 3 배 · 내분의 비를 거꾸로 —
 * 그 절편으로 구한 값이 정답과 같아지는 조건은 고르지 않는다(`test`).
 *
 * 갈래: 중점 / 무게중심 / 내분점. 묻는 것: 점 (c, k) 의 k · 점 (k, c) 의 k.
 * 같은 수: 두 절편과 구할 점의 배치(원점을 고정한 대칭 여덟 · 배수) — 5-10 의 열쇠 `D:` 를 함께 쓴다. 같은 직선은 한 번만.
 */
import { spec } from "../../spec";
import { answerOf, form, keyOf as interceptKey, over } from "./intercept-form";
import { P, close, ft, num, planeKey, sampled, seg, whole, wr } from "./kit";

const KEY = "intercept-center";
/** 갈래(0 중점 · 1 무게중심 · 2 내분점), 주어진 점 (u, v), 비 m:n(내분점만 — 선분 PQ 를 P 쪽부터), 묻는 것(0: (c, k) · 1: (k, c)), c */
type Args = [kind: number, u: number, v: number, m: number, n: number, ask: number, c: number];
const U = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const RATIOS: readonly (readonly [number, number])[] = [
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
];
const C6 = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];

/** 주어진 점 (u, v) 가 그 자리이도록 하는 두 절편. 내분점은 P(p,0)·Q(0,q) 를 m:n 으로 나눈 점 (np/(m+n), mq/(m+n)) */
function cuts(kind: number, u: number, v: number, m: number, n: number): [number, number] {
  if (kind === 0) return [2 * u, 2 * v];
  if (kind === 1) return [3 * u, 3 * v];
  return [((m + n) * u) / n, ((m + n) * v) / m];
}
/** 막을 오해의 두 절편: 그대로 · 2 배와 3 배를 바꿈 · 비를 거꾸로 */
function slipCuts(kind: number, u: number, v: number, m: number, n: number): [number, number][] {
  const same: [number, number] = [u, v];
  if (kind === 0) return [same, [3 * u, 3 * v]];
  if (kind === 1) return [same, [2 * u, 2 * v]];
  return [same, cuts(2, u, v, n, m), [2 * u, 2 * v]];
}
const kOf = (...[kind, u, v, m, n, ask, c]: Args) => {
  const [p, q] = cuts(kind, u, v, m, n);
  return answerOf(p, q, c, ask);
};
const lineKey = (...[kind, u, v, m, n]: Args) => {
  const [p, q] = cuts(kind, u, v, m, n);
  return `D11:${planeKey(
    [
      [p, 0],
      [0, q],
    ],
    { scale: true, orders: [[0, 1], [1, 0]] },
  )}`;
};
const pq = (k: number, letter: string) => (k === 1 ? letter : `${k}${letter}`);

export const interceptCenter = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "축과 만나는 두 점으로 만든 중점 · 무게중심 · 내분점으로 정한 직선",
  ability: "calculation",
  plan: "직선이 x축, y축과 만나는 점을 P(p, 0), Q(0, q)로 놓고 주어진 점의 좌표로 p, q를 구한 뒤, 직선 x/p+y/q=1에 주어진 좌표를 넣는다.",
  why: "중점 · 무게중심 · 내분점의 공식을 거꾸로 써서 두 절편을 구하는 판단에, 절편으로 직선을 세우는 판단이 더해진다.",
  concepts: [3],
  pre: [],
  bundle: "절편",
  prompt: [
    `직선 $l$이 $x$축, $y$축과 만나는 점을 각각 $${P("P")}$, $${P("Q")}$라 하자. 선분 $${seg("PQ")}$의 중점의 좌표가 $(@, @)$이고 직선 $l$이 점 $(@, k)$를 지날 때, 상수 $k$의 값을 구하시오.`,
    `직선 $l$이 $x$축, $y$축과 만나는 점을 각각 $${P("P")}$, $${P("Q")}$라 하자. 선분 $${seg("PQ")}$의 중점의 좌표가 $(@, @)$이고 직선 $l$이 점 $(k, @)$를 지날 때, 상수 $k$의 값을 구하시오.`,
    `직선 $l$이 $x$축, $y$축과 만나는 점을 각각 $${P("P")}$, $${P("Q")}$라 하자. 삼각형 $${P("OPQ")}$의 무게중심의 좌표가 $(@, @)$이고 직선 $l$이 점 $(@, k)$를 지날 때, 상수 $k$의 값을 구하시오. (단, $${P("O")}$는 원점이다.)`,
    `직선 $l$이 $x$축, $y$축과 만나는 점을 각각 $${P("P")}$, $${P("Q")}$라 하자. 삼각형 $${P("OPQ")}$의 무게중심의 좌표가 $(@, @)$이고 직선 $l$이 점 $(k, @)$를 지날 때, 상수 $k$의 값을 구하시오. (단, $${P("O")}$는 원점이다.)`,
    `직선 $l$이 $x$축, $y$축과 만나는 점을 각각 $${P("P")}$, $${P("Q")}$라 하자. 선분 $${seg("PQ")}$를 $@:@$로 내분하는 점의 좌표가 $(@, @)$이고 직선 $l$이 점 $(@, k)$를 지날 때, 상수 $k$의 값을 구하시오.`,
    `직선 $l$이 $x$축, $y$축과 만나는 점을 각각 $${P("P")}$, $${P("Q")}$라 하자. 선분 $${seg("PQ")}$를 $@:@$로 내분하는 점의 좌표가 $(@, @)$이고 직선 $l$이 점 $(k, @)$를 지날 때, 상수 $k$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "주어진 점의 두 좌표는 0 이 아닌 -6 ~ 6 의 정수, 비는 1:2 · 1:3 · 2:3 과 그 맞바꿈, c 는 0 이 아닌 -6 ~ 6 의 정수",
    when: "두 절편이 0 이 아닌 정수이다. k 가 0 이 아닌 정수이다. 주어진 점의 좌표를 그대로 절편으로 · 2 배와 3 배를 바꾸어 · 비를 거꾸로 하여 구한 값이 정답과 다르다.",
    branch: "중점 / 무게중심 / 내분점",
    load: "두 절편과 k 의 절댓값 12 이하",
    each: () =>
      sampled(KEY, 6000, (one): Args => {
        const kind = one([0, 1, 2]);
        const [m, n] = kind === 2 ? one(RATIOS) : [1, 1];
        return [kind, one(U), one(U), m, n, one([0, 1]), one(C6)];
      }),
    test: (...a) => {
      const [kind, u, v, m, n, ask, c] = a;
      const [p, q] = cuts(kind, u, v, m, n);
      if (!whole(p) || !whole(q) || Math.abs(p) > 12 || Math.abs(q) > 12) return "절편이 간단하지 않다";
      if (close(ask === 0 ? c - p : c - q, 0)) return "구할 점이 축 위";
      const k = kOf(...a);
      if (!whole(k) || close(k, 0) || Math.abs(k) > 12) return "k 가 간단하지 않다";
      for (const [s, t] of slipCuts(kind, u, v, m, n))
        if (!close(ask === 0 ? s : t, 0) && close(answerOf(s, t, c, ask), k)) return "오해한 절편으로도 같은 값";
      return false;
    },
    twin: (...a) => {
      const [kind, u, v, m, n, ask, c] = a;
      const [p, q] = cuts(kind, u, v, m, n);
      return interceptKey(p, q, c, ask);
    },
    same: (...a) => {
      const [kind, u, v, m, n, ask, c] = a;
      const [p, q] = cuts(kind, u, v, m, n);
      return [interceptKey(p, q, c, ask), lineKey(...a)];
    },
    count: 8,
    // 더해지는 판단(주어진 점에서 절편을 거꾸로 구함)을 빼면: 주어진 점의 좌표를 그대로 절편으로 삼는다.
    drop: (...a) => {
      const [, u, v, , , ask, c] = a;
      return `$${ft(answerOf(u, v, c, ask))}$`;
    },
    audit(...a) {
      const [kind, u, v, m, n, ask, c] = a;
      const [p, q] = cuts(kind, u, v, m, n);
      // 다른 길: 구한 절편으로 주어진 점을 다시 만든다(중점 · 무게중심 · 내분점의 공식을 앞으로).
      const back =
        kind === 0 ? [p / 2, q / 2] : kind === 1 ? [p / 3, q / 3] : [(n * p) / (m + n), (m * q) / (m + n)];
      if (!close(back[0]!, u) || !close(back[1]!, v)) return "구한 절편으로 주어진 점이 다시 안 나온다";
      // 직선 qx + py = pq 에 넣어 다시 k
      const k2 = ask === 0 ? (p * q - q * c) / p : (p * q - p * c) / q;
      if (!close(k2, kOf(...a))) return "다른 길로 구한 k 가 다르다";
      return false;
    },
  },
  make(...a) {
    const [kind, u, v, m, n, ask, c] = a;
    const [p, q] = cuts(kind, u, v, m, n);
    const k = kOf(...a);
    const find =
      kind === 0
        ? `선분 $${seg("PQ")}$의 중점의 좌표는 $\\left(\\dfrac{p}{2}, \\dfrac{q}{2}\\right)$이므로 $\\dfrac{p}{2}=${ft(u)}$, $\\dfrac{q}{2}=${ft(v)}$에서 $p=${ft(p)}$, $q=${ft(q)}$이다.`
        : kind === 1
          ? `세 꼭짓점이 $${P("O")}(0, 0)$, $${P("P")}(p, 0)$, $${P("Q")}(0, q)$이므로 삼각형 $${P("OPQ")}$의 무게중심의 좌표는 $\\left(\\dfrac{p}{3}, \\dfrac{q}{3}\\right)$이다. $\\dfrac{p}{3}=${ft(u)}$, $\\dfrac{q}{3}=${ft(v)}$에서 $p=${ft(p)}$, $q=${ft(q)}$이다.`
          : `선분 $${seg("PQ")}$를 $${m}:${n}$으로 내분하는 점의 $x$좌표는 $\\dfrac{${pq(n, "p")}}{${m + n}}$, $y$좌표는 $\\dfrac{${pq(m, "q")}}{${m + n}}$이다. $\\dfrac{${pq(n, "p")}}{${m + n}}=${ft(u)}$, $\\dfrac{${pq(m, "q")}}{${m + n}}=${ft(v)}$에서 $p=${ft(p)}$, $q=${ft(q)}$이다.`;
    const put =
      ask === 0
        ? `$x=${ft(c)}$, $y=k$를 넣으면 $${over("k", q)}=1-${wr(c / p)}=${ft(1 - c / p)}$이므로 $k=${ft(k)}$이다.`
        : `$x=k$, $y=${ft(c)}$를 넣으면 $${over("k", p)}=1-${wr(c / q)}=${ft(1 - c / q)}$이므로 $k=${ft(k)}$이다.`;
    return {
      branch: ["중점", "무게중심", "내분점"][kind]!,
      form: kind * 2 + ask,
      slots: kind === 2 ? [m, n, u, v, c] : [u, v, c],
      answer: `$${ft(k)}$`,
      steps: [
        `직선 $l$의 $x$절편을 $p$, $y$절편을 $q$라 하면 $${P("P")}(p, 0)$, $${P("Q")}(0, q)$이다.`,
        find,
        `직선 $l$은 $x$절편이 $${ft(p)}$이고 $y$절편이 $${ft(q)}$이므로 $${form(p, q)}$이다.`,
        put,
      ],
    };
  },
  check(slots, f) {
    const kind = Math.floor(f / 2);
    const ask = f % 2;
    const s = slots.map(num);
    const [m, n, u, v, c] = kind === 2 ? s : [1, 1, ...s];
    // 다른 길: 직선을 y=ax+b 로 놓으면 두 절편은 (-b/a, 0) · (0, b). 주어진 점을 거꾸로 풀어 a, b 를 정한다.
    const t = kind === 0 ? [2, 2] : kind === 1 ? [3, 3] : [(m! + n!) / n!, (m! + n!) / m!];
    const b = v! * t[1]!;
    const a = -b / (u! * t[0]!);
    const k = ask === 0 ? a * c! + b : (c! - b) / a;
    return { answer: `$${ft(k)}$`, facts: [] };
  },
});
