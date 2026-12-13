import type { ReasoningCase } from "../types";
import {
  m,
  mark,
  measure,
  minus,
  only,
  path,
  plus,
  qty,
  read,
  roads,
} from "./common";

type Given = readonly [
  shorter: number,
  longer: number,
  field: number,
  fieldLonger: boolean,
];
// Two complete walks via the pines, one via the field. No record identifies
// the bridge used on any of the walks.
const walks: readonly Given[] = [
  [1220, 1770, 1410, true],
  [1040, 1820, 1520, false],
  [1350, 2190, 1840, true],
  [1480, 2300, 1860, false],
  [1650, 2270, 2130, true],
  [1540, 2160, 1700, false],
  [1250, 2120, 1470, true],
  [1420, 2060, 1810, false],
  [1840, 2340, 2200, true],
  [1290, 1990, 1640, false],
  [1530, 2470, 2020, true],
  [1640, 2410, 1990, false],
  [1760, 2390, 1930, true],
  [1740, 2510, 2150, false],
  [1360, 2320, 2100, true],
  [1660, 2460, 2020, false],
];
const result = (difference: number, total: number) =>
  `두 길의 차 ${m(difference)}, 나머지 코스 ${m(total)}`;

function make([shorter, longer, field, fieldLonger]: Given): ReasoningCase {
  const [match, other] = fieldLonger ? [shorter, longer] : [longer, shorter];
  const compare = fieldLonger ? "깁니다" : "짧습니다";
  const change = fieldLonger ? "늘어난다" : "줄어든다";
  const difference = Math.abs(field - match);
  const total = fieldLonger ? other + difference : other - difference;
  const answer = result(difference, total);
  const small = fieldLonger ? field : total,
    large = fieldLonger ? total : field;
  const gap = longer - shorter;
  return {
    parameters: { shorter, longer, field, fieldLonger },
    branch: fieldLonger ? "짧은 다리가 같아 늘어남" : "긴 다리가 같아 줄어듦",
    content: `출발점부터 강가의 쉼터까지 솔길과 들길 중 하나를 걷고, 이어서 두 다리 중 하나를 건너면 같은 도착점에 이릅니다. 솔길로 가는 두 코스는 ${path.print(shorter)}, ${path.print(longer)}이고, 들길로 가는 한 코스는 ${m(field)}입니다. 들길이 솔길보다 더 ${compare}. 두 길의 길이 차와 들길로 가는 나머지 코스의 전체 거리를 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      "솔길과 들길만 비교하려면 두 코스에서 다리가 같아야 한다. 같은 다리를 건너면 두 코스의 거리 차가 곧 두 길의 길이 차이다.",
      path.work([shorter, longer]),
      `솔길은 그대로 두고 다리만 바꾸었을 때 ${minus(longer, shorter)}만큼 차이가 난다. 따라서 ${shorter}인 코스에는 짧은 다리, ${longer}인 코스에는 긴 다리가 들어 있다.`,
      `같은 다리에서 솔길을 들길로 바꾸면 거리가 ${change}. ${field}인 코스가 ${other}인 코스와 같은 다리를 썼다면 ${fieldLonger ? minus(other, field) : minus(field, other)}만큼 오히려 ${fieldLonger ? "짧아지므로" : "길어지므로"} 맞지 않는다. 따라서 ${field}인 코스와 같은 다리를 쓴 것은 ${match}인 코스이다.`,
      `들길은 솔길보다 ${fieldLonger ? minus(field, match) : minus(match, field)}만큼 더 ${fieldLonger ? "길다" : "짧다"}. 다른 다리에서도 첫 길만 바꾸면 같은 만큼 ${change}. 따라서 나머지 코스는 ${fieldLonger ? plus(other, difference) : minus(other, difference)}이다.`,
      `들길을 쓴 두 코스를 비교해도 ${minus(large, small)}로 두 다리의 길이 차와 같다. 또 두 코스에서 들길을 솔길로 다시 바꾸면 각각 ${fieldLonger ? minus(field, difference) : plus(field, difference)}, ${fieldLonger ? minus(total, difference) : plus(total, difference)}가 되어 처음 두 거리가 모두 맞는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `솔길 두 코스를 ${m(shorter)}, ${m(longer)}로 바꾸고 차 ${m(gap)}가 다리만 바꾸었을 때의 차임을 설명한다.`,
        `${path.print(shorter)}를 ${m(shorter)}로 바꾼다.`,
        `출발점에서 강가까지의 솔길을 두 기록에서 가린 뒤 두 다리의 길이가 ${m(gap)}만큼 다르다고 설명한다.`,
        `솔길을 두 번 쓴 기록의 차 ${m(gap)}를 솔길과 들길의 차라고 여긴다.`,
      ),
      mark(
        `들길 쪽 거리가 ${fieldLonger ? "늘어야" : "줄어야"} 하므로 ${m(other)}를 제외하고 ${m(match)}와 비교하여 ${m(difference)}를 구한다.`,
        `${m(field)}인 코스와 같은 다리를 건넌 코스가 ${m(match)}임을 찾는다.`,
        `두 다리의 차 ${m(gap)}를 ${m(field)}에 더하거나 빼고, 작은 거리끼리와 큰 거리끼리 짝지었을 때 길의 순서가 맞는 쪽을 남긴다.`,
        `${m(other)}와 ${m(field)}의 차만 구하고 어느 쪽이 더 긴지 확인하지 않는다.`,
      ),
      mark(
        `나머지 솔길 코스 ${m(other)}를 ${m(difference)}만큼 ${fieldLonger ? "늘려" : "줄여"} ${m(total)}를 얻고 네 거리가 서로 맞는지 확인한다.`,
        `나머지 코스에서도 ${m(difference)}만큼 바뀐다고 설명한다.`,
        `들길 코스 ${m(field)}에서 다리만 바꾸어 ${m(gap)}만큼 ${fieldLonger ? "늘리면" : "줄이면"} ${m(total)}가 됨을 보인다.`,
        `다른 다리를 건넌 ${m(other)} 대신 이미 짝지은 ${m(match)}를 다시 쓴다.`,
      ),
    ],
  };
}
export const forks = measure({
  id: "reasoning-g3-measure-forks",
  section: roads,
  difficulty: "심화중",
  title: "강을 건너는 산책 코스",
  insight:
    "같은 다리를 건넌 두 기록을 먼저 가려야 한다. 다리만 바꿀 때의 차와 강가에 닿는 길만 바꿀 때의 차가 서로 다를 수 있다.",
  cases: walks.map(make),
  solve(content, figure) {
    const [a, b, c, comparison] = read(
      content,
      figure,
      new RegExp(
        String.raw`^출발점부터 강가의 쉼터까지 솔길과 들길 중 하나를 걷고, 이어서 두 다리 중 하나를 건너면 같은 도착점에 이릅니다\. 솔길로 가는 두 코스는 ${qty}, ${qty}이고, 들길로 가는 한 코스는 \$([1-9]\d{0,3})\\,\\mathrm\{m\}\$입니다\. 들길이 솔길보다 더 (깁니다|짧습니다)\. 두 길의 길이 차와 들길로 가는 나머지 코스의 전체 거리를 구하고, 까닭을 써 보세요\.$`,
      ),
    );
    const first = path.parse(a),
      second = path.parse(b),
      known = Number(c);
    if (first >= second) throw Error("솔길 두 코스의 기록을 확인하세요.");
    // Search two full walks on the field side with the original bridge gap.
    const solutions: string[] = [];
    for (let other = 1; other <= known + second; other++) {
      const low = Math.min(known, other),
        high = Math.max(known, other);
      if (high - low !== second - first || low === first) continue;
      if (low > first === (comparison === "깁니다") && Math.min(first, low) > 1)
        solutions.push(result(Math.abs(low - first), other));
    }
    return only(solutions);
  },
});
