import type { ReasoningCase } from "../types";
import {
  addition,
  capacity,
  mark,
  minus,
  plus,
  range,
  reach,
  read,
  times,
  tuple,
} from "./common";

type Given = readonly [
  red: number,
  blue: number,
  yellow: number,
  pours: number,
  smaller: boolean,
];
const trials: readonly Given[] = [
  [2, 2, 2, 6, true],
  [2, 3, 3, 8, true],
  [2, 4, 2, 8, true],
  [3, 2, 4, 9, true],
  [2, 3, 5, 9, true],
  [2, 5, 3, 9, true],
  [2, 4, 4, 8, true],
  [3, 3, 3, 8, true],
  [3, 2, 2, 7, false],
  [2, 3, 2, 7, false],
  [2, 2, 3, 7, false],
  [3, 4, 2, 9, false],
  [4, 3, 3, 10, false],
  [3, 5, 2, 10, false],
  [2, 2, 2, 7, false],
  [3, 3, 2, 9, false],
];

// A different physical set of cups refutes each failed condition. Select
// the sizes so even a deliberately weakened comparison misses by one cup.
function example([a, b, c, m, smaller]: Given, combined: boolean) {
  const gap = smaller ? a + b + c - m : m - a - b - c;
  const red = combined
    ? smaller
      ? a + gap + 3
      : b + gap + 2
    : smaller
      ? b + gap + 2
      : gap * 2 + c + 3;
  const blue = combined ? red - 1 : 2;
  const first = red * a + blue * b + c;
  const color = combined ? "빨강과 파랑을 합해" : "빨강을";
  const threshold = combined ? a + b : a;
  const bad = smaller ? threshold + 1 : threshold - 1;
  const strong = smaller && combined ? blue : red;
  const weak = !smaller && !combined ? blue : 1;
  const rest = m - bad;
  const second = strong * bad + weak * rest;
  const amounts = tuple([red, blue, 1]);
  const alternative = tuple([red + 1, combined ? blue + 1 : blue, 1]);
  const replace = smaller
    ? `그중 ${bad}번을 ${combined ? "파랑" : "빨강"}으로 세고 나머지 ${minus(m, bad)}번은 모두 노랑으로 센다. ${combined ? "빨강을 파랑으로 바꾸어도, " : ""}어느 컵을 노랑으로 바꾸어도 양이 늘지 않는다.`
    : `${combined ? "파랑을 모두 빨강으로 바꾼 뒤 빨강이" : "빨강이"} ${bad}번보다 적으면 다른 컵도 빨강으로 바꾸어 ${bad}번을 맞춘다. 나머지 ${minus(m, bad)}번은 모두 ${combined ? "노랑" : "파랑"}으로 센다. 이렇게 바꾸어도 양이 줄지 않는다.`;
  const compare = smaller ? "크다" : "작다";
  return {
    first,
    second,
    amounts,
    alternative,
    color,
    threshold,
    bad,
    setup: `둘째 통에 ${color} ${smaller ? `적어도 ${plus(threshold, 1)}번` : `많아야 ${minus(threshold, 1)}번`} 붓는 경우이다. 같은 작은 컵으로 재어 빨강, 파랑, 노랑에 각각 ${red}번, ${blue}번, $1$번 부으면 꼭 찬다고 하면 들이의 순서가 맞는다. 첫째 통에 부은 양을 작은 컵으로 세면 빨강으로 부은 양은 ${times(red, a)}번, 파랑은 ${times(blue, b)}번, 노랑은 ${times(1, c)}번으로 모두 ${addition([red * a, blue * b, c])}번이다.`,
    bound: `둘째 통의 양을 ${smaller ? "줄이는" : "늘리는"} 쪽으로만 바꾸어 비교한다. ${replace} 그래도 작은 컵으로 ${times(strong, bad)}번과 ${times(weak, rest)}번을 합한 ${plus(strong * bad, weak * rest)}번으로, 첫째 통의 ${first}번보다 ${smaller ? minus(second, first) : minus(first, second)}번 더 ${smaller ? "많다" : "적다"}. 실제 둘째 통의 들이도 첫째 통보다 ${compare}. 따라서 언제나 문제의 조건에 맞으려면 ${color} ${smaller ? "많아야" : "적어도"} ${threshold}번 부어야 한다.`,
  };
}

