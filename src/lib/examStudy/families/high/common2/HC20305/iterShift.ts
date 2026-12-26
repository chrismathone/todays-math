/**
 * 기본 · 단답형 — f(x)=x+a 또는 f(x)=−x+a 의 거듭 합성 fⁿ(f¹=f, fⁿ⁺¹=f∘fⁿ).
 * 결정적인 판단: 몇 번 합성해 규칙을 찾는다 — x+a 는 한 번 합성할 때마다 a 씩 더해지고(fⁿ(x)=x+na), −x+a 는 두 번
 * 합성하면 항등함수가 되어 n 의 홀짝으로 갈린다.
 * 꼴: 0 x+a 의 fᴺ(c) · 1 −x+a 의 fᴺ(c)+fᴹ(d)(N, M 의 홀짝이 다름) · 2 x+a 에서 fⁿ(c)=k 인 n.
 * 흔한 오해(test): fⁿ 을 n 과 f 의 곱으로 봄 · a 를 n−1 번 더함 · 홀짝을 바꾸어 읽음 · 두 값을 모두 f 로 봄.
 */
import {
  coef,
  E,
  eq,
  int,
  n as num,
  need,
  plus,
  res,
  times,
} from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { linText, sgn, steady } from "./kit";

const VALUE = "m2-04-01-c3";
const DEF = "$f^1=f$, $f^{n+1}=f\\circ f^n$ ($n$은 자연수)";
const PROMPT = [
  `함수 $f(x)=@$에 대하여 ${DEF}이라 할 때, $f^{@}(@)$의 값을 구하시오.`,
  // 꼴 0 의 틀이 이 발문을 읽지 못하게 두 값을 따로 적는다(«f^{N}(c)+f^{M}(d)»는 꼴 0 의 c 자리가 «c)+f^{M}(d»로 읽힌다).
  `함수 $f(x)=@$에 대하여 ${DEF}이라 할 때, 두 수 $f^{@}(@)$, $f^{@}(@)$의 합을 구하시오.`,
  `함수 $f(x)=@$에 대하여 ${DEF}이라 할 때, $f^{n}(@)=@$를 만족시키는 자연수 $n$의 값을 구하시오.`,
];
/** 꼴, a, 그리고 꼴마다의 수 셋(꼴 0: N, c · 꼴 1: N, c, M, d 중 N, c 와 d · 꼴 2: c, n) */
type A = [form: number, a: number, p: number, q: number, r: number, s: number];

/** 거듭 합성의 값: v 에서 f(x)=sx+a 를 N 번 */
const iterate = (sl: number, a: number, N: number, v: number) => {
  for (let i = 0; i < N; i++) v = sl * v + a;
  return v;
};
function build(
  form: number,
  a: number,
  p: number,
  q: number,
  r: number,
  s: number,
) {
  if (form === 0) {
    const [N, c] = [p, q];
    return {
      f: linText(1, a),
      slots: [linText(1, a), String(N), String(c)],
      ans: c + N * a,
    };
  }
  if (form === 1) {
    const [N, c, M, d] = [p, q, r, s];
    const ans = iterate(-1, a, N, c) + iterate(-1, a, M, d);
    return {
      f: linText(-1, a),
      slots: [linText(-1, a), String(N), String(c), String(M), String(d)],
      ans,
    };
  }
  const [c, n] = [p, q];
  return {
    f: linText(1, a),
    slots: [linText(1, a), String(c), String(c + n * a)],
    ans: n,
  };
}
/** 인쇄된 칸으로 다시 구한다(거듭 합성을 그 수만큼 직접 따라간다). */
function solveSlots(slots: readonly string[], form: number) {
  const f = E(slots[0]);
  const sl = int(coef(f, "x", 1));
  const a = int(coef(f, "x", 0));
  need(Math.abs(sl) === 1 && a !== 0, "x+a · −x+a 꼴이 아니다");
  if (form === 0) {
    const [N, c] = [int(slots[1]), int(slots[2])];
    need(N >= 1 && N <= 200, "합성 횟수");
    return { sl, a, ans: iterate(sl, a, N, c) };
  }
  if (form === 1) {
    const [N, c, M, d] = slots.slice(1).map((t) => int(t));
    need(N >= 1 && M >= 1 && N <= 200 && M <= 200, "합성 횟수");
    return { sl, a, ans: iterate(sl, a, N, c) + iterate(sl, a, M, d) };
  }
  const [c, k] = [int(slots[1]), int(slots[2])];
  const hits = Array.from({ length: 200 }, (_, i) => i + 1).filter(
    (n) => iterate(sl, a, n, c) === k,
  );
  need(hits.length === 1, "n 이 하나가 아니다");
  return { sl, a, ans: hits[0] };
}

