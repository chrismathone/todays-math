import type { ReasoningCase } from "../types";
import { real, mark, operand, read } from "./shared";
const rows = [
  [4, 5, 8, 7, 3],
  [4, 5, 11, 2, 3],
  [2, 9, 4, 3, 5],
  [3, 9, 1, 11, 4],
  [6, 12, 8, 2, 4],
  [11, 2, 3, 6, 5],
  [3, 5, 4, 12, 6],
  [5, 10, 11, 4, 3],
  [9, 7, 3, 5, 4],
  [12, 6, 2, 4, 8],
  [4, 5, 1, 10, 3],
  [8, 4, 1, 11, 6],
  [11, 9, 6, 8, 4],
  [13, 3, 8, 2, 4],
  [5, 10, 2, 3, 7],
  [10, 12, 7, 9, 4],
] as const;
const format = (tuples: number[][]) =>
  tuples
    .sort(([a], [b]) => a - b)
    .map((t) => `$(${t.join(",")})$`)
    .join(", ");
function make([p, q, r, s, h]: (typeof rows)[number]): ReasoningCase {
  const squares = [p, q, r, s, h].map((v) => v * v);
  const left = [p + r, Math.abs(p - r)],
    right = [q + s, Math.abs(q - s)];
  const t = left.find((v) => right.includes(v))!;
  const u = p + r === t || p > r ? p : -p,
    v = q + s === t || q > s ? q : -q;
  const w = t - u,
    z = t - v;
  const diff = u - v;
  const solutions = [-h, h].map((k) => {
    const a = (diff + k) / 2,
      c = k - a;
    return [a, u - a, c, w - c];
  });
  const branch = (a: number, b: number) =>
    a * b > 0 ? "같은 부호" : "다른 부호";
  const pair = (a: number, b: number) =>
    `$${a}+${b}=${a + b}$ 또는 $${Math.max(a, b)}-${Math.min(a, b)}=${Math.abs(a - b)}$`;
  const sum = (a: number, b: number) => `${a}+${operand(b)}=${a + b}`;
  return {
    parameters: { squares },
    branch: branch(u, w) + "와 " + branch(v, z),
    content: `네 실수 $a,b,c,d$의 합은 양수이다. $a+b$, $b+c$, $c+d$, $d+a$, $a+c$는 차례로 $${squares.join(",")}$의 제곱근이다. 가능한 $(a,b,c,d)$를 모두 구하고 더 없음을 설명하시오.`,
    answer: format(solutions),
    steps: [
      `양수의 제곱근은 제곱하여 그 수가 되는 두 수이다. 예를 들어 $${p}^2=(-${p})^2=${p * p}$이므로 $a+b$는 $${p}$ 또는 $-${p}$이다. 같은 방법으로 나머지 네 합도 각각 양수와 음수 두 가지가 가능하다.`,
      `따라서 $a+b=\\pm ${p}$, $b+c=\\pm ${q}$, $c+d=\\pm ${r}$, $d+a=\\pm ${s}$, $a+c=\\pm ${h}$이다. 부호를 하나씩 정하기 전에 같은 네 수의 합을 두 가지로 묶어 비교할 수 있다.`,
      `$t=a+b+c+d$라 하면 $t=(a+b)+(c+d)$이다. 두 수의 합이 양수가 되려면 둘 다 양수이거나 절댓값이 큰 쪽만 양수여야 한다. 따라서 $t$는 ${pair(p, r)}이다.`,
      `다른 한편 $t=(b+c)+(d+a)$이므로 $t$는 ${pair(q, s)}이다. 두 목록에서 공통으로 나타나는 수는 $${t}$뿐이다.`,
      `첫 묶음에서 $${sum(u, w)}$이어야 하므로 $a+b=${u}$, $c+d=${w}$이다. 둘째 묶음에서도 $${sum(v, z)}$이어야 하므로 $b+c=${v}$, $d+a=${z}$이다.`,
      `$a+b$에서 $b+c$를 빼면 $b$가 없어져 $a-c=${u}-${operand(v)}=${diff}$이다. 이 식에 $a+c$를 더하면 $2a$가 된다. 따라서 $a+c$의 두 값에 따라 $a$가 각각 하나로 정해진다.`,
      ...solutions.flatMap(([a, b, c, d]) => [
        `$a+c=${a + c}$이면 $2a=${sum(diff, a + c)}$이므로 $a=${a}$이다. $c=${a + c}-${operand(a)}=${c}$이고, $b=${u}-${operand(a)}=${b}$, $d=${w}-${operand(c)}=${d}$이다.`,
        `남은 두 합도 $b+c=${sum(b, c)}$, $d+a=${sum(d, a)}$로 맞는다. 다섯 합을 차례로 제곱하면 $${[(a + b) ** 2, (b + c) ** 2, (c + d) ** 2, (d + a) ** 2, (a + c) ** 2].join(",")}$이고 네 수의 합은 $${t}>0$이다.`,
      ]),
      `두 묶음의 부호가 정해진 뒤 남은 선택은 $a+c$의 부호뿐이므로 가능한 $(a,b,c,d)$는 ${format(solutions)}뿐이다.`,
    ],
    methods: [
      mark(
        "각 합에 양수와 음수 두 제곱근이 있음을 확인하고 네 수의 합을 두 방식으로 표현했다.",
        "제곱근의 부호를 둘 다 고려했다.",
        "각 합의 제곱을 등식으로 쓰고 부호가 달라질 때를 나누었다.",
        "양의 제곱근만 골라 답을 누락함",
      ),
      mark(
        "합이 양수인 조합을 두 묶음에서 모두 구하고 공통인 값으로 네 합의 부호를 확정했다.",
        "한 묶음에서 가능한 양수인 합을 모두 찾았다.",
        "네 합에 부호를 붙인 모든 경우를 같은 합 조건으로 걸렀다.",
        "두 묶음이 같은 네 수를 더한 것임을 확인하지 않음",
      ),
      mark(
        "마지막 합의 두 부호에서 네 수를 각각 복원하고 원래 다섯 조건과 합의 부호를 확인했다.",
        "두 합을 빼서 한 문자를 소거하거나 한 조를 정확히 복원했다.",
        "세 합의 관계로 다른 문자부터 구한 뒤 나머지를 역으로 계산했다.",
        "합의 제곱이 같다는 이유로 두 조 중 한 조만 인정함",
      ),
    ],
  };
}
export const signedCircuit = real(
  {
    id: "reasoning-m3-signed-circuit",
    difficulty: "심화상",
    title: "다섯 합의 제곱근에서 네 실수 복원하기",
    insight:
      "같은 네 수의 합을 두 방식으로 만들어 부호를 결정한 뒤, 마지막 제곱근의 두 부호가 실제로 다른 해를 만드는지 확인한다.",
    cases: rows.map(make),
    solve(content, figure) {
      const [values] = read(
        content,
        figure,
        /^네 실수 \$a,b,c,d\$의 합은 양수이다\. \$a\+b\$, \$b\+c\$, \$c\+d\$, \$d\+a\$, \$a\+c\$는 차례로 \$(\d{1,3}(?:,\d{1,3}){4})\$의 제곱근이다\. 가능한 \$\(a,b,c,d\)\$를 모두 구하고 더 없음을 설명하시오\.$/,
      );
      const [ab, bc, cd, da, ac] = values.split(",").map(Number);
      if (
        [ab, bc, cd, da, ac].some(
          (n) => n <= 0 || !Number.isInteger(Math.sqrt(n)),
        )
      )
        throw new Error("자연수의 제곱을 확인해야 합니다.");
      const signs = (n: number) => [Math.sqrt(n), -Math.sqrt(n)];
      // Solve the first triangle by taking b as the unknown, then reconstruct
      // d from d+a. Check c+d and the total directly on every assignment.
      const tuples: number[][] = [];
      for (const x of signs(ab))
        for (const y of signs(bc))
          for (const z of signs(ac))
            for (const w of signs(da)) {
              const b = (x + y - z) / 2,
                a = x - b,
                c = y - b,
                d = w - a;
              if ((c + d) ** 2 === cd && a + b + c + d > 0)
                tuples.push([a, b, c, d]);
            }
      if (!tuples.length) throw new Error("다섯 합이 일치하지 않습니다.");
      return format(tuples);
    },
  },
  "제곱근의 뜻과 성질",
);
