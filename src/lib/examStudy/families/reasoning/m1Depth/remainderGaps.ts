import { eulReul, eunNeun, euroRo, iGa, waGwa } from "@/lib/middle/m2Josa";
import { gcd, tuples } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { divisorSection, divisors, primeFactors, read } from "./shared";

// The adjusted differences have different gcds across all rows. Even
// among divisors larger than the total gap, at least one would put a
// proposed remainder below zero or at/above the divisor.
const rows = [
  [95, 53, 112, 2, 1],
  [46, 92, 161, 2, 3],
  [332, 115, 293, 1, 2],
  [212, 74, 162, 3, 2],
  [317, 153, 366, 2, 3],
  [378, 164, 439, 4, 5],
  [119, 199, 72, 4, 1],
  [114, 376, 199, 2, 1],
  [105, 216, 382, 1, 2],
  [267, 119, 304, 4, 7],
  [112, 326, 175, 2, 7],
  [228, 106, 253, 2, 3],
  [150, 69, 186, 1, 3],
  [239, 102, 305, 1, 1],
  [154, 416, 231, 8, 5],
] as const;

function make([a, b, c, up, down]: (typeof rows)[number]): ReasoningCase {
  const left = a - up,
    right = c + down;
  const x = Math.abs(left - b),
    y = Math.abs(right - b);
  const common = gcd(x, y);
  const span = up + down;
  const factors = divisors(common);
  const candidates = factors.filter((n) => n > span);
  const accepted: number[][] = [],
    tooSmall: number[] = [],
    tooLarge: number[] = [];
  const explanations = candidates.map((n) => {
    const r = b % n;
    const start = `$${n}$${euroRo(n)} 나누면 $${b}=${n}\\times${Math.floor(b / n)}+${r}$이므로 둘째 나머지는 $${r}$이다.`;
    if (r < down) {
      tooSmall.push(n);
      return `${start} 셋째 나머지가 $${r}-${down}=${r - down}$이어야 하는데 음수이므로 제외한다.`;
    }
    if (r + up >= n) {
      tooLarge.push(n);
      return `${start} 첫째 나머지가 $${r}+${up}=${r + up}$이어야 하는데 나누는 수 $${n}$보다 작지 않으므로 제외한다.`;
    }
    accepted.push([n, r + up, r, r - down]);
    return `${start} 필요한 나머지는 $${r}+${up}=${r + up}$, $${r}-${down}=${r - down}$이다. 실제로 $${a}=${n}\\times${Math.floor(a / n)}+${r + up}$, $${c}=${n}\\times${Math.floor(c / n)}+${r - down}$이므로 두 차가 모두 맞는다.`;
  });
  const answer = tuples(accepted);
  const trap = tooSmall[0] ?? tooLarge[0];
  const [first] = accepted;
  return {
    parameters: { a, b, c, up, down },
    branch:
      tooLarge.length && tooSmall.length
        ? "both-ends"
        : tooLarge.length
          ? "overflow"
          : "negative",
    content: `세 자연수를 각각 같은 자연수로 나누었다. 나누어지는 수는 차례로 $${a}$, $${b}$, $${c}$이다. 첫째 나머지는 둘째 나머지보다 $${up}$만큼 크고, 셋째 나머지는 둘째 나머지보다 $${down}$만큼 작다. 가능한 나누는 수와 세 나머지를 이 순서로 묶어 모두 구하고, 빠진 경우가 없음을 설명하시오.`,
    answer,
    steps: [
      `나머지 자체를 모르므로 세 나머지가 같아지도록 수를 조정한다. 첫째에서 $${up}$${eulReul(up)} 빼면 $${a}-${up}=${left}$, 셋째에 $${down}$${eulReul(down)} 더하면 $${c}+${down}=${right}$이다. 두 수 모두 $${b}$${waGwa(b)} 같은 나머지를 가져야 한다.`,
      `나머지가 같으면 두 수를 빼서 나머지가 지워지므로 그 차는 나누는 수의 배수이다. 둘째 수와의 차는 $${Math.max(left, b)}-${Math.min(left, b)}=${x}$, $${Math.max(right, b)}-${Math.min(right, b)}=${y}$이다.`,
      `두 차를 소인수분해하면 $${x}=${primeFactors(x).join("\\times")}$, $${y}=${primeFactors(y).join("\\times")}$이다. 양쪽에서 같은 소인수를 하나씩 짝지어 곱하면 $${primeFactors(common).join("\\times")}=${common}$이다.`,
      `실제로 $${x}=${common}\\times${x / common}$, $${y}=${common}\\times${y / common}$이고 $${x / common}$${waGwa(x / common)} $${y / common}$${eunNeun(y / common)} 서로소이다. 따라서 최대공약수는 정확히 $${common}$이고 나누는 수는 그 약수 $${factors.join(",")}$ 중 하나이다.`,
      `첫째와 셋째 나머지의 차가 $${up}+${down}=${span}$이다. 가장 작은 나머지도 $0$ 이상이고 가장 큰 나머지도 나누는 수보다 작으므로 나누는 수가 $${span}$보다 커야 한다. 따라서 $${candidates.join(",")}$만 남는다.`,
      `공약수라는 사실은 조정한 수의 나머지만 같게 해 준다. 원래 수로 돌아갈 때 둘째 나머지에서 $${down}$${eulReul(down)} 빼도 $0$ 이상이고 $${up}$${eulReul(up)} 더해도 나누는 수보다 작아야 한다.`,
      ...explanations,
      `남은 후보를 모두 확인했으므로 나누는 수와 세 나머지를 차례로 묶으면 ${answer}이다.`,
    ],
    methods: [
      {
        full: `첫째에서 $${up}$${eulReul(up)} 빼고 셋째에 $${down}$${eulReul(down)} 더해 같은 나머지를 만든 뒤 두 차 $${x}$, $${y}$${iGa(y)} 나누는 수의 배수임을 설명했다.`,
        partial: `첫째 수를 $${left}$${euroRo(left)} 조정하면 둘째와 나머지가 같아짐을 보였다.`,
        alternative: `첫째 수에서 $${span}$${eulReul(span)} 빼고 둘째 수에서 $${down}$${eulReul(down)} 빼서 셋째와 나머지를 맞춘 뒤 세 수의 차를 이용했다.`,
        error: `셋째 나머지가 더 작은데도 셋째 수에서 $${down}$${eulReul(down)} 빼서 $${c - down}$${eulReul(c - down)} 비교했다.`,
      },
      {
        full: `공약수를 모두 구하고 나머지 차보다 큰 $${candidates.length}$개의 후보로 좁혔다.`,
        partial: `두 차의 최대공약수 $${common}$${eulReul(common)} 구했다.`,
        alternative: `$${span}$보다 큰 $${Math.min(x, y)}$의 약수마다 $${Math.max(x, y)}$도 나누어떨어지는지 직접 확인했다.`,
        error: `최대공약수 $${common}$만 가능하다고 하여 $${first[0]}$도 두 차를 나눈다는 사실을 놓쳤다.`,
      },
      {
        full: `둘째 나머지에서 양쪽 차를 적용해 범위를 벗어나는 나누는 수를 제외하고 $${accepted.length}$개를 원래 세 수로 검산했다.`,
        partial: `$${first[0]}$${euroRo(first[0])} 나눈 세 나머지가 $${first.slice(1).join(",")}$임을 확인했다.`,
        alternative: `각 후보로 처음 세 수를 직접 나누어 첫째와 둘째의 차가 $${up}$, 둘째와 셋째의 차가 $${down}$인지 비교했다.`,
        error: `$${trap}$도 공약수라서 된다고 했으나 실제 ${tooSmall.length ? "셋째" : "첫째"} 나머지는 $${tooSmall.length ? c % trap : a % trap}$이어서 둘째 나머지 $${b % trap}$${waGwa(b % trap)}의 차가 맞지 않는다.`,
      },
    ],
  };
}

