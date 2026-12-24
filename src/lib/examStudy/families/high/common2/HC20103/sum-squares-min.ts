/**
 * 3-16 선분 위를 움직이는 점 P 에 대한 PA²+PB² 의 최솟값 (심화중 · 객관식 · 그림 ✕). 설계 §7.3(원 #29) · ★ HC10212.
 *
 * 묶음 T «내분점과 거리의 최소». 3-15 는 한 점(원점)까지의 거리였고, 여기는 선분 밖의 두 점까지의 거리의 제곱을 더한
 * 것이다. 더해지는 판단: 두 거리의 제곱을 한 이차식으로 묶는다(따로 최소를 구해 더하면 틀린다). `drop` 은 PA² 하나만의
 * 최솟값이다.
 * 갈래: 꼭짓점이 범위 안 / 범위 밖(늘 C 쪽 — 3-15 와 같은 까닭으로 먼 끝점 D 의 자리는 `idle`).
 * 그림은 두지 않는다(3-15 와 같은 까닭).
 * 보기가 정수여야 정답의 자리를 고를 수 있어(more.ts `aim`) 정답과 오답을 모두 정수로 둔다.
 *
 * 같은 수: 네 점을 함께 평행이동 · 원점을 지키는 대칭 여덟 · A↔B · C↔D · 배수를 지운 꼴.
 */
import { int, n, need, res } from "../../check";
import { aim, seat } from "../../more";
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
import { P, ft, gcd, pick, seg } from "./kit";

const KEY = "sum-squares-min";
/** 네 점 A, B, C, D */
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
const at = (C: Pt, D: Pt, t: number): Pt => [
  C[0] + t * (D[0] - C[0]),
  C[1] + t * (D[1] - C[1]),
];
/** 선분 CD 위에서 |P − Q|² 의 최솟값(수선의 발이 선분 밖이면 가까운 끝점) */
function minTo(C: Pt, D: Pt, Q: Pt) {
  const [ex, ey] = [D[0] - C[0], D[1] - C[1]];
  const dd = ex * ex + ey * ey;
  const t = ((Q[0] - C[0]) * ex + (Q[1] - C[1]) * ey) / dd;
  if (t <= 0) return sq(C, Q);
  if (t >= 1) return sq(D, Q);
  const cross = (Q[0] - C[0]) * ey - (Q[1] - C[1]) * ex;
  return (cross * cross) / dd;
}

function parts(...a: Args) {
  const [A, B, C, D] = ptsOf(a);
  const [ex, ey] = [D[0] - C[0], D[1] - C[1]];
  const dd = ex * ex + ey * ey;
  // f(t) = 2dd t² + 2(u·e) t + K, u = 2C − A − B
  const ue = (2 * C[0] - A[0] - B[0]) * ex + (2 * C[1] - A[1] - B[1]) * ey;
  const K = sq(C, A) + sq(C, B);
  const t0 = -ue / (2 * dd);
  const vertex = K - (ue * ue) / (2 * dd);
  const f = (t: number) => sq(at(C, D, t), A) + sq(at(C, D, t), B);
  const inside = t0 > 0 && t0 < 1;
  const answer = inside ? vertex : t0 <= 0 ? f(0) : f(1);
  return { A, B, C, D, ex, ey, dd, ue, K, t0, vertex, f, inside, answer };
}

