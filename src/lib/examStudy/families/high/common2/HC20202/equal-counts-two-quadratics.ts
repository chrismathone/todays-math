/**
 * HC20202 T6 — A = {x ∣ x² − 2ax + (p+q)a − pq = 0}, B = {x ∣ x² − 2mx + a = 0}(x 는 실수)에서 n(A) = n(B) 가 되는 정수 a
 * (|a| ≤ N)의 개수(심화상 서술형 · 묶음 Q · 공통수학1 HC10208 통합). p = m² 이다.
 *
 * D₁/4 = (a − p)(a − q), D₂/4 = m² − a = p − a. 같아지는 경우 셋: 둘 다 두 실근(a < p) · 둘 다 중근(a = p) ·
 * 둘 다 공집합(p < a < q). 채점 줄 셋의 흔한 오류: a > q 도 «둘 다 2»로 넣음 · a = p 를 빠뜨림 · 둘 다 공집합인 경우를 빠뜨림 —
 * 모두 다른 개수다. 묶음 Q 의 다른 유형과 달리 두 집합의 개수가 «같다»는 조건을 세 경우로 나눈다.
 */
import { parse } from "../../../reasoning/high/equivalence";
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { DISCRIMINANT } from "./pre";

/** [m, w = q − p, N] */
type A = [number, number, number];
export function partsT6(m: number, w: number, N: number) {
  const p = m * m;
  const q = p + w;
  const two = N + p; // −N ~ p − 1
  const zero = q - p - 1;
  const answer = two + 1 + zero;
  return {
    p,
    q,
    two,
    zero,
    answer,
    errors: {
      bigSide: answer + (N - q),
      noDouble: answer - 1,
      noEmpty: answer - zero,
    },
  };
}
const aPoly = (p: number, q: number) => `x^2-2ax+${p + q}a-${p * q}`;
const bPoly = (m: number) => `x^2-${2 * m}x+a`;

