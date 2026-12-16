import { intBetween, pick } from "@/lib/elementary/rng";
import { chart, readChart } from "../reasoning/m1Statistics/charts";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "도수분포다각형";
const tex = String.raw;
const widths = [4, 6, 8, 10, 12];

export const M1_FREQUENCY_POLYGON_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "frequency-polygon-max-disjoint-symmetric-pairs",
    title: "계급값의 합이 같은 짝을 가장 많이 만들기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\,\text{쌍}`,
    figure: "elem-1",
    basis:
      "도수분포다각형에서 계급값을 읽어 합이 같은 계급끼리 대응시키고, 도수가 작은 쪽과 가운데 계급의 두 명 묶음으로 최댓값을 정한다.",
    make(rng) {
      const width = pick(rng, widths);
      const outerSmall = intBetween(rng, 2, 6);
      const innerSmall = intBetween(rng, 2, 6);
      const outerDifference = intBetween(rng, 3, 5);
      const innerDifference = intBetween(rng, 3, 5);
      const outerLarge = outerSmall + outerDifference;
      const innerLarge = innerSmall + innerDifference;
      const outerOnLeft = intBetween(rng, 0, 1) === 0;
      const innerOnLeft = intBetween(rng, 0, 1) === 0;
      const middle = pick(
        rng,
        [3, 4, 5, 6, 7].filter(
          (count) =>
            count !==
            Math.floor((count + outerDifference + innerDifference) / 2),
        ),
      );
      const [first, fifth] = outerOnLeft
        ? [outerLarge, outerSmall]
        : [outerSmall, outerLarge];
      const [second, fourth] = innerOnLeft
        ? [innerLarge, innerSmall]
        : [innerSmall, innerLarge];
      const center = (7 * width) / 2;
      const pairedMiddle = Math.floor(middle / 2);
      const crossPairs = outerSmall + innerSmall;
      const answer = crossPairs + pairedMiddle;
      const total = first + second + middle + fourth + fifth;
      return {
        parameters: { width, first, second, middle, fourth, fifth },
        figureSpec: chart("freqPolygon", width, [
          first,
          second,
          middle,
          fourth,
          fifth,
        ]),
        stem: tex`그림은 학생들의 독서 시간을 나타낸 도수분포다각형이다. 두 학생이 속한 계급의 계급값을 더하면 $${2 * center}$분이 되는 학생끼리 짝을 지으려고 한다. 학생 한 명은 한 쌍에만 들어갈 수 있고, 조건에 맞으면 같은 계급의 서로 다른 두 학생도 짝을 지을 수 있다. 만들 수 있는 쌍의 수는 최대 몇 쌍인가?`,
        answer,
        distractors: [
          crossPairs,
          crossPairs + middle,
          Math.floor(total / 2),
          outerLarge + innerLarge + pairedMiddle,
        ],
        solution: tex`도수분포다각형에서 각 계급의 가운데에 찍은 점은 가로로 계급값을, 세로로 도수를 나타낸다. 가로축 위의 양 끝점은 도수를 $0$으로 놓아 선을 마무리한 점이다. 실제 다섯 계급의 계급값은 왼쪽부터 $${center - 2 * width}$, $${center - width}$, $${center}$, $${center + width}$, $${center + 2 * width}$분이다. 합이 $${2 * center}$분이 되려면 첫째와 다섯째 계급에서 한 명씩, 둘째와 넷째 계급에서 한 명씩, 또는 셋째 계급에서 두 명을 골라야 한다.

첫째와 다섯째 계급의 도수는 $${first}$명과 $${fifth}$명이므로 더 적은 쪽의 학생마다 한 명씩 짝을 지으면 최대 $${outerSmall}$쌍을 만들 수 있다. 같은 이유로 도수가 $${second}$명과 $${fourth}$명인 둘째와 넷째 계급에서는 최대 $${innerSmall}$쌍을 만들 수 있다. 셋째 계급에서는 한 쌍에 두 명씩 들어가므로 $${middle}=2\times${pairedMiddle}+${middle % 2}$에서 최대 $${pairedMiddle}$쌍이다.

세 경우에 쓰이는 계급이 서로 겹치지 않으므로 각각의 최댓값을 동시에 이루는 짝짓기가 가능하다. 따라서 전체 최대 쌍의 수는 $${outerSmall}+${innerSmall}+${pairedMiddle}=${answer}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const { width, values } = readChart(
        figure ?? undefined,
        "freqPolygon",
        5,
      );
      const [target] = readNumbers(stem, /계급값을 더하면 \$(\d+)\$분/);
      const waiting = new Map<number, number>();
      let pairs = 0;
      values.forEach((count, index) => {
        const center = (index + 1.5) * width;
        const complement = target - center;
        for (let student = 0; student < count; student++) {
          const partners = waiting.get(complement) ?? 0;
          if (partners > 0) {
            waiting.set(complement, partners - 1);
            pairs++;
          } else {
            waiting.set(center, (waiting.get(center) ?? 0) + 1);
          }
        }
      });
      return pairs;
    },
  }),
  nativeNumericChoice({
    key: "frequency-polygon-count-rank-trims",
    title: "양끝에서 같은 수를 빼고 남는 계급으로 제외 인원 범위 찾기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\,\text{가지}`,
    figure: "elem-1",
    basis:
      "작은 값부터와 큰 값부터 각각 읽은 누적 도수에서 경계를 정하고, 둘째부터 넷째 계급만 남기는 제외 인원의 공통 범위를 찾는다.",
    make(rng) {
      const width = pick(rng, widths);
      const smallerEnd = intBetween(rng, 3, 6);
      const endDifference = intBetween(rng, 2, 3);
      const largerEnd = smallerEnd + endDifference;
      const answer = intBetween(rng, 3, 6);
      const upperDifference = endDifference + 1;
      const middle = intBetween(rng, 3, 11);
      const values = [
        smallerEnd,
        endDifference + answer,
        middle,
        answer + upperDifference,
        largerEnd,
      ];
      if (intBetween(rng, 0, 1) === 1) values.reverse();
      const [first, second, , fourth, fifth] = values;
      const lower = largerEnd;
      const upper = largerEnd + answer - 1;
      return {
        parameters: { width, first, second, middle, fourth, fifth },
        figureSpec: chart("freqPolygon", width, values),
        stem: tex`그림은 학생들의 운동 시간을 나타낸 도수분포다각형이다. 운동 시간이 가장 짧은 학생부터 $k$명, 가장 긴 학생부터도 $k$명을 제외한다. 원래 계급 구분을 그대로 쓰면 남은 자료가 있는 계급은 왼쪽에서 둘째, 셋째, 넷째뿐이며 세 계급에는 각각 자료가 남아 있다. 가능한 양의 정수 $k$는 몇 가지인가?`,
        answer,
        distractors: [
          answer - 1,
          answer + 1,
          answer + endDifference,
          answer + upperDifference,
        ],
        solution: tex`도수분포다각형에서 가로축 위의 양 끝점은 선을 마무리하기 위한 도수 $0$인 점이다. 그 사이에 있는 다섯 점을 왼쪽부터 읽으면 실제 계급의 도수는 $${first}$명, $${second}$명, $${middle}$명, $${fourth}$명, $${fifth}$명이다.

운동 시간이 가장 짧은 쪽에서 제외할 때 첫째 계급을 모두 없애려면 $${first}$명 이상 제외해야 한다. 첫째와 둘째 계급을 합한 $${first}+${second}=${first + second}$명까지 제외하면 둘째 계급도 사라지므로 이 수보다 적게 제외해야 한다. 따라서 짧은 쪽의 조건은 $${first}\le k<${first + second}$이다. 긴 쪽도 같은 원리로 다섯째 계급의 $${fifth}$명은 모두 제외하고, 넷째와 다섯째 계급을 합한 $${fourth}+${fifth}=${fourth + fifth}$명보다는 적게 제외해야 한다. 따라서 $${fifth}\le k<${fourth + fifth}$이다.

두 범위에 모두 들어가는 정수는 $${lower}$ 이상 $${upper}$ 이하이다. 이 범위에서는 둘째와 넷째 계급에 학생이 남고 그 사이의 셋째 계급도 그대로 남는다. 따라서 가능한 $k$는 $${upper}-${lower}+1=${answer}$가지이다.`,
      };
    },
    solve(_stem, _choices, figure) {
      const { values } = readChart(figure ?? undefined, "freqPolygon", 5);
      const labels = values.flatMap((count, index) =>
        Array.from({ length: count }, () => index),
      );
      let possible = 0;
      for (let k = 1; 2 * k < labels.length; k++) {
        if (labels[k] === 1 && labels[labels.length - 1 - k] === 3) possible++;
      }
      return possible;
    },
  }),
];