function enumerate([a, b, c, m, smaller]: Given) {
  const cutoff = a + b;
  const answers: string[] = [];
  const proof: string[] = [];
  const left = smaller ? 1 : a;
  const right = smaller ? a : m - 2;
  for (const x of range(left, right)) {
    const start = smaller ? 1 : Math.max(1, cutoff - x);
    const end = smaller ? cutoff - x : m - 1 - x;
    const reason = smaller
      ? `빨강을 ${x}번 부으면 파랑은 한 번부터 많아야 ${minus(cutoff, x)}번이다.`
      : `빨강을 ${x}번 부은 경우이다. ${x < cutoff ? `두 색을 합해 ${cutoff}번을 채우려면 파랑이 적어도 ${minus(cutoff, x)}번 필요하다.` : `빨강만으로 이미 ${cutoff}번을 채웠으므로 파랑은 한 번부터 가능하다.`} 노랑 한 번은 남겨야 하므로 파랑은 많아야 ${minus(m - 1, x)}번이다.`;
    const rows = range(start, end).map((y) => {
      const z = m - x - y;
      const row = tuple([x, y, z]);
      const match = x === a && y === b && z === c;
      if (!match) answers.push(row);
      return `파랑이 ${y}번이면 두 색을 합해 ${plus(x, y)}번, 노랑은 ${minus(m, x + y)}번이므로 ${row}이다.${match ? " 이 묶음은 첫째 통과 같아 뺀다." : ""}`;
    });
    proof.push([reason, ...rows].join(" "));
  }
  return {
    answer: answers.join(", "),
    proof,
    first: answers[0],
    last: answers.at(-1),
    count: answers.length,
  };
}

