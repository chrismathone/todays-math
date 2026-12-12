import { euroRo, waGwa } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { gcd, readPrompt, tuples } from "./shared";

// The three pair times are P·ab, P·ac, P·bc, with P=p^e and a,b,c
// powers of distinct primes. If one base itself uses p, its lamp has
// to supply a higher power of p. Otherwise no single period is forced.
const patterns = [
  [2, 1, 2, 3, 5],
  [2, 1, 3, 5, 7],
  [3, 2, 2, 11, 3],
  [3, 1, 4, 5, 7],
  [2, 2, 5, 3, 13],
  [3, 1, 2, 3, 7],
  [5, 1, 2, 9, 7],
  [2, 2, 3, 5, 8],
  [5, 1, 5, 3, 4],
  [7, 1, 11, 2, 5],
  [3, 2, 7, 2, 5],
  [2, 1, 9, 4, 7],
  [2, 2, 3, 11, 5],
  [3, 1, 5, 7, 9],
  [2, 2, 2, 7, 11],
  [5, 1, 3, 7, 4],
] as const;

function make([
  p,
  exponent,
  a,
  b,
  c,
]: (typeof patterns)[number]): ReasoningCase {
  const power = p ** exponent;
  const ab = power * a * b,
    ac = power * a * c,
    bc = power * b * c;
  const limits = [gcd(ab, ac), gcd(ab, bc), gcd(ac, bc)];
  const candidates = [a, b, c].map((base, i) =>
    base % p === 0
      ? [limits[i]]
      : Array.from({ length: exponent + 1 }, (_, e) => base * p ** e),
  );
  const [x, y, z] = candidates;
  const forced = candidates.findIndex((list) => list.length === 1);
  const names = ["A", "B", "C"];
  const rows: number[][] = [];
  for (const u of x)
    for (const v of y)
      for (const w of z) {
        const row = [u, v, w];
        if (row.filter((n) => n % power === 0).length >= 2) rows.push(row);
      }
  const answer = tuples(rows);
  const missing = [x[0], y[0], z[0]];
  const [i, j] = missing.flatMap((n, index) =>
    n % power === 0 ? [] : [index],
  );
  const missedPair = `$${names[i]}$와 $${names[j]}$`;
  const options = candidates
    .map((ns, i) => `$${names[i]}$는 $${ns.join(",")}$`)
    .join(", ");
  const boundary =
    forced < 0
      ? `어느 주기에서든 $${power}$의 배수가 아닌 수를 하나 고르면 나머지 두 주기는 각각 가장 큰 후보여야 한다.`
      : `$${names[forced]}$의 주기는 $${limits[forced]}$${euroRo(limits[forced])} 정해졌으므로 나머지 두 주기 중 적어도 하나가 $${power}$의 배수여야 한다.`;
  return {
    parameters: { ab, ac, bc },
    branch: forced < 0 ? "three-variable" : "one-forced",
    content: `조명 $A$, $B$, $C$가 저마다 일정한 간격으로 깜박인다. 세 조명이 함께 깜박인 뒤 $A$와 $B$는 $${ab}$초 만에, $A$와 $C$는 $${ac}$초 만에, $B$와 $C$는 $${bc}$초 만에 각각 처음으로 다시 함께 깜박였다. 각 조명의 주기를 초 단위로 나타내면 자연수이다. 가능한 주기를 $A$, $B$, $C$ 순서로 모두 쓰고, 빠진 경우가 없음을 설명하시오.`,
    answer,
    steps: [
      `각 쌍이 처음 다시 함께 깜박일 때까지 걸린 시간은 두 주기의 최소공배수다. $A$의 주기는 $${ab}$${waGwa(ab)} $${ac}$의 공약수이므로 두 수의 최대공약수 $${limits[0]}$의 약수다. 마찬가지로 $B$의 주기는 $${limits[1]}$의 약수, $C$의 주기는 $${limits[2]}$의 약수다.`,
      `최소공배수에 들어 있는 소수의 거듭제곱은 적어도 한쪽 주기에 들어 있어야 한다. $A$와 $B$의 기록 $${ab}$에서 $${x[0]}$의 배수가 될 수 있는 쪽은 $A$뿐이고, $${y[0]}$의 배수가 될 수 있는 쪽은 $B$뿐이다. $A$와 $C$의 기록 $${ac}$에서 $${z[0]}$의 배수가 될 수 있는 쪽은 $C$뿐이다.`,
      `따라서 주기의 후보를 초 단위로 쓰면 ${options}이다.`,
      `세 기록 모두 $${power}$의 배수다. 그런데 ${tuples([missing])}처럼 ${missedPair}의 주기가 모두 $${power}$의 배수가 아니면 둘의 최소공배수도 $${power}$의 배수가 될 수 없다. ${boundary}`,
      `적어도 두 주기를 $${power}$의 배수로 고르면 어느 쌍에나 필요한 소인수의 거듭제곱이 모두 들어간다. 두 주기 모두 해당 기록의 약수이므로 최소공배수가 그 기록보다 커질 수도 없다. 세 주기가 모두 $${power}$의 배수인 경우까지 포함하면 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `쌍별 첫 동시 점멸 시간을 최소공배수로 해석하고 세 주기가 각각 $${limits.join(",")}$의 약수임을 밝혔다.`,
        partial: `$A$의 주기가 $${ab}$${waGwa(ab)} $${ac}$의 공약수임을 보였다.`,
        alternative: `$${ab}$초, $${ac}$초, $${bc}$초마다 깜박일 수 있는 주기를 각각 나열한 뒤 같은 조명이 나오는 두 목록에서 공통된 수를 찾았다.`,
        error: `$${ab}$초에 두 조명이 함께 켜진다는 사실만 확인하고 더 이른 동시 점멸을 허용했다.`,
      },
      {
        full: `각 쌍에 필요한 소수의 거듭제곱을 어느 조명이 가져야 하는지 따져 주기를 좁혔다. ${options}.`,
        partial: `$${ab}$의 약수 중 $${x[0]}$의 배수만 $A$의 주기로 남겨야 함을 보였다.`,
        alternative: `최소공배수가 $${ab}$인 두 수의 짝을 만든 뒤 $${ac}$초와 $${bc}$초의 기록에서 나온 약수 조건을 적용했다.`,
        error: `세 최대공약수 $${limits.join(",")}$ 외에는 가능한 주기가 없다고 단정했다.`,
      },
      {
        full: `적어도 두 주기가 $${power}$의 배수여야 하고 그 조건이면 세 기록이 모두 맞음을 보여 $${rows.length}$가지가 전부임을 설명했다.`,
        partial: `가장 작은 후보만 고른 ${tuples([missing])}에서는 ${missedPair}의 최소공배수가 $${power}$의 배수가 되지 않음을 보였다.`,
        alternative: `후보로 만든 $${x.length * y.length * z.length}$가지에서 최소공배수가 차례로 $${ab},${ac},${bc}$인지 직접 계산해 통과와 탈락을 구별했다.`,
        error: `세 주기가 모두 $${power}$의 배수일 때 가능한 ${tuples([limits])} 한 가지를 빠뜨렸다.`,
      },
    ],
  };
}

export const flashIntervals: ReasoningFamily = {
  id: "reasoning-g3-flash-intervals",
  grade: "중1",
  section: "최대공약수와 최소공배수의 활용",
  title: "세 쌍의 점멸 기록에서 조명 주기 복원하기",
  difficulty: "심화상",
  insight:
    "두 기록의 공약수만으로는 주기가 정해지지 않는다. 각 소수의 거듭제곱을 어느 조명이 맡을 수 있는지 추론하고, 세 쌍의 첫 동시 점멸이 모두 성립하는 주기를 빠짐없이 조합해야 한다.",
  cases: patterns.map(make),
  solve(content, figure) {
    const [ab, ac, bc] = readPrompt(
      content,
      figure,
      /^조명 \$A\$, \$B\$, \$C\$가 저마다 일정한 간격으로 깜박인다\. 세 조명이 함께 깜박인 뒤 \$A\$와 \$B\$는 \$(\d+)\$초 만에, \$A\$와 \$C\$는 \$(\d+)\$초 만에, \$B\$와 \$C\$는 \$(\d+)\$초 만에 각각 처음으로 다시 함께 깜박였다\. 각 조명의 주기를 초 단위로 나타내면 자연수이다\. 가능한 주기를 \$A\$, \$B\$, \$C\$ 순서로 모두 쓰고, 빠진 경우가 없음을 설명하시오\.$/,
    ).map(Number);
    // Simulate flashes before each deadline. No prime factors, limits or
    // choices from make() are involved in constructing the three timelines.
    function flashesAt(end: number) {
      const periods: number[] = [];
      for (let t = 1; t <= end; t++) if (end % t === 0) periods.push(t);
      return periods;
    }
    function firstTogether(x: number, y: number, end: number) {
      if (end % x || end % y) return false;
      for (let t = x; t < end; t += x) if (t % y === 0) return false;
      return true;
    }
    const result: number[][] = [];
    const firstPair = flashesAt(ab),
      last = flashesAt(bc);
    for (const a of firstPair)
      for (const b of firstPair) {
        if (!firstTogether(a, b, ab)) continue;
        for (const c of last)
          if (firstTogether(a, c, ac) && firstTogether(b, c, bc))
            result.push([a, b, c]);
      }
    if (!result.length) throw new Error("세 기록을 만족하는 주기가 없습니다.");
    return tuples(result);
  },
};
