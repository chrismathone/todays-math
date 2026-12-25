/**
 * HC20202 B1 — <보기>의 집합 셋 가운데 공집합 · 무한집합 · 유한집합인 것을 모두 고른다(기본 객관식).
 *
 * 집합마다 수가 든 조건 하나이고(`$\{x\mid …\}$`), 해설은 그 수로 원소를 정해 분류한다. «유한집합인 것»에는 공집합도
 * 든다(원소의 개수가 0) — 공집합을 유한집합이 아니라고 보는 오해가 보기에 있다. 오답은 저마다 잘못 판단한 집합을 모두
 * 적고, 그 집합의 판단만 뒤집으면 그 보기가 된다(`audit`). 범위가 막힌 무한집합(0<x<1 인 실수)은 A4 의 판단이라 쓰지 않는다.
 */
import { eq, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { span } from "../sets/core";
import { chooseFour, joinReasons, L, PICKS, pickText, type Cand } from "./pick";

type Kind = "empty" | "finite" | "infinite";
/** 정답 번호를 돌리는 자리 — 조건의 수로 정한다 */
const targetOf = (...a: number[]) => a.reduce((s, x) => s + x, 0) % 5;
/** 두 끝의 차를 쓰는 이름(음수는 괄호) — 검산이 발문의 두 수로 같은 이름을 다시 짓는다 */
export const gapName = (lo: number, hi: number) =>
  `${hi}-${lo < 0 ? `(${lo})` : lo}`;
/** 묻는 것: 0 공집합 · 1 무한집합 · 2 유한집합 */
const ASK = ["공집합", "무한집합", "유한집합"] as const;
const inAsk = (ask: number, k: Kind) =>
  ask === 0 ? k === "empty" : ask === 1 ? k === "infinite" : k !== "infinite";
const EMPTY_NOT_FINITE = (l: string) =>
  `공집합은 원소가 없어 유한집합이 아니라고 보아 ${l}을 뺐다`;

type Fam = {
  /** 조건(수식 안) — @ 자리에 수 */
  cond: string;
  kind: (v: number) => Kind;
  /** 원소를 정하는 글(수가 든다) */
  reason: (v: number) => string;
  /** 묻는 것마다 이 집합을 잘못 판단하는 생각(없으면 그 판단은 보기에 쓰지 않는다) */
  mis: (v: number, l: string) => readonly (string | null)[];
};
const isPrime = (x: number) => x > 1 && span(2, x - 1).every((d) => x % d);
const FAMS: readonly Fam[] = [
  {
    cond: "x\\text{는 }@\\text{보다 작은 자연수}",
    kind: () => "empty",
    reason: (v) => `$${v}$보다 작은 자연수는 없다.`,
    mis: (_v, l) => [
      `$0$을 자연수로 보아 ${l}에 원소 $0$이 있다고 하여 ${l}이 공집합이 아니라고 보았다`,
      `자연수는 끝없이 많다는 것만 보고 ${l}을 무한집합으로 보았다`,
      EMPTY_NOT_FINITE(l),
    ],
  },
  {
    cond: "x^2+@=0,\\ x\\text{는 실수}",
    kind: () => "empty",
    reason: (v) =>
      `$x^2+${v}=0$에서 $x^2=-${v}$이고, 제곱하여 음수가 되는 실수는 없으므로 이를 만족시키는 실수 $x$는 없다.`,
    mis: (v, l) => [
      `«실수» 조건을 보지 않고 허수 $\\pm ${v === 1 ? "" : Math.sqrt(v)}i$도 원소로 보아 ${l}이 공집합이 아니라고 보았다`,
      null,
      EMPTY_NOT_FINITE(l),
    ],
  },
  {
    cond: "@<x<@,\\ x\\text{는 정수}",
    kind: () => "empty",
    reason: (v) =>
      `두 끝의 차가 $${gapName(v, v + 1)}=1$이므로 $${v}$와 $${v + 1}$은 이웃한 정수이고, 그 사이에 있는 정수는 없다.`,
    mis: (v, l) => [
      `등호가 없는데 양 끝의 $${v}$, $${v + 1}$을 원소로 보아 ${l}이 공집합이 아니라고 보았다`,
      `«정수» 조건을 보지 않고 두 수 사이의 수가 끝없이 많다고 보아 ${l}을 무한집합으로 보았다`,
      EMPTY_NOT_FINITE(l),
    ],
  },
  {
    cond: "x\\text{는 }@\\text{의 배수인 홀수}",
    kind: (v) => (v % 2 === 0 ? "empty" : "infinite"),
    reason: (v) =>
      v % 2 === 0
        ? `$${v}$의 배수는 모두 짝수이므로 홀수인 것은 없다.`
        : `$${v}$의 배수 가운데 홀수는 $${v}, ${3 * v}, ${5 * v}, \\cdots$로 끝없이 많다.`,
    mis: (v, l) =>
      v % 2 === 0
        ? [
            `«홀수» 조건을 보지 않고 $${v}$의 배수 전체로 보아 ${l}이 공집합이 아니라고 보았다`,
            `«홀수» 조건을 보지 않고 $${v}$의 배수 전체로 보아 ${l}을 무한집합으로 보았다`,
            EMPTY_NOT_FINITE(l),
          ]
        : [
            `$${v}$의 배수로 $${2 * v}$, $${4 * v}$만 떠올리고 홀수가 없다고 하여 ${l}을 공집합으로 보았다`,
            null,
            null,
          ],
  },
  {
    cond: "x\\text{는 }@\\text{의 배수인 두 자리 자연수}",
    kind: () => "finite",
    reason: (v) =>
      `$${v}$의 배수인 두 자리 자연수는 $${span(10, 99)
        .filter((x) => x % v === 0)
        .join(", ")}$뿐이다.`,
    mis: (v, l) => [
      null,
      `«두 자리» 조건을 보지 않고 $${v}$의 배수 전체로 보아 ${l}을 무한집합으로 보았다`,
      `«두 자리» 조건을 보지 않고 $${v}$의 배수 전체로 보아 ${l}을 유한집합이 아니라고 보았다`,
    ],
  },
  {
    cond: "x^2<@,\\ x\\text{는 정수}",
    kind: () => "finite",
    reason: (v) => {
      const r = Math.floor(Math.sqrt(v - 1));
      return `$x^2<${v}$을 만족시키는 정수는 $${span(-r, r).join(", ")}$뿐이다.`;
    },
    mis: (_v, l) => [
      null,
      `«정수» 조건을 보지 않고 실수로 보아 ${l}을 무한집합으로 보았다`,
      `«정수» 조건을 보지 않고 실수로 보아 ${l}을 유한집합이 아니라고 보았다`,
    ],
  },
  {
    cond: "x\\text{는 }@\\text{의 배수인 소수}",
    kind: () => "finite",
    reason: (v) =>
      `$${v}$의 배수 가운데 소수는 $${v}$ 하나뿐이다(다른 배수는 $${v}$를 약수로 가져 소수가 아니다).`,
    mis: (v, l) => [
      `$${v}$ 자신도 $${v}$의 배수임을 보지 않고 ${l}을 공집합으로 보았다`,
      `$${v}$의 배수가 끝없이 많다는 것만 보고 ${l}을 무한집합으로 보았다`,
      `$${v}$의 배수가 끝없이 많다는 것만 보고 ${l}을 유한집합이 아니라고 보았다`,
    ],
  },
  {
    cond: "x\\text{는 }@\\text{보다 작은 정수}",
    kind: () => "infinite",
    reason: (v) =>
      `$${v}$보다 작은 정수는 $${v - 1}, ${v - 2}, \\cdots, 0, -1, -2, \\cdots$로 끝없이 많다.`,
    mis: (v, l) => [
      null,
      `음의 정수를 보지 않고 $1$부터 $${v - 1}$까지만 보아 ${l}을 무한집합이 아니라고 보았다`,
      `음의 정수를 보지 않고 $1$부터 $${v - 1}$까지만 보아 ${l}을 유한집합으로 보았다`,
    ],
  },
];
/** 꼴마다 넣는 수 */
const VALUES: readonly (readonly number[])[] = [
  [1],
  [4, 9, 1, 16],
  [3, -2, 5, -4],
  [4, 6, 2, 8],
  [23, 19, 31, 17],
  [10, 17, 5, 26],
  [7, 5, 11, 3],
  [4, 3, 6, 5],
];
/** 홀수 배수(무한)는 꼴 3 에 홀수를 넣은 것 — 따로 쓴다 */
const ODD_MULTIPLE: readonly number[] = [3, 5, 7, 9];

/** [묻는 것, 꼴 셋(8 은 꼴 3 의 홀수), 수의 차례 셋] */
type A = [number, number, number, number, number, number, number];
type Row = { fam: Fam; v: number; kind: Kind; famId: number };
function rows(
  f1: number,
  f2: number,
  f3: number,
  i1: number,
  i2: number,
  i3: number,
): Row[] {
  return [
    [f1, i1],
    [f2, i2],
    [f3, i3],
  ].map(([f, i]) => {
    const fam = FAMS[f === 8 ? 3 : f];
    const vs = f === 8 ? ODD_MULTIPLE : VALUES[f];
    const v = vs[i % vs.length];
    return { fam, v, kind: fam.kind(v), famId: f };
  });
}
const setTexOf = (r: Row) => {
  let first = true;
  const body = r.fam.cond.replace(/@/g, () => {
    const out = first ? `${r.v}` : `${r.v + 1}`;
    first = false;
    return out;
  });
  return `\\{x\\mid ${body}\\}`;
};
/**
 * 이 줄을 잘못 판단하는 생각의 이름(재검토 HC20202a 결정 2) — 둘 이상의 꼴이 같이 하는 생각(«정수» 조건을 안 봄 ·
 * 공집합을 유한집합에서 뺌)은 이름이 같다. 생각이 없으면 null.
 */
function slipOf(ask: number, r: Row, l: string) {
  const t = r.fam.mis(r.v, l)[ask];
  if (!t) return null;
  if (t === EMPTY_NOT_FINITE(l)) return "공집합을 뺌";
  if (t.startsWith("«정수» 조건을 보지 않고")) return "정수 조건을 안 봄";
  return `${r.famId}`;
}
/** 보기 p 가 «적힌 생각을 모든 줄에 끝까지 적용한 결과»인가 — 뒤집힌 줄의 생각을 하는 줄은 모두 뒤집혀 있어야 한다 */
function whole(
  ask: number,
  r: readonly Row[],
  want: readonly number[],
  p: readonly number[],
) {
  const bad = [0, 1, 2].filter((i) => p.includes(i) !== want.includes(i));
  const slips = new Set(bad.map((i) => slipOf(ask, r[i], L[i])));
  return [0, 1, 2].every(
    (i) => bad.includes(i) || !slips.has(slipOf(ask, r[i], L[i])),
  );
}
function choose(ask: number, r: readonly Row[], target: number) {
  const want = [0, 1, 2].filter((i) => inAsk(ask, r[i].kind));
  const answer = pickText(want);
  const answerAt = PICKS.findIndex((p) => pickText(p) === answer);
  const cands: Cand[] = [];
  PICKS.forEach((p, at) => {
    if (at === answerAt) return;
    const bad = [0, 1, 2].filter((i) => p.includes(i) !== want.includes(i));
    const texts = bad.map((i) => r[i].fam.mis(r[i].v, L[i])[ask]);
    if (texts.every((t) => t) && whole(ask, r, want, p))
      cands.push({ at, bad: bad.length, text: joinReasons(texts as string[]) });
  });
  const wrong = chooseFour(answerAt, cands, target).map((x): Wrong => [
    pickText(PICKS[x.at]!),
    x.text,
  ]);
  return { answer, wrong, want };
}
const conclude = (ask: number, l: string, k: Kind) => {
  if (ask === 0)
    return k === "empty"
      ? `따라서 ${l}은 공집합이다.`
      : `따라서 ${l}은 공집합이 아니다.`;
  if (ask === 1)
    return k === "infinite"
      ? `따라서 ${l}은 무한집합이다.`
      : `따라서 ${l}은 무한집합이 아니다.`;
  if (k === "empty")
    return `따라서 ${l}은 공집합이고, 공집합은 원소의 개수가 $0$인 유한집합이다.`;
  return k === "finite"
    ? `따라서 ${l}은 유한집합이다.`
    : `따라서 ${l}은 무한집합이다.`;
};

export const finiteInfiniteEmpty = spec<A>({
  key: "finite-infinite-empty",
  format: "객관식",
  difficulty: "기본",
  title: "공집합 · 무한집합 · 유한집합인 것 고르기",
  ability: "understanding",
  plan: "집합마다 조건을 풀어 원소를 정하고, 원소가 없는지 · 끝없이 많은지 · 셀 수 있는지로 분류한다.",
  why: "집합 셋의 원소를 하나씩 정해 분류한다. 공집합은 원소의 개수가 0 인 유한집합이다.",
  concepts: [1, 2],
  pre: [],
  prompt: [
    "다음 <보기>에서 공집합인 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $@$\nㄴ. $@$\nㄷ. $@$",
    "다음 <보기>에서 무한집합인 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $@$\nㄴ. $@$\nㄷ. $@$",
    "다음 <보기>에서 유한집합인 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $@$\nㄴ. $@$\nㄷ. $@$",
  ],
  args: [],
  more: {
    domain:
      "조건의 꼴 아홉(작은 자연수 · 실수인 제곱근 · 이웃한 정수 사이 · 짝수와 홀수의 배수인 홀수 · 두 자리 배수 · 제곱의 부등식 · 배수인 소수 · 작은 정수) × 수 넷",
    when: "묻는 것에 드는 집합과 들지 않는 집합이 하나 이상씩 있고, 잘못 판단하는 생각으로 설명되는 오답이 넷 이상이다. «유한집합»을 물을 때는 공집합이 하나 이상 있다(공집합을 빼는 오해가 보기에 들게).",
    branch: "공집합 / 무한집합 / 유한집합을 묻는다",
    load: "원소 아홉 개 이하",
    each: () => {
      const out: A[] = [];
      const fams = span(0, 8);
      for (const i of span(0, 3))
        for (const ask of [0, 1, 2])
          for (const a of fams)
            for (const b of fams)
              for (const c of fams)
                if (a < b && b < c) out.push([ask, a, b, c, i, i + 1, i + 2]);
      // 재검토 HC20202a 전반 막는 흠 2: 옛 14 의 ㄱ «1 보다 작은 자연수» 를 «19 의 배수인 두 자리 자연수» 로 — 그 자리에서
      // 바꾸어 다른 문항의 차례를 그대로 둔다
      const at = out.findIndex(
        (x) => x.join() === [2, 0, 1, 7, 0, 1, 2].join(),
      );
      if (at >= 0) out[at] = [2, 4, 1, 7, 1, 1, 2];
      return out;
    },
    test: (ask, a, b, c, i1, i2, i3) => {
      const r = rows(a, b, c, i1, i2, i3);
      const inside = r.filter((x) => inAsk(ask, x.kind)).length;
      if (inside === 0 || inside === 3) return "모두 들거나 모두 안 듦";
      if (ask === 2 && !r.some((x) => x.kind === "empty"))
        return "유한집합을 묻는데 공집합이 없음";
      // 같은 꼴(짝수 · 홀수 배수의 홀수)이 둘이면 꼴 하나만 보고 판단한다
      if (r.filter((x) => x.fam === FAMS[3]).length > 1)
        return "같은 조건이 둘";
      return (
        choose(ask, r, 0).wrong.length < 4 && "설명되는 오답이 넷보다 적음"
      );
    },
    count: 10,
    // 수와 놓인 차례는 판단을 바꾸지 않는다 — 묻는 것과 꼴(분류까지)의 묶음이 열쇠
    twin: (ask, a, b, c, i1, i2, i3) =>
      `${ask}|${rows(a, b, c, i1, i2, i3)
        .map((r, i) =>
          ask === 0 && i === 0 && r.famId <= 2 ? "e" : `${r.famId}`,
        )
        .sort()
        .join(",")}`,
    audit: (ask, a, b, c, i1, i2, i3) => {
      const r = rows(a, b, c, i1, i2, i3);
      const { wrong, want } = choose(ask, r, targetOf(ask, a, b, c, i1));
      for (const [w, why] of wrong) {
        // 설명에 적힌 집합의 판단만 뒤집으면 그 보기가 된다
        const named = L.map((l) =>
          new RegExp(`${l}(을|이|에)`).test(String(why)),
        );
        const got = L.filter((_, i) => want.includes(i) !== named[i]).join(
          ", ",
        );
        if (got !== w) return `오답 ${w}의 설명대로 고치면 ${got}이다`;
        // 적힌 생각을 모든 줄에 끝까지 적용해도 그 보기여야 한다
        const slips = new Set(
          [0, 1, 2]
            .filter((i) => named[i])
            .map((i) => slipOf(ask, r[i], L[i]!)),
        );
        const all = L.filter(
          (l, i) =>
            want.includes(i) !== (named[i] || slips.has(slipOf(ask, r[i], l))),
        ).join(", ");
        if (all !== w)
          return `오답 ${w}의 생각을 모든 줄에 적용하면 ${all}이다`;
      }
      return false;
    },
  },
  make(ask, a, b, c, i1, i2, i3) {
    const r = rows(a, b, c, i1, i2, i3);
    const { answer, wrong } = choose(ask, r, targetOf(ask, a, b, c, i1));
    return {
      branch: `${ASK[ask]}을 묻는다`,
      form: ask,
      slots: r.map(setTexOf),
      answer,
      steps: [
        ask === 2
          ? "원소가 없거나 원소가 유한개인 집합이 유한집합이고, 원소가 끝없이 많은 집합이 무한집합이다."
          : "조건을 풀어 원소를 정한 뒤, 원소가 하나도 없으면 공집합, 원소가 끝없이 많으면 무한집합이다.",
        ...r.map(
          (x, i) =>
            `${L[i]}. ${x.fam.reason(x.v)} ${conclude(ask, L[i], x.kind)}`,
        ),
        `따라서 ${ASK[ask]}인 것은 ${answer}이다.`,
      ],
      wrong,
    };
  },
  check(slots, form) {
    need(slots.length === 3);
    const W = (w: number) => span(-w, w);
    // 조건의 글을 읽어 원소를 센다 — 창을 넓혀도 개수가 늘면 무한집합이다
    const read = (s: string): [Kind, number[]] => {
      const num = [...s.matchAll(/-?\d+/g)].map((m) => Number(m[0]));
      const count = (pred: (x: number) => boolean) => {
        const [p, q] = [W(300).filter(pred).length, W(600).filter(pred).length];
        return p !== q ? "infinite" : p === 0 ? "empty" : "finite";
      };
      let kind: Kind;
      if (/보다 작은 자연수/.test(s)) kind = count((x) => x >= 1 && x < num[0]);
      else if (/=0/.test(s)) kind = num[1] > 0 ? "empty" : "finite";
      else if (/<x</.test(s)) kind = count((x) => num[0] < x && x < num[1]);
      else if (/배수인 홀수/.test(s))
        kind = count((x) => x % num[0] === 0 && Math.abs(x % 2) === 1);
      else if (/두 자리/.test(s))
        kind = count((x) => x >= 10 && x <= 99 && x % num[0] === 0);
      else if (/x\^2</.test(s)) kind = count((x) => x * x < num[1]);
      else if (/배수인 소수/.test(s))
        kind = count((x) => x % num[0] === 0 && isPrime(x));
      else if (/보다 작은 정수/.test(s)) kind = count((x) => x < num[0]);
      else throw Error("조건을 읽을 수 없습니다.");
      return [kind, num];
    };
    const got = slots.map((s) => read(String(s)));
    const answer = L.filter((_, i) => inAsk(form, got[i][0])).join(", ");
    need(answer.length > 0 && answer !== "ㄱ, ㄴ, ㄷ");
    // 집합마다 조건의 수가 해설에 그대로 있어야 한다(제곱 꼴은 지수 2 다음의 수 · x²+v=0 은 옮긴 −v)
    return res(
      answer,
      ...got.map(([, n], i) => {
        const s = String(slots[i]);
        if (/<x</.test(s))
          return [n[0]!, n[1]!, eq(gapName(n[0]!, n[1]!), n[1]! - n[0]!)];
        return /=0/.test(s) ? -n[1]! : /x\^2/.test(s) ? n[1]! : n[0]!;
      }),
    );
  },
});
