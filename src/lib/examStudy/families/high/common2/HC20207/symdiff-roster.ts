/**
 * HC20207 B3 — 발문에서 X△Y=(X−Y)∪(Y−X) 로 정한 뒤, 조건으로 주어진 두 집합의 A△B 를 원소나열로 고른다
 * (기본 객관식 · 묶음 S). 어느 한쪽에만 속하는 원소를 모은다.
 *
 * 오답은 저마다 한 가지 잘못을 끝까지 따라간 집합이다: A∩B(교집합만) · A∪B(교집합까지 넣음) · A−B · B−A(한쪽 차집합만).
 * 같은 문항: 두 집합을 맞바꾼 것 · 집합을 그 여집합으로 바꾼 것(대칭차가 같다) — 열쇠는 두 집합의 모임.
 */
import { int, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { DIVISORS } from "./pre";
import {
  cap,
  cup,
  divisors,
  isPrime,
  listMath,
  minus,
  parseRoster,
  rosterTex,
  sameSet,
  span,
  sym,
} from "./sets";

/** [n, p, q, 꼴] — 꼴은 FORMS 의 번호, 쓰지 않는 수는 0 */
type A = [number, number, number, number];
/** 조건의 종류: 0 p 의 약수 · 1 p 의 배수 · 2 홀수 · 3 소수 */
const FORMS: readonly [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [1, 1],
  [0, 0],
  [2, 3],
];
const takes = (kind: number) => kind <= 1;
const COND = [
  "x\\text{는 }@\\text{의 양의 약수}",
  "x\\in U,\\ x\\text{는 }@\\text{의 배수}",
  "x\\in U,\\ x\\text{는 홀수}",
  "x\\in U,\\ x\\text{는 소수}",
];
function setOf(kind: number, n: number, p: number): number[] {
  const U = span(1, n);
  return [
    divisors(p),
    U.filter((x) => x % p === 0),
    U.filter((x) => x % 2 === 1),
    U.filter(isPrime),
  ][kind];
}
function partsB3(n: number, p: number, q: number, form: number) {
  const [ka, kb] = FORMS[form];
  const a = setOf(ka, n, p);
  const b = setOf(kb, n, takes(ka) ? q : p);
  return { a, b, s: sym(a, b) };
}
function wrongB3(n: number, p: number, q: number, form: number): Wrong[] {
  const { a, b } = partsB3(n, p, q, form);
  return [
    [`$${rosterTex(cap(a, b))}$`, "두 집합에 모두 속하는 원소만 모았다."],
    [
      `$${rosterTex(cup(a, b))}$`,
      "두 집합에 모두 속하는 원소까지 넣어 합집합을 구했다.",
    ],
    [`$${rosterTex(minus(a, b))}$`, "$B-A$를 빠뜨리고 $A-B$만 구했다."],
    [`$${rosterTex(minus(b, a))}$`, "$A-B$를 빠뜨리고 $B-A$만 구했다."],
  ];
}
const PROMPT = FORMS.map(
  ([ka, kb]) =>
    `두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=\\{x\\mid ${COND[ka]}\\}$, $B=\\{x\\mid ${COND[kb]}\\}$에 대하여 집합 $A\\triangle B$를 원소나열법으로 나타낸 것은?`,
);
const canon = (U: number[], s: number[]) => {
  const c = minus(U, s);
  return s.join() < c.join() ? s.join() : c.join();
};

export const symdiffRoster = spec<A>({
  key: "symdiff-roster",
  format: "객관식",
  difficulty: "기본",
  title: "조건으로 주어진 두 집합의 대칭차집합",
  ability: "understanding",
  plan: "A, B 를 원소나열법으로 나타낸 뒤, A 에만 속하는 원소와 B 에만 속하는 원소를 모은다.",
  why: "A△B 는 어느 한쪽에만 속하는 원소의 집합이다 — 두 집합에 모두 속하는 원소는 빠지고, 두 차집합을 함께 모은다.",
  concepts: [6],
  pre: [DIVISORS],
  bundle: "S",
  prompt: PROMPT,
  args: [],
  more: {
    domain: "n 은 8 ~ 12, 약수의 p 는 6 ~ n, 배수의 p · q 는 2 ~ 4",
    when: "A−B · B−A · A∩B 가 모두 비지 않는다 · 오답 넷이 서로 다르다.",
    branch: "두 조건의 종류",
    load: "원소 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 8; n <= 12; n += 1)
        FORMS.forEach(([ka, kb], f) => {
          const ps = ka === 0 ? span(6, n) : ka === 1 ? [2, 3, 4] : [0];
          const qs = !takes(ka)
            ? [0]
            : kb === 0
              ? span(6, n)
              : kb === 1
                ? [2, 3, 4]
                : [0];
          for (const p of ps)
            for (const q of qs)
              if (!(ka === kb && p >= q))
                out.push([n, p, takes(kb) && takes(ka) ? q : 0, f]);
        });
      const key = ([n, p, q, f]: A) => (n * 7 + p * 5 + q * 3 + f * 11) % 17;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (n, p, q, form) => {
      const { a, b } = partsB3(n, p, q, form);
      if (!minus(a, b).length || !minus(b, a).length || !cap(a, b).length)
        return "칸이 빔";
      if (a.length < 2 || b.length < 2 || sameSet(cup(a, b), span(1, n)))
        return "원소 수";
      const ws = wrongB3(n, p, q, form).map(([w]) => String(w));
      if (new Set([...ws, `$${rosterTex(sym(a, b))}$`]).size !== 5)
        return "오답이 겹침";
      const [ka, kb] = FORMS[form];
      const s = sym(a, b).join();
      const near: [number, number, number][] = [[n + 1, p, q]];
      if (takes(ka) || takes(kb)) near.push([n, p + 1, q]);
      if (takes(ka) && takes(kb)) near.push([n, p, q + 1]);
      if (near.some(([x, y, z]) => partsB3(x, y, z, form).s.join() === s))
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (n, p, q, form) => {
      const { a, b } = partsB3(n, p, q, form);
      const U = span(1, n);
      return [canon(U, a), canon(U, b)].sort().join("|");
    },
    same: (n, p, q, form) => {
      const { a, b } = partsB3(n, p, q, form);
      const U = span(1, n);
      // 조건이 같고 U 의 끝만 다른 것도 같은 문항이다(검토 HC20207a 가-1 · 11 과 14)
      const [ka, kb] = FORMS[form];
      const cond =
        ka === kb ? [p, q].sort((x, y) => x - y).join(",") : `${p},${q}`;
      return [
        `B3:${[canon(U, a), canon(U, b)].sort().join("|")}`,
        `B3c:${form}:${cond}`,
      ];
    },
    audit: (n, p, q, form) =>
      wrongB3(n, p, q, form).some(([w]) =>
        sameSet(parseRoster(String(w))!, partsB3(n, p, q, form).s),
      ) && "오답이 정답과 같다",
  },
  make(n, p, q, form) {
    const [ka, kb] = FORMS[form];
    const { a, b, s } = partsB3(n, p, q, form);
    const params = [p, q].filter(
      (v, i) =>
        (i === 0 ? takes(ka) || takes(kb) : takes(ka) && takes(kb)) && v > 0,
    );
    return {
      branch: `${ka}·${kb}`,
      form,
      slots: [n, ...params],
      answer: `$${rosterTex(s)}$`,
      wrong: wrongB3(n, p, q, form),
      steps: [
        `$A=${rosterTex(a)}$, $B=${rosterTex(b)}$이다.`,
        `$A-B$는 $A$에만 속하는 원소의 집합이므로 $A-B=${rosterTex(minus(a, b))}$이고, $B-A=${rosterTex(minus(b, a))}$이다.`,
        `두 집합에 모두 속하는 ${listMath(cap(a, b))}는 $A\\triangle B$에 속하지 않는다.`,
        `따라서 $A\\triangle B=(A-B)\\cup(B-A)=${rosterTex(s)}$이다.`,
      ],
    };
  },
  check(slots, form, choices) {
    const [ka, kb] = FORMS[form];
    const nums = slots.map(int);
    const n = nums[0];
    need(n >= 2 && n <= 30);
    const pa = takes(ka) ? nums[1] : 0;
    const pb = takes(kb) ? nums[takes(ka) ? 2 : 1] : 0;
    // 원소마다 두 조건을 따로 판정한다
    const inK = (kind: number, par: number, x: number) => {
      if (kind === 0) return par % x === 0;
      if (kind === 1) return x % par === 0;
      if (kind === 2) return x % 2 === 1;
      let d = 0;
      for (let y = 1; y <= x; y += 1) if (x % y === 0) d += 1;
      return d === 2;
    };
    const only: number[] = [];
    for (let x = 1; x <= Math.max(n, pa, pb); x += 1) {
      const inU = x <= n;
      const ia = inK(ka, pa, x) && (ka === 0 || inU);
      const ib = inK(kb, pb, x) && (kb === 0 || inU);
      if (ia !== ib) only.push(x);
    }
    const ok = choices.filter((c) => {
      const r = parseRoster(c);
      return r !== undefined && r.join() === only.join();
    });
    need(ok.length === 1);
    return res(ok[0]);
  },
});
