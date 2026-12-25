/**
 * 4-16★ 세 점까지의 거리의 제곱의 합의 최솟값 (심화하 · 객관식 · 그림 없음). 설계 §4(원 #18 — 공통수학1 HC10213 이차함수의
 * 최대 · 최소).
 *
 * 묶음 «PA²+PB²+PC²»: 두 가지를 읽어야 한다 — ① 합이 x 에 대한 식과 y 에 대한 식으로 나뉜다 ② 각각은 이차함수라 완전제곱식으로
 * 고치면 세 좌표의 평균, 곧 무게중심에서 최소가 된다. 최솟값은 GA² + GB² + GC² 이다. 20102 는 두 점(최소는 중점)이고 이 차시는
 * 세 점이다. `drop` 은 두 점일 때처럼 한 변의 중점에서 최소라고 본 값이다.
 * 갈래(묻는 것): 최솟값 m / 최소가 되는 점 P(a, b) 와 m 의 합 a + b + m.
 * 무게중심의 좌표는 정수로 둔다(분수이면 오답 둘의 분모가 9 가 된다).
 *
 * 보기: 오답 넷 — 정답보다 작은 쪽(한 꼭짓점까지의 거리의 제곱을 빠뜨림 · x 쪽이나 y 쪽만 구함)과 큰 쪽(한 변의 중점에서 최소라고
 * 봄 · 상수항에서 3 을 곱하지 않음 · 무게중심을 세 좌표의 합으로 봄)에서 문항마다 수를 달리해 고른다. 정답 번호가 한 자리에 몰리지
 * 않는다. 정답과 정해진 관계(두 배 · 반 · 부호만 다름)인 보기는 없다.
 *
 * 같은 수: 세 꼭짓점의 삼각형(`triKey` — 최솟값은 평행이동 · 대칭에 그대로이다).
 */
import { int, n, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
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
  type Pt,
} from "./kit";

const KEY = "sum-squares-min";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  form: number,
];
const NAMES = ["A", "B", "C"] as const;
const BRANCH = ["최솟값", "점의 좌표와 최솟값의 합"] as const;

