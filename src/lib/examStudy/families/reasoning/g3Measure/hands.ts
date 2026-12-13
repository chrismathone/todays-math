import type { ReasoningCase } from "../types";
import {
  cm,
  estimate,
  mark,
  measure,
  minus,
  plus,
  read,
  times,
} from "./common";

type Estimates = readonly [
  sua: number,
  suaCount: number,
  jun: number,
  junCount: number,
  small: number,
  large: number,
];
const desks: readonly Estimates[] = [
  [16, 4, 12, 6, 2, 6],
  [14, 8, 16, 6, 7, 9],
  [11, 6, 12, 7, 7, 11],
  [14, 8, 13, 7, 8, 13],
  [12, 6, 14, 6, 5, 7],
  [14, 7, 12, 7, 2, 12],
  [18, 6, 14, 9, 4, 14],
  [18, 5, 15, 5, 6, 9],
  [12, 7, 13, 6, 7, 13],
  [14, 6, 13, 7, 6, 13],
  [13, 9, 18, 6, 4, 13],
  [15, 4, 12, 6, 3, 15],
  [14, 7, 15, 6, 7, 15],
  [15, 7, 14, 8, 8, 15],
  [17, 9, 18, 8, 8, 17],
  [12, 6, 16, 5, 10, 18],
];
const pairing = (length: number, who: string) => `${cm(length)}일 때 ${who}`;

