import type { ReasoningCase } from "../types";
import { divide, mark, minus, plus, range, reach, read } from "./common";
import {
  alphabet,
  circles,
  point,
  pointGroup,
  points,
  readOrder,
  segment,
  sequencePattern,
} from "./notation";

type Given = readonly [
  names: string,
  one: string,
  two: string,
  first: boolean,
  second: boolean,
];
// No other arrangement is obtained by merely turning one of these pages
// around: the number of ends, the tests, or their relative separation varies.
const cards: readonly Given[] = [
  ["ABCDEFG", "AD", "BE", true, true],
  ["ABCDEFG", "FB", "AD", true, false],
  ["ABCDEFG", "BE", "CF", false, false],
  ["ABCDEFG", "EA", "GC", false, false],
  ["ABCDEFGHI", "CG", "DH", true, true],
  ["ABCDEFGHI", "GB", "ID", true, true],
  ["ABCDEFGHI", "AE", "CG", true, false],
  ["ABCDEFGHI", "EI", "HC", true, false],
  ["ABCDEFGHI", "DH", "EI", false, false],
  ["ABCDEFGHI", "FA", "ID", false, false],
  ["ABCDEFGHIJK", "HB", "IC", true, true],
  ["ABCDEFGHIJK", "FK", "IC", true, true],
  ["ABCDEFGHIJK", "CH", "EJ", true, false],
  ["ABCDEFGHIJK", "GA", "JD", true, false],
  ["ABCDEFGHIJK", "JD", "CH", true, false],
  ["ABCDEFGHIJK", "EJ", "GA", false, false],
];

const clue = (label: string, yes: boolean) =>
  `선분 ${segment(label)}는 원의 중심을 ${yes ? "지납니다" : "지나지 않습니다"}.`;

