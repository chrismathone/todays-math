import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

type Triple = readonly [number, number, number];
const tex = String.raw;
const list = (values: readonly number[]) =>
  values.map((v) => `$${v}$`).join(", ");
const tuple = ([a, b, c]: Triple) => `$(${a},${b},${c})$`;
const finish = (hits: readonly Triple[]) =>
  hits.length
    ? `가능한 $(a,b,c)$는 ${hits.map(tuple).join(", ")}이다.`
    : "조건을 모두 만족하는 세 수는 없다.";

function make(sum: number, linear: number, cap: number) {
  const limit = Math.floor((sum - 3) / 3);
  const differences = range(1, limit).map((a) => {
    const rest = sum - a;
    const product = linear - a * rest;
    return rest ** 2 - 4 * product;
  });
  const options = differences.flatMap((square, i) => {
    const a = i + 1;
    const gap = Math.sqrt(square);
    const b = (sum - a - gap) / 2;
    return gap > 0 && Number.isInteger(b) && a < b
      ? [[a, b, sum - a - b] as const]
      : [];
  });
  const constants = options.map(([a, b, c]) => a * b * c);
  const hits = options.filter((_, i) => constants[i] <= cap);
  requireCondition(options.length >= 2 && hits.length > 0);
  const answer = finish(hits);
  return {
    parameters: { sum, linear, cap },
    branch: hits.length === 1 ? "상수항으로 한 후보 제외" : "두 후보 모두 허용",
    content: tex`자연수 $a<b<c$에 대하여 $(x+a)(x+b)(x+c)$를 전개하니 $x^2$의 계수가 $${sum}$, $x$의 계수가 $${linear}$이고 상수항은 $${cap}$ 이하이다. 가능한 $(a,b,c)$를 모두 구하고 빠진 경우가 없는 이유를 설명하시오.`,
    ...response(
      answer,
      "세 괄호에서 일차항을 두 번 고르면 이차항이 되고, 한 번 고르면 일차항이 된다.",
      mark(
        tex`먼저 $(x+a)(x+b)=x^2+(a+b)x+ab$이다. 여기에 $x+c$를 곱하면 $x^2$의 계수는 $a+b+c$, $x$의 계수는 $ab+(a+b)c$, 상수항은 $abc$이다. 따라서 $a+b+c=${sum}$이고 $ab+bc+ca=${linear}$이다.`,
        "세 계수 중 두 개를 곱해지는 항으로부터 정확히 구했다.",
        "세 괄호에서 상수나 일차항을 하나씩 선택하여 차수별로 묶어도 된다.",
        "일차항이 되려면 세 괄호 중 둘에서 일차항을 골라야 한다고 보았다.",
      ),
      "작은 수가 정해지면 나머지 두 수의 합과 곱을 함께 알 수 있다.",
      mark(
        tex`$b\ge a+1$, $c\ge a+2$이므로 $3a+3\le ${sum}$이다. 따라서 $1\le a\le ${limit}$이다. $a$가 정해지면 $b+c=${sum}-a$, $bc=${linear}-a(${sum}-a)$이다. $(c-b)^2=(b+c)^2-4bc$에 대입하면 $a$가 작은 순서대로 차의 제곱은 ${list(differences)}이다. 이 값이 양의 제곱수이면 양의 제곱근이 $c-b$이다. 합과 차의 절반으로 복원한 $b,c$가 자연수이고 $a<b<c$인 경우만 남기면 ${options.map(tuple).join(", ")}이다. 복원된 합과 차는 $4bc=(b+c)^2-(c-b)^2$도 만족하므로 일차항의 계수까지 맞는다.`,
        "$a$의 범위를 정하고, 각 $a$에서 $b+c$ 또는 $bc$를 식으로 나타냈다.",
        "각 $a$에서 $a<b<c$와 합을 만족하는 모든 $b,c$의 곱을 직접 비교해도 된다.",
        "순서가 있는 세 자연수의 최솟값에 대한 범위를 구하지 않고 일부 값만 대입했다.",
      ),
      mark(
        tex`남은 후보를 앞의 순서대로 대입하면 상수항 $abc$의 값은 ${list(constants)}이다. 이 중 $${cap}$ 이하인 값에 대응하는 후보만 가능하다. ${answer}`,
        "남은 후보 중 하나의 상수항을 정확히 구했다.",
        "복원한 곱을 직접 전개하고 세 조건을 각각 검사해도 된다.",
        "이차항과 일차항의 계수만 확인하고 상수항의 조건을 빠뜨렸다.",
      ),
    ),
  };
}

export const tripleProduct = written({
  id: "reasoning-m3-high-product-triple-coefficients",
  grade: "중3",
  section: "다항식의 곱셈",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m3-01-01-c3", "m1-03-06-c5"],
  title: "세 일차식의 곱에서 두 계수로 세 수를 복원하기",
  insight:
    "이차항과 일차항으로 작은 수의 범위 및 나머지 두 수의 합과 곱을 복원한다. 합과 차로 존재 여부를 확인한 뒤 상수항 조건으로 모든 후보를 걸러 낸다.",
  cases: [
    [12, 41, 30, 42],
    [15, 62, 50, 74],
    [18, 89, 80, 132],
    [21, 119, 100, 200],
  ].flatMap(([sum, linear, low, high]) => [
    make(sum, linear, low),
    make(sum, linear, high),
  ]),
  inspect(content) {
    const [sum, linear, cap] = read(
      content,
      /^자연수 \$a<b<c\$에 대하여 \$\(x\+a\)\(x\+b\)\(x\+c\)\$(?:를|을) 전개하니 \$x\^2\$의 계수가 \$(\d+)\$, \$x\$의 계수가 \$(\d+)\$(?:이고|고) 상수항은 \$(\d+)\$ 이하이다\. 가능한 \$\(a,b,c\)\$(?:를|을) 모두 구하고 빠진 경우가 없는 이유를 설명하시오\.$/,
    ).map(Number);
    requireCondition(sum >= 6 && sum <= 40);
    const options: Triple[] = [];
    for (const a of range(1, sum)) {
      for (const b of range(a + 1, sum - a)) {
        const c = sum - a - b;
        if (c > b && a * b + a * c + b * c === linear) options.push([a, b, c]);
      }
    }
    const hits = options.filter(([a, b, c]) => a * b * c <= cap);
    return proof(
      finish(hits),
      [`$a+b+c=${sum}$`, `$ab+bc+ca=${linear}$`],
      [tex`$1\le a\le ${Math.floor((sum - 3) / 3)}$`, ...options.map(tuple)],
      [`$${cap}$ 이하`, ...hits.map(tuple)],
    );
  },
});