const parts = (...a: Args) => {
  const V: Pt[] = [
    [a[0], a[1]],
    [a[2], a[3]],
    [a[4], a[5]],
  ];
  const G = centroid(V[0], V[1], V[2]);
  const each = V.map((p) => d2(p, G));
  const min = each[0] + each[1] + each[2];
  return { V, G, each, min, ask: a[6] === 0 ? min : G[0] + G[1] + min };
};
/** v: 잘못 구한 최솟값, at: 그 풀이가 최소라고 본 점 */
type Slip = { v: number; at: Pt; why: string };
/** 정답보다 작은 오답 셋 · 큰 오답 셋 */
function pools(...a: Args): { small: Slip[]; large: Slip[] } {
  const { V, G, each, min } = parts(...a);
  // 두 점일 때처럼 한 변의 중점에서 최소라고 봄
  const j = hashOf([a.slice(0, 6), "mid"], 3);
  const [u, w] = [(j + 1) % 3, (j + 2) % 3];
  const M = mid(V[u], V[w]);
  const atM = V.reduce((s, p) => s + d2(p, M), 0);
  const midSlip: Slip = {
    v: atM,
    at: M,
    why: `두 점까지의 거리의 제곱의 합이 중점에서 최소인 것처럼, 변 $${seg(NAMES[u] + NAMES[w])}$의 중점 $(${ft(M[0])}, ${ft(M[1])})$에서 최소라고 보아 그 점에서의 값 $${ft(atM)}$을 최솟값으로 놓았다.`,
  };
  // 한 꼭짓점까지의 거리의 제곱을 빠뜨림
  const k = hashOf([a.slice(0, 6), "omit"], 3);
  const omit: Slip = {
    v: min - each[k],
    at: G,
    why: `최솟값 $${P("GA")}^2+${P("GB")}^2+${P("GC")}^2$에서 $${P("G" + NAMES[k])}^2=${ft(each[k])}$을 빠뜨려 $${ft(min - each[k])}$로 놓았다.`,
  };
  // x 쪽(또는 y 쪽)만
  const t = hashOf([a.slice(0, 6), "part"], 2) as 0 | 1;
  const part = (c: 0 | 1): Slip => {
    const v = V.reduce((s, p) => s + (p[c] - G[c]) ** 2, 0);
    return {
      v,
      at: G,
      why: `$${c === 0 ? "x" : "y"}$에 대한 식의 최솟값 $${ft(v)}$만 구하고, ${c === 0 ? "$y$" : "$x$"}에 대한 식의 최솟값을 더하지 않았다.`,
    };
  };
  // 완전제곱식으로 고칠 때 상수항에서 3 을 곱하지 않음: Σ(x² + y²) − (gx² + gy²)
  const sq = V.reduce((s, p) => s + p[0] ** 2 + p[1] ** 2, 0);
  const no3 = sq - (G[0] ** 2 + G[1] ** 2);
  const no3Slip: Slip = {
    v: no3,
    at: G,
    why: `완전제곱식으로 고칠 때 상수항에서 무게중심의 좌표의 제곱에 $3$을 곱하지 않고 빼서 최솟값을 $${sq}-${ft(G[0] ** 2 + G[1] ** 2)}=${ft(no3)}$으로 놓았다.`,
  };
  // 무게중심을 세 좌표의 합으로 봄
  const S: Pt = [V[0][0] + V[1][0] + V[2][0], V[0][1] + V[1][1] + V[2][1]];
  const atS = V.reduce((s, p) => s + d2(p, S), 0);
  const sumSlip: Slip = {
    v: atS,
    at: S,
    why: `무게중심의 좌표를 $3$으로 나누지 않은 $(${S[0]}, ${S[1]})$로 보아 그 점에서의 값 $${atS}$을 최솟값으로 놓았다.`,
  };
  return {
    small: [omit, part(t), part((1 - t) as 0 | 1)],
    large: [midSlip, no3Slip, sumSlip],
  };
}
/** 보기에 적는 값과 오답 설명 — 갈래 2 는 그 풀이가 본 점의 좌표를 더한다 */
const shown = (s: Slip, form: number): { v: number; why: string } =>
  form === 0
    ? s
    : {
        v: s.at[0] + s.at[1] + s.v,
        why: `${s.why} 그래서 $a+b+m=${ft(s.at[0])}+${s.at[1] < 0 ? `\\left(${ft(s.at[1])}\\right)` : ft(s.at[1])}+${ft(s.v)}=${ft(s.at[0] + s.at[1] + s.v)}$을 답했다.`,
      };
function chosen(...a: Args) {
  const { small, large } = pools(...a);
  // 정답보다 작은 오답과 큰 오답의 수를 문항마다 달리한다.
  const s = 1 + hashOf([a.slice(0, 6), "small"], 3);
  return [...small.slice(0, s), ...large.slice(0, 4 - s)].map((x) =>
    shown(x, a[6]),
  );
}
function bad(...a: Args): string | false {
  const { G, ask } = parts(...a);
  const vals = chosen(...a).map((s) => s.v);
  const near = (x: number, y: number) => Math.abs(x - y) < 1e-9;
  return (
    (!G.every(isInt) && "무게중심의 좌표가 정수가 아니다") ||
    (G.some((t) => t === 0) && "무게중심이 좌표축 위에 있다") ||
    (a[6] === 1 &&
      G[0] + G[1] === 0 &&
      "a + b 가 0 이라 점의 좌표를 묻는 뜻이 없다") ||
    (vals.some((v) => near(v, ask)) && "오답이 정답과 같다") ||
    (new Set(vals.map((v) => v.toFixed(6))).size < 4 && "오답이 서로 같다") ||
    (vals.some((v) => denOf(v) > 4) && "오답의 분모가 크다") ||
    ([ask, ...vals].some((v) => Math.abs(v) > 300) && "값이 크다") ||
    (vals.some((v) => near(v, -ask) || near(v, 2 * ask) || near(2 * v, ask)) &&
      "오답이 정답과 부호만 다르거나 두 배 · 반이다")
  );
}

