/**
 * 5-10 x절편 · y절편이 주어진 직선 위의 점 (기본 · 객관식 · 그림 없음). 설계 §2.
 *
 * 판단 하나: x절편이 a, y절편이 b(a·b ≠ 0)인 직선은 x/a + y/b = 1 이다. 지나는 점의 한 좌표를 넣어 다른 좌표를 구한다.
 * 막을 오해: 두 절편을 맞바꾸어 x/b + y/a = 1 로 세운다 — |a| ≠ |b| 이고 점이 축 위에 있지 않으면 늘 다른 답이다(`test`).
 *
 * 같은 수: 두 절편의 점 (a, 0) · (0, b) 와 지나는 점의 배치(원점을 고정한 대칭 여덟 · 배수). x ↔ y 를 맞바꾸면
 * y좌표를 묻는 문항이 x좌표를 묻는 문항이 된다(열쇠의 꼬리).
 */
import { seat, signSafe } from "../../more";
import { spec, type Wrong } from "../../spec";
import { close, denOf, ft, num, pick, planeKey, side, survivors, whole, wr } from "./kit";

const KEY = "intercept-form";
/** x절편 a, y절편 b, 지나는 점의 아는 좌표 t, 묻는 것(0: y좌표 · 1: x좌표) */
type Args = [a: number, b: number, t: number, ask: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];

/** `\dfrac{v}{d}` 의 글(분모가 음수면 앞에 −, 분모가 ±1 이면 분수 없이) */
export function over(v: string, d: number): string {
  const sign = d < 0 ? "-" : "";
  return Math.abs(d) === 1 ? `${sign}${v}` : `${sign}\\dfrac{${v}}{${Math.abs(d)}}`;
}
/** 절편형 `\dfrac{x}{a}+\dfrac{y}{b}=1` 의 글 */
export function form(a: number, b: number): string {
  const fy = over("y", b);
  return `${over("x", a)}${fy.startsWith("-") ? fy : `+${fy}`}=1`;
}
export const answerOf = (...[a, b, t, ask]: Args) =>
  ask === 0 ? b * (1 - t / a) : a * (1 - t / b);
