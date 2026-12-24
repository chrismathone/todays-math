/**
 * HC20205 A5 — A={x | x 는 k 의 약수}, B={x | x 는 m 의 약수} 에서 A−B=∅ 이고 B−A 의 원소가 r 개일 때 모든 자연수 k 의
 * 값의 합(응용 단답형 · 묶음 L⊂). A−B=∅ 이면 A⊂B 이므로 k 는 m 의 약수 — 여기까지는 HC20203 의 포함관계다. 더해지는
 * 판단: B−A 는 m 의 약수 가운데 k 의 약수가 아닌 것이므로 k 의 약수가 (m 의 약수의 개수)−r 개여야 한다.
 *
 * 같은 문항: m 의 소인수분해 꼴(지수의 묶음) · r 이 같은 것 — 소수의 이름만 바꾼 것.
 * 흔한 잘못: B−A 의 조건을 안 봄(m 의 약수 전부) · B−A 대신 A 의 원소를 r 개로 봄 — 모두 정답과 다르다.
 */
import { E, int, need, res } from "../../check";
import { spec } from "../../spec";
import { DIVISORS } from "./pre";
import { divisors, listMath, minus, rosterTex, sum, sumTex } from "./sets";

/** [m, r] */
type A = [number, number];
/** 소인수분해의 지수 묶음(큰 것부터) — 같은 문항의 열쇠 */
function shape(m: number) {
  const out: number[] = [];
  let n = m;
  for (let p = 2; n > 1; p += 1) {
    let e = 0;
    while (n % p === 0) {
      n /= p;
      e += 1;
    }
    if (e) out.push(e);
  }
  return out.sort((a, b) => b - a).join(".");
}
/** 발문의 두 수 [m, r] 에서 k 를 1 부터 m 까지 넣어 정의대로 견준 k 의 목록 */
export function solveA5(m: number, r: number) {
  const B = divisors(m);
  const out: number[] = [];
  for (let k = 1; k <= m; k += 1) {
    const A = divisors(k);
    if (minus(A, B).length === 0 && minus(B, A).length === r) out.push(k);
  }
  return out;
}

export const differenceEmptyLetters = spec<A>({
  key: "difference-empty-letters",
  format: "단답형",
  difficulty: "응용",
  title: "차집합이 공집합일 조건과 차집합의 원소의 개수",
  ability: "reasoning",
  plan: "A−B=∅ 를 A⊂B 로 바꾸어 k 가 m 의 약수임을 얻고, B−A 의 원소가 r 개가 되는 k 를 약수의 개수로 고른다.",
  why: "A−B=∅ 는 A⊂B 와 같고, 그때 B−A 는 B 에서 A 의 원소를 뺀 것이다 — 두 차집합의 조건을 따로 써야 k 가 정해진다.",
  concepts: [3, 6],
  pre: [DIVISORS],
  bundle: "L⊂",
  prompt:
    "두 집합 $A=\\{x\\mid x\\text{는 }k\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 $A-B=\\varnothing$이고 집합 $B-A$의 원소가 $@$개일 때, 모든 자연수 $k$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "m 은 약수가 여덟 ~ 열둘인 24 ~ 96, r 은 하나 ~ (m 의 약수의 개수 − 1)",
    when: "k 가 둘 이상 · 흔한 잘못이 모두 정답과 다르다 · 수 하나를 1 키우면 합이 달라진다.",
    branch: "k 가 둘 / 셋 이상",
    load: "약수 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (let m = 24; m <= 96; m += 1) {
        const d = divisors(m).length;
        if (d < 8 || d > 12) continue;
        for (let r = 1; r < d; r += 1) out.push([m, r]);
      }
      return out;
    },
    test: (m, r) => {
      const ks = solveA5(m, r);
      if (ks.length < 2) return "k 가 모자람";
      const v = sum(ks);
      if (v === sum(divisors(m))) return "B−A 를 안 보아도 같음";
      if (sum(divisors(m).filter((k) => divisors(k).length === r)) === v)
        return "A 를 r 개로 보아도 같음";
      if (sum(solveA5(m + 1, r)) === v || sum(solveA5(m, r + 1)) === v)
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (m, r) => `${shape(m)}:${r}`,
    same: (m, r) => [`A5:${shape(m)}:${r}`],
    // 묶음 L⊂ 의 바탕(A⊂B 로 바꾸어 k 가 m 의 약수)만 하고 B−A 의 조건을 안 본 답
    drop: (m) => sum(divisors(m)),
  },
  make(m, r) {
    const B = divisors(m);
    const ks = solveA5(m, r);
    const need_ = B.length - r;
    return {
      branch: ks.length === 2 ? "k 가 둘" : "k 가 셋 이상",
      slots: [m, r],
      answer: `$${sum(ks)}$`,
      steps: [
        `$A-B=\\varnothing$이면 $A$의 원소가 모두 $B$에 속하므로 $A\\subset B$이다. $k\\in A$이므로 $k\\in B$, 곧 $k$는 $${m}$의 약수이다. 거꾸로 $k$가 $${m}$의 약수이면 $k$의 약수는 모두 $${m}$의 약수이므로 $A\\subset B$이다.`,
        `$B=${rosterTex(B)}$이고, $B-A$는 $B$의 원소 가운데 $A$에 속하지 않는 것이다. $A\\subset B$이므로 $B-A$의 원소가 $${r}$개이려면 $A$의 원소, 곧 $k$의 약수가 $${need_}$개여야 한다.`,
        ks
          .map(
            (k) =>
              `$k=${k}$이면 $A=${rosterTex(divisors(k))}$이고 $B-A=${rosterTex(minus(B, divisors(k)))}$이다.`,
          )
          .join(" "),
        `$${m}$의 약수 가운데 약수가 $${need_}$개인 것은 ${listMath(ks)}뿐이다.`,
        `따라서 모든 자연수 $k$의 값의 합은 $${sumTex(ks)}=${sum(ks)}$이다.`,
      ],
    };
  },
  check(slots) {
    const [m, r] = slots.map(int);
    need(m >= 1 && m <= 400 && r >= 0);
    const ks = solveA5(m, r);
    // 합의 식은 해설의 «k₁+k₂+…» 에서 찾는다
    return ks.length > 1 ? res(sum(ks), [E(ks.join("+"))]) : res(sum(ks));
  },
});
