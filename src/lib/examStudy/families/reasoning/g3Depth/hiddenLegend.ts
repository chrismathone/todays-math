import type { ReasoningCase } from "../types";
import { bigMark, line, smallMark, type Row } from "./pictograph";
import { minus, only, plus, range, times } from "./shared";

type Legend = readonly [
  stories: Row,
  science: Row,
  total: number,
  more: "동화책" | "과학책",
];
const records: readonly Legend[] = [
  [[1, 4], [2, 2], 48, "동화책"],
  [[2, 1], [1, 3], 31, "과학책"],
  [[2, 1], [1, 5], 36, "과학책"],
  [[1, 5], [2, 3], 67, "동화책"],
  [[1, 6], [2, 3], 54, "동화책"],
  [[2, 2], [1, 6], 59, "과학책"],
  [[2, 2], [1, 7], 48, "과학책"],
  [[1, 5], [3, 1], 34, "동화책"],
  [[1, 6], [3, 2], 80, "동화책"],
  [[5, 2], [1, 7], 96, "과학책"],
  [[3, 1], [1, 7], 60, "과학책"],
  [[1, 5], [2, 2], 52, "동화책"],
  [[2, 4], [3, 1], 40, "동화책"],
  [[5, 1], [2, 6], 35, "과학책"],
  [[4, 1], [2, 5], 72, "과학책"],
  [[3, 5], [5, 1], 94, "동화책"],
];

