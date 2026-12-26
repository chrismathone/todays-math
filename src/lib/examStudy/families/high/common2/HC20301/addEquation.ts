/**
 * 심화하 · 단답형 — 모든 실수 x, y에 대하여 f(x+y)=f(x)+f(y)+kxy 이고 f(p)=v 일 때 f(n).
 * 결정적인 판단(둘): x=y=0을 넣어 f(0)=0을 얻고, y=1(또는 y=−1)을 되풀이해 넣어 정수에서의 함숫값을 f(1)로 쓴다.
 * 주어진 값이 f(1)이 아니면 거슬러 올라가 f(1)을 구하고, 묻는 수가 음수이면 x=1, y=−1로 f(−1)부터 내려간다.
 * 흔한 오해 «kxy를 빼고 f(n)=n·f(1)로 본다» · «f(−n)=−f(n)으로 본다»는 모든 문항에서 다른 답을 낸다(test).
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { gcd, steady, wrap } from "./kit";

const VALUE = "m2-04-01-c3";
const SYMBOL = "m2-04-01-c5";

/** kxy의 k, 주어진 수 p, f(1)=a, 묻는 수 n */
type A = [k: number, p: number, a: number, n: number];
const fAt = (k: number, a: number, m: number) => m * a + (k * m * (m - 1)) / 2;
const termText = (k: number) => `${k > 0 ? "+" : "-"}${Math.abs(k)}xy`;
function readSlots([term, pt, vt, nt]: readonly string[]) {
  const m = /^([+-])(\d+)xy$/.exec(String(term).trim());
  if (!m) throw Error(`kxy를 읽지 못했다: ${term}`);
  const k = (m[1] === "-" ? -1 : 1) * Number(m[2]);
  const [p, v, n] = [pt, vt, nt].map(Number);
  need([p, v, n].every(Number.isInteger) && p > 0 && k !== 0, "정수가 아니다");
  // f(p)=p·f(1)+k·p(p−1)/2 에서 f(1)
  const a = (v - (k * p * (p - 1)) / 2) / p;
  need(Number.isInteger(a), "f(1)이 정수가 아니다");
  return { k, p, v, n, a };
}
const solveSlots = (slots: readonly string[]) => {
  const { k, a, n } = readSlots(slots);
  return `${fAt(k, a, n)}|${a}`;
};
const slotsOf = (k: number, p: number, a: number, n: number) => [
  termText(k),
  String(p),
  String(fAt(k, a, p)),
  String(n),
];
const KINDS = [
  "f(1)이 아님 · 양수에서 묻기",
  "f(1)이 주어짐 · 음수에서 묻기",
  "f(1)이 아님 · 음수에서 묻기",
];
const kindOf = (p: number, n: number) => (n > 0 ? 0 : p === 1 ? 1 : 2);

