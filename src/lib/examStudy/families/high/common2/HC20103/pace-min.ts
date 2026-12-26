/**
 * 3-17 같은 비로 움직이는 두 내분점 사이 거리의 제곱의 최솟값 (심화중 · 객관식 · 그림 ✕). 설계 §7.3(원 #34) · ★ HC10212.
 *
 * 묶음 T «내분점과 거리의 최소». 두 점 P, Q 가 각각 A, C 를 동시에 떠나 선분 AB, CD 위를 일정한 빠르기로 움직여 동시에
 * B, D 에 닿는다 — 같은 때에 P, Q 는 두 선분을 같은 비 t:(1-t) 로 내분한다. 더해지는 판단: 두 내분점의 좌표의 차가 t 의
 * 일차식이라 PQ² 이 t 의 이차식 하나가 된다. `drop` 은 Q 를 C 에 둔 채 P 만 움직인 최솟값이다.
 * 꼭짓점은 다섯 문항에서 범위 안, 셋(ENDS)에서 범위 밖이다(재검토 HC20103i-3). 갈래: 가장 가까운 때가 절반 전 / 절반 뒤 / 처음이나 끝.
 * 그림은 두지 않는다(3-15 와 같은 까닭).
 * 보기가 정수여야 정답의 자리를 고를 수 있어(more.ts `aim`) 정답과 오답을 모두 정수로 둔다.
 *
 * 같은 수: 네 점을 함께 평행이동 · 대칭 여덟 · 시간을 거꾸로(A↔B, C↔D) · P 와 Q 의 맞바꿈(A↔C, B↔D) · 배수를 지운 꼴.
 */
import { eq, int, n, need, res } from "../../check";
import { aim, seat } from "../../more";
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
import { P, ft, gcd, seg } from "./kit";

const KEY = "pace-min";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
];
const ptsOf = (a: readonly number[]): [Pt, Pt, Pt, Pt] => [
  [a[0], a[1]],
  [a[2], a[3]],
  [a[4], a[5]],
  [a[6], a[7]],
];
const sq = (p: Pt, q: Pt) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
/** 0≤t≤1 에서 |w + t v|² 의 최솟값(꼭짓점을 잘라 넣는다) */
function minLine(w: Pt, v: Pt) {
  const vv = v[0] * v[0] + v[1] * v[1];
  const t = vv
    ? Math.min(1, Math.max(0, -(w[0] * v[0] + w[1] * v[1]) / vv))
    : 0;
  return (w[0] + t * v[0]) ** 2 + (w[1] + t * v[1]) ** 2;
}
/** 다른 길: 선분 UV 위에서 Q 까지 거리의 제곱의 최솟값(수선의 발이 선분 밖이면 가까운 끝점, 넓이로 잰다) */
function minTo(U: Pt, V: Pt, Q: Pt) {
  const [ex, ey] = [V[0] - U[0], V[1] - U[1]];
  const dd = ex * ex + ey * ey;
  const t = ((Q[0] - U[0]) * ex + (Q[1] - U[1]) * ey) / dd;
  if (t <= 0) return sq(U, Q);
  if (t >= 1) return sq(V, Q);
  const cross = (Q[0] - U[0]) * ey - (Q[1] - U[1]) * ex;
  return (cross * cross) / dd;
}
/** 0≤t≤1 에서 (c + t k)² 의 최솟값 */
const minOne = (c: number, k: number) => {
  const r = k ? -c / k : -1;
  return r >= 0 && r <= 1 ? 0 : Math.min(c * c, (c + k) ** 2);
};

function parts(...a: Args) {
  const [A, B, C, D] = ptsOf(a);
  const w: Pt = [C[0] - A[0], C[1] - A[1]];
  const v: Pt = [D[0] - C[0] - (B[0] - A[0]), D[1] - C[1] - (B[1] - A[1])];
  const vv = v[0] * v[0] + v[1] * v[1];
  const wv = w[0] * v[0] + w[1] * v[1];
  const ww = w[0] * w[0] + w[1] * w[1];
  const cross = w[0] * v[1] - w[1] * v[0];
  const t0 = -wv / vv;
  /** 범위를 보지 않은 꼭짓점의 값 */
  const vertex = (cross * cross) / vv;
  /** 꼭짓점이 범위 밖이면 가까운 끝(t=0 · t=1)에서 가장 작다 */
  const end = t0 <= 0 ? 0 : t0 >= 1 ? 1 : undefined;
  const answer =
    end === undefined
      ? vertex
      : (w[0] + end * v[0]) ** 2 + (w[1] + end * v[1]) ** 2;
  return { A, B, C, D, w, v, vv, wv, ww, cross, t0, vertex, end, answer };
}

