/**
 * 심화하 · 단답형 — 자연수에서 짝 · 홀로 나누어 정의한 함수의 함숫값.
 * 꼴 0: f(1)=a, f(2n)=f(n)+b, f(2n+1)=f(n)+c. 꼴 1: f(1)=a, f(2n)=f(n)+b, f(2n+1)=f(2n)+c.
 * 결정적인 판단(둘): 묻는 수에서 짝수인지 홀수인지를 매번 가려 규칙을 고르고(n을 거꾸로 찾는다 — 2n+1=N이면 n=(N−1)/2),
 * 1까지 내려간 뒤 f(1)부터 거슬러 올라가 값을 쌓는다. 꼴 1은 홀수에서 한 칸 내려가 짝수를 거친다.
 * 흔한 오해 «홀수에서도 f(N)=f(N/2의 몫)+b»(짝 · 홀을 가르지 않음)는 모든 문항에서 다른 답을 낸다(test).
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { gcd, steady } from "./kit";
import { grid, span, spread } from "../../common1/grid";

const VALUE = "m2-04-01-c3";
const SYMBOL = "m2-04-01-c5";

/** 꼴, f(1)=a, 짝수 규칙의 b, 홀수 규칙의 c, 묻는 수 N */
type A = [form: number, a: number, b: number, c: number, N: number];
const signed = (v: number) => (v < 0 ? `${v}` : `+${v}`);
/** 1까지 내려가는 수의 차례와 각 걸음의 규칙: [m, 짝수인가] */
function chain(form: number, N: number): [number, boolean][] {
  const out: [number, boolean][] = [];
  for (let m = N; m > 1;) {
    const even = m % 2 === 0;
    out.push([m, even]);
    m = even ? m / 2 : form === 0 ? (m - 1) / 2 : m - 1;
  }
  return out;
}
/** 묻는 수까지의 값(작은 수부터) */
function values(form: number, a: number, b: number, c: number, N: number) {
  const steps = chain(form, N).reverse();
  const val = new Map<number, number>([[1, a]]);
  for (const [m, even] of steps) {
    const from = even ? m / 2 : form === 0 ? (m - 1) / 2 : m - 1;
    val.set(m, val.get(from)! + (even ? b : c));
  }
  return { steps, val };
}
/** 흔한 오해: 짝 · 홀을 가르지 않고 늘 f(N)=f(N을 2로 나눈 몫)+b */
function blind(a: number, b: number, N: number) {
  let v = a;
  for (let m = N; m > 1; m = Math.floor(m / 2)) v += b;
  return v;
}
const PROMPT = [
  "자연수 전체의 집합에서 정의된 함수 $f$가 $f(1)=@$이고, 모든 자연수 $n$에 대하여 $f(2n)=f(n)@$, $f(2n+1)=f(n)@$를 만족시킬 때, $f(@)$의 값을 구하시오.",
  "자연수 전체의 집합에서 정의된 함수 $f$가 $f(1)=@$이고, 모든 자연수 $n$에 대하여 $f(2n)=f(n)@$, $f(2n+1)=f(2n)@$를 만족시킬 때, $f(@)$의 값을 구하시오.",
];
function readSlots(slots: readonly string[]) {
  const [a, b, c, N] = slots.map((s) => Number(String(s).replace(/^\+/, "")));
  need([a, b, c, N].every(Number.isInteger) && N > 1, "정수가 아니다");
  return { a, b, c, N };
}
const slotsOf = (a: number, b: number, c: number, N: number) => [
  String(a),
  signed(b),
  signed(c),
  String(N),
];

