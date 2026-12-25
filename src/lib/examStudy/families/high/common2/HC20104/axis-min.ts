/**
 * 4-21★ 좌표축 위의 점까지의 거리의 제곱의 합의 최솟값 (심화하 · 객관식 · 그림 없음). 설계 §4(원 #26 — 공통수학1 HC10212
 * 이차함수의 최대 · 최소).
 *
 * 묶음 «PA²+PB²+PC²»: 점 P 가 x축(또는 y축) 위에만 있다. 두 가지를 함께 읽어야 한다 — ① P(t, 0) 이면 합은 t 에 대한
 * 이차식과 «움직이지 않는» y좌표의 제곱의 합으로 나뉜다 ② t 에 대한 식은 x좌표의 평균에서 최소이고, y 쪽은 줄일 수 없다.
 * 그래서 최솟값은 무게중심에서의 값보다 3·(무게중심의 y좌표)² 만큼 크다. `drop` 은 축을 잊고 무게중심에서 최소라고 본 값이다.
 * 갈래: x축 위의 점 / y축 위의 점.
 *
 * 보기: 오답 넷 — 정답보다 작은 쪽(무게중심에서의 값 · 3 을 곱하지 않고 더함 · 움직이지 않는 합을 더하지 않음)과 큰 쪽(다른
 * 축 위에서 최소 · 세 좌표의 합을 3 으로 나누지 않은 점 · 무게중심의 다른 좌표에 놓음 · 원점에서의 값)에서 작은 쪽을 0 ~ 3 개
 * 고른다. 보기는 작은 수부터 놓이므로 정답 번호가 ① ~ ④ 로 고르게 퍼진다(재검토 HC20104a-17 — 앞 판은 ② · ③ 뿐이었다).
 * 난도: 문자 하나인 이차식의 최소 한 번이라 심화하(재검토 HC20104a-17).
 *
 * 같은 수: 축을 첫째 좌표축으로 옮긴 세 점의 모양(축을 따라 평행이동 · 두 방향 뒤집기 · x↔y 는 갈래끼리 같다).
 */
import { int, n, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  P,
  byLane,
  centroid,
  denOf,
  ft,
  hashOf,
  seg,
  triangles,
  type Pt,
} from "./kit";

const KEY = "axis-min";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  form: number,
];
const AXIS_NAME = ["$x$축", "$y$축"] as const;
const BRANCH = ["x축 위의 점", "y축 위의 점"] as const;