/** 오답: 값 · 까닭 · 다른 길로 다시 구한 값 */
function slips(...a: Args) {
  const p = parts(...a);
  const { A, B, C, D, f } = p;
  const M: Pt = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  const half = sq(A, B) / 2;
  const PA = `${seg("PA")}^2`;
  const PB = `${seg("PB")}^2`;
  const out: { v: number; why: string; again: number }[] = [
    p.inside
      ? {
          v: Math.min(f(0), f(1)),
          why: `꼭짓점을 보지 않고 두 끝점 $${P("C")}$, $${P("D")}$에서의 값 가운데 작은 것을 골랐다.`,
          again: Math.min(sq(C, A) + sq(C, B), sq(D, A) + sq(D, B)),
        }
      : {
          v: p.vertex,
          why: "$0\\le t\\le 1$을 보지 않고 꼭짓점의 값을 최솟값으로 했다.",
          // 다른 길: PA² + PB² = 2PM² + AB²/2, 꼭짓점의 값은 M 에서 직선 CD 까지 거리의 제곱의 두 배에 AB²/2 를 더한 것
          again:
            (2 * ((M[0] - C[0]) * p.ey - (M[1] - C[1]) * p.ex) ** 2) / p.dd +
            half,
        },
    {
      v: minTo(C, D, A) + minTo(C, D, B),
      why: `$${PA}$과 $${PB}$의 최솟값을 따로 구해 더했다.`,
      again: vertexTo(C, D, A) + vertexTo(C, D, B),
    },
    {
      v: minTo(C, D, A),
      why: `$${PB}$을 빠뜨리고 $${PA}$의 최솟값만 구했다.`,
      again: vertexTo(C, D, A),
    },
    {
      v: minTo(C, D, B),
      why: `$${PA}$을 빠뜨리고 $${PB}$의 최솟값만 구했다.`,
      again: vertexTo(C, D, B),
    },
    {
      v: f(0.5),
      why: `선분 $${seg("CD")}$의 중점에서 최소가 된다고 보았다.`,
      again: 2 * sq([(C[0] + D[0]) / 2, (C[1] + D[1]) / 2], M) + half,
    },
    {
      v: Math.max(f(0), f(1)),
      why: `두 끝점 $${P("C")}$, $${P("D")}$에서의 값 가운데 큰 것을 최솟값으로 골랐다.`,
      again: Math.max(sq(C, A) + sq(C, B), sq(D, A) + sq(D, B)),
    },
  ];
  return out;
}
/** 다른 길: |C − Q + t·e|² 을 t 의 이차식으로 보고 꼭짓점의 t 를 0 ~ 1 로 잘라 넣은 값 */
function vertexTo(C: Pt, D: Pt, Q: Pt) {
  const [ex, ey] = [D[0] - C[0], D[1] - C[1]];
  const b = (C[0] - Q[0]) * ex + (C[1] - Q[1]) * ey;
  const t = Math.min(1, Math.max(0, -b / (ex * ex + ey * ey)));
  return sq(at(C, D, t), Q);
}
/** 정답과 다르고 서로 다른 정수 오답 */
const distinct = (...a: Args) => {
  const right = parts(...a).answer;
  const seen = new Set<number>([right]);
  return slips(...a).filter(
    (s) =>
      Number.isInteger(Math.round(s.v * 1e9) / 1e9) &&
      !seen.has(Math.round(s.v)) &&
      seen.add(Math.round(s.v)),
  );
};

const R = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
/** 정해진 차례로 흩은 후보(8 자리를 다 돌면 수억 개라 씨앗으로 뽑는다) */
function draws(count: number): Args[] {
  let s = 20103;
  const next = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    // 아래 자리는 주기가 짧아 위 자리를 쓴다
    return R[Math.floor(s / 65536) % R.length];
  };
  const out = new Map<string, Args>();
  for (let i = 0; i < count; i++) {
    const a: Args = [
      next(),
      next(),
      next(),
      next(),
      next(),
      next(),
      next(),
      next(),
    ];
    out.set(`${a}`, a);
  }
  return [...out.values()];
}

function bad(...a: Args): string | false {
  const p = parts(...a);
  const { A, B, C, D } = p;
  const same = (u: Pt, v: Pt) => u[0] === v[0] && u[1] === v[1];
  if (same(A, B) || same(C, D)) return "두 점이 같다";
  if ([A, B].some((Q) => same(Q, C) || same(Q, D))) return "A 나 B 가 끝점이다";
  if (p.ex === 0 || p.ey === 0) return "선분 CD 가 축에 나란하다";
  const crossOf = (Q: Pt) => (Q[0] - C[0]) * p.ey - (Q[1] - C[1]) * p.ex;
  if (crossOf(A) === 0 || crossOf(B) === 0)
    return "A 나 B 가 직선 CD 위에 있다";
  if (p.t0 === 0 || p.t0 === 1 || p.t0 === 0.5)
    return "꼭짓점이 끝점이나 중점이다";
  if (p.t0 >= 1) return "꼭짓점이 D 쪽 범위 밖이다(C, D 를 맞바꾼 꼴로 고른다)";
  if (!Number.isInteger(Math.round(p.answer * 1e9) / 1e9))
    return "최솟값이 정수가 아니다";
  if (p.answer > 120) return "최솟값이 크다";
  // 두 거리의 최소가 같은 t 에서 나면 «따로 구해 더한» 오답이 정답이 된다
  if (Math.abs(minTo(C, D, A) + minTo(C, D, B) - p.answer) < 1e-9)
    return "따로 구해 더해도 같다";
  if (distinct(...a).length < 4) return "서로 다른 정수 오답이 넷이 안 된다";
  return false;
}

