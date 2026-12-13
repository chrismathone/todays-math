import type { ReasoningCase } from "../types";
import { list, mark, pairs, read, roots } from "./shared";

const shifts = [
  [1, 10],
  [1, 13],
  [2, 11],
  [3, 9],
  [4, 7],
  [5, 8],
  [1, 14],
  [2, 12],
  [4, 8],
  [5, 9],
  [2, 14],
  [3, 10],
] as const;

// Bound y on each row by the next square in BOTH expressions, then
// recover y by listing the first squares in that short interval.
function make([c, d]: (typeof shifts)[number]): ReasoningCase {
  const upper = 2 * (c - 1) + d - 1;
  const last = Math.floor(upper / 3);
  const lowerTerm = c === 1 ? "2x" : `2x-${c - 1}`;
  const lowerTwice = c === 1 ? "4x" : `4x-${2 * (c - 1)}`;
  const rows: string[] = [],
    accepted: number[][] = [],
    missed: number[] = [];
  const confirmations: string[] = [];
  let separated = false;
  for (let x = 1; x <= last; x++) {
    const lo = Math.max(1, 2 * x + 1 - c),
      hi = Math.floor((x + d - 1) / 2);
    const base = x * x + c;
    const interval = lo === hi ? `y=${lo}` : `${lo}\\le y\\le ${hi}`;
    const range =
      lo === hi
        ? `$${base}+y=${base + lo}$`
        : `$${base + lo}\\le ${base}+y\\le ${base + hi}$`;
    const choices: string[] = [];
    for (let r = Math.ceil(Math.sqrt(base + lo)); r * r <= base + hi; r++) {
      const y = r * r - base;
      const value = y * y + x + d;
      const s = Math.floor(Math.sqrt(value));
      const works = s * s === value;
      if (works) {
        accepted.push([x * x, y * y]);
        if (r > x + 1 || s > y + 1) separated = true;
        confirmations.push(
          `$(${x * x},${y * y})$에서는 두 식이 $\\sqrt{${x * x}+${y}+${c}}=${r}$, $\\sqrt{${y * y}+${x}+${d}}=${s}$이다.`,
        );
      } else missed.push(value);
      const check = works
        ? `=${s}^2$이므로 남긴다.`
        : `$인데 $${s}^2<${value}<${s + 1}^2$이므로 제외한다.`;
      choices.push(
        `$y=${r}^2-${base}=${y}$이면 $${y}^2+${x}+${d}=${value}${check}`,
      );
    }
    const cases = choices.length
      ? choices.join(" ")
      : "이 범위에 제곱수가 없다.";
    rows.push(
      `$x=${x}$이면 $${2 * lo}\\le 2y\\le ${x + d - 1}$에서 $${interval}$이다. ${range}이다. ${cases}`,
    );
  }
  const bound = last * last + c + Math.floor((last + d - 1) / 2);
  const sizes = Array.from(
    { length: Math.floor(Math.sqrt(bound)) - 1 },
    (_, i) => (i + 2) ** 2,
  );
  const answer = pairs(accepted);
  const [firstA, firstB] = accepted[0];
  return {
    parameters: { c, d },
    branch:
      accepted.length > 1
        ? "여러 제곱수 쌍"
        : separated
          ? "다음 제곱수를 건너뛰는 경우"
          : "두 식 모두 바로 다음 제곱수",
    content: `자연수 $a,b$에 대하여 근호를 두 겹으로 쓴 두 식 $\\sqrt{a+\\sqrt{b}+${c}}$, $\\sqrt{b+\\sqrt{a}+${d}}$의 값이 모두 자연수이다. 가능한 $(a,b)$를 모두 구하고 빠진 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `두 식을 제곱한 값은 정수이다. 첫 식의 제곱에서 $a+${c}$을 빼면 $y=\\sqrt{b}$, 둘째 식의 제곱에서 $b+${d}$을 빼면 $x=\\sqrt{a}$이다. 두 정수는 양의 제곱근이므로 자연수이다.`,
      `첫 식의 제곱은 $x^2+y+${c}$로 $x^2$보다 크다. 따라서 $(x+1)^2=x^2+2x+1$ 이상이다. 양쪽에서 $x^2+${c}$을 빼면 $y\\ge ${lowerTerm}$이다.`,
      `둘째 식도 $y^2+x+${d}\\ge y^2+2y+1$이므로 $2y\\le x+${d - 1}$이다. 앞의 부등식에 $2$를 곱해 합치면 $${lowerTwice}\\le 2y\\le x+${d - 1}$이다.`,
      `양 끝을 비교하면 $3x\\le ${upper}$이므로 $1\\le x\\le ${last}$이다. $3\\times ${last + 1}=${3 * (last + 1)}>${upper}$이므로 더 큰 자연수는 없다.`,
      `여기에 $2y\\ge2$를 적용한다. $2y\\le ${last}+${d - 1}=${last + d - 1}$이고 첫 식의 제곱은 $${last}^2+${Math.floor((last + d - 1) / 2)}+${c}=${bound}$ 이하이다. ${list(sizes)}에서 첫 식의 제곱을 찾아 둘째 식도 확인한다.`,
      ...rows,
      `남은 짝을 $a=x^2$, $b=y^2$로 되돌린다. ${confirmations.join(" ")}`,
      `따라서 가능한 $(a,b)$는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `바깥 근호를 제곱하고 정수를 빼서 $x,y$ 모두 자연수임을 보였다.`,
        `첫 식의 제곱에서 $a+${c}$을 빼면 정수임을 밝혔다.`,
        `두 식을 $m,n$이라 두고 $b=(m^2-a-${c})^2$, $a=(n^2-b-${d})^2$으로 나타냈다.`,
        `첫째 식의 안쪽 근호가 $${c}$까지 덮는다고 읽어 $\\sqrt{b+${c}}$를 자연수로 두었다.`,
      ),
      mark(
        `바로 다음 제곱수를 이용해 $${lowerTwice}\\le 2y\\le x+${d - 1}$을 얻고 $x$를 제한했다.`,
        `첫째 식에서 $y\\ge ${lowerTerm}$을 얻었다.`,
        `$x,y$ 중 큰 수를 $m$이라 하고 $(m+1)^2\\le m^2+m+${d}$로 범위를 정했다.`,
        `둘째 식에서 $x+${d}$이 반드시 $2y+1$과 같다고 단정했다.`,
      ),
      mark(
        `$x=${last}$까지 첫 제곱수를 찾아 둘째 조건까지 검사하고 원래 두 식을 확인했다.`,
        `$(${firstA},${firstB})$에서 두 식의 값이 자연수임을 보였다.`,
        `$y^2+x+${d}$이 제곱수인 경우부터 찾아 첫 식을 확인했다.`,
        `둘째 식을 제곱한 값 $${missed[0]}$이 제곱수가 아닌 짝도 포함했다.`,
      ),
    ],
  };
}

