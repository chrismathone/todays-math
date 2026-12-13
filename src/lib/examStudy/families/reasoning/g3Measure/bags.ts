import type { ReasoningCase } from "../types";
import {
  list,
  mark,
  measure,
  minus,
  plus,
  read,
  times,
  tuple,
  weighing,
} from "./common";

type Pan = readonly number[];
type Weighing = readonly [
  usual: number,
  more: number,
  less: number,
  firstLeft: Pan,
  firstRight: Pan,
  nextLeft: Pan,
  nextRight: Pan,
  result: "수평" | "왼쪽" | "오른쪽",
];
// No label tells which bag is unusual or whether it gained or lost beads.
const records: readonly Weighing[] = [
  [8, 3, 2, [1, 2, 3], [4, 5, 6], [1, 4], [3, 7], "수평"],
  [9, 2, 4, [1, 3], [2, 4], [2, 5], [3, 6], "수평"],
  [7, 4, 1, [2, 3, 6], [1, 4, 5], [1, 3], [4, 6], "수평"],
  [10, 3, 4, [1, 4, 6], [2, 3, 5], [2, 7], [4, 8], "수평"],
  [6, 2, 3, [2, 5, 6], [1, 3, 4], [1, 2, 7], [3, 6, 8], "수평"],
  [11, 5, 2, [1, 4, 5], [2, 3, 6], [1, 6], [3, 7], "수평"],
  [12, 2, 5, [2, 4], [1, 3], [1, 4, 5], [6, 7, 8], "수평"],
  [8, 4, 3, [1, 5, 6], [2, 3, 4], [4, 7], [5, 6], "수평"],
  [6, 3, 2, [1, 2], [3, 4], [2, 5], [4, 6], "왼쪽"],
  [9, 5, 3, [1, 3, 4], [2, 5, 6], [5, 6, 8], [1, 4, 7], "오른쪽"],
  [7, 1, 4, [2, 4, 5], [1, 3, 6], [4, 7], [3, 8], "왼쪽"],
  [11, 2, 5, [2, 3], [1, 4], [1, 5], [3, 6], "오른쪽"],
  [10, 5, 1, [1, 3, 6], [2, 4, 5], [1, 6, 7], [4, 8, 9], "왼쪽"],
  [8, 2, 3, [2, 5, 6], [1, 3, 4], [1, 4, 8], [5, 7, 9], "오른쪽"],
  [12, 4, 5, [1, 5], [2, 3], [5, 6, 9], [2, 7, 8], "왼쪽"],
  [9, 3, 2, [1, 2, 4], [3, 5, 6], [3, 8], [1, 7], "오른쪽"],
];

