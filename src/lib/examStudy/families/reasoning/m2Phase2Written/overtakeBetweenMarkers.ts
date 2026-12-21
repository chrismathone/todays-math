import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";
import { ratio } from "../m2Depth/shared";
import { situations } from "../m2Inequalities/common";

const tex = String.raw;

function answerFor(first: number, last: number) {
  return tex`$${first}$초 이상 $${last}$초 이하인 정수 초`;
}

function make(slow: number, fast: number, left: number, right: number) {
  const low = left * (fast - slow);
  const high = right * (fast - slow);
  const denominator = slow * fast;
  const first = Math.ceil(low / denominator);
  const last = Math.ceil(high / denominator) - 1;
  const bounds = tex`$${ratio(low, denominator)}\le t<${ratio(high, denominator)}$`;
  return {
    parameters: { slow, fast, left, right },
    branch:
      high % denominator === 0
        ? "오른쪽 표지의 정수 경계를 제외한다"
        : "오른쪽 표지의 경계가 정수가 아니다",
    content: tex`직선 주로에서 두 주자가 같은 출발선에서 같은 방향으로 달린다. 앞서 출발하는 주자의 속력은 초속 $${slow}\,\mathrm{m}$, 나중에 출발하는 주자의 속력은 초속 $${fast}\,\mathrm{m}$로 각각 일정하다. 두 번째 출발은 첫 출발에서 양의 정수 초만큼 늦다. 나중에 출발한 주자가 앞 주자와 같은 위치에 처음 도달하는 곳은 출발선에서 $${left}\,\mathrm{m}$ 이상 $${right}\,\mathrm{m}$ 미만 떨어져야 한다. 가능한 출발 시각의 차를 모두 구하시오.`,
    ...response(
      answerFor(first, last),
      mark(
        tex`출발 시각의 차를 $t$초로 둔다. 앞 주자가 출발선에서 $d\,\mathrm{m}$ 떨어진 곳에 도달하는 시각은 첫 출발에서 $\frac{d}{${slow}}$초 뒤이고, 나중 주자의 도달 시각은 $t+\frac{d}{${fast}}$초 뒤이다. 두 시각이 같을 때가 두 주자가 만나는 때이다.`,
        "두 주자의 이동 시간을 각각 거리를 속력으로 나누어 나타냈다.",
        "나중 주자가 출발할 때 생긴 앞 주자의 거리와 두 속력의 차로 만나는 거리를 구해도 된다.",
        "나중 주자의 도달 시각에서 출발 시각의 차를 빠뜨렸다.",
      ),
      "나중 주자가 더 빠르므로 한 번 만난 뒤에는 둘 사이의 거리가 다시 커진다.",
      mark(
        tex`만나는 곳에서는 $t=\frac{d}{${slow}}-\frac{d}{${fast}}=\frac{${fast - slow}}{${denominator}}d$이다. 따라서 거리가 커질수록 $t$도 커지고, $${left}\le d<${right}$일 때 가능한 시간 차는 ${bounds}이다.`,
        "두 주자가 같은 위치에 도달하는 시각을 같게 두고 $t$와 $d$의 관계를 구했다.",
        "두 표지까지 각 주자가 가는 시각을 비교해 각각의 시간 경계를 구해도 된다.",
        "도달 시각의 차가 거리에 따라 줄어든다고 보거나 두 경계의 등호를 똑같이 처리했다.",
      ),
      mark(
        tex`$t$는 양의 정수이다. 따라서 최소 $${first}$초이며, 최대 $${last}$초이다. ${high % denominator === 0 ? "오른쪽 위치의 경계에 도달하는 시간 차는 정수이지만 그때는 오른쪽 표지에서 만나므로 제외한다." : "오른쪽 경계는 정수가 아니므로 그보다 작은 마지막 정수까지만 가능하다."} 이 사이의 모든 정수도 가능하다.`,
        "자신이 구한 범위에서 최소 또는 최대 정수와 그 경계의 포함 여부를 바르게 판단했다.",
        "최솟값과 최댓값을 대입해서 만나는 위치를 확인하고, 그 바깥의 정수는 해당 표지를 벗어남을 보여도 된다.",
        "오른쪽 경계가 정수일 때에도 그 값을 답에 넣었다.",
      ),
      `따라서 가능한 출발 시각의 차는 ${answerFor(first, last)}이다.`,
    ),
  };
}

