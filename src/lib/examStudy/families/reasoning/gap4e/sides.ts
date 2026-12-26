import {
  m,
  r,
  seg,
  mark,
  proofMark,
  need,
  type Case,
  type ReasoningFamily,
} from "./shared";
const lead = m` $${r("ABCD")}$에서 $${seg("AB")}=${seg("BC")}$이다.`;
const direct = m`평행사변형${lead} 평행사변형의 성질과 마름모의 정의를 이용하여 사각형 $${r("ABCD")}$가 마름모인 까닭을 설명하시오.`;
const other = m`사각형${lead} 다음 두 조건을 하나씩 따로 적용할 때 사각형 $${r("ABCD")}$가 반드시 마름모가 되는 조건을 모두 고르시오.
㉠ $${seg("AB")}=${seg("CD")}$
㉡ 두 대각선이 서로를 이등분한다.
고른 조건은 그 까닭을 증명하고, 고르지 않은 조건은 반례를 들어 설명하시오.`;
const chain = m`${seg("AB")}=${seg("BC")}=${seg("CD")}=${seg("DA")}`;
const opposite = m`$${seg("AB")}=${seg("CD")}$, $${seg("BC")}=${seg("DA")}$`;
const first: Case = {
  parameters: { given: "평행사변형", proof: "마름모의 정의" },
  branch: "두 쌍의 대변으로 증명",
  content: direct,
  answerError:
    "마주 보는 변 한 쌍을 빠뜨려 네 변의 길이가 같다는 결론이 드러나지 않았다.",
  answer: m`$${chain}$이므로 마름모이다.`,
  steps: [
    m`평행사변형은 마주 보는 변의 길이가 두 쌍 모두 같다.`,
    m`따라서 ${opposite}이다.`,
    m`주어진 $${seg("AB")}=${seg("BC")}$에서 양쪽은 각각 마주 보는 변 $${seg("CD")}$, $${seg("DA")}$와도 길이가 같다.`,
    m`따라서 $${chain}$이다.`,
    "네 변의 길이가 모두 같은 사각형이므로 마름모이다.",
  ],
  methods: [
    mark(
      m`평행사변형의 성질로 ${opposite}임을 밝힌다.`,
      "대변 한 쌍의 길이만 비교했다.",
      "대각선을 그어 두 삼각형의 합동으로 대변을 비교해도 이 항목 $2$점이다.",
      "마주 보는 변과 이웃하는 변을 혼동했다.",
    ),
    proofMark(
      m`주어진 등식으로 두 쌍을 이어 $${chain}$임을 보이고 마름모의 정의를 쓴다.`,
      "길이 관계를 잇는 추론과 정의 적용 중 하나만 했다.",
      "한 변의 길이를 문자로 놓고 나머지도 그 문자로 나타내어 정의를 써도 이 항목 $2$점이다.",
      "이웃한 변끼리 같다는 조건을 쓰지 않고 네 변이 같다고 했다.",
    ),
  ],
};
const second: Case = {
  parameters: {
    given: "일반 사각형",
    check: "조건별 반례",
    choices: ["대변 한 쌍", "서로 이등분"],
  },
  branch: "충분한 조건과 반례",
  content: other,
  answerError: "세 변만 같은 경우까지 마름모가 된다고 골랐다.",
  answer: "㉡만 충분하다.",
  steps: [
    "㉡이면 두 대각선이 서로를 이등분하므로 평행사변형이다.",
    m`따라서 ${opposite}이다.`,
    m`$${seg("AB")}=${seg("BC")}$이므로 $${chain}$가 되어 마름모이다.`,
    m`㉠으로는 $${seg("AB")}=${seg("BC")}=${seg("CD")}$만 얻는다. $${seg("DA")}$의 길이는 다를 수 있다.`,
    m`정육각형의 연속한 네 꼭짓점을 차례로 $${r("A")}$, $${r("B")}$, $${r("C")}$, $${r("D")}$로 잡는다.`,
    m`중심을 여섯 꼭짓점과 이으면 꼭짓각이 $360^{\circ}\div6=60^{\circ}$인 이등변삼각형 여섯 개가 생겨 모두 정삼각형이다. $${seg("DA")}$는 한 변의 두 배다.`,
  ],
  methods: [
    mark(
      m`㉡에서 평행사변형을 판정하고 대변과 이웃한 변을 비교하여 $${chain}$임을 보인다.`,
      "평행사변형인 이유만 옳게 밝혔다.",
      m`교점에서 마주 보는 두 삼각형씩 합동임을 보인 뒤 두 쌍의 대변 길이와 $${seg("AB")}=${seg("BC")}$로 네 변이 같음을 밝혀도 이 항목 $2$점이다.`,
      "대각선이 서로를 이등분하면 항상 수직이라고 했다.",
    ),
    proofMark(
      m`㉠에서 $${seg("DA")}$의 길이가 다를 수 있음을 실제 사각형으로 보인다.`,
      "남은 한 변을 짚었으나 반례를 구성하지 못했다.",
      m`합동인 정삼각형 세 개를 붙여 윗변 $${seg("BC")}$가 밑변 $${seg("AD")}$의 절반인 등변사다리꼴을 만들어도 이 항목 $2$점이다.`,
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