/** 오답마다 값 · 까닭 · 그 잘못을 다른 길로 따라간 값 */
function slips(...[a, b, t, ask]: Args) {
  // ask 0: 점 (t, k) · ask 1: 점 (k, t)
  if (ask === 0)
    return [
      {
        v: a * (1 - t / b),
        why: `두 절편을 맞바꾸어 직선의 방정식을 $${form(b, a)}$로 세웠다.`,
        again: (0 - a) / b * t + a,
      },
      {
        v: b + (b / a) * t,
        why: `두 절편으로 기울기를 구할 때 부호를 바꾸지 않아 $${ft(b / a)}$로 놓았다.`,
        again: b * (1 + t / a),
      },
      {
        // 기울기 −(y절편)/(x절편) = −b/a 의 분자와 분모를 바꾸면 −a/b (첫 묶음 검토 1: «x절편을 y절편으로 나누어»는 a/b 라 부호가 반대였다)
        v: b - (a / b) * t,
        why: `두 절편으로 구한 기울기 $${ft(-b / a)}$의 분자와 분모를 바꾸어 기울기를 $${ft(-a / b)}$로 놓았다.`,
        again: b + (-a / b) * t,
      },
      {
        v: (1 - a * t) / b,
        why: `직선의 방정식을 $${a === 1 ? "" : a === -1 ? "-" : a}x${b < 0 ? "-" : "+"}${Math.abs(b) === 1 ? "" : Math.abs(b)}y=1$로 세웠다.`,
        again: (1 - t * a) / b,
      },
      {
        v: 1 - t / a,
        why: `$x=${ft(t)}$를 넣은 식 $${over("k", b)}=${ft(1 - t / a)}$에서 양변에 $${ft(b)}$를 곱하지 않았다.`,
        again: (a - t) / a,
      },
    ];
  return [
    {
      v: b * (1 - t / a),
      why: `두 절편을 맞바꾸어 직선의 방정식을 $${form(b, a)}$로 세웠다.`,
      again: (a - t) * (b / a),
    },
    {
      v: a * (t / b - 1),
      why: `두 절편으로 기울기를 구할 때 부호를 바꾸지 않아 $${ft(b / a)}$로 놓았다.`,
      again: (t - b) / (b / a),
    },
    {
      v: ((b - t) * b) / a,
      why: `두 절편으로 구한 기울기 $${ft(-b / a)}$의 분자와 분모를 바꾸어 기울기를 $${ft(-a / b)}$로 놓았다.`,
      again: (t - b) / (-a / b),
    },
    {
      v: (1 - b * t) / a,
      why: `직선의 방정식을 $${a === 1 ? "" : a === -1 ? "-" : a}x${b < 0 ? "-" : "+"}${Math.abs(b) === 1 ? "" : Math.abs(b)}y=1$로 세웠다.`,
      again: (1 - t * b) / a,
    },
    {
      v: 1 - t / b,
      why: `$y=${ft(t)}$를 넣은 식 $${over("k", a)}=${ft(1 - t / b)}$에서 양변에 $${ft(a)}$를 곱하지 않았다.`,
      again: (b - t) / b,
    },
  ];
}
const distinct = (...args: Args) => {
  const seen = [answerOf(...args)];
  return slips(...args).filter(
    (s) => denOf(s.v) <= 6 && !seen.some((v) => close(v, s.v)) && seen.push(s.v),
  );
};
/** 5-11 도 이 열쇠를 함께 쓴다 — 두 절편과 구할 점이 같으면 «절편을 거꾸로 구하는» 판단만 더한 같은 계산이다. */
export const keyOf = (...[a, b, t, ask]: Args) => {
  const k = answerOf(a, b, t, ask);
  const p = ask === 0 ? [t, k] : [k, t];
  return `D:${planeKey(
    [
      [a, 0],
      [0, b],
      [p[0], p[1]],
    ],
    // x ↔ y 를 맞바꾸면 x절편의 점이 y절편의 점이 되므로 두 절편의 점의 차례도 함께 바꾼다(첫 묶음 검토 4 — 2 와 9 가 같았다).
    { scale: true, orders: [[0, 1, 2], [1, 0, 2]], tag: ask ? "x" : "y", swap: ask ? "y" : "x" },
  )}`;
};
/** 아는 좌표가 그 절편의 부호만 바꾼 수인 꼴: 우변이 늘 2 이고 답이 다른 절편의 2배가 된다(첫 묶음 검토 5 — 두 문항까지) */
const mirrored = (...[a, b, t, ask]: Args) => t === -(ask === 0 ? a : b);
/** 방향만 보고 지울 때 답일 수 있는 값: 두 절편의 점 (0, b) → (a, 0) 을 잇는 매개변수의 칸이 같다 */
const keepOf =
  (...[a, b, t, ask]: Args) =>
  (v: number) =>
    ask === 0 ? side(1 - v / b) === side(t / a) : side(v / a) === side(1 - t / b);
function build(...[a, b, t, ask]: Args) {
  const k = answerOf(a, b, t, ask);
  const wrong: Wrong[] = distinct(a, b, t, ask).map((s) => [ft(s.v), s.why]);
  const put =
    ask === 0
      ? `$x=${ft(t)}$, $y=k$를 넣으면 $${over("k", b)}=1-${wr(t / a)}=${ft(1 - t / a)}$이므로 $k=${ft(k)}$이다.`
      : `$x=k$, $y=${ft(t)}$를 넣으면 $${over("k", a)}=1-${wr(t / b)}=${ft(1 - t / b)}$이므로 $k=${ft(k)}$이다.`;
  return signSafe(
    {
      branch: ask === 0 ? "y좌표를 구함" : "x좌표를 구함",
      form: ask,
      slots: [a, b, t],
      answer: `$${ft(k)}$`,
      steps: [
        `$x$절편이 $${ft(a)}$이고 $y$절편이 $${ft(b)}$인 직선의 방정식은 $${form(a, b)}$이다.`,
        put,
      ],
      wrong,
    },
    seat([a, b, t, ask]),
  );
}

