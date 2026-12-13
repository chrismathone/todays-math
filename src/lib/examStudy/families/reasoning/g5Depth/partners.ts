import type { ReasoningCase } from "../types";
import {
  fifth,
  divisors,
  range,
  list,
  pairs,
  tuple,
  read,
  requireList,
  mark,
} from "./common";
import { lcm } from "../upper/shared";

const facts = [
  [12, 2, 0],
  [24, 4, 0],
  [30, 5, 0],
  [36, 6, 0],
  [40, 3, 0],
  [48, 8, 0],
  [72, 12, 0],
  [30, 9, 0],
  [12, 7, 1],
  [24, 14, 1],
  [30, 11, 1],
  [30, 16, 1],
  [36, 13, 1],
  [36, 21, 1],
  [48, 28, 1],
  [56, 15, 1],
];
function make([target, value, addition]: number[]): ReasoningCase {
  const ds = divisors(target);
  const relation = addition ? "합" : "차";
  const options = ds.flatMap((a) =>
    ds
      .filter((b) => a < b && (addition ? a + b : b - a) === value)
      .map((b) => [a, b]),
  );
  const good = options.filter(([a, b]) => lcm(a, b) === target);
  const bad = options.filter(([a, b]) => lcm(a, b) !== target);
  const [x, y] = bad[0];
  const proof = options.map(([a, b]) => {
    const first = lcm(a, b);
    const multiples = range(1, first / b).map((i) => i * b);
    return `${tuple([a, b])}에서 $${b}$의 배수를 차례로 쓰면 ${list(multiples)}이다. 이 중 $${a}$의 배수가 처음 나오는 수는 $${first}$이다. ${first === target ? "따라서 조건에 맞는다." : `$${first}$이 $${target}$보다 작은 공배수이므로 이 짝은 제외한다.`}`;
  });
  const answer = pairs(good);
  return {
    parameters: { target, value, addition: !!addition },
    branch: addition ? "sum" : "difference",
    content:
      `서로 다른 두 자연수의 최소공배수는 $${target}$이고 두 수의 ${relation}는 $${value}$이다. 한 학생이 “두 수가 모두 $${target}$의 약수이므로 ${tuple([x, y])}도 정답이다.”라고 하였다. 이 학생의 풀이에서 잘못된 점을 밝히고 조건에 맞는 두 수를 작은 수부터 짝지어 모두 쓰시오.`.replace(
        "합는",
        "합은",
      ),
    answer,
    steps: [
      `$${target}$이 두 수의 공배수이므로 두 수 모두 $${target}$의 약수라는 말은 옳다. 다만 더 작은 공배수가 전혀 없을 때에만 $${target}$이 최소공배수가 된다.`,
      `$${target}$을 두 자연수의 곱으로 나타내면 ${ds
        .filter((a) => a * a <= target)
        .map((a) => `$${a}\\times ${target / a}$`)
        .join(", ")}이다. 따라서 약수는 ${list(ds)}이다.`,
      addition
        ? `두 수의 합이 $${value}$이므로 작은 수를 두 번 더한 값이 $${value}$보다 작아야 한다. 작은 수로 ${list(ds.filter((a) => 2 * a < value))}을 차례로 택하여 $${value}$에서 빼면 ${list(ds.filter((a) => 2 * a < value).map((a) => value - a))}이다.`
        : `두 수의 차가 $${value}$이므로 작은 수에 $${value}$을 더하면 큰 수가 된다. 약수를 작은 것부터 하나씩 골라 $${value}$을 더한 수는 차례로 ${list(ds.map((d) => d + value))}이다.`,
      `구한 수가 약수 목록에도 있는 경우만 남기면 ${pairs(options)}이다. 이 짝들에 대해 공배수가 처음 나오는 곳을 각각 확인한다.`,
      ...proof,
      `학생이 고른 두 수에는 $${lcm(x, y)}$이라는 더 작은 공배수가 있다. 따라서 두 수가 약수라는 것만으로는 부족하며, 모든 조건을 만족하는 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${target}$의 약수 ${list(ds)}에서 두 수를 찾아야 하는 이유를 설명한다.`,
        "최소공배수가 두 수의 배수임을 쓴다.",
        "나누어떨어지는 수를 작은 것부터 찾고 짝이 되는 몫도 기록한다.",
        "두 수 중 하나만 약수이면 된다고 한다.",
      ),
      mark(
        `두 수의 ${relation} 조건으로 ${pairs(options)}을 모두 구한다.`,
        "조건에 맞는 약수의 짝을 일부 구한다.",
        "약수의 모든 두 수를 표에 놓고 해당하는 칸을 표시한다.",
        "같은 두 수를 고르거나 조건을 만족하는 짝을 빼먹는다.",
      ),
      mark(
        `학생의 짝에는 더 작은 공배수 $${lcm(x, y)}$이 있음을 보이고 가능한 짝에서 최소성을 확인한다.`,
        "학생의 오류를 지적했지만 실제 최소공배수 확인을 빠뜨린다.",
        "두 수를 공약수로 나누어 최소공배수를 구한다.",
        "공배수와 최소공배수를 구별하지 않는다.",
      ),
    ],
  };
}
export const partnerFamily = fifth({
  id: "reasoning-g5-pair-refutation",
  section: "1-2-5 공배수와 최소공배수",
  title: "두 수가 모두 약수라는 주장의 빈틈",
  difficulty: "심화중",
  insight:
    "약수라는 필요조건으로 후보를 만들고 반례와 최소성 확인을 통해 틀린 추론을 바로잡는다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [n, word, v, again, x, y] = read(
      content,
      /^서로 다른 두 자연수의 최소공배수는 \$([1-9]\d?)\$이고 두 수의 (합은|차는) \$([1-9]\d?)\$이다\. 한 학생이 “두 수가 모두 \$([1-9]\d?)\$의 약수이므로 \$\(([1-9]\d?), ([1-9]\d?)\)\$도 정답이다\.”라고 하였다\. 이 학생의 풀이에서 잘못된 점을 밝히고 조건에 맞는 두 수를 작은 수부터 짝지어 모두 쓰시오\.$/,
      figure,
    );
    const t = Number(n),
      a = Number(x),
      b = Number(y);
    const matches = (i: number, j: number) =>
      (word === "차는" ? j - i : j + i) === Number(v);
    if (n !== again || t % a || t % b || a >= b || !matches(a, b))
      throw Error("학생이 비교한 두 수의 조건이 바뀌었습니다.");
    const results: number[][] = [];
    for (let i = 1; i < t; i++)
      for (let j = i + 1; j <= t; j++) {
        if (!matches(i, j)) continue;
        let k = 1;
        while (k <= t && (k % i || k % j)) k++;
        if (k === t) results.push([i, j]);
        if (i === a && j === b && k >= t) throw Error("반례가 아닙니다.");
      }
    return pairs(requireList(results));
  },
});
