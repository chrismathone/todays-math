import type { ReasoningCase } from "../types";
import { check, equals, family, mark, numbers, read, values } from "./common";

const puzzles = [
  [[11, 12, 8, 1, 3, 10, 9], 32, "+", 33, "+", "이웃"],
  [[11, 7, 9, 5, 13, 6, 3], 30, "+", 32, "+", "한 장"],
  [[14, 13, 2, 12, 5, 3, 1], 31, "+", 30, "+", "두 장 이상"],
  [[9, 5, 3, 8, 1, 11, 7], 25, "+", 39, "-", "이웃"],
  [[8, 3, 13, 12, 11, 14, 5], 28, "+", 44, "-", "한 장"],
  [[5, 8, 9, 10, 4, 13, 3], 29, "+", 47, "-", "두 장 이상"],
  [[6, 3, 7, 5, 2, 9, 8], 30, "-", 20, "+", "이웃"],
  [[8, 5, 4, 13, 7, 6, 12], 32, "-", 20, "+", "한 장"],
  [[5, 4, 1, 10, 8, 6, 2], 34, "-", 24, "+", "두 장 이상"],
  [[13, 5, 10, 7, 6, 8, 11], 21, "-", 18, "-", "이웃"],
  [[3, 12, 6, 2, 10, 8, 14], 26, "-", 30, "-", "한 장"],
  [[3, 11, 7, 8, 5, 6, 4], 17, "-", 20, "-", "두 장 이상"],
] as const;
const rules = {
  이웃: "두 카드는 서로 이웃해야 한다",
  "한 장": "두 카드 사이에 다른 카드가 꼭 한 장 있어야 한다",
  "두 장 이상": "두 카드 사이에 다른 카드가 적어도 두 장 있어야 한다",
};
const intro = "줄에서 서로 다른 두 장을 골라 두 빈칸에 한 장씩 넣는다";
const ask =
  "카드를 넣는 순서는 자유롭다. 등호가 성립하도록 완성한 식과 양쪽의 같은 값을 모두 쓰고 그 이유를 설명하시오";
const result = (
  a: number,
  left: string,
  x: number,
  b: number,
  right: string,
  y: number,
  v: number,
) => `$${a}${left}${x}=${b}${right}${y}=${v}$`;

