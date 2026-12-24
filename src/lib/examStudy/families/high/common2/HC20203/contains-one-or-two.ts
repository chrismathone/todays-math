/**
 * HC20203 H3 — p 또는 q 를 원소로 갖는(또는 둘 가운데 하나만 갖는) 부분집합의 개수, r 의 조건이 더해지기도 한다
 * (심화하 객관식 · 묶음 S3). p 를 가지는 경우와 p 없이 q 를 가지는 경우로 나누어 겹치지 않게 센다.
 *
 * 같은 문항: 원소의 값 · 집합의 꼴만 바꾼 것 — 열쇠는 «원소의 개수 · 조건».
 */
import { int, need, range, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { SUM_RULE } from "./pre";
import { divisors, pickAt, rosterTex, span } from "./sets";

/** [꼴(0 n 이하의 자연수 · 1 N 의 양의 약수), N, 조건(0 p 또는 q · 1 하나만 · 2 p 또는 q, r 없음 · 3 하나만, r 있음), p, q, r] */
type A = [number, number, number, number, number, number];
const setA = (kind: number, n: number) => (kind === 0 ? span(1, n) : divisors(n));
function countH3(n: number, c: number) {
  return c === 0 ? 3 * 2 ** (n - 2) : c === 1 ? 2 * 2 ** (n - 2) : c === 2 ? 3 * 2 ** (n - 3) : 2 * 2 ** (n - 3);
}
function wrongH3(n: number, c: number, p: number, q: number, r: number): Wrong[] {
  const right = countH3(n, c);
  const g = c >= 2 ? 2 ** (n - 3) : 2 ** (n - 2); // 나머지 원소의 경우
  const rest = c >= 2 ? n - 3 : n - 2;
  const list: Wrong[] = [
    [4 * g, `$${p}$를 갖는 것과 $${q}$를 갖는 것을 따로 세어 더해, 둘 다 갖는 것을 두 번 세었다.`],
    [c % 2 === 0 ? 2 * g : 3 * g, c % 2 === 0 ? `$${p}$, $${q}$ 가운데 하나만 갖는 것으로 읽어 둘 다 갖는 경우를 뺐다.` : `둘 가운데 «하나만»을 «적어도 하나»로 읽어 둘 다 갖는 경우를 넣었다.`],
    [2 * g, `$${p}$를 갖는 경우만 세었다.`],
    [c >= 2 ? (c === 2 ? 3 : 2) * 2 ** (n - 2) : g, c >= 2 ? `$${r}$의 조건을 보지 않았다.` : `$${p}$, $${q}$를 모두 갖는 경우만 세었다.`],
    [(c % 2 === 0 ? 3 : 2) * 2 * rest, `나머지 원소 $${rest}$개의 경우를 $2\\times ${rest}$로 셌다.`],
    [c % 2 === 0 ? 3 : 2, "나머지 원소는 넣지 않는 것으로 보아 $" + p + "$, $" + q + "$만 따졌다."],
    ...(c % 2 === 0
      ? [[(c === 2 ? 2 ** (n - 1) : 2 ** n) - 1, c === 2 ? `$${r}$를 갖지 않는 부분집합에서 공집합 하나만 뺐다.` : "모든 부분집합에서 공집합 하나만 뺐다."] as Wrong]
      : []),
  ];
  const out: Wrong[] = [];
  for (const w of list) if (w[0] !== right && Number(w[0]) > 0 && !out.some((o) => o[0] === w[0])) out.push(w);
  return out;
}
const HEAD = [
  "집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 부분집합 가운데",
  "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$의 부분집합 가운데",
];
const TAIL = [
  "$@$ 또는 $@$를 원소로 갖는 집합의 개수는?",
  "$@$, $@$ 가운데 하나만 원소로 갖는 집합의 개수는?",
  "$@$ 또는 $@$를 원소로 갖고 $@$는 원소로 갖지 않는 집합의 개수는?",
  "$@$, $@$ 가운데 하나만 원소로 갖고 $@$는 원소로 갖는 집합의 개수는?",
];
const PLAN: readonly A[] = [
  [0, 5, 0, 1, 2, 0],
  [1, 12, 1, 2, 3, 0],
  [0, 6, 2, 2, 5, 1],
  [1, 24, 3, 3, 4, 8],
  [0, 7, 1, 3, 4, 0],
  [1, 18, 0, 2, 9, 0],
  [0, 8, 3, 1, 8, 5],
  [1, 30, 2, 5, 6, 15],
  [0, 4, 0, 2, 3, 0],
  [1, 16, 1, 2, 8, 0],
  [0, 5, 2, 1, 5, 3],
  [1, 36, 3, 4, 9, 6],
  [0, 6, 1, 4, 6, 0],
  [1, 20, 0, 4, 5, 0],
];

export const containsOneOrTwo = spec<A>({
  key: "contains-one-or-two",
  format: "객관식",
  difficulty: "심화하",
  title: "두 원소 가운데 적어도 하나 또는 하나만 갖는 부분집합의 개수",
  ability: "reasoning",
  plan: "p 를 갖는 경우와 p 없이 q 를 갖는 경우로 나누어 겹치지 않게 세고, 다른 조건이 정한 원소는 덜어 낸다.",
  why: "«또는»과 «하나만»을 경우로 나누어 겹치지 않게 세고, 다른 원소의 조건을 함께 따져야 한다.",
  concepts: [6, 7],
  pre: [SUM_RULE],
  bundle: "S3",
  idle: { slots: [1, 2, 3], why: "조건의 원소를 A 의 다른 원소로 바꾸어도 경우의 수는 같다." },
  prompt: HEAD.flatMap((h) => TAIL.map((t) => `${h} ${t}`)),
  args: [],
  more: {
    domain: "원소 넷 ~ 아홉, 조건 넷(적어도 하나 · 하나만 · 각각에 r 의 조건)",
    when: "p, q, r 은 A 의 서로 다른 원소. 오답 넷이 서로 다르다. r 의 조건이 있으면 나머지 원소가 하나 이상.",
    branch: "p 또는 q / 하나만 / p 또는 q, r 없음 / 하나만, r 있음",
    load: "2⁸ = 256 이하",
    each: () => PLAN,
    test: (kind, n, c, p, q, r) => {
      const a = setA(kind, n);
      const used = c >= 2 ? [p, q, r] : [p, q];
      if (!used.every((x) => a.includes(x)) || new Set(used).size !== used.length) return "원소가 아님";
      if (a.length - used.length < 1 || a.length > 9) return "원소의 개수";
      return wrongH3(a.length, c, p, q, r).length < 4 && "오답이 모자람";
    },
    count: 10,
    twin: (kind, n, c) => `${setA(kind, n).length}:${c}`,
    same: (kind, n, c) => [`S3:pq:${setA(kind, n).length}:${c}`],
    // 묶음 S3 의 바탕(나머지 원소는 자유롭게)만 — 두 경우로 나누지 않고 p 를 갖는 것과 q 를 갖는 것을 더한 수
    drop: (kind, n, c) => {
      const m = setA(kind, n).length;
      return 4 * (c >= 2 ? 2 ** (m - 3) : 2 ** (m - 2));
    },
    audit: (kind, n, c, p, q, r) => {
      const m = setA(kind, n).length;
      return wrongH3(m, c, p, q, r).some(([v]) => v === countH3(m, c)) && "오답이 정답과 같다";
    },
  },
  make(kind, n, c, p, q, r) {
    const a = setA(kind, n);
    const m = a.length;
    const v = countH3(m, c);
    const rest = c >= 2 ? m - 3 : m - 2;
    const g = 2 ** rest;
    const rWord = c === 2 ? `$${r}$는 넣지 않고 ` : c === 3 ? `$${r}$는 넣고 ` : "";
    return {
      branch: ["p 또는 q", "하나만", "p 또는 q, r 없음", "하나만, r 있음"][c],
      form: kind * 4 + c,
      slots: c >= 2 ? [n, p, q, r] : [n, p, q],
      answer: `$${v}$`,
      // 계획의 차례로 정답 자리를 돌린다 — 조건의 꼴로 정답 번호가 정해지지 않게
      wrong: pickAt(
        wrongH3(m, c, p, q, r) as [number, string][],
        v,
        PLAN.findIndex((x) => x[0] === kind && x[1] === n && x[2] === c && x[3] === p && x[4] === q && x[5] === r),
      ),
      steps: [
        `$A=${rosterTex(a)}$이므로 원소는 $${m}$개이다. ${rWord}$${p}$, $${q}$를 뺀 나머지 원소 $${rest}$개는 넣거나 넣지 않는 $2^{${rest}}=${g}$가지씩이다.`,
        c % 2 === 0
          ? `(ⅰ) $${p}$를 갖는 경우: $${q}$는 넣거나 넣지 않으므로 $2\\times ${g}=${2 * g}$개. (ⅱ) $${p}$는 갖지 않고 $${q}$를 갖는 경우: $${g}$개.`
          : `(ⅰ) $${p}$만 갖는 경우: $${g}$개. (ⅱ) $${q}$만 갖는 경우: $${g}$개.`,
        `따라서 구하는 개수는 $${c % 2 === 0 ? `${2 * g}+${g}` : `${g}+${g}`}=${v}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [kind, c] = [Math.floor(form / 4), form % 4];
    const v = slots.map(int);
    const n = v[0];
    const a = kind === 0 ? range(1, n) : range(1, n).filter((d) => n % d === 0);
    const [p, q, r] = v.slice(1);
    need([p, q, ...(c >= 2 ? [r] : [])].every((x) => a.includes(x)) && a.length <= 10);
    let total = 0;
    for (let mask = 0; mask < 1 << a.length; mask += 1) {
      const s = a.filter((_, i) => mask & (1 << i));
      const [hp, hq] = [s.includes(p), s.includes(q)];
      const okPQ = c % 2 === 0 ? hp || hq : hp !== hq;
      const okR = c === 2 ? !s.includes(r) : c === 3 ? s.includes(r) : true;
      if (okPQ && okR) total += 1;
    }
    const g = 2 ** (a.length - (c >= 2 ? 3 : 2));
    return res(total, [a.length, g]);
  },
});
