/**
 * HC20202 M5 — A = {x ∣ kx² − 2mx + k ≤ 0, x 는 실수} 가 유한집합이 되도록 하는 정수 k(|k| ≤ N)의 개수
 * (심화하 객관식 · 공통수학1 HC10228 «해가 없거나 하나뿐인 이차부등식» 통합).
 *
 * 최고차항의 계수로 경우를 나눈다: k = 0 이면 x ≥ 0(무한), k < 0 이면 |x| 가 클 때 늘 성립(무한),
 * k > 0 이면 D/4 = m² − k² 의 부호로 두 근 사이(무한) · 한 점 · 공집합이 갈린다. 공집합도 유한집합이므로 k ≥ m.
 * 오답 다섯 가운데 넷을 정답의 자리가 돌도록 고른다: 원소 하나만 셈 · D < 0 만 셈 · 부호를 뒤집어 셈 ·
 * k < 0 도 셈 · 부등식을 방정식으로 읽음(늘 유한).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { rankedWrongs } from "./pick";
import { QUAD_FEW } from "./pre";

/** [m, N] */
type A = [number, number];
export function partsM5(m: number, N: number) {
  const answer = N - m + 1;
  const wrongs: [number, string][] = [
    [1, "공집합이 유한집합임을 빠뜨리고 원소가 하나인 $k$만 세었다."],
    [answer - 1, "$D<0$인 경우만 세어 원소가 하나인 경우를 빠뜨렸다."],
    [answer * 2, "$k<0$일 때도 $D\\le 0$이면 유한집합이라고 보았다."],
    [m, "$D\\ge 0$일 때 해가 두 근뿐이라 보아 부호를 거꾸로 세었다."],
    [
      2 * N + 1,
      "부등식을 방정식처럼 보아 모든 $k$에서 원소가 두 개 이하라고 보았다.",
    ],
  ];
  return { answer, wrongs };
}
const targetOf = (m: number, N: number) => (m * 3 + N) % 4;

export const finiteByLeadingCoefficient = spec<A>({
  key: "finite-by-leading-coefficient",
  format: "객관식",
  difficulty: "심화하",
  title:
    "최고차항의 계수로 경우를 나누어 이차부등식의 해의 집합이 유한집합인 조건",
  ability: "reasoning",
  plan: "k 가 0 · 음수 · 양수인 경우로 나누고, 양수일 때 판별식의 부호로 해의 집합의 모양을 가른다.",
  why: "최고차항의 계수의 부호로 세 경우를 나누고, 양수인 경우 판별식으로 다시 셋을 나누며, 공집합도 유한집합임을 써야 한다.",
  concepts: [1, 3],
  pre: [QUAD_FEW],
  prompt:
    "정수 $k$와 집합 $A=\\{x\\mid kx^2-@x+k\\le 0,\\ x\\text{는 실수}\\}$에 대하여 $|k|\\le @$이고 $A$가 유한집합이 되도록 하는 $k$의 개수는?",
  args: [],
  more: {
    domain: "m 1 ~ 6, N m + 1 ~ m + 8",
    when: "서로 다른 오답이 넷 이상이다.",
    branch: "경계 k = m 이 범위의 앞쪽 / 뒤쪽",
    load: "경우 다섯",
    each: () => {
      const out: A[] = [];
      for (let m = 1; m <= 6; m += 1)
        for (let N = m + 1; N <= m + 8; N += 1) out.push([m, N]);
      return out;
    },
    test: (m, N) => {
      const t = partsM5(m, N);
      const vs = new Set(
        t.wrongs.map(([v]) => v).filter((v) => v !== t.answer && v >= 0),
      );
      return (
        (vs.size < 4 && "오답이 넷보다 적음") ||
        ([N, 2 * m].includes(t.answer) && "답이 발문에 있음") ||
        (t.answer < 2 && "개수가 적음")
      );
    },
    count: 10,
    twin: (m, N) => `${m},${N}`,
    audit: (m, N) => {
      const t = partsM5(m, N);
      // 이 감사는 k 마다 x 를 대어 해의 집합이 유한인지 따로 정한다: 넓은 범위의 촘촘한 점 가운데 해가 몇 개인가
      let n = 0;
      for (let k = -N; k <= N; k += 1) {
        let hits = 0;
        for (let s = -4000; s <= 4000; s += 1) {
          const x = s / 20;
          if (k * x * x - 2 * m * x + k <= 1e-12) hits += 1;
        }
        if (hits <= 1) n += 1;
      }
      return n !== t.answer && "따로 센 개수와 다르다";
    },
  },
  make(m, N) {
    const t = partsM5(m, N);
    return {
      branch: 2 * m <= N ? "경계가 범위의 앞쪽" : "경계가 범위의 뒤쪽",
      slots: [2 * m, N],
      answer: `$${t.answer}$`,
      steps: [
        `$k=0$이면 부등식은 $-${2 * m}x\\le 0$, 즉 $x\\ge 0$이므로 $A$는 무한집합이다.`,
        `$k<0$이면 $x$의 절댓값이 충분히 클 때 $kx^2-${2 * m}x+k<0$이 성립하므로 $A$는 무한집합이다.`,
        `$k>0$이면 $\\dfrac{D}{4}=${m * m}-k^2$이다. $\\dfrac{D}{4}>0$이면 두 근 사이의 모든 실수가 해이므로 $A$는 무한집합이고, $\\dfrac{D}{4}=0$이면 원소가 하나, $\\dfrac{D}{4}<0$이면 $A$는 공집합이다.`,
        `공집합과 원소가 하나인 집합은 모두 유한집합이므로 $${m * m}-k^2\\le 0$, 즉 $k\\ge ${m}$이어야 한다.`,
        `따라서 $k=${
          t.answer <= 4
            ? Array.from({ length: t.answer }, (_, j) => m + j).join(", ")
            : `${m}, ${m + 1}, \\cdots, ${N}`
        }$의 $${t.answer}$개이다.`,
      ],
      wrong: rankedWrongs(t.answer, t.wrongs, targetOf(m, N)),
    };
  },
  check(slots) {
    const c = int(slots[0]!);
    const N = int(slots[1]!);
    need(c > 0 && N > 0);
    // 이 검사는 k 마다 판별식과 최고차항의 부호로 정한다
    let n = 0;
    let first = 0;
    for (let k = -N; k <= N; k += 1) {
      const finite = k > 0 && c * c - 4 * k * k <= 0;
      if (finite) {
        n += 1;
        if (!first) first = k;
      }
    }
    return res(n, [first], [N]);
  },
});
