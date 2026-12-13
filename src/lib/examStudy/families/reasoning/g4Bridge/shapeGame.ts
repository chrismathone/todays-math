import { check, mark, read } from "../g4Medium/common";
import { quadrilaterals } from "../g4Depth/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const names = [
  "정사각형",
  "직사각형",
  "마름모",
  "평행사변형",
  "사다리꼴",
] as const;
type Name = (typeof names)[number];
const shapes = [
  "정사각형",
  "정사각형이 아닌 직사각형",
  "정사각형이 아닌 마름모",
  "직사각형도 마름모도 아닌 평행사변형",
  "평행한 변이 한 쌍뿐인 사다리꼴",
  "평행한 변이 없는 사각형",
] as const;
// Card indices refer to shapes above. The first five have a matching button.
type Kind = 0 | 1 | 2 | 3 | 4 | 5;
type Game = readonly [
  cards: readonly [Kind, Kind, Kind, Kind],
  buttons: readonly Exclude<Kind, 5>[],
];
const games: readonly Game[] = [
  [
    [0, 1, 2, 3],
    [0, 1, 2],
  ],
  [
    [0, 1, 2, 4],
    [1, 2, 3],
  ],
  [
    [0, 1, 2, 5],
    [1, 2, 3, 4],
  ],
  [
    [0, 1, 4, 5],
    [0, 1, 3, 4],
  ],
  [
    [0, 1, 4, 5],
    [1, 2, 3, 4],
  ],
  [
    [0, 1, 4, 5],
    [0, 1, 2, 3, 4],
  ],
  [
    [0, 1, 3, 4],
    [0, 1, 2, 3],
  ],
  [
    [0, 1, 2, 5],
    [0, 1, 3, 4],
  ],
  [
    [0, 1, 3, 5],
    [1, 2, 3, 4],
  ],
  [
    [0, 1, 3, 5],
    [0, 1, 2, 3, 4],
  ],
  [
    [1, 2, 4, 5],
    [1, 2, 3, 4],
  ],
  [
    [0, 3, 4, 5],
    [0, 1, 2, 3, 4],
  ],
];

const labels = ["가", "나", "다", "라"];
const match = (shape: Kind, name: Name) => {
  if (name === "정사각형") return shape === 0;
  if (name === "직사각형") return shape === 0 || shape === 1;
  if (name === "마름모") return shape === 0 || shape === 2;
  if (name === "평행사변형") return shape <= 3;
  return shape <= 4;
};
const show = (list: readonly string[]) => list.join(", ");

