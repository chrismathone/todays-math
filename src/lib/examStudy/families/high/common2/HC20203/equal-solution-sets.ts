/**
 * HC20203 T1 — N 이하의 두 자연수 a, b 에 대하여 A={x ∣ x²+cax+kb=0}, B={x ∣ x²+cbx+ka=0}(c 는 1 · 2) 이 같은
 * 순서쌍 (a, b) 의 개수를 서술한다(심화상 서술형 · 묶음 Q). A=B 는 «둘 다 공집합»이거나 «둘 다 공집합이 아니고
 * 실근이 같음»이다. 뒤의 경우 최고차항이 1 인 두 이차식의 근이 같으므로 식이 같아 a=b 이고, 판별식 ≥ 0 이 더 붙는다.
 * 앞의 경우는 판별식 둘이 함께 음수인 쌍을 a 마다 센다 — 두 경우는 겹치지 않는다.
 *
 * H5 · T6 와 가른다: 거기서는 집합 하나가 정해진 집합에 드는가를 본다. 여기서는 두 집합이 같은 경우를 공집합 여부로
 * 나누어야 한다.
 * 같은 문항: 방정식(c · k)이 같은 것 — N 만 바꾼 것은 같은 문항이다. 방정식마다 공집합인 쌍의 개수가 다르다.
 * 기준마다의 흔한 오류는 끝까지 이어 정답과 다른 수가 된다(`audit`).
 */