export const iterShift = spec<A>({
  key: "iterate-shift-and-reflect",
  format: "단답형",
  difficulty: "기본",
  title: "f(x)=x+a · f(x)=−x+a 의 거듭 합성",
  ability: "understanding",
  plan: "f², f³ 을 차례로 구해 규칙(한 번에 a 씩 더해짐 · 두 번이면 제자리)을 찾고, 그 규칙으로 fⁿ 을 정한다.",
  why: "fⁿ 은 f 를 n 번 합성한 함수이지 f 의 n 배나 n 제곱이 아니므로, 몇 번 합성해 보고 규칙을 찾아야 한다.",
  concepts: [3],
  pre: [VALUE],
  bundle: "거듭 합성",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "a 는 −5 ~ 5 에서 0 이 아닌 정수. 꼴 0: N 은 10 ~ 30, c 는 −5 ~ 5 · 꼴 1: N, M 은 10 ~ 25 에서 홀짝이 다름, c, d 는 1 ~ 6 · 꼴 2: c 는 −5 ~ 5, n 은 8 ~ 20",
    when: "답이 발문의 수와 다르다. fⁿ 을 n 과 f 의 곱으로 본 값 · a 를 n−1 번 더한 값 · 홀짝을 바꾼 값 · 둘 다 f 로 본 값이 정답과 다르다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "x+a 의 값 / −x+a 의 두 값 / x+a 에서 n",
    load: "답의 절댓값 150 이하",
    each: () => {
      const as = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
      const out: A[] = [];
      for (const [a, N, c] of grid(
        as,
        [10, 12, 15, 17, 20, 23, 25, 30],
        [-5, -3, -2, 2, 3, 5],
      ))
        out.push([0, a, N, c, 0, 0]);
      for (const [a, N, c, M, d] of grid(
        as,
        [10, 13, 16, 21, 24],
        [1, 2, 4, 5],
        [11, 14, 17, 20, 25],
        [2, 3, 5, 6],
      ))
        if ((N + M) % 2 === 1 && c !== d) out.push([1, a, N, c, M, d]);
      for (const [a, c, n] of grid(as, [-5, -3, -1, 2, 4], [8, 11, 13, 16, 19]))
        out.push([2, a, c, n, 0, 0]);
      return spread(out, "h2-0305-iter-shift");
    },
    test: (form, a, p, q, r, s) => {
      const { slots, ans } = build(form, a, p, q, r, s);
      const misreads =
        form === 0
          ? [p * (q + a), q + (p - 1) * a, p * a]
          : form === 1
            ? [
                // 홀짝을 바꾸어 읽음 · 둘 다 f 로 봄 · 둘 다 항등함수로 봄
                (p % 2 ? q : -q + a) + (r % 2 ? s : -s + a),
                -q + a + (-s + a),
                q + s,
              ]
            : [q - 1, q + 1];
      return (
        (Math.abs(ans) > 150 && "답이 큼") ||
        (misreads.includes(ans) && "오해의 답이 정답과 같음") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (t) => String(solveSlots(t, form).ans)) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (form, a, p, q, r, s) => `${form}|${a}|${p}|${q}|${r}|${s}`,
    // f 가 같고 꼴이 같으면 수만 바꾼 같은 문항이다 — 꼴마다 f 하나.
    same: (form, a) => [`h2f5:shift:${form}|${a}`],
    count: 8,
  },
  make(form, a, p, q, r, s) {
    const { f, slots, ans } = build(form, a, p, q, r, s);
    if (form === 1) {
      const [N, c, M, d] = [p, q, r, s];
      const at = (n: number, v: number) =>
        n % 2
          ? `$${n}$은 홀수이므로 $f^{${n}}(${v})=f(${v})=${-v}${sgn(a)}=${-v + a}$`
          : `$${n}$은 짝수이므로 $f^{${n}}(${v})=${v}$`;
      return {
        branch: "−x+a 의 두 값",
        form,
        slots,
        answer: `$${ans}$`,
        steps: [
          `$f^2(x)=f(f(x))=-(${f})${sgn(a)}=x$이므로 $f^2$은 항등함수이다.`,
          `따라서 $f^3=f\\circ f^2=f$, $f^4=f\\circ f^3=f^2$이고, 이처럼 $n$이 홀수이면 $f^n=f$, $n$이 짝수이면 $f^n(x)=x$이다.`,
          `${at(N, c)}이고, ${at(M, d)}이다.`,
          `따라서 구하는 값은 $${iterate(-1, a, N, c)}${sgn(iterate(-1, a, M, d))}=${ans}$이다.`,
        ],
      };
    }
    const rule = [
      `$f^2(x)=f(f(x))=(${f})${sgn(a)}=${linText(1, 2 * a)}$, $f^3(x)=f(f^2(x))=(${linText(1, 2 * a)})${sgn(a)}=${linText(1, 3 * a)}$이다.`,
      `이처럼 $f$를 한 번 합성할 때마다 $${Math.abs(a)}$씩 ${a > 0 ? "커지므로" : "작아지므로"} $f^n(x)=x${a < 0 ? "-" : "+"}${Math.abs(a) === 1 ? "" : Math.abs(a)}n$이다.`,
    ];
    if (form === 0) {
      const [N, c] = [p, q];
      return {
        branch: "x+a 의 값",
        form,
        slots,
        answer: `$${ans}$`,
        steps: [
          ...rule,
          `따라서 $f^{${N}}(${c})=${c}${a < 0 ? "-" : "+"}${Math.abs(a) === 1 ? N : `${Math.abs(a)}\\times ${N}`}=${ans}$이다.`,
        ],
      };
    }
    const [c, n] = [p, q];
    const k = c + n * a;
    return {
      branch: "x+a 에서 n",
      form,
      slots,
      answer: `$${ans}$`,
      steps: [
        ...rule,
        Math.abs(a) === 1
          ? `$f^n(${c})=${c}${a < 0 ? "-" : "+"}n=${k}$에서 $n=${n}$이다.`
          : `$f^n(${c})=${c}${a < 0 ? "-" : "+"}${Math.abs(a)}n=${k}$에서 $${Math.abs(a)}n=${Math.abs(k - c)}$이므로 $n=${n}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 f 와 수로 거듭 합성을 그 횟수만큼 직접 따라간다. 해설의 규칙 fⁿ(x)는 문자 n 의 식으로 견준다.
    const s = solveSlots(slots.map(String), form);
    const rule =
      s.sl === 1
        ? eq("f^n(x)", plus(E("x"), times(num(s.a), E("n"))))
        : eq("f^2(x)", E("x"));
    return res(num(s.ans), [rule]);
  },
});
