/**
 * 5-19 꼭짓점을 지나 삼각형의 넓이를 이등분하는 직선 (기본 · 단답형 · 그림 없음). 설계 §2.
 * 세 꼭짓점의 좌표가 발문에 있어 그림이 하는 일이 없으므로 그림을 붙이지 않는다(첫 묶음 검토 결정 7 — 설계 표의
 * «○ 삼각형»에서 바꿨다). 그림 짜임 `triangleDrawing` 은 같은 묶음의 그림 유형이 쓰도록 남긴다.
 *
 * 판단 하나: 꼭짓점 A 를 지나는 직선이 대변 BC 와 만나는 점을 M 이라 하면 두 삼각형 ABM, AMC 의 높이가 같으므로
 * 넓이가 같으려면 BM = MC — 직선은 변 BC 의 중점을 지난다.
 * 막을 오해: 다른 꼭짓점과 그 대변의 중점을 잇는다(B 와 AC 의 중점 · C 와 AB 의 중점) — 그 직선의 답이 같아지는 조건은
 * 고르지 않는다(`test`). 설계의 «무게중심으로»는 오해가 아니었다: A 와 무게중심을 잇는 직선은 같은 직선이다(검산이 그 길로 푼다).
 *
 * 갈래(묻는 것): 기울기 / y절편 / 기울기와 y절편의 합.
 * 같은 수: 세 꼭짓점의 배치(평행이동 · 대칭 여덟 · 배수 · B 와 C 의 맞바꿈). 5-22(꼭짓점 · 넓이의 비)와 열쇠의 머리
 * `F:` 를 함께 써서 같은 삼각형을 다시 쓰지 않는다. 묻는 것은 열쇠에 넣지 않는다(같은 삼각형으로 기울기와 절편을 따로 묻지 않는다).
 */
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  P,
  close,
  denOf,
  ft,
  num,
  planeKey,
  pointLine,
  sampled,
  seg,
  whole,
  wr,
} from "./kit";

const KEY = "vertex-bisect";
/** A, B, C 의 좌표와 묻는 것(0: 기울기 · 1: y절편 · 2: 기울기 + y절편) */
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  ask: number,
];
const R = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];

/** 꼭짓점 P 와 나머지 두 점의 중점을 잇는 직선의 기울기 · y절편(대변의 중점과 x좌표가 같으면 null) */
function median(p: Pt, q: Pt, r: Pt) {
  const mx = (q[0] + r[0]) / 2;
  const my = (q[1] + r[1]) / 2;
  if (close(mx, p[0])) return null;
  const m = (my - p[1]) / (mx - p[0]);
  return { m, n: p[1] - m * p[0], mx, my };
}
/** 점의 좌표 글 — 분수가 있으면 큰 괄호 */
const pt = (x: number, y: number) =>
  whole(x) && whole(y)
    ? `(${ft(x)}, ${ft(y)})`
    : `\\left(${ft(x)}, ${ft(y)}\\right)`;
const pick3 = (l: { m: number; n: number }, ask: number) =>
  ask === 0 ? l.m : ask === 1 ? l.n : l.m + l.n;
/** 삼각형 ABC 의 넓이를 이등분하는 꼴로 되묻는 열쇠(5-22 와 함께) */
export const triangleKey = (A: Pt, B: Pt, C: Pt) =>
  `F:${planeKey([A, B, C], {
    move: true,
    scale: true,
    orders: [
      [0, 1, 2],
      [0, 2, 1],
    ],
  })}`;
export const triangleDrawing = (A: Pt, B: Pt, C: Pt) => ({
  dots: [
    { at: A, name: "A" },
    { at: B, name: "B" },
    { at: C, name: "C" },
  ],
  polygons: [[A, B, C]] as const,
});