function make([stories, science, total, more]: Legend): ReasoningCase {
  const big = stories[0] + science[0],
    small = stories[1] + science[1];
  const maxSmall = Math.floor((total - big) / (big + small));
  const tooMany = maxSmall + 1;
  const lowerBig = (tooMany + 1) * big,
    lowerSmall = tooMany * small;
  const attempts = range(1, maxSmall).map((y) => {
    const rest = total - y * small,
      x = Math.floor(rest / big);
    const count = ([a, b]: Row) => a * x + b * y;
    return {
      y,
      x,
      rest,
      whole: big * x === rest,
      story: count(stories),
      fact: count(science),
    };
  });
  const possible = attempts.filter((t) => t.whole);
  const winner = only(
    possible.filter((t) =>
      more === "동화책" ? t.story > t.fact : t.story < t.fact,
    ),
  );
  const { x, y, story, fact } = winner;
  const wrong = possible.find((t) => t !== winner)!;
  const equal = possible.some((t) => t.story === t.fact);
  const answer = `큰 그림 ${x}권, 작은 그림 ${y}권`;
  const proof = ([a, b]: Row, p: number, q: number) =>
    `${times(p, a)}, ${times(q, b)}이므로 ${plus(p * a, q * b)}권`;
  return {
    parameters: { stories, science, total, more },
    branch: equal ? "reject-tie" : "reject-reversal",
    content: `빌린 책을 나타낸 그림그래프에서 동화책 줄은 ${line(stories)}, 과학책 줄은 ${line(science)}입니다. 같은 그림은 어느 줄에서나 같은 권수를 나타냅니다. 큰 그림 ${bigMark} 한 개는 작은 그림 ${smallMark} 한 개보다 많은 권수를 나타냅니다. 두 줄의 합계는 ${total}권이고 ${more}을 더 많이 빌렸습니다. 큰 그림과 작은 그림 한 개가 각각 몇 권을 나타내는지 구하고 답이 하나뿐인 까닭을 설명하세요.`,
    answer,
    steps: [
      `두 줄에서 같은 모양의 그림 한 개가 나타내는 권수가 같으므로 그림을 크기별로 모아 합계와 비교할 수 있다. 큰 그림은 ${plus(stories[0], science[0])}개, 작은 그림은 ${plus(stories[1], science[1])}개이다.`,
      `작은 그림 하나가 0권이면 큰 그림이 더 적은 ${more} 줄의 권수가 더 많을 수 없다. 작은 그림 하나가 ${tooMany}권이라면 큰 그림 하나는 적어도 ${plus(tooMany, 1)}권이다. 그러면 큰 그림만 ${times(tooMany + 1, big)}권 이상이고 작은 그림은 ${times(tooMany, small)}권이다. 합치면 적어도 ${plus(lowerBig, lowerSmall)}권으로 ${total}권을 넘는다. 작은 그림 하나의 값은 1권부터 ${maxSmall}권까지만 살핀다.`,
      `두 줄의 합계에서 작은 그림들이 나타내는 권수를 빼고 남은 권수를 큰 그림 ${big}개에 똑같이 나누어야 한다. 큰 그림 한 개의 값은 작은 그림 한 개의 값보다 커야 한다.`,
      ...attempts.map((t) => {
        const start = `작은 그림 하나가 ${t.y}권이면 작은 그림 전체는 ${times(t.y, small)}권이고 ${minus(total, t.y * small)}권이 남는다.`;
        if (!t.whole)
          return `${start} ${times(t.x, big)}은 모자라고 ${times(t.x + 1, big)}은 많으므로 똑같이 나눌 수 없다.`;
        return `${start} ${times(t.x, big)}이므로 큰 그림 하나는 ${t.x}권이다. 동화책은 ${proof(stories, t.x, t.y)}, 과학책은 ${proof(science, t.x, t.y)}이다. ${t.story === t.fact ? "두 줄이 같아 제외한다." : t === winner ? `${more}이 더 많아 조건에 맞는다.` : `${more}이 더 적어 제외한다.`}`;
      }),
      `남은 한 가지에서 ${x}권은 ${y}권보다 많고 두 줄의 합은 ${plus(story, fact)}권이다. ${more}이 더 많다는 조건도 맞으므로 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `큰 그림 ${big}개와 작은 그림 ${small}개를 세어 작은 그림 하나로 나타낼 수 있는 권수가 1부터 ${maxSmall}까지인 까닭을 보인다.`,
        partial: `두 줄을 합쳐 큰 그림 ${big}개와 작은 그림 ${small}개를 정확히 센다.`,
        alternative: `큰 그림의 값을 2권부터 늘려 가며 작은 그림 ${small}개를 한 권씩으로 보아도 합계가 ${total}권을 넘으면 멈춘다.`,
        error: `그림의 크기가 달라도 모두 같은 값으로 보고 두 줄의 그림 수만 비교한다.`,
      },
      {
        full: `합계 ${total}권과 그림의 크기 조건을 만족하는 짝을 빠짐없이 구해 큰 그림, 작은 그림 순으로 ${possible.map((t) => `$(${t.x}, ${t.y})$`).join(", ")}임을 보인다.`,
        partial: `작은 그림 하나를 ${y}권으로 두고 큰 그림 전체가 ${total - y * small}권임을 구한다.`,
        alternative: `큰 그림 하나의 값마다 작은 그림 하나의 값을 한 권부터 큰 그림보다 한 권 적을 때까지 바꾸며 합계를 계산한다.`,
        error: `동화책과 과학책에서 같은 그림 한 개의 값을 다르게 정하고 합만 ${total}권으로 맞춘다.`,
      },
      {
        full: `각 후보로 두 줄을 따로 읽어 동화책 ${story}권, 과학책 ${fact}권일 때만 ${more}이 더 많음을 확인한다.`,
        partial: `큰 그림 ${x}권, 작은 그림 ${y}권으로 두 줄을 읽되 다른 후보가 안 되는 까닭을 밝히지 못한다.`,
        alternative: `두 줄에서 똑같이 있는 그림을 하나씩 짝지어 지우고 남은 그림의 권수로 각 후보에서 어느 쪽이 더 많은지 비교한다.`,
        error: `합만 맞는 큰 그림 ${wrong.x}권, 작은 그림 ${wrong.y}권도 답에 넣어 동화책 ${wrong.story}권과 과학책 ${wrong.fact}권을 비교하지 않는다.`,
      },
    ],
  };
}
export const legendCases = records.map(make);
