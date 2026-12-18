import { written } from "../foundations/shared";
import type { ReasoningCase } from "../types";
import {
  frac,
  mark,
  prompt,
  proof,
  requireCondition,
  response,
  tex,
} from "./shared";

// 중1 일차방정식의 활용(해의 응용) · 심화중. The coefficient of x can vanish:
// those pairs have no solution or infinitely many and must be removed before
// the remaining unique solutions are split into integers and non-integers.
const question = prompt(
  tex`$a$, $b$는 각각 $1$ 이상 $@$ 이하의 자연수이다. $x$에 대한 방정식 $ax+@=@x+b$의 해가 오직 하나이고 그 해가 정수가 아닌 순서쌍 $(a,b)$의 개수를 구하시오. 단, 해가 없거나 해가 무수히 많은 순서쌍을 어떻게 처리했는지와 $a$의 값에 따라 센 과정을 포함하여 답의 근거를 쓰시오.`,
);

function count(n: number, r: number, q: number) {
  const rows = Array.from({ length: n }, (_, i) => i + 1)
    .filter((a) => a !== q)
    .map((a) => {
      const c = a - q;
      const integers = Array.from({ length: n }, (_, j) => j + 1).filter(
        (b) => (b - r) % c === 0,
      );
      return { a, c, integers };
    });
  const integerTotal = rows.reduce((s, row) => s + row.integers.length, 0);
  const unique = (n - 1) * n;
  return { rows, integerTotal, unique, answer: unique - integerTotal };
}

function rowText(
  n: number,
  r: number,
  q: number,
  { a, c, integers }: ReturnType<typeof count>["rows"][number],
) {
  const low = 1 - r;
  const high = n - r;
  if (c === 1)
    return tex`$a=${a}$이면 $a-${q}=1$이므로 해 $x=b-${r}$는 $b$에 관계없이 정수이고, 정수인 해가 $${n}$개이다`;
  if (c === -1)
    return tex`$a=${a}$이면 $a-${q}=-1$이므로 해 $x=${r}-b$는 $b$에 관계없이 정수이고, 정수인 해가 $${n}$개이다`;
  const multiples = Array.from(
    { length: high - low + 1 },
    (_, i) => low + i,
  ).filter((d) => d % c === 0);
  return tex`$a=${a}$이면 $a-${q}=${c}$이므로 해는 $x=\frac{b-${r}}{${c}}$이다. $b-${r}$는 $${low}$부터 $${high}$까지의 정수이고 그중 $${Math.abs(c)}$의 배수는 ${multiples.map((d) => `$${d}$`).join(", ")}이므로 정수인 해는 $b=${integers.join(",")}$일 때의 $${integers.length}$개이다`;
}