export const sumSquaresMin = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화하",
  title: "세 점까지의 거리의 제곱의 합의 최솟값",
  ability: "reasoning",
  plan: "PA²+PB²+PC² 을 x 에 대한 이차식과 y 에 대한 이차식의 합으로 나누고, 각각을 완전제곱식으로 고쳐 무게중심에서 최소임을 보인 뒤 최솟값을 구한다.",
  why: "합이 두 좌표의 식으로 나뉜다는 것과 각 이차식이 세 좌표의 평균에서 최소라는 것을 함께 읽어야 한다. 두 점일 때의 중점을 세 점에 그대로 옮기면 틀린다.",
  concepts: [1],
  pre: ["h2-01-01-c2", "h1-02-12-c1"],
  bundle: "PA²+PB²+PC²",
  prompt: [
    `좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$과 임의의 점 $${P("P")}$에 대하여 $${seg("PA")}^2+${seg("PB")}^2+${seg("PC")}^2$의 최솟값은?`,
    `좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$과 점 $${P("P")}$에 대하여 $${seg("PA")}^2+${seg("PB")}^2+${seg("PC")}^2$의 값이 최소가 되는 점 $${P("P")}$의 좌표를 $(a, b)$, 그때의 최솟값을 $m$이라 할 때, $a+b+m$의 값은?`,
  ],
  args: [],
  more: {
    domain:
      "세 꼭짓점의 좌표는 절댓값 1 ~ 6 의 정수(점끼리 x좌표 · y좌표가 2 이상 다르다), 세 각은 25° 이상",
    when: "무게중심의 좌표가 0 이 아닌 정수이다. 오답 넷이 서로 다르고, 정답과 다르며, 부호만 다르거나 두 배 · 반이 아니다. 값의 절댓값은 300 이하.",
    branch: BRANCH.join(" / "),
    load: "값의 절댓값 300 이하",
    // 재검토 HC20104a-14: 앞 판 열 문항 가운데 A(6, -5), B(-6, -3), C(-3, 5)(147 과 같은 셈 — 맞바꿈 · 평행이동)와
    // A(4, -6), B(6, 6), C(-4, 3)(147 과 좌표 묶음이 같다)를 뺐다. «거리의 제곱의 합» 묶음이 40 에 닿아 있어 바꾸지 않고 뺀다.
    // 나머지 여덟은 앞 판(-6 ~ 6 의 삼각형을 갈래마다 섞어 고른 것) 그대로이고 고른 차례도 같다.
    each: () =>
      (
        [
          [6, 5, -4, -2, 4, -6],
          [6, -6, -3, 3, -6, -3],
          [6, -6, -3, -2, 3, 5],
          [3, -5, 5, 6, -2, 2],
          [-3, 4, -5, -4, 5, 6],
          [4, 3, 6, -6, -4, 6],
          [6, -6, -2, -2, 2, 5],
          [3, 5, -6, 3, 6, -2],
        ] as const
      ).map(([ax, ay, bx, by, cx, cy]): Args => [
        ax,
        ay,
        bx,
        by,
        cx,
        cy,
        hashOf([[ax, ay], [bx, by], [cx, cy], "form"], 2),
      ]),
    test: (...a) => bad(...a),
    twin: (...a) => triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]]),
    same: (...a) => [triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])],
    count: 10,
    // 두 점일 때처럼 한 변의 중점에서 최소라고 보면 다른 값이 나온다.
    drop: (...a) => `$${ft(shown(pools(...a).large[0], a[6]).v)}$`,
    audit(...a) {
      const { V, G, min } = parts(...a);
      // 무게중심 둘레의 점에서 값이 더 크다(최소인지)
      const f = (p: Pt) => V.reduce((s, q) => s + d2(p, q), 0);
      for (const [dx, dy] of [
        [0.5, 0],
        [-0.5, 0],
        [0, 0.5],
        [0, -0.5],
        [0.3, 0.3],
      ])
        if (f([G[0] + dx, G[1] + dy]) <= f(G))
          return "무게중심에서 최소가 아니다";
      if (Math.abs(f(G) - min) > 1e-9) return "최솟값이 다르다";
      return false;
    },
  },
  make(...a) {
    const form = a[6];
    const { V, G, min, ask } = parts(...a);
    const [Sx, Sy] = [
      V.reduce((s, p) => s + p[0], 0),
      V.reduce((s, p) => s + p[1], 0),
    ];
    const [Qx, Qy] = [
      V.reduce((s, p) => s + p[0] ** 2, 0),
      V.reduce((s, p) => s + p[1] ** 2, 0),
    ];
    const [mx, my] = [Qx - (Sx * Sx) / 3, Qy - (Sy * Sy) / 3];
    const wrong: Wrong[] = chosen(...a).map((s) => [`$${ft(s.v)}$`, s.why]);
    const sqText = (v: string, c: number) =>
      `(${v}${c > 0 ? `-${c}` : `+${-c}`})^2`;
    const quadText = (v: string, S: number, Q: number) =>
      `3${v}^2${2 * S > 0 ? `-${2 * S}${v}` : `+${-2 * S}${v}`}+${Q}`;
    const done = (v: string, g: number, m: number) =>
      `3(${v}${g > 0 ? `-${g}` : `+${-g}`})^2+${ft(m)}`;
    return {
      branch: BRANCH[form],
      form,
      slots: a.slice(0, 6),
      answer: `$${ft(ask)}$`,
      steps: [
        `$${P("P")}(x, y)$라 하면 $${seg("PA")}^2+${seg("PB")}^2+${seg("PC")}^2=\\{${V.map((p) => sqText("x", p[0])).join("+")}\\}+\\{${V.map((p) => sqText("y", p[1])).join("+")}\\}$이다.`,
        `$x$에 대한 식은 $${quadText("x", Sx, Qx)}=${done("x", G[0], mx)}$, $y$에 대한 식은 $${quadText("y", Sy, Qy)}=${done("y", G[1], my)}$이다.`,
        `두 식은 각각 $x=${G[0]}$, $y=${G[1]}$일 때 최소이므로 점 $${P("P")}$가 무게중심 $(${G[0]}, ${G[1]})$일 때 최소이고, 최솟값은 $${ft(mx)}+${ft(my)}=${ft(min)}$이다.`,
        form === 0
          ? `따라서 구하는 최솟값은 $${ft(min)}$이다.`
          : `따라서 $a=${G[0]}$, $b=${G[1]}$, $m=${ft(min)}$이므로 $a+b+m=${ft(ask)}$이다.`,
      ],
      wrong,
    };
  },
  check(slots, form) {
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
    // 다른 길: 최솟값 = GA² + GB² + GC² (G 는 무게중심) — 거리를 하나씩 재어 더한다(9 배 해서 정수로).
    const [Sx, Sy] = [V[0][0] + V[1][0] + V[2][0], V[0][1] + V[1][1] + V[2][1]];
    const nine = V.reduce(
      (s, p) => s + (3 * p[0] - Sx) ** 2 + (3 * p[1] - Sy) ** 2,
      0,
    );
    const value = form === 0 ? nine / 9 : (3 * Sx + 3 * Sy + nine) / 9;
    return res(`$${ft(value)}$`, [n(Sx, 3), n(Sy, 3), n(nine, 9)]);
  },
});
