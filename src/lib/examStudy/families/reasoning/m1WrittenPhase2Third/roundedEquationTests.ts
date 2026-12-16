import { mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

const hundredths = (n: number) => (n / 100).toFixed(2);
const tenths = (n: number) => (n / 10).toFixed(1);
const rounded = (n: number) => Math.floor((n + 5) / 10);
const values = (ns: readonly number[]) =>
  ns.map((n) => `$${hundredths(n)}$`).join(", ");
const conclusion = (first: number[], second: number[], root: number) =>
  `가 방식 ${values(first)}, 나 방식 ${values(second)}, 실제 해 $x=${hundredths(root)}$`;

// Each triple gives the common value's hundredths digit, then the offsets
// where only separate rounding passes and only difference rounding passes.
const records = [
  [0, -7, 4],
  [1, 5, -4],
  [2, -8, 2],
  [3, 5, 1],
  [6, -5, -1],
  [7, 8, -2],
  [8, -6, 4],
  [9, 6, -3],
] as const;

function make(
  root: number,
  base: number,
  [digit, onlyA, onlyB]: (typeof records)[number],
): ReasoningCase {
  const common = base + digit;
  const a = common - 2 * root;
  const b = common - root;
  const inputs = [root + onlyA, root + onlyB, root].sort((x, y) => x - y);
  const first = [root + onlyA, root].sort((x, y) => x - y);
  const second = [root + onlyB, root].sort((x, y) => x - y);
  const answer = conclusion(first, second, root);
  return {
    parameters: { a, b, inputs },
    branch:
      onlyA < 0
        ? "가 방식만 통과하는 후보가 해보다 작음"
        : "가 방식만 통과하는 후보가 해보다 큼",
    content: `방정식 $2x+${hundredths(a)}=x+${hundredths(b)}$의 해를 찾기 위해 후보 ${values(inputs)}를 검사한다. 가 방식은 좌변과 우변을 각각 반올림하여 소수 첫째 자리까지 나타낸 뒤 두 값이 같으면 통과시킨다. 나 방식은 두 변의 정확한 값 중 큰 값에서 작은 값을 뺀 뒤, 그 차를 반올림하여 소수 첫째 자리까지 나타낸 값이 $0.0$이면 통과시킨다. 각 방식에서 통과하는 후보를 모두 구하고 실제 해를 판정하여 그 이유를 설명하시오.`,
    answer,
    steps: [
      "등식의 해는 대입한 양변의 정확한 값이 같은 수이다. 가 방식에서는 먼저 양변을 따로 반올림하고, 나 방식에서는 정확한 두 값의 차를 먼저 구한다.",
      ...inputs.map((x) => {
        const l = 2 * x + a;
        const r = x + b;
        const difference = Math.abs(l - r);
        return `$x=${hundredths(x)}$에서 좌변은 $2\\times${hundredths(x)}+${hundredths(a)}=${hundredths(l)}$, 우변은 $${hundredths(x)}+${hundredths(b)}=${hundredths(r)}$이다. 가 방식의 두 값은 $${tenths(rounded(l))}$와 $${tenths(rounded(r))}$이므로 ${rounded(l) === rounded(r) ? "통과한다" : "통과하지 못한다"}. 나 방식에서 차는 $${hundredths(Math.max(l, r))}-${hundredths(Math.min(l, r))}=${hundredths(difference)}$이고 반올림하면 $${tenths(rounded(difference))}$이므로 ${rounded(difference) === 0 ? "통과한다" : "통과하지 못한다"}.`;
      }),
      `가 방식에 통과하는 후보는 ${values(first)}이고, 나 방식에 통과하는 후보는 ${values(second)}이다. 두 방법의 통과 목록은 서로 다르다. 반올림하기 전의 양변이 $${hundredths(common)}$으로 같은 후보는 $${hundredths(root)}$ 하나이므로 실제 해는 $x=${hundredths(root)}$이다.`,
    ],
    methods: [
      mark(
        "세 후보에서 좌변과 우변의 정확한 값을 각각 계산했다.",
        "한 후보의 좌변과 우변의 정확한 값을 모두 계산했다.",
        "두 식을 모두 백분의 일 단위의 정수 개수로 바꾸어 계산하고 소수로 되돌렸다.",
        "입력값이나 상수항을 먼저 반올림한 후 양변을 계산했다.",
      ),
      mark(
        `양변을 따로 반올림한 값의 같음을 비교하여 가 방식에서 ${values(first)}만 통과한다고 판단했다.`,
        "한 후보에서 양변을 각각 반올림하고 통과 여부를 바르게 판단했다.",
        "두 값의 소수 둘째 자리에서 각각 올림과 버림을 표시하고 같은 눈금에 놓이는지 판정했다.",
        "양변의 정확한 값의 차를 구해 반올림한 것으로 가 방식의 통과 여부를 판단했다.",
      ),
      mark(
        `반올림하기 전의 두 값에서 차를 구하여 나 방식에서 ${values(second)}만 통과한다고 판단했다.`,
        "한 후보에서 정확한 차를 구하고 그 차를 반올림했다.",
        "두 값의 차가 $0.05$ 미만일 때만 반올림하면 $0.0$이 되는 점을 이용했다.",
        "양변을 각각 반올림하고 그 뒤에 뺀 값으로 나 방식의 통과 여부를 판단했다.",
      ),
      mark(
        `$x=${hundredths(root)}$만 정확한 양변 값이 같으며 다른 두 후보는 어림한 결과만 통과함을 설명했다.`,
        "반올림한 값이 아니라 정확한 양변의 값이 같아야 해라는 기준을 밝혔다.",
        "좌변과 우변에서 공통인 $x$를 제외하고 남은 값이 같아지는 후보를 찾아 원래 등식에 확인했다.",
        "두 방식 중 하나만 통과한 후보도 해로 적었다.",
      ),
    ],
  };
}

export const roundedEquationTests = medium({
  id: "reasoning-m1-phase2-rounded-equation-tests",
  section: "방정식과 그 해",
  directSelectionOnly: true,
  prerequisites: ["m1-03-01-c3", "e5-2-1-6-c1", "e4-2-3-7-c1"],
  title: "반올림 순서가 다른 두 검사와 방정식의 해",
  insight:
    "두 수를 각각 반올림한 결과의 같음과 정확한 차를 반올림한 결과가 영인 경우를 구분한다. 두 검사의 통과 여부와 무관하게 원래 등식은 정확한 값으로 판정한다.",
  cases: [
    [76, 250],
    [143, 410],
    [208, 570],
  ].flatMap(([root, base]) =>
    records.map((record) => make(root, base, record)),
  ),
  solve(content, figure) {
    const [a, b, ...candidates] = read(
      content,
      figure,
      /^방정식 \$2x\+(\d+\.\d{2})=x\+(\d+\.\d{2})\$의 해를 찾기 위해 후보 \$(\d+\.\d{2})\$, \$(\d+\.\d{2})\$, \$(\d+\.\d{2})\$를 검사한다\. 가 방식은 좌변과 우변을 각각 반올림하여 소수 첫째 자리까지 나타낸 뒤 두 값이 같으면 통과시킨다\. 나 방식은 두 변의 정확한 값 중 큰 값에서 작은 값을 뺀 뒤, 그 차를 반올림하여 소수 첫째 자리까지 나타낸 값이 \$0\.0\$이면 통과시킨다\. 각 방식에서 통과하는 후보를 모두 구하고 실제 해를 판정하여 그 이유를 설명하시오\.$/,
    ).map((s) => Number(s.replace(".", "")));
    const root = b - a;
    if (!candidates.includes(root) || new Set(candidates).size !== 3)
      throw Error("해를 포함한 서로 다른 세 후보가 필요합니다.");
    const bins = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    const first = candidates.filter(
      (x) => bins.format((2 * x + a) / 100) === bins.format((x + b) / 100),
    );
    const second = candidates.filter((x) => root - 5 < x && x < root + 5);
    return conclusion(first, second, root);
  },
});