export const halfRecursion = spec<A>({
  key: "even-odd-recursive-function",
  format: "단답형",
  difficulty: "심화하",
  title: "짝수와 홀수로 나누어 정의한 함수의 함숫값",
  ability: "reasoning",
  plan: "묻는 수가 짝수인지 홀수인지에 따라 규칙을 골라 1까지 내려간 뒤, f(1)부터 거슬러 올라가 값을 구한다.",
  why: "짝수 2n과 홀수 2n+1에 쓰는 규칙이 다르므로 걸음마다 짝 · 홀을 가려야 하고, 2n+1=N이면 n=(N−1)/2이다.",
  concepts: [3],
  pre: [VALUE, SYMBOL],
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "f(1)은 −3 ~ 3, b · c는 −3 ~ 3 에서 0이 아니고 서로 다름, 묻는 수 N은 20 ~ 63",
    when: "1까지 내려가는 걸음에 짝수와 홀수가 모두 둘 이상 있다. 답이 0 이 아니고 발문에 보이지 않는다. 짝 · 홀을 가르지 않은 풀이는 다른 답이다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "홀수에서 f(n)으로 / 홀수에서 f(2n)으로",
    load: "함숫값의 절댓값 30 이하, 걸음 일곱 이하",
    each: () =>
      spread(
        grid(
          [0, 1],
          span(-3, 3),
          [-3, -2, -1, 1, 2, 3],
          [-3, -2, -1, 1, 2, 3],
          span(20, 63),
        ).filter(([, , b, c]) => b !== c),
        "h2-0301-half-recursion",
      ) as A[],
    test: (form, a, b, c, N) => {
      const { steps, val } = values(form, a, b, c, N);
      const ans = val.get(N)!;
      const slots = slotsOf(a, b, c, N);
      return (
        (steps.filter(([, e]) => e).length < 2 && "짝수 걸음이 적음") ||
        (steps.filter(([, e]) => !e).length < 2 && "홀수 걸음이 적음") ||
        (steps.length > 7 && "걸음이 많음") ||
        ([...val.values()].some((v) => Math.abs(v) > 30) && "함숫값이 큼") ||
        (!ans && "답이 0") ||
        (blind(a, b, N) === ans && "짝 · 홀을 안 갈라도 같은 답") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (s) => {
          const r = readSlots(s);
          return `${values(form, r.a, r.b, r.c, r.N).val.get(r.N)}`;
        }) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (form, a, b, c, N) => `${form}|${a}|${b}|${c}|${N}`,
    // f(1)은 값을 옮길 뿐이고 b, c를 함께 배수로 하면 같은 문항이다. 남는 것은 꼴, 짝 · 홀 걸음의 차례, b : c.
    same: (form, _a, b, c, N) => {
      const g = gcd(b, c) || 1;
      const s = b > 0 ? 1 : -1;
      const pattern = chain(form, N)
        .map(([, e]) => (e ? "e" : "o"))
        .join("");
      return [`h2f1:half:${form}|${pattern}|${(s * b) / g},${(s * c) / g}`];
    },
    count: 10,
  },
  make(form, a, b, c, N) {
    const { steps, val } = values(form, a, b, c, N);
    const down = [...steps].reverse().map(([m, even]) => {
      if (even)
        return `$${m}=2\\times ${m / 2}$이므로 $f(${m})=f(${m / 2})${signed(b)}$`;
      return form === 0
        ? `$${m}=2\\times ${(m - 1) / 2}+1$이므로 $f(${m})=f(${(m - 1) / 2})${signed(c)}$`
        : `$${m}=2\\times ${(m - 1) / 2}+1$이므로 $f(${m})=f(${m - 1})${signed(c)}$`;
    });
    const upward = steps.map(([m]) => `$f(${m})=${val.get(m)}$`).join(", ");
    return {
      branch: form === 0 ? "홀수에서 f(n)으로" : "홀수에서 f(2n)으로",
      form,
      slots: slotsOf(a, b, c, N),
      answer: `$${val.get(N)}$`,
      steps: [
        `짝수 $2n$에는 $f(2n)=f(n)${signed(b)}$를, 홀수 $2n+1$에는 $f(2n+1)=${form === 0 ? "f(n)" : "f(2n)"}${signed(c)}$를 쓴다. 홀수 $m$이면 $2n+1=m$에서 $n=\\dfrac{m-1}{2}$이다.`,
        `$${N}$부터 $1$까지 내려가면 ${down.join(", ")}이다.`,
        `$f(1)=${a}$부터 거슬러 올라가면 ${upward}이다.`,
        `따라서 $f(${N})=${val.get(N)}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 f(1), 두 규칙의 수, 묻는 수를 읽어 짝 · 홀을 가르며 1까지 내려간 뒤 값을 쌓는다.
    const { a, b, c, N } = readSlots(slots.map(String));
    const { steps, val } = values(Number(form ?? 0), a, b, c, N);
    return res(
      num(val.get(N)!),
      steps.map(([m]) => eq(`f(${m})`, num(val.get(m)!))),
    );
  },
});
