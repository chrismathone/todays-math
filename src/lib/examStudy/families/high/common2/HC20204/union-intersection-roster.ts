/**
 * HC20204 B1 — 조건으로 주어진 두 집합의 교집합 · 합집합을 원소나열법으로 고른다(기본 객관식).
 *
 * 판단 하나: 교집합은 «두 집합에 모두 속하는» 원소, 합집합은 «적어도 한 집합에 속하는» 원소이다. 두 집합은
 * 약수의 집합 둘, 또는 약수의 집합과 «어떤 수보다 작은 배수»의 집합이다.
 *
 * 오답은 실제 잘못에서만 낸다: ∪ 와 ∩ 를 바꿈 · 1 을 약수에서 빠뜨림 · 공약수 대신 최대공약수 · 최소공배수 하나 ·
 * 공통인 원소를 빼고 모음 · «작은»을 «이하»로 읽음 · 배수의 크기 조건을 빠뜨림. 오답마다 그 잘못대로 다시 만든
 * 집합이 보기와 같은지 `audit`이 다른 길(원소마다 조건을 따짐)로 본다.
 */
import { need, int, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { spread } from "../../common1/grid";
import {
  divisors,
  gcd,
  inter,
  multiplesBelow,
  pairKey,
  roster,
  sameSet,
  span,
  union,
  uniq,
  words,
} from "./sets";

const KEY = "union-intersection-roster";
/** [발문 틀, a, b, d] — 틀 0 · 1 은 B 가 b 의 양의 약수, 틀 2 · 3 은 B 가 b 보다 작은 d 의 양의 배수. 틀 0 · 2 는 ∩ */
type Args = [form: number, a: number, b: number, d: number];
const NUMS = [12, 16, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48];
const isCap = (form: number) => form % 2 === 0;
const setsOf = (form: number, a: number, b: number, d: number) => {
  const A = divisors(a);
  const B = form < 2 ? divisors(b) : multiplesBelow(d, b);
  return { A, B };
};
const resultOf = (form: number, a: number, b: number, d: number) => {
  const { A, B } = setsOf(form, a, b, d);
  return isCap(form) ? inter(A, B) : union(A, B);
};
const st = (xs: readonly number[]) => `$${roster(xs)}$`;

/** 오답마다 [집합, 까닭, 다른 길로 다시 만든 집합] */
function slips(form: number, a: number, b: number, d: number) {
  const { A, B } = setsOf(form, a, b, d);
  const I = inter(A, B);
  const U = union(A, B);
  // 다른 길: 1 ~ 60 의 정수마다 조건을 따진다.
  const all = span(1, 60);
  const inA = (x: number) => a % x === 0;
  const inB = (x: number) => (form < 2 ? b % x === 0 : x % d === 0 && x < b);
  const out: { v: number[]; why: string; again: number[] }[] = [];
  if (isCap(form)) {
    out.push({
      v: U,
      why: "교집합 대신 두 집합의 원소를 모두 모은 합집합을 구했다.",
      again: all.filter((x) => inA(x) || inB(x)),
    });
    if (form === 0) {
      out.push(
        {
          v: I.filter((x) => x !== 1),
          why: "$1$이 모든 수의 양의 약수임을 빠뜨려 두 집합에서 $1$을 뺐다.",
          again: all.filter((x) => x > 1 && inA(x) && inB(x)),
        },
        {
          v: [gcd(a, b)],
          why: `공통인 원소를 모두 모으지 않고 최대공약수 $${gcd(a, b)}$ 하나만 적었다.`,
          again: [Math.max(...all.filter((x) => inA(x) && inB(x)))],
        },
        {
          v: U.filter((x) => !I.includes(x)),
          why: "교집합의 뜻을 거꾸로 읽어, 두 집합에 모두 속하는 원소를 빼고 나머지 원소를 모았다.",
          again: all.filter((x) => inA(x) !== inB(x)),
        },
      );
    } else {
      out.push(
        {
          v: uniq([...I, b]),
          why: `$${b}$보다 작은 배수를 $${b}$ 이하의 배수로 읽어 $${b}$를 $B$에 넣었다.`,
          again: all.filter((x) => inA(x) && x % d === 0 && x <= b),
        },
        {
          v: I.filter((x) => x !== d),
          why: `$${d}$ 자신을 $${d}$의 양의 배수로 보지 않아 $${d}$를 뺐다.`,
          again: all.filter((x) => inA(x) && inB(x) && x > d),
        },
        {
          v: A.filter((x) => x % d === 0),
          why: `$${b}$보다 작다는 조건을 빠뜨리고 $A$의 원소 가운데 $${d}$의 배수를 모두 골랐다.`,
          again: all.filter((x) => inA(x) && x % d === 0),
        },
      );
    }
  } else {
    out.push(
      {
        v: I,
        why: "합집합 대신 두 집합에 모두 속하는 원소만 모은 교집합을 구했다.",
        again: all.filter((x) => inA(x) && inB(x)),
      },
      {
        v: U.filter((x) => !I.includes(x)),
        why: "두 집합에 모두 속하는 원소는 한 번만 써야 하는데 아예 빼고 모았다.",
        again: all.filter((x) => inA(x) !== inB(x)),
      },
    );
    if (form === 1)
      out.push(
        {
          v: U.filter((x) => x !== 1),
          why: "$1$이 모든 수의 양의 약수임을 빠뜨려 두 집합에서 $1$을 뺐다.",
          again: all.filter((x) => x > 1 && (inA(x) || inB(x))),
        },
        {
          v: U.filter((x) => x !== a && x !== b),
          why: `$${a}$, $${b}$ 자신을 양의 약수로 보지 않아 두 수를 뺐다.`,
          // 한 수가 다른 수의 약수가 아니므로(`test`) a 는 B 에, b 는 A 에 없다.
          again: all.filter((x) => (inA(x) && x !== a) || (inB(x) && x !== b)),
        },
      );
    else
      out.push(
        {
          v: uniq([...U, b]),
          why: `$${b}$보다 작은 배수를 $${b}$ 이하의 배수로 읽어 $${b}$를 $B$에 넣었다.`,
          again: all.filter((x) => inA(x) || (x % d === 0 && x <= b)),
        },
        {
          v: U.filter((x) => x !== 1),
          why: "$1$이 모든 수의 양의 약수임을 빠뜨려 $A$에서 $1$을 뺐다.",
          again: all.filter((x) => (inA(x) && x > 1) || inB(x)),
        },
      );
  }
  return out;
}
const distinct = (form: number, a: number, b: number, d: number) => {
  const right = resultOf(form, a, b, d);
  const seen = new Set([right.join()]);
  return slips(form, a, b, d).filter(
    (s) => s.v.length > 0 && !seen.has(s.v.join()) && seen.add(s.v.join()),
  );
};

export const unionIntersectionRoster = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "조건으로 주어진 두 집합의 합집합과 교집합",
  ability: "calculation",
  plan: "두 집합을 원소나열법으로 나타낸 뒤, 교집합은 두 집합에 모두 속하는 원소를, 합집합은 적어도 한 집합에 속하는 원소를 모은다.",
  why: "두 집합의 원소를 나열하고 합집합 · 교집합의 뜻대로 원소를 한 번 모은다.",
  concepts: [1, 2],
  pre: [],
  prompt: [
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 집합 $A\\cap B$는?",
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 집합 $A\\cup B$는?",
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{보다 작은 }@\\text{의 양의 배수}\\}$에 대하여 집합 $A\\cap B$는?",
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{보다 작은 }@\\text{의 양의 배수}\\}$에 대하여 집합 $A\\cup B$는?",
  ],
  args: [],
  more: {
    domain:
      "a, b 는 12 ~ 48 의 약수가 많은 수 열둘, 배수의 집합은 d = 2 ~ 6 과 그보다 큰 d 의 배수 b",
    when: "약수끼리는 한 수가 다른 수의 약수가 아니고 공약수가 셋 이상이다. 배수의 집합은 b 가 d 의 배수이고, 교집합이면 b · d 가 A 의 원소이고 a > b, 합집합이면 b 가 A 의 원소가 아니다. 그래서 «작은»을 «이하»로 읽은 오답이 늘 정답과 다르다.",
    branch: "약수와 약수의 교집합 / 합집합, 약수와 배수의 교집합 / 합집합",
    load: "합집합의 원소 열 개 이하, 서로 다른 오답 넷",
    each: () => {
      const out: Args[] = [];
      for (const a of NUMS) {
        for (const b of NUMS)
          if (a < b) for (const f of [0, 1]) out.push([f, a, b, 0]);
        for (const d of [2, 3, 4, 5, 6])
          for (let b = 2 * d; b <= 40; b += d)
            for (const f of [2, 3]) out.push([f, a, b, d]);
      }
      return spread(out, KEY);
    },
    test: (form, a, b, d) => {
      const { A, B } = setsOf(form, a, b, d);
      const I = inter(A, B);
      const U = union(A, B);
      if (form < 2) {
        if (a % b === 0 || b % a === 0) return "한 수가 다른 수의 약수";
        if (I.length < 3) return "공약수가 셋보다 적다";
      } else {
        if (isCap(form)) {
          if (!A.includes(b) || !A.includes(d) || a <= b)
            return "교집합: b · d 가 A 에 없거나 a ≤ b";
          if (I.length < 2) return "교집합의 원소가 둘보다 적다";
        } else {
          if (A.includes(b)) return "합집합: b 가 A 에 있다";
          if (!I.length) return "공통인 원소가 없다";
        }
      }
      if (U.length > 10) return "합집합이 크다";
      if (!A.some((x) => !B.includes(x)) || !B.some((x) => !A.includes(x)))
        return "한 집합이 다른 집합에 들어 있다";
      // 발문의 수 하나를 1 키우면 답이 바뀐다(쓰이지 않는 수가 없다).
      const right = resultOf(form, a, b, d).join();
      const moved: Args[] = [
        [form, a + 1, b, d],
        [form, a, b + 1, d],
        ...(form < 2 ? [] : [[form, a, b, d + 1] as Args]),
      ];
      if (moved.some((m) => resultOf(...m).join() === right))
        return "발문의 수 하나를 바꾸어도 답이 같다";
      if (distinct(form, a, b, d).length < 4)
        return "서로 다른 오답이 넷이 안 된다";
      return false;
    },
    count: 10,
    twin: (form, a, b, d) => {
      const { A, B } = setsOf(form, a, b, d);
      return pairKey(isCap(form) ? "cap" : "cup", A, B);
    },
    // 재검토 HC20204a(결정 3): 두 집합이 같고 ∪ · ∩ 만 다른 두 문항은 서로의 답이 상대의 보기에 있다 — 연산을 뺀 열쇠도 둔다.
    same: (form, a, b, d) => {
      const { A, B } = setsOf(form, a, b, d);
      return [
        pairKey(isCap(form) ? "cap" : "cup", A, B),
        pairKey("sets", A, B),
      ];
    },
    audit(form, a, b, d) {
      for (const s of slips(form, a, b, d))
        if (!sameSet(s.v, s.again))
          return `오답 설명대로 다시 만든 집합이 보기와 다르다: ${s.why}`;
      return false;
    },
  },
  make(form, a, b, d) {
    const { A, B } = setsOf(form, a, b, d);
    const I = inter(A, B);
    const U = union(A, B);
    const wrong: Wrong[] = distinct(form, a, b, d).map((s) => [st(s.v), s.why]);
    const cap = isCap(form);
    const intro = `$A=${roster(A)}$, $B=${roster(B)}$이다.`;
    return {
      branch: `${form < 2 ? "약수와 약수" : "약수와 배수"}의 ${cap ? "교집합" : "합집합"}`,
      form,
      slots: form < 2 ? [a, b] : [a, b, d],
      answer: st(cap ? I : U),
      steps: cap
        ? [
            intro,
            `두 집합에 모두 속하는 원소는 ${words(I)}이므로 $A\\cap B=${roster(I)}$이다.`,
          ]
        : [
            intro,
            `두 집합 가운데 적어도 한 집합에 속하는 원소를 모두 모은다. 두 집합에 모두 속하는 ${words(I)}는 한 번씩만 쓴다.`,
            `따라서 $A\\cup B=${roster(U)}$이다.`,
          ],
      wrong,
    };
  },
  check(slots, form) {
    const v = slots.map(int);
    const a = v[0]!;
    need(a > 1, "약수의 집합이 아닙니다.");
    let B: number[];
    if (form < 2) {
      need(v[1]! > 1);
      B = span(1, v[1]!).filter((x) => v[1]! % x === 0);
    } else {
      const [lim, d] = [v[1]!, v[2]!];
      need(d > 0 && lim > d);
      B = span(1, lim - 1).filter((x) => x % d === 0);
    }
    const A = span(1, a).filter((x) => a % x === 0);
    // 다른 길: 원소마다 «두 집합에 모두» · «적어도 하나»를 따진다.
    const pool = uniq([...A, ...B]);
    const out = pool.filter((x) =>
      form % 2 === 0
        ? A.includes(x) && B.includes(x)
        : A.includes(x) || B.includes(x),
    );
    need(out.length > 0);
    return res(`$${roster(out)}$`);
  },
});