function make(given: Given): ReasoningCase {
  const [red, blue, yellow, pours, smaller] = given;
  const total = red + blue + yellow;
  const same = pours === total;
  const two = red + blue;
  const exact = tuple([red, blue, yellow]);
  const [larger, less] = smaller ? ["첫째", "둘째"] : ["둘째", "첫째"];
  const more = smaller ? total : pours,
    fewer = smaller ? pours : total;
  const redOnly = example(given, false),
    together = example(given, true);
  const side = smaller ? "많아야" : "적어도";
  const { answer, proof, first, last, count } = enumerate(given);
  const size = smaller ? "작은" : "큰";
  const exclusion = (test: ReturnType<typeof example>) =>
    mark(
      `작은 컵으로 잰 횟수가 ${test.amounts}일 때 첫째 통은 ${test.first}번이고, 둘째 통에 ${test.color} ${smaller ? "적어도" : "많아야"} ${test.bad}번 쓰면 ${smaller ? "적어도" : "많아야"} ${test.second}번이 됨을 보여 ${side} ${test.threshold}번이어야 함을 밝힌다.`,
      `작은 컵으로 잰 횟수를 ${test.amounts}로 하여 첫째 통의 양이 ${test.first}번임을 구한다.`,
      `세 컵의 들이를 같은 작은 컵으로 잰 횟수를 ${test.alternative}로 두고 둘째 통에서 ${test.color} ${smaller ? "적어도" : "많아야"} ${test.bad}번 쓰는 묶음을 모두 표로 만들어 한 묶음도 조건에 맞지 않음을 보인다.`,
      `${test.color} ${test.bad}번 써도 컵 크기 한 가지만 정해 맞으면 언제나 맞는다고 여긴다.`,
    );

  return {
    parameters: { red, blue, yellow, pours, smaller },
    branch: smaller
      ? same
        ? "같은 횟수로 더 작게"
        : "더 적게 부어 더 작게"
      : same
        ? "같은 횟수로 더 크게"
        : "더 많이 부어 더 크게",
    content: `빨간 컵, 파란 컵, 노란 컵 순으로 들이가 작아집니다. 두 통은 처음에 비어 있고 매번 컵을 가득 채워 물을 남김없이 붓습니다. 첫째 통은 빨강 ${red}번, 파랑 ${blue}번, 노랑 ${yellow}번으로 꼭 찼습니다. 둘째 통은 세 가지 컵을 모두 써서 총 ${pours}번 부으니 꼭 찼습니다. 컵의 들이가 이 순서만 지키면 언제나 둘째 통의 들이가 첫째 통보다 ${size} 경우를 찾습니다. 둘째 통에 부은 횟수를 빨강, 파랑, 노랑 순서로 묶어 모두 구하고, 그 이유를 써 보세요.`,
    answer,
    steps: [
      `첫째 통에 부은 횟수는 모두 ${addition([red, blue, yellow])}번이고 그중 빨강과 파랑은 ${plus(red, blue)}번이다. 두 통에 쓴 컵의 크기가 섞여 있으므로 전체 횟수만으로는 비교할 수 없다. 컵의 크기를 바꿔 한 번이라도 둘째 통이 더 ${smaller ? "커지면" : "작아지면"} 그 경우는 뺄 수 있다.`,
      redOnly.setup,
      redOnly.bound,
      together.setup,
      together.bound,
      `반대로 빨강은 ${side} ${red}번, 빨강과 파랑을 합해서는 ${side} ${two}번이라는 두 조건을 지킨 경우를 살핀다. ${less} 통에 부은 빨강 한 번마다 ${larger} 통에 부은 빨강 하나를 짝지을 수 있다. ${larger} 통이 빨강을 쓴 횟수가 더 적지 않기 때문이다.`,
      `양쪽에서 같은 횟수의 빨강을 짝지어 뺐으므로 남은 빨강과 파랑을 합친 횟수도 ${larger} 통 쪽이 더 적지 않다. 따라서 ${less} 통의 파랑에는 ${larger} 통의 남은 빨강이나 파랑을 하나씩 붙일 수 있다. 처음에 ${larger} 통에는 총 ${more}번, ${less} 통에는 총 ${fewer}번 부었고 같은 수만큼 짝을 지었으므로 ${less} 통의 노랑에도 ${larger} 통의 남은 컵을 하나씩 붙일 수 있다.`,
      `이렇게 짝지으면 어느 짝에서도 ${larger} 통에 부은 컵이 더 작지 않다. ${same ? `모두 같은 색끼리 짝이 되면 둘째 통의 횟수도 ${exact}이어서 두 통의 들이가 같다. 이것을 빼면 적어도 한 짝에서 ${larger} 통의 컵이 더 크므로 ${larger} 통의 들이가 반드시 더 크다.` : `게다가 ${larger} 통에는 ${minus(more, fewer)}번 부은 물이 더 남는다. 따라서 ${larger} 통의 들이가 반드시 더 크다.`}`,
      `세 가지 색을 모두 써야 하므로 각 색은 한 번씩은 들어간다. ${smaller ? `빨강은 한 번부터 ${red}번까지이다. 빨강과 파랑을 가장 많이 써도 노랑이 ${minus(pours, two)}번 남는다.` : `노랑 한 번을 빼면 빨강과 파랑은 많아야 ${minus(pours, 1)}번이다. 파랑도 적어도 한 번 써야 하므로 빨강은 ${red}번부터 ${minus(pours - 1, 1)}번까지이다.`}`,
      ...proof,
      `남긴 ${count}가지에는 세 색이 다 있고, 노랑은 늘 ${pours}번에서 앞의 두 색을 부은 횟수를 뺀 만큼이라서 합이 ${pours}번이다. 모두 두 조건을 지켜 ${larger} 통의 들이가 더 크다. 따라서 구하는 횟수는 ${answer}이다.`,
    ],
    methods: [
      exclusion(redOnly),
      exclusion(together),
      mark(
        `${less} 통의 빨강은 빨강과, 파랑은 남은 빨강이나 파랑과, 노랑은 나머지 컵과 짝지어 ${same ? `${exact}만 빼면 더 큰 컵이 적어도 한 짝에 있음` : `${larger} 통에 ${more - fewer}번 부을 양이 더 남음`}을 보인다.`,
        `빨강을 ${side} ${red}번 썼을 때 ${less} 통의 빨강에 모두 빨강을 짝지을 수 있음을 설명한다.`,
        `두 통에 부은 컵을 큰 순서로 ${more}개와 ${fewer}개 늘어놓고 각 자리에서 어느 쪽이 더 큰지 비교하여 ${same ? "적어도 한 자리에서 달라야 함" : "짝이 없는 컵이 더해짐"}을 보인다.`,
        same
          ? `${exact}도 두 조건을 지킨다는 이유만으로 남겨 두 통의 들이가 같은 경우를 넣는다.`
          : `횟수가 ${more}번으로 더 많다는 이유만으로 컵의 크기를 살피지 않고 들이가 더 크다고 한다.`,
      ),
      mark(
        `빨강과 파랑을 조건에 맞게 정하고 ${pours}번에서 뺀 횟수를 노랑으로 적어 ${first}부터 ${last}까지 ${count}가지를 빠짐없이 찾는다.`,
        `${first}에서 세 색의 횟수를 합하면 ${pours}번이며 두 조건을 지킴을 확인한다.`,
        `노랑을 한 번부터 바꾸어 가며 ${pours}번 중 남은 횟수를 빨강과 파랑으로 나누고 두 조건으로 걸러 ${count}가지를 찾는다.`,
        `세 색의 횟수가 ${last}일 때 붓는 순서를 바꾸면 다른 답이라고 중복하여 센다.`,
      ),
    ],
  };
}

