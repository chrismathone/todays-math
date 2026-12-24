/**
 * 5-20 평행사변형 · 직사각형 · 마름모의 넓이를 이등분하는 직선이 한 점을 지날 때 (응용 · 객관식 · 그림 없음). 설계 §2.
 *
 * 묶음 «넓이를 이등분하는 직선»(5-19 와 같은 판단: 넓이를 이등분하는 직선이 지나는 점을 정한다). 더해지는 판단: 평행사변형의
 * 넓이를 이등분하는 직선은 두 대각선의 교점(한 대각선의 중점)을 지난다 — 그 점과 주어진 점 P 로 직선을 세운다.
 * 막을 오해: 이웃한 두 꼭짓점의 중점 · 세 꼭짓점의 무게중심 · 2 로 나누지 않은 «중점» · 기울기를 거꾸로 — 오답 설명은 글
 * 그대로 다시 계산해 그 값에 닿는지 `audit` 가 본다.
 *
 * 설계에서 바꾼 것: 그림(○ 도형)을 붙이지 않는다. 네 꼭짓점의 좌표가 발문에 있어 그림이 하는 일이 없다(첫 묶음 검토 결정 7).
 * 꼭짓점 넷을 다 주므로 검산이 «평행사변형인가»를 본다 — 한 꼭짓점만 바꾼 발문은 도형이 깨져 거절된다.
 *
 * 갈래(도형): 평행사변형 / 직사각형 / 마름모. 묻는 것: 기울기 · y절편.
 * 같은 수: 네 꼭짓점과 P 의 배치(대칭 여덟 · 배수 · 꼭짓점 이름을 도는 차례 — 기울기는 평행이동까지).
 */
import type { Pt } from "../../plot";
import { seat, signSafe } from "../../more";
import { spec, type Wrong } from "../../spec";
import { P, close, denOf, ft, num, planeKey, pointLine, sampled, survivors, whole, wr } from "./kit";

