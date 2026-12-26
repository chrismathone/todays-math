/**
 * 응용 · 단답형(fix305a 3 — 기본에서 올림) — g(x)=ax+b 와 (g∘h)(x)=(이차식)에서 h 의 그래프의 꼭짓점 (p, q)의 p+q.
 * 결정적인 판단: (g∘h)(x)=a·h(x)+b 이므로 주어진 식을 h(x)에 대하여 풀어 h(x)=(f(x)−b)/a 를 얻는다 — 바깥 g 를
 * 되돌리는 것이지 g 를 한 번 더 씌우는 것이 아니다.
 * 묶음 «안쪽 · 바깥쪽 함수 구하기»에 더하는 판단: 바깥 함수를 풀어 안쪽 함수를 얻는다(유형 1 은 안쪽을 치환한다).
 * 흔한 오해(test): h 를 주어진 식 그대로 봄 · h(x)=a·f(x)+b 로 씌움 · b 의 부호를 바꾸어 h(x)=(f(x)+b)/a.
 * 대안: 주어진 식의 꼭짓점의 x 좌표가 h 의 것과 같으므로 p 를 먼저 구하고 q=(f(p)−b)/a.
 */
import {
  coef,
  E,
  eq,
  int,
  n as num,
  need,
  plus,
  put,
  res,
  times,
} from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { C, cf, linText, sgn, shift, steady, wrap } from "./kit";

const VERTEX = "m3-04-01-c15";

/** g 의 a, b 와 h(x)=α(x−m)²+k 의 α, m, k */
type A = [a: number, b: number, alpha: number, m: number, k: number];

/** h(x)=α(x−m)²+k 를 펼친 식 */
const hOf = (alpha: number, m: number, k: number) =>
  C([alpha, -2 * alpha * m, alpha * m * m + k]);
function build(a: number, b: number, alpha: number, m: number, k: number) {
  const h = hOf(alpha, m, k);
  const f = h.times(a).plus(b);
  return { h, f, slots: [linText(a, b), f.tex] };
}
/** 인쇄된 g 와 주어진 식으로 h 를 다시 구하고 꼭짓점을 찾는다. */
function solveSlots(slots: readonly string[]) {
  const g = E(slots[0]);
  const a = int(coef(g, "x", 1));
  const b = int(coef(g, "x", 0));
  need(a !== 0 && a !== 1, "g 의 기울기");
  const h = times(plus(E(slots[1]), num(-b)), num(1, a));
  const [h2, h1] = [2, 1].map((e) => int(coef(h, "x", e)));
  need(h2 !== 0 && h1 % (2 * h2) === 0, "꼭짓점이 정수가 아니다");
  const p = -h1 / (2 * h2);
  const q = int(put(h, "x", p));
  return { h, p, q, ans: p + q };
}

export const outerLinear = spec<A>({
  key: "inner-quadratic-from-outer-linear",
  format: "단답형",
  difficulty: "응용",
  title: "바깥 함수가 일차함수인 합성에서 구하는 안쪽 이차함수",
  ability: "understanding",
  plan: "(g∘h)(x)=a·h(x)+b 로 고쳐 주어진 식과 같게 놓고 h(x)에 대하여 푼 뒤, 완전제곱식으로 고쳐 꼭짓점을 읽는다.",
  why: "바깥 함수 g 를 되돌려야 안쪽 함수가 나온다 — 주어진 식에서 b 를 빼고 a 로 나눈다.",
  concepts: [2],
  pre: [VERTEX],
  bundle: "안쪽 · 바깥쪽 함수 구하기",
  prompt:
    "두 함수 $g(x)=@$, $h(x)$가 모든 실수 $x$에 대하여 $(g\\circ h)(x)=@$를 만족시킨다. 함수 $y=h(x)$의 그래프의 꼭짓점의 좌표를 $(p, q)$라 할 때, $p+q$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "a 는 2 · 3 · −2 · −3, b 는 −5 ~ 5, h(x)=α(x−m)²+k 의 α 는 1 · −1 · 2, m 은 −3 ~ 3, k 는 −5 ~ 5(b · m · k 는 0 이 아님)",
    when: "주어진 식을 그대로 h 로 본 답 · h=a·f+b 로 씌운 답 · b 의 부호를 바꾼 답이 정답과 다르다. 답이 0 이 아니다. 발문의 수를 하나 바꾸면 답이 바뀌거나 꼭짓점이 정수가 아니다.",
    branch: "g 의 기울기가 양수 / 음수",
    load: "주어진 식의 계수의 절댓값 40 이하 · 답의 절댓값 20 이하",
    each: () =>
      spread(
        grid(
          [2, 3, -2, -3],
          [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5],
          [1, -1, 2],
          [-3, -2, -1, 1, 2, 3],
          [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5],
        ),
        "h2-0305-outer-linear",
      ) as A[],
    test: (a, b, alpha, m, k) => {
      const { f, slots } = build(a, b, alpha, m, k);
      const ans = m + k;
      const fs = [0, 1, 2].map((e) => f.at("x", e).n);
      const plain = m + a * k + b; // 주어진 식을 그대로 h 로 봄
      const twice = m + a * (a * k + b) + b; // h=a·f+b
      const flip = (a * k + 2 * b) / a; // h=(f+b)/a 의 꼭짓점의 y 좌표
      return (
        (fs.some((c) => Math.abs(c) > 40) && "계수가 큼") ||
        (!ans && "답이 0") ||
        (Math.abs(ans) > 20 && "답이 큼") ||
        ([plain, twice, m + flip].includes(ans) && "오해의 답이 정답과 같음") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (t) => String(solveSlots(t).ans)) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (a, b, alpha, m, k) => `${a}|${b}|${alpha}|${m}|${k}`,
    // 안쪽 함수 h 가 같으면 g 만 바꾼 같은 문항이다.
    same: (_a, _b, alpha, m, k) => [`h2f5:outer:${alpha}|${m}|${k}`],
    count: 8,
    // 묶음에 더하는 판단: 바깥 g 를 되돌린다. 빼면 주어진 식을 그대로 h 로 보아 그 꼭짓점을 읽는다.
    drop: (a, b, _alpha, m, k) => `$${m + a * k + b}$`,
  },
  make(a, b, alpha, m, k) {
    const { h, f, slots } = build(a, b, alpha, m, k);
    return {
      branch: a > 0 ? "g 의 기울기가 양수" : "g 의 기울기가 음수",
      slots,
      answer: `$${m + k}$`,
      steps: [
        `$(g\\circ h)(x)=g(h(x))=${cf(a)}h(x)${sgn(b)}$이므로 $${cf(a)}h(x)${sgn(b)}=${f.tex}$이다.`,
        `${b > 0 ? `양변에서 $${b}$를 빼고` : `양변에 $${-b}$를 더하고`} 양변을 $${a}$로 나누면 $h(x)=${h.tex}=${cf(alpha)}(${shift(m)})^2${sgn(k)}$이다.`,
        `꼭짓점의 좌표는 $(${m}, ${k})$이므로 $p+q=${m}+${wrap(k)}=${m + k}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 g 와 주어진 식으로 h 를 다시 구해 꼭짓점을 찾는다.
    const s = solveSlots(slots.map(String));
    return res(num(s.ans), [eq("h(x)", s.h)]);
  },
});
