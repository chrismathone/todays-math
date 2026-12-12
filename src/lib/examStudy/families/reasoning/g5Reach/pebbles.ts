import type { ReasoningCase } from "../types";
import {
  fifth,
  list,
  mark,
  pairs,
  range,
  read,
  tuple,
} from "../g5Depth/common";

const hunts = [
  [10, 9, 2],
  [12, 16, 3],
  [11, 10, 3],
  [13, 17, 2],
  [14, 11, 4],
  [11, 14, 2],
  [13, 12, 3],
  [14, 17, 4],
  [12, 11, 2],
  [14, 18, 3],
  [14, 14, 5],
  [12, 15, 4],
];
const result = (alone: number[], count: number) =>
  `짝을 이룰 수 없는 번호 ${alone.length ? list(alone) : "없음"}, 적어도 $${count}$개`;

function make([last, target, need]: number[]): ReasoningCase {
  const firstMate = Math.max(1, target - last),
    lastMate = target - firstMate;
  const middle = target % 2 === 0;
  const pairList = range(firstMate, Math.ceil(target / 2) - 1).map((x) => [
    x,
    target - x,
  ]);
  const tail =
    firstMate > 1 ? range(1, firstMate - 1) : range(lastMate + 1, last);
  const alone = [...tail, ...(middle ? [target / 2] : [])].sort(
    (a, b) => a - b,
  );
  const free = pairList.length + alone.length;
  const enough = free + need;
  const almost = [
    ...alone,
    ...pairList.map(([x]) => x),
    ...pairList.slice(0, need - 1).map(([, y]) => y),
  ].sort((a, b) => a - b);
  const answer = result(alone, enough);
  const [x, y] = pairList.at(-1)!;
  const cliff =
    firstMate > 1
      ? `${list(tail)} 중 가장 큰 번호에 $${last}$를 더해도 $${firstMate - 1}+${last}=${target - 1}$이므로 이 번호들은 짝이 없다. 그러므로 가장 작은 짝의 번호는 $${target}-${last}=${firstMate}$이다.`
      : `가장 작은 번호가 $1$이므로 짝을 이룰 수 있는 가장 큰 번호는 $${target}-1=${lastMate}$이다. $${lastMate + 1}+1=${target + 1}$로 벌써 $${target}$을 넘으므로 ${list(tail)}에는 짝이 없다.`;
  return {
    parameters: { last, target, need },
    branch:
      (firstMate > 1 ? "low-" : "high-") +
      (middle ? "unpaired-middle" : "adjacent-middle"),
    content: `주머니에 $1$번부터 $${last}$번까지 번호가 적힌 돌이 한 개씩 있다. 돌을 보지 않고 꺼내며 꺼낸 돌은 다시 넣지 않는다. 두 돌에 적힌 수의 합이 $${target}$이면 한 짝으로 친다.\n\n주머니 속의 어느 돌과도 짝을 이룰 수 없는 번호를 모두 쓰시오. 또 어떤 순서로 나오든 서로 다른 짝이 적어도 $${need}$쌍 생기는 것이 확실하려면 돌을 최소 몇 개 꺼내야 하는지 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `어떤 돌에 짝이 있다면 짝의 번호는 $${target}$에서 그 돌의 번호를 뺀 수이다. 번호마다 돌이 하나뿐이므로 서로 다른 두 짝에 같은 돌이 들어갈 수 없다. ${cliff}`,
      `작은 번호를 $${firstMate}$부터 하나씩 늘리면 짝의 번호는 $${lastMate}$부터 하나씩 줄어든다. ${pairList.map(([a, b]) => `$${target}-${a}=${b}$`).join(", ")}이므로 짝은 ${pairs(pairList)}이다.`,
      middle
        ? `그다음은 $${target}-${x + 1}=${x + 1}$이다. $${x + 1}$번 돌은 한 개뿐이어서 자기 자신과 짝을 지을 수 없다. 그보다 큰 번호 중 짝이 있는 수로 시작하면 이미 센 짝의 두 수만 뒤바뀐다.`
        : `마지막 두 번호는 $${y}-${x}=1$만큼 차이 난다. 다음에는 $${target}-${y}=${x}$가 되어 이미 센 짝이 거꾸로 나오므로 더 생기는 짝은 없다.`,
      `따라서 짝을 이룰 수 없는 번호는 ${list(alone)}이다. 짝을 하나도 완성하지 않으려면 이 돌 $${alone.length}$개와 $${pairList.length}$쌍에서 한 개씩만 꺼내어 많아야 $${alone.length}+${pairList.length}=${free}$개까지 꺼낼 수 있다.`,
      `어떻게 꺼내더라도 짝이 없는 돌과 각 짝에서 먼저 나온 돌을 합하면 $${free}$개 이하이다. 그 밖의 돌은 하나마다 서로 다른 짝을 한 쌍씩 완성한다. 그러므로 $${free}+${need}=${enough}$개를 꺼내면 적어도 $${need}$쌍이 반드시 생긴다.`,
      `실제로 한 개 적은 $${enough}-1=${almost.length}$개로 ${list(almost)}을 꺼내면 완성된 짝은 ${pairs(pairList.slice(0, need - 1))}뿐이다. 나머지 짝에서는 작은 번호만 나왔으므로 $${need - 1}$쌍에 그친다.`,
      `이 돌 중 일부만 꺼내도 짝이 늘지 않는다. 반면 여기에 $${pairList[need - 1][1]}$번 돌을 더 꺼내면 ${tuple(pairList[need - 1])}까지 완성된다. 따라서 짝을 이룰 수 없는 번호는 ${list(alone)}이고, 적어도 $${enough}$개를 꺼내야 한다.`,
    ],
    methods: [
      mark(
        `합이 $${target}$인 짝이 ${pairs(pairList)}임을 밝히고 ${list(alone)}에는 짝이 없음을 보인다.`,
        `${tuple(pairList[0])}부터 짝을 찾아 적었지만 마지막 짝 뒤에 다른 짝이 없음을 설명하지 않았다.`,
        `각 번호에 가장 작은 수 $1$부터 큰 수까지 더해 보며 합이 $${target}$이 될 때를 표시하고 같은 돌을 두 번 쓴 경우는 뺀다.`,
        middle
          ? `$${x + 1}$번 돌 한 개를 두 번 써서 한 짝으로 센다.`
          : `${tuple([y, x])}도 ${tuple([x, y])}도 각각 한 짝으로 센다.`,
      ),
      mark(
        `짝 없는 돌과 각 짝에서 먼저 나온 돌을 합해도 $${free}$개 이하이므로 $${enough}$개에서 $${need}$쌍이 확실함을 보인다.`,
        `완성된 짝 없이 꺼낼 수 있는 가장 많은 돌이 $${free}$개임을 알아냈다.`,
        `$${need - 1}$쌍까지만 완성했다면 꺼내지 않은 돌이 적어도 $${pairList.length}-${need - 1}=${pairList.length - need + 1}$개임을 이용한다.`,
        `$${need}$쌍을 만들 수 있는 가장 적은 돌 $${need * 2}$개만 꺼내도 언제나 성공한다고 본다.`,
      ),
      mark(
        `$${almost.length}$개를 꺼내고도 $${need - 1}$쌍만 생기는 예를 들어 더 적은 수로는 확실하지 않음을 설명한다.`,
        `$${need - 1}$쌍만 완성하는 방법을 찾았으나 돌을 $${almost.length}$개까지 늘리지 못했다.`,
        `${pairs(pairList.slice(need - 1))}에서 큰 번호를 하나씩 남기고 나머지를 모두 꺼낸다.`,
        `$${enough}$개로 성공한 한 가지 예만 보이고 그보다 덜 꺼낸 경우를 생각하지 않는다.`,
      ),
    ],
  };
}

export const pebbles = fifth({
  id: "reasoning-g5-reach-pebbles",
  section: "2-6-3 일이 일어날 가능성",
  difficulty: "심화중",
  title: "주머니 속의 번호 돌",
  insight:
    "짝이 될 수 없는 번호를 가리고, 각 짝에서 처음 나온 돌과 나중에 나온 돌의 역할을 구별한다. 한 개 덜 꺼내면 실패하는 실제 예도 필요하다.",
  cases: hunts.map(make),
  solve(content, figure) {
    const [last, target, need] = read(
      content,
      /^주머니에 \$1\$번부터 \$([1-9]\d?)\$번까지 번호가 적힌 돌이 한 개씩 있다\. 돌을 보지 않고 꺼내며 꺼낸 돌은 다시 넣지 않는다\. 두 돌에 적힌 수의 합이 \$([1-9]\d?)\$이면 한 짝으로 친다\.\n\n주머니 속의 어느 돌과도 짝을 이룰 수 없는 번호를 모두 쓰시오\. 또 어떤 순서로 나오든 서로 다른 짝이 적어도 \$([1-9]\d?)\$쌍 생기는 것이 확실하려면 돌을 최소 몇 개 꺼내야 하는지 구하고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (last > 17) throw Error("돌의 개수 범위 초과");
    const stones = range(1, last);
    const unpaired = stones.filter(
      (x) => !stones.some((y) => x !== y && x + y === target),
    );
    let largestFailure = 0;
    function draw(next: number, chosen: number[], score: number) {
      if (score >= need) return;
      largestFailure = Math.max(largestFailure, chosen.length);
      for (let i = next; i <= last; i++) {
        const point = chosen.some((j) => i + j === target);
        draw(i + 1, [...chosen, i], score + Number(point));
      }
    }
    draw(1, [], 0);
    if (largestFailure === last) throw Error("모두 꺼내도 짝이 부족합니다.");
    return result(unpaired, largestFailure + 1);
  },
});