export const vertexBisect = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "꼭짓점을 지나 삼각형의 넓이를 이등분하는 직선",
  ability: "reasoning",
  plan: "꼭짓점 A를 지나 삼각형의 넓이를 이등분하는 직선은 대변 BC의 중점 M을 지나므로, 두 점 A, M을 지나는 직선을 구한다.",
  why: "넓이를 이등분하는 직선이 대변의 중점을 지난다는 판단 하나로 두 점을 지나는 직선을 세운다.",
  concepts: [6, 2],
  pre: [],
  bundle: "넓이를 이등분하는 직선",
  prompt: [
    `세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$를 꼭짓점으로 하는 삼각형 $${P("ABC")}$가 있다. 점 $${P("A")}$를 지나는 직선 $l$이 삼각형 $${P("ABC")}$의 넓이를 이등분할 때, 직선 $l$의 기울기를 구하시오.`,
    `세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$를 꼭짓점으로 하는 삼각형 $${P("ABC")}$가 있다. 점 $${P("A")}$를 지나는 직선 $l$이 삼각형 $${P("ABC")}$의 넓이를 이등분할 때, 직선 $l$의 $y$절편을 구하시오.`,
    `세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$를 꼭짓점으로 하는 삼각형 $${P("ABC")}$가 있다. 점 $${P("A")}$를 지나는 직선 $l$이 삼각형 $${P("ABC")}$의 넓이를 이등분한다. 직선 $l$의 방정식을 $y=mx+n$이라 할 때, $m+n$의 값을 구하시오. (단, $m$, $n$은 상수이다.)`,
  ],
  args: [],
  more: {
    domain: "세 꼭짓점의 좌표는 절댓값 2 ~ 6 의 정수",
    when: "세 점이 한 직선 위에 있지 않다. 변 BC 의 중점과 A 의 x좌표가 다르다(직선이 x=c 꼴이 아니다). 묻는 값의 분모 6 이하 · 0 이 아니다. 다른 꼭짓점과 그 대변의 중점을 이은 직선으로 구한 값이 정답과 다르다.",
    branch: "기울기 / y절편 / 기울기와 y절편의 합",
    load: "답의 절댓값 12 이하",
    each: () =>
      sampled(KEY, 4000, (one): Args => [
        one(R),
        one(R),
        one(R),
        one(R),
        one(R),
        one(R),
        one([0, 1, 2]),
      ]),
    test: (ax, ay, bx, by, cx, cy, ask) => {
      const [A, B, C]: Pt[] = [
        [ax, ay],
        [bx, by],
        [cx, cy],
      ];
      if (bx > cx || (bx === cx && by > cy)) return "B 와 C 의 차례";
      if ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax) === 0)
        return "세 점이 한 직선 위";
      const l = median(A, B, C);
      if (!l) return "직선이 x=c 꼴";
      // 변 BC 의 중점이 y축 위면 y절편은 그 중점의 y좌표라 A 의 좌표가 답에 안 든다.
      if (ask === 1 && bx + cx === 0) return "중점이 y축 위";
      const v = pick3(l, ask);
      if (close(v, 0) || denOf(v) > 6 || Math.abs(v) > 12)
        return "답이 간단하지 않다";
      for (const w of [median(B, A, C), median(C, A, B)])
        if (w && close(pick3(w, ask), v)) return "다른 꼭짓점의 직선이 같은 값";
      // 기울기를 묻는 문항은 y절편이 0 이 아니어도 된다 · y절편을 묻는 문항에서 A 가 y축 위에 있으면 답이 보인다
      return false;
    },
    twin: (ax, ay, bx, by, cx, cy) => triangleKey([ax, ay], [bx, by], [cx, cy]),
    same: (ax, ay, bx, by, cx, cy) => [
      triangleKey([ax, ay], [bx, by], [cx, cy]),
    ],
    count: 10,
  },
  make(ax, ay, bx, by, cx, cy, ask) {
    const [A, B, C]: Pt[] = [
      [ax, ay],
      [bx, by],
      [cx, cy],
    ];
    const l = median(A, B, C)!;
    const v = pick3(l, ask);
    const steps = [
      `점 $${P("A")}$를 지나는 직선 $l$이 변 $${P("BC")}$와 만나는 점을 $${P("M")}$이라 하면, 두 삼각형 $${P("ABM")}$, $${P("AMC")}$는 높이가 같으므로 넓이가 같으려면 $${seg("BM")}=${seg("MC")}$이어야 한다. 즉, 점 $${P("M")}$은 변 $${P("BC")}$의 중점이다.`,
      `점 $${P("M")}$의 좌표는 $\\left(\\dfrac{${ft(bx)}+${wr(cx)}}{2}, \\dfrac{${ft(by)}+${wr(cy)}}{2}\\right)$, 즉 $${pt(l.mx, l.my)}$이다.`,
      whole(l.mx) && whole(l.my)
        ? `직선 $l$은 두 점 $${P("A")}$, $${P("M")}$을 지나므로 기울기는 $\\dfrac{${ft(l.my)}-${wr(ay)}}{${ft(l.mx)}-${wr(ax)}}=${ft(l.m)}$이다.`
        : `직선 $l$은 두 점 $${P("A")}$, $${P("M")}$을 지나므로 $y$좌표의 차 $${ft(l.my)}-${wr(ay)}=${ft(l.my - ay)}$를 $x$좌표의 차 $${ft(l.mx)}-${wr(ax)}=${ft(l.mx - ax)}$로 나누어 기울기는 $${wr(l.my - ay)}\\div ${wr(l.mx - ax)}=${ft(l.m)}$이다.`,
    ];
    if (ask >= 1)
      steps.push(
        `직선 $l$은 $${pointLine(ax, ay, l.m)}$이므로 $x=0$을 넣으면 $y$절편은 $${ft(ay)}+${wr(l.m)}\\times ${wr(-ax)}=${ft(l.n)}$이다.`,
      );
    if (ask === 2)
      steps.push(
        `따라서 $m=${ft(l.m)}$, $n=${ft(l.n)}$이므로 $m+n=${ft(v)}$이다.`,
      );
    return {
      branch: ["기울기", "y절편", "기울기와 y절편의 합"][ask]!,
      form: ask,
      slots: [ax, ay, bx, by, cx, cy],
      answer: `$${ft(v)}$`,
      steps,
    };
  },
  check(slots, form) {
    const [ax, ay, bx, by, cx, cy] = slots.map(num);
    // 다른 길: A 와 무게중심 G 를 잇는 직선(중선)은 대변의 중점을 지난다.
    const gx = (ax + bx + cx) / 3;
    const gy = (ay + by + cy) / 3;
    if (close(gx, ax)) throw Error("직선이 x=c 꼴입니다.");
    const m = (gy - ay) / (gx - ax);
    const n = ay - m * ax;
    const v = form === 0 ? m : form === 1 ? n : m + n;
    return { answer: `$${ft(v)}$`, facts: [] };
  },
});