export const remainderGaps: ReasoningFamily = {
  id: "reasoning-m1-remainder-gaps",
  grade: "중1",
  section: divisorSection,
  title: "세 나머지의 차로 찾는 나누는 수",
  difficulty: "심화상",
  insight:
    "나머지의 차를 없애 두 배수를 만든 뒤에도 원래 나머지가 음수가 되거나 나누는 수에 이르는 경우를 제외해야 한다.",
  cases: rows.map(make),
  solve(content, figure) {
    const [a, b, c, up, down] = read(
      content,
      figure,
      /^세 자연수를 각각 같은 자연수로 나누었다\. 나누어지는 수는 차례로 \$([1-9]\d*)\$, \$([1-9]\d*)\$, \$([1-9]\d*)\$이다\. 첫째 나머지는 둘째 나머지보다 \$([1-9]\d*)\$만큼 크고, 셋째 나머지는 둘째 나머지보다 \$([1-9]\d*)\$만큼 작다\. 가능한 나누는 수와 세 나머지를 이 순서로 묶어 모두 구하고, 빠진 경우가 없음을 설명하시오\.$/,
    ).map(Number);
    // Above the largest printed dividend every quotient is zero. Check
    // that entire tail once, then perform the actual three divisions.
    if (a - b === up && b - c === down)
      throw new Error("가능한 나누는 수가 무한히 많습니다.");
    const result: number[][] = [];
    for (let n = 1; n <= Math.max(a, b, c); n++) {
      const x = a % n,
        y = b % n,
        z = c % n;
      if (x - y === up && y - z === down) result.push([n, x, y, z]);
    }
    if (!result.length) throw new Error("세 나머지의 차가 맞지 않습니다.");
    return tuples(result);
  },
};
