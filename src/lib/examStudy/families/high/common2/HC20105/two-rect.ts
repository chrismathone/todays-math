/**
 * 5-21 두 직사각형의 넓이를 모두 이등분하는 직선 (응용 · 단답형 · 그림 없음). 설계 §2.
 *
 * 묶음 «넓이를 이등분하는 직선»(5-19 · 5-20 과 같은 판단: 넓이를 이등분하는 직선이 지나는 점을 정한다). 더해지는 판단: 두
 * 도형을 함께 이등분하려면 두 중심을 다 지나야 하므로, 두 중심으로 직선이 하나로 정해진다.
 * 막을 오해: 한 꼭짓점을 중심으로 — 꼭짓점 · 중심을 섞어 이은 직선 여덟으로 구한 값이 정답과 같은 조건은 고르지 않는다(`test`).
 *
 * 설계에서 바꾼 것: 그림(○ 두 도형)을 붙이지 않는다. 좌표를 그림에서 읽히려 했으나, 변이 좌표축 방향인 직사각형은 바깥
 * 꼭짓점의 점선을 제 변이 가려(그림 규칙 1, 2) 그 꼭짓점의 좌표를 읽을 수 없다. 좌표를 발문에 두면 그림이 하는 일이 없다
 * (첫 묶음 검토 결정 7). 대각선만 주어도 중심(대각선의 중점)은 하나로 정해져, 직사각형의 놓임은 답과 상관이 없다.
 *
 * 갈래(묻는 것): 기울기 / y절편 / x절편.
 * 같은 수: 두 중심의 배치(대칭 여덟 · 배수 · 두 직사각형의 맞바꿈 — 기울기는 평행이동까지). 두 중심이 같으면 직사각형의
 * 크기가 달라도 같은 문항이다.
 */
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import { P, close, denOf, ft, num, planeKey, pointLine, sampled, seg, sg, whole, wr, xPart } from "./kit";

const KEY = "two-rect";
/** A, B(첫 직사각형의 마주 보는 꼭짓점), C, D(둘째), 묻는 것(0 기울기 · 1 y절편 · 2 x절편) */
type Args = [ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number, ask: number];
const ASK = ["기울기", "y절편", "x절편"] as const;

const cornersOf = (...[ax, ay, bx, by, cx, cy, dx, dy]: Args): [Pt, Pt, Pt, Pt] => [
  [ax, ay],
  [bx, by],
  [cx, cy],
  [dx, dy],
];
const mid = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
const isWhole = (p: Pt) => whole(p[0]) && whole(p[1]);
/** 두 점을 지나는 직선에서 묻는 값(세울 수 없으면 null) */
function valueOf(p: Pt, q: Pt, ask: number): number | null {
  if (close(p[0], q[0])) return null;
  const m = (q[1] - p[1]) / (q[0] - p[0]);
  const n = p[1] - m * p[0];
  if (ask === 0) return m;
  if (ask === 1) return n;
  return close(m, 0) ? null : -n / m;
}
const keyOf = (...a: Args) => {
  const [A, B, C, D] = cornersOf(...a);
  const ask = a[8];
  return `F21:${ask}:${planeKey([mid(A, B), mid(C, D)], {
    move: ask === 0,
    scale: true,
    orders: [
      [0, 1],
      [1, 0],
    ],
    tag: ["s", "y", "x"][ask],
    swap: ["s", "x", "y"][ask],
  })}`;
};
/** 막을 오해가 잇는 두 점: 꼭짓점끼리 · 꼭짓점과 중심 */
function slipPairs(A: Pt, B: Pt, C: Pt, D: Pt): [Pt, Pt][] {
  const [M, N] = [mid(A, B), mid(C, D)];
  return [
    [A, C],
    [A, D],
    [B, C],
    [B, D],
    [A, N],
    [B, N],
    [M, C],
    [M, D],
  ];
}
const pt = (p: Pt) => (whole(p[0]) && whole(p[1]) ? `(${ft(p[0])}, ${ft(p[1])})` : `\\left(${ft(p[0])}, ${ft(p[1])}\\right)`);
const midText = (name: string, p: Pt, q: Pt) =>
  `선분 $${seg(name)}$의 중점의 좌표는 $\\left(\\dfrac{${ft(p[0])}+${wr(q[0])}}{2}, \\dfrac{${ft(p[1])}+${wr(q[1])}}{2}\\right)$, 즉 $${pt(mid(p, q))}$`;

