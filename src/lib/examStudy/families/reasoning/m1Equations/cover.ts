import { eulReul } from "@/lib/middle/m2Josa";
import { advanced } from "../m1Bridge/advanced";
import { expression } from "../m1Depth/linear";
import { list, mark, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

// Only the right-hand sides. A candidate identity may force a second
// identity, a contradiction, a fractional solution, or an integral collision.
const givens = [
  [
    [10, 1],
    [6, 10],
    [6, 3],
  ],
  [
    [4, 5],
    [9, 2],
    [8, 27],
  ],
  [
    [7, 3],
    [7, 2],
    [6, 9],
  ],
  [
    [3, 7],
    [8, 14],
    [8, 21],
  ],
  [
    [2, 5],
    [10, 10],
    [8, 9],
  ],
  [
    [10, 2],
    [7, 16],
    [3, 18],
  ],
  [
    [4, 1],
    [9, 4],
    [7, 21],
  ],
  [
    [8, 4],
    [9, 16],
    [9, 24],
  ],
  [
    [4, 2],
    [5, 16],
    [8, 3],
  ],
  [
    [3, 2],
    [6, 18],
    [6, 27],
  ],
  [
    [4, 5],
    [2, 12],
    [7, 24],
  ],
  [
    [8, 3],
    [5, 18],
    [2, 18],
  ],
  [
    [6, 6],
    [9, 12],
    [9, 3],
  ],
  [
    [8, 3],
    [4, 6],
    [7, 6],
  ],
] as const;

interface Row {
  a: number;
  b: number;
  exceptions: number[];
}
function report(rows: Row[]) {
  return rows
    .sort((u, v) => u.a - v.a || u.b - v.b)
    .map(
      ({ a, b, exceptions }) =>
        `$(${a},${b})$일 때 ${exceptions.length ? `$x=${exceptions.sort((x, y) => x - y).join(",")}$` : "해당하는 정수 없음"}`,
    )
    .join(", ");
}

function make(rules: (typeof givens)[number]): ReasoningCase {
  const equations = rules.map(
    ([m, n], i) => `$ax+${i ? i + 1 : ""}b=${m}x+${n}$`,
  );
  const trials: string[] = [];
  const valid: Row[] = [];
  const blocked: string[] = [];
  const seen = new Set<string>();
  const choices: string[] = [];
  for (const [index, [a, c]] of rules.entries()) {
    const b = c / (index + 1);
    const pair = `$(${a},${b})$`;
    if (seen.has(pair)) continue;
    seen.add(pair);
    choices.push(pair);
    const exceptions = new Set<number>();
    const failures: string[] = [];
    trials.push(
      `두 수가 ${pair}이면 ${equations[index]}의 양변은 모두 $${expression([a, c])}$이다. 다른 두 등식이 참이 될 때를 살핀다.`,
    );
    for (const [other, [m, n]] of rules.entries()) {
      if (index === other) continue;
      const product = (other + 1) * b;
      const head = `${equations[other]}에서 ${other ? `$${other + 1}b=${other + 1}\\times${b}=${product}$이므로 ` : ""}$${a}x+${product}=${m}x+${n}$이다. 양변에서 $${m}x$와 $${product}$를 빼면 $(${a}-${m})x=${n}-${product}$이다.`;
      if (a === m) {
        trials.push(
          `${head} $0\\times x=${n - product}$이므로 ${n === product ? "이 등식까지 모든 자연수에서 참이다." : "이 등식은 어떤 수에서도 참이 될 수 없다."}`,
        );
        if (n === product) failures.push("항상 참인 등식이 둘이다.");
        continue;
      }
      const coef = Math.abs(a - m),
        rhs = (a > m ? 1 : -1) * (n - product);
      const reduction = `${head} $${expression([a - m, 0])}=${n - product}$이다.${a < m ? ` 양변에 $-1$을 곱하면 $${expression([coef, 0])}=${rhs}$이다.` : ""}`;
      if (rhs % coef) {
        const abs = Math.abs(rhs);
        trials.push(
          `${reduction} $${abs}=${coef}\\times${Math.floor(abs / coef)}+${abs % coef}$이므로 ${rhs < 0 ? "부호를 빼고 보더라도 " : ""}나누어떨어지지 않는다. 정수인 해는 없다.`,
        );
      } else {
        const x = rhs / coef;
        trials.push(
          `${reduction} ${coef === 1 ? `해는 $x=${x}$` : `양변을 $${coef}$로 나누면 $x=${rhs}\\div${coef}=${x}$`}이므로 ${x > 0 ? "자연수에서 다른 등식도 참이다." : "정수이지만 자연수는 아니다."}`,
        );
        if (x > 0) failures.push(`$x=${x}$에서 두 등식이 함께 참이다.`);
        else exceptions.add(x);
      }
    }
    if (failures.length) {
      blocked.push(pair);
      trials.push(`${failures.join(" ")} 따라서 ${pair}인 경우는 제외한다.`);
    } else {
      valid.push({ a, b, exceptions: [...exceptions] });
      trials.push(
        `따라서 ${pair}인 경우 자연수에서는 ${equations[index]}만 참이다. ${exceptions.size ? `다른 등식도 참인 정수는 ${list([...exceptions])}뿐이다.` : "다른 두 등식은 어느 정수에서도 참이 아니다."}`,
      );
      for (const x of exceptions) {
        const substitute = rules.flatMap(([m, n], j) => {
          if (a * x + (j + 1) * b !== m * x + n) return [];
          const v = x === 0 ? "0" : `(${x})`;
          return [
            `$${a}\\times${v}+${(j + 1) * b}=${a * x}+${(j + 1) * b}=${a * x + (j + 1) * b}$, $${m}\\times${v}+${n}=${m * x}+${n}=${m * x + n}$`,
          ];
        });
        trials.push(
          `실제로 $x=${x}$을 넣어 참인 등식의 좌변과 우변을 차례로 계산하면 ${substitute.join("이고, ")}이다. 각 등식에서 두 값이 서로 같다.`,
        );
      }
    }
  }
  const answer = report(valid);
  const {
    a,
    b,
    exceptions: [ex],
  } = valid.find((v) => v.exceptions.length)!;
  const example = rules.map(([m, n]) => `$${m}\\times1+${n}=${m + n}$`);
  return {
    parameters: { rules },
    branch:
      seen.size < 3
        ? "항등식 중복"
        : valid.length === 2
          ? "두 쌍이 가능"
          : new Set(rules.map(([m]) => m)).size < 3
            ? "해가 없는 등식"
            : "자연수에서 겹치는 후보 제외",
    content: `두 자연수 $a,b$에 대하여 $x$에 어떤 자연수를 넣어도 ${equations.join(", ")} 중 정확히 하나만 참이다. 가능한 $(a,b)$를 모두 구하시오. 각 쌍에서 두 개 이상의 등식이 참이 되는 정수 $x$도 모두 찾고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `$a,b$가 정해지면 각 등식에서 양변의 $x$의 계수가 다를 때는 이항하여 $0$이 아닌 수로 나눌 수 있으므로 해가 하나이다. 계수가 같으면 문자항이 사라져 상수항에 따라 항상 참이거나 항상 거짓이다.`,
      `항상 참인 등식이 없다면 세 등식을 통틀어 많아야 세 수에서만 참인 등식이 생긴다. 자연수 $1,2,3,4$만 넣어 보더라도 적어도 한 수에서는 셋 다 거짓이 된다. 따라서 항상 참인 등식이 필요하고, 그런 등식이 둘이면 조건에 어긋난다.`,
      `한 등식이 항상 참이려면 양쪽의 $x$의 계수와 상수항이 각각 같아야 한다. 이 조건을 각 등식에 적용한다.`,
      ...rules.map(
        ([m, n], i) =>
          `${equations[i]}에서는 $a=${m}$이고 ${i ? `$${i + 1}b=${n}$이므로 $b=${n}\\div${i + 1}=${n / (i + 1)}$` : `$b=${n}$`}이다.`,
      ),
      `따라서 $(a,b)$의 서로 다른 후보는 ${choices.join(", ")}이다. 각 후보에서 다른 두 등식에 자연수인 해가 없어야 한다. 이때 $0$과 음의 정수는 후보를 버릴 이유가 되지 않지만 정수 전체를 살필 때에는 찾아야 한다.`,
      ...trials,
      `가능한 후보를 모두 조사했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `세 등식에서 각각의 해가 하나 이하이면 네 자연수를 다 포함하지 못하므로 항등식이 정확히 하나임을 밝혔다.`,
        `${equations[0]}에서 $a\\ne${rules[0][0]}$이면 해가 하나임을 설명했다.`,
        `$1,2,3,4$에서 참인 등식을 각각 고르면 어느 한 등식은 두 번 이상 선택된다. 그 등식의 두 변이 두 값에서 같으려면 계수와 상수항이 각각 같아야 함을 설명했다.`,
        `$x=1$일 때의 우변 ${example.join(", ")}만 비교하여 다른 자연수도 확인한 것으로 보았다.`,
      ),
      mark(
        `항등식을 만드는 후보가 ${choices.join(", ")}임을 보이고 자연수에 대한 조건과 맞지 않는 ${blocked.join(", ")}의 탈락 이유를 밝혔다.`,
        `${equations[2]}가 항상 참일 때 $b=${rules[2][1] / 3}$임을 구했다.`,
        `각 등식에서 $x=0$으로 상수항을 정한 다음 $x=1$을 넣어 계수까지 복원하고, 다른 등식과의 겹침을 확인했다.`,
        `${blocked[0]}에서 항상 참인 등식 하나를 찾자 나머지 두 등식을 조사하지 않고 답에 넣었다.`,
      ),
      mark(
        `조건에 맞는 각 후보에서 다른 등식을 참으로 만드는 정수를 조사하고 ${answer}임을 보였다.`,
        `$(${a},${b})$에서 $x=${ex}$를 넣으면 적어도 두 등식이 참임을 확인했다.`,
        `$(${a},${b})$에서처럼 항상 참인 등식을 제외하고, 다른 두 등식의 계수 차가 $0$이면 상수항을 비교하고, $0$이 아니면 그 차로 상수항의 차가 나누어떨어지는지와 몫의 부호를 확인했다.`,
        `$${ex}$도 정수라는 이유로 자연수에 관한 조건을 어긴다고 하여 $(${a},${b})$${eulReul(b)} 답에서 뺐다.`,
      ),
    ],
  };
}
export const cover = advanced({
  id: "reasoning-m1-equations-cover",
  section: "일차방정식의 활용(해의 응용)",
  title: "세 등식과 자연수",
  insight:
    "자연수마다 참인 등식이 다를 수 있다는 가능성부터 따진다. 반드시 항등식이 있어야 함을 밝힌 뒤 다른 등식의 해가 자연수인지 정수인지에 따라 후보와 예외를 구별한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [u, p, v, q, w, r] = read(
      content,
      figure,
      /^두 자연수 \$a,b\$에 대하여 \$x\$에 어떤 자연수를 넣어도 \$ax\+b=([2-9]|10)x\+([1-9]\d?)\$, \$ax\+2b=([2-9]|10)x\+([1-9]\d?)\$, \$ax\+3b=([2-9]|10)x\+([1-9]\d?)\$ 중 정확히 하나만 참이다\. 가능한 \$\(a,b\)\$를 모두 구하시오\. 각 쌍에서 두 개 이상의 등식이 참이 되는 정수 \$x\$도 모두 찾고 그 이유를 설명하시오\.$/,
    ).map(Number);
    // At x=1 the positive inputs a and b are each below the largest
    // right-hand side. A nonconstant difference has integral slope of
    // magnitude at least one, so no isolated integer hit lies outside
    // the largest absolute constant difference.
    const bound = Math.max(u + p, v + q, w + r);
    const found: Row[] = [];
    for (let a = 1; a < bound; a++)
      for (let b = 1; b < bound; b++) {
        const count = (x: number) =>
          Number(a * x + b === u * x + p) +
          Number(a * x + 2 * b === v * x + q) +
          Number(a * x + 3 * b === w * x + r);
        if (count(1) !== 1) continue;
        const end = Math.max(
          Math.abs(b - p),
          Math.abs(2 * b - q),
          Math.abs(3 * b - r),
        );
        const exceptions: number[] = [];
        let ok = true;
        for (let x = -end; x <= end + 1; x++) {
          const hits = count(x);
          if (x > 0 && hits !== 1) {
            ok = false;
            break;
          }
          if (hits > 1) exceptions.push(x);
        }
        if (ok) found.push({ a, b, exceptions });
      }
    if (!found.length)
      throw Error("자연수마다 참인 등식이 하나가 되지 않습니다.");
    return report(found);
  },
});
