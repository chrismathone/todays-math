import type { ReasoningCase } from "../types";
import {
  bridge,
  circle,
  cm,
  list,
  mark,
  minus,
  plus,
  read,
  times,
} from "./common";

type Given = readonly [ticks: readonly number[], gap: number];
// All seven marks are needed across the solutions. A matching difference
// alone also gives tempting pairs that reuse one or more marks.
const givens: readonly Given[] = [
  [[5, 6, 7, 8, 9, 13, 18], 6],
  [[9, 10, 11, 12, 13, 17, 25], 14],
  [[2, 3, 4, 5, 8, 11, 14], 4],
  [[3, 4, 5, 7, 9, 11, 14], 2],
  [[7, 8, 9, 11, 13, 15, 22], 10],
  [[4, 5, 6, 8, 10, 15, 20], 6],
  [[1, 2, 3, 5, 8, 11, 14], 4],
  [[2, 3, 5, 7, 8, 11, 14], 2],
  [[8, 10, 11, 12, 13, 18, 23], 8],
  [[4, 6, 8, 10, 11, 12, 16], 2],
  [[1, 3, 5, 8, 9, 13, 18], 2],
  [[1, 3, 5, 9, 10, 13, 17], 6],
  [[2, 5, 7, 8, 11, 12, 17], 4],
  [[3, 6, 9, 11, 12, 15, 19], 2],
  [[4, 7, 10, 12, 16, 17, 22], 2],
  [[0, 3, 6, 10, 12, 14, 18], 2],
];
const pair = (small: number, big: number) => `$(${small}, ${big})$`;
type Drawing = { centre: number; diameter: number; points: number[] };

