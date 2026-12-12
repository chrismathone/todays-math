import {
  divisors,
  fifth,
  list,
  mark,
  range,
  read,
  requireList,
  tuple,
} from "../g5Depth/common";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase } from "../types";

// Multipliers have no common divisor other than 1.
const data = [
  [24, 2, 3, 1],
  [36, 2, 5, 2],
  [72, 3, 4, 8],
  [48, 3, 5, 3],
  [80, 3, 7, 5],
  [60, 2, 3, 4],
  [84, 2, 5, 5],
  [72, 4, 5, 3],
  [90, 3, 4, 17],
  [84, 3, 5, 6],
  [96, 2, 3, 6],
  [90, 2, 3, 7],
] as const;
type RecordPair = [number[], number[]];
function describe(pairs: RecordPair[]) {
  return pairs
    .sort((a, b) => a[0][0] - b[0][0] || a[1][0] - b[1][0] || a[1][1] - b[1][1])
    .map(([first, second]) =>
      reasoningJosa(`${tuple(first)}와 ${tuple(second)}`),
    )
    .join(" / ");
}
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const add = (xs: number[]) => `$${xs.join("+")}=${sum(xs)}$`;
const split = (total: number, min: number) =>
  divisors(total)
    .filter((d) => d >= min && d * d <= total)
    .map((d) => [d, total / d]);

