/**
 * HC20201 B1 — <보기>의 모임 셋 가운데 집합인 것(기준이 분명한 것)을 고른다(기본 객관식).
 *
 * 모임마다 수 하나가 앞에 오고(`$수$` + 글), 해설은 그 수로 원소를 정하거나(집합) 그 수를 들어 기준이 사람마다
 * 다름을 적는다(집합이 아님) — 그래서 발문의 수를 바꾸면 해설의 중간값이 어긋난다(변조 시험).
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { divisors, span } from "../sets/core";

const isPrime = (x: number) => x > 1 && span(2, x - 1).every((d) => x % d);
const join = (xs: readonly number[]) => `$${xs.join(", ")}$`;
type Row = {
  k: number;
  tail: string;
  isSet: boolean;
  why: string;
  miss: string;
};

/** 기준이 분명한 모임 — 수 k 를 받아 [앞의 수, 글, 원소(도형의 모임은 null)] */
const SETS: readonly ((
  k: number,
) => readonly [number, string, number[] | null])[] = [
  (k) => [k, "보다 작은 자연수의 모임", span(1, k - 1)],
  (k) => [2 * k, "의 양의 약수의 모임", divisors(2 * k)],
  (k) => [k, "개의 변으로 이루어진 다각형의 모임", null],
  (k) => [k * k, "의 제곱근의 모임", [k, -k]],
  (k) => [k + 6, "보다 작은 소수의 모임", span(2, k + 5).filter(isPrime)],
  (k) => [
    k * k,
    " 이하의 제곱수인 자연수의 모임",
    span(1, k).map((x) => x * x),
  ],
  (k) => [
    k + 1,
    " 이하의 짝수인 자연수의 모임",
    span(1, k + 1).filter((x) => x % 2 === 0),
  ],
];
/** 기준이 사람마다 다른 모임 — [글, 해설의 흐릿한 말, 집합으로 보는 잘못된 생각(ㄱ 자리는 기호로 바뀐다)] */
const NOT_SETS: readonly (readonly [string, string, (k: number) => string])[] =
  [
    [
      "에 가까운 자연수의 모임",
      "«가까운»",
      (k) => `$${k}$에 «가까운» 수의 기준을 스스로 정해 ㄱ을 집합이라고 보았다`,
    ],
    [
      "보다 훨씬 큰 자연수의 모임",
      "«훨씬 큰»",
      (k) => `«훨씬 큰»을 «$${k}$보다 큰»으로 읽어 ㄱ을 집합이라고 보았다`,
    ],
    [
      "각형 가운데 둘레가 긴 도형의 모임",
      "둘레가 «긴»",
      (k) => `$${k}$각형이라는 조건만 보고 ㄱ을 집합이라고 보았다`,
    ],
    [
      "의 배수 가운데 큰 수의 모임",
      "«큰»",
      (k) => `«$${k}$의 배수»라는 말만 보고 ㄱ을 집합이라고 보았다`,
    ],
    [
      "개의 변으로 이루어진 다각형 가운데 넓은 도형의 모임",
      "«넓은»",
      (k) => `변이 $${k}$개라는 조건만 보고 ㄱ을 집합이라고 보았다`,
    ],
    [
      "보다 조금 작은 실수의 모임",
      "«조금 작은»",
      (k) => `«조금 작은»을 «$${k}$보다 작은»으로 읽어 ㄱ을 집합이라고 보았다`,
    ],
  ];
const VAGUE = /가까운|훨씬|긴 |큰 수|넓은|조금/;
const L = ["ㄱ", "ㄴ", "ㄷ"] as const;

/** [ㄱ ㄴ ㄷ 이 집합인지(1 · 0), 집합 꼴의 차례, 집합이 아닌 꼴의 차례, k] */
type A = [number, number, number, number, number, number];

function rows(
  okA: number,
  okB: number,
  okC: number,
  s: number,
  t: number,
  k: number,
): Row[] {
  let [si, ti] = [s, t];
  return [okA, okB, okC].map((on, i) => {
    const kk = k + 2 * i;
    if (on) {
      const [v, tail, xs] = SETS[si++ % SETS.length](kk);
      if (!xs)
        return {
          k: v,
          tail,
          isSet: true,
          why: `변의 개수가 $${v}$인지로 원소인지 아닌지를 정할 수 있으므로 집합이다.`,
          miss: `변의 개수가 $${v}$인지로 원소인지 정할 수 있는 ${L[i]}을 집합이 아니라고 보았다`,
        };
      return {
        k: v,
        tail,
        isSet: true,
        why: `$${v}$${tail.replace("의 모임", "")}는 ${join(xs)}로 정해지므로 집합이다.`,
        miss: `원소가 ${join(xs)}로 정해지는 ${L[i]}을 집합이 아니라고 보았다`,
      };
    }
    const [tail, word, miss] = NOT_SETS[ti++ % NOT_SETS.length];
    return {
      k: kk,
      tail,
      isSet: false,
      why: `$${kk}$${tail.replace("의 모임", "")}에서 ${word}의 기준이 사람마다 달라 원소를 정할 수 없으므로 집합이 아니다.`,
      miss: miss(kk).replace("ㄱ을", `${L[i]}을`),
    };
  });
}
/**
 * 고른 기호의 묶음마다, 잘못 판단한 모임을 모두 적는다(묶음이 다르면 설명도 다르다).
 * 보기의 짜임은 늘 같다 — 기호 하나 둘 · 둘 둘 · 셋 하나(«ㄱ, ㄴ, ㄷ»은 모든 문항에 있다). 정답이 아닌 묶음은
 * 잘못 판단한 모임이 적은 것부터 고른다.
 */
