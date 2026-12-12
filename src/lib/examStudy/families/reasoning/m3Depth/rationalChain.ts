import { eulReul, iGa } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { fraction } from "../middle/shared";
import { read, root, times } from "./shared";

// Each signed entry specifies the operator on the left, then the
// (positive) multiple of r on the right. No rational positions are stored.
const givens = [
  [2, [3, 5, -5, 4, 4], 5],
  [3, [-4, 7, 7, 5, 5], 12],
  [5, [5, 7, -2, 5, 7], 8],
  [6, [-4, 2, 6, 6, 2], 6],
  [7, [-6, -2, 3, 5, 5], 14],
  [10, [3, 2, 5, -3, 2], 10],
  [11, [4, 6, 7, 7, -2], 12],
  [13, [4, 6, 6, -4, 2], 16],
  [3, [-4, 3, -3, 4, 7], 8],
  [2, [7, 7, -2, 5, -5], 6],
  [5, [3, 5, 2, 2, -5], 10],
  [7, [5, -5, 2, 7, -7], 4],
  [6, [3, -5, 4, 6, -2], 12],
  [11, [4, 6, 2, 6, -4], 14],
  [10, [-3, 2, -5, 3, 6], 3],
  [13, [4, -3, 6, -6, -3], 5],
] as const;

function plus(n: number, variable: string) {
  return n === 0 ? "" : `${n > 0 ? "+" : ""}${times(n, variable)}`;
}