function slips(...a: Args) {
  const p = parts(...a);
  const { A, B, C, D, w, v } = p;
  const mid = (u: Pt, z: Pt): Pt => [(u[0] + z[0]) / 2, (u[1] + z[1]) / 2];
  // Q 가 D 에서 떠난다고 본 차: (D − A) + t((C − D) − (B − A))
  const rw: Pt = [D[0] - A[0], D[1] - A[1]];
  const rv: Pt = [C[0] - D[0] - (B[0] - A[0]), C[1] - D[1] - (B[1] - A[1])];
  const naive =
    p.end === undefined
      ? []
      : [
          {
            v: p.vertex,
            why: "$0\\le t\\le 1$을 보지 않고 꼭짓점의 값을 최솟값으로 했다.",
            again: (p.cross * p.cross) / p.vv,
          },
        ];
  return [
    ...naive,
    {
      v: Math.min(sq(A, C), sq(B, D)),
      why: "처음과 끝의 거리의 제곱만 견주어 작은 것을 골랐다.",
      again: Math.min(p.ww, (w[0] + v[0]) ** 2 + (w[1] + v[1]) ** 2),
    },
    {
      v: minOne(w[0], v[0]) + minOne(w[1], v[1]),
      why: "$x$좌표의 차의 제곱과 $y$좌표의 차의 제곱을 따로 가장 작게 하여 더했다.",
      again: minLine([w[0], 0], [v[0], 0]) + minLine([0, w[1]], [0, v[1]]),
    },
    {
      v: minLine(rw, rv),
      why: `점 $${P("Q")}$가 점 $${P("D")}$에서 떠난다고 보아 선분 $${seg("CD")}$를 $(1-t):t$로 내분하는 점으로 놓았다.`,
      again: minLine(
        [A[0] - D[0], A[1] - D[1]],
        [B[0] - A[0] - (C[0] - D[0]), B[1] - A[1] - (C[1] - D[1])],
      ),
    },
    {
      v: sq(mid(A, B), mid(C, D)),
      why: "두 점이 선분의 한가운데에 있을 때 가장 가깝다고 보았다.",
      again: (w[0] + v[0] / 2) ** 2 + (w[1] + v[1] / 2) ** 2,
    },
    {
      v: Math.max(sq(A, C), sq(B, D)),
      why: "처음과 끝의 거리의 제곱 가운데 큰 것을 최솟값으로 골랐다.",
      again: Math.max(p.ww, (w[0] + v[0]) ** 2 + (w[1] + v[1]) ** 2),
    },
    {
      v: fixedQ(...a),
      why: `점 $${P("Q")}$가 움직이는 것을 빠뜨리고 점 $${P("C")}$에서 선분 $${seg("AB")}$ 위의 점까지의 거리의 제곱의 최솟값을 구했다.`,
      again: minTo(A, B, C),
    },
    {
      v: minLine(w, [D[0] - C[0], D[1] - C[1]]),
      why: `점 $${P("P")}$가 움직이는 것을 빠뜨리고 점 $${P("A")}$에서 선분 $${seg("CD")}$ 위의 점까지의 거리의 제곱의 최솟값을 구했다.`,
      again: minTo(C, D, A),
    },
  ];
}
const whole = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
const distinct = (...a: Args) => {
  const seen = new Set<number>([Math.round(parts(...a).answer)]);
  return slips(...a).filter(
    (s) =>
      whole(s.v) && !seen.has(Math.round(s.v)) && seen.add(Math.round(s.v)),
  );
};
/** Q 를 C 에 둔 채 P 만 선분 AB 위에서 움직인 최솟값 */
const fixedQ = (...a: Args) => {
  const [A, B, C] = ptsOf(a);
  return minLine([A[0] - C[0], A[1] - C[1]], [B[0] - A[0], B[1] - A[1]]);
};