function make([
  sua,
  suaCount,
  jun,
  junCount,
  small,
  large,
]: Estimates): ReasoningCase {
  const a = sua * suaCount,
    b = jun * junCount;
  const [short, long, lower, upper] =
    a < b
      ? ([a, b, "수아", "준우"] as const)
      : ([b, a, "준우", "수아"] as const);
  const gap = long - short;
  const between = gap === small + large;
  const first = between ? short + small : short - small;
  const last = between ? long - small : long + small;
  const answer = `${pairing(first, lower)}, ${pairing(last, upper)}`;
  const shortCalc = between ? plus(short, small) : minus(short, small);
  const longCalc = between ? minus(long, small) : plus(long, small);
  return {
    parameters: { sua, suaCount, jun, junCount, small, large },
    branch: between ? "두 어림값 사이에 두 길이" : "두 어림값 바깥에 한 길이씩",
    content: `한 뼘이 ${cm(sua)}인 수아는 책상 길이를 약 ${suaCount}뼘, 한 뼘이 ${cm(jun)}인 준우는 약 ${junCount}뼘으로 어림했습니다. 각자의 한 뼘을 그 횟수만큼 이은 길이가 어림값입니다. 두 아이가 어림값과 실제 길이의 차를 하나씩 쓴 쪽지에 이름 없이 ${cm(small)}, ${cm(large)}만 적혀 있습니다. 가능한 실제 길이와 그때 더 가깝게 어림한 아이를 짝지어 모두 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      "두 아이의 한 뼘 길이가 다르므로 뼘 수만으로는 어림값을 비교할 수 없다. 각자의 한 뼘 길이를 어림한 뼘 수만큼 이어서 같은 단위로 나타낸다.",
      `$\\mathrm{cm}$ 단위로 수아의 어림값은 ${times(sua, suaCount)}, 준우의 어림값은 ${times(jun, junCount)}이다. ${lower}의 어림값이 작고 두 어림값의 차이는 ${minus(long, short)}이다.`,
      `실제 길이가 두 어림값 사이에 있으면 작은 값부터 실제 길이까지, 실제 길이부터 큰 값까지의 두 차이를 합하면 된다. 그러면 두 어림값의 차이는 ${plus(small, large)}이어야 한다.`,
      `실제 길이가 두 값보다 작거나 두 값보다 크면 실제 길이에서 먼 쪽 어림값까지 가려면 가까운 어림값을 지나야 한다. 이때 두 어림값의 차이는 큰 차이에서 작은 차이를 뺀 ${minus(large, small)}이어야 한다. 두 차이가 모두 0보다 크므로 실제 길이가 어림값과 같을 수는 없다.`,
      `두 계산 중 ${between ? "합" : "뺄셈의 결과"}만 ${gap}와 같다. 따라서 실제 길이는 ${between ? "두 어림값 사이에 있다" : "두 어림값보다 작거나 두 어림값보다 크다"}. ${between ? "작은 값보다는 크고 큰 값보다는 작다." : "작은 값보다 작을 때는 작은 값에, 큰 값보다 클 때는 큰 값에 더 가깝다."} 더 가까운 어림값과는 반드시 ${small}만큼 차이가 난다.`,
      `작은 값 ${short}에 가까우면 실제 길이는 ${shortCalc}이다. 작은 값과는 ${between ? minus(first, short) : minus(short, first)}, 큰 값과는 ${minus(long, first)}만큼 차이가 나므로 ${lower}의 어림값이 더 가깝다.`,
      `큰 값 ${long}에 가까우면 실제 길이는 ${longCalc}이다. 작은 값과는 ${minus(last, short)}, 큰 값과는 ${between ? minus(long, last) : minus(last, long)}만큼 차이가 나므로 ${upper}의 어림값이 더 가깝다.`,
      `두 경우 모두 쪽지에 적힌 차이와 맞고, 두 아이 중 한 사람의 어림값이 더 가까워야 하므로 다른 경우는 없다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `뼘 수가 가리키는 길이 ${cm(a)}, ${cm(b)}를 구하고 서로 ${cm(gap)}만큼 차이가 난다고 설명한다.`,
        `수아의 한 뼘 길이를 ${suaCount}번 이어 ${cm(a)}를 구한다.`,
        `수아는 ${cm(sua)}씩, 준우는 ${cm(jun)}씩 뛰어 세어 어림값을 구한 뒤 작은 값에 ${cm(gap)}를 더하면 큰 값이 됨을 보인다.`,
        `뼘 수 ${suaCount}와 ${junCount}만으로 두 길이를 비교한다.`,
      ),
      mark(
        `실제 길이가 두 값 사이에 있을 때의 합 ${cm(small + large)}와 바깥에 있을 때의 차 ${cm(large - small)} 중 ${cm(gap)}에 맞는 것만 고른다.`,
        `두 어림값 사이에 있을 때는 차이를 더해 ${cm(small + large)}와 비교한다고 설명한다.`,
        `수아의 어림값 ${cm(a)}에 ${cm(small)}, ${cm(large)}를 각각 더하거나 빼고 다른 차이가 준우의 기록과 맞는지 따진다.`,
        between
          ? `실제 길이를 두 어림값보다 작게 두고 ${cm(large - small)}가 ${cm(gap)}와 다른 점을 놓친다.`
          : `두 차이를 항상 더해야 한다고 여겨 ${cm(small + large)}만 보고 답이 없다고 결론짓는다.`,
      ),
      mark(
        `${cm(first)}와 ${cm(last)}에서 각각 두 차이를 구하여 가까운 아이가 차례로 ${lower}, ${upper}임을 보인다.`,
        `${cm(first)}일 때 ${lower}의 차이가 ${cm(small)}임을 확인한다.`,
        `먼 쪽과 ${cm(large)}만큼 차이가 나게 두 길이를 먼저 만든 뒤 가까운 쪽과 ${cm(small)}만큼 차이가 나는지 확인한다.`,
        `작은 어림값을 말한 ${lower}가 꼭 더 가깝다고 여겨 ${cm(last)}인 경우를 버린다.`,
      ),
    ],
  };
}
export const hands = measure({
  id: "reasoning-g3-measure-hands",
  section: estimate,
  difficulty: "심화중",
  title: "책상 길이를 어림한 두 친구",
  insight:
    "뼘을 길이로 바꾼 뒤 두 어림값 사이에 실제 길이가 있는지부터 밝혀야 한다. 각 차이가 누구의 것인지에 따라 가능한 실제 길이가 달라진다.",
  cases: desks.map(make),
  solve(content, figure) {
    const [w, a, h, b, x, y] = read(
      content,
      figure,
      /^한 뼘이 \$([1-9]\d)\\,\\mathrm\{cm\}\$인 수아는 책상 길이를 약 \$([1-9])\$뼘, 한 뼘이 \$([1-9]\d)\\,\\mathrm\{cm\}\$인 준우는 약 \$([1-9])\$뼘으로 어림했습니다\. 각자의 한 뼘을 그 횟수만큼 이은 길이가 어림값입니다\. 두 아이가 어림값과 실제 길이의 차를 하나씩 쓴 쪽지에 이름 없이 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$만 적혀 있습니다\. 가능한 실제 길이와 그때 더 가깝게 어림한 아이를 짝지어 모두 구하고, 까닭을 써 보세요\.$/,
    ).map(Number);
    if (x === y) throw Error("뼘과 차이의 기록을 확인하세요.");
    // Any candidate differs from the first whole-cm estimate by one of
    // the two whole-cm gaps. No unstated rounding assumption is needed.
    const answers: string[] = [];
    for (let length = 1; length <= w * a + Math.max(x, y); length++) {
      const left = Math.abs(w * a - length),
        right = Math.abs(h * b - length);
      if ((left === x && right === y) || (left === y && right === x))
        answers.push(pairing(length, left < right ? "수아" : "준우"));
    }
    if (!answers.length) throw Error("두 차이가 맞지 않습니다.");
    return answers.join(", ");
  },
});
