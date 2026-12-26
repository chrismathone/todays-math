/**
 * 7-11 선분의 수직이등분선의 절편 (응용 · 단답형 · 그림 없음). 설계 §2 #7-11. 중점 · 수직인 기울기 · 직선의 식 · 절편을
 * 차례로 구하므로 응용이다(재검토 HC20107a-8).
 *
 * 묶음 D «수직이등분선». 판단: 수직이등분선은 선분의 중점을 지나고 선분과 수직(기울기의 곱 −1)이다.
 * 막을 오해: 중점 대신 한 끝점을 지나게 함(그대로 풀면 정답과 다르다 — 모든 문항에서 거른다). 수직인 기울기의 부호를
 * 바꾸지 않은 답 · 선분의 기울기를 그대로 쓴 답도 정답과 다르게 거른다.
 * 갈래: 수직이등분선의 기울기 정수 · 분수 · 선분이 축에 나란함(수직이등분선이 x=k · y=k 꼴) × 묻는 것 y절편 · x절편.
 * 같은 수: 두 끝점의 좌표의 차 |dx|, |dy| 의 짝(머리 `pb:`) — 맞바꿈 · 축 대칭 · 평행이동을 지운다(재검토 HC20107a-4:
 * 옮기면 절편의 수는 달라도 중점과 기울기를 구하는 셈이 같다).
 */
