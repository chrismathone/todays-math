import { eulReul } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { fraction } from "../middle/shared";
import { read, runs, times } from "./shared";

// The order of the two zeroes is fixed. The coincidences can fall
// below, inside, on or above them, or miss the natural numbers entirely.
const givens = [
  [6, 3, 11, 2],
  [13, 6, 31, 3],
  [20, 5, 36, 3],
  [13, 4, 19, 2],
  [17, 6, 25, 2],
  [26, 5, 34, 3],
  [7, 4, 19, 2],
  [12, 7, 45, 4],
  [15, 3, 20, 2],
  [14, 7, 34, 3],
  [8, 5, 24, 3],
  [14, 4, 21, 3],
  [8, 3, 18, 2],
  [8, 5, 22, 2],
  [12, 5, 26, 2],
  [21, 5, 35, 3],
] as const;

function make([a, p, b, q]: (typeof givens)[number]): ReasoningCase {
  const left = fraction(a, p),
    right = fraction(b, q);
  const lo = Math.floor((a * a) / (p * p)) + 1,
    hi = Math.ceil((b * b) / (q * q)) - 1;
  const kept = new Set(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i));
  const gap = b - a;
  let extra = 0,
    removed = 0;
  const collisions = [p + q, p - q].map((slope, i) => {
    const t = gap / slope;
    const solve = slope === 1 ? "" : `이므로 $t=${fraction(gap, slope)}$`;
    const start = `$${a}+${p}t=${b}${i ? "+" : "-"}${q}t$에서 $${times(slope, "t")}=${b}-${a}=${gap}$${solve}이다.`;
    if (!Number.isInteger(t))
      return `${start} 이때 $n=t^2=${fraction(gap * gap, slope * slope)}$이므로 자연수 조건에 맞지 않는다.`;
    const n = t * t;
    const count =
      4 +
      (a > p * t ? 2 : a === p * t ? 1 : 0) +
      (b > q * t ? 2 : b === q * t ? 1 : 0);
    const result = count === 8 ? "포함한다" : "제외한다";
    if (count === 8) {
      kept.add(n);
      extra++;
    }
    if (count === 6 && kept.delete(n)) removed++;
    return `${start} $n=${n}$일 때 네 수는 차례로 $${a + p * t},${a - p * t},${b + q * t},${b - q * t}$이다. 양수 $${a + p * t}$의 두 제곱근이 겹치므로 실제 개수는 $${count}-2=${count - 2}$이다. 따라서 $n=${n}$${eulReul(n)} ${result}.`;
  });
  const ns = [...kept].sort((x, y) => x - y);
  const answer = runs(ns);
  const example = ns.find((n) => n >= lo)!;
  return {
    parameters: { a, p, b, q },
    branch: extra && removed ? "exchange" : extra ? "add" : "remove",
    content: `자연수 $n$의 두 제곱근을 각각 $x$에 대입하여 $${a}+${p}x$, $${b}+${q}x$의 값을 모두 구한다. 이렇게 얻은 네 수의 제곱근을 실수 범위에서 모두 적되 같은 수는 한 번만 적는다. 적은 수가 정확히 $6$개가 되는 $n$을 모두 구하고, 빠진 경우가 없음을 설명하시오.`,
    answer,
    steps: [
      `한 수를 제곱한 결과는 하나뿐이므로 서로 다른 수의 제곱근이 겹칠 수는 없다. 먼저 부호로 개수를 센 뒤, 네 수 중 서로 같은 값이 생기는 경우를 따로 살핀다.`,
      `$t=\\sqrt n$으로 놓으면 $t>0$이고 $x=t,-t$이다. 두 식에 차례로 대입하면 $${a}+${p}t$, $${a}-${p}t$, $${b}+${q}t$, $${b}-${q}t$를 얻는다.`,
      `두 덧셈식의 값은 항상 양수이므로 각각 제곱근이 두 개씩이다. 두 뺄셈식은 $t=${left}$, $t=${right}$에서 차례로 $0$이 된다. 양수의 제곱근은 두 개, $0$의 제곱근은 한 개이고 음수에는 실수인 제곱근이 없다.`,
      `겹침을 무시하면 $t<${left}$일 때 $4+2+2=8$개, $t=${left}$일 때 $4+1+2=7$개이다. $${left}<t<${right}$일 때 $4+2=6$개, $t=${right}$일 때 $4+1=5$개, $t>${right}$일 때 $4$개이다.`,
      `먼저 $${left}<\\sqrt n<${right}$에서 세 수가 모두 양수이므로 각각 제곱한다. $${a * a}<${p * p}n$, $${q * q}n<${b * b}$이므로 $${fraction(a * a, p * p)}<n<${fraction(b * b, q * q)}$이다. 등호가 없으므로 왼쪽 수보다 큰 첫 자연수는 $${lo}$이고 오른쪽 수보다 작은 마지막 자연수는 $${hi}$이다. 따라서 $${lo}\\le n\\le ${hi}$에서 시작한다.`,
      `$${a}-${p}t$는 $${a}+${p}t$보다 작다. 또 $${a}<${b}$이고 $${p}>${q}$이므로 $${b}-${q}t$보다도 작다. $${b}-${q}t<${b}+${q}t$이므로 겹칠 수 있는 경우는 $${a}+${p}t$가 뒤의 두 수 중 하나와 같을 때뿐이다.`,
      ...collisions,
      `나머지 수에서는 네 값이 모두 다르다. 예를 들어 $n=${example}$이면 $${a * a}<${p * p * example}$, $${q * q * example}<${b * b}$이므로 양수 세 개에서 서로 다른 제곱근이 두 개씩 나온다. 겹치는 경우까지 반영한 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `$x=\\pm\\sqrt n$을 모두 대입하고 $${left}$, $${right}$에서 두 뺄셈식의 부호와 제곱근의 개수가 어떻게 달라지는지 설명했다.`,
        partial: `$${a}\\pm${p}\\sqrt n$, $${b}\\pm${q}\\sqrt n$을 모두 구했으나 $0$이 되는 경우는 다루지 않았다.`,
        alternative: `$${p * p}n$과 $${a * a}$, $${q * q}n$과 $${b * b}$의 대소를 각각 비교하여 부호별로 셌다.`,
        error: `$x=\\sqrt n$만 대입하여 $${a}-${p}\\sqrt n$에서 나오는 제곱근을 놓쳤다.`,
      },
      {
        full: `겹칠 수 있는 두 쌍을 남기고 $${p + q}t=${gap}$, $${times(p - q, "t")}=${gap}$${eulReul(gap)} 모두 조사했다.`,
        partial: `$${a}+${p}t=${b}-${q}t$에서 $t=${fraction(gap, p + q)}$만 찾았다.`,
        alternative: `네 값 중 두 개의 차를 모두 적고 $t>0$에서 그 차가 $0$이 되는 경우를 가려냈다.`,
        error: `서로 다른 식의 값은 겹치지 않는다고 보고 $${lo}\\le n\\le ${hi}$만 답했다.`,
      },
      {
        full: `겹친 양수마다 두 개씩 덜 세고 $n$의 자연수 조건을 적용하여 가능한 $${ns.length}$개를 빠짐없이 정했다.`,
        partial: `$n=${example}$에서 제곱근 여섯 개가 나옴을 확인했으나 다른 후보까지 확인하지 않았다.`,
        alternative: `$1\\le n\\le ${hi}$의 각 자연수에서 음수와 중복을 지운 뒤 양수에는 두 개, $0$에는 한 개로 세고 이후에는 여섯 개에 못 미침을 보였다.`,
        error: `겹친 양수의 제곱근 중 양의 제곱근 하나만 중복으로 처리했다.`,
      },
    ],
  };
}

export const rootCensus: ReasoningFamily = {
  id: "reasoning-m3-root-census",
  grade: "중3",
  section: "제곱근의 뜻과 성질",
  title: "두 번 구한 제곱근의 개수로 처음 수 찾기",
  difficulty: "심화상",
  insight:
    "부호에 따른 개수 변화와 제곱하기 전의 두 값이 같아지는 예외를 함께 반영해야 처음 수의 범위를 빠짐없이 정할 수 있다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, p, b, q] = read(
      content,
      figure,
      /^자연수 \$n\$의 두 제곱근을 각각 \$x\$에 대입하여 \$([1-9]\d?)\+([2-9])x\$, \$([1-9]\d?)\+([2-9])x\$의 값을 모두 구한다\. 이렇게 얻은 네 수의 제곱근을 실수 범위에서 모두 적되 같은 수는 한 번만 적는다\. 적은 수가 정확히 \$6\$개가 되는 \$n\$을 모두 구하고, 빠진 경우가 없음을 설명하시오\.$/,
    ).map(Number);
    // Evaluate the four printed bases as exact pairs u+v√n. Beyond this
    // bound both subtractions are negative, leaving at most four roots.
    const results: number[] = [];
    for (let n = 1; n <= Math.max(a, b) ** 2; n++) {
      const distinct: number[][] = [];
      let roots = 0;
      for (const [u, v] of [
        [a, p],
        [b, q],
        [a, -p],
        [b, -q],
      ]) {
        if (v < 0 && u * u < v * v * n) continue;
        if (
          distinct.some(
            ([r, s]) =>
              (u - r) * (s - v) >= 0 && (u - r) ** 2 === (s - v) ** 2 * n,
          )
        )
          continue;
        distinct.push([u, v]);
        roots += v < 0 && u * u === v * v * n ? 1 : 2;
      }
      if (roots === 6) results.push(n);
    }
    return runs(results);
  },
};