/** 축 방향의 좌표 u 와 축에서의 거리 쪽 좌표 v 로 바꾼다 */
const uv = (p: Pt, form: number): Pt => (form === 0 ? p : [p[1], p[0]]);
const parts = (...a: Args) => {
  const form = a[6];
  const V: Pt[] = [
    [a[0], a[1]],
    [a[2], a[3]],
    [a[4], a[5]],
  ];
  const W = V.map((p) => uv(p, form));
  const G = centroid(V[0], V[1], V[2]);
  const [gu, gv] = uv(G, form);
  /** 축 위의 점 (t) 에서의 값 */
  const at = (t: number) =>
    W.reduce((s, [u, v]) => s + (u - t) ** 2 + v * v, 0);
  const free = W.reduce((s, [u, v]) => s + (u - gu) ** 2 + (v - gv) ** 2, 0);
  return { V, W, G, gu, gv, at, ans: at(gu), free };
};
type Slip = { v: number; why: string };
function pools(...a: Args): { small: Slip[]; large: Slip[] } {
  const form = a[6];
  const { W, gu, gv, at, ans, free } = parts(...a);
  const axis = AXIS_NAME[form];
  const other = AXIS_NAME[1 - form];
  const ul = form === 0 ? "x" : "y";
  const vl = form === 0 ? "y" : "x";
  // 다른 축 위에서 최소: 그 축 위의 점 (s) 에서 s = gv
  const otherMin = W.reduce((s, [u, v]) => s + u * u + (v - gv) ** 2, 0);
  const su = W.reduce((s, [u]) => s + u, 0);
  const Qv = W.reduce((s, [, v]) => s + v * v, 0);
  return {
    small: [
      {
        v: free,
        why: `점 $${P("P")}$가 ${axis} 위에 있다는 조건을 쓰지 않고 무게중심에서 최소라고 보아 그 점에서의 값 $${ft(free)}$을 답했다.`,
      },
      {
        v: free + gv * gv,
        why: `무게중심에서의 값 $${ft(free)}$에 무게중심의 $${vl}$좌표의 제곱 $${ft(gv * gv)}$을 $3$배 하지 않고 더해 $${ft(free + gv * gv)}$을 답했다.`,
      },
      {
        v: ans - Qv,
        why: `$${ul}$좌표 쪽 식의 최솟값 $${ft(ans - Qv)}$만 답하고, $t$에 따라 변하지 않는 $${vl}$좌표의 제곱의 합 $${Qv}$을 더하지 않았다.`,
      },
    ].filter((s) => s.v > 0),
    large: [
      {
        v: otherMin,
        why: `점 $${P("P")}$를 ${other} 위의 점으로 보아 그 위에서의 최솟값 $${ft(otherMin)}$을 답했다.`,
      },
      {
        v: at(su),
        why: `세 점의 $${ul}$좌표의 합 $${su}$을 $3$으로 나누지 않아 ${axis} 위의 점의 $${ul}$좌표를 $${su}$로 놓고 그 점에서의 값 $${ft(at(su))}$을 답했다.`,
      },
      {
        v: at(gv),
        why: `${axis} 위의 점의 $${ul}$좌표를 무게중심의 $${vl}$좌표 $${ft(gv)}$로 놓아 그 점에서의 값 $${ft(at(gv))}$을 답했다.`,
      },
      {
        v: at(0),
        why: `완전제곱식으로 고치지 않고 $t=0$을 넣어 원점에서의 값 $${ft(at(0))}$을 최솟값으로 놓았다.`,
      },
    ].filter((s) => Math.abs(s.v - ans) > 1e-9),
  };
}
function chosen(...a: Args): Slip[] {
  const { small, large } = pools(...a);
  const s = hashOf([a.slice(0, 6), "small"], 4);
  return [...small.slice(0, s), ...large.slice(0, 4 - s)];
}
function bad(...a: Args): string | false {
  const { G, gu, gv, ans } = parts(...a);
  const list = chosen(...a);
  const vals = list.map((s) => s.v);
  const near = (x: number, y: number) => Math.abs(x - y) < 1e-9;
  return (
    (list.length < 4 && "오답이 넷이 안 된다") ||
    (G.some((t) => t === 0 || denOf(t) > 3) &&
      "무게중심이 좌표축 위에 있거나 분모가 크다") ||
    (near(gu, gv) && "무게중심의 두 좌표가 같다") ||
    (vals.some((v) => near(v, ans)) && "오답이 정답과 같다") ||
    (new Set(vals.map((v) => v.toFixed(6))).size < 4 && "오답이 서로 같다") ||
    (vals.some((v) => denOf(v) > 3) && "오답의 분모가 크다") ||
    ([ans, ...vals].some((v) => v > 400) && "값이 크다") ||
    (vals.some((v) => near(v, 2 * ans) || near(2 * v, ans)) &&
      "오답이 정답의 두 배이거나 반이다")
  );
}
/** 축을 첫째 좌표축으로 옮긴 세 점의 모양 */
function keyOf(...a: Args): string {
  const { W } = parts(...a);
  let best: string | null = null;
  for (const su of [1, -1])
    for (const sv of [1, -1]) {
      const q = W.map(([u, v]) => [su * u, sv * v] as const);
      const lo = Math.min(...q.map(([u]) => u));
      const k = q
        .map(([u, v]) => `${u - lo},${v}`)
        .sort()
        .join(";");
      if (best === null || k < best) best = k;
    }
  return `axis:${best}`;
}