/** 표준 꼴: C 를 원점으로 옮기고, 대칭 여덟 · A↔B · C↔D · 배수를 지운다 */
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
  const forms: string[] = [];
  for (const [c, d] of [
    [C, D],
    [D, C],
  ]) {
    const rel = (q: Pt): Pt => [q[0] - c[0], q[1] - c[1]];
    const [u, v, w] = [rel(A), rel(B), rel(d)];
    const g = gcd(gcd(gcd(u[0], u[1]), gcd(v[0], v[1])), gcd(w[0], w[1])) || 1;
    for (const f of maps)
      for (const [x, y] of [
        [u, v],
        [v, u],
      ])
        forms.push(
          [f(x), f(y), f(w)].map((q) => q.map((z) => z / g)).join("|"),
        );
  }
  return `ssm:${forms.sort()[0]}`;
}

/** kt + c 의 글(계수 · 상수 0 · ±1 을 가린다) */
const lin = (k: number, c: number) => {
  const head = k === 0 ? "" : `${k === 1 ? "" : k === -1 ? "-" : k}t`;
  if (!head) return `${c}`;
  return c === 0 ? head : `${head}${c > 0 ? "+" : ""}${c}`;
};
const quad = (a2: number, b1: number, c0: number) =>
  `${a2}t^2${b1 === 0 ? "" : `${b1 > 0 ? "+" : "-"}${Math.abs(b1) === 1 ? "" : Math.abs(b1)}t`}${c0 > 0 ? `+${c0}` : c0 < 0 ? `${c0}` : ""}`;