/** 앞 판이 고른 여덟(정답이 정수인 후보를 뽑아 `pick` 으로 고른 것) 가운데 그대로 두는 다섯 */
const KEEP: Args[] = [
  [2, 0, -3, 3, 2, 4, 5, -1],
  [-3, 0, -4, 4, 5, -6, -2, -5],
  [3, 4, -2, -1, -1, 6, -2, 4],
  [-4, 2, -1, 6, 4, -2, 3, -1],
  [5, -6, 5, -3, -1, -4, 4, 4],
];
/** 끝에서 가장 작은 셋(앞 판의 [-6, -3, -6, -5, 5, 0, -2, 5] · [2, -1, -6, 3, 4, -5, 0, 3] · [-1, 6, 5, -2, -2, -3, -2, -5] 자리) */
const ENDS: Args[] = [
  [6, 2, -3, 3, 5, -5, 0, -6],
  [-6, 1, -3, -2, 4, 1, 4, -6],
  [5, -3, 5, 5, -3, -1, -4, 6],
];
function bad(...a: Args): string | false {
  const p = parts(...a);
  const { A, B, C, D } = p;
  const same = (u: Pt, z: Pt) => u[0] === z[0] && u[1] === z[1];
  if (same(A, B) || same(C, D)) return "선분이 점이다";
  if (same(A, C) || same(B, D)) return "두 점이 같은 자리에서 떠나거나 닿는다";
  if (p.vv === 0) return "두 점이 나란히 움직인다(거리가 그대로)";
  // 두 점의 차가 축에 나란히 바뀌면 최솟값이 바뀌지 않는 좌표의 제곱이라, 다른 좌표를 조금 바꾸어도 답이 그대로다
  if (p.v[0] === 0 || p.v[1] === 0) return "두 점의 차가 한 좌표만 바뀐다";
  if (p.cross === 0) return "두 점이 만난다(최솟값 0)";
  if (!(p.t0 > 0 && p.t0 < 1) || p.t0 === 0.5)
    return "꼭짓점이 범위 안이 아니거나 한가운데다";
  if (!whole(p.answer) || p.answer > 100)
    return "최솟값이 100 이하의 정수가 아니다";
  if (Math.abs(fixedQ(...a) - p.answer) < 1e-9)
    return "Q 를 멈춘 값이 정답과 같다";
  if (distinct(...a).length < 4) return "서로 다른 정수 오답이 넷이 안 된다";
  return false;
}

/**
 * 재검토 HC20103i-3: 꼭짓점이 범위 밖이어서 끝(t=0 · t=1)에서 가장 작은 문항. 범위를 보지 않은 꼭짓점의 값이 정답과 달라야
 * 범위의 판단이 답을 가른다. 꼭짓점 문항의 거름(`bad`)은 그대로 둔다.
 */
function badEnd(...a: Args): string | false {
  const p = parts(...a);
  const { A, B, C, D } = p;
  const same = (u: Pt, z: Pt) => u[0] === z[0] && u[1] === z[1];
  if (same(A, B) || same(C, D)) return "선분이 점이다";
  if (same(A, C) || same(B, D)) return "두 점이 같은 자리에서 떠나거나 닿는다";
  if (p.vv === 0 || p.v[0] === 0 || p.v[1] === 0)
    return "두 점의 차가 한 좌표만 바뀐다";
  if (p.end === undefined || p.t0 === 0 || p.t0 === 1)
    return "꼭짓점이 범위 밖이 아니다";
  if (!whole(p.vertex) || Math.abs(p.vertex - p.answer) < 1e-9)
    return "꼭짓점의 값이 정수가 아니거나 정답과 같다";
  if (p.answer > 100) return "최솟값이 100 을 넘는다";
  if (Math.abs(fixedQ(...a) - p.answer) < 1e-9)
    return "Q 를 멈춘 값이 정답과 같다";
  if (distinct(...a).length < 4) return "서로 다른 정수 오답이 넷이 안 된다";
  // 수 하나를 바꾸어 꼭짓점이 끝(t=0 · t=1)에 닿으면 답과 중간값이 그대로다 — 그런 수는 조건이 되지 못한다
  for (let i = 0; i < 8; i++)
    for (const next of [a[i] >= 0 ? a[i] + 1 : a[i] - 1, -a[i]]) {
      if (next === a[i]) continue;
      const b = [...a] as Args;
      b[i] = next;
      const q = parts(...b);
      if (
        q.vv &&
        Math.abs(q.answer - p.answer) < 1e-9 &&
        (q.t0 === p.t0 || q.t0 === 0 || q.t0 === 1)
      )
        return "수 하나를 바꾸어도 답과 꼭짓점의 판단이 그대로다";
    }
  return false;
}

