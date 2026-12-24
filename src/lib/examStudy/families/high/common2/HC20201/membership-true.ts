/**
 * HC20201 B2 — 조건제시법으로 주어진 집합에 대해 «∈ · ∉»로 쓴 다섯 문장 가운데 옳은(옳지 않은) 것을 고른다
 * (기본 객관식). 오답 문장은 저마다 그 값이 원소인지를 거꾸로 믿는 잘못된 생각에서 나온다.
 */
import { int, need, range, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { divisors } from "../sets/core";
import { DIVISORS } from "./pre";

/** 0 N 의 약수 · 1 {2k+N ∣ k 는 자연수} · 2 {x ∣ x² < N, x 는 정수} */
function member(kind: number, n: number): (v: number) => boolean {
  if (kind === 0) return (v) => v > 0 && n % v === 0;
  if (kind === 1) return (v) => v >= 2 + n && (v - n) % 2 === 0;
  return (v) => v * v < n;
}
/** 문장의 후보 — [값, 그 값이 원소인지를 거꾸로 믿게 하는 잘못된 생각] */
function pool(kind: number, n: number): [number, string][] {
  if (kind === 0)
    return [
      [n, `자기 자신 $${n}$은 약수가 아니라고 보았다.`],
      [1, `$1$은 약수가 아니라고 보았다.`],
      [2 * n, `$${n}$의 배수인 $${2 * n}$을 약수로 보았다.`],
      [
        divisors(n)[1],
        `$${n}\\div ${divisors(n)[1]}$을 해 보지 않고 약수가 아니라고 보았다.`,
      ],
      [n - 1, `$${n}$보다 작은 자연수를 모두 약수로 보았다.`],
      [0, `$0$도 약수로 보았다.`],
    ];
  if (kind === 1)
    return [
      [n, `$k$에 $0$을 넣어 $${n}$도 원소로 보았다.`],
      [n + 2, `$k=1$일 때를 빠뜨려 $${n + 2}$는 원소가 아니라고 보았다.`],
      [n + 1, `짝수와 홀수를 가르지 않아 $${n + 1}$도 원소로 보았다.`],
      [n + 20, `큰 수는 원소가 아니라고 보아 $${n + 20}$을 뺐다.`],
      [n - 2, `$k$에 $-1$을 넣어 $${n - 2}$도 원소로 보았다.`],
    ];
  const r = Math.sqrt(n) - 1;
  return [
    [-r, `음의 정수를 넣지 않아 $${-r}$은 원소가 아니라고 보았다.`],
    [r + 1, `$${r + 1}^2=${n}$이어도 부등식이 성립한다고 보았다.`],
    [0, `$0$은 원소가 아니라고 보았다.`],
    [r, `$${r}^2<${n}$을 따져 보지 않고 $${r}$을 뺐다.`],
    [
      -(r + 1),
      `$(${-(r + 1)})^2$을 음수로 보아 $${-(r + 1)}$도 원소로 보았다.`,
    ],
  ];
}
const say = (v: number, inside: boolean) =>
  `$${v}${inside ? "\\in" : "\\notin"} A$`;
const KIND = ["약수", "자연수 k 로 만든 수", "제곱의 부등식"];

/** [꼴, N, 묻는 것(0 옳은 것 · 1 옳지 않은 것), 정답 문장 차례] */
type A = [number, number, number, number];
function statements(kind: number, n: number, ask: number, at: number) {
  const m = member(kind, n);
  const p = pool(kind, n);
  if (new Set(p.map(([v]) => v)).size !== p.length) return undefined;
  const v0 = p[at][0];
  const answer = say(v0, ask ? !m(v0) : m(v0));
  const wrong = p
    .filter((_, i) => i !== at)
    .slice(0, 4)
    .map(([v, why]): Wrong => [say(v, ask ? m(v) : !m(v)), why]);
  return { answer, wrong, p, m };
}
/** 집합을 원소나열법으로 적은 해설의 첫 줄과 중간값 */
function roster(kind: number, n: number): [string, number[]] {
  if (kind === 0) {
    const d = divisors(n);
    return [
      `$${n}$의 약수는 $${d.join(", ")}$이므로 $A=\\{${d.join(", ")}\\}$이다.`,
      [d.at(-1)!],
    ];
  }
  if (kind === 1)
    return [
      `$2k+${n}$에 $k=1, 2, 3, \\cdots$을 차례로 넣으면 $A=\\{${n + 2}, ${n + 4}, ${n + 6}, \\cdots\\}$이다.`,
      [n + 2, n + 4],
    ];
  const r = Math.sqrt(n) - 1;
  return [
    `$x^2<${n}$을 만족시키는 정수는 $-${r}\\le x\\le ${r}$인 정수이므로 $A=\\{${range(-r, r).join(", ")}\\}$이다.`,
    [r],
  ];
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
  pre: [DIVISORS],
  prompt: [
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 약수}\\}$일 때, 다음 중 옳은 것은?",
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 약수}\\}$일 때, 다음 중 옳지 않은 것은?",
    "집합 $A=\\{2k+@\\mid k\\text{는 자연수}\\}$일 때, 다음 중 옳은 것은?",
    "집합 $A=\\{2k+@\\mid k\\text{는 자연수}\\}$일 때, 다음 중 옳지 않은 것은?",
    "집합 $A=\\{x\\mid x^2<@,\\ x\\text{는 정수}\\}$일 때, 다음 중 옳은 것은?",
    "집합 $A=\\{x\\mid x^2<@,\\ x\\text{는 정수}\\}$일 때, 다음 중 옳지 않은 것은?",
  ],
  args: [],
  more: {
    domain:
      "약수: 12 · 18 · 20 · 28 · 남는 수 1 · 3 · 4 · 5 · 제곱의 부등식: 9 · 16 · 25",
    when: "문장의 값 다섯이 서로 다르다. 제곱의 부등식의 N 은 제곱수(N 을 하나 바꾸면 원소가 바뀐다).",
    branch: "꼴 셋 × 옳은 것 / 옳지 않은 것",
    load: "원소 열두 개 이하",
    each: () => {
      const out: A[] = [];
      const ns = [
        [12, 18, 20, 28],
        [1, 3, 4, 5],
        [9, 16, 25],
      ];
      for (const at of [0, 1, 2, 3, 4])
        for (const kind of [0, 1, 2])
          for (const n of ns[kind])
            for (const ask of [0, 1]) out.push([kind, n, ask, at]);
      return out.filter((a) => statements(...a));
    },
    count: 10,
    // N 을 바꾸어도 판단은 같다 — 꼴 · 묻는 것 · 정답 문장의 생각이 열쇠
    twin: (kind, _n, ask, at) => `${kind},${ask},${at}`,
    audit: (kind, n, ask, at) => {
      const s = statements(kind, n, ask, at)!;
      // 오답 문장마다: 그 생각대로 원소인지를 거꾸로 믿으면 그 문장이 «묻는 것»에 맞아 보인다.
      for (const [v] of s.p.filter((_, i) => i !== at).slice(0, 4)) {
        const believed = !s.m(v);
        const looks = say(v, ask ? !believed : believed);
        if (!s.wrong.some(([w]) => w === looks))
          return `${v} 의 오답 문장이 생각과 맞지 않다`;
      }
      return false;
    },
  },
  make(kind, n, ask, at) {
    const s = statements(kind, n, ask, at)!;
    const [first] = roster(kind, n);
    const judge = (v: number) =>
      s.m(v)
        ? `$${v}$은 $A$의 원소이므로 ${say(v, true)}이다.`
        : `$${v}$은 $A$의 원소가 아니므로 ${say(v, false)}이다.`;
    const shown = s.p
      .map(([v]) => v)
      .filter(
        (v, i) =>
          i === at ||
          s.p
            .filter((_, j) => j !== at)
            .slice(0, 4)
            .some(([u]) => u === v),
      );
    return {
      branch: `${KIND[kind]} · ${ask ? "옳지 않은 것" : "옳은 것"}`,
      form: kind * 2 + ask,
      slots: [n],
      steps: [
        first,
        shown.map(judge).join(" "),
        `따라서 ${ask ? "옳지 않은" : "옳은"} 것은 ${s.answer}이다.`,
      ],
      answer: s.answer,
      wrong: s.wrong,
    };
  },
  check(slots, form, choices) {
    const n = int(slots[0]);
    const [kind, ask] = [Math.floor(form / 2), form % 2];
    const all =
      kind === 0
        ? range(1, n).filter((d) => n % d === 0)
        : kind === 1
          ? range(n + 2, n + 200).filter((v) => (v - n) % 2 === 0)
          : range(-n, n).filter((v) => v * v < n);
    const ok = choices.filter((c) => {
      const hit = /^\$(-?\d+)\\(in|notin) A\$$/.exec(c.trim());
      need(!!hit, "보기를 읽을 수 없습니다.");
      const truth = all.includes(Number(hit![1])) === (hit![2] === "in");
      return ask ? !truth : truth;
    });
    need(ok.length === 1);
    const facts =
      kind === 0 ? [n] : kind === 1 ? [n + 2, n + 4] : [Math.max(...all)];
    return res(ok[0], ...facts);
  },
});