function explain(n: number, r: number, q: number) {
  requireCondition(q >= 1 && q <= n && r >= 1 && r <= n && n <= 8);
  const { rows, integerTotal, unique, answer } = count(n, r, q);
  const example = rows.find((row) => Math.abs(row.c) >= 2)!;
  const exampleB = Array.from({ length: n }, (_, j) => j + 1).find(
    (b) => (b - r) % example.c !== 0,
  )!;
  const sums = rows.map((row) => row.integers.length).join("+");
  return response(
    tex`$${answer}$`,
    mark(
      tex`$ax+${r}=${q}x+b$에서 $${q}x$와 $${r}$를 이항하면 $(a-${q})x=b-${r}$이다. $a=${q}$이면 좌변은 $0\times x$가 되어 $x$에 어떤 수를 넣어도 $0$이다. 이때 $b=${r}$이면 등식이 항상 참이므로 해가 무수히 많고, $b$가 $${r}$가 아닌 $${n - 1}$가지 경우에는 $0$이 $b-${r}$와 같을 수 없으므로 해가 없다.`,
      tex`이항한 식은 맞지만 $a=${q}$인 경우를 해가 무수히 많은 경우와 해가 없는 경우로 나누지 못했다.`,
      tex`$a=${q}$를 직접 넣어 $${q}x+${r}=${q}x+b$의 양변을 비교해도 된다.`,
      tex`$x=\frac{b-${r}}{a-${q}}$를 바로 쓰고 $a=${q}$에서도 해가 하나라고 본다.`,
    ),
    tex`따라서 $a=${q}$인 순서쌍 $${n}$개는 해가 오직 하나인 경우가 아니므로 세지 않는다. $a$가 $${q}$가 아니면 $a-${q}$가 $0$이 아니므로 양변을 $a-${q}$로 나눌 수 있고, 해는 $x=\frac{b-${r}}{a-${q}}$ 하나뿐이다. 이런 순서쌍은 $a$가 $${n - 1}$가지, $b$가 $${n}$가지이므로 모두 $${n - 1}\times${n}=${unique}$개이다.`,
    mark(
      tex`해가 정수이려면 $b-${r}$가 $a-${q}$의 배수이어야 한다. ${rows.map((row) => rowText(n, r, q, row)).join(". ")}.`,
      tex`$a$의 값 가운데 일부에서 정수인 해의 개수를 잘못 세었다.`,
      tex`$a$, $b$의 표를 만들어 칸마다 해를 계산해도 된다.`,
      tex`$a=${example.a}$, $b=${exampleB}$일 때 해 $x=${frac(exampleB - r, example.c)}$처럼 분모가 남는 경우도 정수로 센다.`,
    ),
    mark(
      tex`정수인 해를 갖는 순서쌍은 모두 $${sums}=${integerTotal}$개이다. 해가 오직 하나인 $${unique}$개에서 이것을 빼면 해가 정수가 아닌 순서쌍은 $${unique}-${integerTotal}=${answer}$개이다.`,
      tex`정수인 해의 개수는 맞지만 전체에서 $a=${q}$인 경우를 빼지 않아 $${n * n}-${integerTotal}=${n * n - integerTotal}$로 계산했다.`,
      tex`$a$마다 정수가 아닌 해의 개수를 직접 세어 더해도 된다.`,
      tex`해가 없는 경우를 해가 정수가 아닌 경우에 포함한다.`,
    ),
    tex`따라서 구하는 순서쌍 $(a,b)$의 개수는 $${answer}$이다.`,
  );
}

const editions: readonly (readonly [number, number, number])[] = [
  [6, 5, 3],
  [6, 5, 2],
  [7, 6, 4],
  [7, 4, 2],
];

const cases: ReasoningCase[] = editions.map(([n, r, q]) => {
  const { answer } = count(n, r, q);
  return {
    parameters: { n, r, q },
    branch:
      q - 1 >= 2 && n - q >= 2
        ? "음수와 양수 계수가 고르게 나옴"
        : "계수가 한쪽으로 치우침",
    content: question.print([n, r, q]),
    ...explain(n, r, q),
    answer: tex`$${answer}$`,
  };
});

export const solutionKinds = written({
  id: "reasoning-m1-csr1218-solution-kind-pair-count",
  grade: "중1",
  section: "일차방정식의 활용(해의 응용)",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c1", "m1-03-06-c4"],
  title: "해가 없거나 무수히 많은 경우를 빼고 정수가 아닌 해 세기",
  insight:
    "$x$의 계수가 $0$이 되는 경우를 먼저 해가 없음과 해가 무수히 많음으로 나누어 빼고, 나머지 순서쌍에서는 해가 정수가 되는 배수 조건을 $a$마다 세어 전체에서 빼야 한다. 두 판단 중 하나만 하면 개수가 어긋난다.",
  cases,
  inspect(content) {
    const [n, r, q] = question.parse(content);
    requireCondition(n >= 2 && n <= 8 && r >= 1 && r <= n && q >= 1 && q <= n);
    // Independent check: classify every pair by exact fractions.
    let none = 0,
      many = 0,
      integer = 0,
      other = 0;
    for (let a = 1; a <= n; a++)
      for (let b = 1; b <= n; b++) {
        const lhs = a - q,
          rhs = b - r;
        if (lhs === 0) {
          if (rhs === 0) many++;
          else none++;
        } else if (rhs % lhs === 0) integer++;
        else other++;
      }
    requireCondition(many === 1 && none === n - 1 && other > 0);
    // The first value of a whose coefficient is at least 2 in size.
    const probe = Array.from({ length: n }, (_, i) => i + 1).find(
      (a) => Math.abs(a - q) >= 2,
    )!;
    const listed = Array.from({ length: n }, (_, j) => j + 1).filter((b) =>
      Number.isInteger((b - r) / (probe - q)),
    );
    return proof(
      tex`$${other}$`,
      [tex`$(a-${q})x=b-${r}$`],
      [tex`$b=${listed.join(",")}$`],
      [tex`=${integer}$개`, tex`=${other}$개`],
    );
  },
});