const staggeredStem =
  /^직선 주로에서 첫 주자는 기준선에서 초속 \$(\d+)\\,\\mathrm\{m\}\$로 출발한다\. 둘째 주자는 기준선보다 \$(\d+)\\,\\mathrm\{m\}\$ 뒤에 있는 곳에서 초속 \$(\d+)\\,\\mathrm\{m\}\$로 출발한다\. 둘째 출발은 첫 출발보다 양의 정수 초만큼 늦다\. 처음 만나는 곳이 기준선에서 \$(\d+)\\,\\mathrm\{m\}\$ 이상 \$(\d+)\\,\\mathrm\{m\}\$ 이하 떨어진 곳이 되려면, 출발 시각의 차로 무엇이 가능한지 모두 구하시오\.$/u;

function makeStaggered(
  slow: number,
  fast: number,
  rear: number,
  left: number,
  right: number,
) {
  const denominator = slow * fast;
  const lower = (fast - slow) * left - rear * slow;
  const upper = (fast - slow) * right - rear * slow;
  const first = Math.max(1, Math.ceil(lower / denominator));
  const last = Math.floor(upper / denominator);
  const model = tex`두 사람이 기준선 앞 $d$미터에서 만난다면 앞 주자의 이동 거리는 $d$미터이고 뒤 주자는 뒤쪽 출발점부터 $d+${rear}$미터를 달린다. 출발 간격을 $t$초라 하면 같은 첫 출발을 기준으로 도달 시각은 $\frac{d}{${slow}}$와 $t+\frac{d+${rear}}{${fast}}$이다.`;
  const interval = tex`두 도달 시각을 같게 하면 $t=\frac{(${fast - slow})d-${rear * slow}}{${denominator}}$이다. 거리가 커질수록 이 값이 커지고 두 표지를 모두 포함하므로, 시간 차는 $\frac{${lower}}{${denominator}}\le t\le\frac{${upper}}{${denominator}}$이다.`;
  const end = `이 범위의 양의 정수는 $${first}$초부터 $${last}$초까지이다. 두 표지를 포함하므로 정수인 끝값도 가능하다.`;
  return {
    parameters: { slow, fast, rear, left, right },
    branch: "뒤로 떨어진 출발점 때문에 이동 거리에 상수 차가 있음",
    content: tex`직선 주로에서 첫 주자는 기준선에서 초속 $${slow}\,\mathrm{m}$로 출발한다. 둘째 주자는 기준선보다 $${rear}\,\mathrm{m}$ 뒤에 있는 곳에서 초속 $${fast}\,\mathrm{m}$로 출발한다. 둘째 출발은 첫 출발보다 양의 정수 초만큼 늦다. 처음 만나는 곳이 기준선에서 $${left}\,\mathrm{m}$ 이상 $${right}\,\mathrm{m}$ 이하 떨어진 곳이 되려면, 출발 시각의 차로 무엇이 가능한지 모두 구하시오.`,
    ...response(
      answerFor(first, last),
      mark(
        model,
        "뒤 주자의 이동 거리에 출발점의 차를 넣었다.",
        "뒤 주자가 출발하는 순간의 앞서 있는 거리에서 시작해 두 속력의 차를 적용했다.",
        "두 주자가 같은 출발점에서 뛰었다고 놓았다.",
      ),
      "뒤 주자가 더 빨라 출발한 뒤 한 번만 앞 주자를 따라잡는다.",
      mark(
        interval,
        "두 도착 시각을 같게 두었거나 위치의 범위에서 시간의 범위를 올바르게 옮겼다.",
        "각 표지에 도착하는 두 주자의 이동 시간을 차례로 비교했다.",
        "거리의 차를 반대 방향으로 적용했다.",
      ),
      mark(
        end,
        "가능한 정수의 양쪽 경계 중 하나를 올바르게 확인했다.",
        "양의 정수 끝값마다 만나게 되는 위치를 도달 시각으로 확인했다.",
        "두 표지를 모두 제외했다.",
      ),
      answerFor(first, last),
    ),
  };
}

