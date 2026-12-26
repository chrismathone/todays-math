import {
  m,
  mark,
  secondMark,
  numbers,
  need,
  type Case,
  type ReasoningFamily,
} from "./shared";
const lead =
  "가, 나, 다를 포함한 서로 다른 학생 $#$명이 한 줄로 선다. 가, 나, 다 중 서로 이웃한 두 사람이 정확히 한 쌍인 줄만 세려고 한다.";
const error = m`${lead} 수현이는 이웃할 두 사람을 골라 한 묶음으로 정했다. 묶음 안과 밖의 순서를 모두 고려하여 줄을 세운 다음 셋이 연달아 선 줄의 수를 한 번 뺐다. 이 셈이 틀린 까닭을 한 가지 배열로 보이고, 바른 경우의 수를 구하는 과정을 설명하시오.`;
const compare = m`${lead} 이웃한 한 쌍이 첫째와 둘째 자리에 서는 경우와 셋째와 넷째 자리에 서는 경우를 각각 세고, 두 결과가 다른 까닭을 설명하시오.`;
const first: Case = {
  parameters: { n: 5, exclude: "세 명 연속" },
  branch: "중복을 고치는 횟수",
  content: error.replace("#", "5"),
  answerError: "셋이 연달아 선 줄을 한 번씩 남긴 값을 답했다.",
  answer: "세 사람이 연달아 선 줄은 두 번 빼야 한다. 모두 $72$가지이다.",
  steps: [
    "나머지 두 학생을 각각 ‘라’와 ‘마’라고 부른다. 가, 나, 다, 라, 마 순으로 서면 가와 나를 묶든 나와 다를 묶든 같은 줄이다.",
    "세 사람이 연달아 선 줄은 이렇게 두 번씩 세었으므로 한 번만 빼면 한 번씩 남는다.",
    m`붙을 두 사람과 순서를 정하는 방법은 $3\times2$가지이고 묶음과 나머지 세 사람을 한 줄로 세우면 $6\times4\times3\times2\times1=144$가지이다.`,
    m`세 사람을 한 묶음으로 만들면 묶음 안의 순서와 묶음을 포함한 셋의 순서를 각각 정하므로 $(3\times2\times1)\times(3\times2\times1)=36$가지이다.`,
    m`이 줄을 두 번씩 빼야 하므로 $144-2\times36=72$가지이다.`,
  ],
  methods: [
    mark(
      "한 줄에서 이웃한 쌍 두 개를 짚고 두 번씩 세었으므로 모두 빼야 함을 밝힌다.",
      "실제 배열에서 두 쌍을 찾았으나 남는 횟수를 밝히지 않았다.",
      "세 사람 중 가운데 선 사람이 양옆과 각각 짝을 이룬다고 예를 들어도 이 항목 $2$점이다.",
      "한 줄이 두 번 나오면 한 번만 남겼다.",
    ),
    secondMark(
      "묶음으로 센 $144$가지와 세 사람이 연달아 선 $36$가지를 구하고 중복을 바로잡는다.",
      "한 쌍을 묶어 센 값만 옳다.",
      "제시한 셈의 오류를 보인 뒤 라와 마 사이와 양 끝의 서로 다른 빈자리에 한 쌍과 한 사람을 따로 놓아도 이 항목 $2$점이다.",
      "묶음 안의 두 사람의 순서를 고정했다.",
    ),
  ],
};
const second: Case = {
  parameters: { n: 8, starts: [1, 3], compare: "금지된 자리" },
  branch: "고정한 두 자리의 위치",
  content: compare.replace("#", "8"),
  answerError: "두 위치에서 구한 경우의 수의 순서를 바꾸어 썼다.",
  answer: "맨 앞은 $3600$가지, 셋째와 넷째는 $2880$가지이다.",
  steps: [
    m`붙어 설 두 사람을 순서대로 고르는 방법은 $3\times2=6$가지이다.`,
    "둘이 맨 앞에 서면 세 사람 중 남은 한 사람은 셋째 자리를 피해야 하므로 넷째부터 여덟째까지 $5$자리 중 하나에 선다.",
    "셋째와 넷째에 붙어 서면 둘째와 다섯째를 피해야 하므로 첫째, 여섯째, 일곱째, 여덟째의 $4$자리가 남는다.",
    m`어느 쪽이든 나머지 다섯 사람을 빈자리에 세우는 방법은 $5\times4\times3\times2\times1=120$가지이다.`,
    m`따라서 맨 앞은 $6\times5\times120=3600$가지, 셋째와 넷째는 $6\times4\times120=2880$가지이다.`,
    "셋 중 남은 한 사람은 한 쌍이 맨 앞이면 바로 뒤 한 자리만 피한다. 셋째와 넷째에 붙어 서면 바로 앞과 뒤를 모두 피해야 한다.",
  ],
  methods: [
    mark(
      "맨 앞에서는 남은 한 사람이 설 곳이 $5$자리, 셋째와 넷째에서는 $4$자리인 이유를 설명한다.",
      "두 배치 중 하나에서만 피할 자리를 정확히 밝혔다.",
      "각 자리 번호를 나열하여 붙는 쌍이 더 생기지 않음을 확인해도 이 항목 $2$점이다.",
      "셋째와 넷째에 붙어 설 때 한쪽만 피했다.",
    ),
    secondMark(
      m`붙는 두 사람을 순서대로 정하는 $3\times2=6$가지와 나머지 다섯 사람을 세우는 $5\times4\times3\times2\times1=120$가지를 모두 반영한다.`,
      "두 사람을 고르는 방법과 다섯 사람을 배열하는 방법 중 하나만 반영했다.",
      "가, 나, 다의 자리와 순서를 먼저 정한 뒤 나머지를 배열해도 이 항목 $2$점이다.",
      "붙을 두 사람을 고른 뒤 두 사람이 자리를 바꾸는 경우를 빠뜨렸다.",
    ),
  ],
};
// 세 사람이 차지할 세 자리를 왼쪽부터 고른다. 이웃한 간격이 하나인 자리만 남긴다.
function count(c: string) {
  const fixed = c.includes("넷째 자리에");
  const [n] = numbers(c, fixed ? compare : error) as [number];
  need(n >= 5 && n <= 8 && (!fixed || n >= 6));
  const starts = Array<number>(n).fill(0);
  for (let a = 1; a <= n; a++)
    for (let b = a + 1; b <= n; b++)
      for (let d = b + 1; d <= n; d++) {
        if ((b - a === 1) === (d - b === 1)) continue;
        const k = b - a === 1 ? a : b;
        starts[k]!++;
      }
  let orders = 6;
  for (let i = 2; i <= n - 3; i++) orders *= i;
  return {
    fixed,
    front: starts[1]! * orders,
    middle: starts[3]! * orders,
    total: starts.reduce((s, x) => s + x, 0) * orders,
  };
}
export const neighbors: ReasoningFamily = {
  id: "reasoning-m2-gap4-one-neighbor-pair",
  grade: "중2",
  section: "여러 가지 경우의 수",
  title: "세 사람 중 한 쌍만 붙을 때 중복과 자리 제한",
  difficulty: "심화하",
  directSelectionOnly: true,
  insight:
    "셋이 나란히 서면 이웃한 쌍은 둘이다. 붙는 두 자리를 먼저 잡았다면 남은 한 사람이 양옆에 오는 경우를 제외한다.",
  cases: [first, second],
  solve(c, f) {
    need(!f);
    const { fixed, front, middle, total } = count(c);
    return fixed
      ? `맨 앞은 $${front}$가지, 셋째와 넷째는 $${middle}$가지이다.`
      : `세 사람이 연달아 선 줄은 두 번 빼야 한다. 모두 $${total}$가지이다.`;
  },
  methodEvidence(c) {
    return count(c).fixed
      ? [
          ["$5$자리", "$4$자리"],
          ["=6$가지", "=120$가지"],
        ]
      : [["두 번씩"], ["144", "36"]];
  },
};