function keyOf(...a: Args) {
  const [A, B, C, D] = ptsOf(a);
  const maps: ((p: Pt) => Pt)[] = [
    ([x, y]) => [x, y],
    ([x, y]) => [-x, y],
    ([x, y]) => [x, -y],
    ([x, y]) => [-x, -y],
    ([x, y]) => [y, x],
    ([x, y]) => [-y, x],
    ([x, y]) => [y, -x],
    ([x, y]) => [-y, -x],
  ];
  const orders: [Pt, Pt, Pt, Pt][] = [
    [A, B, C, D],
    [B, A, D, C],
    [C, D, A, B],
    [D, C, B, A],
  ];
  const forms: string[] = [];
  for (const [a0, b0, c0, d0] of orders) {
    const rel = (q: Pt): Pt => [q[0] - a0[0], q[1] - a0[1]];
    const [u, z, y] = [rel(b0), rel(c0), rel(d0)];
    const g = gcd(gcd(gcd(u[0], u[1]), gcd(z[0], z[1])), gcd(y[0], y[1])) || 1;
    for (const f of maps)
      forms.push([f(u), f(z), f(y)].map((q) => q.map((k) => k / g)).join("|"));
  }
  return `pm:${forms.sort()[0]}`;
}

const lin = (k: number, c: number) => {
  const head = k === 0 ? "" : `${k === 1 ? "" : k === -1 ? "-" : k}t`;
  if (!head) return `${c}`;
  return c === 0 ? head : `${head}${c > 0 ? "+" : ""}${c}`;
};
const quad = (a2: number, b1: number, c0: number) =>
  `${a2}t^2${b1 === 0 ? "" : `${b1 > 0 ? "+" : "-"}${Math.abs(b1) === 1 ? "" : Math.abs(b1)}t`}${c0 > 0 ? `+${c0}` : c0 < 0 ? `${c0}` : ""}`;

