import { mark, only, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { gcd } from "../middle/shared";
import { factor } from "../m2Depth/shared";
import { slopeSection } from "../m2Functions/common";
import { readGivens } from "./readGivens";

const tex = String.raw;
const pairList = (pairs: readonly (readonly [number, number])[]) =>
  pairs.map(([x, y]) => `$(${x},${y})$`).join(", ");

function prompt(
  u: number,
  v: number,
  first: number,
  second: number,
  limit: number,
) {
  return `두 일차함수의 그래프에서 각각 한 점을 잡고 오른쪽으로 움직인다. 첫째 그래프의 기울기는 양의 정수이고 둘째 그래프의 기울기는 음의 정수이다. 첫째와 둘째 그래프에서 가로로 각각 $${u}$, $${v}$만큼 움직였을 때, 부호를 포함한 두 세로 변화량의 합은 $${first}$이다. 가로 이동량을 서로 바꾸었을 때에는 그 합이 $${second}$이다. 두 그래프의 기울기를 차례대로 구하시오. 또한 두 가로 이동량이 각각 양의 정수이고 그 합이 $${limit}$ 이하일 때, 두 세로 변화량의 합이 영이 되는 가로 이동량의 순서쌍을 모두 구하고 그 이유를 설명하시오.`;
}

function conclusion(
  a: number,
  b: number,
  pairs: readonly (readonly [number, number])[],
) {
  return `두 기울기는 차례대로 $${a}$, $${-b}$이다. 가능한 가로 이동량의 순서쌍은 ${pairList(pairs)}이다.`;
}

function make(
  a: number,
  b: number,
  u: number,
  v: number,
  count: number,
  extra: number,
) {
  const first = u * a - v * b;
  const second = v * a - u * b;
  const divisor = gcd(a, b);
  const common = (a * b) / divisor;
  const dx = b / divisor;
  const dy = a / divisor;
  const limit = count * (dx + dy) + extra;
  const pairs = range(1, count).map((k) => [dx * k, dy * k] as const);
  const answer = conclusion(a, b, pairs);
  return {
    parameters: { u, v, first, second, limit },
    branch:
      extra === 0
        ? "마지막 이동량에서 한도와 일치"
        : "마지막 이동량을 쓰고도 한도가 남음",
    content: prompt(u, v, first, second, limit),
    ...response(
      answer,
      mark(
        `첫째 기울기를 $a$, 둘째 기울기를 $-b$라 두면 $a,b$는 양의 정수이다. 가로 이동량을 기울기에 곱하면 부호를 포함한 세로 변화량이 된다. 두 기록을 식으로 바꾸면 $${u}a-${v}b=${first}$, $${v}a-${u}b=${second}$이다.`,
        "오른쪽 이동에서 둘째 그래프의 세로 변화량이 음수임을 반영해 두 기록 중 하나의 식을 세웠다.",
        "둘째 기울기를 음수인 문자로 놓고 두 합을 모두 덧셈으로 나타낼 수 있다.",
        "둘째 그래프에서도 세로 변화량을 양수로 더했다.",
      ),
      mark(
        `두 식을 더하면 $${u + v}(a-b)=${first}+${factor(second)}=${first + second}$이다. 둘째 식에서 첫째 식을 빼면 $${v - u}(a+b)=${second}-${factor(first)}=${second - first}$이다. 각각 $${u + v}$와 $${v - u}$로 나누면 $a-b=${a - b}$, $a+b=${a + b}$이다. 이 두 식을 더하면 $2a=${2 * a}$이므로 $a=${a}$이다. 이를 $a+b=${a + b}$에 대입하면 $b=${b}$이다.`,
        "두 식을 더하거나 빼서 기울기의 크기의 합 또는 차를 맞게 구했다.",
        "한 문자를 가감법으로 소거한 뒤 그 값을 처음 식에 대입할 수 있다.",
        "구한 양수 값 두 개를 그대로 두 그래프의 기울기라고 했다.",
      ),
      mark(
        `두 가로 이동량을 $p,q$라 하면 새 조건은 $${a}p=${b}q$이다. 이 공통값은 $${a}$와 $${b}$의 공배수이고, 최소공배수는 $${common}$이다. 양의 공배수는 $${common}$의 양의 정수배이므로 $(p,q)$는 $(${dx},${dy})$의 두 성분에 같은 양의 정수를 곱한 꼴이다.`,
        "두 가로 이동량에 대해 세로 변화량의 크기가 같다는 식을 세웠다.",
        "가로 이동량의 비를 서로소인 두 정수의 비로 약분하고 양의 정수쌍을 나타낼 수 있다.",
        "세로 변화량의 합이 영이라는 조건을 가로 이동량끼리 같다는 조건으로 바꾸었다.",
      ),
      mark(
        tex`각 성분에 곱한 양의 정수를 $k$라 하면 가로 이동량의 합은 $${dx + dy}k$이다. $${(dx + dy) * count}\le ${limit}<${(dx + dy) * (count + 1)}$이므로 $k$는 $1$부터 $${count}$까지이다. 그 범위의 각 $k$에서 두 세로 변화량은 크기가 같고 부호가 반대이므로 가능한 순서쌍은 ${pairList(pairs)}이다.`,
        "허용되는 정수배의 범위를 구했으나 순서쌍을 빠뜨렸거나 가능한 순서쌍 중 하나를 바르게 확인했다.",
        "가로 이동량의 합이 한도를 넘지 않는 양의 정수쌍을 직접 대입해 두 세로 변화량의 합을 확인할 수 있다.",
        "가로 이동량의 합이 한도와 같은 경우를 제외했다.",
      ),
      answer,
    ),
  };
}

export const balancedGraphTravel = written({
  id: "reasoning-m2-high-slope-balanced-travel",
  grade: "중2",
  section: slopeSection,
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m2-03-02-c3", "m1-01-04-c3"],
  title: "세로 변화 기록으로 기울기와 상쇄 이동량 복원하기",
  insight:
    "두 그래프의 부호 있는 변화량을 가로 이동량으로 나타내 기울기를 복원한 뒤, 공배수와 이동 한도로 가능한 정수쌍을 판정한다.",
  cases: [
    [2, 3],
    [3, 4],
    [4, 6],
    [3, 5],
    [6, 4],
    [4, 7],
    [5, 2],
    [6, 8],
    [8, 6],
    [5, 7],
    [8, 4],
    [7, 3],
  ].flatMap(([a, b], i) => [
    make(a, b, 2, 3 + (i % 3), 2 + (i % 2), 0),
    make(a, b, 3, 4 + (i % 3), 2 + ((i + 1) % 3), 1 + (i % 2)),
  ]),
  inspect(content) {
    const [u, v, first, second, limit] = readGivens(content, prompt);
    requireCondition(
      u >= 2 && u <= 3 && v > u && v <= 6 && limit >= 4 && limit <= 60,
    );
    const a = (v * second - u * first) / (v * v - u * u);
    const b = only(
      range(2, 8).filter(
        (candidate) =>
          u * a - v * candidate === first && v * a - u * candidate === second,
      ),
    );
    requireCondition(Number.isInteger(a) && a >= 2 && a <= 8 && a !== b);
    // Exhaust the bounded grid, independently of the common-multiple proof.
    const pairs = range(1, limit - 1).flatMap((x) =>
      range(1, limit - x)
        .filter((y) => a * x === b * y)
        .map((y) => [x, y] as const),
    );
    requireCondition(pairs.length >= 2 && pairs.length <= 4);
    const [p, q] = pairs[0];
    const sum = p + q;
    return {
      answer: conclusion(a, b, pairs),
      methods: [
        [`${u}a-${v}b=${first}`, `${v}a-${u}b=${second}`],
        [`a-b=${a - b}`, `a+b=${a + b}`, `a=${a}`, `b=${b}`],
        [`${a}p=${b}q`, `$${a * p}$`, `(${p},${q})`],
        [
          tex`${sum * pairs.length}\le ${limit}<${sum * (pairs.length + 1)}`,
          pairList(pairs),
        ],
      ],
    };
  },
});
