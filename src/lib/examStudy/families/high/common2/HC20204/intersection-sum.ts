/**
 * HC20204 B3 — x = ck + e 꼴로 주어진 집합과 약수 · 배수의 집합의 교집합의 원소의 합(기본 단답형).
 *
 * 판단 하나: 교집합은 두 집합에 모두 속하는 원소이다. A 를 k 에 1 부터 m 까지 넣어 나열하고, B 의 원소와 견준다.
 * 해설은 원소를 «x=4, 7, 10» 처럼 한 수식에 적어 검산이 모든 원소를 읽는다.
 *
 * 거르는 것: 합집합의 합 · k=0 을 넣은 합 · k=m 을 뺀 합이 정답과 같은 조건(그래서 e 는 B 의 원소이고 A 의 마지막
 * 원소는 교집합에 든다), 발문의 수 하나를 바꾸어도 답과 해설의 원소가 그대로인 조건.
 *
 * 재검토 HC20204a(결정 3 · 4): 배수의 집합(틀 1)은 상한을 A 의 원소 사이로 내려 상한을 빠뜨리면 다른 답이 되게 한다 —
 * 그래서 틀 1 은 A 의 마지막 원소가 B 밖이고 «k=m 을 뺌»은 늘 정답과 같아 그 잘못 대신 «상한을 빠뜨림» · «이하로 읽음»을 본다.
 * 25 · 29 는 21 · 23 과 상한만 달라 뺐다. 열 문항을 `each` 에 적는다.
 */
