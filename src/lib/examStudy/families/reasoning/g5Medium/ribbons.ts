import { fifth, mark, list, divisors, read } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
const data = [
  [36, 60],
  [54, 81],
  [48, 80],
  [40, 100],
  [72, 120],
  [42, 63],
  [90, 150],
  [48, 64],
  [105, 140],
  [48, 132],
  [120, 180],
  [45, 75],
  [110, 165],
  [54, 72],
  [168, 252],
  [56, 84],
];
function make([a, b]: number[], i: number): ReasoningCase {
  const ds = divisors(a).filter((x) => b % x === 0);
  const short = i % 2 === 1;
  const edge = ds[ds.length - 2];
  const cuts = (x: number) => (a + b) / x - 2;
  const limit = cuts(edge);
  const possible = ds.filter((x) =>
    short ? cuts(x) >= limit : cuts(x) <= limit,
  );
  const answer = list(possible) + " cm";
  const policy = short
    ? `적어도 $${limit}$번은 잘라야`
    : `많아야 $${limit}$번만 잘라야`;
  if (possible.length < 2 || possible.length === ds.length)
    throw Error("고르기 조건");
  const d = ds.at(-1)!;
  return {
    parameters: { a, b, limit, short },
    branch: short ? "자르는 횟수의 최솟값" : "자르는 횟수의 최댓값",
    content: `길이가 각각 $${a}$ cm, $${b}$ cm인 두 리본을 남김없이 잘라 길이가 모두 같은 조각을 만든다. 조각 한 개의 길이는 cm 단위로 자연수이다. 한 번에 리본 한 가닥만 자르며, 접거나 겹치지 않는다.\n\n두 리본을 자른 횟수를 합하여 ${policy} 한다. 한 조각의 길이가 될 수 있는 값을 모두 구하고 빠진 값이 없는 까닭을 설명하세요.`,
    answer,
    steps: [
      `리본을 남기지 않으므로 한 조각의 길이로 $${a}$와 $${b}$를 각각 나누면 나머지가 없어야 한다. 따라서 두 수의 공약수만 살펴보면 된다.`,
      `$${a}$의 약수는 ${list(divisors(a))}이다. 이 중 $${b}$도 나누어떨어지게 하는 수는 ${list(ds)}이다. 가장 큰 공약수는 $${d}$이고, 이 목록은 $${d}$의 약수와도 일치한다.`,
      `한 번 자를 때마다 조각이 한 개씩 늘어난다. 자르기 전부터 리본이 두 가닥이므로 자른 횟수는 두 리본에서 얻은 조각 수를 더한 값보다 $2$만큼 작다.`,
      `예를 들어 한 조각이 $${edge}$ cm이면 두 리본은 각각 $${a}\\div${edge}=${a / edge}$조각과 $${b}\\div${edge}=${b / edge}$조각이 된다. 따라서 $${a / edge}+${b / edge}-2=${limit}$번 자른다. 이때도 주어진 횟수 조건에 맞는다.`,
      `조각이 길수록 각 리본에서 얻는 조각이 적어져 자르는 횟수도 줄어든다. 위 공약수 순으로 자르는 횟수를 구하면 ${list(ds.map(cuts))}이다.`,
      `따라서 $${edge}$ cm${short ? "보다 길면 자른 횟수가 모자라고, 이보다 짧으면" : "보다 짧으면 제한을 넘고, 이보다 길면"} 조건에 맞는다. 공약수 중에서 경계에 있는 길이까지 포함하면 가능한 길이는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 리본을 남기지 않는 길이가 공약수임을 설명하고 ${list(ds)}을 찾는다.`,
        "두 길이의 공약수를 써야 함을 밝혔다.",
        `최대공약수 $${d}$을 구한 다음 그 약수를 나열한다.`,
        "가장 긴 조각만 가능하다고 판단한다.",
      ),
      mark(
        `처음 두 가닥을 고려하여 전체 조각 수에서 $2$를 빼고 $${limit}$번인 경우를 포함해 고른다.`,
        "한 리본에서 자른 횟수와 조각 수의 관계를 바르게 찾았다.",
        "각 리본의 조각 수에서 각각 하나씩 뺀 뒤 합하여 제한과 대조한다.",
        "자르는 횟수를 전체 조각 수보다 하나 적은 수로 계산한다.",
      ),
    ],
  };
}
export const ribbons = fifth({
  id: "reasoning-g5-ribbon-cuts",
  difficulty: "심화중",
  section: "1-2-3 공약수와 최대공약수",
  title: "두 리본을 자른 횟수에서 조각 크기 찾기",
  insight:
    "공약수 목록을 만들고, 이미 두 가닥이라는 사실을 이용해 조각 수와 자르는 횟수의 차를 따져야 한다.",
  cases: data.map(make),
  solve(text, figure) {
    const [a, b, mode, c, tail] = read(
      text,
      /^길이가 각각 \$(\d+)\$ cm, \$(\d+)\$ cm인 두 리본을 남김없이 잘라 길이가 모두 같은 조각을 만든다\. 조각 한 개의 길이는 cm 단위로 자연수이다\. 한 번에 리본 한 가닥만 자르며, 접거나 겹치지 않는다\.\n\n두 리본을 자른 횟수를 합하여 (적어도|많아야) \$(\d+)\$번(은|만) 잘라야 한다\. 한 조각의 길이가 될 수 있는 값을 모두 구하고 빠진 값이 없는 까닭을 설명하세요\.$/,
      figure,
    );
    if (
      (mode === "적어도") !== (tail === "은") ||
      !(+a > 0 && +a < +b && +b < 500 && +c > 0)
    )
      throw Error("리본 범위");
    const good: number[] = [];
    // Simulate one physical cut at a time instead of using the divisor formula.
    for (let size = 1; size <= +a; size++) {
      let count = 0,
        ok = true;
      for (let remaining of [+a, +b]) {
        while (remaining > size) {
          remaining -= size;
          count++;
        }
        if (remaining !== size) ok = false;
      }
      if (ok && (mode === "적어도" ? count >= +c : count <= +c))
        good.push(size);
    }
    if (!good.length) throw Error("불가능한 횟수");
    return list(good) + " cm";
  },
});