export const nestedSquares = roots({
  id: "reasoning-m3-nested-squares",
  title: "서로의 제곱근을 넣은 두 식이 모두 자연수가 되는 경우",
  difficulty: "심화상",
  insight:
    "바깥 근호에서 안쪽 두 수의 정수 조건을 끌어낸 뒤 두 제곱수의 간격으로 서로의 범위를 좁혀야 한다.",
  cases: shifts.map(make),
  solve(line) {
    const [c, d] = read(
      line,
      /^자연수 \$a,b\$에 대하여 근호를 두 겹으로 쓴 두 식 \$\\sqrt\{a\+\\sqrt\{b\}\+([1-9]|1\d|2[0-4])\}\$, \$\\sqrt\{b\+\\sqrt\{a\}\+([1-9]|1\d|2[0-4])\}\$의 값이 모두 자연수이다\. 가능한 \$\(a,b\)\$를 모두 구하고 빠진 경우가 없는 이유를 설명하시오\.$/,
    ).map(Number);
    // At the larger inner root m, the gap to (m+1)^2 is 2m+1.
    // Its increment is at most m+max(c,d), so m < max(c,d).
    const limit = Math.max(c, d),
      hits: number[][] = [];
    for (let i = 1; i < limit; i++)
      for (let j = 1; j < limit; j++) {
        const a = i * i,
          b = j * j;
        if (
          Number.isInteger(Math.sqrt(a + Math.sqrt(b) + c)) &&
          Number.isInteger(Math.sqrt(b + Math.sqrt(a) + d))
        )
          hits.push([a, b]);
      }
    if (!hits.length)
      throw new Error("두 근호를 동시에 만족하는 자연수가 없습니다.");
    return pairs(hits);
  },
});