import { E, int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { DISCRIMINANT } from "./pre";
import { span } from "./sets";

/** [N, k, c] — 판별식(c=2 이면 그 1/4)은 a²−Kb, K = 4k/c² */
type A = [number, number, number];
const big = (k: number, c: number) => (4 * k) / (c * c);
export function partsT1(N: number, k: number, c: number) {
  const K = big(k, c);
  const rows = span(1, N)
    .map((a) => ({
      a,
      bs: span(1, N).filter((b) => a * a < K * b && b * b < K * a),
    }))
    .filter((r) => r.bs.length);
  const empty = rows.reduce((s, r) => s + r.bs.length, 0);
  const diag = span(1, N).filter((a) => a * a >= K * a);
  // b² < Ka 를 보지 않은 풀이
  const half = span(1, N).reduce(
    (s, a) => s + span(1, N).filter((b) => a * a < K * b).length,
    0,
  );
  return { K, rows, empty, diag, half, total: empty + diag.length };
}
export function errorsT1(N: number, k: number, c: number) {
  const p = partsT1(N, k, c);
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
const ax = (c: number, v: string) => `${c === 1 ? "" : c}${v}x`;

export const equalSolutionSets = spec<A>({
  key: "equal-solution-sets",
  format: "서술형",
  keepSolutionFractions: true,
  difficulty: "심화상",
  title: "두 이차방정식의 해집합이 같을 조건",
  ability: "reasoning",
  plan: "A=B 를 «둘 다 공집합»과 «둘 다 공집합이 아님»으로 나누고, 앞은 판별식 둘이 음수인 쌍을 a 마다 세며, 뒤는 식이 같아 a=b 이고 판별식 ≥ 0 인 것을 센다.",
  why: "공집합끼리도 같은 집합이라는 판단과, 근이 같은 이차식은 식이 같다는 판단, 판별식 둘을 함께 세우는 판단이 얽힌다.",
  concepts: [1, 4, 5],
  pre: [DISCRIMINANT],
  bundle: "Q",
  prompt: [1, 2].map(
    (c) =>
      `$@$ 이하의 두 자연수 $a$, $b$와 두 집합 $A=\\{x\\mid x^2+${ax(c, "a")}+@b=0\\}$, $B=\\{x\\mid x^2+${ax(c, "b")}+@a=0\\}$에 대하여 $A=B$가 되도록 하는 순서쌍 $(a, b)$의 개수를 구하는 과정을 서술하시오. (단, $x$는 실수이다.)`,
  ),
  args: [],
  more: {
    domain:
      "c=1 이면 k 는 2 · 3, N 은 4k ~ 4k+4 · c=2 이면 k 는 2 ~ 10, N 은 k ~ k+4",
    when: "두 경우가 다 있다. 공집합인 쌍이 50 개 이하. 흔한 오류마다 개수가 정답과 다르다.",
    branch: "x 의 계수가 a / 2a",
    load: "순서쌍 N² 개",
    each: () => [
      ...[2, 3].flatMap((k) => span(4 * k, 4 * k + 4).map((N): A => [N, k, 1])),
      ...span(2, 10).flatMap((k) => span(k, k + 4).map((N): A => [N, k, 2])),
    ],
    test: (N, k, c) => {
      const p = partsT1(N, k, c);
      if (!p.diag.length || !p.empty) return "한 경우가 없음";
      if (p.empty > 50) return "공집합인 쌍이 많음";
      for (const [name, v] of Object.entries(errorsT1(N, k, c)))
        if (v === p.total) return name;
      if (partsT1(N + 1, k, c).total === p.total) return "N 을 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (_N, k, c) => `${c}:${k}`,
    same: (_N, k, c) => [`Q:equal-sets:${c}:${k}`],
    drop: (N, k, c) => errorsT1(N, k, c).empty,
    audit: (N, k, c) => {
      const n = partsT1(N, k, c).total;
      for (const [name, v] of Object.entries(errorsT1(N, k, c)))
        if (v === n) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(N, k, c) {
    const p = partsT1(N, k, c);
    const e = errorsT1(N, k, c);
    const K = p.K;
    // a 와 b 가 다르면서 둘 다 공집합인 쌍 — a=b 를 먼저 나누는 풀이의 수
    const off = p.empty - (N - p.diag.length);
    const rowText = p.rows
      .map((r) => `$a=${r.a}$일 때 $b=${r.bs.join(", ")}$`)
      .join(", ");
    const d0 = p.diag[0];
    const dl = p.diag[p.diag.length - 1];
    const diagText =
      p.diag.length === 1 ? `$${d0}$` : `$${d0}$부터 $${dl}$까지`;
    const disc =
      c === 1
        ? `두 이차방정식의 판별식이 모두 음수이므로 $a^2-${K}b<0$이고 $b^2-${K}a<0$이다.`
        : `두 이차방정식의 판별식을 각각 $D_1$, $D_2$라 하면 $\\frac{D_1}{4}=a^2-${K}b<0$이고 $\\frac{D_2}{4}=b^2-${K}a<0$이다.`;
    const discDiag =
      c === 1
        ? `판별식 $a^2-${K}a\\ge 0$에서`
        : `$\\frac{D_1}{4}=a^2-${K}a\\ge 0$에서`;
    const minus = c === 1 ? `$(a-b)(x-${k})=0$` : `$(a-b)(2x-${k})=0$`;
    return {
      branch: c === 1 ? "x 의 계수가 a" : "x 의 계수가 2a",
      form: c - 1,
      slots: [N, k, k],
      answer: `$${p.total}$`,
      steps: [
        [
          `$A=B$이면 $A$, $B$가 모두 공집합이거나 모두 공집합이 아니다. 모두 공집합이면 ${disc}`,
          "두 경우로 나누었으나 판별식 하나를 잘못 세웠다.",
          "공집합끼리 같다는 것을 먼저 말하고 두 판별식을 세워도 된다.",
          `모두 공집합인 경우를 빠뜨렸다(답 $${e.empty}$).`,
          undefined,
          { points: 2, evidence: `$a^2-${K}b<0$ · $b^2-${K}a<0$` },
        ],
        [
          `두 부등식을 함께 만족시키는 순서쌍은 ${rowText}로 $${p.empty}$개이다.`,
          "순서쌍을 세었으나 한두 개를 빠뜨렸다.",
          `$a=b$와 $a\\ne b$로 먼저 나누었으면 $a\\ne b$이고 두 부등식을 함께 만족시키는 순서쌍 $${off}$개를 $a$마다 바르게 세어도 만족한다.`,
          `$b^2-${K}a<0$을 보지 않았다(답 $${e.half}$).`,
          undefined,
          { points: 2, evidence: `$a$마다 $b$의 값 · $${p.empty}$개` },
        ],
        [
          `모두 공집합이 아니면 최고차항의 계수가 $1$인 두 이차식의 실근이 같으므로 두 식이 같다. 곧 $a=b$이고, ${discDiag} $a\\ge ${K}$이므로 $a=b$는 ${diagText}의 $${p.diag.length}$개이다.`,
          "",
          `두 식을 빼어 ${minus}으로 공통근을 따져도 된다. $a=b$를 먼저 나누었으면 $a=b$일 때 두 식이 같아 늘 $A=B$이므로 $${N}$개라고 세어도 만족한다.`,
          `판별식을 보지 않고 $a=b$인 $${N}$개를 모두 더해 겹친 쌍을 두 번 세었다(답 $${e.twice}$).`,
          undefined,
          {
            points: 1,
            evidence: `$a=b$ · $a\\ge ${K}$ · $${p.diag.length}$개`,
          },
        ],
        [
          `두 경우는 겹치지 않으므로 구하는 개수는 $${p.empty}+${p.diag.length}=${p.total}$이다.`,
          "",
          `$a=b$인 $${N}$개와 $a\\ne b$인 $${off}$개를 더해 $${N}+${off}=${p.total}$으로 구해도 된다.`,
          `$a=b$인 경우를 빠뜨렸다(답 $${e.diag}$).`,
          undefined,
          { points: 1, evidence: `$${p.empty}+${p.diag.length}=${p.total}$` },
        ],
        `구하는 순서쌍의 개수는 $${p.total}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [N, k1, k2] = slots.map(int);
    const c = form + 1;
    need(N >= 2 && N <= 30 && (c === 1 || c === 2));
    // 두 방정식의 실근을 수로 구해 집합으로 견준다
    const roots = (b: number, k: number) => {
      const d = b * b - 4 * k;
      if (d < 0) return [] as number[];
      if (d === 0) return [-b / 2];
      return [(-b - Math.sqrt(d)) / 2, (-b + Math.sqrt(d)) / 2];
    };
    const same = (x: number[], y: number[]) =>
      x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) < 1e-9);
    let total = 0;
    let empty = 0;
    let diag = 0;
    for (const a of range(1, N))
      for (const b of range(1, N)) {
        const x = roots(c * a, k1 * b);
        const y = roots(c * b, k2 * a);
        if (!same(x, y)) continue;
        total += 1;
        if (x.length) diag += 1;
        else empty += 1;
      }
    const K1 = (4 * k1) / (c * c);
    const K2 = (4 * k2) / (c * c);
    return res(
      total,
      [E(`a^2-${K1}b`), E(`b^2-${K2}a`)],
      [empty],
      [E(`a^2-${K1}a`), diag],
      [E(`${empty}+${diag}`), total],
    );
  },
});
