/**
 * 5-1 한 점과 기울기로 정한 직선의 절편 (기본 · 객관식 · 그림 없음). 설계 `high-common2-hc20105-design-20261225.md` §2.
 *
 * 판단 하나: 점 (x₁, y₁) 을 지나고 기울기가 m 인 직선은 y-y₁=m(x-x₁) 이다. y절편은 x=0, x절편은 y=0 을 넣는다.
 * 막을 오해: x₁ 의 부호를 바꾸어 y-y₁=m(x+x₁) 로 세운다 — m·x₁ ≠ 0(y절편) · x₁ ≠ 0(x절편)이면 늘 다른 답이다.
 *
 * 같은 수: 평행이동 · 원점을 고정한 대칭 여덟 · 배수를 지운다(HC20103 의 열쇠와 같은 뜻 — 남는 것은 기울기와 묻는 절편).
 * x ↔ y 를 맞바꾸면 y절편을 묻는 문항이 x절편을 묻는 문항이 된다(열쇠의 꼬리).
 */
import { seat, signSafe } from "../../more";
import { spec, type Wrong } from "../../spec";
import {
  close,
  ft,
  gcd,
  num,
  pick,
  planeKey,
  pointLine,
  sg,
  survivors,
  whole,
  wr,
  xPart,
} from "./kit";

