/**
 * 5-3 두 점을 지나는 직선의 절편 (기본 · 객관식 · 그림 ○ 두 점 — 직선은 그리지 않는다: 그리면 절편의 자리가 보인다).
 * 설계 `high-common2-hc20105-design-20261225.md` §2.
 *
 * 판단 하나: 기울기 = (y좌표의 차)/(x좌표의 차) 를 구하고 한 점을 넣는다.
 * 막을 오해: 기울기를 (x좌표의 차)/(y좌표의 차) 로 거꾸로 구한다 — 기울기가 ±1 이 아니고 점 A 의 x좌표가 0 이 아니면 늘 다른 답이다.
 *
 * 같은 수: 평행이동 · 대칭 여덟 · 배수 · 두 점의 맞바꿈을 지운다(남는 것은 약분한 방향과 묻는 절편). 5-1 과 열쇠의 머리가
 * 다르다(주어진 것이 다르다).
 */
import { withGraph } from "../../graph";
import { seat, signSafe } from "../../more";
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
import {
  P,
  close,
  drawnOf,
  figure,
  ft,
  num,
  pick,
  planeKey,
  pointLine,
  roomy,
  sg,
  shows,
  whole,
  wr,
} from "./kit";

const KEY = "two-points";
/** A(ax, ay), B(bx, by), 묻는 것(0: y절편, 1: x절편) */
type Args = [ax: number, ay: number, bx: number, by: number, ask: number];
const R = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];

const slopeOf = (ax: number, ay: number, bx: number, by: number) =>
  (by - ay) / (bx - ax);
const cuts = (ax: number, ay: number, m: number) => ({
  Y: ay - m * ax,
  X: ax - ay / m,
});
const answerOf = (...[ax, ay, bx, by, ask]: Args) => {
  const { X, Y } = cuts(ax, ay, slopeOf(ax, ay, bx, by));
  return ask === 0 ? Y : X;
};
const sl = (ax: number, ay: number, bx: number, by: number) =>
  `\\dfrac{${ft(by)}-${wr(ay)}}{${ft(bx)}-${wr(ax)}}`;
/** 오답마다 값 · 까닭 · 그 잘못을 다른 길로 따라간 값 */
function slips(...[ax, ay, bx, by, ask]: Args) {
  const m = slopeOf(ax, ay, bx, by);
  const k = 1 / m;
  const at = (m2: number, x: number, y: number) =>
    ask === 0 ? y - m2 * x : x - y / m2;
  const { X, Y } = cuts(ax, ay, m);
  return [
    {
      v: at(k, ax, ay),
      why: `기울기를 $x$좌표의 차를 $y$좌표의 차로 나누어 $${ft(k)}$로 구하고 점 $${P("A")}$를 넣었다.`,
      again: ask === 0 ? ay + k * (0 - ax) : ax + (0 - ay) / k,
    },
    {
      v: at(-m, ax, ay),
      why: `기울기를 $\\dfrac{${ft(by)}-${wr(ay)}}{${ft(ax)}-${wr(bx)}}=${ft(-m)}$로 두 차의 순서를 다르게 빼서 구하고 점 $${P("A")}$를 넣었다.`,
      again: ask === 0 ? ay + -m * (0 - ax) : ax + (0 - ay) / -m,
    },
    {
      v: ask === 0 ? X : Y,
      why: `직선의 방정식에 ${ask === 0 ? "$y=0$" : "$x=0$"}을 넣어 ${ask === 0 ? `$x$절편 $${ft(X)}$` : `$y$절편 $${ft(Y)}$`}를 구했다.`,
      again: ask === 0 ? ax + (0 - ay) / m : ay + m * (0 - ax),
    },
    {
      v: ask === 0 ? ay - m * bx : ax - by / m,
      why:
        ask === 0
          ? `$y$절편을 구할 때 점 $${P("A")}$의 $y$좌표 $${ft(ay)}$와 점 $${P("B")}$의 $x$좌표 $${ft(bx)}$를 섞어 $${ft(ay)}-${wr(m)}\\times ${wr(bx)}$로 계산했다.`
          : `$x$절편을 구할 때 점 $${P("A")}$의 $x$좌표 $${ft(ax)}$와 점 $${P("B")}$의 $y$좌표 $${ft(by)}$를 섞어 $${ft(ax)}-\\dfrac{${ft(by)}}{${ft(m)}}$로 계산했다.`,
      again: ask === 0 ? ay + m * (0 - bx) : ax + (0 - by) / m,
    },
    {
      v: at(k, bx, by),
      why: `기울기를 $x$좌표의 차를 $y$좌표의 차로 나누어 $${ft(k)}$로 구하고 점 $${P("B")}$를 넣었다.`,
      again: ask === 0 ? by + k * (0 - bx) : bx + (0 - by) / k,
    },
  ];
}
const distinct = (...a: Args) => {
  const seen = [answerOf(...a)];
  return slips(...a).filter(
    (s) => whole(s.v * 6) && !seen.some((v) => close(v, s.v)) && seen.push(s.v),
  );
};
const keyOf = (...[ax, ay, bx, by, ask]: Args) =>
  `B:${planeKey(
    [
      [ax, ay],
      [bx, by],
    ],
    { move: true, scale: true, orders: [[0, 1], [1, 0]], tag: ask ? "x" : "y", swap: ask ? "y" : "x" },
  )}`;
/** 묻는 것을 뺀 두 점의 배치 열쇠 — 5-5 와 함께 쓴다(같은 두 점을 절편과 일반형으로 다시 묻지 않는다). */
export const pairKey = (ax: number, ay: number, bx: number, by: number) =>
  `B0:${planeKey(
    [
      [ax, ay],
      [bx, by],
    ],
    { move: true, scale: true, orders: [[0, 1], [1, 0]] },
  )}`;