function make([g, r, s, delta]: (typeof data)[number]): ReasoningCase {
  const a = g * r,
    b = g * s;
  const first = split(g, 2);
  const bases = divisors(g).filter((t) => t >= 2 && t * t * t <= g);
  const through = Math.max(...range(1, g).filter((t) => t * t * t <= g));
  const groups = bases.map((d) => ({ d, rest: g / d, parts: split(g / d, d) }));
  const second = groups.flatMap((t) => t.parts.map((pair) => [t.d, ...pair]));
  const answers: RecordPair[] = [];
  const compare = first.map((pair) => {
    const goal = sum(pair) - delta;
    const found = second.filter((triple) => sum(triple) === goal);
    for (const triple of found) answers.push([pair, triple]);
    return `민지가 쓴 두 수가 ${tuple(pair)}이면 합은 ${add(pair)}이다. 준호의 합은 $${sum(pair)}-${delta}=${goal}$${found.length ? `이어야 하므로 ${found.map(tuple).join(", ")}만 가능하다.` : "이어야 하지만 앞서 구한 준호의 합 중에는 이 값이 없다."}`;
  });
  if (answers.length < 2) throw Error("나눗셈 기록의 분기 부족");
  const answer = describe(answers);
  const [ex, t] = answers[0];
  let x = a,
    y = b;
  const checks = t.map((d) => {
    const out = `$${x}\\div${d}=${x / d}$, $${y}\\div${d}=${y / d}$`;
    x /= d;
    y /= d;
    return out;
  });
  const factorProof: string[] = [];
  let common = g;
  while (common > 1) {
    const d = divisors(common)[1];
    factorProof.push(
      `$${common * r}\\div${d}=${(common * r) / d}$, $${common * s}\\div${d}=${(common * s) / d}$`,
    );
    common /= d;
  }
  return {
    parameters: { a, b, delta },
    branch:
      answers.length === 2
        ? "합의 차가 맞는 짝 두 가지"
        : "합의 차가 맞는 짝 세 가지 이상",
    content: reasoningJosa(
      `민지와 준호는 각각 $${a}$와 $${b}$의 최대공약수를 구했다. 두 사람 모두 매번 두 수를 $1$보다 큰 공약수로 나누고, 두 몫의 공약수가 $1$뿐일 때 멈추었다. 민지는 두 번, 준호는 세 번 나누었다.\n\n나눌 때 쓴 수를 모두 더했더니 민지의 합이 준호의 합보다 $${delta}$만큼 컸다. 두 사람의 기록으로 가능한 짝을 모두 구하고 그 이유를 설명하시오. 쓴 수의 순서만 다르면 같은 기록으로 센다.`,
    ),
    answer,
    steps: [
      `두 수를 모두 나누어떨어지게 하는 작은 공약수부터 차례로 나누면 ${factorProof.join("이고, 이어서 ")}이다. 남은 $${r}$의 약수는 ${list(divisors(r))}이고 $${s}$의 약수는 ${list(divisors(s))}이므로 공약수는 $1$뿐이다.`,
      `나눌 때 쓴 수를 모두 곱하면 최대공약수이다. 위에서 쓴 수의 곱은 처음 수를 마지막 몫으로 나눈 값이므로 $${a}\\div${r}=${g}$이다. 다른 수로 확인해도 $${b}\\div${s}=${g}$이다.`,
      `어떤 순서로 나누어도 끝까지 나누었다면 쓴 수들의 곱이 $${g}$이다. 거꾸로 곱이 $${g}$인 수들을 하나씩 쓰면 남은 수들의 곱이 아직 두 몫에 공통으로 들어 있다. 따라서 매번 나누어떨어지고 마지막에 $${r}$과 $${s}$만 남는다.`,
      `순서만 다르면 같은 기록이므로 작은 수부터 적는다. $${g}$의 약수는 ${list(divisors(g))}이다. $1$을 빼고 곱이 $${g}$인 두 수를 짝지으면 민지의 기록은 ${first.map(tuple).join(", ")}이다.`,
      `준호가 쓴 가장 작은 수가 $${through + 1}$ 이상이면 곱이 적어도 $${through + 1}\\times${through + 1}\\times${through + 1}=${(through + 1) ** 3}$이어서 $${g}$보다 크다. 그러므로 첫 수는 $${g}$의 약수 중 $2$ 이상 $${through}$ 이하인 수 ${list(bases)} 중 하나이다.`,
      ...groups.map(
        ({ d, rest, parts }) =>
          `첫 수가 $${d}$이면 뒤의 두 수의 곱은 $${g}\\div${d}=${rest}$이다. $${rest}$의 약수 ${list(divisors(rest))} 중에서 $${d}$ 이상인 두 수를 곱해 $${rest}$을 만드는 짝은 ${parts.length ? `${parts.map(tuple).join(", ")}이다. 이때 준호의 합은 ${parts.map((pair) => add([d, ...pair])).join(", ")}이다.` : "없다."}`,
      ),
      ...compare,
      `실제로 준호의 기록 ${tuple(t)}를 따라가면 차례로 ${checks.join("이고, 이어서 ")}이다. 민지가 ${tuple(ex)}을 쓰면 곱은 $${ex.join("\\times")}=${g}$이고, 합의 차는 $${sum(ex)}-${sum(t)}=${delta}$이다.`,
      `따라서 민지와 준호의 기록은 차례로 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 수의 최대공약수가 $${g}$이고 나눈 횟수가 달라도 쓴 수의 곱은 이 값이며 그 역도 가능함을 설명했다.`,
        `두 수를 공약수로 나누어 마지막에 $${r}$과 $${s}$가 남음을 확인했다.`,
        "두 수의 공약수를 작은 것부터 나열하고, 마지막 두 몫에 공약수가 더 있으면 아직 멈출 수 없음을 이용해도 된다.",
        "공약수라면 두 몫의 공약수가 남아 있어도 멈출 수 있다고 보았다.",
      ),
      mark(
        `민지의 $${first.length}$가지와 준호의 $${second.length}$가지 곱셈을 빠짐없이 찾았다.`,
        `$${g}$의 약수로 민지가 쓴 두 수의 짝을 모두 찾았다.`,
        "공약수를 한 번씩 선택해 두 몫을 실제로 나누고 남은 횟수에 맞게 갈라 가며 조사해도 된다.",
        "나눌 때 같은 수를 다시 쓸 수 없다고 생각해 경우를 누락했다.",
      ),
      mark(
        `합의 차가 $${delta}$인 $${answers.length}$가지 짝을 구하고 둘의 기록이 모두 가능한지 확인했다.`,
        `${tuple(ex)}와 ${tuple(t)}에서 두 합의 차를 확인했다.`,
        "준호가 쓴 세 수의 합에 차를 더한 뒤 민지의 합과 일치하는 경우를 찾아도 된다.",
        "민지와 준호 중 어느 쪽의 합이 큰지를 바꾸거나 순서만 바뀐 것을 별도로 세었다.",
      ),
    ],
  };
}
export const histories = fifth({
  id: "reasoning-g5-division-histories",
  section: "1-2-4 최대공약수 구하는 방법",
  title: "두 번 나눈 기록과 세 번 나눈 기록",
  insight:
    "공약수로 나누는 순서가 달라도 보존되는 곱을 찾고, 가장 작은 수의 범위를 제한해 두 기록의 합을 역으로 대응시킨다.",
  cases: data.map(make),
  solve(content, figure) {
    const [a, b, delta] = read(
      content,
      /^민지와 준호는 각각 \$([1-9]\d{1,2})\$[과와] \$([1-9]\d{1,2})\$의 최대공약수를 구했다\. 두 사람 모두 매번 두 수를 \$1\$보다 큰 공약수로 나누고, 두 몫의 공약수가 \$1\$뿐일 때 멈추었다\. 민지는 두 번, 준호는 세 번 나누었다\.\n\n나눌 때 쓴 수를 모두 더했더니 민지의 합이 준호의 합보다 \$([1-9]\d?)\$만큼 컸다\. 두 사람의 기록으로 가능한 짝을 모두 구하고 그 이유를 설명하시오\. 쓴 수의 순서만 다르면 같은 기록으로 센다\.$/,
      figure,
    ).map(Number);
    // Replay actual divisions, with no knowledge of the common product.
    function replay(x: number, y: number, chosen: number[]): number[][] {
      const choices = range(2, Math.min(x, y)).filter(
        (k) => x % k === 0 && y % k === 0,
      );
      if (!choices.length) return [chosen];
      if (chosen.length === 3) return [];
      return choices
        .filter((k) => k >= (chosen.at(-1) ?? 2))
        .flatMap((k) => replay(x / k, y / k, [...chosen, k]));
    }
    const paths = replay(a, b, []);
    const valid: RecordPair[] = [];
    for (const i of paths.filter((p) => p.length === 2))
      for (const j of paths.filter((p) => p.length === 3))
        if (i[0] + i[1] - j[0] - j[1] - j[2] === delta) valid.push([i, j]);
    return describe(requireList(valid));
  },
});
