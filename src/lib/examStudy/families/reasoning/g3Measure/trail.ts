import type { ReasoningCase } from "../types";
import {
  m,
  mark,
  measure,
  minus,
  path,
  plus,
  qty,
  read,
  roads,
} from "./common";

// Only the shorter of the two distances from the gate is on each sign.
// Keeping the ponds on opposite possible sides changes which stretch wins
// in some parks, but only the margin in others.
type Signs = readonly [
  loop: number,
  pines: number,
  pond: number,
  flowers: number,
];
const parks: readonly Signs[] = [
  [2780, 540, 1160, 820],
  [3410, 990, 1460, 580],
  [3240, 800, 1450, 520],
  [2610, 770, 1170, 980],
  [2590, 730, 1210, 520],
  [3150, 580, 1470, 920],
  [2850, 930, 1270, 370],
  [2420, 690, 1160, 950],
  [3050, 610, 1340, 780],
  [3220, 820, 1230, 940],
  [2540, 870, 1080, 680],
  [3160, 930, 1210, 490],
  [2190, 740, 1070, 380],
  [3330, 420, 1510, 980],
  [2480, 470, 1140, 830],
  [2740, 950, 1280, 640],
];
const comparison = (a: number, b: number) =>
  a === b
    ? "두 구간의 거리가 같은 경우"
    : `${a > b ? "솔숲에서 연못까지" : "연못에서 꽃밭까지"}가 ${m(Math.abs(a - b))} 더 긴 경우`;

function make([loop, pines, pond, flowers]: Signs): ReasoningCase {
  const reverse = loop - pond,
    last = loop - flowers;
  const stops = ["솔숲", "연못", "꽃밭"];
  const distances = [pines, pond, flowers].map(
    (value, i) =>
      `${stops[i]}까지 짧은 쪽은 ${value}, 긴 쪽은 ${minus(loop, value)}이다.`,
  );
  const routes = [pond, reverse].map((pos) => {
    const a = pos - pines,
      b = last - pos;
    const test = comparison(a, b);
    return {
      a,
      b,
      test,
      proof: `연못이 ${pos}에 있으면 솔숲에서 연못까지는 ${minus(pos, pines)}, 연못에서 꽃밭까지는 ${minus(last, pos)}이다. ${a > b ? minus(a, b) : minus(b, a)}만큼 차이가 나므로 ${a > b ? "솔숲에서 연못까지가" : "연못에서 꽃밭까지가"} ${m(Math.abs(a - b))} 더 길다.`,
      check: `${plus(pines, a)}, ${plus(pos, b)}이므로 솔숲에서 출발하면 차례로 연못과 꽃밭에 닿는다. 연못까지 반대쪽 거리는 ${minus(loop, pos)}이므로 두 방향 중 짧은 거리는 ${pond}이다.`,
    };
  });
  const [near, far] = routes;
  const answer = routes.map((r) => r.test).join(" 또는 ");
  const change = near.a > near.b !== far.a > far.b;
  return {
    parameters: { loop, pines, pond, flowers },
    branch: change
      ? "더 긴 구간이 바뀜"
      : near.a > near.b
        ? "앞 구간이 두 번 다 더 긴 경우"
        : "뒤 구간이 두 번 다 더 긴 경우",
    content: `한 바퀴가 ${path.print(loop)}인 둘레길을 한쪽으로 돌면 문에서 출발해 솔숲, 연못, 꽃밭을 차례로 지나 문으로 돌아옵니다. 문에서 세 곳까지 두 방향 중 짧은 거리는 차례로 ${m(pines)}, ${path.print(pond)}, ${m(flowers)}입니다. 처음에 돈 방향으로 솔숲에서 연못까지와 연못에서 꽃밭까지 중 어느 쪽이 얼마나 더 긴지 가능한 경우를 모두 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      "문에서 같은 곳까지 가는 두 길을 이으면 한 바퀴가 된다. 짧은 거리가 어느 방향인지 모르므로 한 바퀴의 거리에서 짧은 거리를 빼면 다른 쪽 거리도 알 수 있다.",
      path.work([loop, pond]),
      `처음에 돈 방향으로 문에서부터 잰 거리로 각 자리를 나타낸다. ${distances.join(" ")}`,
      `연못은 ${pond} 또는 ${reverse}에 있다. 솔숲이 ${loop - pines}에 있으면 $${loop - pines}>${reverse}$이므로 연못을 먼저 지나게 된다. 꽃밭이 ${flowers}에 있으면 $${flowers}<${pond}$이므로 연못보다 먼저 지나게 된다. 따라서 솔숲은 ${pines}, 꽃밭은 ${last}에 있어야 한다.`,
      `$${pines}<${pond}<${reverse}<${last}$이므로 연못의 두 자리가 모두 순서에 맞는다. 앞 구간과 뒤 구간을 따로 비교한다.`,
      ...routes.map((r) => r.proof),
      `첫 번째 경우에는 ${near.check} 두 번째 경우에는 ${far.check}`,
      `두 경우 모두 꽃밭에서 문까지 남은 ${flowers}을 더하면 ${plus(last, flowers)}로 한 바퀴가 된다. 솔숲까지는 처음의 ${pines}이 반대쪽 ${loop - pines}보다 짧고, 꽃밭까지는 반대쪽 ${flowers}이 ${last}보다 짧다. 따라서 가능한 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `한 바퀴가 ${m(loop)}임을 구하고 반대 방향의 거리 ${m(loop - pines)}, ${m(reverse)}, ${m(last)}를 모두 찾는다.`,
        `${path.print(pond)}에서 단위를 바꾸어 연못까지 ${m(pond)}임을 구한다.`,
        `각각 ${m(loop)}가 되도록 짧은 거리에 보태야 할 길이를 덧셈으로 찾는다.`,
        `한 바퀴의 거리 ${m(loop)}를 문에서 연못까지 두 번 간 거리로 단정한다.`,
      ),
      mark(
        `솔숲은 ${m(pines)}, 꽃밭은 ${m(last)}에 있어야 하고 연못의 두 자리 모두 가능함을 차례로 보인다.`,
        `솔숲이 ${m(loop - pines)}에 올 수 없는 까닭을 쓴다.`,
        `연못부터 ${m(pond)}, ${m(reverse)}에 한 번씩 놓고 앞뒤에서 솔숲과 꽃밭이 각각 어느 자리에 와야 하는지 직접 찾는다.`,
        `문에서 꽃밭까지 더 짧은 ${m(flowers)}를 처음에 돈 방향의 거리로 쓴다.`,
      ),
      mark(
        `두 경우의 구간 길이 ${m(near.a)}, ${m(near.b)}와 ${m(far.a)}, ${m(far.b)}를 각각 비교하고 한 바퀴를 완성한다.`,
        `연못이 ${m(pond)}에 있을 때 두 길이의 차 ${m(Math.abs(near.a - near.b))}를 구한다.`,
        `연못을 ${m(reverse - pond)} 더 먼 곳에 놓으면 앞 구간은 그만큼 길어지고 뒤 구간은 그만큼 짧아짐을 써서 두 경우를 비교한다.`,
        change
          ? `연못이 ${m(reverse)}에 있을 때도 더 긴 구간이 그대로라고 생각한다.`
          : `긴 구간이 같아서 길이 차도 ${m(Math.abs(near.a - near.b))}로 같다고 생각한다.`,
      ),
    ],
  };
}

