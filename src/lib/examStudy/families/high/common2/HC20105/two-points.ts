/**
 * 5-3 두 점을 지나는 직선의 절편 (기본 · 객관식 · 그림 ○ 두 점 — 직선은 그리지 않는다: 그리면 절편의 자리가 보인다).
 * 설계 `high-common2-hc20105-design-20261225.md` §2.
 *
 * 판단 하나: 기울기 = (y좌표의 차)/(x좌표의 차) 를 구하고 한 점을 넣는다.
 * 막을 오해: 기울기를 (x좌표의 차)/(y좌표의 차) 로 거꾸로 구한다 — 기울기가 ±1 이 아니고 점 A 의 x좌표가 0 이 아니면 늘 다른 답이다.
 *
 * 같은 수: 평행이동 · 대칭 여덟 · 배수 · 두 점의 맞바꿈을 지운다(남는 것은 약분한 방향과 묻는 절편). 5-1 과 열쇠의 머리가
 * 다르다(주어진 것이 다르다). 한 점과 다른 점의 한 좌표가 같은 두 문항(한 좌표만 다르다)도 함께 두지 않는다.
 *
 * 첫 묶음 검토의 반영: 두 점의 좌표는 그림에서만 읽는다(7 — 발문에 좌표가 있으면 그림이 하는 일이 없다). 해설의 첫 문장에
 * 읽은 좌표를 적고, 검산은 그림에서 읽은 두 점으로 한다. 두 x좌표(y절편) · 두 y좌표(x절편)가 부호만 다르면 기울기 없이
 * 평균으로 답이 나와 두지 않는다(9). 직선이 가는 쪽만 보고 지워도 정답을 포함해 셋 이상이 남는다(11).
 */
import { withGraph, type Graph } from "../../graph";
import { seat, signSafe } from "../../more";
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
import {
  P,
  close,
  denOf,
  drawnOf,
  figure,
  ft,
  pick,
  planeKey,
  pointLine,
  roomy,
  sg,
  shows,
  side,
  survivors,
  whole,
  wr,
} from "./kit";

const KEY = "two-points";
/** A(ax, ay), B(bx, by), 묻는 것(0: y절편, 1: x절편) */
type Args = [ax: number, ay: number, bx: number, by: number, ask: number];
const R = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
/**
 * 첫 묶음 검토가 통과로 본 두 문항(검토 번호 25 · 26)의 수 — 후보의 맨 앞에 두고, 두 점의 이름만 바꾼 꼴은 거른다
 * (총괄 결정 2). 발문은 결정 7 로 좌표가 빠졌다.
 */
const KEEP: readonly Args[] = [
  [-4, 5, -6, 6, 0],
  [2, -2, 5, -4, 1],
];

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
/**
 * 5-5 가 쓰는 열쇠: 이 유형이 같은 두 점의 배치로 묻는 두 절편의 열쇠(`B:`). 5-5 가 이 둘을 «같은 수»에 넣어
 * 5-3 에서 쓴 배치를 일반형으로 다시 묻지 않는다. 5-3 안에서는 같은 배치라도 y절편과 x절편을 묻는 것은 다른 문항이다
 * (맞바꾸면 기울기가 역수가 된다) — 그래서 5-3 은 `pairKey` 를 «같은 수»에 넣지 않는다.
 */
export const interceptKeys = (ax: number, ay: number, bx: number, by: number) => [
  keyOf(ax, ay, bx, by, 0),
  keyOf(ax, ay, bx, by, 1),
];
/** 묻는 것을 뺀 두 점의 배치 열쇠 — 5-5 의 문항끼리 견준다. */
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
function build(ax: number, ay: number, bx: number, by: number, ask: number) {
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
      slots: [],
      answer: `$${ft(a)}$`,
      steps: [
        readLine(ax, ay, bx, by),
        `두 점 $${P("A")}$, $${P("B")}$를 지나는 직선의 기울기는 $${sl(ax, ay, bx, by)}=${ft(m)}$이다.`,
        `점 $${P("A")}$를 지나고 기울기가 $${ft(m)}$인 직선이므로 $${line}$이다.`,
        last,
      ],
      wrong,
      figure: figure(drawing(ax, ay, bx, by)),
    },
    seat([ax, ay, bx, by, ask]),
  );
}
/** 그림의 이름표 거름에 걸리면 그 까닭(`build` 가 던지기 전에 `test` 에서 거른다) */
const crowd = (...a: Args): string | null => {
  try {
    figure(drawing(a[0], a[1], a[2], a[3]));
    return null;
  } catch {
    return "그림의 이름표가 붐빈다";
  }
};
/** 한 좌표만 다른 두 문항을 함께 두지 않는 열쇠: 한 점 전체와 다른 점의 한 좌표(`head` 로 유형마다 따로 센다) */
export const nearKeys = (head: string, ax: number, ay: number, bx: number, by: number) => [
  `${head}:${ax},${ay}:x${bx}`,
  `${head}:${ax},${ay}:y${by}`,
  `${head}:${bx},${by}:x${ax}`,
  `${head}:${bx},${by}:y${ay}`,
];
/**
 * 그림에서 읽은 두 점 A, B. 좌표는 점선이 두 축의 적힌 수에 닿는 점(`marks`)에서, 이름은 그 자리에 붙은 이름표에서 읽는다.
 * 검산 쪽 — 발문에 좌표가 없으므로 그림이 유일한 원천이다.
 */
