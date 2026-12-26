import {
  m,
  r,
  seg,
  mark,
  secondMark,
  need,
  type Case,
  type ReasoningFamily,
} from "./shared";
const lead = m` $${r("ABCD")}$에서 $${seg("AB")}=${seg("BC")}$이다.`;
const direct = m`평행사변형${lead} 마름모가 되는 조건을 그대로 인용하지 않고, 이 평행사변형이 마름모임을 변의 길이를 비교하여 설명하시오.`;
const other = m`사각형${lead} 다음 중 한 가지 조건을 추가하려 한다. ㉠ $${seg("AB")}=${seg("CD")}$   ㉡ 두 대각선이 서로를 이등분한다. 사각형이 반드시 마름모가 되는 조건을 모두 고르시오. 고른 조건은 그 이유를 증명하고 나머지 조건에는 반례를 들어 설명하시오.`;
const chain = m`${seg("AB")}=${seg("BC")}=${seg("CD")}=${seg("DA")}`;
const opposite = m`$${seg("AB")}=${seg("CD")}$, $${seg("BC")}=${seg("DA")}$`;
const first: Case = {
  parameters: { given: "평행사변형" },
  branch: "두 쌍의 대변으로 증명",
  content: direct,
  answerError:
    "마주 보는 변 한 쌍을 빠뜨려 네 변의 길이가 같다는 결론이 드러나지 않았다.",
  answer: m`$${chain}$이므로 마름모이다.`,
  steps: [
    m`평행사변형은 두 쌍의 대변의 길이가 각각 같다.`,
    m`따라서 ${opposite}이다.`,
    m`주어진 $${seg("AB")}=${seg("BC")}$에서 $${seg("BC")}$를 길이가 같은 $${seg("DA")}$로 바꾸면 $${seg("AB")}=${seg("DA")}$이다.`,
    m`또 $${seg("AB")}=${seg("CD")}$이므로 $${chain}$이다.`,
    "네 변의 길이가 모두 같은 사각형이므로 마름모이다.",
  ],
  methods: [
    mark(
      m`평행사변형에서 ${opposite}임을 쓴다.`,
      "두 쌍 가운데 한 쌍만 바르게 썼다.",
      "대각선을 그어 두 삼각형의 합동으로 대변을 비교해도 만점이다.",
      "마주 보는 변과 이웃하는 변을 혼동했다.",
    ),
    secondMark(
      m`주어진 등식으로 두 쌍을 연결하여 $${chain}$임을 보이고 정의를 적용한다.`,
      "세 변의 길이까지만 비교했다.",
      "한 변의 길이를 문자로 놓고 나머지 세 변을 그 문자로 나타내도 만점이다.",
      "이웃한 변끼리 같다는 조건을 쓰지 않고 네 변이 같다고 했다.",
    ),
  ],
};
const second: Case = {
  parameters: { given: "일반 사각형", choices: ["대변 한 쌍", "서로 이등분"] },
  branch: "충분한 조건과 반례",
  content: other,
  answerError: "세 변만 같은 경우까지 마름모가 된다고 골랐다.",
  answer: "㉡만 충분하다.",
  steps: [
    "㉡이면 두 대각선이 서로를 이등분하므로 평행사변형이다.",
    m`따라서 ${opposite}이다.`,
    m`$${seg("AB")}=${seg("BC")}$이므로 $${chain}$이 되어 마름모이다.`,
    m`㉠을 더하면 $${seg("AB")}=${seg("BC")}=${seg("CD")}$이지만 $${seg("DA")}$의 길이가 다를 수 있다.`,
    m`정육각형의 연속한 네 꼭짓점을 차례로 $${r("A")}$, $${r("B")}$, $${r("C")}$, $${r("D")}$로 잡는다.`,
    m`중심과 각 꼭짓점을 이으면 정삼각형 여섯 개가 생긴다. $${seg("DA")}$는 중심을 지나 한 변의 두 배이므로 ㉡만 충분하다.`,
  ],
  methods: [
    mark(
      m`㉡에서 평행사변형을 판정하고 대변과 이웃한 변을 비교하여 $${chain}$임을 보인다.`,
      "평행사변형인 이유만 옳게 밝혔다.",
      "대각선의 교점에서 마주 보는 두 삼각형씩 합동임을 보여도 만점이다.",
      "대각선이 서로를 이등분하면 항상 수직이라고 했다.",
    ),
    secondMark(
      m`㉠에서 $${seg("DA")}$의 길이가 다를 수 있음을 실제 사각형으로 보인다.`,
      "남은 한 변을 짚었으나 반례를 구성하지 못했다.",
      "세 변만 길이가 같은 등변사다리꼴을 그려 길이를 확인해도 만점이다.",
      "세 변이 같다는 사실만으로 남은 변도 같다고 했다.",
    ),
  ],
};
export const sides: ReasoningFamily = {
  id: "reasoning-m2-gap4-rhombus-sides",
  grade: "중2",
  section: "직사각형, 마름모, 정사각형",
  title: "이웃한 두 변에서 네 변으로 이어지는 조건",
  difficulty: "응용",
  geometryPoints: "ABCD",
  directSelectionOnly: true,
  insight:
    "두 쌍의 대변이 각각 같을 때 이웃한 두 변의 등식이 네 변을 하나로 잇는다. 대변 한 쌍만 같으면 마지막 변이 남는다.",
  cases: [first, second],
  solve(c, f) {
    need(!f && (c === direct || c === other));
    // 평행사변형은 대변끼리 묶인다. 추가 등식으로 같은 길이가 되는 변을 모은다.
    const edges = ["AB", "BC", "CD", "DA"];
    const same = new Set(edges.slice(0, 2));
    for (const [u, v] of [
      [0, 2],
      [1, 3],
    ] as const)
      if (same.has(edges[u]!)) same.add(edges[v]!);
    need(same.size === 4);
    if (c === direct)
      return `$${[...same].map(seg).join("=")}$이므로 마름모이다.`;
    // 정육각형에서 처음 네 점이 만드는 세 짧은 변과 한 긴 변을 대조한다.
    const chord = (n: number) => 2 * Math.sin((n * Math.PI) / 6);
    need(chord(3) > chord(1));
    return "㉡만 충분하다.";
  },
  methodEvidence(c) {
    return c === direct ? [[opposite], [chain]] : [[chain], [seg("DA")]];
  },
};
