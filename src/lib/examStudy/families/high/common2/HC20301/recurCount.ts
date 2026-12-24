/**
 * 심화상 · 객관식 — 짝수 · 홀수로 나누어 재귀로 정의한 함수에서 f(n)=v 인 N 이하의 자연수 n 의 개수.
 * 결정적인 판단(둘 이상): n 이 짝수인지 홀수인지에 따라 규칙을 골라 f(1)부터 차례로 값을 구하고(2n+1 은 n 에서 온다),
 * 1 부터 N 까지(N 을 넣어) 같은 값을 센다.
 * 흔한 오해(오답 넷 — 모두 끝까지 다시 세어 audit 이 맞춘다): 홀수 규칙을 f(2n)에서 잇기(유형 «짝수와 홀수로 나누어
 * 정의한 함수의 함숫값»의 둘째 꼴과 헷갈림) · 두 규칙을 맞바꾸기 · 홀수 2n+1 을 반으로 나눌 때 n+1 로 올리기 ·
 * «N 이하»를 «N 미만»으로 읽기. 마지막 것이 다른 값이 되도록 f(N)=v 인 문항만 둔다.
 */
import { n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { gcd, steady } from "./kit";
import { grid, span, spread } from "../../common1/grid";

const VALUE = "m2-04-01-c3";
const SYMBOL = "m2-04-01-c5";

/** f(1)=a, 짝수 규칙의 p, 홀수 규칙의 q, 셀 범위 N, 셀 값 v */
type A = [a: number, p: number, q: number, N: number, v: number];
const signed = (v: number) => (v < 0 ? `${v}` : `+${v}`);
type Rule = "right" | "chain" | "swap" | "up";
/** 1 부터 N 까지의 값(아래에서 위로 채운다). 오해의 규칙도 같은 틀로. */
function table(
  a: number,
  p: number,
  q: number,
  N: number,
  rule: Rule = "right",
) {
  const f: number[] = [NaN, a];
  for (let m = 2; m <= N; m++) {
    const even = m % 2 === 0;
    const h = Math.floor(m / 2);
    f[m] = even
      ? f[h] + (rule === "swap" ? q : p)
      : rule === "chain"
        ? f[m - 1] + q
        : rule === "swap"
          ? f[h] + p
          : rule === "up"
            ? f[h + 1] + q
            : f[h] + q;
  }
  return f;
}
const countOf = (f: readonly number[], v: number, upto: number) =>
  f.slice(1, upto + 1).filter((x) => x === v).length;
function counts(a: number, p: number, q: number, N: number, v: number) {
  const right = table(a, p, q, N);
  return {
    f: right,
    ans: countOf(right, v, N),
    wrongs: [
      countOf(table(a, p, q, N, "chain"), v, N),
      countOf(table(a, p, q, N, "swap"), v, N),
      countOf(table(a, p, q, N, "up"), v, N),
      countOf(right, v, N - 1),
    ],
  };
}
const PROMPT =
  "자연수 전체의 집합에서 정의된 함수 $f$가 $f(1)=@$이고, 모든 자연수 $n$에 대하여 $f(2n)=f(n)@$, $f(2n+1)=f(n)@$를 만족시킨다. $@$ 이하의 자연수 $n$ 가운데 $f(n)=@$인 것의 개수는?";
function readSlots(slots: readonly string[]) {
  const [a, p, q, N, v] = slots.map((s) =>
    Number(String(s).replace(/^\+/, "")),
  );
  need([a, p, q, N, v].every(Number.isInteger) && N > 1, "정수가 아니다");
  return { a, p, q, N, v };
}
const slotsOf = (a: number, p: number, q: number, N: number, v: number) => [
  String(a),
  signed(p),
  signed(q),
  String(N),
  String(v),
];
/** 이진법으로 쓴 n 에서 맨 앞 1 을 뺀 0 · 1 의 개수 — audit 이 표를 쓰지 않고 다시 셀 때 */
function bits(n: number) {
  const s = n.toString(2).slice(1);
  return {
    zeros: [...s].filter((c) => c === "0").length,
    ones: [...s].filter((c) => c === "1").length,
  };
}

export const recurCount = spec<A>({
  key: "recursive-function-equal-values-count",
  format: "객관식",
  difficulty: "심화상",
  title: "재귀로 정의한 함수에서 함숫값이 같은 원소의 개수",
  ability: "reasoning",
  plan: "n 이 짝수인지 홀수인지에 따라 규칙을 골라 f(1)부터 차례로 함숫값을 구해 표로 만들고, N 이하에서 f(n)=v 인 것을 센다.",
  why: "f(2n)과 f(2n+1)은 모두 f(n)에서 오므로 f(n)을 알면 f(2n), f(2n+1)을 함께 구할 수 있고, 2n+1 을 2로 나눈 몫은 n 이다. 셀 범위는 1 부터 N 까지이다.",
  concepts: [3],
  pre: [VALUE, SYMBOL],
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "f(1)은 −1 ~ 2, p · q 는 −2 ~ 3 에서 0 이 아니고 서로 다름, N 은 16 ~ 40, v 는 f(N)",
    when: "f(N)=v 이고 개수가 3 ~ 9 이다. 네 오해(홀수 규칙을 f(2n)에서 잇기 · 두 규칙을 맞바꾸기 · 2n+1 을 반으로 나눌 때 올리기 · N 을 빼고 세기)로 끝까지 센 값이 서로 다르고 정답과도 다르다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "두 규칙의 더하는 수가 같은 부호 / 다른 부호",
    load: "함숫값의 절댓값 15 이하",
    each: () =>
      spread(
        grid([-1, 0, 1, 2], [-2, -1, 1, 2, 3], [-2, -1, 1, 2, 3], span(16, 63))
          .filter(([, p, q]) => p !== q)
          .map(([a, p, q, N]) => [a, p, q, N, table(a, p, q, N)[N]]),
        "h2-0301-recur-count",
      ) as A[],
    test: (a, p, q, N, v) => {
      const { f, ans, wrongs } = counts(a, p, q, N, v);
      const slots = slotsOf(a, p, q, N, v);
      return (
        (f.slice(1).some((x) => Math.abs(x) > 15) && "함숫값이 큼") ||
        ((ans < 3 || ans > 9) && "개수가 3 ~ 9 가 아님") ||
        (new Set([ans, ...wrongs]).size < 5 && "보기가 겹침") ||
        (wrongs.some((w) => w === 0) && "오답이 0") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (s) => {
          const r = readSlots(s);
          return String(countOf(table(r.a, r.p, r.q, r.N), r.v, r.N));
        }) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    // 오답마다 표를 쓰지 않고(이진법의 0 · 1 의 개수로, 올리는 것만 위에서 아래로 되짚어) 다시 세어 보기의 값과 맞춘다.
    audit: (a, p, q, N, v) => {
      const ns = [...Array(N).keys()].map((i) => i + 1);
      const right = (n: number) => a + p * bits(n).zeros + q * bits(n).ones;
      const chain = (n: number) =>
        a + p * (bits(n).zeros + bits(n).ones) + q * bits(n).ones;
      const swap = (n: number) => a + q * bits(n).zeros + p * bits(n).ones;
      const up = (n: number): number =>
        n === 1 ? a : n % 2 === 0 ? up(n / 2) + p : up((n + 1) / 2) + q;
      const c = (g: (n: number) => number, upto = N) =>
        ns.filter((n) => n <= upto && g(n) === v).length;
      const want = [c(chain), c(swap), c(up), c(right, N - 1)];
      const { ans, wrongs } = counts(a, p, q, N, v);
      if (c(right) !== ans)
        return `정답을 다시 센 값이 다름 ${c(right)} / ${ans}`;
      if (wrongs.some((w, i) => w !== want[i]))
        return `오답의 값이 오해와 다름 ${wrongs} / ${want}`;
      if (wrongs.includes(ans)) return "오답이 정답과 같음";
      return false;
    },
    twin: (...args) => args.join("|"),
    // f 를 f(1)만큼 옮기거나 같은 수로 나누거나 부호를 바꾸어도(p, q, v−a 를 함께) 세는 것은 같다.
    same: (a, p, q, N, v) => {
      const g = gcd(gcd(Math.abs(p), Math.abs(q)), Math.abs(v - a)) || 1;
      const s = p > 0 ? 1 : -1;
      return [
        `h2f1:recurcount:${N}|${(s * p) / g},${(s * q) / g},${(s * (v - a)) / g}`,
      ];
    },
    count: 10,
  },
  make(a, p, q, N, v) {
    const { f, ans, wrongs } = counts(a, p, q, N, v);
    const hits = f
      .map((x, n) => [x, n] as const)
      .filter(([x, n]) => n >= 1 && n <= N && x === v)
      .map(([, n]) => n);
    const rows: string[] = [];
    for (let lo = 2; lo <= N; lo *= 2) {
      const hi = Math.min(2 * lo - 1, N);
      rows.push(
        `$${lo}\\le n\\le ${hi}$일 때 $f(n)$의 값은 차례로 $${f.slice(lo, hi + 1).join(", ")}$이다.`,
      );
    }
    return {
      branch:
        p * q > 0
          ? "두 규칙의 더하는 수가 같은 부호"
          : "두 규칙의 더하는 수가 다른 부호",
      slots: slotsOf(a, p, q, N, v),
      answer: `$${ans}$`,
      steps: [
        `$f(2n)$과 $f(2n+1)$은 모두 $f(n)$에서 구하므로, $f(1)=${a}$부터 $f(n)$을 알면 $f(2n)=f(n)${signed(p)}$, $f(2n+1)=f(n)${signed(q)}$를 차례로 구할 수 있다.`,
        `예를 들어 $f(2)=f(1)${signed(p)}=${f[2]}$, $f(3)=f(1)${signed(q)}=${f[3]}$, $f(${N})=f(${Math.floor(N / 2)})${signed(N % 2 ? q : p)}=${f[N]}$이다.`,
        ...rows,
        `따라서 $${N}$ 이하의 자연수 가운데 $f(n)=${v}$인 것은 $n=${hits.join("$, $")}$로 $${ans}$개이다.`,
      ],
      wrong: [
        [
          `$${wrongs[0]}$`,
          `$f(2n+1)$을 $f(2n)${signed(q)}$로 구해 표를 만들고 센 값이다.`,
        ],
        [
          `$${wrongs[1]}$`,
          `두 규칙을 맞바꾸어 $f(2n)=f(n)${signed(q)}$, $f(2n+1)=f(n)${signed(p)}$로 표를 만들고 센 값이다.`,
        ],
        [
          `$${wrongs[2]}$`,
          `홀수 $2n+1$을 $2$로 나눌 때 몫을 $n+1$로 올려 $f(2n+1)=f(n+1)${signed(q)}$로 구하고 센 값이다.`,
        ],
        [
          `$${wrongs[3]}$`,
          `«$${N}$ 이하»를 «$${N}$ 미만»으로 읽어 $f(${N})=${v}$인 $n=${N}$을 세지 않은 값이다.`,
        ],
      ],
    };
  },
  check(slots, _form, choices) {
    // 인쇄된 f(1) · 두 규칙 · N · v 를 읽어 표를 다시 만들고 센다.
    const { a, p, q, N, v } = readSlots(slots.map(String));
    const f = table(a, p, q, N);
    const ans = `$${countOf(f, v, N)}$`;
    need(choices.map((c) => c.trim()).includes(ans), "정답이 보기에 없다");
    return res(ans, [num(f[N])]);
  },
});
