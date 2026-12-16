import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_POLYHEDRA_MCQ = [
  nativeNumericChoice({
    key: "polyhedron-prism-minimum-third-color-with-fixed-side-faces",
    title: "색이 정해진 옆면 사이에 세 번째 색을 최소로 칠하기",
    grade: "중1",
    section: "다면체",
    difficulty: "심화하",
    recipeScopedVersion: true,
    basis:
      "이웃한 옆면을 두 색으로 번갈아 칠할 때 두 끝면의 색을 정하는 간격의 홀짝을 이용한다.",
    make(rng) {
      const anchors = intBetween(rng, 4, 5);
      const gaps = Array.from({ length: anchors }, () => intBetween(rng, 2, 5));
      const faces = gaps.reduce((sum, gap) => sum + gap, 0);
      const positions = [1];
      for (const gap of gaps.slice(0, -1))
        positions.push(positions.at(-1)! + gap);
      const colors = [
        0,
        ...gaps.slice(1, -1).map(() => intBetween(rng, 0, 1)),
        1,
      ];
      const fixed = (color: number) =>
        positions.filter((_, i) => colors[i] === color);
      const joined = gaps.map((gap, i) => {
        const next = (i + 1) % anchors;
        return {
          start: positions[i],
          end: positions[next],
          gap,
          needsThird: (colors[i] !== colors[next]) !== (gap % 2 === 1),
        };
      });
      const answer = joined.filter(({ needsThird }) => needsThird).length;
      const choices = Array.from({ length: anchors + 1 }, (_, i) => i).filter(
        (i) => i !== answer,
      );
      const check = joined.map(({ start, end, gap, needsThird }, i) => {
        const same = colors[i] === colors[(i + 1) % anchors];
        return `$${start}$번에서 $${end}$번까지 이동하는 횟수는 $${gap}$번(${gap % 2 ? "홀수" : "짝수"})이고 두 끝의 색은 ${same ? "같으므로" : "다르므로"} ${needsThird ? "노란색이 필요하다" : "빨간색과 파란색만으로 충분하다"}`;
      });
      return {
        parameters: { faces, first: fixed(0), second: fixed(1) },
        stem: `$${faces}$각기둥의 옆면에 둘레를 따라 $1$번부터 $${faces}$번까지 차례로 번호를 붙였다. $1$번 옆면과 $${faces}$번 옆면도 이웃한다. 빨간색으로 칠할 옆면의 번호는 $${fixed(0).join(", ")}$, 파란색으로 칠할 옆면의 번호는 $${fixed(1).join(", ")}$이다. 나머지 옆면은 빨간색, 파란색, 노란색 중 한 색으로 칠한다. 이웃한 옆면의 색을 모두 다르게 할 때, 노란색으로 칠하는 옆면은 최소 몇 개인가?`,
        answer,
        distractors: [choices[0], choices[1], choices[2], choices[3]],
        solution: `빨간색과 파란색만 번갈아 칠하면 옆면 사이를 짝수 번 이동할 때 두 끝의 색이 같다. 홀수 번 이동할 때는 두 끝의 색이 다르다. 색이 정해진 옆면에서 다음에 색이 정해진 옆면까지 둘레 순서로 확인한다.\n\n${check.join(". ")}.\n\n두 색만으로 칠할 수 없는 구간에는 노란색이 한 번 이상 필요하다. 그런 구간에서는 시작점 다음의 빈 옆면을 노란색으로 칠한다. 나머지 옆면은 끝점부터 노란색 바로 앞까지 빨간색과 파란색을 번갈아 칠하면 된다. 이때 구간끼리 공유하는 옆면은 이미 색이 정해진 끝뿐이므로 노란색 옆면은 최소 $${answer}$개다.`,
      };
    },
    solve(stem) {
      const [faces] = readNumbers(stem, /\$(\d+)\$각기둥의 옆면에/);
      const marked = stem.match(
        /번호는 \$([\d, ]+)\$, 파란색으로 칠할 옆면의 번호는 \$([\d, ]+)\$/,
      );
      if (!marked) return NaN;
      const first = new Set(marked[1].split(",").map(Number));
      const second = new Set(marked[2].split(",").map(Number));
      let costs = [0, Infinity, Infinity];
      for (let face = 2; face <= faces; face++) {
        costs = costs.map((_, color) => {
          if (
            (first.has(face) && color !== 0) ||
            (second.has(face) && color !== 1)
          )
            return Infinity;
          return (
            Math.min(...costs.filter((_, previous) => previous !== color)) +
            Number(color === 2)
          );
        });
      }
      // Face 1 is fixed to the first color. Close the cycle at its last edge.
      return Math.min(costs[1], costs[2]);
    },
  }),
  nativeNumericChoice({
    key: "polyhedron-prism-shortest-boundary-walk-with-two-crossings",
    title: "정다각형 밑면의 외각으로 각기둥 모서리 최단 거리 찾기",
    grade: "중1",
    section: "다면체",
    difficulty: "심화하",
    recipeScopedVersion: true,
    choiceUnit: "\\,\\mathrm{cm}",
    basis:
      "정다각형의 외각으로 밑면 꼭짓점 수를 구하고, 허용된 두 옆모서리별로 가능한 최단 경로를 비교한다.",
    make(rng) {
      const [smaller, larger] = pick(rng, [
        [15, 18],
        [18, 20],
        [20, 24],
        [24, 30],
      ] as const);
      const sides = pick(rng, [smaller, larger]);
      const destination = intBetween(rng, 3, 5);
      const advance = intBetween(rng, 2, Math.min(4, larger - smaller));
      const first = destination + advance;
      // Both polygons admit these labels. At the smaller size the second
      // crossing is closer; at the larger size the first crossing is closer.
      const second = smaller - intBetween(rng, 0, advance - 2);
      const sideLength = intBetween(rng, 3, 9);
      const height = intBetween(rng, 2, 8);
      const exterior = 360 / sides;
      const rim = (a: number, b: number) => {
        const difference = Math.abs(a - b);
        return [difference, sides - difference] as const;
      };
      const path = (gate: number) => {
        const upper = rim(1, gate);
        const lower = rim(gate, destination);
        const u = Math.min(...upper);
        const l = Math.min(...lower);
        const total = sideLength * (u + l) + height;
        const proof = `$${gate}$번에서 내려가면 윗밑면에서는 $${upper[0]}$개와 $${upper[1]}$개 중 $${u}$개의 모서리를 지난다. 아랫밑면에서는 $${lower[0]}$개와 $${lower[1]}$개 중 $${l}$개의 모서리를 지난다. 그 길이는 $(${u}+${l})\\times${sideLength}+${height}=${total}\\,\\mathrm{cm}$이다.`;
        return { total, proof };
      };
      const a = path(first);
      const b = path(second);
      const answer = Math.min(a.total, b.total);
      const longer = Math.max(a.total, b.total);
      const unrestricted = (destination - 1) * sideLength + height;
      return {
        parameters: {
          exterior,
          destination,
          first,
          second,
          sideLength,
          height,
        },
        stem: `밑면이 정다각형인 각기둥에서 밑면의 한 외각은 $${exterior}^\\circ$이다. 위 밑면의 꼭짓점에 둘레를 따라 $1$번부터 차례로 번호를 붙이고, 바로 아래 꼭짓점에는 같은 번호를 붙였다. 밑면 모서리의 길이는 모두 $${sideLength}\\,\\mathrm{cm}$이고 옆모서리의 길이는 모두 $${height}\\,\\mathrm{cm}$이다. 모서리만 따라 위 밑면 $1$번에서 아래 밑면 $${destination}$번까지 가려 한다. 층을 바꿀 때에는 $${first}$번끼리 또는 $${second}$번끼리 잇는 옆모서리만 사용할 수 있다. 가장 짧게 가는 길의 길이는?`,
        answer,
        distractors: [
          longer,
          unrestricted,
          longer + sideLength,
          longer + 2 * sideLength,
        ],
        solution: `정다각형의 외각을 모두 더하면 $360^\\circ$이므로 한 밑면의 꼭짓점은 $360\\div${exterior}=${sides}$개이다. 위아래의 모서리 배열과 길이가 같아서 처음 내려간 뒤에는 같은 둘레 이동을 아래에서 할 수 있다. 다시 오르내리는 길에서 그 이동을 빼면 더 짧아지므로 옆모서리는 한 번만 지나면 된다.\n\n한 밑면에서 두 번호의 차가 $d$이면 두 방향으로 각각 $d$개와 $${sides}-d$개의 모서리를 지난다. 같은 밑면의 모서리 길이는 모두 같으므로 모서리 수가 적은 방향을 택한다. ${a.proof}\n\n${b.proof} 두 결과를 비교하면 최단 거리는 $${answer}\\,\\mathrm{cm}$이다.`,
      };
    },
    solve(stem) {
      const [exterior, sideLength, height, destination, first, second] =
        readNumbers(
          stem,
          /한 외각은 \$(\d+)\^\\circ.*밑면 모서리의 길이는 모두 \$(\d+)\\,\\mathrm\{cm\}.*옆모서리의 길이는 모두 \$(\d+)\\,\\mathrm\{cm\}.*아래 밑면 \$(\d+)\$번.*에는 \$(\d+)\$번끼리 또는 \$(\d+)\$번끼리/,
        );
      const sides = 360 / exterior;
      if (
        !Number.isInteger(sides) ||
        Math.max(destination, first, second) > sides
      )
        return NaN;
      // Follow the two full rims and the only two permitted connecting edges.
      const costs = Array<number>(2 * sides).fill(Infinity);
      costs[0] = 0;
      const pending = new Set(costs.keys());
      while (pending.size) {
        const vertex = [...pending].reduce((a, b) =>
          costs[a] <= costs[b] ? a : b,
        );
        if (vertex === sides + destination - 1) return costs[vertex];
        pending.delete(vertex);
        const index = vertex % sides;
        const layer = vertex - index;
        const rim = [(index + 1) % sides, (index + sides - 1) % sides];
        for (const adjacent of rim.map((i) => i + layer))
          costs[adjacent] = Math.min(
            costs[adjacent],
            costs[vertex] + sideLength,
          );
        if ([first, second].includes(index + 1)) {
          const adjacent = sides - layer + index;
          costs[adjacent] = Math.min(costs[adjacent], costs[vertex] + height);
        }
      }
      return NaN;
    },
  }),
];