export const addEquation = spec<A>({
  key: "additive-equation-with-xy-term",
  format: "단답형",
  difficulty: "심화하",
  title: "f(x+y)=f(x)+f(y)+kxy를 만족시키는 함수의 함숫값",
  ability: "reasoning",
  plan: "x=y=0을 넣어 f(0)을 구하고, y=1(또는 y=−1)을 되풀이해 넣어 정수에서의 함숫값을 f(1)로 나타낸 뒤 주어진 값으로 f(1)을 정한다.",
  why: "f(x+1)=f(x)+f(1)+kx로 한 칸씩 옮길 때마다 kx가 더해지므로 f(n)은 n·f(1)이 아니고, 음수 쪽은 f(0)=0과 x=1, y=−1에서 f(−1)을 얻어야 한다.",
  concepts: [3],
  pre: [VALUE, SYMBOL],
  prompt:
    "실수 전체의 집합에서 정의된 함수 $f$가 모든 실수 $x$, $y$에 대하여 $f(x+y)=f(x)+f(y)@$를 만족시키고 $f(@)=@$일 때, $f(@)$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "k는 ±2 · ±3 · ±4, 주어진 수 p는 1 ~ 3, f(1)은 −4 ~ 4, 묻는 수 n은 −3 ~ −1 · 3 ~ 5",
    when: "판단이 둘이다: f(1)이 주어지지 않거나 음수에서 묻는다(f(1)이 주어지고 양수에서 묻는 것은 뺀다). 답이 0 이 아니고 발문에 그 수가 보이지 않는다. kxy를 뺀 풀이 · f(−n)=−f(n)으로 본 풀이는 다른 답을 낸다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: KINDS.join(" / "),
    load: "함숫값의 절댓값 40 이하",
    each: () =>
      spread(
        grid(
          [2, 3, 4, -2, -3, -4],
          [1, 2, 3],
          span(-4, 4),
          [-3, -2, -1, 3, 4, 5],
        ).filter(([, p, , n]) => !(p === 1 && n > 0) && n !== p),
        "h2-0301-add-equation",
      ) as A[],
    test: (k, p, a, n) => {
      const ans = fAt(k, a, n);
      const v = fAt(k, a, p);
      const slots = slotsOf(k, p, a, n);
      return (
        (!ans && "답이 0") ||
        ([
          ans,
          v,
          ...span(Math.min(n, 0), Math.max(n, p)).map((m) => fAt(k, a, m)),
        ].some((x) => Math.abs(x) > 40) &&
          "함숫값이 큼") ||
        (!a && "f(1)이 0") ||
        // 흔한 오해: kxy를 빼고 f(n)=n·f(p)/p, 음수에서 f(n)=−f(−n)
        ((n * v) / p === ans && "kxy를 빼도 같은 답") ||
        (n < 0 && -fAt(k, a, -n) === ans && "f(−n)=−f(n)으로 보아도 같은 답") ||
        // 주어진 값만 보고 f(x)=cx²로 어림해도 같은 답이면 등식을 쓰지 않아도 맞는다(셋째 검토 8 — 137).
        ((v * n * n) / (p * p) === ans && "f(x)=cx²로 어림해도 같은 답") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, solveSlots) && "바꾸어도 답이 같은 칸")
      );
    },
    twin: (k, p, a, n) => `${k}|${p}|${a}|${n}`,
    // f를 상수배하면(k와 f(1)을 함께 배수로) 같은 문항이다.
    same: (k, p, a, n) => {
      const g = gcd(k, a) || 1;
      const s = k > 0 ? 1 : -1;
      // k와 주어진 수 · 묻는 수가 같으면 f(1)만 달라도 중간의 식이 모두 같다(셋째 검토 5 — 131·135).
      return [
        `h2f1:addeq:${p}|${n}|${(s * k) / g},${(s * a) / g}`,
        `h2f1:addeq-k:${p}|${n}|${k}`,
      ];
    },
    count: 10,
  },
  make(k, p, a, n) {
    const v = fAt(k, a, p);
    const ans = fAt(k, a, n);
    const kx = (m: number) => `${k * m}`;
    // 주어진 f(p)에서 이어 올라간다(이미 아는 f(2), …, f(p)를 다시 구하지 않는다 — 셋째 검토 8).
    const up = (to: number) =>
      span(Math.max(2, p + 1), to)
        .map(
          (m) =>
            `$f(${m})=f(${m - 1})+f(1)${k * (m - 1) < 0 ? "" : "+"}${kx(m - 1)}=${fAt(k, a, m)}$`,
        )
        .join(", ");
    const zero = `$x=y=0$을 넣으면 $f(0)=f(0)+f(0)$이므로 $f(0)=0$이다.`;
    // 묻는 수가 −p이면 x=p, y=−p를 바로 넣어 끝난다(셋째 검토 12 — 134, 138, 140).
    if (n === -p) {
      const K = -k * p * p;
      return {
        branch: KINDS[kindOf(p, n)],
        slots: slotsOf(k, p, a, n),
        answer: `$${ans}$`,
        steps: [
          zero,
          `$x=${p}$, $y=${-p}$를 넣으면 $f(0)=f(${p})+f(${-p})${K < 0 ? "" : "+"}${K}$이다.`,
          `따라서 $f(${n})=-${wrap(v)}${-K < 0 ? "" : "+"}${-K}=${ans}$이다.`,
        ],
      };
    }
    // f(0)=0은 음수 쪽으로 내려갈 때만 쓴다(셋째 검토 11 — 양수에서 묻는 문항은 그 줄을 쓰지 않는다).
    // y=1의 식은 f(1)을 거슬러 구하거나 양수 쪽으로 올라갈 때만 쓴다(f(1)이 주어지고 음수에서 묻으면 쓰지 않는다).
    const lines: string[] = [
      ...(n < 0 ? [zero] : []),
      ...(p !== 1 || n > 0
        ? [
            `$y=1$을 넣으면 $f(x+1)=f(x)+f(1)${k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}x$이다.`,
          ]
        : []),
    ];
    if (p !== 1) {
      const sym = span(2, p)
        .map(
          (m) =>
            `$f(${m})=${m}f(1)${(k * m * (m - 1)) / 2 < 0 ? "" : "+"}${(k * m * (m - 1)) / 2}$`,
        )
        .join(", ");
      lines.push(
        `이 식에 $x=1$부터 차례로 넣으면 ${sym}이다. $f(${p})=${v}$이므로 $${p}f(1)${(k * p * (p - 1)) / 2 < 0 ? "" : "+"}${(k * p * (p - 1)) / 2}=${v}$에서 $f(1)=${a}$이다.`,
      );
    }
    if (n > 0) lines.push(`이 값을 차례로 넣으면 ${up(n)}이다.`);
    else {
      lines.push(
        `$x=1$, $y=-1$을 넣으면 $f(0)=f(1)+f(-1)${-k < 0 ? "" : "+"}${-k}$이므로 $f(-1)=${wrap(k)}-${wrap(a)}=${k - a}$이다.`,
      );
      if (n < -1) {
        const down = span(2, -n)
          .map(
            (m) =>
              `$f(${-m})=f(${-m + 1})+f(-1)${k * (m - 1) < 0 ? "" : "+"}${k * (m - 1)}=${fAt(k, a, -m)}$`,
          )
          .join(", ");
        lines.push(
          `$y=-1$을 넣으면 $f(x-1)=f(x)+f(-1)${-k < 0 ? "-" : "+"}${Math.abs(k)}x$이므로 ${down}이다.`,
        );
      }
    }
    lines.push(`따라서 $f(${n})=${ans}$이다.`);
    return {
      branch: KINDS[kindOf(p, n)],
      slots: slotsOf(k, p, a, n),
      answer: `$${ans}$`,
      steps: lines,
    };
  },
  check(slots) {
    // 인쇄된 k, f(p)=v, n을 읽어 f(m)=m·f(1)+k·m(m−1)/2(모든 정수 m)로 f(1)과 f(n)을 다시 구한다.
    const { k, p, a, n } = readSlots(slots.map(String));
    // −p를 물으면 x=p, y=−p 한 번으로 구한다(f(1)을 거치지 않는다).
    if (n === -p) return res(num(fAt(k, a, n)), [eq("f(0)", num(0))]);
    // f(1)이 주어지면(p=1) 해설은 f(1)을 구하지 않는다.
    return res(num(fAt(k, a, n)), ...(n < 0 ? [[eq("f(0)", num(0))]] : []), [
      ...(p === 1 ? [] : [eq("f(1)", num(a))]),
      ...(n < 0 ? [eq("f(-1)", num(k - a))] : []),
    ]);
  },
});
