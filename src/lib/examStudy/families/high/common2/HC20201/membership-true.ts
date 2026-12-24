/**
 * HC20201 B2 — 조건제시법으로 주어진 집합에 대해 «∈ · ∉»로 쓴 다섯 문장 가운데 옳은(옳지 않은) 것을 고른다
 * (기본 객관식). 오답 문장은 저마다 그 값이 원소인지를 거꾸로 믿는 잘못된 생각에서 나오고, 설명은 그 생각이
 * 어디서 오는지를 적는다(검토 10).
 *
 * 같은 문항(검토 2): ∈ 과 ∉ 만 뒤집어 «옳은 것»과 «옳지 않은 것»을 바꾼 것, N 만 바꾼 것(같은 규칙의 다섯 값),
 * 평행이동한 것은 한 문항이다 — 열쇠는 «꼴 · 정답 문장의 생각»이다.
 */
import { int, need, range, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { divisors } from "../sets/core";
import { DIVISORS, QUAD_PLUG } from "./pre";

/** [꼴, p, q, 묻는 것(0 옳은 것 · 1 옳지 않은 것), 정답 문장의 생각]. 꼴 3 만 q 를 쓴다(두 근 p < 0 < q). */
type A = [number, number, number, number, number];
/** 0 N 의 양의 약수 · 1 {2k+N ∣ k 는 자연수} · 2 {x ∣ x² < N, x 는 정수} · 3 {x ∣ x²+bx+c=0} */
function member(kind: number, n: number, q: number): (v: number) => boolean {
  if (kind === 0) return (v) => v > 0 && n % v === 0;
  if (kind === 1) return (v) => v >= 2 + n && (v - n) % 2 === 0;
  if (kind === 2) return (v) => v * v < n;
  return (v) => v === n || v === q;
}
/** 약수 d 의 두 배가 약수가 아닌 가장 작은 d(> 1) */
const doubled = (n: number) =>
  divisors(n).find((d) => d > 1 && n % (2 * d) !== 0 && 2 * d < n);
/** 서로 다른 두 소인수의 곱인 약수 */
const twoPrimes = (n: number) => {
  const ps = divisors(n).filter((d) => d > 1 && divisors(d).length === 2);
  return ps.length >= 2 ? ps[0] * ps[1] : undefined;
};
/** 문장의 후보 — [값, 그 값이 원소인지를 거꾸로 믿게 하는 잘못된 생각과 그 까닭] */
function pool(kind: number, n: number, q: number): [number, string][] {
  if (kind === 0) {
    const d2 = doubled(n);
    const pq = twoPrimes(n);
    return [
      [n, `약수를 $${n}$보다 작은 수로만 알아 $${n}$ 자신을 뺐다.`],
      [1, `약수를 $1$과 자기 자신을 뺀 수로 알아 $1$을 뺐다.`],
      [
        2 * n,
        `약수와 배수를 바꾸어 $${n}$의 배수인 $${2 * n}$을 약수로 보았다.`,
      ],
      ...(pq
        ? [
            [pq, `소인수만 약수로 보아 두 소인수의 곱인 $${pq}$를 뺐다.`] as [
              number,
              string,
            ],
          ]
        : []),
      ...(d2
        ? [
            [2 * d2, `약수 $${d2}$의 $2$배인 $${2 * d2}$도 약수로 보았다.`] as [
              number,
              string,
            ],
          ]
        : []),
      [0, `$0=${n}\\times 0$이라 $0$도 약수로 보았다.`],
      [-1, `«양의» 약수를 보지 않고 음수인 $-1$도 원소로 보았다.`],
    ];
  }
  if (kind === 1)
    return [
      [n, `$0$을 자연수로 보아 $k=0$을 넣어 $${n}$도 원소로 보았다.`],
      [n + 1, `$2k+${n}$을 $k+${n}$으로 보아 $${n + 1}$도 원소로 보았다.`],
      [n - 2, `$k$를 정수로 보아 $k=-1$을 넣어 $${n - 2}$도 원소로 보았다.`],
      [
        n + 18,
        `원소를 앞의 몇 개만 나열하고 나머지는 원소가 아니라고 보아 $k=9$일 때의 $${n + 18}$을 뺐다.`,
      ],
      [n + 2, `자연수를 $2$부터로 알아 $k=1$일 때의 $${n + 2}$를 뺐다.`],
    ];
  if (kind === 2) {
    const r = Math.sqrt(n) - 1;
    return [
      [-r, `$x$를 자연수로만 보아 음의 정수 $${-r}$을 뺐다.`],
      [
        r + 1,
        `$x^2<${n}$을 $x^2\\le ${n}$으로 읽어 $${r + 1}$도 원소로 보았다.`,
      ],
      [0, `$0$은 양수도 음수도 아니라 하여 정수에서 빼어 $0$을 뺐다.`],
      [
        r,
        `$\\sqrt{${n}}$을 $${r}$로 잘못 구하여 $x<${r}$로 보아 $${r}$을 뺐다.`,
      ],
      [
        -(r + 1),
        `$x^2<${n}$을 $x<${r + 1}$로만 풀어 $${-(r + 1)}$도 원소로 보았다.`,
      ],
    ];
  }
  const [b, c] = [-(n + q), n * q];
  return [
    [n, `$x$에 자연수만 넣어 보아 음수인 근 $${n}$을 뺐다.`],
    [-n, `인수분해에서 부호를 거꾸로 하여 $${-n}$을 근으로 보았다.`],
    [c, `상수항 $${c}$를 원소로 보았다.`],
    [-b, `두 근의 합 $${-b}$를 원소로 보았다.`],
    [-q, `인수분해에서 부호를 거꾸로 하여 $${-q}$를 근으로 보았다.`],
  ];
}
const say = (v: number, inside: boolean) =>
  `$${v}${inside ? "\\in" : "\\notin"} A$`;
const KIND = [
  "양의 약수",
  "자연수 k 로 만든 수",
  "제곱의 부등식",
  "이차방정식의 근",
];

function statements(
  kind: number,
  n: number,
  q: number,
  ask: number,
  at: number,
) {
  const m = member(kind, n, q);
  const p = pool(kind, n, q);
  if (at >= p.length || new Set(p.map(([v]) => v)).size !== p.length)
    return undefined;
  const v0 = p[at][0];
  const answer = say(v0, ask ? !m(v0) : m(v0));
  const others = p.filter((_, i) => i !== at).slice(0, 4);
  const wrong = others.map(([v, why]): Wrong => [
    say(v, ask ? m(v) : !m(v)),
    why,
  ]);
  return { answer, wrong, others, m, v0 };
}
/** 집합을 원소나열법으로 적은 해설의 첫 줄 */
function roster(kind: number, n: number, q: number): string {
  if (kind === 0) {
    const d = divisors(n);
    return `$${n}$의 양의 약수는 $${d.join(", ")}$이므로 $A=\\{${d.join(", ")}\\}$이다.`;
  }
  if (kind === 1)
    return `$2k+${n}$에 $k=1, 2, 3, \\cdots$을 차례로 넣으면 $A=\\{${n + 2}, ${n + 4}, ${n + 6}, \\cdots\\}$이다.`;
  if (kind === 2) {
    const r = Math.sqrt(n) - 1;
    return `$x^2<${n}$을 만족시키는 정수는 $-${r}\\le x\\le ${r}$인 정수이므로 $A=\\{${range(-r, r).join(", ")}\\}$이다.`;
  }
  const [b, c] = [-(n + q), n * q];
  return `$x^2${b < 0 ? b : `+${b}`}x${c < 0 ? c : `+${c}`}=(x+${-n})(x-${q})=0$이므로 $x=${n}$ 또는 $x=${q}$이고 $A=\\{${n}, ${q}\\}$이다.`;
}

export const membershipTrue = spec<A>({
  key: "membership-true",
  format: "객관식",
  difficulty: "기본",
  title: "원소와 집합 사이의 관계로 옳은 것",
  ability: "understanding",
  plan: "집합을 원소나열법으로 바꾼 뒤 문장의 값마다 원소인지 따진다.",
  why: "집합의 원소를 나열하고 다섯 값이 원소인지 하나씩 판단한다.",
  concepts: [1, 2, 4],
  pre: [DIVISORS, QUAD_PLUG],
  signed: true,
  prompt: [
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$일 때, 다음 중 옳은 것은?",
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$일 때, 다음 중 옳지 않은 것은?",
    "집합 $A=\\{2k+@\\mid k\\text{는 자연수}\\}$일 때, 다음 중 옳은 것은?",
    "집합 $A=\\{2k+@\\mid k\\text{는 자연수}\\}$일 때, 다음 중 옳지 않은 것은?",
    "집합 $A=\\{x\\mid x^2<@,\\ x\\text{는 정수}\\}$일 때, 다음 중 옳은 것은?",
    "집합 $A=\\{x\\mid x^2<@,\\ x\\text{는 정수}\\}$일 때, 다음 중 옳지 않은 것은?",
    "집합 $A=\\{x\\mid x^2+@x+@=0\\}$일 때, 다음 중 옳은 것은?",
    "집합 $A=\\{x\\mid x^2+@x+@=0\\}$일 때, 다음 중 옳지 않은 것은?",
  ],
  args: [],
  more: {
    domain:
      "양의 약수: 12 · 18 · 20 · 28 · 30 · 남는 수 1 · 3 · 4 · 5 · 제곱의 부등식: 9 · 16 · 25 · 36 · 두 근: 음수 −1 ~ −4, 양수 2 ~ 6",
    when: "문장의 값 다섯이 서로 다르다. 제곱의 부등식의 N 은 제곱수. 이차방정식은 x 의 계수가 ±1 이 아니고 두 근의 절댓값이 다르다.",
    branch: "꼴 넷 × 옳은 것 / 옳지 않은 것",
    load: "원소 열두 개 이하",
    each: () => {
      const out: A[] = [];
      const ns = [
        [12, 18, 20, 28, 30],
        [1, 3, 4, 5],
        [9, 16, 25, 36],
      ];
      for (const at of [0, 1, 2, 3, 4, 5, 6])
        for (const ask of [0, 1]) {
          for (const kind of [0, 1, 2])
            for (const n of ns[kind]) out.push([kind, n, 0, ask, at]);
          for (const p of [-1, -2, -3, -4])
            for (const q of [2, 3, 4, 5, 6])
              if (q !== -p && Math.abs(p + q) >= 2)
                out.push([3, p, q, ask, at]);
        }
      return out.filter((a) => statements(a[0], a[1], a[2], a[3], a[4]));
    },
    count: 10,
    // N · ∈ 과 ∉ 의 뒤집기 · 평행이동은 판단을 바꾸지 않는다 — 꼴과 정답 문장의 생각이 열쇠
    // 재검토 1: 열쇠는 «집합(평행이동을 지운 꼴) + 묻는 다섯 수» — 정답인 수와 ∈ · ∉(옳은 것 · 옳지 않은 것)는 뺀다.
    // 꼴마다 묻는 다섯 수는 집합에서 정해지므로, 2k+N 은 꼴 하나, 나머지는 집합(N · 두 근)이 열쇠다.
    twin: (kind, n, q) => (kind === 1 ? "1" : `${kind},${n},${q}`),
    audit: (kind, n, q, ask, at) => {
      const s = statements(kind, n, q, ask, at)!;
      // 오답 문장마다: 그 생각대로 원소인지를 거꾸로 믿으면 그 문장이 «묻는 것»에 맞아 보인다.
      for (const [v] of s.others) {
        const believed = !s.m(v);
        const looks = say(v, ask ? !believed : believed);
        if (!s.wrong.some(([w]) => w === looks))
          return `${v} 의 오답 문장이 생각과 맞지 않다`;
      }
      return false;
    },
  },
  make(kind, n, q, ask, at) {
    const s = statements(kind, n, q, ask, at)!;
    const judge = (v: number) =>
      s.m(v)
        ? `$${v}$은 $A$의 원소이므로 ${say(v, true)}이다.`
        : `$${v}$은 $A$의 원소가 아니므로 ${say(v, false)}이다.`;
    const [b, c] = [-(n + q), n * q];
    return {
      branch: `${KIND[kind]} · ${ask ? "옳지 않은 것" : "옳은 것"}`,
      form: kind * 2 + ask,
      slots: kind === 3 ? [b, c] : [n],
      steps: [
        roster(kind, n, q),
        [...s.others.map(([v]) => v), s.v0].map(judge).join(" "),
        `따라서 ${ask ? "옳지 않은" : "옳은"} 것은 ${s.answer}이다.`,
      ],
      answer: s.answer,
      wrong: s.wrong,
    };
  },
  check(slots, form, choices) {
    const [kind, ask] = [Math.floor(form / 2), form % 2];
    const v = slots.map(int);
    const n = v[0];
    let all: number[];
    let facts: number[];
    if (kind === 3) {
      const [b, c] = v;
      all = range(-50, 50).filter((x) => x * x + b * x + c === 0);
      need(all.length === 2, "정수인 두 근이 아니다");
      facts = all;
    } else {
      all =
        kind === 0
          ? range(1, n).filter((d) => n % d === 0)
          : kind === 1
            ? range(n + 2, n + 200).filter((x) => (x - n) % 2 === 0)
            : range(-n, n).filter((x) => x * x < n);
      facts =
        kind === 0 ? [n] : kind === 1 ? [n + 2, n + 4] : [Math.max(...all)];
    }
    const ok = choices.filter((ch) => {
      const hit = /^\$(-?\d+)\\(in|notin) A\$$/.exec(ch.trim());
      need(!!hit, "보기를 읽을 수 없습니다.");
      const truth = all.includes(Number(hit![1])) === (hit![2] === "in");
      return ask ? !truth : truth;
    });
    need(ok.length === 1);
    return res(ok[0], ...facts);
  },
});