function make([
  cards,
  a,
  left,
  b,
  right,
  rule,
]: (typeof puzzles)[number]): ReasoningCase {
  const lhs = cards.map((x) => (left === "+" ? a + x : a - x));
  const rhs = cards.map((y) => (right === "+" ? b + y : b - y));
  const pairs = lhs.flatMap((value, i) => {
    const j = rhs.indexOf(value);
    if (j === -1) return [];
    const x = cards[i],
      y = cards[j];
    const between = Math.abs(i - j) - 1;
    const ok =
      rule === "이웃"
        ? between === 0
        : rule === "한 장"
          ? between === 1
          : between >= 2;
    const reason =
      i === j
        ? `${x} 카드 한 장을 두 번 써야 하므로 제외한다`
        : `왼쪽에서 ${i + 1}번째와 ${j + 1}번째 사이에 다른 카드가 ${between === 0 ? "없으므로" : `${between}장 있으므로`} ${ok ? "가능하다" : "제외한다"}`;
    return [
      {
        x,
        y,
        i,
        j,
        value,
        ok,
        step: `양쪽 값이 ${value}이 되려면 네모에 ${x}, 세모에 ${y}을 넣어야 한다. ${reason}.`,
        expression: result(a, left, x, b, right, y, value),
      },
    ];
  });
  const good = pairs.filter((p) => p.ok);
  const excluded = pairs.find((p) => !p.ok && p.i !== p.j);
  check(good.length === 2 && excluded);
  const answer = good.map((p) => p.expression).join(", ");
  const common = numbers(pairs.map((p) => p.value));
  const example = good[0];
  return {
    parameters: { cards, a, left, b, right, rule },
    branch: rule,
    content: `수 카드 일곱 장이 왼쪽부터 ${numbers(cards)} 순서로 놓여 있다. ${intro}. ${rules[rule]}. 완성할 식은 $${a}${left}\\square=${b}${right}\\triangle$이다. ${ask}.`,
    answer,
    steps: [
      "등호 양쪽의 값이 같아야 한다. 먼저 카드의 자리를 따지지 않고 네모와 세모에 들어갈 수를 따로 살핀다.",
      `왼쪽 식에 첫 카드를 넣으면 $${a}${left}${cards[0]}=${lhs[0]}$이다. 일곱 장을 왼쪽부터 하나씩 넣은 값은 ${numbers(lhs)}이다.`,
      `오른쪽 식은 첫 카드부터 $${b}${right}${cards[0]}=${rhs[0]}$과 같이 계산하면 ${numbers(rhs)}이다.`,
      `두 목록에 모두 있는 값은 ${common}뿐이다. 한쪽 목록 안에서 같은 값이 두 번 나오지 않아 각 값에 맞는 카드는 양쪽에 하나씩 정해진다.`,
      ...pairs.map((p) => p.step),
      `남은 식의 양쪽을 확인하면 ${answer}이다.`,
    ],
    methods: [
      mark(
        `첫 카드 ${cards[0]}부터 마지막 ${cards[6]}까지 각각 왼쪽과 오른쪽 식에 넣은 값을 모두 구했다.`,
        `왼쪽 식에 ${cards[0]}부터 일곱 장을 넣은 값을 모두 구했다.`,
        `왼쪽 값 하나마다 오른쪽의 ${b}에서 출발해 그 값을 만들 카드가 있는지 거꾸로 찾았다.`,
        `왼쪽의 계산 결과 ${lhs[0]}을 오른쪽 빈칸에 그대로 쓰면 된다고 여겼다.`,
      ),
      mark(
        `양쪽 목록을 비교해 ${common}에서만 등호가 성립함을 보이고 각 값에 대응하는 두 카드를 찾았다.`,
        `양쪽이 ${example.value}일 때 네모 ${example.x}, 세모 ${example.y}의 짝을 확인했다.`,
        `두 목록을 큰 값부터 정리한 뒤 ${common}을 양쪽에서 찾아 각각의 카드와 연결했다.`,
        `양쪽 값이 ${example.value}인 경우만 찾고 다른 공통값을 놓쳤다.`,
      ),
      mark(
        `‘${rules[rule]}’와 중복 사용 여부를 확인하여 조건에 맞는 ${good.length}가지 식만 남겼다.`,
        `${excluded.x} 카드와 ${excluded.y} 카드가 거리 조건에 맞지 않음을 확인했다.`,
        `위치 조건에 맞는 짝을 먼저 표시한 뒤 순서를 바꾸어 보며 양쪽이 ${numbers(good.map((p) => p.value))}로 같아지는 식을 골랐다.`,
        `양쪽 값이 ${excluded.value}로 같다는 이유로 카드 위치 조건을 어긴 짝까지 넣었다.`,
      ),
    ],
  };
}

export const cardPairs = family({
  id: "reasoning-g4-rules-card-pairs",
  section: equals,
  difficulty: "심화중",
  title: "등호 양쪽의 값과 두 카드의 자리",
  insight:
    "양쪽 식에서 같은 값을 만들 수 있는 카드의 짝을 찾고, 그중 두 장의 위치와 한 장씩만 쓰는 조건에 맞는 짝을 가린다.",
  cases: puzzles.map(make),
  solve(content, figure) {
    const [[list], , [pos], [m, left, n, right]] = read(
      content,
      figure,
      /수 카드 일곱 장이 왼쪽부터 ((?:\$[1-9]\d?\$, ){6}\$[1-9]\d?\$) 순서로 놓여 있다/,
      intro,
      /(두 카드는 서로 이웃해야 한다|두 카드 사이에 다른 카드가 꼭 한 장 있어야 한다|두 카드 사이에 다른 카드가 적어도 두 장 있어야 한다)/,
      /완성할 식은 \$([1-9]\d?)([+-])\\square=([1-9]\d?)([+-])\\triangle\$이다/,
      ...ask.split(". "),
    );
    const cards = values(list);
    check(new Set(cards).size === 7);
    const out: string[] = [];
    // Enumerate allowed ordered positions before evaluating either side.
    for (const [i, x] of cards.entries())
      for (const [j, y] of cards.entries()) {
        const distance = Math.abs(i - j);
        if (
          pos === rules.이웃
            ? distance !== 1
            : pos === rules["한 장"]
              ? distance !== 2
              : distance < 3
        )
          continue;
        const value = +m + (left === "+" ? x : -x);
        check(value >= 0 && (right === "+" || +n >= y));
        if (value === +n + (right === "+" ? y : -y))
          out.push(result(+m, left, x, +n, right, y, value));
      }
    check(out.length);
    return out.join(", ");
  },
});