import { int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { sgn } from "../../mp";
import { fr, frw, guard, isInt, P, r, wr, yForm, type R } from "./kit";

const KEY = "bisector-intercept";
type Args = [form: number, x1: number, y1: number, x2: number, y2: number];

function partsOf(...x: Args) {
  const [form, x1, y1, x2, y2] = x;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const axis = dx === 0 || dy === 0;
  // 수직이등분선: dx(x−mx)+dy(y−my)=0
  const at = (px: number, py: number, kx: number, ky: number): R | null =>
    form === 0
      ? ky === 0
        ? null
        : r(ky * py + kx * px, ky)
      : kx === 0
        ? null
        : r(kx * px + ky * py, kx);
  const ans = at(mx, my, dx, dy);
  // 흔한 잘못: 한 끝점 A 를 지남 · 수직인 기울기의 부호를 안 바꿈(dx, −dy) · 선분의 기울기 그대로(−dy, dx)
  const wrongs = [at(x1, y1, dx, dy), at(mx, my, -dx, dy), at(mx, my, -dy, dx)];
  const k = dx === 0 ? null : r(dy, dx);
  const m = dy === 0 ? null : r(-dx, dy);
  return { form, x1, y1, x2, y2, dx, dy, mx, my, axis, ans, wrongs, k, m };
}
const keyOf = (...x: Args) => {
  const [, x1, y1, x2, y2] = x;
  const [lo, hi] = [Math.abs(x2 - x1), Math.abs(y2 - y1)].sort((s, t) => s - t);
  return `pb:${lo}:${hi}`;
};
/** 재검토 HC20107a 까지의 열(앞 판의 고른 차례). 35 를 빼고 37 · 40 의 끝점을 바꾸었다(겹침). 37 은 검토의 A(6, 5), B(0, 3) 이 «0 을 더함» 거름에 걸려 (−1, 1) 만큼 옮겼다. */
const PIN: readonly Args[] = [
  [1, 4, 1, -4, 3],
  [1, -3, -5, -1, -5],
  [0, -1, 4, -5, 2],
  [1, 4, 5, -6, -1],
  [0, -4, 6, -6, -6],
  [0, 5, 6, -1, 4],
  [1, -5, 3, 5, -5],
  [0, -5, -5, -5, 1],
  [0, -4, -6, -2, 4],
];
/** m(x−c) 의 글 — m 이 ±1 이면 1 을 지우고, c 가 0 이면 괄호 없이 */
function times(m: R, c: number) {
  const inner = c === 0 ? "x" : `(x${sgn(-c)})`;
  if (m[0] === m[1]) return inner;
  if (m[0] === -m[1]) return `-${inner}`;
  return `${fr(m)}${inner}`;
}

export const bisectorIntercept = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "선분의 수직이등분선의 절편",
  ability: "calculation",
  plan: "선분의 중점과 선분의 기울기를 구하고, 중점을 지나며 기울기의 곱이 −1 인 직선을 세워 절편을 읽는다.",
  why: "수직이등분선은 «중점을 지남»과 «선분에 수직»의 두 조건으로 정해진다.",
  concepts: [4, 2],
  pre: ["HC20103", "HC20105"],
  bundle: "수직이등분선",
  prompt: ["y", "x"].map(
    (v) =>
      `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 선분 $\\overline{${P("AB")}}$의 수직이등분선의 $${v}$절편을 구하시오.`,
  ),
  args: [],
  more: {
    domain: "끝점의 좌표는 -6 ~ 6 의 정수, 중점의 좌표는 정수",
    when: "묻는 절편이 있다. 한 끝점을 지나게 한 답 · 수직인 기울기의 부호를 안 바꾼 답 · 선분의 기울기를 그대로 쓴 답이 정답과 다르다. 축에 나란하지 않으면 중점이 축 위에 있지 않다.",
    branch: "기울기 정수 · 분수 · 선분이 축에 나란함 × y절편 · x절편",
    load: "답의 분모는 6 이하",
    each: () => PIN,
    test: (...x) => {
      const s = partsOf(...x);
      if (s.dx === 0 && s.dy === 0) return "두 점이 같다";
      if (!Number.isInteger(s.mx) || !Number.isInteger(s.my))
        return "중점이 정수가 아니다";
      if (!s.ans) return "묻는 절편이 없다";
      if (s.ans[1] > 6) return "분모가 크다";
      if (s.ans[0] === 0) return "절편이 0 이다";
      if (s.axis && (s.form === 0 ? s.dx !== 0 : s.dy !== 0))
        return "축에 나란한데 묻는 절편이 중점의 좌표가 아니다";
      if (!s.axis && (s.form === 0 ? s.mx === 0 : s.my === 0))
        return "중점이 축 위에 있다";
      // 축에 나란하면 기울기가 없어 부호의 잘못이 없다 — 한 끝점을 지나게 한 잘못만 견준다
      for (const w of s.axis ? s.wrongs.slice(0, 1) : s.wrongs)
        if (w && w[0] === s.ans[0] && w[1] === s.ans[1])
          return "흔한 잘못의 답이 정답과 같다";
      if (s.dx !== 0 && s.dy !== 0 && Math.abs(s.dx) === Math.abs(s.dy))
        return "기울기가 ±1 이다";
      return false;
    },
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 9,
    // 묶음의 판단 «중점을 지남»을 빼고 한 끝점을 지나게 하면 다른 절편이 된다
    drop: (...x) => {
      const w = partsOf(...x).wrongs[0];
      return w ? `$${fr(w)}$` : "없음";
    },
  },
  make(...x) {
    const s = partsOf(...x);
    const { form, x1, y1, x2, y2, mx, my } = s;
    const mid = `선분 $${P("AB")}$의 중점의 $x$좌표는 $\\dfrac{${x1}+${wr(x2)}}{2}=${mx}$, $y$좌표는 $\\dfrac{${y1}+${wr(y2)}}{2}=${my}$이다.`;
    const v = form === 0 ? "y" : "x";
    let steps: string[];
    let branch: string;
    if (s.axis) {
      branch = "선분이 축에 나란함";
      steps =
        s.dy === 0
          ? [
              mid,
              `두 점의 $y$좌표가 같으므로 선분 $${P("AB")}$는 $x$축에 평행하다.`,
              `수직이등분선은 중점을 지나고 $x$축에 수직이므로 직선 $x=${mx}$이다.`,
              `따라서 구하는 $x$절편은 $${mx}$이다.`,
            ]
          : [
              mid,
              `두 점의 $x$좌표가 같으므로 선분 $${P("AB")}$는 $y$축에 평행하다.`,
              `수직이등분선은 중점을 지나고 $y$축에 수직이므로 직선 $y=${my}$이다.`,
              `따라서 구하는 $y$절편은 $${my}$이다.`,
            ];
    } else {
      const k = s.k!;
      const m = s.m!;
      branch = isInt(m) ? "기울기 정수" : "기울기 분수";
      const yInt = r(my * m[1] - m[0] * mx, m[1]);
      steps = [
        mid,
        `직선 $${P("AB")}$의 기울기는 $\\dfrac{${y2}-${wr(y1)}}{${x2}-${wr(x1)}}=${fr(k)}$이므로, 수직이등분선의 기울기를 $m$이라 하면 $${frw(k)}\\times m=-1$에서 $m=${fr(m)}$이다.`,
        `수직이등분선은 중점 $(${mx}, ${my})$를 지나므로 $y${my === 0 ? "" : sgn(-my)}=${times(m, mx)}$, 곧 $${yForm(m, yInt)}$이다.`,
        form === 0
          ? `따라서 구하는 $y$절편은 $${fr(s.ans!)}$이다.`
          : `$y=0$을 넣어 풀면 $x=${fr(s.ans!)}$이므로 구하는 $x$절편은 $${fr(s.ans!)}$이다.`,
      ];
    }
    return guard({
      branch: `${branch} · ${v}절편`,
      form,
      slots: [x1, y1, x2, y2],
      answer: `$${fr(s.ans!)}$`,
      steps,
    });
  },
  check(slots, form) {
    const [x1, y1, x2, y2] = slots.map(int) as [number, number, number, number];
    // 다른 길: 수직이등분선 위의 점은 두 끝점에서 거리가 같다 — 축 위의 점 (0, t) 또는 (t, 0) 으로 t 를 푼다
    const top = x1 * x1 + y1 * y1 - x2 * x2 - y2 * y2;
    const bottom = form === 0 ? 2 * (y1 - y2) : 2 * (x1 - x2);
    need(bottom !== 0, "묻는 절편이 없습니다.");
    const facts = [n((x1 + x2) / 2), n((y1 + y2) / 2)];
    if (x1 !== x2 && y1 !== y2)
      facts.push(n(y2 - y1, x2 - x1), n(x1 - x2, y2 - y1));
    return res(n(top, bottom), ...facts.map((f) => [f]));
  },
});
