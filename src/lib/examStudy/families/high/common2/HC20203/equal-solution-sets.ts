/**
 * HC20203 T1 — N 이하의 두 자연수 a, b 에 대하여 A={x ∣ x²+ax+kb=0}, B={x ∣ x²+bx+ka=0} 이 같은 순서쌍 (a, b) 의
 * 개수를 서술한다(심화상 서술형 · 묶음 Q). A=B 는 «둘 다 공집합»이거나 «둘 다 공집합이 아니고 실근이 같음»이다.
 * 뒤의 경우 최고차항이 1 인 두 이차식의 근이 같으므로 식이 같아 a=b 이고, 판별식 ≥ 0 이 더 붙는다. 앞의 경우는
 * 판별식 둘이 함께 음수인 쌍을 a 마다 센다 — 두 경우는 겹치지 않는다.
 *
 * H5 · T6 와 가른다: 거기서는 집합 하나가 정해진 집합에 드는가를 본다. 여기서는 두 집합이 같은 경우를 공집합 여부로
 * 나누어야 한다.
 * 같은 문항: N · k 가 같은 것.
 * 기준마다의 흔한 오류는 끝까지 이어 정답과 다른 수가 된다(`audit`).
 */
import { E, int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { DISCRIMINANT } from "./pre";
import { span } from "./sets";

/** [N, k] */
type A = [number, number];
export function partsT1(N: number, k: number) {
  const rows = span(1, N)
    .map((a) => ({ a, bs: span(1, N).filter((b) => a * a < 4 * k * b && b * b < 4 * k * a) }))
    .filter((r) => r.bs.length);
  const empty = rows.reduce((s, r) => s + r.bs.length, 0);
  const diag = span(1, N).filter((a) => a * a >= 4 * k * a);
  // b² < 4ka 를 보지 않은 풀이
  const half = span(1, N).reduce((s, a) => s + span(1, N).filter((b) => a * a < 4 * k * b).length, 0);
  return { rows, empty, diag, half, total: empty + diag.length };
}
export function errorsT1(N: number, k: number) {
  const p = partsT1(N, k);
  return {
    // 기준 1: 둘 다 공집합인 경우를 빠뜨림
    empty: p.diag.length,
    // 기준 2: 판별식 하나만 봄
    half: p.half + p.diag.length,
    // 기준 3: 판별식을 보지 않고 a=b 를 모두 더함(겹친 쌍을 두 번 셈)
    twice: p.empty + N,
    // 기준 4: a=b 인 경우를 빠뜨림
    diag: p.empty,
  };
}

export const equalSolutionSets = spec<A>({
  key: "equal-solution-sets",
  format: "서술형",
  difficulty: "심화상",
  title: "두 이차방정식의 해집합이 같을 조건",
  ability: "reasoning",
  plan: "A=B 를 «둘 다 공집합»과 «둘 다 공집합이 아님»으로 나누고, 앞은 판별식 둘이 음수인 쌍을 a 마다 세며, 뒤는 식이 같아 a=b 이고 판별식 ≥ 0 인 것을 센다.",
  why: "공집합끼리도 같은 집합이라는 판단과, 근이 같은 이차식은 식이 같다는 판단, 판별식 둘을 함께 세우는 판단이 얽힌다.",
  concepts: [1, 4, 5],
  pre: [DISCRIMINANT],
  bundle: "Q",
  prompt:
    "$@$ 이하의 두 자연수 $a$, $b$와 두 집합 $A=\\{x\\mid x^2+ax+@b=0\\}$, $B=\\{x\\mid x^2+bx+@a=0\\}$에 대하여 $A=B$가 되도록 하는 순서쌍 $(a, b)$의 개수를 구하는 과정을 서술하시오. (단, $x$는 실수이다.)",
  args: [],
  more: {
    domain: "k 는 2 · 3, N 은 4k ~ 4k+4",
    when: "두 경우가 다 있다. 흔한 오류마다 개수가 정답과 다르다.",
    branch: "k=2 / k=3",
    load: "순서쌍 N² 개",
    each: () => [2, 3].flatMap((k) => span(4 * k, 4 * k + 4).map((N): A => [N, k])),
    test: (N, k) => {
      const p = partsT1(N, k);
      if (!p.diag.length || !p.empty) return "한 경우가 없음";
      for (const [name, v] of Object.entries(errorsT1(N, k))) if (v === p.total) return name;
      if (partsT1(N + 1, k).total === p.total) return "N 을 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (N, k) => `${N}:${k}`,
    same: (N, k) => [`Q:equal-sets:${N}:${k}`],
    drop: (N, k) => errorsT1(N, k).empty,
    audit: (N, k) => {
      const n = partsT1(N, k).total;
      for (const [name, v] of Object.entries(errorsT1(N, k))) if (v === n) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(N, k) {
    const p = partsT1(N, k);
    const e = errorsT1(N, k);
    const kk = 4 * k;
    const rowText = p.rows.map((r) => `$a=${r.a}$일 때 $b=${r.bs.join(", ")}$`).join(", ");
    const d0 = p.diag[0];
    const dl = p.diag[p.diag.length - 1];
    const diagText = p.diag.length === 1 ? `$${d0}$` : `$${d0}$부터 $${dl}$까지`;
    return {
      branch: `k=${k}`,
      slots: [N, k, k],
      answer: `$${p.total}$`,
      steps: [
        [
          `$A=B$이면 $A$, $B$가 모두 공집합이거나 모두 공집합이 아니다. 모두 공집합이면 두 이차방정식의 판별식이 모두 음수이므로 $a^2-${kk}b<0$이고 $b^2-${kk}a<0$이다.`,
          "두 경우로 나누었으나 판별식 하나를 잘못 세웠다.",
          "공집합끼리 같다는 것을 먼저 말하고 두 판별식을 세워도 된다.",
          `모두 공집합인 경우를 빠뜨렸다(답 $${e.empty}$).`,
          undefined,
          { points: 2, evidence: `$a^2-${kk}b<0$ · $b^2-${kk}a<0$` },
        ],
        [
          `두 부등식을 함께 만족시키는 순서쌍은 ${rowText}로 $${p.empty}$개이다.`,
          "순서쌍을 세었으나 한두 개를 빠뜨렸다.",
          "좌표평면에 두 부등식의 영역을 그려 격자점을 세어도 된다.",
          `$b^2-${kk}a<0$을 보지 않았다(답 $${e.half}$).`,
          undefined,
          { points: 2, evidence: `$${p.empty}$개` },
        ],
        [
          `모두 공집합이 아니면 최고차항의 계수가 $1$인 두 이차식의 실근이 같으므로 두 식이 같다. 곧 $a=b$이고, 판별식 $a^2-${kk}a\\ge 0$에서 $a\\ge ${kk}$이므로 $a=b$는 ${diagText}의 $${p.diag.length}$개이다.`,
          "",
          "두 식을 빼어 $(a-b)(x-" + k + ")=0$으로 공통근을 따져도 된다.",
          `판별식을 보지 않고 $a=b$인 $${N}$개를 모두 더해 겹친 쌍을 두 번 세었다(답 $${e.twice}$).`,
          undefined,
          { points: 1, evidence: `$a=b$ · $a\\ge ${kk}$ · $${p.diag.length}$개` },
        ],
        [
          `두 경우는 겹치지 않으므로 구하는 개수는 $${p.empty}+${p.diag.length}=${p.total}$이다.`,
          "",
          "모든 순서쌍을 하나씩 넣어 확인해도 된다.",
          `$a=b$인 경우를 빠뜨렸다(답 $${e.diag}$).`,
          undefined,
          { points: 1, evidence: `$${p.empty}+${p.diag.length}=${p.total}$` },
        ],
        `구하는 순서쌍의 개수는 $${p.total}$이다.`,
      ],
    };
  },
  check(slots) {
    const [N, k1, k2] = slots.map(int);
    need(N >= 2 && N <= 30);
    // 두 방정식의 실근을 수로 구해 집합으로 견준다
    const roots = (b: number, c: number) => {
      const d = b * b - 4 * c;
      if (d < 0) return [] as number[];
      if (d === 0) return [-b / 2];
      return [(-b - Math.sqrt(d)) / 2, (-b + Math.sqrt(d)) / 2];
    };
    const same = (x: number[], y: number[]) => x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) < 1e-9);
    let total = 0;
    let empty = 0;
    let diag = 0;
    for (const a of range(1, N))
      for (const b of range(1, N)) {
        const x = roots(a, k1 * b);
        const y = roots(b, k2 * a);
        if (!same(x, y)) continue;
        total += 1;
        if (x.length) diag += 1;
        else empty += 1;
      }
    return res(
      total,
      [E(`a^2-${4 * k1}b`), E(`b^2-${4 * k2}a`)],
      [empty],
      [E(`a^2-${4 * k1}a`), diag],
      [E(`${empty}+${diag}`), total],
    );
  },
});