export const guarantee = reach({
  id: "reasoning-g3-reach-guarantee",
  section: capacity,
  title: "세 가지 컵과 두 통",
  difficulty: "심화상",
  insight:
    "컵 크기의 순서만으로는 전체 횟수를 바로 비교할 수 없다. 서로 다른 크기의 컵으로 맞지 않는 경우를 가려내고 남은 모든 경우에 물의 양을 한 컵씩 짝지어 비교해야 한다.",
  cases: trials.map(make),
  solve(content, figure) {
    const [r, b, y, m, goal] = read(
      content,
      figure,
      /^빨간 컵, 파란 컵, 노란 컵 순으로 들이가 작아집니다\. 두 통은 처음에 비어 있고 매번 컵을 가득 채워 물을 남김없이 붓습니다\. 첫째 통은 빨강 \$([1-9])\$번, 파랑 \$([1-9])\$번, 노랑 \$([1-9])\$번으로 꼭 찼습니다\. 둘째 통은 세 가지 컵을 모두 써서 총 \$([3-9]|1[0-2])\$번 부으니 꼭 찼습니다\. 컵의 들이가 이 순서만 지키면 언제나 둘째 통의 들이가 첫째 통보다 (작은|큰) 경우를 찾습니다\. 둘째 통에 부은 횟수를 빨강, 파랑, 노랑 순서로 묶어 모두 구하고, 그 이유를 써 보세요\.$/,
    );
    const first = [+r, +b, +y];
    const second = +m;
    // Every ordered capacity triple is determined by three positive
    // increments (yellow, blue over yellow, red over blue). In a comparison
    // each increment's integer coefficient has magnitude at most N. Give
    // each one weight 2N+1 in turn. A negative coefficient then dominates
    // even two +N terms. Strict comparisons also reject three zero terms.
    const large =
      2 *
        Math.max(
          first.reduce((total, n) => total + n, 0),
          second,
        ) +
      1;
    const sizes = [
      [large + 2, 2, 1],
      [large + 2, large + 1, 1],
      [large + 2, large + 1, large],
    ];
    const answers: string[] = [];
    for (let red = 1; red < second; red++)
      for (let blue = 1; red + blue < second; blue++) {
        const other = [red, blue, second - red - blue];
        if (
          sizes.every((cups) => {
            const amount = (row: number[]) =>
              row.reduce((v, n, i) => v + n * cups[i], 0);
            return goal === "작은"
              ? amount(other) < amount(first)
              : amount(other) > amount(first);
          })
        )
          answers.push(tuple(other));
      }
    if (!answers.length) throw new Error("항상 조건에 맞는 묶음이 없습니다.");
    return answers.join(", ");
  },
});