function make([
  radicand,
  links,
  total,
]: (typeof givens)[number]): ReasoningCase {
  const names = "abcdef";
  const list = (values: string[]) => values.map((s) => `$${s}$`).join(", ");
  const ops = links.map((k) => (k > 0 ? "+" : "-")),
    coefficients = links.map(Math.abs);
  const equations = links.map(
    (_, i) => `$${names[i]}${ops[i]}${names[i + 1]}=${coefficients[i]}r$`,
  );
  // x_i = signs[i] * (a - offsets[i] r).
  const signs = [1],
    offsets = [0];
  const form = (i: number) =>
    `${signs[i] < 0 ? "-" : ""}a${plus(-signs[i] * offsets[i], "r")}`;
  const substitutions = links.map((link, i) => {
    const next = i + 1;
    signs.push(-Math.sign(link) * signs[i]);
    offsets.push(offsets[i] + signs[i] * Math.abs(link));
    const other = `${Math.abs(link)}r`;
    const rhs = (prev: string) =>
      link > 0 ? `${other}-${prev}` : `${prev}-${other}`;
    const expanded = i ? `=${rhs(`(${form(i)})`)}` : "";
    return `$${names[next]}=${rhs(names[i])}${expanded}${form(next) === rhs(names[i]) ? "" : `=${form(next)}`}$`;
  });
  const groups = [...new Set(offsets)]
    .sort((x, y) => x - y)
    .map((r) => {
      const ids = offsets.flatMap((n, i) => (n === r ? [i] : []));
      const weight = ids.reduce((s, i) => s + signs[i], 0);
      return { r, ids, weight };
    });
  const count = Math.max(
    ...groups.filter((g) => g.weight).map((g) => g.ids.length),
  );
  const wins = groups.filter((g) => g.weight && g.ids.length === count);
  const answers = wins.map(
    ({ r, weight }) => `$a=${total / weight}${plus(r, root(radicand))}$`,
  );
  const answer = `최대 $${count}$개, ${answers.join(" 또는 ")}`;
  const analysis = groups
    .filter((g) => g.ids.length >= 2 || count === 1)
    .map(({ r, ids, weight }) => {
      if (ids.length === 1) {
        const i = ids[0],
          name = names[i];
        if (!i)
          return `$a$만 유리수인 경우에는 합이 $${total}$이므로 $a=${total}$이다.`;
        return `$${name}$만 유리수인 경우에는 $${name}=${total}$이다. $${form(i)}=${total}$에서 $a=${total / weight}${plus(r, "r")}$이다.`;
      }
      const values = ids
        .map((i) => `${names[i]}=${times(signs[i], "t")}`)
        .join(",\\ ");
      const sum = ids
        .map((i, j) => (j ? plus(signs[i], "t") : times(signs[i], "t")))
        .join("");
      const start = `$t=a${plus(-r, "r")}$${r ? "이" : "가"} 유리수이면 $${values}$이다.`;
      if (!weight)
        return `${start} 합이 $${sum}=0$이므로 $${total}$${iGa(total)} 될 수 없다.`;
      const q = total / weight;
      const lhs = times(weight, "t");
      return `${start} 합이 $${sum}${sum === lhs ? "" : `=${lhs}`}=${total}$이어야 하므로 $t=${q}$, 곧 $a=${q}${plus(r, "r")}$이다.`;
    });
  const verify = wins.map(({ r, ids, weight }, j) => {
    const q = total / weight;
    const vector = signs.map(
      (s, i) => `${s * q}${plus(s * (r - offsets[i]), "r")}`,
    );
    const sum = ids.map((k, i) => (i ? `+(${vector[k]})` : vector[k])).join("");
    const check =
      ids.length === 1
        ? `유리수는 $${names[ids[0]]}=${total}$ 하나뿐이다.`
        : `유리수인 문자만 더하면 $${sum}=${total}$이다.`;
    return `${answers[j]}일 때 앞의 식에 대입하면 $a,b,c,d,e,f$의 값은 차례로 ${list(vector)}이다. 이 값들을 처음 다섯 등식의 왼쪽에 넣어 더하거나 빼면 $r$이 없는 항은 서로 지워지고 $r$이 붙은 항만 남는다. 그 값은 차례로 $${coefficients.map((k) => `${k}r`).join(",")}$이므로 다섯 등식이 모두 성립한다. ${check}`;
  });
  const blocked = groups.find((g) => !g.weight);
  const letters = (indices: readonly number[]) =>
    indices.map((i) => names[i]).join(",");
  const firstGroup = groups.find((g) => g.ids.length > 1)!;
  const firstOffset = offsets[1];
  return {
    parameters: { radicand, ops, coefficients, total },
    branch:
      count === 3
        ? "triple"
        : count === 1
          ? "singles"
          : wins.length === 1
            ? "one-pair"
            : "several-pairs",
    content: `$r=${root(radicand)}$일 때 여섯 실수 $a,b,c,d,e,f$가 ${equations.join(", ")}을 만족한다. 이 중 유리수인 것의 합은 $${total}$이다. 같은 값도 문자마다 따로 셀 때 유리수는 최대 몇 개인지 구하고, 그때 가능한 $a$의 값을 모두 구하시오.`,
    answer,
    steps: [
      `$${radicand}$${iGa(radicand)} 제곱수가 아니므로 $r$은 무리수이다. 실제로 기약분수의 제곱이 자연수이면 분모에 남는 소인수가 없어야 하므로 처음부터 분모가 $1$이어야 한다. 그런데 제곱해서 $${radicand}$${iGa(radicand)} 되는 정수는 없다.`,
      `$a$를 정하면 나머지는 앞의 등식부터 차례로 정해진다. 동시에 유리수가 되는 문자를 찾기 위해 모두 $a$와 $r$로 나타낸다. 먼저 ${substitutions[0]}이다.`,
      `이 값을 다음 등식에 대입하면 ${substitutions[1]}이다. 이어서 ${substitutions[2]}이다.`,
      `남은 두 등식에서도 같은 방법으로 ${substitutions[3]}, ${substitutions[4]} 두 식을 얻는다.`,
      `부호를 바꾸어도 유리수인지 여부는 같다. 각 식의 $a$의 계수를 양수로 맞추면 차례로 ${list(offsets.map((n) => `a${plus(-n, "r")}`))}이다. 같은 식이 된 문자들은 함께 유리수가 되거나 함께 무리수가 된다.`,
      `서로 다른 두 식이 모두 유리수이면 그 차도 유리수이다. 그런데 이 차는 $r$에 $0$이 아닌 정수를 곱한 수라서 그 정수로 나누면 $r$도 유리수가 된다. 이는 불가능하므로 한 번에 한 묶음만 유리수가 될 수 있다. 합이 $${total}$이므로 적어도 한 묶음은 필요하다. 합을 구할 때에는 부호를 바꾸기 전의 값을 쓴다.`,
      ...analysis,
      ...(count > 1 && groups.some((g) => g.ids.length === 1)
        ? [
            `혼자 남는 문자는 한 개만 유리수가 되므로 앞에서 찾은 $${count}$개보다 적다.`,
          ]
        : []),
      ...verify,
      `모든 묶음을 비교했고 실제로 가능한 값도 확인했다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `다섯 등식으로 여섯 수를 $a,r$로 나타내고 $${letters(firstGroup.ids)}$의 유리수 여부가 항상 같음을 보였다.`,
        partial: `${substitutions[0]}, ${substitutions[1]}까지 구했다.`,
        alternative: `$b$를 먼저 정한 뒤 ${equations[0]}에서 $a$를 거꾸로 구하고 나머지 등식은 순서대로 풀었다.`,
        error: `${equations[0]}에서 부호를 잘못 바꾸어 $b=${times(-signs[1], "a")}${plus(signs[1] * firstOffset, "r")}$로 썼다.`,
      },
      {
        full: `$${root(radicand)}$의 서로 다른 정수배의 차가 무리수임을 써서 유리수인 문자들이 한 묶음으로 한정됨을 보였다.`,
        partial: `$a,b$가 모두 유리수라면 $${firstOffset}r$이 유리수가 된다는 모순을 찾았다.`,
        alternative: `여섯 문자 중 하나씩 유리수라 가정하고 등식을 따라 양쪽으로 풀어 다른 문자에 $${root(radicand)}$의 배수가 남는지 검사했다.`,
        error: `이웃한 두 문자만 동시에 유리수가 될 수 없다고 보고 나머지는 자유롭게 고를 수 있다고 했다.`,
      },
      {
        full: `유리수의 합 $${total}$${eulReul(total)} 적용하여 최대 $${count}$개가 되는 $a$의 값 $${wins.length}$개를 모두 확인했다.`,
        partial: `${answers[0]}일 때 $${letters(wins[0].ids)}$의 합이 $${total}$임을 확인했다.`,
        alternative: `유리수의 합이 $${total}$${iGa(total)} 되도록 각 묶음의 한 문자부터 값을 정해 나머지를 복원하고 유리수의 개수를 비교했다.`,
        error: blocked
          ? `$${letters(blocked.ids)}$가 함께 유리수가 되더라도 합이 $0$이라는 점을 놓쳤다.`
          : `서로 다른 문자라도 값이 같으면 한 번만 세어 $${letters(wins[0].ids)}$ 중 일부를 빠뜨렸다.`,
      },
    ],
  };
}

export const rationalChain: ReasoningFamily = {
  id: "reasoning-m3-rational-chain",
  grade: "중3",
  section: "무리수와 실수",
  title: "이웃한 합과 차로 동시에 가능한 유리수 찾기",
  difficulty: "심화상",
  insight:
    "한 문자가 유리수일 때 따라오는 문자들을 묶고 부호 때문에 그 합이 사라지는 경우를 제외해야 유리수의 최대 개수와 첫 수가 결정된다.",
  cases: givens.map(make),
  solve(content, figure) {
    const fields = read(
      content,
      figure,
      /^\$r=\\sqrt\{([1-9]\d?)\}\$일 때 여섯 실수 \$a,b,c,d,e,f\$가 \$a([+-])b=([2-9])r\$, \$b([+-])c=([2-9])r\$, \$c([+-])d=([2-9])r\$, \$d([+-])e=([2-9])r\$, \$e([+-])f=([2-9])r\$을 만족한다\. 이 중 유리수인 것의 합은 \$([1-9]\d?)\$이다\. 같은 값도 문자마다 따로 셀 때 유리수는 최대 몇 개인지 구하고, 그때 가능한 \$a\$의 값을 모두 구하시오\.$/,
    );
    const radicand = Number(fields[0]),
      total = Number(fields[11]);
    if (Number.isInteger(Math.sqrt(radicand)))
      throw new Error("근호의 값이 유리수입니다.");
    // Start independently at every possible rational position. A pair
    // [x,y] represents x times that chosen rational plus y times r.
    const answers = new Map<number, string>();
    let maximum = 0;
    for (let pivot = 0; pivot < 6; pivot++) {
      const line: [number, number][] = [];
      line[pivot] = [1, 0];
      for (let i = pivot - 1; i >= 0; i--) {
        const [x, y] = line[i + 1],
          sign = fields[1 + 2 * i] === "+" ? 1 : -1;
        line[i] = [-sign * x, Number(fields[2 + 2 * i]) - sign * y];
      }
      for (let i = pivot; i < 5; i++) {
        const [x, y] = line[i],
          sign = fields[1 + 2 * i] === "+" ? 1 : -1;
        line[i + 1] = [-sign * x, sign * (Number(fields[2 + 2 * i]) - y)];
      }
      const rational = line.filter(([, y]) => !y);
      const sum = rational.reduce((s, [x]) => s + x, 0);
      if (!sum || rational.length < maximum) continue;
      if (rational.length > maximum) {
        answers.clear();
        maximum = rational.length;
      }
      const [x, y] = line[0];
      const rationalPart = fraction(total * x * Math.sign(sum), Math.abs(sum));
      answers.set(y, `$a=${rationalPart}${plus(y, root(radicand))}$`);
    }
    if (!answers.size) throw new Error("주어진 합을 만들 수 없습니다.");
    return `최대 $${maximum}$개, ${[...answers]
      .sort(([a], [b]) => a - b)
      .map(([, s]) => s)
      .join(" 또는 ")}`;
  },
};
