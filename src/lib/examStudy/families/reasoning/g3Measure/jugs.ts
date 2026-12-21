import type { ReasoningCase } from "../types";
import {
  bottle,
  capacity,
  litresWork,
  mark,
  measure,
  ml,
  qty,
  read,
  tuple,
  volume,
} from "./common";

// The two tests are separate. A full jug can still be the one that did
// not overflow. The labels are not assigned to a jug in the input.
type Lab = readonly [
  small: number,
  middle: number,
  big: number,
  first: number,
  second: number,
];
const experiments: readonly Lab[] = [
  [1080, 1480, 2140, 1300, 1480],
  [1160, 1630, 2310, 1630, 1210],
  [1250, 1700, 2070, 1500, 1630],
  [1380, 1930, 2540, 1720, 1590],
  [1050, 1390, 2200, 2200, 2040],
  [1180, 1560, 2320, 1610, 2320],
  [1470, 1850, 2650, 2080, 2500],
  [1580, 2170, 2740, 2490, 2280],
  [1170, 1510, 2330, 1510, 2140],
  [1120, 1680, 2150, 1280, 2150],
  [1280, 1720, 2180, 1470, 1920],
  [1330, 1840, 2270, 1840, 2270],
  [1030, 1320, 2110, 1890, 1320],
  [1260, 1640, 2390, 2390, 1530],
  [1420, 1870, 2470, 2210, 1690],
  [1480, 1920, 2680, 2680, 1920],
];
function make([small, middle, big, first, second]: Lab): ReasoningCase {
  const labels = [small, middle, big];
  const required = (pour: number) => (pour <= middle ? small : big);
  const left = required(first),
    right = required(second);
  const same = left === right;
  function explain(names: string, pour: number) {
    const one = pour <= middle;
    const single = required(pour);
    const chain =
      pour === middle || pour === big
        ? `$${small}<${middle}<${big}$`
        : one
          ? `$${small}<${pour}<${middle}<${big}$`
          : `$${small}<${middle}<${pour}<${big}$`;
    const tie =
      pour === middle || pour === big
        ? ` 들이가 ${ml(pour)}인 통에는 부은 물이 꼭 맞는다.`
        : "";
    return `${names}에 ${ml(pour)}씩 부을 때 밀리리터 수를 비교하면 ${chain}이다.${tie} 들이가 ${ml(single)}인 통만 ${one ? "넘친다" : "넘치지 않는다"}. 따라서 두 통 중 하나는 반드시 그 통이다.`;
  }
  const assignments: number[][] = [];
  const logic: string[] = [];
  if (same) {
    const others = labels.filter((n) => n !== left);
    assignments.push(
      [others[0], left, others[1]],
      [others[1], left, others[0]],
    );
    logic.push(
      `두 번 모두 들이가 ${ml(left)}인 통이 있어야 한다. 이 들이표는 하나뿐이고 두 번 모두 쓰인 통은 나뿐이다. 따라서 나의 들이는 ${ml(left)}이다.`,
      `가와 다에는 ${ml(others[0])}와 ${ml(others[1])}가 남는다. 가에 둘 중 하나를 고르면 다에는 다른 하나가 정해진다. 그러므로 두 가지뿐이다.`,
    );
  } else {
    for (const center of labels) {
      // If the common jug is already the exceptional label in one pair,
      // the other pair fixes its partner. Otherwise both partners are forced.
      const a = center === left ? middle : left;
      const c = center === right ? middle : right;
      const reason =
        center === left
          ? `두 번째에 필요한 ${ml(right)}는 다에 있어야 하므로 가에는 ${ml(a)}가 남는다`
          : center === right
            ? `첫 번째에 필요한 ${ml(left)}는 가에 있어야 하므로 다에는 ${ml(c)}가 남는다`
            : `두 실험에 필요한 들이표가 모두 남아 있으므로 가에는 ${ml(a)}, 다에는 ${ml(c)}를 붙인다`;
      logic.push(`나의 들이가 ${ml(center)}이면 ${reason}.`);
      assignments.push([a, center, c]);
    }
  }
  assignments.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const answer = assignments.map(tuple).join(", ");
  const checks = assignments.map(
    ([a, b, c]) =>
      `${tuple([a, b, c])}에서는 처음에 ${a < first ? "가" : "나"}에서만, 다음에 ${b < second ? "나" : "다"}에서만 넘친다.`,
  );
  return {
    parameters: { small, middle, big, first, second },
    branch: same
      ? left === small
        ? "작은 통이 두 번 넘침"
        : "큰 통만 두 번 넘치지 않음"
      : left === small
        ? "첫째는 작은 통이 꼭 필요"
        : "첫째는 큰 통이 꼭 필요",
    content: `가, 나, 다 세 물통에서 떨어진 들이표는 ${bottle(small)}, ${ml(middle)}, ${bottle(big)}입니다. 처음에는 가와 나에 ${ml(first)}씩, 다음에는 나와 다에 ${bottle(second)}씩 물을 부었습니다. 매번 두 통을 비우고 시작했고 한 통에서만 넘쳤습니다. 가, 나, 다의 들이를 $\\mathrm{mL}$ 단위로 차례로 묶어 모두 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      "빈 통에 붓는 물이 그 통의 들이보다 많을 때만 물이 넘친다. 들이와 같은 양을 부으면 꼭 맞는다. 이를 이용해 두 번의 실험에 꼭 필요한 들이표를 찾는다.",
      litresWork([small, big, second]),
      explain("가와 나", first),
      explain("나와 다", second),
      ...logic,
      `가, 나, 다에 들이표를 하나씩 붙여 두 실험의 결과를 확인한다. ${checks.join(" ")}`,
      `${same ? "가에 남은 들이표를 하나씩 붙여 본" : "나에 세 들이표를 하나씩 붙여 본"} 경우가 전부이다. 가, 나, 다의 들이를 밀리리터 수로 차례로 쓰면 ${answer}이다.`,
    ],
    methods: [
      mark(
        `세 들이 ${ml(small)}, ${ml(middle)}, ${ml(big)}와 두 번에 부은 양 ${ml(first)}, ${ml(second)}를 같은 단위로 맞춘다.`,
        `가장 큰 들이표 ${bottle(big)}를 ${ml(big)}로 나타낸다.`,
        `${ml(middle)}와 ${ml(first)}를 리터와 밀리리터로 나누고 리터 수가 같을 때 나머지 양을 비교한다.`,
        `${bottle(small)}에서 리터 부분을 빼고 ${ml(small % 1000)}만 비교한다.`,
      ),
      mark(
        `한 통에서만 넘쳤으므로 가와 나 중 ${ml(left)}, 나와 다 중 ${ml(right)}인 통이 꼭 있음을 설명한다.`,
        `가와 나에서 ${ml(left)}인 통이 필요한 이유를 보인다.`,
        `세 들이표에서 두 장씩 골라 ${ml(first)}를 부었을 때와 ${ml(second)}를 부었을 때 각각 한 통에서만 넘치는 짝을 표시한다.`,
        `${ml(first)}를 부을 때 ${left === small ? "넘치지 않는 두 통" : "넘치는 두 통"}을 함께 고른다.`,
      ),
      mark(
        `${same ? `나에 ${ml(left)}를 붙이고 나머지 두 통의 자리를 바꾼다` : "나에 올 수 있는 세 들이를 모두 나누어 가와 다를 정한다"}. ${assignments.length}가지에서 두 실험을 확인한다.`,
        `${tuple(assignments[0])}에서 두 번 모두 한 통에서만 넘침을 확인한다.`,
        `${ml(small)}인 통부터 자리를 정하고 남은 두 들이표를 차례로 놓아 두 번의 기록을 함께 만족하는 것만 남긴다.`,
        `처음과 다음 실험에서 나의 들이를 서로 다르게 골라도 된다고 생각한다.`,
      ),
    ],
  };
}
export const jugs = measure({
  id: "reasoning-g3-measure-jugs",
  section: capacity,
  difficulty: "심화중",
  title: "물통에서 떨어진 들이표",
  insight:
    "한 통에서만 넘치는 경우를 찾으려면 한 통만 넘치는 양과 한 통만 넘치지 않는 양을 구별해야 한다. 두 번 쓰는 통에 같은 들이표가 붙어야 한다.",
  cases: experiments.map(make),
  solve(content, figure) {
    const [x, y, z, first, second] = read(
      content,
      figure,
      new RegExp(
        String.raw`^가, 나, 다 세 물통에서 떨어진 들이표는 ${qty}, ${qty}, ${qty}입니다\. 처음에는 가와 나에 ${qty}씩, 다음에는 나와 다에 ${qty}씩 물을 부었습니다\. 매번 두 통을 비우고 시작했고 한 통에서만 넘쳤습니다\. 가, 나, 다의 들이를 \$\\mathrm\{mL\}\$ 단위로 차례로 묶어 모두 구하고, 까닭을 써 보세요\.$`,
      ),
    ).map(volume);
    const labels = [x, y, z];
    if (new Set(labels).size !== 3) throw Error("들이표가 서로 달라야 합니다.");
    labels.sort((a, b) => a - b);
    const valid: string[] = [];
    for (const a of labels)
      for (const b of labels)
        for (const c of labels) {
          if (a === b || a === c || b === c) continue;
          if (Number(a < first) + Number(b < first) !== 1) continue;
          if (Number(b < second) + Number(c < second) !== 1) continue;
          valid.push(tuple([a, b, c]));
        }
    if (!valid.length) throw Error("넘친 물통의 기록이 맞지 않습니다.");
    return valid.join(", ");
  },
});