export const sumSquaresMin = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화중",
  title: "선분 위의 점에서 두 점까지 거리의 제곱의 합의 최솟값",
  ability: "reasoning",
  plan: "점 P 를 선분 CD 를 t:(1-t) 로 내분하는 점으로 놓아 PA²+PB² 을 t 의 이차식 하나로 정리하고, 0≤t≤1 에서 꼭짓점의 위치로 최솟값을 정한다.",
  why: "두 거리의 제곱을 한 문자 t 의 이차식 하나로 묶어야 한다 — 따로 최소를 구해 더하면 두 최소가 서로 다른 점에서 나와 틀린다. 그 위에 범위가 정해진 이차함수의 최솟값을 가린다.",
  concepts: [2],
  pre: ["h1-02-12-c1"],
  bundle: "내분점과 거리의 최소",
  idle: {
    slots: [6, 7],
    why: "꼭짓점이 범위 밖이면 최솟값은 가까운 끝점 C 에서의 값이다. 먼 끝점 D 는 값이 커지는 방향만 정하므로, 그 좌표를 조금 바꾸어도 답이 그대로다.",
  },
  prompt: `좌표평면 위의 네 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$, $${P("D")}(@, @)$에 대하여 점 $${P("P")}$가 선분 $${seg("CD")}$ 위를 움직일 때, $${seg("PA")}^2+${seg("PB")}^2$의 최솟값은?`,
  args: [],
  more: {
    domain: "네 점의 좌표는 -6 이상 6 이하의 정수",
    when: "A, B 는 직선 CD 위에 있지 않고 서로 다르다. 선분 CD 는 축에 나란하지 않다. 꼭짓점의 t 가 0 · 1 · 1/2 이 아니고, 범위 밖이면 늘 C 쪽(t<0)이다. 최솟값은 120 이하의 정수이고, PA² 과 PB² 의 최솟값을 따로 구해 더한 값과 다르다. 서로 다른 정수 오답이 넷 이상이다.",
    branch: "꼭짓점이 범위 안 / 꼭짓점이 범위 밖",
    load: "좌표의 절댓값 6 이하, 최솟값 120 이하",
    each: () =>
      pick(
        draws(400000).filter((a) => !bad(...a)),
        KEY,
      ),
    test: (...a) => bad(...a),
    twin: (...a) => [keyOf(...a), `ssm-ans:${Math.round(parts(...a).answer)}`],
    same: (...a) => [keyOf(...a)],
    count: 8,
    // 두 거리를 한 식으로 묶지 않으면 PA² 하나의 최솟값에서 멈춘다.
    drop: (...a) =>
      `$${ft(minTo(...(ptsOf(a).slice(2) as [Pt, Pt]), ptsOf(a)[0]))}$`,
    audit(...a) {
      const p = parts(...a);
      // 다른 길: 꼭짓점의 t 를 0 ~ 1 로 잘라 f 에 바로 넣은 값
      const low = p.f(Math.min(1, Math.max(0, p.t0)));
      if (Math.abs(low - p.answer) > 1e-6)
        return "꼭짓점을 잘라 넣은 값과 다르다";
      for (const s of slips(...a))
        if (Math.abs(s.v - s.again) > 1e-6)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
      return false;
    },
  },
  make(...a) {
    const p = parts(...a);
    const { A, B, C, ex, ey, dd, ue, K, t0 } = p;
    const answer = Math.round(p.answer);
    const shift = t0 > 0 ? `t-${ft(t0)}` : `t+${ft(-t0)}`;
    const terms = [A, B]
      .flatMap((Q) => [
        `(${lin(ex, C[0] - Q[0])})^2`,
        `(${lin(ey, C[1] - Q[1])})^2`,
      ])
      .join("+");
    const end = p.inside
      ? `꼭짓점의 $t$의 값 $${ft(t0)}$가 $0\\le t\\le 1$ 안에 있으므로 $t=${ft(t0)}$일 때 최솟값 $${answer}$을 갖는다.`
      : `꼭짓점의 $t$의 값 $${ft(t0)}$가 $0$보다 작으므로 $0\\le t\\le 1$에서 $t$가 커질수록 값이 커지고, $t=0$일 때 최솟값 $${answer}$을 갖는다.`;
    const wrong: Wrong[] = distinct(...a).map((s) => [Math.round(s.v), s.why]);
    const item = {
      branch: p.inside ? "꼭짓점이 범위 안" : "꼭짓점이 범위 밖",
      slots: [...a],
      answer: `$${answer}$`,
      steps: [
        `점 $${P("P")}$를 선분 $${seg("CD")}$를 $t:(1-t)$로 내분하는 점으로 놓는다($t=0$이면 점 $${P("C")}$, $t=1$이면 점 $${P("D")}$). 곧 $0\\le t\\le 1$이고 $${P("P")}(${lin(ex, C[0])}, ${lin(ey, C[1])})$이다.`,
        `$${seg("PA")}^2+${seg("PB")}^2=${terms}$이다.`,
        `이를 정리하면 $${quad(2 * dd, 2 * ue, K)}=${2 * dd}\\left(${shift}\\right)^2+${ft(p.vertex)}$이다.`,
        end,
        `따라서 $${seg("PA")}^2+${seg("PB")}^2$의 최솟값은 $${answer}$이다.`,
      ],
      wrong,
    };
    return aim(item, seat(a));
  },
  check(slots) {
    const s = slots.map(int);
    const [A, B, C, D] = ptsOf(s);
    need(!(C[0] === D[0] && C[1] === D[1]), "선분이 점입니다.");
    // 다른 길: PA² + PB² = 2PM² + AB²/2 (M 은 AB 의 중점). 2M 과 2C 로 정수만 쓴다.
    const [ex, ey] = [D[0] - C[0], D[1] - C[1]];
    const dd = ex * ex + ey * ey;
    const [mx2, my2] = [A[0] + B[0], A[1] + B[1]];
    const along = (mx2 - 2 * C[0]) * ex + (my2 - 2 * C[1]) * ey; // 수선의 발의 t × 2dd
    const ab = (A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2;
    if (along > 0 && along < 2 * dd) {
      const cross = (mx2 - 2 * C[0]) * ey - (my2 - 2 * C[1]) * ex; // 2 × 넓이
      // 2 × (cross/2)² / dd + ab/2
      return res(n(cross * cross + ab * dd, 2 * dd));
    }
    const end = along <= 0 ? C : D;
    const v =
      (end[0] - A[0]) ** 2 +
      (end[1] - A[1]) ** 2 +
      (end[0] - B[0]) ** 2 +
      (end[1] - B[1]) ** 2;
    return res(n(v));
  },
});