function make([ticks, gap]: Given): ReasoningCase {
  const drawings: Drawing[] = [];
  const checks = ticks.slice(1, -1).map((centre, i) => {
    const fromLeft = i <= 2;
    const ends = fromLeft ? ticks.slice(0, i + 1) : ticks.slice(i + 2);
    const tries = ends.map((end) => {
      const radius = Math.abs(centre - end);
      const other = fromLeft ? centre + radius : centre - radius;
      const present = ticks.includes(other);
      if (present)
        drawings.push({
          centre,
          diameter: 2 * radius,
          points: [centre - radius, centre, centre + radius],
        });
      const distance = fromLeft ? minus(centre, end) : minus(end, centre);
      const next = fromLeft ? plus(centre, radius) : minus(centre, radius);
      return `${distance}이므로 반대쪽 ${next}에 점이 ${present ? "있다" : "없다"}.`;
    });
    return `중심이 ${centre}일 때 ${fromLeft ? "왼쪽" : "오른쪽"} 끝으로 ${list(ends)}을 살핀다. ${tries.join(" ")}`;
  });
  const lengths = [...new Set(drawings.map((d) => d.diameter))].sort(
    (a, b) => a - b,
  );
  const withLength = (size: number) =>
    drawings.filter((d) => d.diameter === size);
  const summary = lengths.map(
    (d) =>
      `지름이 ${times(d / 2, 2)}인 원의 중심은 ${list(withLength(d).map((t) => t.centre))}이다.`,
  );
  const smallerLengths = lengths.filter((d) => lengths.includes(d + gap));
  const trials = smallerLengths.flatMap((d) =>
    withLength(d).flatMap((a) =>
      withLength(d + gap).map((b) => {
        const shared = a.points.filter((x) => b.points.includes(x));
        const key = pair(a.centre, b.centre);
        return {
          a,
          b,
          key,
          shared,
          step: shared.length
            ? `${key}에서는 ${list(shared)}의 점을 두 번 써야 한다.`
            : `${key}에서는 작은 원에 ${list(a.points)}, 큰 원에 ${list(b.points)}를 써서 여섯 점이 모두 다르다.`,
        };
      }),
    ),
  );
  const valid = trials
    .filter((t) => !t.shared.length)
    .sort((x, y) => x.a.centre - y.a.centre || x.b.centre - y.b.centre);
  const rejected = trials.find((t) => t.shared.length)!;
  const answer = valid.map((t) => t.key).join(", ");
  const differentSizes = valid.some(
    (t) => t.a.diameter !== valid[0].a.diameter,
  );
  const smallFixed = valid.every((t) => t.a.centre === valid[0].a.centre);
  const first = valid[0];
  return {
    parameters: { ticks, gap },
    branch:
      valid.length === 3
        ? "세 짝이 남는 경우"
        : differentSizes
          ? "지름이 다른 두 짝"
          : smallFixed
            ? "작은 원만 고정"
            : "큰 원만 고정",
    content: `종이에 자를 대고 ${ticks.map(cm).join(", ")} 눈금에 맞추어 한 직선 위에 점을 하나씩 찍었습니다. 이 중 여섯 점을 골라 세 점씩 두 무리로 나눕니다. 각 무리에서 가운데 점을 중심으로 하고 나머지 두 점을 지름의 양 끝으로 하여 원을 그립니다. 한 원의 지름은 다른 원의 지름보다 ${cm(gap)} 더 깁니다. 작은 원의 중심과 큰 원의 중심이 있는 눈금의 수를 이 순서로 짝지어 모두 구하고, 빠짐없이 찾은 이유를 써 보세요.`,
    answer,
    steps: [
      `한 원의 반지름은 어느 쪽이나 길이가 같다. 따라서 중심에서 왼쪽 끝까지의 거리만큼 오른쪽으로 가도 점이 있어야 한다. 두 거리가 같으면 그 길이만큼 컴퍼스를 벌려 두 끝을 모두 지나는 원을 그릴 수 있다.`,
      `길이는 $\\mathrm{cm}$ 단위로 나타낸다. ${ticks[0]}과 ${ticks[6]}은 한쪽에 점이 없어 중심이 될 수 없다. 나머지 다섯 점에서는 한쪽의 점을 모두 살피면 된다. 어느 끝을 먼저 골라도 반대쪽 끝은 하나로 정해지기 때문이다.`,
      ...checks,
      `지름은 반지름 두 개를 이은 길이이다. ${summary.join(" ")}`,
      `작은 지름에 ${gap}을 더하면 차례로 ${lengths.map((d) => plus(d, gap)).join(", ")}이다. 위에서 찾은 지름 중에 이 값이 있는 경우만 골라 작은 원, 큰 원 순으로 중심을 짝짓는다.`,
      ...smallerLengths.map(
        (d) =>
          `지름이 ${d}와 ${d + gap}이면 차는 ${minus(d + gap, d)}이다. ${trials
            .filter((t) => t.a.diameter === d)
            .map((t) => t.step)
            .join(" ")}`,
      ),
      `같은 점을 두 번 쓴 짝을 빼면 나머지는 모두 주어진 일곱 점 중 서로 다른 여섯 점으로 두 원을 그릴 수 있고 지름의 차도 ${cm(gap)}이다. 따라서 구하는 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `양쪽 반지름의 길이가 같음을 이용해 가운데 다섯 곳에서 그릴 수 있는 원 ${drawings.length}개를 빠짐없이 찾는다.`,
        `${first.a.centre}을 중심으로 양쪽에 ${cm(first.a.diameter / 2)}씩 떨어진 두 점을 찾는다.`,
        `두 끝을 먼저 골라 두 끝에서 거리가 같은 곳을 찾고 그 눈금에도 점이 있는지 확인한다.`,
        `${ticks[0]}과 ${ticks[6]}을 포함해 한쪽에만 점이 있는 곳도 중심이 된다고 본다.`,
      ),
      mark(
        `반지름을 두 번 더하여 지름을 구하고 차가 ${cm(gap)}인 원끼리 ${trials.length}가지로 짝짓는다.`,
        `${first.key}에서 지름이 각각 ${cm(first.a.diameter)}, ${cm(first.b.diameter)}임을 구한다.`,
        `두 반지름의 차가 ${cm(gap / 2)}여야 함을 설명한 뒤 그 차이가 나는 반지름끼리 짝짓는다.`,
        `지름의 차 ${cm(gap)}를 반지름의 차로 잘못 쓴다.`,
      ),
      mark(
        `여섯 점이 모두 달라야 하므로 ${rejected.key}처럼 점을 두 번 쓰는 짝을 빼고 ${valid.length}가지가 모두 가능함을 확인한다.`,
        `${rejected.key}에서 ${rejected.shared[0]}의 점을 두 원에 모두 쓰게 됨을 밝힌다.`,
        `작은 원에 쓴 세 점을 지우고 남은 네 점 중 세 점으로 조건에 맞는 큰 원을 그릴 수 있는지 차례로 확인한다.`,
        `${rejected.shared[0]}의 점을 두 번 쓰는 ${rejected.key}도 지름의 차만 보고 답에 넣는다.`,
      ),
    ],
  };
}

const tick = String.raw`\$(0|[1-9]\d?)\\,\\mathrm\{cm\}\$`;
export const compass = bridge({
  id: "reasoning-g3-bridge-compass",
  section: circle,
  title: "일곱 점에서 두 원의 중심 짝 찾기",
  difficulty: "심화상",
  insight:
    "각 중심 양쪽의 길이가 같은 세 점을 찾고 지름의 차로 짝을 좁힌 뒤, 중심이나 지름의 끝으로 한 점을 두 번 쓰는 짝까지 가려야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const values = read(
      content,
      figure,
      new RegExp(
        String.raw`^종이에 자를 대고 ${Array<string>(7).fill(tick).join(", ")} 눈금에 맞추어 한 직선 위에 점을 하나씩 찍었습니다\. 이 중 여섯 점을 골라 세 점씩 두 무리로 나눕니다\. 각 무리에서 가운데 점을 중심으로 하고 나머지 두 점을 지름의 양 끝으로 하여 원을 그립니다\. 한 원의 지름은 다른 원의 지름보다 ${tick} 더 깁니다\. 작은 원의 중심과 큰 원의 중심이 있는 눈금의 수를 이 순서로 짝지어 모두 구하고, 빠짐없이 찾은 이유를 써 보세요\.$`,
      ),
    ).map(Number);
    const diff = values.pop()!;
    if (!diff || values.some((x, i) => i > 0 && values[i - 1] >= x))
      throw new Error("눈금과 지름의 차를 확인하세요.");
    // Pick the two diameters by their endpoints. Their halfway marks must
    // exist as well, and all six roles must be held by different points.
    const endpoints = values.flatMap((x) =>
      values
        .filter((y) => y > x && values.includes((x + y) / 2))
        .map((y) => [x, y]),
    );
    const solutions = new Set<string>();
    for (const [a, b] of endpoints)
      for (const [c, d] of endpoints) {
        if (d - c - (b - a) !== diff) continue;
        const m = (a + b) / 2,
          n = (c + d) / 2;
        if (new Set([a, b, c, d, m, n]).size === 6) solutions.add(pair(m, n));
      }
    if (!solutions.size) throw new Error("조건에 맞는 두 원이 없습니다.");
    return values
      .flatMap((m) => values.map((n) => pair(m, n)))
      .filter((p) => solutions.has(p))
      .join(", ");
  },
});
