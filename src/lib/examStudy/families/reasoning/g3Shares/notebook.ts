import type { ReasoningCase } from "../types";
import {
  divide,
  fraction,
  mark,
  minus,
  mixed,
  mixedNumbers,
  n,
  plus,
  range,
  read,
  requireGivens,
  shares,
  times,
} from "./common";

type Facts = readonly [used: number, written: number, correct: number];
const notebooks: readonly Facts[] = [
  [4, 18, 14],
  [5, 17, 11],
  [6, 25, 13],
  [7, 33, 29],
  [8, 28, 25],
  [8, 49, 37],
  [9, 39, 27],
  [9, 46, 41],
  [2, 9, 15],
  [2, 11, 19],
  [3, 13, 21],
  [6, 33, 53],
  [5, 18, 26],
  [5, 31, 41],
  [8, 32, 41],
  [9, 29, 37],
];

function make([used, written, correct]: Facts): ReasoningCase {
  const limit = Math.floor((written - 1) / used);
  const larger = correct > written;
  const answers: string[] = [];
  const rejected: string[] = [];
  const proof = range(1, limit).map((w) => {
    const part = written - used * w;
    const first = `자연수 부분이 ${w}이면 잘못 계산한 곱은 ${times(used, w)}이다. 따라서 분수 부분의 분자는 ${minus(written, used * w)}이다.`;
    const rest = correct - part;
    if (rest <= 0)
      return `${first} 이것만으로도 바른 분자 ${correct}${rest === 0 ? "와 같다" : "보다 크다"}. 자연수 부분에서 온 조각도 있어야 하므로 이 경우는 안 된다.`;
    const d = Math.floor(rest / w);
    const split = `${first} 바르게 셌을 때 자연수 부분은 ${minus(correct, part)}조각이다.`;
    if (rest < w)
      return `${split} 한 묶음에 한 조각씩만 있어도 ${times(1, w)}조각이 필요한데 이보다 적으므로 불가능하다.`;
    if (rest % w)
      return `${split} 한 묶음에 ${d}조각씩이면 ${times(d, w)}조각이고 ${minus(rest, d * w)}조각이 남는다. ${plus(d, 1)}조각씩이면 ${times(d + 1, w)}조각으로 너무 많아 똑같이 나눌 수 없다.`;
    const groups = `${split} 한 묶음이 ${divide(rest, w)}조각이므로 분모는 ${d}이다.`;
    if (part >= d) {
      rejected.push(fraction(part, d));
      return `${groups} 분수 부분 ${fraction(part, d)}은 분자가 분모${part === d ? "와 같으므로" : "보다 크므로"} 진분수가 아니다.`;
    }
    const value = mixed(w, part, d);
    answers.push(value);
    return `${groups} ${n(`${part}<${d}`)}이므로 ${value}은 대분수이다. 실제로 잘못 구한 분자는 ${plus(used * w, part)}이고, 바르게 구하면 ${times(d, w)}조각에 ${part}조각을 보태 ${plus(d * w, part)}이므로 가분수는 ${fraction(correct, d)}이다.`;
  });
  const answer = answers.join(", ");
  return {
    parameters: { used, written, correct },
    branch: larger ? "본래 분모가 더 큰 경우" : "본래 분모가 더 작은 경우",
    content: `대분수를 가분수로 바꿀 때 유나는 자연수 부분에 분모 대신 ${used}를 곱하고 분수 부분의 분자를 더해 ${written}을 얻었습니다. 바르게 구한 가분수의 분자는 ${correct}입니다. 처음 대분수로 가능한 수를 모두 구하고 다른 수는 안 되는 이유를 설명하세요.`,
    answer,
    steps: [
      `대분수에는 자연수 부분과 진분수 부분이 있다. 자연수 부분은 적어도 $1$이고, 분수 부분의 분자는 $1$부터 분모보다 하나 작은 수까지만 될 수 있다.`,
      `한 묶음이 전체 하나이므로 한 묶음에는 분모만큼의 조각이 있다. 가분수의 분자는 자연수 부분을 이 묶음으로 세어 얻은 조각 수에 진분수의 조각 수를 더한 값이다. 유나는 한 묶음을 ${used}조각으로 잘못 세었다.`,
      `두 번 모두 같은 수를 더했는데 바른 결과 ${correct}가 잘못 구한 ${written}보다 ${larger ? "크" : "작"}다. 따라서 실제 한 묶음의 조각 수인 분모는 ${used}보다 ${larger ? "크" : "작"}다.`,
      `유나가 구한 곱은 많아야 ${minus(written, 1)}이다. 자연수 부분이 ${limit}이면 ${times(used, limit)}이고 ${plus(limit, 1)}부터는 ${times(used, limit + 1)}로 이 한계를 넘는다. 따라서 자연수 부분을 $1$부터 ${limit}까지 차례로 살핀다.`,
      `유나가 쓴 ${written}에서 잘못 계산한 곱을 빼면 진분수의 분자가 남는다. 바른 분자 ${correct}에서도 그 수를 빼면 자연수 부분에 해당하는 조각 수가 남으므로 이를 자연수 부분만큼 똑같이 나누면 분모를 알 수 있다.`,
      ...proof,
      `두 기록이 맞고 분수 부분이 진분수인 경우만 남기면 처음 대분수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `잘못 구한 곱이 ${written - 1}을 넘지 못하는 까닭과 자연수 부분이 ${limit}까지임을 설명한다.`,
        `유나가 더한 진분수의 분자는 적어도 $1$임을 밝힌다.`,
        `${written}에서 ${used}씩 빼며 한 조각이라도 남는 마지막 횟수까지 확인한다.`,
        `자연수 부분이 ${limit + 1}이어도 분수 부분의 분자가 남는다고 본다.`,
      ),
      mark(
        `자연수 부분마다 ${written}에서 유나의 곱을 빼고 남은 수를 ${correct}에서도 뺀 뒤 같은 묶음으로 나누어 분모를 구한다.`,
        `분모가 ${used}보다 ${larger ? "커야" : "작아야"} 하는 까닭을 설명한다.`,
        `두 분자 ${written}과 ${correct}의 차가 자연수 부분의 묶음마다 똑같이 생기므로 그 차를 묶음 수로 나누어 ${used}에서 얼마를 고칠지 구한다.`,
        `잘못 곱한 ${used}를 처음 대분수의 분모로 그대로 쓴다.`,
      ),
      mark(
        `${rejected[0]}처럼 진분수가 아닌 부분을 제외하고 ${answers.length}가지가 두 분자 기록을 모두 만족함을 확인한다.`,
        `${answers[0]}의 분수 부분이 진분수임을 확인한다.`,
        `바른 분자 ${correct}를 구한 분모만큼씩 묶어 처음의 자연수 부분과 남는 조각 수가 나오는지 확인한다.`,
        `분자 계산만 맞는다고 ${rejected[0]}을 대분수의 분수 부분으로 인정한다.`,
      ),
    ],
  };
}

export const notebook = shares({
  id: "reasoning-g3-shares-notebook",
  section: mixedNumbers,
  difficulty: "심화중",
  title: "유나의 공책에 남은 두 수",
  insight:
    "잘못된 계산과 바른 계산에서 그대로 더한 수가 같다. 두 계산이 맞아도 분수 부분이 진분수여야 한다는 조건을 따로 확인해야 한다.",
  cases: notebooks.map(make),
  solve(content, figure) {
    const [k, b, c] = read(
      content,
      figure,
      /^대분수를 가분수로 바꿀 때 유나는 자연수 부분에 분모 대신 \$([2-9])\$(?:을|를) 곱하고 분수 부분의 분자를 더해 \$([1-9]\d?)\$(?:을|를) 얻었습니다\. 바르게 구한 가분수의 분자는 \$([1-9]\d?)\$입니다\. 처음 대분수로 가능한 수를 모두 구하고 다른 수는 안 되는 이유를 설명하세요\.$/,
    ).map(Number);
    requireGivens(c !== b);
    // Start with the correct improper numerator, try all denominators
    // and regroup by repeated removal. No guess at the whole portion.
    const found: { w: number; value: string }[] = [];
    for (let d = 2; d < c; d++) {
      let left = c,
        w = 0;
      while (left >= d) {
        left -= d;
        w++;
      }
      if (left > 0 && left + w * k === b)
        found.push({ w, value: mixed(w, left, d) });
    }
    requireGivens(found.length > 0);
    return found
      .sort((a, b) => a.w - b.w)
      .map((v) => v.value)
      .join(", ");
  },
});