const distance = String.raw`\$([1-9]\d{0,3})\\,\\mathrm\{m\}\$`;
export const trail = measure({
  id: "reasoning-g3-measure-trail",
  section: roads,
  difficulty: "심화상",
  title: "공원 둘레길의 세 곳",
  insight:
    "짧은 거리만 적은 기록과 길을 따라 만난 순서는 다른 정보이다. 순서가 고정하는 두 곳과 방향을 바꾸어도 되는 한 곳을 가려 구간의 길이를 비교해야 한다.",
  cases: parks.map(make),
  solve(content, figure) {
    const [circle, x, y, z] = read(
      content,
      figure,
      new RegExp(
        String.raw`^한 바퀴가 ${qty}인 둘레길을 한쪽으로 돌면 문에서 출발해 솔숲, 연못, 꽃밭을 차례로 지나 문으로 돌아옵니다\. 문에서 세 곳까지 두 방향 중 짧은 거리는 차례로 ${distance}, ${qty}, ${distance}입니다\. 처음에 돈 방향으로 솔숲에서 연못까지와 연못에서 꽃밭까지 중 어느 쪽이 얼마나 더 긴지 가능한 경우를 모두 구하고, 까닭을 써 보세요\.$`,
      ),
    );
    const total = path.parse(circle);
    // Walk forward from the gate and record every placement compatible
    // with each sign. No landmark is preselected to be before halfway.
    function positions(sign: number) {
      const places: number[] = [];
      for (let at = 1; at < total; at++) {
        const back = total - at;
        if (back !== at && Math.min(at, back) === sign) places.push(at);
      }
      return places;
    }
    const answers = new Set<string>();
    const first = positions(Number(x)),
      middle = positions(path.parse(y)),
      last = positions(Number(z));
    for (const a of first)
      for (const b of middle)
        for (const c of last) {
          if (a < b && b < c) answers.add(comparison(b - a, c - b));
        }
    if (!answers.size) throw Error("둘레길의 거리와 순서가 맞지 않습니다.");
    return [...answers].join(" 또는 ");
  },
});
