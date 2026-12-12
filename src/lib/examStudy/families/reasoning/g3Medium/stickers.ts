import type { ReasoningCase } from "../types";
import { mark, read, third } from "./common";

type Facts =
  | { cards: number; stickers: number; blank: number }
  | { cards: number; stickers: number; single: number }
  | { blue: number; yellow: number; single: number }
  | { blue: number; yellow: number; marked: number };

const facts: readonly Facts[] = [
  { cards: 15, stickers: 19, blank: 2 },
  { cards: 21, stickers: 22, blank: 5 },
  { cards: 23, stickers: 27, blank: 3 },
  { cards: 18, stickers: 17, blank: 6 },
  { cards: 18, stickers: 21, single: 11 },
  { cards: 20, stickers: 19, single: 7 },
  { cards: 25, stickers: 28, single: 12 },
  { cards: 16, stickers: 15, single: 9 },
  { blue: 12, yellow: 9, single: 11 },
  { blue: 9, yellow: 13, single: 8 },
  { blue: 15, yellow: 11, single: 14 },
  { blue: 8, yellow: 12, single: 12 },
  { blue: 11, yellow: 9, marked: 14 },
  { blue: 6, yellow: 12, marked: 14 },
  { blue: 14, yellow: 13, marked: 19 },
  { blue: 16, yellow: 7, marked: 18 },
];