export const overtakeBetweenMarkers = written({
  id: "reasoning-m2-lower-overtake-between-markers",
  grade: "중2",
  section: situations,
  difficulty: "심화하",
  title: "두 표지 사이에서 따라잡을 때의 출발 간격",
  insight:
    "같은 위치에 도착하는 시각을 비교하여 만남 위치를 출발 간격으로 바꾸고, 표지마다 등호의 포함을 따진다.",
  directSelectionOnly: true,
  prerequisites: ["m2-02-01-c6", "m2-02-01-c8"],
  cases: [
    ...[
      [3, 5, 18, 45],
      [4, 6, 24, 49],
      [4, 7, 25, 56],
      [5, 8, 30, 79],
      [3, 4, 24, 60],
      [4, 8, 20, 53],
      [5, 9, 24, 90],
      [5, 7, 41, 91],
    ].map(([slow, fast, left, right]) => make(slow, fast, left, right)),
    makeStaggered(3, 6, 6, 24, 48),
    makeStaggered(4, 8, 16, 48, 96),
  ],
  inspect(content) {
    if (staggeredStem.test(content)) {
      const [slow, rear, fast, left, right] = read(content, staggeredStem).map(
        Number,
      );
      const possible = Array.from({ length: right }, (_, i) => i + 1).filter(
        (t) => {
          const elapsedAfter = (rear + slow * t) / (fast - slow);
          const distance = slow * (t + elapsedAfter);
          return left <= distance && distance <= right;
        },
      );
      requireCondition(possible.length > 0);
      const first = possible[0],
        last = possible.at(-1)!;
      return {
        answer: answerFor(first, last),
        methods: [
          [tex`$t+\frac{d+${rear}}{${fast}}$`],
          [
            tex`\frac{${(fast - slow) * left - rear * slow}}{${slow * fast}}\le t`,
          ],
          [`$${first}$초`, `$${last}$초`],
        ],
      };
    }
    const [slow, fast, left, right] = read(
      content,
      /^직선 주로에서 두 주자가 같은 출발선에서 같은 방향으로 달린다\. 앞서 출발하는 주자의 속력은 초속 \$(\d+)\\,\\mathrm\{m\}\$, 나중에 출발하는 주자의 속력은 초속 \$(\d+)\\,\\mathrm\{m\}\$로 각각 일정하다\. 두 번째 출발은 첫 출발에서 양의 정수 초만큼 늦다\. 나중에 출발한 주자가 앞 주자와 같은 위치에 처음 도달하는 곳은 출발선에서 \$(\d+)\\,\\mathrm\{m\}\$ 이상 \$(\d+)\\,\\mathrm\{m\}\$ 미만 떨어져야 한다\. 가능한 출발 시각의 차를 모두 구하시오\.$/,
    ).map(Number);
    requireCondition(
      slow > 0 && fast > slow && left > 0 && right > left && right <= 500,
    );
    const difference = fast - slow;
    const rate = slow * fast;
    // In t seconds the first runner gains slow*t metres. The second closes
    // that lead at fast-slow metres per second, covering fast*slow*t/difference.
    const feasible = Array.from({ length: right }, (_, i) => i + 1).filter(
      (t) => left * difference <= rate * t && rate * t < right * difference,
    );
    requireCondition(feasible.length > 0);
    const first = feasible[0];
    const last = feasible[feasible.length - 1];
    return {
      answer: answerFor(first, last),
      methods: [
        [tex`$t+\frac{d}{${fast}}$`],
        [
          tex`$${ratio(left * difference, rate)}\le t<${ratio(right * difference, rate)}$`,
        ],
        [`$${first}$초`, `$${last}$초`],
      ],
    };
  },
});