function choose(r: readonly Row[]): { answer: string; wrong: Wrong[] } {
  const pickOf = (pick: number[]) => pick.map((i) => L[i]).join(", ");
  const answer = L.filter((_, i) => r[i].isSet).join(", ");
  const why = (pick: number[]) => {
    const bad = [0, 1, 2].filter((i) => pick.includes(i) !== r[i].isSet);
    return {
      bad,
      text: `${bad.map((i, j) => (j < bad.length - 1 ? r[i].miss.replace(/보았다$/, "보았고") : r[i].miss)).join(", ")}.`,
    };
  };
  const want = (size: number, n: number) =>
    [[0], [1], [2], [0, 1], [0, 2], [1, 2]]
      .filter((p) => p.length === size && pickOf(p) !== answer)
      .sort((p, q) => why(p).bad.length - why(q).bad.length)
      .slice(0, n);
  const size = answer.split(", ").length;
  const picks = [
    [0, 1, 2],
    ...want(1, size === 1 ? 1 : 2),
    ...want(2, size === 2 ? 1 : 2),
  ];
  return { answer, wrong: picks.map((p): Wrong => [pickOf(p), why(p).text]) };
}

export const collectionIsASet = spec<A>({
  key: "collection-is-a-set",
  format: "객관식",
  difficulty: "기본",
  title: "집합인 모임 고르기",
  ability: "understanding",
  plan: "모임마다 원소가 되는 기준이 분명한지, 그 기준으로 원소를 정할 수 있는지 본다.",
  why: "모임 셋에서 기준이 분명한지 하나씩 판단한다.",
  concepts: [1],
  pre: [],
  prompt:
    "다음 <보기>에서 집합인 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $@$@\nㄴ. $@$@\nㄷ. $@$@",
  args: [],
  more: {
    domain:
      "모임의 수 k 는 5 ~ 8, 집합 꼴 일곱(수 · 도형 · 식) · 집합이 아닌 꼴 여섯",
    when: "집합인 모임과 집합이 아닌 모임이 하나 이상씩 있다(무엇이든 집합으로 보는 오해가 정답이 되지 않게).",
    branch: "집합인 것이 하나 / 둘",
    load: "원소 열 개 이하",
    each: () => {
      const out: A[] = [];
      const pats = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [1, 1, 0],
        [1, 0, 1],
        [0, 1, 1],
      ];
      for (const s of span(0, SETS.length - 1))
        for (const t of span(0, NOT_SETS.length - 1))
          for (const p of pats) out.push([...p, s, t, 5 + ((s + t) % 4)] as A);
      return out;
    },
    // 모임의 수를 하나 바꾼 값이 해설의 다른 자리(원소의 목록 · 다른 모임의 수)에 있으면 변조가 안 보인다.
    test: (a, b, c, s, t, k) => {
      const r = rows(a, b, c, s, t, k);
      const seen = new Set(
        r.flatMap((x) => [...x.why.matchAll(/\d+/g)].map((m) => Number(m[0]))),
      );
      return r.some((x) => seen.has(x.k + 1)) && "바꾼 수가 해설에 있음";
    },
    count: 7,
    // k 와 놓인 차례는 판단을 바꾸지 않는다 — 모임의 꼴의 묶음이 열쇠(검토 1 · 4: 같은 꼴 셋을 차례만 바꿈)
    twin: (a, b, c, s, t, k) =>
      rows(a, b, c, s, t, k)
        .map((r) => r.tail)
        .sort()
        .join("|"),
    // 오답의 설명은 그 보기에서 잘못 판단한 모임을 모두 적는다 — 적힌 모임의 판단만 뒤집으면 그 보기가 된다.
    audit: (a, b, c, s, t, k) => {
      const r = rows(a, b, c, s, t, k);
      const bad = r.findIndex((x) => x.isSet === VAGUE.test(x.tail));
      if (bad >= 0) return `${L[bad]}의 판정이 낱말 검사와 다르다`;
      const { wrong } = choose(r);
      for (const [w, why] of wrong) {
        const named = L.map((l) => String(why).includes(`${l}을`));
        const got = L.filter((_, i) => r[i].isSet !== named[i]).join(", ");
        if (got !== w) return `오답 ${w}의 설명대로 고치면 ${got}이다`;
      }
      return false;
    },
  },
  make(a, b, c, s, t, k) {
    const r = rows(a, b, c, s, t, k);
    const n = r.filter((x) => x.isSet).length;
    const answer = L.filter((_, i) => r[i].isSet).join(", ");
    return {
      branch: `집합인 것이 ${["", "하나", "둘"][n]}`,
      slots: r.flatMap((x) => [x.k, x.tail]),
      steps: [
        "기준이 분명하여 그 대상이 원소인지 아닌지를 정할 수 있는 모임이 집합이다.",
        ...r.map((x, i) => `${L[i]}. ${x.why}`),
        `따라서 집합인 것은 ${answer}이다.`,
      ],
      ...choose(r),
    };
  },
  check(slots) {
    need(slots.length === 6);
    const ok = [0, 1, 2].map((i) => !VAGUE.test(slots[2 * i + 1]));
    // 모임마다 앞의 수가 해설에 그대로 있어야 한다.
    const facts = [0, 1, 2].map((i) => Number(slots[2 * i]));
    return res(L.filter((_, i) => ok[i]).join(", "), ...facts);
  },
});
