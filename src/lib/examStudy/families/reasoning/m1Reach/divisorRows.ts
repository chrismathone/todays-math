import { divisors } from "../m1Depth/shared";
import { list, mark, medium, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { factorText, factors, powerProduct } from "./arithmetic";

// Ceiling (a multiple, not a numerical upper bound alone), divisibility
// requirement, count. The two available powers admit different factor pairs.
const givens = [
  [60, 3, 4],
  [120, 5, 4],
  [360, 9, 6],
  [600, 6, 6],
  [672, 7, 6],
  [864, 3, 6],
  [720, 9, 8],
  [1080, 5, 8],
  [768, 2, 8],
  [2304, 3, 9],
  [432, 2, 12],
  [1440, 5, 12],
  [2592, 3, 12],
  [1152, 4, 15],
] as const;

function make([whole, unit, count]: (typeof givens)[number]): ReasoningCase {
  const limit = whole / unit;
  const [[p, a], [q, b]] = factors(limit);
  const pairs = divisors(count).map((i) => [i, count / i]);
  const exponents = pairs.map(([i, j]) => [i - 1, j - 1]);
  const within = ([x, y]: number[]) => x <= a && y <= b;
  const allowed = exponents.filter(within);
  const denied = exponents.filter((pair) => !within(pair));
  const rows = allowed
    .map(([x, y]) => {
      const k = p ** x * q ** y;
      return {
        k,
        n: k * unit,
        text: powerProduct([
          [p, x],
          [q, y],
        ]),
      };
    })
    .sort((l, r) => l.n - r.n);
  const answer = list(rows.map((r) => r.n));
  const reject = denied.map(
    ([x, y]) =>
      `$(${x},${y})$에서는 ${[x > a ? `$${p}$의 개수가 $${x}>${a}$` : "", y > b ? `$${q}$의 개수가 $${y}>${b}$` : ""].filter(Boolean).join(", ")}이다.`,
  );
  const checks = rows.map(({ k, n }) => {
    const ds = divisors(k);
    return `$${whole}=${n}\\times${whole / n}$이고 $${k}$의 약수 ${list(ds)}에 각각 $${unit}$을 곱하면 ${list(ds.map((d) => unit * d))}이다. 따라서 $${n}$의 약수 중 $${unit}$의 배수는 정확히 $${count}$개이다.`;
  });
  const first = rows[0];
  return {
    parameters: { whole, unit, count },
    branch:
      allowed.length === 1
        ? "허용하는 묶음이 한 가지"
        : allowed.some(([x, y]) => !x || !y)
          ? "한 소인수만 쓰는 몫도 가능"
          : "두 소인수를 모두 쓴 여러 몫",
    content: `자연수 $n$은 $${whole}$의 약수이다. $n$의 약수 가운데 $${unit}$의 배수가 정확히 $${count}$개이다. 가능한 $n$을 모두 구하고 다른 값이 나올 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `$n$의 약수 중에 $${unit}$의 배수가 하나라도 있으면 그 약수의 배수인 $n$도 $${unit}$의 배수이다. $n$을 $${unit}$로 나눈 몫을 $k$라 하면 $n=${unit}\\times k$이다.`,
      `$n$을 나누는 $${unit}$의 배수를 $${unit}$로 나누면 $k$의 약수가 남는다. 실제로 두 자연수 $d$, $e$에 대하여 $n=(${unit}\\times d)\\times e$이면 $k=d\\times e$이고, 거꾸로 $k=d\\times e$이면 $${unit}\\times d$가 $n$의 약수이다. 서로 다른 $d$는 서로 다른 배수를 주므로 $k$의 약수는 $${count}$개이다.`,
      `$${whole}$은 $n$의 배수이므로 두 수를 모두 $${unit}$로 나누어도 배수 관계는 같다. 따라서 $k$는 $${whole}\\div${unit}=${limit}=${factorText(limit)}$의 약수이다. $k$에는 $${p}$를 $${a}$개까지, $${q}$를 $${b}$개까지 쓸 수 있다.`,
      `$k$의 약수를 만들 때 각 소인수는 하나도 쓰지 않는 경우부터 전부 쓰는 경우까지 고를 수 있다. 두 가짓수를 곱하면 $${count}$이므로 $${p}$와 $${q}$의 순서로 가짓수의 짝을 쓰면 ${tuples(pairs)}이다. 첫 수가 $${count}$의 약수이고 둘째 수는 그 몫이므로 이 밖의 짝은 없다.`,
      `각 가짓수에서 $1$씩 빼면 $k$에 들어 있는 두 소인수의 개수는 차례로 ${tuples(exponents)}이다. ${reject.join(" ")} 따라서 허용되는 짝은 ${tuples(allowed)}이다.`,
      ...rows.map(
        ({ k, n, text }) =>
          `$k=${text}=${k}$이면 $n=${unit}\\times${k}=${n}$이다.`,
      ),
      ...checks,
      `모든 짝을 살피고 두 조건을 확인했으므로 가능한 값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${unit}$의 배수인 약수만 $${unit}$로 나누면 몫 $k$의 약수 $${count}$개가 빠짐없이 나오는 이유를 밝혔다.`,
        `$n$이 $${unit}$의 배수이므로 $n=${unit}\\times k$라고 썼다.`,
        `$n$의 약수 중 $${unit}$의 배수를 한쪽 인수로 놓으면 다른 인수로 $k$의 약수가 한 번씩 나타남을 이용했다.`,
        `$${unit}$의 배수라는 조건을 빠뜨려 $n$ 자체의 약수가 $${count}$개라고 했다.`,
      ),
      mark(
        `$${limit}$의 소인수별 한도와 $${count}$의 곱셈 짝을 함께 적용해 가능한 몫 ${list(rows.map((r) => r.k))}을 구했다.`,
        `$${whole}\\div${unit}=${limit}$의 약수 중에서 몫을 찾아야 함을 밝혔다.`,
        `$${limit}$의 약수를 모두 구해 다시 각 수의 약수 개수를 세고 $${count}$개인 것만 남겼다.`,
        `하나도 쓰지 않는 경우를 빼지 않아 $(${allowed[0].join(",")})$ 대신 두 개수를 각각 하나씩 크게 잡았다.`,
      ),
      mark(
        `가능한 몫에 $${unit}$을 곱하고 $${whole}$의 약수인지와 주어진 배수의 개수를 모두 확인했다.`,
        `몫 $${first.k}$에서 $n=${first.n}$을 구했으나 전체 후보를 검산하지 못했다.`,
        `$${whole}$의 약수마다 약수 목록에서 $${unit}$의 배수만 표시해 표시가 $${count}$개인 줄을 골랐다.`,
        `$${unit}$을 다시 곱하지 않아 가장 작은 답을 $${first.n}$ 대신 $${first.k}$라고 했다.`,
      ),
    ],
  };
}

export const divisorRows = medium({
  id: "reasoning-m1-reach-divisor-rows",
  section: "소인수분해",
  title: "약수 목록에 들어 있는 배수",
  insight:
    "특정 수의 배수인 약수만 따로 세는 문제를 몫의 전체 약수 개수로 바꾼 뒤 주어진 수의 소인수별 한도로 가능한 몫을 가려야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [whole, unit, count] = read(
      content,
      figure,
      /^자연수 \$n\$은 \$([1-9]\d{0,3})\$의 약수이다\. \$n\$의 약수 가운데 \$([1-9]\d?)\$의 배수가 정확히 \$([1-9]\d?)\$개이다\. 가능한 \$n\$을 모두 구하고 다른 값이 나올 수 없는 이유를 설명하시오\.$/,
    ).map(Number);
    // Read the two nested divisor lists literally, without reducing n or factoring it.
    const answers: number[] = [];
    for (let n = 1; n <= whole; n++) {
      if (whole % n !== 0) continue;
      let marked = 0;
      for (let d = 1; d <= n; d++) if (n % d === 0 && d % unit === 0) marked++;
      if (marked === count) answers.push(n);
    }
    if (!answers.length) throw Error("해당하는 약수가 없습니다.");
    return list(answers);
  },
});