import { int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import {
  divisors,
  inter,
  loose,
  multiplesBelow,
  pairKey,
  signed,
  span,
  sum,
  sumTex,
  union,
} from "./sets";

const KEY = "intersection-sum";
/**
 * [틀, c, e, m, N, d] — A={x | x=ck+e, k 는 m 이하의 자연수}. 틀 0 은 B 가 N 의 양의 약수, 틀 1 은 B 가 N 보다
 * 작은 d 의 양의 배수.
 */
type Args = [
  form: number,
  c: number,
  e: number,
  m: number,
  N: number,
  d: number,
];
const setsOf = (
  form: number,
  c: number,
  e: number,
  m: number,
  N: number,
  d: number,
) => ({
  A: span(1, m).map((k) => c * k + e),
  B: form === 0 ? divisors(N) : multiplesBelow(d, N),
});
/** 흔한 잘못마다의 합 */
export function slipsB3(...args: Args) {
  const { A, B } = setsOf(...args);
  const [form, , e, , N, d] = args;
  const common = {
    합집합: sum(union(A, B)),
    "k=0 을 넣음": sum(inter([...A, e], B)),
  };
  if (form === 0)
    return { ...common, "k=m 을 뺌": sum(inter(A.slice(0, -1), B)) };
  return {
    ...common,
    "상한을 빠뜨림": sum(A.filter((x) => x % d === 0)),
    "이하로 읽음": sum(A.filter((x) => x % d === 0 && x <= N)),
  };
}

function check(slots: readonly string[], form: number) {
  const v = slots.map(int);
  const [c, e, m] = v as [number, number, number];
  need(c > 1 && m >= 2);
  const A = Array.from({ length: m }, (_, i) => c * (i + 1) + e);
  let B: number[];
  if (form === 0) {
    const N = v[3]!;
    need(N > 1);
    B = Array.from({ length: N }, (_, i) => i + 1).filter((x) => N % x === 0);
  } else {
    const [L, d] = [v[3]!, v[4]!];
    need(d > 0 && L > d);
    B = Array.from({ length: L - 1 }, (_, i) => i + 1).filter(
      (x) => x % d === 0,
    );
  }
  const I = A.filter((x) => B.includes(x));
  need(I.length >= 2, "교집합의 원소가 둘보다 적습니다.");
  const total = I.reduce((s, x) => s + x, 0);
  return res(total, [...A, ...B, total]);
}

export const intersectionSum = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "두 집합의 교집합의 원소의 합",
  ability: "calculation",
  plan: "k 에 1 부터 차례로 넣어 A 를 나열하고, B 의 원소 가운데 A 에도 속하는 것만 모아 더한다.",
  why: "조건제시법의 집합을 나열하고 교집합의 뜻대로 두 집합에 모두 속하는 원소를 한 번 고른다.",
  concepts: [2],
  pre: [],
  signed: true,
  prompt: [
    "두 집합 $A=\\{x\\mid x=@k+@,\\ k\\text{는 }@\\text{ 이하의 자연수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 집합 $A\\cap B$의 모든 원소의 합을 구하시오.",
    "두 집합 $A=\\{x\\mid x=@k+@,\\ k\\text{는 }@\\text{ 이하의 자연수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{보다 작은 }@\\text{의 양의 배수}\\}$에 대하여 집합 $A\\cap B$의 모든 원소의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "c 는 2 ~ 5, e 는 1 ~ 4, m 은 4 ~ 9. B 는 약수가 여섯 개 이상인 12 ~ 72 의 수의 양의 약수, 또는 d = 2 ~ 6 의 N(20 ~ 50)보다 작은 양의 배수",
    when: "교집합의 원소가 둘 이상이고 합집합의 원소는 열둘 이하이다. 흔한 잘못(합집합 · k=0 을 넣음 · k=m 을 뺌)의 합이 정답과 다르다.",
    branch: "B 가 약수의 집합 / 배수의 집합",
    load: "합집합의 원소 열둘 이하",
    each: () => [
      [1, 2, 3, 9, 18, 3],
      [0, 2, 1, 4, 36, 0],
      [1, 3, 4, 6, 18, 2],
      [0, 2, 1, 4, 45, 0],
      [0, 3, 3, 7, 24, 0],
      [1, 2, 4, 6, 16, 4],
      [0, 2, 4, 5, 56, 0],
      [0, 3, 1, 5, 64, 0],
    ],
    test: (...args) => {
      const { A, B } = setsOf(...args);
      const I = inter(A, B);
      const total = sum(I);
      if (I.length < 2) return "교집합의 원소가 둘보다 적다";
      if (union(A, B).length > 12) return "합집합이 크다";
      if (I.length === A.length || I.length === B.length)
        return "한 집합이 다른 집합에 들어 있다";
      const slips = slipsB3(...args);
      if ("상한을 빠뜨림" in slips && slips["상한을 빠뜨림"] === total)
        return "상한이 답에 쓰이지 않는다";
      const hit = Object.entries(slips)
        .filter(([k]) => k !== "이하로 읽음")
        .find(([, v]) => v === total);
      if (hit) return `잘못 «${hit[0]}»의 합이 정답과 같다`;
      return loose(build(...args), (s, f) => check(s, f));
    },
    count: 10,
    same: (...args) => {
      const { A, B } = setsOf(...args);
      return [pairKey("cap", A, B)];
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

function build(...args: Args): HighCase {
  const [form, c, e, m, N, d] = args;
  const { A, B } = setsOf(...args);
  const I = inter(A, B);
  const total = sum(I);
  return {
    branch: form === 0 ? "B 가 약수의 집합" : "B 가 배수의 집합",
    form,
    slots: form === 0 ? [c, e, m, N] : [c, e, m, N, d],
    answer: `$${total}$`,
    steps: [
      `$x=${c}k${signed(e)}$에 $k=1, 2, \\cdots, ${m}$을 차례로 넣으면 $x=${A.join(", ")}$이고, 이것이 $A$의 원소이다.`,
      form === 0
        ? `$${N}$의 양의 약수는 $${B.join(", ")}$이다.`
        : `$B$의 원소는 $${B.join(", ")}$이다.`,
      `두 집합에 모두 속하는 원소는 $${I.join(", ")}$이므로 $A\\cap B$의 모든 원소의 합은 $${sumTex(I)}=${total}$이다.`,
    ],
  };
}