function make(p: Facts): ReasoningCase {
  const combined = "cards" in p;
  const oneKnown = "single" in p;
  const total = combined ? p.stickers : p.blue + p.yellow;
  const marked =
    "blank" in p
      ? p.cards - p.blank
      : "marked" in p
        ? p.marked
        : (total + p.single) / 2;
  const both = total - marked;
  const single = marked - both;
  const extra = oneKnown ? total - p.single : total - marked;
  const given = combined
    ? `카드는 모두 $${p.cards}$장이고, 붙인 딱지는 두 색을 합해 $${p.stickers}$장입니다.`
    : `붙인 파란 딱지는 $${p.blue}$장, 노란 딱지는 $${p.yellow}$장입니다.`;
  const clue = oneKnown
    ? `딱지가 한 장만 붙은 카드는 $${p.single}$장입니다.`
    : "blank" in p
      ? `딱지가 없는 카드는 $${p.blank}$장입니다.`
      : `딱지가 붙은 카드는 모두 $${p.marked}$장입니다.`;
  const target = combined
    ? oneKnown
      ? "딱지가 없는 카드"
      : "딱지가 한 장만 붙은 카드"
    : oneKnown
      ? "정사각형이 아닌 직사각형 카드"
      : "노란 딱지만 붙은 카드";
  const other = combined
    ? oneKnown
      ? p.cards - marked
      : single
    : (oneKnown ? p.blue : p.yellow) - both;
  const answer = `정사각형 카드 $${both}$장, ${target} $${other}$장`;

  const finish = combined
    ? oneKnown
      ? `딱지가 붙은 카드는 $${single}+${both}=${marked}$장이므로 딱지가 없는 카드는 $${p.cards}-${marked}=${other}$장이다.`
      : `딱지가 붙은 $${marked}$장 중에서 정사각형 카드를 빼면 한 장만 붙은 카드는 $${marked}-${both}=${other}$장이다.`
    : oneKnown
      ? `직사각형 카드에는 모두 파란 딱지가 붙는다. 이 중 정사각형을 빼면 파란 딱지만 붙은 직사각형 카드는 $${p.blue}-${both}=${other}$장이다.`
      : `노란 딱지 중 $${both}$장은 정사각형 카드에 붙였다. 노란 딱지만 붙은 카드는 $${p.yellow}-${both}=${other}$장이다.`;
  const check = combined
    ? `카드는 딱지가 없는 것부터 차례로 $${p.cards - marked}+${single}+${both}=${p.cards}$장이다. 딱지는 정사각형에 $${both}\\times2=${2 * both}$장, 나머지 카드에 $${single}$장을 붙여 모두 $${both * 2}+${single}=${total}$장이므로 기록과 맞는다.`
    : `파란 딱지만 붙은 카드는 $${p.blue}-${both}=${p.blue - both}$장, 노란 딱지만 붙은 카드는 $${p.yellow}-${both}=${p.yellow - both}$장이다. ${
        oneKnown
          ? `한 장만 붙은 카드는 $${p.blue - both}+${p.yellow - both}=${single}$장`
          : `딱지가 붙은 카드는 $${p.blue - both}+${p.yellow - both}+${both}=${marked}$장`
      }으로 기록과 맞는다.`;
  return {
    parameters: p,
    branch: combined
      ? oneKnown
        ? "딱지가 한 장인 카드를 빼고 딱지가 없는 카드 찾기"
        : "딱지가 없는 카드를 빼고 한 장만 붙은 카드 찾기"
      : oneKnown
        ? "한 장씩 붙인 딱지를 빼고 직사각형 가르기"
        : "겹쳐 센 카드로 노란 딱지만 붙은 카드 찾기",
    content: `사각형 카드 중 직사각형에는 파란 딱지를 한 장씩, 네 변의 길이가 모두 같은 사각형에는 노란 딱지를 한 장씩 붙였습니다. ${given} ${clue} 정사각형 카드와 ${target}의 수를 각각 구하고, 두 색이 모두 붙는 도형의 성질을 이용하여 그 이유를 써 보세요.`,
    answer,
    steps: [
      "정사각형은 네 각이 모두 직각이므로 직사각형이기도 하다. 그래서 파란 딱지를 받고, 네 변의 길이도 같으므로 노란 딱지도 받는다.",
      "거꾸로 두 색이 모두 붙은 카드는 네 각이 모두 직각이고 네 변의 길이도 같으므로 반드시 정사각형이다. 따라서 두 장씩 붙은 카드만 세면 정사각형의 수를 알 수 있다.",
      ...(!combined
        ? [
            `두 색의 딱지 수를 합하면 $${p.blue}+${p.yellow}=${total}$장이다. 이때 정사각형 카드 한 장에는 딱지 두 장이 들어 있다.`,
          ]
        : []),
      ...(oneKnown
        ? [
            `한 장만 붙은 카드 $${single}$장에서 딱지를 한 장씩 떼면 $${total}-${single}=${extra}$장이 남는다. 남은 딱지는 모두 정사각형 카드에 붙어 있다.`,
            `정사각형 한 장에 두 장씩 붙어 있으므로 정사각형 카드는 $${extra}\\div2=${both}$장이다.`,
          ]
        : [
            "blank" in p
              ? `딱지가 없는 카드를 빼면 딱지가 붙은 카드는 $${p.cards}-${p.blank}=${marked}$장이다.`
              : `딱지가 붙은 $${marked}$장의 카드에서 한 장씩만 떼면 두 색이 모두 붙어 있던 카드에만 딱지가 한 장씩 남는다.`,
            `딱지가 붙은 카드마다 한 장씩 세고도 $${total}-${marked}=${both}$장이 더 있다. 정사각형 한 장마다 한 장씩 더 센 것이므로 정사각형 카드는 $${both}$장이다.`,
          ]),
      finish,
      check,
      `따라서 구하는 수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        "정사각형이 직사각형에도 속하며 두 색을 모두 받은 사각형이 꼭 정사각형인 이유를 두 성질로 설명한다.",
        "정사각형도 파란 딱지를 받는 이유를 네 직각으로 설명한다.",
        "사각형을 네 각이 직각인지와 네 변의 길이가 같은지에 따라 나누어 두 조건을 다 갖춘 자리에만 정사각형을 놓는다.",
        "정사각형은 직사각형에서 빼야 한다며 노란 딱지만 붙인다.",
      ),
      mark(
        oneKnown
          ? `한 장씩 붙인 $${single}$장을 빼고 남은 $${extra}$장을 두 장씩 묶어 $${both}$장을 구한다.`
          : `딱지가 붙은 $${marked}$장과 딱지 $${total}$장의 차가 정사각형 수 $${both}$인 이유를 쓴다.`,
        oneKnown
          ? `정사각형에 붙은 두 색의 딱지가 모두 $${extra}$장임을 구한다.`
          : `딱지를 받은 카드 $${marked}$장과 딱지 $${total}$장을 구별한다.`,
        oneKnown
          ? `정사각형 카드를 한 장씩 늘려 가며 두 장씩 붙인 딱지와 한 장씩 붙인 $${single}$장의 합이 $${total}$장이 될 때를 찾는다.`
          : `딱지 $${total}$장을 한 장씩 따로 놓고 서로 다른 두 색을 짝지을 때마다 필요한 카드 수가 하나씩 줄어 $${marked}$장이 됨을 보인다.`,
        oneKnown
          ? `나머지 딱지 $${extra}$장을 그대로 정사각형 카드 수라고 한다.`
          : `모든 카드를 두 번 센 것으로 보고 $${total}$장을 똑같이 둘로 나눈다.`,
      ),
      mark(
        `${target}가 $${other}$장인 근거를 쓰고 카드 수와 딱지 수가 맞는지 확인한다.`,
        combined
          ? `정사각형과 나머지를 나누어 카드 수의 합 $${p.cards}$장을 확인한다.`
          : `파란 딱지 $${p.blue}$장 중 정사각형에 붙인 수와 나머지를 구분한다.`,
        combined
          ? `딱지가 하나도 없는 카드, 한 장 붙은 카드, 두 장 붙은 카드를 그려 전체 $${p.cards}$장을 맞춘다.`
          : `두 색을 함께 붙인 $${both}$장을 먼저 그린 뒤 색별로 남은 딱지를 각각 새 카드에 한 장씩 붙인다.`,
        combined
          ? "딱지가 없는 카드도 한 장씩 붙인 카드에 포함한다."
          : `정사각형 $${both}$장을 한쪽 색에서만 빼고 다른 색을 셀 때는 또 센다.`,
      ),
    ],
  };
}

export const stickersFamily = third({
  id: "reasoning-g3-square-stickers",
  title: "두 색 딱지를 모두 받는 사각형",
  section: "1-2-5 정사각형 알아보기",
  insight:
    "정사각형도 직사각형임을 이용한다. 카드와 딱지가 서로 다른 수를 세는 까닭을 찾아 한 번 센 카드와 두 번 센 카드를 구분한다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [cards, stickers, blue, yellow, single, blank, marked, target] = read(
      content,
      /^사각형 카드 중 직사각형에는 파란 딱지를 한 장씩, 네 변의 길이가 모두 같은 사각형에는 노란 딱지를 한 장씩 붙였습니다\. (?:카드는 모두 \$([1-9]\d?)\$장이고, 붙인 딱지는 두 색을 합해 \$([1-9]\d?)\$장입니다|붙인 파란 딱지는 \$([1-9]\d?)\$장, 노란 딱지는 \$([1-9]\d?)\$장입니다)\. (?:딱지가 한 장만 붙은 카드는 \$([1-9]\d?)\$장입니다|딱지가 없는 카드는 \$([1-9]\d?)\$장입니다|딱지가 붙은 카드는 모두 \$([1-9]\d?)\$장입니다)\. 정사각형 카드와 (딱지가 없는 카드|딱지가 한 장만 붙은 카드|정사각형이 아닌 직사각형 카드|노란 딱지만 붙은 카드)의 수를 각각 구하고, 두 색이 모두 붙는 도형의 성질을 이용하여 그 이유를 써 보세요\.$/,
      figure,
    );
    const results: string[] = [];
    // Assign possible card populations and recount their stickers.
    if (cards) {
      if (
        marked ||
        target !== (single ? "딱지가 없는 카드" : "딱지가 한 장만 붙은 카드")
      )
        throw new Error("카드 조건이 다릅니다.");
      for (let none = 0; none <= Number(cards); none++) {
        for (let one = 0; one + none <= Number(cards); one++) {
          const squares = Number(cards) - none - one;
          if (
            (blank && none !== Number(blank)) ||
            (single && one !== Number(single)) ||
            one + 2 * squares !== Number(stickers)
          )
            continue;
          results.push(
            `정사각형 카드 $${squares}$장, ${target} $${single ? none : one}$장`,
          );
        }
      }
    } else {
      if (
        blank ||
        target !==
          (single ? "정사각형이 아닌 직사각형 카드" : "노란 딱지만 붙은 카드")
      )
        throw new Error("색별 조건이 다릅니다.");
      for (let justBlue = 0; justBlue <= Number(blue); justBlue++) {
        const squares = Number(blue) - justBlue;
        const justYellow = Number(yellow) - squares;
        if (
          justYellow < 0 ||
          (single && justBlue + justYellow !== Number(single)) ||
          (marked && justBlue + justYellow + squares !== Number(marked))
        )
          continue;
        results.push(
          `정사각형 카드 $${squares}$장, ${target} $${single ? justBlue : justYellow}$장`,
        );
      }
    }
    if (results.length !== 1)
      throw new Error("정사각형 수가 정해지지 않습니다.");
    return results[0];
  },
});