const KEY = "center-bisect";
/** A, B, C(D = A + C − B), P, 묻는 것(0: 기울기 · 1: y절편) */
type Args = [ax: number, ay: number, bx: number, by: number, cx: number, cy: number, px: number, py: number, ask: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const SHAPE = ["평행사변형", "직사각형", "마름모"] as const;

const vertices = (...[ax, ay, bx, by, cx, cy]: Args): [Pt, Pt, Pt, Pt] => [
  [ax, ay],
  [bx, by],
  [cx, cy],
  [ax + cx - bx, ay + cy - by],
];
/** 0 평행사변형 · 1 직사각형 · 2 마름모 · -1 정사각형(쓰지 않음) */
function shapeOf(A: Pt, B: Pt, C: Pt): number {
  const u = [B[0] - A[0], B[1] - A[1]];
  const v = [C[0] - B[0], C[1] - B[1]];
  const right = u[0]! * v[0]! + u[1]! * v[1]! === 0;
  const equal = u[0]! ** 2 + u[1]! ** 2 === v[0]! ** 2 + v[1]! ** 2;
  return right && equal ? -1 : right ? 1 : equal ? 2 : 0;
}
const mid = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
/** 점 P 와 점 Q 를 지나는 직선의 기울기 · y절편(Q 의 x좌표가 P 와 같으면 null) */
function lineTo(p: Pt, q: Pt) {
  if (close(p[0], q[0])) return null;
  const m = (q[1] - p[1]) / (q[0] - p[0]);
  return { m, n: p[1] - m * p[0] };
}
const valueOf = (l: { m: number; n: number }, ask: number) => (ask === 0 ? l.m : l.n);
/** 점의 좌표 글 — 분수가 있으면 큰 괄호 */
const pt = (x: number, y: number) =>
  whole(x) && whole(y) ? `(${ft(x)}, ${ft(y)})` : `\\left(${ft(x)}, ${ft(y)}\\right)`;

function slips(...a: Args) {
  const ask = a[8];
  const [A, B, C] = vertices(...a);
  const Pp: Pt = [a[6], a[7]];
  const M = mid(A, C);
  const out: { v: number | null; why: string; again: number | null }[] = [];
  const via = (Q: Pt, why: string, again: (Q: Pt) => number | null) => {
    const l = lineTo(Pp, Q);
    out.push({ v: l ? valueOf(l, ask) : null, why, again: l ? again(Q) : null });
  };
  // 다른 길(오답 설명 따라가기): 두 점 (x₁, y₁), (x₂, y₂) 를 지나는 직선의 y절편은 (x₂y₁ − x₁y₂)/(x₂ − x₁)
  const again = (Q: Pt) =>
    ask === 0 ? (Q[1] - Pp[1]) / (Q[0] - Pp[0]) : (Q[0] * Pp[1] - Pp[0] * Q[1]) / (Q[0] - Pp[0]);
  via(mid(A, B), `이웃한 두 꼭짓점 $${P("A")}$, $${P("B")}$의 중점 $${pt(...mid(A, B))}$을 지나는 직선으로 구했다.`, again);
  via(mid(B, C), `이웃한 두 꼭짓점 $${P("B")}$, $${P("C")}$의 중점 $${pt(...mid(B, C))}$을 지나는 직선으로 구했다.`, again);
  const G: Pt = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
  via(G, `세 꼭짓점 $${P("A")}$, $${P("B")}$, $${P("C")}$의 무게중심 $${pt(...G)}$을 지나는 직선으로 구했다.`, again);
  const S: Pt = [A[0] + C[0], A[1] + C[1]];
  via(S, `대각선 $${P("AC")}$의 중점을 구할 때 $2$로 나누지 않아 점 $${pt(...S)}$을 지나는 직선으로 구했다.`, again);
  // 기울기를 거꾸로: x좌표의 차를 y좌표의 차로 나눔
  if (!close(M[1], Pp[1])) {
    const r = (M[0] - Pp[0]) / (M[1] - Pp[1]);
    const v = ask === 0 ? r : Pp[1] - r * Pp[0];
    out.push({
      v,
      why: `두 점 $${P("P")}$, $${P("M")}$을 지나는 직선의 기울기를 $x$좌표의 차를 $y$좌표의 차로 나누어 $${ft(r)}$로 구했다.`,
      again: ask === 0 ? 1 / ((M[1] - Pp[1]) / (M[0] - Pp[0])) : Pp[1] - (1 / ((M[1] - Pp[1]) / (M[0] - Pp[0]))) * Pp[0],
    });
  }
  return out;
}
const answerOf = (...a: Args) => {
  const [A, , C] = vertices(...a);
  const l = lineTo([a[6], a[7]], mid(A, C));
  return l ? valueOf(l, a[8]) : null;
};
const distinct = (...a: Args) => {
  const v = answerOf(...a)!;
  const seen = [v, -v];
  return slips(...a).filter(
    (w): w is { v: number; why: string; again: number } =>
      w.v !== null &&
      w.again !== null &&
      denOf(w.v) <= 6 &&
      Math.abs(w.v) <= 12 &&
      !seen.some((s) => close(s, w.v!)) &&
      seen.push(w.v) > 0,
  );
};
const keyOf = (...a: Args) => {
  const pts = [...vertices(...a), [a[6], a[7]] as Pt];
  const turns = [
    [0, 1, 2, 3],
    [1, 2, 3, 0],
    [2, 3, 0, 1],
    [3, 0, 1, 2],
    [0, 3, 2, 1],
    [3, 2, 1, 0],
    [2, 1, 0, 3],
    [1, 0, 3, 2],
  ].map((o) => [...o, 4]);
  return `F20:${a[8]}:${planeKey(pts, { move: a[8] === 0, scale: true, orders: turns })}`;
};
function build(...a: Args) {
  const [A, B, C, D] = vertices(...a);
  const ask = a[8];
  const Pp: Pt = [a[6], a[7]];
  const M = mid(A, C);
  const l = lineTo(Pp, M)!;
  const v = valueOf(l, ask);
  const shape = SHAPE[shapeOf(A, B, C)]!;
  const wrong: Wrong[] = distinct(...a).map((w) => [ft(w.v), w.why]);
  const slope =
    whole(M[0]) && whole(M[1])
      ? `직선 $l$은 두 점 $${P("P")}$, $${P("M")}$을 지나므로 기울기는 $\\dfrac{${ft(M[1])}-${wr(Pp[1])}}{${ft(M[0])}-${wr(Pp[0])}}=${ft(l.m)}$이다.`
      : `직선 $l$은 두 점 $${P("P")}$, $${P("M")}$을 지나므로 $y$좌표의 차 $${ft(M[1])}-${wr(Pp[1])}=${ft(M[1] - Pp[1])}$를 $x$좌표의 차 $${ft(M[0])}-${wr(Pp[0])}=${ft(M[0] - Pp[0])}$로 나누어 기울기는 $${wr(M[1] - Pp[1])}\\div ${wr(M[0] - Pp[0])}=${ft(l.m)}$이다.`;
  const steps = [
    shapeOf(A, B, C) === 0
      ? `평행사변형의 넓이를 이등분하는 직선은 두 대각선의 교점 $${P("M")}$을 지난다.`
      : `${shape}도 평행사변형이므로 넓이를 이등분하는 직선은 두 대각선의 교점 $${P("M")}$을 지난다.`,
    `두 대각선은 서로를 이등분하므로 점 $${P("M")}$은 대각선 $${P("AC")}$의 중점이고, 그 좌표는 $\\left(\\dfrac{${ft(A[0])}+${wr(C[0])}}{2}, \\dfrac{${ft(A[1])}+${wr(C[1])}}{2}\\right)$, 즉 $${pt(...M)}$이다.`,
    slope,
  ];
  if (ask === 1)
    steps.push(
      `직선 $l$은 $${pointLine(Pp[0], Pp[1], l.m)}$이므로 $x=0$을 넣으면 $y$절편은 $${ft(Pp[1])}+${wr(l.m)}\\times ${wr(-Pp[0])}=${ft(l.n)}$이다.`,
    );
  return signSafe(
    {
      branch: shape,
      form: ask * 3 + shapeOf(A, B, C),
      slots: [A[0], A[1], B[0], B[1], C[0], C[1], D[0], D[1], Pp[0], Pp[1]],
      answer: `$${ft(v)}$`,
      steps,
      wrong,
    },
    seat(a),
  );
}
const head = (shape: string) =>
  `네 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$, $${P("D")}(@, @)$를 꼭짓점으로 하는 ${shape} $${P("ABCD")}$가 있다. 점 $${P("P")}(@, @)$를 지나는 직선 $l$이 ${shape} $${P("ABCD")}$의 넓이를 이등분할 때,`;

export const centerBisect = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "평행사변형의 넓이를 이등분하는 직선이 한 점을 지날 때",
  ability: "reasoning",
  plan: "평행사변형의 넓이를 이등분하는 직선은 두 대각선의 교점(대각선의 중점)을 지나므로, 그 점과 주어진 점을 지나는 직선을 구한다.",
  why: "넓이를 이등분하는 직선이 지나는 점을 정하는 판단에서, 그 점이 평행사변형의 두 대각선의 교점이라는 판단이 더해진다.",
  concepts: [6, 2],
  pre: [],
  bundle: "넓이를 이등분하는 직선",
  prompt: [
    ...SHAPE.map((s) => `${head(s)} 직선 $l$의 기울기는?`),
    ...SHAPE.map((s) => `${head(s)} 직선 $l$의 $y$절편은?`),
  ],
  args: [],
  more: {
    domain: "A, B, C 의 좌표는 0 이 아닌 -6 ~ 6 의 정수, D = A + C − B 는 -7 ~ 7, P 는 0 이 아닌 -6 ~ 6 의 정수",
    when: "네 꼭짓점이 평행사변형을 이루고(넓이 0 이 아님) 정사각형이 아니다. P 는 꼭짓점이 아니고 대각선의 교점과 x좌표가 다르다. 답은 0 이 아니고 분모 6 이하. 서로 다른 오답이 넷이고, 방향만 보고 지워도 정답을 포함해 둘 이상이 남는다.",
    branch: "평행사변형 / 직사각형 / 마름모",
    load: "답의 절댓값 12 이하",
    each: () => {
      const draw = (one: <U>(l: readonly U[]) => U, want: number): Args => {
        const [ax, ay] = [one(R), one(R)];
        // 직사각형 · 마름모는 변의 벡터로 만든다
        const [ux, uy] = [one([-4, -3, -2, -1, 1, 2, 3, 4]), one([-4, -3, -2, -1, 1, 2, 3, 4])];
        const k = one([1, 2]);
        const [vx, vy] =
          want === 1 ? [-uy * k, ux * k] : want === 2 ? one([[uy, ux], [-uy, -ux], [uy, -ux]] as const) : [one(R), one(R)];
        return [ax, ay, ax + ux, ay + uy, ax + ux + vx, ay + uy + vy, one(R), one(R), one([0, 1])];
      };
      return sampled(KEY, 9000, (one) => draw(one, one([0, 1, 2])));
    },
    test: (...a) => {
      const pts = vertices(...a);
      const [A, B, C] = pts;
      if (pts.some(([x, y]) => Math.abs(x) > 7 || Math.abs(y) > 7)) return "꼭짓점이 멀다";
      if ((B[0] - A[0]) * (C[1] - B[1]) - (B[1] - A[1]) * (C[0] - B[0]) === 0) return "넓이가 0";
      if (shapeOf(A, B, C) < 0) return "정사각형";
      const Pp: Pt = [a[6], a[7]];
      if (pts.some((q) => q[0] === Pp[0] && q[1] === Pp[1])) return "P 가 꼭짓점";
      // y절편을 물을 때 교점이 y축 위이면 그 y좌표가 곧 답이라 P 가 하는 일이 없다.
      if (a[8] === 1 && close(A[0] + C[0], 0)) return "대각선의 교점이 y축 위";
      const v = answerOf(...a);
      if (v === null || close(v, 0) || denOf(v) > 6 || Math.abs(v) > 12) return "답이 간단하지 않다";
      const ws = distinct(...a);
      if (ws.length < 4) return "서로 다른 오답이 넷이 안 된다";
      // 보기 규칙 가: 부호만 보고 지워도 정답을 포함해 둘 이상이 남는다.
      if (survivors(build(...a), (w) => Math.sign(w) === Math.sign(v)) < 2) return "부호만 보면 정답 하나가 남는다";
      return false;
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    count: 8,
    // 더해지는 판단(대각선의 교점)을 빼면: 이웃한 두 꼭짓점 A, B 의 중점을 지나는 직선으로 본다.
    drop: (...a) => {
      const [A, B] = vertices(...a);
      const l = lineTo([a[6], a[7]], mid(A, B));
      return l ? `$${ft(valueOf(l, a[8]))}$` : "없음";
    },
    audit: (...a) => {
      const [A, B, C, D] = vertices(...a);
      // 다른 길: 대각선 BD 의 중점도 같은 점이다.
      const M2 = mid(B, D);
      const M = mid(A, C);
      if (!close(M[0], M2[0]) || !close(M[1], M2[1])) return "두 대각선의 중점이 다르다";
      const v = answerOf(...a)!;
      for (const w of distinct(...a)) {
        if (!close(w.again, w.v)) return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
        if (close(w.v, v)) return `오답이 정답과 같다: ${w.why}`;
      }
      return false;
    },
  },
  make: build,
  check(slots, form) {
    const [ax, ay, bx, by, cx, cy, dx, dy, px, py] = slots.map(num) as number[];
    // 평행사변형인가: 두 대각선의 중점이 같다
    if (ax! + cx! !== bx! + dx! || ay! + cy! !== by! + dy!) throw Error("평행사변형이 아닙니다.");
    const shape = form % 3;
    const A: Pt = [ax!, ay!];
    const B: Pt = [bx!, by!];
    const C: Pt = [cx!, cy!];
    if (shapeOf(A, B, C) !== shape) throw Error("발문의 도형 이름과 꼭짓점이 맞지 않습니다.");
    // 다른 길: 대각선 BD 의 중점과 P 로 y = mx + n 의 연립방정식을 푼다.
    const M = mid(B, [dx!, dy!]);
    if (close(M[0], px!)) throw Error("직선이 x=c 꼴입니다.");
    const m = (M[1] - py!) / (M[0] - px!);
    const n = (M[0] * py! - px! * M[1]) / (M[0] - px!);
    return { answer: `$${ft(form < 3 ? m : n)}$`, facts: [] };
  },
});