export const drawing = (ax: number, ay: number, bx: number, by: number) => ({
  dots: [
    { at: [ax, ay] as Pt, name: "A" },
    { at: [bx, by] as Pt, name: "B" },
  ],
});

export const twoPoints = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "두 점을 지나는 직선의 절편",
  ability: "calculation",
  plan: "두 점의 y좌표의 차를 x좌표의 차로 나누어 기울기를 구하고, 한 점과 그 기울기로 직선의 방정식을 세워 절편을 구한다.",
  why: "두 점으로 기울기를 구하는 판단 하나와, 한 점과 기울기로 직선을 세워 절편을 구하는 계산이다.",
  concepts: [2],
  pre: [],
  bundle: "두 점",
  figure: { both: "두 점 A, B 의 좌표" },
  prompt: [
    `그림과 같이 좌표평면 위에 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$가 있다. 두 점 $${P("A")}$, $${P("B")}$를 지나는 직선의 $y$절편은?`,
    `그림과 같이 좌표평면 위에 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$가 있다. 두 점 $${P("A")}$, $${P("B")}$를 지나는 직선의 $x$절편은?`,
  ],
  args: [],
  more: {
    domain: "두 점의 좌표는 절댓값 2 이상 6 이하의 정수(그림의 이름표가 축에 붙지 않게)",
    when: "두 점의 x좌표도 y좌표도 다르다. 기울기가 ±1 이 아니다(거꾸로 구한 기울기가 같아진다). 묻는 절편이 0 이 아닌 정수이다.",
    branch: "기울기가 양수인 y절편 / 기울기가 음수인 y절편 / x절편",
    load: "절편의 절댓값 12 이하, 오답의 분모 6 이하",
    each: () =>
      pick(
        R.flatMap((ax) =>
          R.flatMap((ay) =>
            R.flatMap((bx) =>
              R.flatMap((by) => [0, 1].map((ask): Args => [ax, ay, bx, by, ask])),
            ),
          ),
        ),
        KEY,
      ),
    test: (ax, ay, bx, by, ask) => {
      if (ax === bx || ay === by) return "두 점의 좌표가 같다";
      const m = slopeOf(ax, ay, bx, by);
      const a = answerOf(ax, ay, bx, by, ask);
      return (
        (close(Math.abs(m), 1) && "기울기가 ±1") ||
        (!whole(a) && "절편이 정수가 아니다") ||
        (close(a, 0) && "직선이 원점을 지난다") ||
        (Math.abs(a) > 12 && "절편이 크다") ||
        (distinct(ax, ay, bx, by, ask).length < 4 && "서로 다른 오답이 넷이 안 된다")
      );
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a), pairKey(a[0], a[1], a[2], a[3])],
    count: 10,
    audit(...a) {
      const [ax, ay, bx, by, ask] = a;
      const m = slopeOf(ax, ay, bx, by);
      // 다른 길: 점 B 를 넣어도 같은 절편
      const viaB = ask === 0 ? by - m * bx : bx - by / m;
      if (!close(viaB, answerOf(...a))) return "점 B 로 구한 절편이 정답과 다르다";
      for (const s of slips(...a))
        if (!close(s.v, s.again))
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
      if (close(slips(...a)[0].v, answerOf(...a)))
        return "기울기를 거꾸로 구해도 같은 절편";
      return false;
    },
  },
  make(ax, ay, bx, by, ask) {
    const m = slopeOf(ax, ay, bx, by);
    const a = answerOf(ax, ay, bx, by, ask);
    const wrong: Wrong[] = distinct(ax, ay, bx, by, ask).map((s) => [ft(s.v), s.why]);
    const line = pointLine(ax, ay, m);
    const last =
      ask === 0
        ? `$y$절편은 $x=0$일 때의 $y$의 값이므로 $y=${ft(ay)}+${wr(m)}\\times ${wr(-ax)}=${ft(a)}$이다.`
        : `$x$절편은 $y=0$일 때의 $x$의 값이므로 $${ft(-ay)}=${ft(m)}(x${sg(-ax)})$에서 $x${sg(-ax)}=${ft(-ay / m)}$, $x=${ft(a)}$이다.`;
    return signSafe(
      {
        branch: ask === 1 ? "x절편" : m > 0 ? "기울기가 양수인 y절편" : "기울기가 음수인 y절편",
        form: ask,
        slots: [ax, ay, bx, by],
        answer: `$${ft(a)}$`,
        steps: [
          `두 점 $${P("A")}$, $${P("B")}$를 지나는 직선의 기울기는 $${sl(ax, ay, bx, by)}=${ft(m)}$이다.`,
          `점 $${P("A")}(${ft(ax)}, ${ft(ay)})$를 지나고 기울기가 $${ft(m)}$인 직선이므로 $${line}$이다.`,
          last,
        ],
        wrong,
        figure: figure(drawing(ax, ay, bx, by)),
      },
      seat([ax, ay, bx, by, ask]),
    );
  },
  check(slots, form, _c, g) {
    const [ax, ay, bx, by] = slots.map(num);
    if (ax === bx) throw Error("두 점의 x좌표가 같습니다.");
    if (!shows(g, drawing(ax, ay, bx, by).dots)) throw Error("그림에 두 점이 없습니다.");
    // 다른 길: y=px+q 에 두 점을 넣은 연립방정식을 푼다.
    const p = (by - ay) / (bx - ax);
    const q = (ay * bx - by * ax) / (bx - ax);
    const v = form === 0 ? q : -q / p;
    return withGraph({ answer: `$${ft(v)}$`, facts: [] }, drawnOf(drawing(ax, ay, bx, by)));
  },
});
