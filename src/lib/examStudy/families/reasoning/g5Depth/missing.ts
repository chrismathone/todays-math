import type { ReasoningCase } from "../types";
import {
  fifth,
  divisors,
  list,
  pairs,
  read,
  requireList,
  mark,
} from "./common";

// One of the two numbers, number of consecutive cards, total left after
// erasing the central one, divisor of one of the ends, which end.
const facts = [
  [3, 5, 144, 4, 1],
  [3, 5, 216, 4, 1],
  [4, 5, 256, 3, 1],
  [3, 5, 192, 4, -1],
  [4, 3, 160, 3, -1],
  [6, 3, 144, 9, 1],
  [5, 3, 200, 3, -1],
  [3, 3, 168, 7, 1],
  [3, 7, 540, 4, 1],
  [3, 7, 576, 4, -1],
  [3, 7, 720, 4, 1],
  [3, 7, 756, 4, 1],
];

function missing([number, size, total, filter, end]: number[]): ReasoningCase {
  const right = end === 1,
    edge = right ? "맨 오른쪽" : "맨 왼쪽";
  const center = total / (size - 1),
    half = (size - 1) / 2;
  const ds = divisors(center);
  const candidates = ds.filter((d) => d % number === 0);
  const short = candidates.filter((d) => d * half < center);
  const ends = short.map((d) => [center - half * d, center + half * d]);
  const match = ends.filter((p) => p[Number(right)] % filter === 0);
  const rejects = ends.filter((p) => p[Number(right)] % filter !== 0);
  if (!rejects.length || !match.length || !Number.isInteger(center))
    throw Error("끝 카드의 조건이 작용하지 않습니다.");
  const answer = pairs(match);
  const dropped = candidates.filter((d) => !short.includes(d));
  const bound = half === 1 ? "한 번" : `$${half}$번`;
  return {
    parameters: { number, size, total, filter, right },
    branch: half === 1 ? "one-pair" : half === 2 ? "two-pairs" : "three-pairs",
    content:
      `$${number}$과 어떤 자연수의 공배수를 작은 수부터 차례로 썼다. 그중 연이어 나오는 수 $${size}$개를 골라 카드에 하나씩 적고 작은 수부터 왼쪽에서 오른쪽으로 늘어놓았다.\n\n가운데 카드 한 장을 빼고 나머지 카드에 적힌 수를 모두 더하면 $${total}$이고, ${edge} 카드의 수는 $${filter}$의 배수이다. 원래 놓인 카드의 양 끝에 적힌 수를 (왼쪽 수, 오른쪽 수)의 짝으로 모두 구하고, 빠진 경우가 없는 이유를 설명하시오.`.replace(
        `$${number}$과`,
        mathParticle(number),
      ),
    answer,
    steps: [
      "두 수의 공배수는 최소공배수의 배수이므로 이웃한 카드 두 장에 적힌 수의 차는 언제나 최소공배수와 같다. 이 차를 카드 사이의 간격이라 한다.",
      `가운데에서 같은 칸 수만큼 떨어진 두 수를 짝지으면 한쪽에서 줄어든 만큼 다른 쪽에서 늘어난다. 따라서 각 짝의 합은 가운데 수의 두 배이다. 이런 짝이 $${half}$쌍이므로 나머지 수의 합은 가운데 수의 $${size - 1}$배이다.`,
      `가운데 수는 $${total}\\div ${size - 1}=${center}$이다. 이 수도 두 수의 공배수이므로 간격으로 나누어떨어진다. 따라서 간격은 $${center}$의 약수 ${list(ds)} 중 하나이다.`,
      `간격 자체가 $${number}$의 배수여야 하므로 ${list(candidates)}만 조사하면 된다. 가운데에서 왼쪽 끝까지는 간격을 ${bound} 빼야 한다. 가장 먼저 제외할 간격 $${dropped[0]}$만 해도 $${half}\\times ${dropped[0]}=${half * dropped[0]}$으로 가운데 수 이상이므로 ${list(dropped)} 중 어떤 수를 간격으로 놓아도 왼쪽 끝에 자연수가 올 수 없다.`,
      `남은 간격은 ${list(short)}이다. 간격이 $${short[0]}$이면 왼쪽은 $${center}-${half}\\times ${short[0]}=${ends[0][0]}$, 오른쪽은 $${center}+${half}\\times ${short[0]}=${ends[0][1]}$이다. 모두 같은 방법으로 구한 짝은 차례로 ${pairs(ends)}이다.`,
      `이 중 ${pairs(rejects)}의 ${edge} 수는 $${filter}$의 배수가 아니므로 제외한다. 남은 짝에서 ${edge} 수는 ${match.map((p) => `$${p[Number(right)]}=${filter}\\times ${p[Number(right)] / filter}$`).join(", ")}이다.`,
      `거꾸로 남은 간격을 각각 처음에 주어지지 않은 자연수로 택할 수 있다. 이 수가 $${number}$의 배수이므로 두 수의 최소공배수는 바로 그 간격이다. 따라서 가운데 수 $${center}$을 포함하는 공배수 $${size}$개를 실제로 연이어 놓을 수 있고, 가운데를 제외한 합도 $${center}\\times ${size - 1}=${total}$이 된다.`,
      `따라서 양 끝의 수로 가능한 짝을 왼쪽 수가 큰 것부터 쓰면 ${answer}이다.`,
    ],
    methods: [
      mark(
        `같은 거리의 카드끼리 짝지어 가운데 수 $${center}$을 구한다.`,
        "공배수가 같은 간격으로 놓인다는 사실을 쓴다.",
        "왼쪽 끝에서 시작하여 한 칸씩 가운데로 옮길 때 합이 그대로임을 보인다.",
        `남은 합을 원래 카드 수 $${size}$로 나눈다.`,
      ),
      mark(
        `가운데 수의 약수, $${number}$의 배수, 첫 수가 자연수라는 조건으로 간격을 ${list(short)}로 좁힌다.`,
        `$${center}$의 약수만 고르고 범위 조건은 확인하지 않는다.`,
        `$${number}$부터 차례로 그 배수를 더하면서 $${center}$에 도달하고도 왼쪽에 $${half}$장이 놓이는지 본다.`,
        "간격을 처음에 주어진 수 하나로 고정한다.",
      ),
      mark(
        `${edge}의 배수 조건으로 ${pairs(rejects)}을 제외하고 남은 간격이 실제 최소공배수가 될 수 있음을 확인한다.`,
        "끝 카드의 배수 조건을 확인했으나 두 자연수가 실제로 존재하는 근거가 없다.",
        "남은 각 간격에 대하여 두 수를 하나씩 정하고 해당 공배수 목록을 써 보인다.",
        "맨 왼쪽 카드를 반드시 첫 번째 공배수로 본다.",
      ),
    ],
  };
}
function mathParticle(n: number) {
  return `$${n}$${[3, 6].includes(n) ? "과" : "와"}`;
}

