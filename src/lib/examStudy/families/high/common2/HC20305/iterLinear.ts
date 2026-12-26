/**
 * 응용 · 단답형 — 일차함수 f(x)=ax+b(a 는 2 · 3 · −2)의 거듭 합성 fᴺ(c).
 * 결정적인 판단: f(p)=p 인 p 를 구하면 f(x)−p=a(x−p)이고, 합성할 때마다 x−p 에 a 가 곱해져 fⁿ(x)−p=aⁿ(x−p)이다.
 * 묶음 «거듭 합성»에 더하는 판단: 기울기가 1 이 아니어서 «a 씩 더해짐»이 아니라 p 를 중심으로 a 배씩 늘어난다(유형 6 은
 * 기울기 ±1).
 * 흔한 오해(test): aⁿ 을 an 으로 · 상수항 b 를 n 번 더함 · p 의 부호를 바꿈 · 지수를 하나 적게.
 * 대안: f², f³ 을 직접 구해 규칙을 찾거나 c 에서 N 번 따라간다.
 */
import { coef, E, eq, int, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { linText, sgn, shift, steady, wrap } from "./kit";

const VALUE = "m2-04-01-c3";
const DEF = "$f^1=f$, $f^{n+1}=f\\circ f^n$ ($n$은 자연수)";

/** f(x)=ax+b 의 a, f(p)=p 인 p, 횟수 N, 넣는 수 c (b=p(1−a)) */
type A = [a: number, p: number, N: number, c: number];

const bOf = (a: number, p: number) => p * (1 - a);
const answerOf = (a: number, p: number, N: number, c: number) =>
  p + a ** N * (c - p);
function solveSlots(slots: readonly string[]) {
  const f = E(slots[0]);
  const a = int(coef(f, "x", 1));
  const b = int(coef(f, "x", 0));
  need(a !== 1 && a !== 0 && a !== -1, "기울기");
  need(b % (1 - a) === 0, "f(p)=p 인 p 가 정수가 아니다");
  const [N, c] = [int(slots[1]), int(slots[2])];
  need(N >= 2 && N <= 12, "합성 횟수");
  let v = c;
  for (let i = 0; i < N; i++) v = a * v + b;
  return { p: b / (1 - a), ans: v };
}

export const iterLinear = spec<A>({
  key: "iterate-linear-function",
  format: "단답형",
  difficulty: "응용",
  title: "일차함수의 거듭 합성",
  ability: "reasoning",
  plan: "f(p)=p 인 p 로 f(x)−p=a(x−p)를 만들고, 합성할 때마다 a 가 곱해짐을 보아 fⁿ(x)−p=aⁿ(x−p)로 계산한다.",
  why: "기울기가 1 이 아니면 상수가 일정하게 더해지지 않는다 — p 를 기준으로 보면 x−p 가 한 번 합성할 때마다 a 배가 된다.",
  concepts: [3],
  pre: [VALUE],
  bundle: "거듭 합성",
  prompt: `함수 $f(x)=@$에 대하여 ${DEF}이라 할 때, $f^{@}(@)$의 값을 구하시오.`,
  args: [],
  more: {
    domain:
      "a 는 ±2 · ±3, f(p)=p 인 p 는 −3 ~ 3 에서 0 이 아닌 정수, N 은 a=±2 이면 4 ~ 7, a=±3 이면 3 ~ 5, c 는 −3 ~ 4 에서 p 가 아닌 정수",
    when: "aⁿ 을 an 으로 본 값 · b 를 N 번 더한 값 · p 의 부호를 바꾼 값 · 지수를 하나 적게 쓴 값이 정답과 다르다. 답이 발문의 수와 다르다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "기울기가 양수 / 음수",
    load: "답의 절댓값 1000 이하",
    each: () => {
      const out: A[] = [];
      for (const [a, p, N, c] of grid(
        // fix305a 5 로 기울기와 횟수마다 하나만 남아 −3 을 더했다
        [2, 3, -2, -3],
        [-3, -2, -1, 1, 2, 3],
        [3, 4, 5, 6, 7],
        [-3, -2, -1, 0, 1, 2, 3, 4],
      ))
        if (c !== p && (Math.abs(a) === 3 ? N <= 5 : N >= 4))
          out.push([a, p, N, c]);
      return spread(out, "h2-0305-iter-linear");
    },
    test: (a, p, N, c) => {
      const b = bOf(a, p);
      const ans = answerOf(a, p, N, c);
      const slots = [linText(a, b), String(N), String(c)];
      const misreads = [
        p + a * N * (c - p),
        a ** N * c + N * b,
        -p + a ** N * (c + p),
        p + a ** (N - 1) * (c - p),
      ];
      return (
        (Math.abs(ans) > 1000 && "답이 큼") ||
        (misreads.includes(ans) && "오해의 답이 정답과 같음") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (t) => String(solveSlots(t).ans)) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (a, p, N, c) => `${a}|${p}|${N}|${c}`,
    // f 가 같으면 넣는 수와 횟수만 바꾼 같은 문항이다 — f 마다 하나.
    // fix305a 5: f(p)=p 인 p 를 0 으로 옮기면 f 는 ax 가 된다 — 기울기와 횟수가 같으면 처음 값 · 상수만 다른 같은 문항이다(71 · 77, 75 · 79).
    same: (a, p, N) => [`h2f5:iterlin:${a}|${p}`, `h2f5:iterlinn:${a}|${N}`],
    count: 10,
    // 묶음에 더하는 판단: 기울기가 1 이 아니어서 p 를 중심으로 a 배씩 늘어난다. 빼면 유형 6 처럼 «합성할 때마다
    // 상수항이 더해진다»고 보아 aᴺc+Nb.
    drop: (a, p, N, c) => `$${a ** N * c + N * bOf(a, p)}$`,
  },
  make(a, p, N, c) {
    const b = bOf(a, p);
    const ans = answerOf(a, p, N, c);
    const fx = linText(a, b);
    const minusP = sgn(-p);
    return {
      branch: a > 0 ? "기울기가 양수" : "기울기가 음수",
      slots: [fx, String(N), String(c)],
      answer: `$${ans}$`,
      steps: [
        `$f(p)=p$인 $p$를 구하면 $${a}p${sgn(b)}=p$에서 $p=${p}$이다. 따라서 $f(x)${minusP}=${a}x${sgn(b - p)}=${a}(${shift(p)})$이다.`,
        `$f^2(x)${minusP}=f(f(x))${minusP}=${a}(f(x)${minusP})=${wrap(a)}^2(${shift(p)})$이고, 같은 방법으로 $f^n(x)${minusP}=${wrap(a)}^n(${shift(p)})$이다.`,
        `따라서 $f^{${N}}(${c})${minusP}=${wrap(a)}^{${N}}\\times ${wrap(c - p)}=${a ** N * (c - p)}$이므로 $f^{${N}}(${c})=${ans}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 f 와 수로 c 에서 N 번 직접 따라가고, f(p)=p 인 p 를 다시 구한다.
    const s = solveSlots(slots.map(String));
    return res(num(s.ans), [eq("p", num(s.p))]);
  },
});