export const equalCountsTwoQuadratics = spec<A>({
  key: "equal-counts-two-quadratics",
  format: "서술형",
  difficulty: "심화상",
  title: "두 이차방정식의 실근의 집합의 원소의 개수가 같아지는 조건",
  ability: "reasoning",
  plan: "두 판별식을 a 의 식으로 쓰고, 두 집합의 원소의 개수가 함께 2 · 1 · 0 이 되는 a 의 범위를 각각 구해 더한다.",
  why: "n(A)=n(B) 를 «둘 다 2 · 둘 다 1 · 둘 다 0»의 세 경우로 나누어야 하고, 둘 다 공집합인 경우도 개수가 같음을 판단해야 한다.",
  concepts: [1, 3],
  pre: [DISCRIMINANT],
  bundle: "Q",
  prompt:
    "정수 $a$와 두 집합 $A=\\{x\\mid @=0,\\ x\\text{는 실수}\\}$, $B=\\{x\\mid @=0,\\ x\\text{는 실수}\\}$에 대하여 $|a|\\le @$이고 $n(A)=n(B)$가 되도록 하는 $a$의 개수를 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "m 1 ~ 3, q − p 3 ~ 6, N q + 1 ~ q + 5",
    when: "흔한 오류 셋의 답이 서로 다르고 정답과도 다르다.",
    branch: "m = 1 / m ≥ 2",
    load: "경우 셋",
    // 같은 두 식에서 N 만 바꾼 문항은 같은 셈이라 한 쌍(m, w)에 한 문항 — N 은 쌍마다 돌려 가며 고른다
    each: () => {
      const out: A[] = [];
      for (let m = 1; m <= 3; m += 1)
        for (let w = 3; w <= 6; w += 1)
          for (let i = 0; i < 5; i += 1)
            out.push([m, w, m * m + w + 1 + ((m * 4 + w + i) % 5)]);
      return out;
    },
    test: (m, w, N) => {
      const t = partsT6(m, w, N);
      const errs = Object.values(t.errors);
      return (
        (new Set([...errs, t.answer]).size < 4 && "오류의 답이 겹침") ||
        ([N, 2 * m, t.p + t.q, t.p * t.q].includes(t.answer) &&
          "답이 발문에 있음")
      );
    },
    count: 10,
    twin: (m, w) => `${m},${w}`,
    drop: (m, w, N) => `$${partsT6(m, w, N).errors.noEmpty}$`,
    audit: (m, w, N) => {
      const t = partsT6(m, w, N);
      // 이 감사는 a 마다 두 방정식의 실근을 근의 공식으로 구해 개수를 견준다
      let n = 0;
      const cnt = (b: number, c: number) => {
        const D = b * b - 4 * c;
        return D > 1e-12 ? 2 : Math.abs(D) <= 1e-12 ? 1 : 0;
      };
      for (let a = -N; a <= N; a += 1)
        if (cnt(-2 * a, (t.p + t.q) * a - t.p * t.q) === cnt(-2 * m, a)) n += 1;
      return n !== t.answer && "근을 따로 센 개수와 다르다";
    },
  },
  // 재검토 HC20202a(붙임 2 의 3 · 7): «a ≥ q 이면 개수가 같지 않다»를 기준 1 의 만점 문장 끝에 넣고(개수가 다른 경우가 어느
  // 기준에도 없었다), 기준 3 의 허용 풀이는 값 하나가 아니라 그 범위의 정수를 모두 넣어 본 것이다.
  make(m, w, N) {
    const t = partsT6(m, w, N);
    const { p, q } = t;
    return {
      branch: m === 1 ? "m = 1" : "m ≥ 2",
      slots: [aPoly(p, q), bPoly(m), N],
      answer: `$${t.answer}$`,
      steps: [
        `두 방정식의 판별식을 각각 $D_1$, $D_2$라 하면 $\\dfrac{D_2}{4}=${p}-a$이다.`,
        [
          `$\\dfrac{D_1}{4}=a^2-${p + q}a+${p * q}=(a-${p})(a-${q})$이므로 둘 다 두 실근을 가지려면 $D_1>0$에서 $a<${p}$ 또는 $a>${q}$, $D_2>0$에서 $a<${p}$이므로 함께 만족시키는 범위는 $a<${p}$이다. $|a|\\le ${N}$에서 $${-N}$부터 $${p - 1}$까지 $${t.two}$개이다. $a\\ge ${q}$이면 $D_1\\ge 0$, $D_2<0$이므로 $n(A)\\ge 1$, $n(B)=0$이 되어 개수가 같지 않다.`,
          `두 판별식의 부호는 바르게 구했으나 공통 범위를 잘못 잡았다.`,
          `$a$에 정수를 차례로 넣어 두 판별식의 부호를 표로 정리해도 된다.`,
          `$a>${q}$에서도 둘 다 두 실근이라 보았다(답 $${t.errors.bigSide}$).`,
        ],
        [
          `$a=${p}$이면 $D_1=0$, $D_2=0$이므로 $n(A)=n(B)=1$이다.`,
          `$a=${p}$에서 두 판별식이 $0$임은 보았으나 개수가 같음을 밝히지 않았다.`,
          `$a=${p}$를 두 식에 넣어 완전제곱식임을 확인해도 된다.`,
          `둘 다 중근을 갖는 경우를 빠뜨렸다(답 $${t.errors.noDouble}$).`,
        ],
        [
          `$${p}<a<${q}$이면 $D_1<0$, $D_2<0$이므로 $A$, $B$는 모두 공집합이고 $n(A)=n(B)=0$이다. 이런 $a$는 $${t.zero}$개이다.`,
          `둘 다 공집합인 범위는 구했으나 그 개수를 잘못 셌다.`,
          `그 범위의 정수 $a=${Array.from({ length: q - p - 1 }, (_, i) => p + 1 + i).join(", ")}$를 하나씩 모두 넣어 두 판별식이 모두 음수임을 보여도 된다.`,
          `둘 다 공집합인 경우를 빠뜨렸다(답 $${t.errors.noEmpty}$).`,
        ],
        `따라서 구하는 개수는 $${t.two}+1+${t.zero}=${t.answer}$이다.`,
      ],
    };
  },
  check(slots) {
    const am = /^x\^2-2ax\+(\d+)a-(\d+)$/.exec(String(slots[0]));
    const bm = /^x\^2-(\d+)x\+a$/.exec(String(slots[1]));
    need(am !== null && bm !== null, "식을 읽을 수 없다");
    const [s, c] = [Number(am![1]), Number(am![2])];
    const b = Number(bm![1]);
    const N = int(slots[2]!);
    // 이 검사는 a 마다 두 판별식의 부호를 따로 보고, 경우마다 개수를 센다
    const sgn = (D: number) => (D > 0 ? 2 : D === 0 ? 1 : 0);
    let n = 0;
    let two = 0;
    let zero = 0;
    let one: number[] = [];
    for (let a = -N; a <= N; a += 1) {
      const nA = sgn(4 * a * a - 4 * (s * a - c));
      const nB = sgn(b * b - 4 * a);
      if (nA !== nB) continue;
      n += 1;
      if (nA === 2) two += 1;
      if (nA === 0) zero += 1;
      if (nA === 1) one = [...one, a];
    }
    need(one.length > 0);
    return res(n, [parse(`a^2-${s}a+${c}`), two], one, [zero]);
  },
});
