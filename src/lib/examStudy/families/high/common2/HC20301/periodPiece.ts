/**
 * 심화하 · 객관식 — f(x+p)=f(x)와 한 주기에서 구간을 나누어 정의한 함수의 함숫값의 합.
 * 결정적인 판단(둘): 주기로 묻는 수를 0 ≤ x < p 안으로 옮기는데, 음수는 p의 배수를 더해 올린다(−n은 n을 p로 나눈
 * 나머지로 가지 않는다). 옮긴 자리가 경계 q이면 등호가 붙은 뒤 구간(q ≤ x < p)의 식을 쓴다.
 * 흔한 오해 «−n을 n을 p로 나눈 나머지로 옮긴다» · «경계에서 앞 구간의 식을 쓴다»는 모든 문항에서 다른 보기를 고르게 한다(test).
 * 아래의 «아래 식»은 앞 구간(0 ≤ x < q — 발문의 cases 에서는 윗줄)의 식, «위 식»은 뒤 구간의 식이다. 학생이 읽는 글에는
 * 이 말을 쓰지 않는다.
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { gcd, polyText, steady, valueAt } from "./kit";

const VALUE = "m2-04-01-c3";
const SYMBOL = "m2-04-01-c5";

/**
 * 주기 p, 경계 q, 아래 식 a1x+b1, 위 식 a2x+b2, k, 음수 −m, 꼴 z.
 * 꼴 0: 양수 N1 = q + k·p 는 경계 q(위 식)로 가고 음수는 아래 식으로 간다.
 * 꼴 1: 양수 N1 = k·p 는 0(아래 식 — x=p 는 0 ≤ x < p 밖)으로 가고 음수는 위 식으로 간다.
 * 어느 꼴이든 두 식을 모두 쓴다(한 식만 쓰면 다른 식을 바꾸어도 답이 그대로이다).
 */
type A = [
  p: number,
  q: number,
  a1: number,
  b1: number,
  a2: number,
  b2: number,
  k: number,
  m: number,
  z: number,
];
const mod = (x: number, p: number) => ((x % p) + p) % p;
/** 0 ≤ r < p 에서의 값 */
const at = (q: number, e1: string, e2: string, r: number) =>
  valueAt(r < q ? e1 : e2, r);
function readSlots([p1, p2, e1, q1, e2, q2, p3, n1, n2]: readonly string[]) {
  const [p, q, P2, P3, N1, N2] = [p1, q1, p2, p3, n1, n2].map(Number);
  need([p, q, N1, N2].every(Number.isInteger), "정수가 아니다");
  need(
    p === P2 && p === P3 && q === Number(q2) && 0 < q && q < p,
    "주기 · 경계가 맞지 않는다",
  );
  return { p, q, e1: String(e1), e2: String(e2), N1, N2 };
}
function solve(slots: readonly string[]) {
  const { p, q, e1, e2, N1, N2 } = readSlots(slots);
  const [r1, r2] = [mod(N1, p), mod(N2, p)];
  return { r1, r2, f1: at(q, e1, e2, r1), f2: at(q, e1, e2, r2) };
}
const slotsOf = (
  p: number,
  q: number,
  a1: number,
  b1: number,
  a2: number,
  b2: number,
  k: number,
  m: number,
  z: number,
) => [
  String(p),
  String(p),
  polyText([a1, b1]),
  String(q),
  polyText([a2, b2]),
  String(q),
  String(p),
  String(z ? k * p : q + k * p),
  String(-m),
];
/** 보기의 값: 정답 · 음수를 나머지로 옮김 · 양수의 경계 실수 · 둘 다 · 음수를 옮긴 자리에서 다른 식 */
function values(...args: A) {
  const [p, q, a1, b1, a2, b2, k, m, z] = args;
  const { r2, f1, f2 } = solve(slotsOf(...args));
  const [e1, e2] = [polyText([a1, b1]), polyText([a2, b2])];
  const N1 = z ? k * p : q + k * p;
  const slip = at(q, e1, e2, m % p);
  // 꼴 0: 경계 q를 등호가 없는 앞 구간의 식에 넣음 · 꼴 1: p의 배수를 x=p로 옮겨 뒤 구간의 식에 넣음
  const low = z ? valueAt(e2, p) : valueAt(e1, q);
  // 둘 다 잘못한 풀이는 음수를 옮긴 나머지가 경계 q이면 그 값에도 같은 경계 실수를 한다(셋째 검토 2 — 122 ④, 126 ③).
  const onEdge = !z && m % p === q;
  const both = onEdge ? valueAt(e1, q) : slip;
  // 발문의 cases 는 위 줄이 앞 구간(0 ≤ x < q)이다 — «위 · 아래 식»이라 하지 않고 식을 그대로 적는다(셋째 검토 1).
  const edge = (end: string) =>
    z
      ? `$f(${N1})$을 $f(${p})$로 보고 식 $${e2}$에 $x=${p}$를 넣${end}`
      : `$f(${N1})$을 $f(${q})$로 보고 식 $${e1}$에 $x=${q}$를 넣${end}`;
  const other = valueAt(r2 < q ? e2 : e1, r2);
  return {
    r2,
    f1,
    f2,
    ans: f1 + f2,
    wrongs: [
      [
        f1 + slip,
        `$f(${-m})$을 $${m}$을 $${p}$로 나눈 나머지 $${m % p}$에서의 함숫값으로 보았다.`,
      ],
      [low + f2, edge("었다.")],
      [
        low + both,
        onEdge
          ? `${edge("고")}, $f(${-m})$도 나머지 $${q}$로 보아 같은 식 $${e1}$에 $x=${q}$를 넣었다.`
          : `${edge("고")}, $f(${-m})$도 나머지 $${m % p}$에서의 함숫값으로 보았다.`,
      ],
      [f1 + other, `$${-m}$을 옮긴 $x=${r2}$를 다른 구간의 식에 넣었다.`],
    ] as [number, string][],
  };
}