function make([names, one, two, first, second]: Given): ReasoningCase {
  const size = names.length;
  const diameters = (size + 1) / 2;
  const inside = diameters - 1;
  const explain = (label: string, yes: boolean) => {
    const start = names.indexOf(label[0]);
    const loop = names.slice(start) + names.slice(0, start);
    const between = loop.slice(1, loop.indexOf(label[1]));
    const enters = label[0] + between;
    const outside = loop.slice(enters.length);
    if (between.length + 1 !== inside)
      throw new Error("두 점 사이의 이름표를 확인하세요.");
    const allowed = yes ? enters : outside;
    const intro = `${point(label[0])}에서 ${point(label[1])}까지 시계 방향으로 갈 때 두 끝을 빼면 ${points(between)}로 ${between.length}개이다. 이 사이에 이름표 한 장을 넣을 때만 ${plus(between.length, 1)}개가 된다.`;
    const reason = yes
      ? `${segment(label)}는 중심을 지나므로 지름이다. 따라서 이 사이에서 한 장이 떨어졌다.`
      : `${segment(label)}는 중심을 지나지 않는다. 이 사이에 넣으면 지름이 되므로 반드시 다른 쪽에 빠진 자리가 있다.`;
    return {
      allowed,
      step: `${intro} ${reason} 떨어진 자리 바로 앞의 점은 ${points(allowed)} 중 하나이다.`,
    };
  };
  const a = explain(one, first),
    b = explain(two, second);
  const common = [...names].filter(
    (c) => a.allowed.includes(c) && b.allowed.includes(c),
  );
  const answers: string[] = [];
  const verify = common.map((previous) => {
    const pos = names.indexOf(previous) + 1;
    const after = names.slice(pos) + names.slice(0, pos);
    const partner = after[inside];
    const restored = after + "P";
    const opposite = (x: string) =>
      restored[(restored.indexOf(x) + diameters) % restored.length];
    const found = pointGroup(previous + partner);
    answers.push(found);
    return `${point(previous)} 다음에 ${point("P")}를 넣으면 그 자리부터 시계 방향으로 ${points(after.slice(0, inside))}를 지난 뒤 ${point(partner)}가 나오므로 구하는 짝은 ${found}이다. 이 순서에서 ${point(one[0])}의 맞은편은 ${point(opposite(one[0]))}, ${point(two[0])}의 맞은편은 ${point(opposite(two[0]))}이므로 두 선분에 대한 조건도 맞는다.`;
  });
  const answer = answers.join(", ");
  const rejected = [...a.allowed].find((c) => !b.allowed.includes(c))!;
  return {
    parameters: { names, one, two, first, second },
    branch:
      first && second
        ? "두 지름의 조건이 만나는 곳"
        : first || second
          ? "지름 한 개에서 다른 조건을 뺌"
          : "두 지름이 모두 되지 않는 곳",
    content: `한 원에 서로 다른 지름을 여러 개 그어 양 끝에 이름표를 하나씩 붙였는데 한 장이 떨어졌습니다. 남은 이름표는 원을 따라 시계 방향으로 ${points(names)} 순서입니다. ${clue(one, first)} ${clue(two, second)} 이름표가 떨어진 점을 ${point("P")}라고 합니다. 시계 방향으로 ${point("P")} 바로 앞의 점과 ${point("P")}를 한 끝으로 하는 지름의 다른 끝점을 이 순서로 짝지어 모두 구하고, 그 이유를 써 보세요.`,
    answer,
    steps: [
      `지름은 원 위의 두 점을 잇고 원의 중심을 지나는 선분이다. 원 위의 한 점에서 중심을 지나 반대편까지 곧게 이으면 다른 끝이 하나로 정해진다. 그러므로 서로 다른 지름끼리는 끝점을 함께 쓰지 않는다.`,
      `처음 끝점은 ${plus(size, 1)}개이고 지름마다 두 끝이 있으므로 지름은 ${divide(size + 1, 2)}개이다. 지름 하나를 기준으로 보면 다른 지름은 모두 중심에서 이 지름을 가로질러 양쪽에 끝점이 하나씩 놓인다.`,
      `따라서 한 끝에서 시계 방향으로 가면 다른 지름의 끝점 ${minus(diameters, 1)}개를 지난 바로 다음에 그 짝이 나온다. 반대로 중간에 끝점이 정확히 ${inside}개이면 그 다음 점이 바로 짝이므로 두 끝을 이은 선분은 지름이다.`,
      a.step,
      b.step,
      `두 조건에 모두 들어 있는 점은 ${points(common.join(""))}뿐이다. 이제 각 점 다음에 빠진 이름표를 되돌려 놓고, 그 자리 다음으로 끝점 ${inside}개를 지나 맞은편을 찾는다.`,
      ...verify,
      `이 순서들은 실제로 만들 수 있다. 한 원에 서로 다른 지름 ${diameters}개를 긋고 끝점 ${size + 1}개에 되찾은 순서대로 이름표를 붙인다. 어느 지름이든 그 사이의 끝점 수는 ${inside}개이므로 앞에서 구한 맞은편과 일치한다. 해당 이름표 한 장을 떼면 남은 순서도 처음과 같다.`,
      `따라서 구하는 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `지름 ${diameters}개가 모두 중심을 지나므로 한 지름의 두 끝 사이에 다른 지름의 끝점이 한쪽에 ${inside}개씩 있어야 함을 설명한다.`,
        `처음의 끝점 ${size + 1}개에서 지름이 ${diameters}개임을 구한다.`,
        `중심을 지나도록 긴 막대를 고정하고 다른 지름들을 그어 보아 각 지름의 한 끝씩이 막대 양쪽에 놓임을 보인다.`,
        `지름의 길이가 같으므로 이웃한 이름표 사이의 간격도 모두 같아야 한다고 가정한다.`,
      ),
      mark(
        `${segment(one)}와 ${segment(two)}가 각각 중심을 지나는지에 따라 빠진 자리를 좁혀 ${points(common.join(""))} 다음만 남긴다.`,
        `${segment(one)}에 대한 조건으로 빠진 자리의 바로 앞 점을 ${points(a.allowed)}로 좁힌다.`,
        `남은 이름표 ${size}개 뒤에 차례로 빈칸을 넣고 두 선분의 양 끝 사이에 몇 점이 놓이는지 세어 조건에 맞는 곳만 남긴다.`,
        `${segment(one)}만 확인하여 ${point(rejected)} 다음도 가능하다고 본다.`,
      ),
      mark(
        `빠진 자리에서 ${diameters}번째로 만나는 끝점을 구하고 실제 이름표를 붙여 ${answers.length}가지가 모두 가능함을 보인다.`,
        `${point(common[0])} 다음에 빠진 자리가 있을 때 짝이 ${answers[0]}임을 밝힌다.`,
        `반대 방향으로도 ${inside}개가 사이에 있는지 세어 지름의 짝을 확인한다.`,
        `빠진 자리 자체를 첫 점으로 세어 맞은편보다 한 점 앞에서 멈춘다.`,
      ),
    ],
  };
}

const condition = String.raw`선분 \$\\overline\{\\mathrm\{([A-K]{2})\}\}\$는 원의 중심을 (지납니다|지나지 않습니다)\.`;
export const tags = reach({
  id: "reasoning-g3-reach-tags",
  section: circles,
  geometryPoints: alphabet + "P",
  title: "원에서 떨어진 이름표",
  difficulty: "심화상",
  insight:
    "중심을 지나는 다른 지름들의 끝이 한쪽에 하나씩 놓인다. 이 사실로 두 선분의 조건이 함께 허락하는 곳을 정하고, 빠진 자리를 되살려 지름의 짝을 확인해야 한다.",
  cases: cards.map(make),
  solve(content, figure) {
    const [order, p, x, q, y] = read(
      content,
      figure,
      new RegExp(
        String.raw`^한 원에 서로 다른 지름을 여러 개 그어 양 끝에 이름표를 하나씩 붙였는데 한 장이 떨어졌습니다\. 남은 이름표는 원을 따라 시계 방향으로 ${sequencePattern} 순서입니다\. ${condition} ${condition} 이름표가 떨어진 점을 \$\\mathrm\{P\}\$라고 합니다\. 시계 방향으로 \$\\mathrm\{P\}\$ 바로 앞의 점과 \$\\mathrm\{P\}\$를 한 끝으로 하는 지름의 다른 끝점을 이 순서로 짝지어 모두 구하고, 그 이유를 써 보세요\.$`,
      ),
    );
    const names = readOrder(order);
    if (
      names.length % 2 !== 1 ||
      new Set(p + q).size !== 4 ||
      [...(p + q)].some((c) => !names.includes(c))
    )
      throw new Error("이름표와 선분을 확인하세요.");
    const matches: string[] = [];
    // Insert a blank at every physical gap and construct pairs by zipping
    // the two halves. The two observations test membership in this pairing.
    for (const i of range(1, names.length)) {
      const row = names.slice(0, i) + "?" + names.slice(i);
      const across: Record<string, string> = {};
      for (let j = 0; j < row.length / 2; j++) {
        const l = row[j],
          r = row[j + row.length / 2];
        across[l] = r;
        across[r] = l;
      }
      if ((across[p[0]] === p[1]) !== (x === "지납니다")) continue;
      if ((across[q[0]] === q[1]) !== (y === "지납니다")) continue;
      matches.push(pointGroup(names[i - 1] + across["?"]));
    }
    if (!matches.length) throw new Error("두 조건을 만족하는 자리가 없습니다.");
    return matches.join(", ");
  },
});