function game([cards, buttons]: Game): ReasoningCase {
  const figures = cards.map((k) => shapes[k]);
  const choices = buttons.map((k) => names[k]);
  const sets = choices.map((name) => {
    const white = labels.filter((_, i) => match(cards[i], name));
    const blue = labels.filter((t) => !white.includes(t));
    check(white.length && blue.length);
    return { name, white, blue };
  });
  const starts = sets.filter((t) => t.white.length === 2);
  const bad = sets.find((t) => t.white.length !== 2);
  check(starts.length && bad);
  function separate(pair: string[]) {
    const options = sets.filter(
      (row) => row.white.includes(pair[0]) !== row.white.includes(pair[1]),
    );
    check(options.length);
    const work = options.map((row) => {
      const bright = pair.find((card) => row.white.includes(card))!;
      return `${row.name} 버튼은 ${bright} 카드에서만 흰 불이 켜진다.`;
    });
    const rest = choices.filter((n) => !options.some((o) => o.name === n));
    return {
      options,
      proof: `${work.join(" ")} ${show(rest)} 버튼은 두 카드의 불빛이 같아 구별하지 못한다.`,
    };
  }
  const plans = starts.map((t) => {
    const yes = separate(t.white),
      no = separate(t.blue);
    const rows = yes.options.flatMap((y) =>
      no.options.map((n) => `(${t.name}, ${y.name}, ${n.name})`),
    );
    return {
      rows,
      steps: [
        `${t.name} 버튼을 먼저 누르고 흰 불이 켜지면 ${show(t.white)} 카드가 남는다. ${yes.proof}`,
        `${t.name} 버튼에서 파란 불이 먼저 켜지면 ${show(t.blue)} 카드가 남는다. ${no.proof}`,
        `흰 불과 파란 불이 나올 때 쓸 버튼은 따로 정할 수 있으므로 ${t.name}부터 시작하는 방법은 $${yes.options.length}\\times${no.options.length}=${rows.length}$가지이다.`,
      ],
    };
  });
  const answers = plans.flatMap((t) => t.rows);
  const broad = sets.find(
    (t) => t.white.includes(labels[0]) && !figures[0].endsWith(t.name),
  );
  check(broad);
  const answer = show(answers);
  const same =
    starts.length === 2 && show(starts[0].white) === show(starts[1].white);
  return {
    parameters: { figures, choices },
    branch:
      starts.length === 1
        ? "처음 버튼이 하나"
        : same
          ? "다른 첫 버튼으로 같은 두 무리"
          : "첫 버튼에 따라 다른 두 무리",
    content: `가, 나, 다, 라 카드에 차례로 ${show(figures)}을 그렸다. 이 중 한 장을 기계 안에 숨겼다. 버튼은 ${show(choices)}뿐이다.\n\n숨긴 도형을 누른 버튼의 이름으로 부를 수 있으면 흰 불, 아니면 파란 불이 켜진다. 두 번 눌러 반드시 카드를 알아내는 방법을 (첫 버튼, 처음이 흰 불일 때 다음 버튼, 처음이 파란 불일 때 다음 버튼) 순서로 모두 쓰고, 그 이유를 설명하시오.`,
    answer,
    steps: [
      "한 도형에 여러 이름이 맞을 수 있으므로 버튼마다 어떤 카드에서 흰 불이 켜지는지 살핀다. 정사각형은 네 각이 직각이라 직사각형이고 네 변의 길이가 같아 마름모이기도 하다.",
      "직사각형과 마름모는 마주 보는 변이 두 쌍 모두 평행하여 평행사변형이다. 평행사변형은 평행한 변이 한 쌍 이상 있으므로 사다리꼴이기도 하다. 직사각형이면서 마름모이면 네 각이 직각이고 네 변의 길이가 같아 반드시 정사각형이다.",
      ...sets.map(
        ({ name, white, blue }) =>
          `${name} 버튼에서는 ${show(white)} 카드에 흰 불이 켜지고 ${show(blue)} 카드에 파란 불이 켜진다.`,
      ),
      "첫 불빛을 보고 난 뒤에는 한 번밖에 누를 수 없다. 불빛은 두 가지이므로 카드가 세 장만 남아도 그중 적어도 두 장은 같은 불빛을 낸다. 따라서 처음에 네 장이 두 장씩 나뉘어야 한다.",
      `${sets
        .filter((t) => t.white.length !== 2)
        .map(
          (t) =>
            `${t.name} 버튼은 ${t.white.length > 2 ? "흰" : "파란"} 불일 때 ${show(t.white.length > 2 ? t.white : t.blue)} 세 장이 남는다.`,
        )
        .join(
          " ",
        )} 따라서 처음에는 ${show(starts.map((t) => t.name))} 버튼만 가능하다.`,
      ...plans.flatMap((p) => p.steps),
      "첫 불빛으로 두 장만 남기고, 두 번째 버튼은 그중 한 장에서만 흰 불을 켠다. 따라서 두 번째가 흰 불이면 그 한 장, 파란 불이면 나머지 한 장으로 반드시 정해진다.",
      `따라서 가능한 방법은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `도형의 성질을 바탕으로 ${show(choices)} 버튼마다 해당하는 카드와 해당하지 않는 카드를 빠짐없이 나눈다.`,
        `${starts[0].name} 버튼을 누르면 ${show(starts[0].white)} 카드에 흰 불이 켜짐을 밝힌다.`,
        `${show(figures)}에 차례로 맞는 이름을 적은 뒤 ${show(choices)} 중 흰 불이 켜지는 버튼을 카드별로 표시한다.`,
        `가 카드의 ${figures[0]}도 ${broad.name}에 속하는데 이 버튼을 누르면 파란 불이 켜진다고 생각한다.`,
      ),
      mark(
        `한 번으로는 세 장을 구별할 수 없으므로 두 장씩 나누는 ${show(starts.map((t) => t.name))} 버튼만 처음에 쓸 수 있음을 설명한다.`,
        `${bad.name} 버튼을 먼저 누르면 ${show(bad.white.length === 3 ? bad.white : bad.blue)} 세 장을 구별하지 못할 수 있음을 찾는다.`,
        `불빛의 순서가 네 가지뿐이므로 첫 불빛이 같은 카드마다 둘째 불빛은 반드시 달라야 함을 설명한다.`,
        `${show(sets.filter((row) => row.white.length !== 2).map((row) => row.name))} 버튼도 한 장을 바로 알아내는 경우가 있으므로 처음에 써도 항상 성공한다고 본다.`,
      ),
      mark(
        `두 갈래에서 각각 남은 두 장을 가르는 버튼을 모두 찾고 $${answers.length}$가지 방법이 빠짐없이 가능함을 보인다.`,
        `${answers[0]}에서 모든 카드를 가려내지만 ${answers.at(-1)}까지는 확인하지 않는다.`,
        `세 버튼의 역할을 순서대로 정하고 네 카드가 만드는 불빛 두 개의 순서가 모두 다른지 대조한다.`,
        `${answers.at(-1)}의 마지막 자리에 첫 번째 버튼을 다시 써도 ${show(starts.at(-1)!.blue)} 카드를 구별할 수 있다고 본다.`,
      ),
    ],
  };
}

export const shapeGameFamily: ReasoningFamily = {
  id: "reasoning-g4-bridge-shape-game",
  grade: "초4",
  section: quadrilaterals,
  title: "두 번의 불빛으로 숨은 사각형 알아내기",
  difficulty: "심화중",
  insight:
    "여러 이름으로 부를 수 있는 사각형의 포함 관계를 확인하고 첫 불빛마다 두 장을 남겨야 하는 이유와 다음 버튼의 역할을 설명한다.",
  cases: games.map(game),
  solve(content, figure) {
    const [shapesText, buttonsText] = read(
      content,
      /^가, 나, 다, 라 카드에 차례로 ([가-힣 ]+(?:, [가-힣 ]+){3})을 그렸다\. 이 중 한 장을 기계 안에 숨겼다\. 버튼은 ([가-힣]+(?:, [가-힣]+){2,4})뿐이다\.\n\n숨긴 도형을 누른 버튼의 이름으로 부를 수 있으면 흰 불, 아니면 파란 불이 켜진다\. 두 번 눌러 반드시 카드를 알아내는 방법을 \(첫 버튼, 처음이 흰 불일 때 다음 버튼, 처음이 파란 불일 때 다음 버튼\) 순서로 모두 쓰고, 그 이유를 설명하시오\.$/,
      figure,
    );
    const figures = shapesText.split(", "),
      buttons = buttonsText.split(", ");
    const facts: Record<
      string,
      [rightAngles: boolean, sameSides: boolean, parallelPairs: number]
    > = {
      정사각형: [true, true, 2],
      "정사각형이 아닌 직사각형": [true, false, 2],
      "정사각형이 아닌 마름모": [false, true, 2],
      "직사각형도 마름모도 아닌 평행사변형": [false, false, 2],
      "평행한 변이 한 쌍뿐인 사다리꼴": [false, false, 1],
      "평행한 변이 없는 사각형": [false, false, 0],
    };
    check(
      new Set(figures).size === 4 && new Set(buttons).size === buttons.length,
    );
    const light = figures.map((s) => {
      const fact = facts[s];
      check(fact);
      const [right, equal, pairs] = fact;
      const tests: Record<string, boolean> = {
        정사각형: right && equal,
        직사각형: right,
        마름모: equal,
        평행사변형: pairs === 2,
        사다리꼴: pairs > 0,
      };
      check(buttons.every((n) => n in tests));
      return tests;
    });
    // Test all decision trees by the two actual lamps each card would
    // produce, without using the two-and-two criterion.
    const found: string[] = [];
    for (const start of buttons)
      for (const white of buttons)
        for (const blue of buttons) {
          const paths = light.map((row) =>
            row[start] ? (row[white] ? "ww" : "wb") : row[blue] ? "bw" : "bb",
          );
          if (new Set(paths).size === 4)
            found.push(`(${start}, ${white}, ${blue})`);
        }
    check(found.length);
    return found.join(", ");
  },
};