const KEY = "point-slope";
/** 점 (x₁, y₁), 기울기 p/q, 묻는 것(0: y절편, 1: x절편) */
type Args = [x1: number, y1: number, p: number, q: number, ask: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const SLOPES: readonly (readonly [number, number])[] = [1, 2, 3].flatMap((q) =>
  [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]
    .filter((p) => gcd(p, q) === 1)
    .map((p) => [p, q] as const),
);

/** 두 절편 */
const cuts = (x1: number, y1: number, m: number) => ({
  Y: y1 - m * x1,
  X: x1 - y1 / m,
});
/** 오답마다 값 · 까닭 · 그 잘못을 다른 길로 따라간 값(`audit`) */
function slips(x1: number, y1: number, m: number, ask: number) {
  const { X, Y } = cuts(x1, y1, m);
  const line = pointLine(x1, y1, m);
  const flipX = pointLine(-x1, y1, m);
  const flipY = `y=${xPart(m, x1)}${sg(-y1)}`;
  const swapped = pointLine(y1, x1, m);
  if (ask === 0)
    return [
      {
        v: y1 + m * x1,
        why: `점의 $x$좌표의 부호를 바꾸어 직선의 방정식을 $${flipX}$로 세웠다.`,
        again: m * (0 + x1) + y1,
      },
      {
        v: -y1 - m * x1,
        // 부호를 바꾸지 않고 옮긴 것은 y좌표가 아니라 좌변의 상수항 −y₁ 이다(첫 묶음 검토 2).
        why: `$${line}$에서 좌변의 상수항 $${ft(-y1)}$의 부호를 바꾸지 않고 우변으로 옮겨 $${flipY}$로 놓았다.`,
        again: m * (0 - x1) - y1,
      },
      {
        v: X,
        why: `$${line}$에 $y=0$을 넣어 $x$절편 $${ft(X)}$를 구했다.`,
        again: x1 + (0 - y1) / m,
      },
      {
        v: x1 - m * y1,
        why: `점의 $x$좌표와 $y$좌표를 바꾸어 직선의 방정식을 $${swapped}$로 세웠다.`,
        again: x1 + m * (0 - y1),
      },
      {
        v: y1 - x1 / m,
        why: `$x$좌표의 차 $${ft(-x1)}$에 기울기 $${ft(m)}$를 곱하지 않고 나누어 $y$의 변화량으로 삼았다.`,
        again: y1 + -x1 / m,
      },
    ];
  return [
    {
      v: -x1 - y1 / m,
      why: `점의 $x$좌표의 부호를 바꾸어 직선의 방정식을 $${flipX}$로 세웠다.`,
      again: (0 - y1) / m - x1,
    },
    {
      v: x1 + y1 / m,
      why: `$${line}$에서 좌변의 상수항 $${ft(-y1)}$의 부호를 바꾸지 않고 우변으로 옮겨 $${flipY}$로 놓았다.`,
      again: x1 + (0 + y1) / m,
    },
    {
      v: x1 - m * y1,
      why: `$y=0$을 넣은 식 $${ft(-y1)}=${xPart(m, x1)}$에서 $${ft(-y1)}$를 기울기 $${ft(m)}$로 나누지 않고 곱했다.`,
      again: x1 + -y1 * m,
    },
    {
      v: Y,
      why: `$${line}$에 $x=0$을 넣어 $y$절편 $${ft(Y)}$를 구했다.`,
      again: y1 + m * (0 - x1),
    },
    {
      v: -y1 / m,
      why: `$y=0$을 넣은 뒤 $x${sg(-x1)}$의 $${ft(-x1)}$을 옮기지 않아 $x=${ft(-y1 / m)}$로 놓았다.`,
      again: (0 - y1) / m,
    },
    {
      v: y1 - x1 / m,
      why: `점의 $x$좌표와 $y$좌표를 바꾸어 직선의 방정식을 $${swapped}$로 세웠다.`,
      again: y1 + (0 - x1) / m,
    },
  ];
}
const answerOf = (x1: number, y1: number, m: number, ask: number) =>
  ask === 0 ? cuts(x1, y1, m).Y : cuts(x1, y1, m).X;
/** 정답과 다르고 서로 다른 오답(보기의 분모는 6 이하) */
const distinct = (x1: number, y1: number, m: number, ask: number) => {
  const seen = [answerOf(x1, y1, m, ask)];
  return slips(x1, y1, m, ask).filter(
    (s) => whole(s.v * 6) && !seen.some((v) => close(v, s.v)) && seen.push(s.v),
  );
};
const keyOf = (x1: number, y1: number, p: number, q: number, ask: number) =>
  `A:${planeKey(
    [
      [0, 0],
      [q, p],
    ],
    { move: true, scale: true, orders: [[0, 1], [1, 0]], tag: ask ? "x" : "y", swap: ask ? "y" : "x" },
  )}`;
/**
 * 방향만 보고 지울 때 답일 수 있는 값: 점에서 묻는 축까지 옮겨 가면 다른 좌표가 늘어나는지 줄어드는지는 기울기와 좌표의
 * 부호만으로 안다(y절편은 y₁ 보다 크다 · 작다, x절편은 x₁ 보다 크다 · 작다).
 */
const keepOf = (x1: number, y1: number, m: number, ask: number) => (v: number) => {
  const [from, to] = ask === 0 ? [y1, cuts(x1, y1, m).Y] : [x1, cuts(x1, y1, m).X];
  return Math.sign(v - from) === Math.sign(to - from);
};
function build(x1: number, y1: number, p: number, q: number, ask: number) {
  const m = p / q;
  const a = answerOf(x1, y1, m, ask);
  const wrong: Wrong[] = distinct(x1, y1, m, ask).map((s) => [ft(s.v), s.why]);
  const head = `점 $(${ft(x1)}, ${ft(y1)})$를 지나고 기울기가 $${ft(m)}$인 직선의 방정식은 $${pointLine(x1, y1, m)}$이다.`;
  const steps =
    ask === 0
      ? [
          head,
          `$y$절편은 $x=0$일 때의 $y$의 값이므로 $y=${ft(y1)}+${wr(m)}\\times ${wr(-x1)}=${ft(a)}$이다.`,
        ]
      : [
          head,
          `$x$절편은 $y=0$일 때의 $x$의 값이므로 $${ft(-y1)}=${xPart(m, x1)}$에서 $x${sg(-x1)}=${ft(-y1 / m)}$, $x=${ft(a)}$이다.`,
        ];
  return signSafe(
    {
      branch: ask === 1 ? "x절편" : q === 1 ? "기울기가 정수인 y절편" : "기울기가 분수인 y절편",
      form: ask,
      slots: [x1, y1, ft(m)],
      answer: `$${ft(a)}$`,
      steps,
      wrong,
    },
    seat([x1, y1, p, q, ask]),
  );
}

export const pointSlope = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "한 점과 기울기로 정한 직선의 절편",
  ability: "calculation",
  plan: "점 (x₁, y₁)을 지나고 기울기가 m인 직선 y-y₁=m(x-x₁)에 x=0(y절편) 또는 y=0(x절편)을 넣는다.",
  why: "한 점과 기울기로 직선의 방정식을 한 번 세우고, 절편을 구하려고 한 좌표에 0을 넣는다.",
  concepts: [1],
  pre: [],
  bundle: "한 점과 기울기",
  prompt: [
    `점 $(@, @)$를 지나고 기울기가 $@$인 직선의 $y$절편은?`,
    `점 $(@, @)$를 지나고 기울기가 $@$인 직선의 $x$절편은?`,
  ],
  args: [],
  more: {
    domain:
      "점의 두 좌표는 0 이 아닌 -6 ~ 6 의 정수, 기울기는 분모 3 이하 · 분자 절댓값 5 이하의 0 이 아닌 유리수(x절편은 정수만)",
    when: "묻는 절편이 0 이 아닌 정수이다. 오답 넷이 서로 다르고 정답과도 다르다(보기의 분모는 6 이하).",
    branch: "기울기가 정수인 y절편 / 기울기가 분수인 y절편 / x절편",
    load: "절편의 절댓값 12 이하",
    each: () =>
      pick(
        R.flatMap((x1) =>
          R.flatMap((y1) =>
            SLOPES.flatMap(([p, q]) =>
              [0, 1].map((ask): Args => [x1, y1, p, q, ask]),
            ),
          ),
        ),
        KEY,
      ),
    test: (x1, y1, p, q, ask) => {
      const m = p / q;
      const a = answerOf(x1, y1, m, ask);
      return (
        (!whole(a) && "절편이 정수가 아니다") ||
        (close(a, 0) && "직선이 원점을 지난다") ||
        (Math.abs(a) > 12 && "절편이 크다") ||
        (ask === 1 && q !== 1 && "x절편은 기울기가 정수인 것만") ||
        // 기울기가 ±1 이면 기울기를 뒤집어도 정답이 나와 그 오해를 못 가른다(첫 묶음 검토 10).
        (close(Math.abs(m), 1) && "기울기가 ±1") ||
        (distinct(x1, y1, m, ask).length < 4 && "서로 다른 오답이 넷이 안 된다") ||
        // 보기 규칙 가: 직선이 가는 쪽만 보고 지워도 정답을 포함해 둘 이상이 남는다(첫 묶음 검토 11).
        (survivors(build(x1, y1, p, q, ask), keepOf(x1, y1, m, ask)) < 2 &&
          "방향만 보면 정답 하나가 남는다")
      );
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    count: 10,
    audit(x1, y1, p, q, ask) {
      const m = p / q;
      // 다른 길: x 가 x₁ 에서 0 으로 변하면 y 는 m·(0-x₁) 만큼(y절편) · y 가 y₁ 에서 0 으로 변하면 x 는 (0-y₁)/m 만큼(x절편)
      const alt = ask === 0 ? y1 + m * (0 - x1) : x1 + (0 - y1) / m;
      if (!close(alt, answerOf(x1, y1, m, ask)))
        return "다른 길로 구한 절편이 정답과 다르다";
      for (const s of slips(x1, y1, m, ask))
        if (!close(s.v, s.again))
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
      if (close(slips(x1, y1, m, ask)[0].v, answerOf(x1, y1, m, ask)))
        return "부호를 바꾼 직선이 같은 절편을 낸다";
      return false;
    },
  },
  make: build,
  check([sx, sy, sm], form) {
    const [x1, y1, m] = [num(sx), num(sy), num(sm)];
    if (close(m, 0)) throw Error("기울기가 0 입니다.");
    // 다른 길: 직선을 y=mx+b 로 놓고 점을 넣어 b 를 구한다.
    const b = y1 - m * x1;
    return { answer: `$${ft(form === 0 ? b : -b / m)}$`, facts: [] };
  },
});