export const periodPiece = spec<A>({
  key: "periodic-piecewise-value",
  format: "객관식",
  difficulty: "심화하",
  title: "주기 조건과 구간별 식으로 정의한 함수의 함숫값",
  ability: "reasoning",
  plan: "f(x+p)=f(x)로 묻는 수를 0 ≤ x < p 안으로 옮기고(음수는 p의 배수를 더한다), 옮긴 자리가 든 구간의 식에 넣는다.",
  why: "주기가 p이면 x에 p의 배수를 더하거나 빼도 함숫값이 같으므로 음수 −m은 −m+(p의 배수)로 0 이상 p 미만에 옮기고, 경계에서는 등호가 붙은 쪽의 식을 쓴다.",
  concepts: [3],
  pre: [VALUE, SYMBOL],
  prompt:
    "실수 전체의 집합에서 정의된 함수 $f$가 모든 실수 $x$에 대하여 $f(x+@)=f(x)$를 만족시키고, $0\\le x<@$에서 $f(x)=\\begin{cases} @ & (0\\le x<@) \\\\ @ & (@\\le x<@) \\end{cases}$일 때, $f(@)+f(@)$의 값은?",
  args: [],
  more: {
    domain:
      "주기 p는 3 ~ 5, 경계 q는 1 ~ p−1, 두 일차식의 기울기 ±1 · ±2, 양수 N = q + kp(k는 3 · 5), 음수 −m(m은 5 ~ 9, p의 배수가 아님)",
    when: "양수는 경계 q로 옮겨지고 음수는 나머지로 옮기면 다른 자리가 된다. 두 식은 경계에서 값이 다르다. 오해 넷의 보기가 정답과도 서로도 다르다. 답이 0 이 아니고 발문에 보이지 않는다.",
    branch: "음수를 옮긴 자리가 앞 구간 / 뒤 구간",
    load: "함숫값의 절댓값 15 이하",
    each: () =>
      spread(
        grid(
          [3, 4, 5],
          [1, 2, 3, 4],
          [1, 2, -1, -2],
          [-2, -1, 1, 2, 3],
          [1, -1, 2, -2],
          [-5, -3, -1, 1, 3, 5, 7],
          [3, 5],
          [5, 6, 7, 8, 9],
          [0, 1],
        ).filter(
          ([p, q, , , , , , m, z]) =>
            q < p &&
            m % p !== 0 &&
            mod(-m, p) !== m % p &&
            // 꼴 0은 음수가 아래 식으로, 꼴 1은 위 식으로 간다(두 식을 모두 쓴다).
            (z ? mod(-m, p) >= q : mod(-m, p) < q),
        ),
        "h2-0301-period-piece",
      ) as A[],
    test: (...args) => {
      const [p, q, a1, b1, a2, b2, , , z] = args;
      const v = values(...args);
      const nums = [v.ans, ...v.wrongs.map(([w]) => w)];
      const slots = slotsOf(...args);
      return (
        (!z && a1 * q + b1 === a2 * q + b2 && "경계에서 두 식이 같음") ||
        (z && b1 === a2 * p + b2 && "x=0 과 x=p 에서 두 식이 같음") ||
        ([...Array(p).keys()].some(
          (r) =>
            Math.abs(at(q, polyText([a1, b1]), polyText([a2, b2]), r)) > 15,
        ) &&
          "함숫값이 큼") ||
        (!v.ans && "답이 0") ||
        ((!v.f1 || !v.f2) && "함숫값이 0") ||
        (new Set(nums).size < 5 && "보기가 겹침") ||
        (echoes(`$${v.ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (s) => {
          const r = solve(s);
          return `${r.f1 + r.f2}|${r.f1}|${r.f2}`;
        }) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    // 오답마다 그 오해를 따로 다시 풀어(보기의 값을 쓰지 않고) 적힌 값과 같고 정답과 다른지 본다.
    audit: (...args) => {
      const [p, q, a1, b1, a2, b2, , m, z] = args;
      const f = (x: number) => (x < q ? a1 * x + b1 : a2 * x + b2);
      const r2 = mod(-m, p);
      const ans = f(z ? 0 : q) + f(r2);
      const first = z ? a2 * p + b2 : a1 * q + b1; // 양수의 경계 실수
      const rest = m % p; // 음수를 나머지로 옮김
      const want = [
        f(z ? 0 : q) + f(rest),
        first + f(r2),
        first + (!z && rest === q ? first : f(rest)),
        f(z ? 0 : q) + (r2 < q ? a2 * r2 + b2 : a1 * r2 + b1),
      ];
      const got = values(...args).wrongs.map(([w]) => w);
      if (got.some((w, i) => w !== want[i]))
        return `오답의 값이 오해와 다름 ${got} / ${want}`;
      if (got.includes(ans)) return "오답이 정답과 같음";
      return false;
    },
    twin: (...args) => args.join("|"),
    // 두 식을 함께 상수배하거나 같은 수만큼 올려도 판단은 같다 — 기울기 · 경계의 차를 gcd 로 맞춘 열쇠.
    same: (p, q, a1, b1, a2, b2, _k, m, z) => {
      const jump = a2 * q + b2 - (a1 * q + b1);
      const g = gcd(gcd(a1, a2), jump) || 1;
      const s = a1 > 0 ? 1 : -1;
      return [
        `h2f1:period:${z}|${p}|${q}|${mod(-m, p)}|${(s * a1) / g},${(s * a2) / g},${(s * jump) / g}`,
      ];
    },
    count: 10,
  },
  make(...args) {
    const [p, q, a1, b1, a2, b2, k, m, z] = args;
    const v = values(...args);
    const [e1, e2] = [polyText([a1, b1]), polyText([a2, b2])];
    const N1 = z ? k * p : q + k * p;
    const up = Math.ceil(m / p);
    return {
      branch: z
        ? "양수가 0으로 · 음수가 뒤 구간"
        : "양수가 경계로 · 음수가 앞 구간",
      slots: slotsOf(...args),
      answer: `$${v.ans}$`,
      steps: [
        `모든 실수 $x$에 대하여 $f(x+${p})=f(x)$이므로 $x$에 $${p}$의 배수를 더하거나 빼도 함숫값은 같다.`,
        z
          ? `$${N1}=${p}\\times ${k}$이고 식이 주어진 범위는 $0\\le x<${p}$이므로 $x=${p}$가 아니라 $x=0$으로 옮긴다. $x=0$은 $0\\le x<${q}$에 들므로 $f(${N1})=f(0)=${v.f1}$이다.`
          : `$${N1}=${q}+${p}\\times ${k}$이고 $x=${q}$는 $${q}\\le x<${p}$에 들므로 $f(${N1})=f(${q})=${v.f1}$이다.`,
        `$${-m}+${p}\\times ${up}=${v.r2}$이고 $x=${v.r2}$는 $${v.r2 < q ? `0\\le x<${q}` : `${q}\\le x<${p}`}$에 들므로 $f(${-m})=f(${v.r2})=${v.f2}$이다.`,
        `따라서 $f(${N1})+f(${-m})=${v.f1}${v.f2 < 0 ? "" : "+"}${v.f2}=${v.ans}$이다.`,
      ],
      wrong: v.wrongs.map(([w, why]) => [`$${w}$`, why] as const),
    };
  },
  check(slots, _form, choices) {
    // 인쇄된 주기 · 경계 · 두 식 · 묻는 수를 읽어, 0 이상 p 미만으로 옮긴 자리의 식에 넣는다.
    const { f1, f2 } = solve(slots.map(String));
    const { N1, N2 } = readSlots(slots.map(String));
    const ans = `$${f1 + f2}$`;
    need(choices.map((c) => c.trim()).includes(ans), "정답이 보기에 없다");
    return res(ans, [eq(`f(${N1})`, num(f1)), eq(`f(${N2})`, num(f2))]);
  },
});