export const paceMin = spec<Args>({
  key: KEY,
  format: "객관식",
  // 재검토 HC20103i-3: 범위 판단이 답을 가르는 문항이 셋뿐이라 심화중으로 내린다.
  difficulty: "심화중",
  title: "같은 비로 움직이는 두 내분점 사이 거리의 제곱의 최솟값",
  ability: "reasoning",
  plan: "같은 때에 두 점은 두 선분을 같은 비 t:(1-t) 로 내분하므로, 두 점의 좌표의 차를 t 의 일차식으로 써서 PQ² 을 t 의 이차식으로 만들고 0≤t≤1 에서 최솟값을 구한다.",
  why: "«동시에 떠나 동시에 닿는다»를 두 내분점의 비가 같다는 것으로 읽고, 두 움직이는 점의 거리를 한 문자의 이차식으로 묶는 판단이다. 좌표의 차를 따로 최소로 하면 서로 다른 때의 값을 더하게 된다.",
  concepts: [2],
  pre: ["h1-02-12-c1"],
  bundle: "내분점과 거리의 최소",
  prompt: `좌표평면 위의 네 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$, $${P("D")}(@, @)$가 있다. 두 점 $${P("P")}$, $${P("Q")}$가 각각 점 $${P("A")}$, $${P("C")}$를 동시에 떠나 선분 $${seg("AB")}$, $${seg("CD")}$ 위를 일정한 빠르기로 움직여 동시에 점 $${P("B")}$, $${P("D")}$에 닿을 때, $${seg("PQ")}^2$의 최솟값은?`,
  args: [],
  more: {
    domain: "네 점의 좌표는 -6 이상 6 이하의 정수",
    when: "두 점은 만나지 않고 나란히 움직이지도 않으며, 두 점의 차는 두 좌표가 다 바뀐다(한 좌표만 바뀌면 최솟값이 남은 좌표의 제곱이라 다른 수가 남는 조건이 된다). 가장 가까운 때가 처음과 끝 사이이고 한가운데가 아니다. 최솟값은 100 이하의 정수이고, Q 를 C 에 둔 채 P 만 움직인 값과 다르다. 서로 다른 정수 오답이 넷 이상이다.",
    branch: "가장 가까운 때가 절반 전 / 절반 뒤 / 처음이나 끝",
    load: "좌표의 절댓값 6 이하, 최솟값 100 이하",
    // 재검토 HC20103i-3: 앞 판 여덟 가운데 셋을 끝에서 가장 작은 문항으로 바꾼다. 나머지 다섯은 앞 판 그대로다.
    each: () => [...KEEP, ...ENDS],
    test: (...a) => (parts(...a).end === undefined ? bad(...a) : badEnd(...a)),
    twin: (...a) => [keyOf(...a), `pm-ans:${Math.round(parts(...a).answer)}`],
    same: (...a) => [keyOf(...a)],
    count: 8,
    drop: (...a) => `$${ft(fixedQ(...a))}$`,
    audit(...a) {
      const p = parts(...a);
      // 다른 길: 가장 가까운 때(꼭짓점, 범위 밖이면 가까운 끝)의 t 에서 두 점을 실제로 구해 거리의 제곱을 잰다
      const t = p.end ?? p.t0;
      const at = (u: Pt, z: Pt): Pt => [
        u[0] + t * (z[0] - u[0]),
        u[1] + t * (z[1] - u[1]),
      ];
      if (Math.abs(sq(at(p.A, p.B), at(p.C, p.D)) - p.answer) > 1e-6)
        return "두 점을 구해 잰 거리가 다르다";
      for (const s of slips(...a))
        if (Math.abs(s.v - s.again) > 1e-6)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
      return false;
    },
  },
  make(...a) {
    const p = parts(...a);
    const { A, B, C, D, w, v, vv, wv, ww, t0 } = p;
    const answer = Math.round(p.answer);
    const shift = t0 > 0 ? `t-${ft(t0)}` : `t+${ft(-t0)}`;
    const wrong: Wrong[] = distinct(...a).map((s) => [Math.round(s.v), s.why]);
    const item = {
      branch:
        p.end !== undefined
          ? "가장 가까운 때가 처음이나 끝"
          : t0 < 0.5
            ? "가장 가까운 때가 절반 전"
            : "가장 가까운 때가 절반 뒤",
      slots: [...a],
      answer: `$${answer}$`,
      steps: [
        `떠난 뒤 걸린 시간이 전체의 $t$배일 때 $0\\le t\\le 1$이고($t=0$이면 떠난 점, $t=1$이면 닿은 점), 두 점의 빠르기가 일정하므로 점 $${P("P")}$는 선분 $${seg("AB")}$를, 점 $${P("Q")}$는 선분 $${seg("CD")}$를 같은 비 $t:(1-t)$로 내분한다.`,
        `$${P("P")}(${lin(B[0] - A[0], A[0])}, ${lin(B[1] - A[1], A[1])})$, $${P("Q")}(${lin(D[0] - C[0], C[0])}, ${lin(D[1] - C[1], C[1])})$이다.`,
        `$${seg("PQ")}^2=(${lin(v[0], w[0])})^2+(${lin(v[1], w[1])})^2=${quad(vv, 2 * wv, ww)}=${vv}\\left(${shift}\\right)^2+${ft(p.vertex)}$이다.`,
        p.end === undefined
          ? `꼭짓점의 $t$의 값 $${ft(t0)}$가 $0\\le t\\le 1$ 안에 있으므로 $t=${ft(t0)}$일 때 최솟값 $${answer}$을 갖는다.`
          : `꼭짓점은 $t=${ft(t0)}$일 때인데 이 값이 $0\\le t\\le 1$ 밖에 있으므로 이 범위에서 $${seg("PQ")}^2$은 $t$가 커질수록 ${p.end === 0 ? "커진다" : "작아진다"}. 그래서 $t=${p.end}$일 때 최솟값 $${answer}$을 갖는다.`,
        `따라서 $${seg("PQ")}^2$의 최솟값은 $${answer}$이다.`,
      ],
      wrong,
    };
    // 끝점 셋은 정답 번호를 ③ · ④ · ④ 에 둔다(앞 다섯이 ② · ③ 이고, 끝점 문항은 꼭짓점의 값이 늘 정답보다 작아 ① 에 설 수 없다)
    const end = ENDS.findIndex((e) => e.join() === a.join());
    return aim(item, end < 0 ? seat(a) : [2, 3, 3][end]!);
  },
  check(slots) {
    const [A, B, C, D] = ptsOf(slots.map(int));
    // 다른 길: Q − P = (C − A) + t((D − B) − (C − A)) 로 묶어(끝의 차와 처음의 차를 잇는 선분) 원점까지의 최소 거리
    const first: Pt = [C[0] - A[0], C[1] - A[1]];
    const last: Pt = [D[0] - B[0], D[1] - B[1]];
    const step: Pt = [last[0] - first[0], last[1] - first[1]];
    const ss = step[0] * step[0] + step[1] * step[1];
    need(ss > 0, "두 점이 나란히 움직입니다.");
    const along = -(first[0] * step[0] + first[1] * step[1]);
    const len = (u: Pt) => u[0] * u[0] + u[1] * u[1];
    // 가장 가까운 때가 처음 앞이면 처음, 끝 뒤면 끝의 거리의 제곱이다. 그 답은 두 점에만 닿으므로, 범위를 가르는 꼭짓점의
    // t 를 중간값으로 함께 본다(네 점의 수가 다 답의 판단에 쓰인다).
    if (along <= 0) return res(n(len(first)), eq("t", n(along, ss)));
    if (along >= ss) return res(n(len(last)), eq("t", n(along, ss)));
    const area = first[0] * step[1] - first[1] * step[0];
    return res(n(area * area, ss));
  },
});