export function readPair(g: Graph, raw: unknown): [number, number, number, number] {
  const labels = (raw as { labels?: { text: string; at: readonly number[] }[] } | null)?.labels ?? [];
  const of = (name: string) => {
    const l = labels.find((x) => x.text === name);
    const m = l && g.marks.find(([x, y]) => close(x, l.at[0]!) && close(y, l.at[1]!));
    if (!m) throw Error(`그림에서 점 ${name} 의 좌표를 읽을 수 없습니다.`);
    return m;
  };
  if (g.marks.length !== 2) throw Error("그림에서 좌표를 읽을 수 있는 점이 둘이 아닙니다.");
  const [A, B] = [of("A"), of("B")];
  return [A[0], A[1], B[0], B[1]];
}
/** 해설의 첫 문장: 그림에서 읽은 두 점의 좌표 */
export const readLine = (ax: number, ay: number, bx: number, by: number) =>
  `그림에서 두 점의 좌표는 $${P("A")}(${ft(ax)}, ${ft(ay)})$, $${P("B")}(${ft(bx)}, ${ft(by)})$이다.`;
/** 방향만 보고 지울 때 답일 수 있는 값: 두 점을 잇는 매개변수에서 묻는 축이 놓인 칸(A 쪽 바깥 · 사이 · B 쪽 바깥)이 같다 */
const keepOf =
  (...[ax, ay, bx, by, ask]: Args) =>
  (v: number) =>
    ask === 0
      ? side((v - ay) / (by - ay)) === side((0 - ax) / (bx - ax))
      : side((v - ax) / (bx - ax)) === side((0 - ay) / (by - ay));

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
  figure: { only: "두 점 A, B 의 좌표" },
  prompt: [
    `그림과 같이 좌표평면 위에 두 점 $${P("A")}$, $${P("B")}$가 있다. 두 점 $${P("A")}$, $${P("B")}$를 지나는 직선의 $y$절편은?`,
    `그림과 같이 좌표평면 위에 두 점 $${P("A")}$, $${P("B")}$가 있다. 두 점 $${P("A")}$, $${P("B")}$를 지나는 직선의 $x$절편은?`,
  ],
  args: [],
  more: {
    domain: "두 점의 좌표는 절댓값 2 이상 6 이하의 정수(그림의 이름표가 축에 붙지 않게)",
    when: "두 점의 x좌표도 y좌표도 다르다. 기울기가 ±1 이 아니다(거꾸로 구한 기울기가 같아진다). 묻는 절편이 0 이 아니고 분모가 3 이하이다. 묻는 절편이 두 좌표의 평균이 아니다. 직선이 가는 쪽만 보고 지워도 정답을 포함해 보기 셋 이상이 남는다.",
    branch: "기울기가 양수인 y절편 / 기울기가 음수인 y절편 / x절편",
    load: "절편의 절댓값 12 이하, 오답의 분모 6 이하",
    each: () => [
      ...KEEP,
      ...pick(
        R.flatMap((ax) =>
          R.flatMap((ay) =>
            R.flatMap((bx) =>
              R.flatMap((by) => [0, 1].map((ask): Args => [ax, ay, bx, by, ask])),
            ),
          ),
        ),
        KEY,
        // 첫 묶음 검토의 거름(평균 · 방향 · 한 좌표만 다름)이 더해져 3,000 개로는 열 문항이 안 나온다.
        8000,
      ),
    ],
    test: (ax, ay, bx, by, ask) => {
      if (ax === bx || ay === by) return "두 점의 좌표가 같다";
      // 남겨 둔 문항이 늘 고르게: 그와 두 점이 같거나 열쇠가 같은 다른 후보는 거른다.
      const pair = (p: readonly number[]) => [`${p[0]},${p[1]}`, `${p[2]},${p[3]}`].sort().join(";");
      const me: Args = [ax, ay, bx, by, ask];
      if (
        KEEP.some(
          (k) =>
            !k.every((v, i) => v === me[i]) &&
            (pair(k) === pair(me) || keyOf(...k) === keyOf(...me)),
        )
      )
        return "남겨 둔 문항과 두 점이나 열쇠가 같다";
      const m = slopeOf(ax, ay, bx, by);
      const a = answerOf(ax, ay, bx, by, ask);
      return (
        (close(Math.abs(m), 1) && "기울기가 ±1") ||
        // 정수만 두면 통과하는 방향이 여덟뿐이라(평행이동을 지운 열쇠) 분모 3 이하의 분수까지 둔다.
        ((!whole(a * 6) || denOf(a) > 3) && "절편의 분모가 3 보다 크다") ||
        (close(a, 0) && "직선이 원점을 지난다") ||
        (Math.abs(a) > 12 && "절편이 크다") ||
        (ask === 0 && ax === -bx && "두 x좌표가 부호만 다르다") ||
        (ask === 1 && ay === -by && "두 y좌표가 부호만 다르다") ||
        (distinct(ax, ay, bx, by, ask).length < 4 && "서로 다른 오답이 넷이 안 된다") ||
        (crowd(ax, ay, bx, by, ask) ?? false) ||
        (survivors(build(ax, ay, bx, by, ask), keepOf(ax, ay, bx, by, ask)) < 3 &&
          "방향만 보면 남는 보기가 셋이 안 된다")
      );
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a), ...nearKeys("N3", a[0], a[1], a[2], a[3])],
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
  make: build,
  check(_slots, form, _c, g, raw) {
    const [ax, ay, bx, by] = readPair(g, raw);
    if (ax === bx) throw Error("두 점의 x좌표가 같습니다.");
    if (!shows(g, drawing(ax, ay, bx, by).dots)) throw Error("그림에 두 점이 없습니다.");
    // 다른 길: y=px+q 에 두 점을 넣은 연립방정식을 푼다.
    const p = (by - ay) / (bx - ax);
    const q = (ay * bx - by * ax) / (bx - ax);
    const v = form === 0 ? q : -q / p;
    return withGraph({ answer: `$${ft(v)}$`, facts: [] }, drawnOf(drawing(ax, ay, bx, by)));
  },
});