export const interceptForm = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "x절편과 y절편이 주어진 직선 위의 점",
  ability: "calculation",
  plan: "x절편이 a, y절편이 b인 직선의 방정식 x/a + y/b = 1에 아는 좌표를 넣어 모르는 좌표를 구한다.",
  why: "두 절편으로 직선의 방정식을 세우는 판단 하나에, 한 좌표를 넣어 일차방정식을 푸는 계산이다.",
  concepts: [3],
  pre: [],
  bundle: "두 절편",
  prompt: [
    `$x$절편이 $@$이고 $y$절편이 $@$인 직선이 점 $(@, k)$를 지날 때, $k$의 값은?`,
    `$x$절편이 $@$이고 $y$절편이 $@$인 직선이 점 $(k, @)$를 지날 때, $k$의 값은?`,
  ],
  args: [],
  more: {
    domain: "두 절편은 0 이 아닌 -6 ~ 6 의 정수, 아는 좌표는 0 이 아닌 -6 ~ 6 의 정수",
    when: "두 절편의 절댓값이 다르다(맞바꾸어도 같아지지 않게). 지나는 점이 축 위에 있지 않다(k ≠ 0, 아는 좌표가 절편과 다르다). k 는 정수이다. 서로 다른 오답이 넷이다(분모 6 이하).",
    branch: "y좌표를 구함 / x좌표를 구함",
    load: "|k| ≤ 12",
    each: () =>
      pick(
        R.flatMap((a) =>
          R.flatMap((b) => R.flatMap((t) => [0, 1].map((ask): Args => [a, b, t, ask]))),
        ),
        KEY,
      ),
    test: (...args) => {
      const [a, b, t, ask] = args;
      const k = answerOf(...args);
      return (
        (Math.abs(a) === Math.abs(b) && "두 절편의 절댓값이 같다") ||
        (t === (ask === 0 ? a : b) && "점이 축 위에 있다") ||
        (!whole(k) && "k 가 정수가 아니다") ||
        (close(k, 0) && "점이 축 위에 있다") ||
        (Math.abs(k) > 12 && "k 가 크다") ||
        (distinct(...args).length < 4 && "서로 다른 오답이 넷이 안 된다") ||
        // 보기 규칙 가: 직선이 가는 쪽만 보고 지워도 정답을 포함해 둘 이상이 남는다(첫 묶음 검토 11).
        (survivors(build(...args), keepOf(...args)) < 2 && "방향만 보면 정답 하나가 남는다")
      );
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a), ...(mirrored(...a) ? [`Dneg:${a[3]}`] : [])],
    count: 10,
    audit(...args) {
      const [a, b, t, ask] = args;
      const k = answerOf(...args);
      // 다른 길: 두 절편의 점 (a, 0), (0, b) 로 기울기 −b/a 를 구해 y = −(b/a)x + b 에 넣는다.
      const alt = ask === 0 ? (-b / a) * t + b : (t - b) / (-b / a);
      if (!close(alt, k)) return "기울기로 구한 값이 정답과 다르다";
      for (const s of slips(...args))
        if (!close(s.v, s.again)) return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
      if (close(slips(...args)[0].v, k)) return "두 절편을 맞바꿔도 같은 값";
      return false;
    },
  },
  make: build,
  check([sa, sb, st], ask) {
    const [a, b, t] = [num(sa), num(sb), num(st)];
    if (close(a, 0) || close(b, 0)) throw Error("절편이 0 입니다.");
    // 다른 길: 두 점 (a, 0), (0, b) 를 지나는 직선 bx + ay = ab 에 넣는다.
    const k = ask === 0 ? (a * b - b * t) / a : (a * b - a * t) / b;
    return { answer: `$${ft(k)}$`, facts: [] };
  },
});