export const twoRect = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "두 직사각형의 넓이를 모두 이등분하는 직선",
  ability: "reasoning",
  plan: "직사각형의 넓이를 이등분하는 직선은 두 대각선의 교점(대각선의 중점)을 지나므로, 두 직사각형의 대각선의 중점을 모두 지나는 직선을 구한다.",
  why: "넓이를 이등분하는 직선이 지나는 점을 정하는 판단에, 두 도형을 함께 이등분하려면 두 중심을 다 지나야 한다는 판단이 더해진다.",
  concepts: [6, 2],
  pre: [],
  bundle: "넓이를 이등분하는 직선",
  prompt: ASK.map(
    (w) =>
      `좌표평면 위의 네 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$, $${P("D")}(@, @)$에 대하여 선분 $${seg("AB")}$를 대각선으로 하는 직사각형과 선분 $${seg("CD")}$를 대각선으로 하는 직사각형이 있다. 두 직사각형의 넓이를 모두 이등분하는 직선 $l$의 ${w === "기울기" ? "기울기를" : `$${w[0]}$절편을`} 구하시오.`,
  ),
  args: [],
  more: {
    domain: "꼭짓점의 좌표는 0 이 아닌 -7 ~ 7 의 정수",
    when: "A 와 B, C 와 D 는 x좌표도 y좌표도 서로 다르다. 두 중심의 좌표는 0 이 아니고 x좌표가 서로 다르다. 답은 0 이 아니고 분모 4 이하. 꼭짓점끼리 · 꼭짓점과 중심을 이은 직선으로 구한 값이 정답과 다르다.",
    branch: "기울기 / y절편 / x절편",
    load: "답의 절댓값 12 이하",
    each: () =>
      sampled(KEY, 9000, (one): Args => {
        const R = [-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7];
        return [one(R), one(R), one(R), one(R), one(R), one(R), one(R), one(R), one([0, 1, 2])];
      }),
    test: (...a) => {
      const [A, B, C, D] = cornersOf(...a);
      const ask = a[8];
      if (A[0] === B[0] || A[1] === B[1] || C[0] === D[0] || C[1] === D[1]) return "대각선이 좌표축 방향";
      const [M, N] = [mid(A, B), mid(C, D)];
      if ([...M, ...N].some((v) => close(v, 0))) return "중심이 축 위";
      if (close(M[1], N[1])) return "두 중심의 y좌표가 같다(y절편이 곧 중심의 y좌표)";
      if (ask > 0 && !isWhole(M) && !isWhole(N)) return "직선의 식을 세울 정수 중심이 없다";
      const v = valueOf(M, N, ask);
      if (v === null || close(v, 0) || denOf(v) > 4 || Math.abs(v) > 12) return "답이 간단하지 않다";
      for (const [p, q] of slipPairs(A, B, C, D)) {
        const w = valueOf(p, q, ask);
        if (w !== null && close(w, v)) return "꼭짓점을 지나는 직선으로도 같은 값";
      }
      return false;
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    count: 8,
    // 더해지는 판단(두 중심을 지난다)을 빼면: 꼭짓점 A, C 를 지나는 직선으로 본다.
    drop: (...a) => {
      const [A, , C] = cornersOf(...a);
      const w = valueOf(A, C, a[8]);
      return w === null ? "없음" : `$${ft(w)}$`;
    },
  },
  make(...a) {
    const pts = cornersOf(...a);
    const [A, B, C, D] = pts;
    const ask = a[8];
    const [M, N] = [mid(A, B), mid(C, D)];
    const m = valueOf(M, N, 0)!;
    const n = valueOf(M, N, 1)!;
    const v = valueOf(M, N, ask)!;
    const slope =
      whole(M[0]) && whole(M[1]) && whole(N[0]) && whole(N[1])
        ? `직선 $l$은 두 점 $${P("M")}$, $${P("N")}$을 지나므로 기울기는 $\\dfrac{${ft(N[1])}-${wr(M[1])}}{${ft(N[0])}-${wr(M[0])}}=${ft(m)}$이다.`
        : `직선 $l$은 두 점 $${P("M")}$, $${P("N")}$을 지나므로 $y$좌표의 차 $${ft(N[1])}-${wr(M[1])}=${ft(N[1] - M[1])}$를 $x$좌표의 차 $${ft(N[0])}-${wr(M[0])}=${ft(N[0] - M[0])}$로 나누어 기울기는 $${wr(N[1] - M[1])}\\div ${wr(N[0] - M[0])}=${ft(m)}$이다.`;
    const steps = [
      `직사각형의 넓이를 이등분하는 직선은 두 대각선의 교점을 지나고, 두 대각선은 서로를 이등분하므로 그 교점은 대각선의 중점이다. 두 직사각형의 넓이를 모두 이등분하는 직선 $l$은 두 직사각형의 대각선의 중점을 모두 지난다.`,
      `${midText("AB", A, B)}이고, 이 점을 $${P("M")}$이라 한다. ${midText("CD", C, D)}이고, 이 점을 $${P("N")}$이라 한다.`,
      slope,
    ];
    // 직선의 식은 좌표가 정수인 중심으로 세운다(`test` 가 절편을 물을 때 하나는 정수이게 거른다).
    const [Q, q] = isWhole(M) ? [M, "M"] : [N, "N"];
    const at = `직선 $l$은 점 $${P(q)}$을 지나므로 $${pointLine(Q[0], Q[1], m)}$이고`;
    if (ask === 1)
      steps.push(`${at}, $x=0$을 넣으면 $y$절편은 $${ft(Q[1])}+${wr(m)}\\times ${wr(-Q[0])}=${ft(n)}$이다.`);
    if (ask === 2)
      steps.push(
        close(m, 1)
          ? `${at}, $y=0$을 넣으면 $${ft(-Q[1])}=${xPart(m, Q[0])}$에서 $x=${ft(v)}$이다. 따라서 $x$절편은 $${ft(v)}$이다.`
          : `${at}, $y=0$을 넣으면 $${ft(-Q[1])}=${xPart(m, Q[0])}$에서 $x${sg(-Q[0])}=${ft(-Q[1] / m)}$, $x=${ft(v)}$이다. 따라서 $x$절편은 $${ft(v)}$이다.`,
      );
    return {
      branch: ASK[ask]!,
      form: ask,
      slots: pts.flat(),
      answer: `$${ft(v)}$`,
      steps,
    };
  },
  check(slots, form) {
    const [ax, ay, bx, by, cx, cy, dx, dy] = slots.map(num) as number[];
    const [A, B, C, D]: Pt[] = [
      [ax!, ay!],
      [bx!, by!],
      [cx!, cy!],
      [dx!, dy!],
    ];
    if (close(A[0], B[0]) && close(A[1], B[1])) throw Error("대각선의 두 끝점이 같습니다.");
    if (close(C[0], D[0]) && close(C[1], D[1])) throw Error("대각선의 두 끝점이 같습니다.");
    // 다른 길: 두 중심 (p₁, q₁), (p₂, q₂) 를 지나는 직선의 절편을 행렬식으로 — y절편 (p₂q₁ − p₁q₂)/(p₂ − p₁),
    // x절편 (q₂p₁ − q₁p₂)/(q₂ − q₁).
    const [p1, q1] = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const [p2, q2] = [(C[0] + D[0]) / 2, (C[1] + D[1]) / 2];
    if (close(p1, p2)) throw Error("직선이 x=c 꼴입니다.");
    const v =
      form === 0 ? (q2 - q1) / (p2 - p1) : form === 1 ? (p2 * q1 - p1 * q2) / (p2 - p1) : (q2 * p1 - q1 * p2) / (q2 - q1);
    return { answer: `$${ft(v)}$`, facts: [] };
  },
});