function make([
  usual,
  more,
  less,
  firstLeft,
  firstRight,
  nextLeft,
  nextRight,
  result,
]: Weighing): ReasoningCase {
  const level = result === "수평";
  const down = result === "왼쪽" ? nextLeft : nextRight;
  const up = result === "왼쪽" ? nextRight : nextLeft;
  const other = result === "왼쪽" ? "오른쪽" : "왼쪽";
  const survives = (id: number, heavy: boolean) =>
    level
      ? !nextLeft.includes(id) && !nextRight.includes(id)
      : (heavy ? down : up).includes(id);
  const heavy = firstLeft.filter((id) => survives(id, true));
  const light = firstRight.filter((id) => survives(id, false));
  const heavyCount = usual + more,
    lightCount = usual - less;
  const answer = [
    ...heavy.map((id) => [id, heavyCount]),
    ...light.map((id) => [id, lightCount]),
  ]
    .sort(([a], [b]) => a - b)
    .map(tuple)
    .join(", ");
  const numbers = (p: Pan) => list(p, "번");
  const one = (p: Pan) =>
    numbers(p) + (p.length === 1 ? " 주머니" : " 중 한 주머니");
  const missing = [
    ...firstLeft.filter((id) => !heavy.includes(id)),
    ...firstRight.filter((id) => !light.includes(id)),
  ].sort((a, b) => a - b);
  const first = firstLeft.length * usual,
    next = nextLeft.length * usual;
  const resultText = level ? "수평이 되었습니다" : `${result}이 내려갔습니다`;
  return {
    parameters: {
      usual,
      more,
      less,
      firstLeft,
      firstRight,
      nextLeft,
      nextRight,
      result,
    },
    branch: level
      ? "수평인 두 접시에서 제외"
      : result === "왼쪽"
        ? "같은 쪽이 두 번 내려감"
        : "내려가는 쪽이 바뀜",
    content: `빈 주머니끼리, 구슬끼리는 무게가 같습니다. 구슬을 ${usual}개씩 담고 한 주머니를 골라 ${more}개를 더 넣거나 ${less}개를 꺼냈습니다. 양팔저울에 올린 주머니 번호를 왼쪽, 오른쪽 순으로 쓰면 처음은 ${tuple(firstLeft)}, ${tuple(firstRight)}이고 다음은 ${tuple(nextLeft)}, ${tuple(nextRight)}입니다. 처음에는 왼쪽이 내려갔고 다음에는 ${resultText}. 구슬 수가 달라진 주머니의 번호와 구슬 수를 짝지어 모두 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      `주머니를 양쪽에 처음에는 ${firstLeft.length}개씩, 다음에는 ${nextLeft.length}개씩 같은 수만큼 놓았다. 빈 주머니 무게가 같으므로 구슬 수가 많은 쪽이 내려간다. 구슬 수가 달라진 주머니가 양쪽에 다 없으면 수평이 된다.`,
      `처음에 구슬 수가 모두 그대로였다면 양쪽에 구슬이 ${times(usual, firstLeft.length)}개씩 있었을 것이다. 왼쪽이 내려갔으므로 왼쪽의 ${numbers(firstLeft)} 중 하나에 더 넣었거나 오른쪽의 ${numbers(firstRight)} 중 하나에서 꺼냈다. 왼쪽에서 꺼내거나 오른쪽에 더 넣으면 오히려 오른쪽이 내려간다.`,
      `더 넣은 주머니에는 ${plus(usual, more)}개, 꺼낸 주머니에는 ${minus(usual, less)}개가 들어 있다. 구슬 수가 달라진 주머니는 하나뿐이므로 두 일이 함께 일어날 수 없다.`,
      level
        ? `다음에는 수평이 되었다. 구슬을 더 넣었든 꺼냈든 그 주머니가 어느 한쪽에 있으면 수평이 될 수 없다. 따라서 왼쪽의 ${numbers(nextLeft)}도 오른쪽의 ${numbers(nextRight)}도 아니다.`
        : `다음에는 ${result}이 내려갔다. 더 넣었다면 ${result}의 ${numbers(down)} 중 하나이고, 꺼냈다면 ${other}의 ${numbers(up)} 중 하나이다. 이와 반대면 ${other}이 내려가고, 양쪽에 다 없으면 수평이 된다.`,
      `처음에 찾은 번호 중 ${numbers(missing)}은 두 번째 결과와 맞지 않는다. ${heavyCount}개가 들어 있을 수 있는 번호는 ${numbers(heavy)}이고, ${lightCount}개가 들어 있을 수 있는 번호는 ${numbers(light)}이다.`,
      `${one(heavy)}에 더 넣은 경우 처음에 왼쪽은 ${plus(first, more)}개, 오른쪽은 ${first}개이다. ${one(light)}에서 꺼낸 경우 왼쪽은 ${first}개, 오른쪽은 ${minus(first, less)}개이다. 어느 경우에도 왼쪽이 내려간다.`,
      level
        ? `이 번호들의 주머니는 두 번째에 올리지 않았으므로 양쪽에 구슬이 ${times(usual, nextLeft.length)}개씩 있어 수평이 된다.`
        : `다음에 올린 주머니의 구슬 수가 모두 그대로라면 양쪽에 ${times(usual, nextLeft.length)}개씩이다. 더 넣은 경우 ${result}은 ${plus(next, more)}개, ${other}은 ${next}개이다. 꺼낸 경우 ${result}은 ${next}개, ${other}은 ${minus(next, less)}개이다. 두 경우 모두 ${result}이 내려간다.`,
      `두 번의 결과에 모두 맞는 번호와 그 주머니의 구슬 수를 차례로 쓰면 ${answer}이다.`,
    ],
    methods: [
      mark(
        `빈 주머니의 무게와 수가 같음을 이용해 왼쪽 ${numbers(firstLeft)}에는 더 넣은 경우, 오른쪽 ${numbers(firstRight)}에는 꺼낸 경우만 남긴다.`,
        `처음에 모두 ${usual}개씩 든 주머니라면 양쪽에 구슬이 ${first}개씩임을 계산한다.`,
        `왼쪽에서 꺼내거나 오른쪽에 더 넣으면 오른쪽이 내려가고 그 밖의 번호만 바꾸면 수평이 됨을 보인다.`,
        `처음에 왼쪽이 내려간 것을 보고 오른쪽에서 구슬을 꺼냈을 가능성을 버린다.`,
      ),
      mark(
        `두 번째의 ${level ? "수평" : "기울기"}를 이용해 ${numbers(missing)}을 제외하고 남은 각 번호에서 구슬 수가 어떻게 달라졌는지 밝힌다.`,
        `${heavy[0]}번에 더 넣었을 때 두 번째에 ${level ? "수평이 됨" : result + "이 내려감"}을 보인다.`,
        `두 번째 기록에서 가능한 번호와 구슬을 늘렸는지 줄였는지를 먼저 적고 처음 기록과 맞는 것만 고른다.`,
        level
          ? `수평일 때 양쪽에 놓인 주머니 중 하나에서 구슬을 꺼냈다고 판단한다.`
          : `두 번째에 ${result}이 내려갔는데 ${other}에 구슬을 더 넣은 주머니도 가능하다고 본다.`,
      ),
      mark(
        `${heavyCount}개와 ${lightCount}개인 경우에 두 번의 양쪽 구슬 수를 비교하여 남은 짝이 모두 가능함을 설명한다.`,
        `${tuple([light[0], lightCount])}일 때 처음 오른쪽에 구슬이 ${first - less}개임을 확인한다.`,
        `어느 쪽에 ${more}개가 더 있는지 또는 ${less}개가 모자라는지만 두 번 각각 표시하여 남은 모든 짝을 확인한다.`,
        `${light[0]}번에서 꺼내고 남은 수 대신 꺼낸 수 ${less}개를 답에 쓴다.`,
      ),
    ],
  };
}

export const bags = measure({
  id: "reasoning-g3-measure-bags",
  section: weighing,
  difficulty: "심화중",
  title: "구슬 주머니를 올린 저울",
  insight:
    "한쪽이 내려간 까닭을 두 가지로 나누고 같은 주머니가 두 번째에는 어느 쪽에 놓였는지, 저울에 올라갔는지 살핀다.",
  cases: records.map(make),
  solve(content, figure) {
    const group = String.raw`\$\(([1-9](?:, [1-9]){1,2})\)\$`;
    const [n, add, take, a, b, c, d, result] = read(
      content,
      figure,
      new RegExp(
        String.raw`^빈 주머니끼리, 구슬끼리는 무게가 같습니다\. 구슬을 \$([1-9]\d?)\$개씩 담고 한 주머니를 골라 \$([1-9])\$개를 더 넣거나 \$([1-9])\$개를 꺼냈습니다\. 양팔저울에 올린 주머니 번호를 왼쪽, 오른쪽 순으로 쓰면 처음은 ${group}, ${group}이고 다음은 ${group}, ${group}입니다\. 처음에는 왼쪽이 내려갔고 다음에는 (수평이 되었습니다|(?:왼쪽|오른쪽)이 내려갔습니다)\. 구슬 수가 달라진 주머니의 번호와 구슬 수를 짝지어 모두 구하고, 까닭을 써 보세요\.$`,
      ),
    );
    const pans = [a, b, c, d].map((s) => s.split(", ").map(Number));
    const [left, right, nextLeft, nextRight] = pans;
    for (const [x, y] of [
      [left, right],
      [nextLeft, nextRight],
    ]) {
      if (
        x.length !== y.length ||
        new Set([...x, ...y]).size !== x.length + y.length
      )
        throw Error("양쪽 주머니 번호를 확인하세요.");
    }
    if (Number(take) > Number(n)) throw Error("꺼낼 구슬이 모자랍니다.");
    const fits: string[] = [];
    const expected = result.startsWith("왼쪽")
      ? 1
      : result.startsWith("오른쪽")
        ? -1
        : 0;
    for (const id of [...new Set(pans.flat())].sort((x, y) => x - y)) {
      for (const count of [Number(n) - Number(take), Number(n) + Number(add)]) {
        const sum = (items: number[]) =>
          items.reduce((t, i) => t + (i === id ? count : Number(n)), 0);
        if (
          sum(left) > sum(right) &&
          Math.sign(sum(nextLeft) - sum(nextRight)) === expected
        )
          fits.push(tuple([id, count]));
      }
    }
    if (!fits.length) throw Error("두 번의 기울기가 맞지 않습니다.");
    return fits.join(", ");
  },
});