export const axisMin = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화하",
  title: "좌표축 위의 점까지의 거리의 제곱의 합의 최솟값",
  ability: "reasoning",
  plan: "점 P 를 축 위의 점 (t, 0) 으로 놓아 합을 t 에 대한 이차식과 상수로 나누고, 이차식을 완전제곱식으로 고쳐 최솟값을 구한다.",
  why: "점이 축 위에만 있다는 조건 때문에 한 좌표만 움직인다는 것과, 움직이는 좌표의 이차식이 세 좌표의 평균에서 최소라는 것을 함께 읽어야 한다. 무게중심에서의 값을 그대로 답하면 틀린다.",
  concepts: [1],
  pre: ["h2-01-01-c2", "h1-02-12-c1"],
  bundle: "PA²+PB²+PC²",
  prompt: [
    `세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$과 $x$축 위의 점 $${P("P")}$에 대하여 $${seg("PA")}^2+${seg("PB")}^2+${seg("PC")}^2$의 최솟값은?`,
    `세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$과 $y$축 위의 점 $${P("P")}$에 대하여 $${seg("PA")}^2+${seg("PB")}^2+${seg("PC")}^2$의 최솟값은?`,
  ],
  args: [],
  more: {
    domain:
      "세 꼭짓점의 좌표는 절댓값 1 ~ 6 의 정수(점끼리 x좌표 · y좌표가 2 이상 다르다), 세 각은 25° 이상",
    when: "무게중심이 좌표축 위에 있지 않고 분모가 3 이하이며 두 좌표가 다르다. 오답 넷이 서로 다르고 정답과 다르며 두 배 · 반이 아니다. 값은 400 이하.",
    branch: BRANCH.join(" / "),
    load: "값 400 이하",
    each: () =>
      byLane(
        triangles(6, 1).flatMap(([p, q, r]): Args[] => [
          [p[0], p[1], q[0], q[1], r[0], r[1], hashOf([p, q, r, "axis"], 2)],
        ]),
        (a) => !bad(...a) && BRANCH[a[6]],
        KEY,
        1500,
      ),
    test: (...a) => bad(...a),
    twin: (...a) => keyOf(...a),
    same: (...a) => [keyOf(...a)],
    count: 10,
    // 축을 잊고 무게중심에서 최소라고 본 값
    drop: (...a) => `$${ft(parts(...a).free)}$`,
    audit(...a) {
      const { gu, at, ans } = parts(...a);
      for (const d of [0.5, -0.5, 0.2])
        if (at(gu + d) <= at(gu)) return "축 위에서 최소가 아니다";
      if (Math.abs(at(gu) - ans) > 1e-9) return "최솟값이 다르다";
      return false;
    },
  },
  make(...a) {
    const form = a[6];
    const { W, gu, ans } = parts(...a);
    const [Su, Qu, Qv] = [
      W.reduce((s, [u]) => s + u, 0),
      W.reduce((s, [u]) => s + u * u, 0),
      W.reduce((s, [, v]) => s + v * v, 0),
    ];
    const mu = Qu - (Su * Su) / 3;
    const pt = form === 0 ? "(t, 0)" : "(0, t)";
    const sq = (c: number) => `(t${c > 0 ? `-${c}` : `+${-c}`})^2`;
    const lin = `3t^2${2 * Su > 0 ? `-${2 * Su}t` : `+${-2 * Su}t`}+${Qu}`;
    const wrong: Wrong[] = chosen(...a).map((s) => [`$${ft(s.v)}$`, s.why]);
    return {
      branch: BRANCH[form],
      form,
      slots: a.slice(0, 6),
      answer: `$${ft(ans)}$`,
      steps: [
        `$${P("P")}${pt}$이라 하면 $${seg("PA")}^2+${seg("PB")}^2+${seg("PC")}^2=\\{${W.map(([u]) => sq(u)).join("+")}\\}+(${W.map(([, v]) => `${v < 0 ? `(${v})` : v}^2`).join("+")})$이다.`,
        `뒤의 합 $${Qv}$은 $t$에 따라 변하지 않고, 앞의 식은 $${lin}=3\\left(t${gu > 0 ? `-${ft(gu)}` : `+${ft(-gu)}`}\\right)^2+${ft(mu)}$이다.`,
        `따라서 $t=${ft(gu)}$일 때 최소이고, 최솟값은 $${ft(mu)}+${Qv}=${ft(ans)}$이다.`,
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
    // 다른 길: 무게중심에서의 값 GA² + GB² + GC² 에 3·(축까지의 거리)² 를 더한다(9 배 해서 정수로).
    const S: Pt = [V[0][0] + V[1][0] + V[2][0], V[0][1] + V[1][1] + V[2][1]];
    const nine = V.reduce(
      (s, p) => s + (3 * p[0] - S[0]) ** 2 + (3 * p[1] - S[1]) ** 2,
      0,
    );
    const off = form === 0 ? S[1] : S[0];
    const value = (nine + 3 * off * off) / 9;
    const along = form === 0 ? S[0] : S[1];
    return res(`$${ft(value)}$`, [n(along, 3)]);
  },
});