export const missingFamily = fifth({
  id: "reasoning-g5-erased-middle",
  section: "1-2-5 공배수와 최소공배수",
  title: "가운데 카드가 사라진 공배수",
  insight:
    "같은 거리에 있는 카드의 합으로 가운데 수를 복원하고, 약수와 배수 조건을 동시에 적용한 뒤 각 간격을 실제로 만들 수 있는지 증명해야 한다.",
  cases: facts.map(missing),
  solve(content, figure) {
    const [raw, sizeText, totalText, edge, filterText] = read(
      content,
      /^\$([1-9])\$(?:과|와) 어떤 자연수의 공배수를 작은 수부터 차례로 썼다\. 그중 연이어 나오는 수 \$([357])\$개를 골라 카드에 하나씩 적고 작은 수부터 왼쪽에서 오른쪽으로 늘어놓았다\.\n\n가운데 카드 한 장을 빼고 나머지 카드에 적힌 수를 모두 더하면 \$([1-9]\d{1,2})\$이고, (맨 왼쪽|맨 오른쪽) 카드의 수는 \$([1-9]\d?)\$의 배수이다\. 원래 놓인 카드의 양 끝에 적힌 수를 \(왼쪽 수, 오른쪽 수\)의 짝으로 모두 구하고, 빠진 경우가 없는 이유를 설명하시오\.$/,
      figure,
    );
    const [n, size, total, filter] = [raw, sizeText, totalText, filterText].map(
      Number,
    );
    // Every possible second number divides the last card (which is < total).
    // Generate the actual common multiples in order and slide a full window.
    const answers = new Map<string, number[]>();
    for (let other = 1; other < total; other++) {
      const window: number[] = [];
      for (let k = other; k < total; k += other) {
        if (k % n) continue;
        window.push(k);
        if (window.length > size) window.shift();
        if (window.length !== size) continue;
        const sum = window.reduce(
          (s, v, i) => s + (i === Math.floor(size / 2) ? 0 : v),
          0,
        );
        if (sum > total) break;
        if (
          sum === total &&
          window[edge === "맨 오른쪽" ? size - 1 : 0] % filter === 0
        ) {
          const tuple = [window[0], window[size - 1]];
          answers.set(tuple.join("/"), tuple);
        }
      }
    }
    return pairs(
      requireList([...answers.values()]).sort((p, q) => q[0] - p[0]),
    );
  },
});
